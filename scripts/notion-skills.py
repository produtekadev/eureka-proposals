#!/usr/bin/env python3
"""Sync the repo's skills (.claude/skills/<name>/) with their pages in Notion's Skills database.

Uses Notion's Skills API (https://developers.notion.com/guides/agent-skills/overview):
  GET  /v1/ai/skills/{id}          signed URL for the skill's tar.gz
  POST /v1/ai/skills/{id}/upload   replace the page's title, description, body and Files

A skill is linked to its Notion page by `notion_page_id` in its SKILL.md frontmatter.
`.claude/skills/notion-sync.json` records, per skill, the Notion version and local hash
of the last sync, so the script can tell who changed what since then.

  python3 scripts/notion-skills.py status [skill ...]
  python3 scripts/notion-skills.py push   [skill ...] [--force]   repo -> Notion
  python3 scripts/notion-skills.py pull   [skill ...] [--force]   Notion -> repo

Without --force, push stops if the skill changed in Notion since the last sync, and pull
stops if it changed in the repo. Pull takes the body and files from Notion but keeps the
repo's frontmatter, so edit the name and description in the repo. Token: NOTION_API_KEY (or NOTION_TOKEN). The integration
needs Read, Insert and Update content, and access to the Skills database.
"""
import hashlib
import io
import json
import os
import re
import shutil
import sys
import tarfile
import tempfile
import urllib.error
import urllib.request
import uuid

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SKILLS = os.path.join(ROOT, ".claude", "skills")
STATE = os.path.join(SKILLS, "notion-sync.json")
API = "https://api.notion.com/v1"
VERSION = "2026-12-01"


def token():
    t = os.environ.get("NOTION_API_KEY") or os.environ.get("NOTION_TOKEN")
    if not t:
        sys.exit("Set NOTION_API_KEY (an integration token with access to the Skills database).")
    return t


def request(method, path, body=None, headers=None):
    h = {"Authorization": f"Bearer {token()}", "Notion-Version": VERSION}
    h.update(headers or {})
    req = urllib.request.Request(API + path, data=body, method=method, headers=h)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        try:
            msg = json.load(e).get("message", "")
        except Exception:
            msg = ""
        hint = ""
        if e.code in (403, 404):
            hint = "\n  Share the Skills database with the integration (... > Connections) and check its capabilities."
        sys.exit(f"Notion {method} {path}: {e.code} {msg}{hint}")


# ---------- local skills ----------

def frontmatter(text):
    m = re.match(r"^---\n(.*?)\n---\n", text, re.S)
    out = {}
    if m:
        for line in m.group(1).splitlines():
            if ":" in line and not line.startswith(" "):
                k, v = line.split(":", 1)
                out[k.strip()] = v.strip()
    return out


def local_skills(names):
    found = {}
    for name in sorted(os.listdir(SKILLS)):
        md = os.path.join(SKILLS, name, "SKILL.md")
        if not os.path.isfile(md):
            continue
        fm = frontmatter(open(md, encoding="utf-8").read())
        if fm.get("notion_page_id"):
            found[name] = fm["notion_page_id"]
    if names:
        missing = [n for n in names if n not in found]
        if missing:
            sys.exit(f"No SKILL.md with notion_page_id for: {', '.join(missing)}")
        found = {n: found[n] for n in names}
    return found


def files(skill_dir):
    for base, dirs, fs in os.walk(skill_dir):
        dirs[:] = sorted(d for d in dirs if not d.startswith("."))
        for f in sorted(fs):
            if not f.startswith("."):
                p = os.path.join(base, f)
                yield os.path.relpath(p, skill_dir), p


def local_hash(name):
    h = hashlib.sha256()
    for rel, p in files(os.path.join(SKILLS, name)):
        h.update(rel.encode() + b"\0" + open(p, "rb").read() + b"\0")
    return h.hexdigest()


def load_state():
    return json.load(open(STATE)) if os.path.exists(STATE) else {}


def save_state(state):
    with open(STATE, "w") as f:
        json.dump(state, f, indent=2, sort_keys=True)
        f.write("\n")


# ---------- Notion ----------

def remote(page_id):
    return request("GET", f"/ai/skills/{page_id}")


def download_url(info):
    for k in ("url", "download_url", "signed_url"):
        if isinstance(info.get(k), str):
            return info[k]
    for v in info.values():
        if isinstance(v, dict):
            u = download_url(v)
            if u:
                return u
    return None


def archive(name):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        for rel, p in files(os.path.join(SKILLS, name)):
            tar.add(p, arcname=f"{name}/{rel}", recursive=False)
    return buf.getvalue()


def upload(page_id, name):
    data = archive(name)
    b = uuid.uuid4().hex
    body = (f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"{name}.tar.gz\"\r\n"
            f"Content-Type: application/gzip\r\n\r\n").encode() + data + f"\r\n--{b}--\r\n".encode()
    return request("POST", f"/ai/skills/{page_id}/upload", body,
                   {"Content-Type": f"multipart/form-data; boundary={b}"})


def extract(url, dest):
    with urllib.request.urlopen(url, timeout=60) as r:
        data = r.read()
    with tarfile.open(fileobj=io.BytesIO(data), mode="r:gz") as tar:
        for m in tar.getmembers():
            if not (m.isfile() or m.isdir()) or m.name.startswith("/") or ".." in m.name.split("/"):
                sys.exit(f"Refusing unsafe archive entry: {m.name}")
        if hasattr(tarfile, "data_filter"):
            tar.extractall(dest, filter="data")
        else:
            tar.extractall(dest)
    tops = [d for d in os.listdir(dest) if not d.startswith(".")]
    if os.path.isfile(os.path.join(dest, "SKILL.md")):
        return dest
    if len(tops) == 1 and os.path.isfile(os.path.join(dest, tops[0], "SKILL.md")):
        return os.path.join(dest, tops[0])
    sys.exit("Downloaded archive has no SKILL.md")


def keep_frontmatter(md_path, local_md):
    """Keep the repo's frontmatter: Notion's download drops notion_page_id and replaces the
    trigger description with an AI summary. Only the body comes from Notion."""
    fm = re.compile(r"^---\n.*?\n---\n", re.S)
    text = open(md_path, encoding="utf-8").read()
    ours = fm.match(open(local_md, encoding="utf-8").read())
    text = ours.group(0) + fm.sub("", text, count=1)
    open(md_path, "w", encoding="utf-8").write(text)


# ---------- commands ----------

def changes(name, page_id, state, info=None):
    info = info or remote(page_id)
    last = state.get(name, {})
    return info, (info.get("version_id") != last.get("version_id")), (local_hash(name) != last.get("local_hash"))


def status(skills, state):
    for name, pid in skills.items():
        _, r, l = changes(name, pid, state)
        if name not in state:
            msg = "never synced: run push or pull"
        else:
            msg = {(False, False): "in sync", (True, False): "changed in Notion: pull",
                   (False, True): "changed in the repo: push",
                   (True, True): "changed in both: review, then push or pull with --force"}[(r, l)]
        print(f"{name}: {msg}")


def push(skills, state, force):
    for name, pid in skills.items():
        _, r, _ = changes(name, pid, state)
        if r and name in state and not force:
            print(f"{name}: changed in Notion since the last sync. Pull first, or push --force to overwrite.")
            continue
        res = upload(pid, name)
        state[name] = {"version_id": res.get("version_id"), "local_hash": local_hash(name)}
        save_state(state)
        print(f"{name}: pushed ({res.get('status')}, version {str(res.get('version_id'))[:12]})")


def pull(skills, state, force):
    for name, pid in skills.items():
        info, r, l = changes(name, pid, state)
        if l and name in state and not force:
            print(f"{name}: changed in the repo since the last sync. Push first, or pull --force to overwrite.")
            continue
        url = download_url(info)
        if not url:
            sys.exit(f"{name}: no download URL in the response: {sorted(info)}")
        with tempfile.TemporaryDirectory() as tmp:
            src = extract(url, tmp)
            dst = os.path.join(SKILLS, name)
            keep_frontmatter(os.path.join(src, "SKILL.md"), os.path.join(dst, "SKILL.md"))
            for rel, p in list(files(dst)):
                os.remove(p)
            shutil.copytree(src, dst, dirs_exist_ok=True)
        state[name] = {"version_id": info.get("version_id"), "local_hash": local_hash(name)}
        save_state(state)
        print(f"{name}: pulled (version {str(info.get('version_id'))[:12]}). Review with git diff.")


def main(argv):
    if not argv or argv[0] not in ("status", "push", "pull"):
        sys.exit(__doc__)
    cmd, rest = argv[0], argv[1:]
    force = "--force" in rest
    skills = local_skills([a for a in rest if a != "--force"])
    if not skills:
        sys.exit("No skills with notion_page_id in .claude/skills/")
    state = load_state()
    {"status": lambda: status(skills, state),
     "push": lambda: push(skills, state, force),
     "pull": lambda: pull(skills, state, force)}[cmd]()


if __name__ == "__main__":
    main(sys.argv[1:])
