# proposal.json

One file per proposal at `proposals/<slug>/proposal.json`. Start from `proposals/cozmicgo/proposal.json` (the reference proposal) and replace the content; the examples below are taken from it. Limits in the comments follow the CozmicGo page: if a block needs more, cut it.

Text fields accept `<b>`, `<em>`, `<i>`, `<br>` and `<span class="hl">` (purple highlight, the last words of the cover headline). Everything else is plain text. Fields marked "optional" can be left out.

```jsonc
{
  "lang": "en",                          // "en" or "es": all labels follow it
  "client": { "company": "CozmicGo", "contact": "Nathan Kohrs", "role": "Founder", "location": "Las Vegas",
              "logo": "clients/cozmicgo.png",          // optional: under template/assets/, black (recolor white logos)
              "logo_height": 40 },                     // optional: cover logo height in px (default 26) for tall logos
  "prepared_by": ["abel", "paula"],      // ids from data/team.json
  "team": [],                            // extra team members in Team
  "notion_page_id": "",                  // the row in Notion Proposals
  "clients": ["animalz", "digital-seniority", "henkel"],   // logo grid, ids from data/clients.json, most relevant first
  "date": "2026-11-23", "valid_until": "2026-12-07", "start": "Week of November 30",

  // 1. A simple first screen: eyebrow, headline, intro, two cards, footer line (automatic). Nothing else.
  "cover": {
    "tag": "Implementation proposal",
    "headline": "An operating system for<br><em>your next</em> <span class=\"hl\">20 people.</span>",
    "lede": "A fixed-scope plan to turn the Notion workspace you started into ... Based on our session on November 17.",   // two sentences at most
    "goal": { "h": "Ready before the team arrives", "p": "Every new teammate knows what they own and how to do it." },   // card "The goal"
    "price_note": "Four milestones, fixed fee. Starts the week of November 30.",   // card "Duration" (weeks computed): milestones, fixed fee, start week
    "show_price": false                  // always false: no price on the first screen (the template default true is legacy)
    // legacy alternative to "goal": "glance": [ { "k": "", "h": "", "p": "" } ] (3 items)
  },

  // 2. Context with numbers and an illustration
  "context": {
    "title": "What we<br><em>heard.</em>",
    "lede": "Who they are and the core problem, about three sentences, <b>one idea in bold.</b>",
    "stats": [ { "n": "2", "t": "founders running everything today" },
               { "n": "10 to 20", "t": "teammates over the next 12 months" },
               { "n": "5", "t": "teamspaces you already set up in Notion" } ],   // 3, from the transcripts
    "pains_title": "Three things to solve <em>before</em> the team grows.",       // "The challenge", one italic word
    "illustration": "too-many-apps",                                              // the challenge illustration, between the title and the cards
    "pains": [ { "k": "Ownership", "h": "The business lives with two people",
                 "it": "\"What they're responsible for and what they're accountable for.\"",
                 "p": "New hires need to see what they own ... without asking a founder each time." } ],   // 3 at most, numbered automatically
    "quote": { "text": "We want to build for our next 20 people, not 200.", "who": "Nathan Kohrs, Founder" },   // the decision-maker
    "opportunity": "Why now, two sentences, <b>one idea in bold</b>."           // "The opportunity"
  },

  // 3. Goal: lead sentence, Notion view prototype, outcome cards
  "focus": {
    "nav": "Goal",                                                       // menu name (default "Focus")
    "title": "What changes<br><em>for your team.</em>",
    "statement": "<b>A workspace where a new teammate understands CozmicGo, knows what they own, and can run a trip without asking the founders.</b>",
    "dashboard": {                                                       // the illustrative Notion view: the one the decision-maker opens every day
      "title": "Founders dashboard",
      "crumb": ["CozmicGo", "Operations"],                               // Client / Area (the title is added as the view)
      "views": [ { "t": "Overview", "icon": "dash" }, { "t": "Trips", "icon": "plane" }, { "t": "Pipeline", "icon": "bars" }, { "t": "Team", "icon": "users" } ],
      "rows": [
        [ { "type": "bars", "title": "Leads pipeline", "icon": "bars", "items": [["New", 24, "purple"], ["Contacted", 15, "magenta"], ["Call", 9, "orange"], ["Deposit", 6, "green"]] },
          { "type": "donut", "title": "Spots booked, next trip", "icon": "donut", "center": "14/20", "center_label": "spots",
            "segments": [["Booked", 14, "purple"], ["On hold", 3, "magenta"], ["Open", 3, "grey"]] },
          { "type": "bars", "title": "Trip tasks", "icon": "check", "items": [["To do", 12, "grey"], ["Doing", 8, "amber"], ["Done", 31, "purple"]] } ],   // row 1: three small charts
        [ { "type": "list", "title": "Upcoming trips", "icon": "plane",
            "items": [ { "t": "Tulum retreat", "s": "March 12 to 16 · Host: Maya", "pill": "On track", "status": "ok" } ] },   // status: ok | pen | rev | plan
          { "type": "list", "title": "Due this week, each with an owner", "icon": "users",
            "items": [ { "t": "Confirm the hotel block for Tulum", "s": "Andrea · Friday", "who": "AN", "color": "purple" } ] } ]   // row 2: two short lists (3 to 4 items)
      ],
      "foot": { "label": "Tulum retreat readiness", "pct": 72, "note": "Every task has an owner and a due date" },   // optional progress line
      "caption": "Illustrative view. Trips, people and numbers are examples; the real dashboard is defined in the blueprint."
    },
    // colors: purple, magenta, orange (brand, main data); green, amber, grey (statuses and neutral values only)
    // icons: dash, bars, donut, line, list, check, users, plane
    // client's words, invented but believable data, never real data; everything shown is covered by a phase
    "benefits": [ { "icon": "purple-shape", "h": "A structure you approve first", "p": "You and Andrea sign off the blueprint before we build, and every database in it has a purpose and an owner." },
                  { "icon": "magenta-shape", "h": "Answers in two clicks", "p": "A new teammate finds what they own and the SOPs for it in two clicks." } ],
                  // 6 at most, the first is the approval step; icons cycle purple-shape, magenta-shape, orange-cross
    "why": "These six outcomes are the acceptance criteria for the four milestones below ...",   // one line
    "mockups": [ {                                                       // optional, only when the team asks: one Notion AI chat
      "type": "chat", "label": "Notion AI",
      "q": "Their real question",
      "a": "The actual answer, specific and plausible (illustrative), not a description of where it is",
      "sources": [ { "t": "Document that supports it", "icon": "google drive" } ],   // shown as link chips; plain names also work
      "suggestions": [ { "icon": "meetings", "q": "Another question in their words" } ],   // icons: meetings, goals, team, ask
      "reads": ["Google Drive", "Meeting notes", "Product catalog", "OKRs", "Team boards"]   // logos in MK_ICONS (build.py); unknown names get a document icon
    } ]
    // legacy alternative to "benefits": "asked" / "recommend" lists (two columns)
  },

  // 4. A simple breakdown of scope and price: no tables, no long paragraphs
  "proposal": {
    "title": "What we'll build<br><em>and what it costs.</em>",
    "intro": "Each milestone has its own price and they add up to one fixed fee. <b>Includes three months of Notion Business at no cost, on a new workspace.</b>",
    "currency": "USD",
    "phases": [ {
      "id": "blueprint", "name": "Discovery and blueprint",
      // no "tag": the client pays every phase. Add "tag": "optional" only when the team explicitly offers that phase as optional (shows an "Optional" label)
      "price": 500, "weeks": 1,          // weeks 0 if it runs in parallel; "duration" text overrides
      "illustration": "map",             // map (discovery, audit), build, scale (training)
      "summary": "We learn how CozmicGo runs today, review the workspace you started and agree on the structure before building.",   // one or two sentences
      "deliverables": [ { "h": "Working session", "p": "A session with you and Andrea to walk through how a trip runs ..." },
                        { "h": "Workspace review", "p": "What to keep, change or remove in the teamspaces and pages you already created." },
                        { "h": "Architecture blueprint", "p": "A document with the teamspaces, the databases and how they connect." } ],
                        // 3 to 5; "h" two or three words that stand on their own, "p" one line, opens on the item
      "you_do": ["Join the working session", "Give us access to the workspace and your leads sheet", "Approve the blueprint"]   // "Your part", up to 3
    } ],
    "included": ["Three months of Notion Business at no cost, on a new workspace", "One working session with you every week"],   // short items
    "excluded": ["Notion licenses after the three-month trial", "External AI agents and integrations with other tools (defined in the roadmap, subject to technical feasibility)"],
    "guarantee": "Two weeks of async support after the last delivery to fix issues within the delivered scope, at no extra cost."
  },

  "payment": {
    "deposit_pct": 50,
    "schedule": "50% when you accept (USD 1,250), 50% on delivery (USD 1,250). By bank transfer, or by card through Stripe with a 4% card fee.",
    "stripe_url": "https://buy.stripe.com/..."   // deposit + card fee, see step 6 of SKILL.md
  },

  "next_steps": [ { "when": "Today", "h": "Accept and send the deposit", "p": "Right here, below." },
                  { "when": "Once we receive it", "h": "Sign the NDA", "p": "..." },   // only when they share sensitive data
                  { "when": "After the NDA", "h": "Kickoff", "p": "We email you the kickoff link and book the first working session." } ],
  "closing": "We're ready to build<br><em>your Eureka moment.</em>",
  "closing_illustration": "team-work"
}
```

Also supported, rarely used: phase `visual` (SVG from `template/visuals/`), phase `callout`, `proposal.examples` (screenshots), other mockup types (`ask`, `notes`, `progress`), `focus.illustration`, `context.pains_label`, `duration_label`, `about_title`. See `build.py`.

Section order is fixed: Cover, Context, Goal (if `focus`), Proposal, Team, Start. Terms in the accept block come from `data/company.json`, plus the payment schedule.
