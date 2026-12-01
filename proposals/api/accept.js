// POST /api/accept
// Called by the "Accept proposal" block. Recomputes the accepted scope from the
// proposal's own data (never trusts prices from the browser), then:
//   1. emails the client the payment details: bank transfer or card through Stripe (copy to the team)
//   2. posts a Slack message, if SLACK_WEBHOOK_URL is set
//
// Environment variables (Vercel project settings):
//   RESEND_API_KEY     required to send email (resend.com, domain eureka.ceo verified)
//   EMAIL_FROM         e.g. "Eureka <proposals@eureka.ceo>"
//   TEAM_EMAIL         copy of every acceptance, e.g. team@eureka.ceo
//   SLACK_WEBHOOK_URL  optional
//   NOTION_TOKEN       Notion internal integration secret, connected to the Proposals [d] database.
//                      When set and the proposal has notion_page_id, the row's Status changes to
//                      Accepted, with "Accepted on" and "Accepted by" filled in.
//
// GET /api/accept?proposal=<slug>
// Returns whether the proposal is already accepted, read from its Notion row (Status, Accepted on,
// Accepted by). The page calls it on load: once accepted, everyone who opens the link sees the
// confirmation and the payment details instead of the form, and a second POST can't overwrite it.
const fs = require('fs');
const path = require('path');

const T = {
  en: {
    subject: (c) => `Proposal accepted: next steps with Eureka (${c})`,
    hi: (n) => `Hi ${n},`,
    thanks: (c) => `Thank you for accepting the proposal for ${c}. Here's everything you need to get started.`,
    scope: 'Accepted scope', total: 'Total', deposit: 'Deposit to send now', ref: 'Payment reference',
    memo: 'Please add the reference to the transfer memo so we can match your payment.',
    bank: 'Option 1: bank transfer', card: (p) => `Option 2: card through Stripe (+${p}% fee)`, cardAmt: 'Amount with the card fee',
    cardPay: 'Pay with card', cardSoon: 'We will send you the card payment link shortly.',
    after: 'As soon as we receive your payment, we will email you the next steps, including the link to book your kickoff.',
    bye: 'The Eureka team', view: 'View the proposal',
  },
  es: {
    subject: (c) => `Propuesta aceptada: próximos pasos con Eureka (${c})`,
    hi: (n) => `Hola ${n},`,
    thanks: (c) => `Gracias por aceptar la propuesta para ${c}. Aquí tienes todo lo necesario para empezar.`,
    scope: 'Alcance aceptado', total: 'Total', deposit: 'Anticipo a enviar', ref: 'Referencia de pago',
    memo: 'Incluye la referencia en el concepto de la transferencia para identificar tu pago.',
    bank: 'Opción 1: transferencia bancaria', card: (p) => `Opción 2: tarjeta a través de Stripe (+${p}% de recargo)`, cardAmt: 'Monto con el recargo',
    cardPay: 'Pagar con tarjeta', cardSoon: 'Te enviaremos el enlace de pago con tarjeta en breve.',
    after: 'Apenas recibamos tu pago, te enviaremos por email los próximos pasos, incluido el enlace para agendar el kickoff.',
    bye: 'El equipo de Eureka', view: 'Ver la propuesta',
  },
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (cur, n) => `${cur} ${Math.round(n).toLocaleString('en-US')}`;

function loadProposal(slug) {
  if (!/^[a-z0-9-]+$/.test(slug)) return null;
  const f = path.join(__dirname, '_proposals', `${slug}.json`);
  return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : null;
}

function emailHtml(P, a, scope, t) {
  const rows = (r) => r.map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#555">${esc(k)}</td><td style="padding:6px 0;font-weight:600">${esc(v)}</td></tr>`).join('');
  const banks = P.bank_accounts.map((b) => `<p style="margin:16px 0 4px;font-weight:700">${esc(b.label)}</p><table style="border-collapse:collapse;font-size:14px">${rows(b.rows)}</table>`).join('');
  const fee = P.card_fee_pct;
  const card = fee ? `<h3 style="color:#750FB4;margin:24px 0 6px">${esc(t.card(fee))}</h3>
  <p style="margin:0">${t.cardAmt}: <b>${money(P.currency, scope.deposit * (1 + fee / 100))}</b></p>
  <p style="margin:6px 0 0">${P.stripe_url ? `<a href="${esc(P.stripe_url)}" style="color:#750FB4;font-weight:700">${t.cardPay}</a>` : esc(t.cardSoon)}</p>` : '';
  return `<div style="font-family:Helvetica,Arial,sans-serif;color:#111;max-width:560px;line-height:1.5">
  <p>${esc(t.hi(a.name.split(' ')[0]))}</p>
  <p>${esc(t.thanks(P.company))}</p>
  <h3 style="color:#750FB4;margin:24px 0 6px">${t.scope}</h3>
  <ul style="padding-left:18px;margin:0">${scope.items.map((i) => `<li>${esc(i.name)}: ${money(P.currency, i.price)}</li>`).join('')}</ul>
  <p style="margin:10px 0 0">${t.total}: <b>${money(P.currency, scope.total)}</b></p>
  <h3 style="color:#750FB4;margin:24px 0 6px">${t.deposit}: ${money(P.currency, scope.deposit)}</h3>
  <h3 style="color:#750FB4;margin:24px 0 6px">${t.bank}</h3>${banks}
${card}
  <p style="margin:24px 0 0">${t.after}</p>
  <p style="margin:24px 0 0">${t.bye}<br><a href="${esc(P.url)}" style="color:#555">${t.view}</a></p>
</div>`;
}

// Statuses a proposal can be accepted from. Anything else (already Accepted, Rejected, Discarded...)
// is left alone, so a stray or repeated POST can't overwrite a decision made in Notion.
const OPEN_STATUSES = ['Sent', 'Follow Up Sent', 'Follow Up Required'];

const notionHeaders = () => ({ Authorization: `Bearer ${process.env.NOTION_TOKEN}`, 'Notion-Version': '2022-06-28', 'Content-Type': 'application/json' });

// Reads the proposal's Notion row. Returns null when Notion isn't set up for this proposal or can't be reached.
async function readNotion(P) {
  if (!process.env.NOTION_TOKEN || !P.notion_page_id) return null;
  const g = await fetch(`https://api.notion.com/v1/pages/${P.notion_page_id}`, { headers: notionHeaders() }).catch(() => null);
  if (!g || !g.ok) return null;
  const pr = (await g.json()).properties || {};
  const status = pr.Status && pr.Status.status && pr.Status.status.name;
  const on = pr['Accepted on'] && pr['Accepted on'].date && pr['Accepted on'].date.start;
  const by = ((pr['Accepted by'] && pr['Accepted by'].rich_text) || []).map((t) => t.plain_text).join('');
  // "Accepted by" is stored as "Name (email)"; only the name goes back to the page.
  return { status, accepted: status === 'Accepted', accepted_on: on || null, accepted_by: by.replace(/\s*\([^)]*@[^)]*\)\s*$/, '').trim() || null };
}

async function syncNotion(P, name, email, at) {
  const token = process.env.NOTION_TOKEN;
  if (!token || !P.notion_page_id) return 'skipped';
  const url = `https://api.notion.com/v1/pages/${P.notion_page_id}`;
  const headers = notionHeaders();
  const g = await fetch(url, { headers }).catch(() => null);
  if (!g || !g.ok) return 'error';
  const page = await g.json();
  const status = page.properties && page.properties.Status && page.properties.Status.status && page.properties.Status.status.name;
  if (!OPEN_STATUSES.includes(status)) return `unchanged (${status})`;
  const r = await fetch(url, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      properties: {
        Status: { status: { name: 'Accepted' } },
        'Accepted on': { date: { start: at } },
        'Accepted by': { rich_text: [{ text: { content: `${name} (${email})` } }] },
      },
    }),
  }).catch(() => null);
  return r && r.ok ? 'accepted' : 'error';
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') {
    const P = loadProposal(String((req.query && req.query.proposal) || ''));
    if (!P) return res.status(404).json({ error: 'Unknown proposal' });
    const n = await readNotion(P);
    if (!n) return res.status(200).json({ source: 'none', accepted: false });
    return res.status(200).json({ source: 'notion', accepted: n.accepted, accepted_on: n.accepted ? n.accepted_on : null, accepted_by: n.accepted ? n.accepted_by : null });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'GET or POST only' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  const P = loadProposal(String(b.proposal || ''));
  if (!P) return res.status(404).json({ error: 'Unknown proposal' });

  // Already accepted in Notion: nothing is overwritten, no email or Slack message goes out again.
  const before = await readNotion(P);
  if (before && before.accepted) {
    return res.status(409).json({ already: true, accepted_on: before.accepted_on, accepted_by: before.accepted_by });
  }
  const name = String(b.name || '').trim().slice(0, 120);
  const email = String(b.email || '').trim().slice(0, 200);
  if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Invalid fields' });

  // Fixed scope: every phase in the proposal is part of the price.
  const items = P.phases;
  const total = items.reduce((s, i) => s + i.price, 0);
  const scope = { items, total, deposit: (total * P.deposit_pct) / 100 };
  const t = T[P.lang] || T.en;
  const out = { ok: true, emailed: false, total, deposit: scope.deposit };

  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [email],
        bcc: process.env.TEAM_EMAIL ? [process.env.TEAM_EMAIL] : undefined,
        reply_to: process.env.TEAM_EMAIL || undefined,
        subject: t.subject(P.company),
        html: emailHtml(P, { name, email }, scope, t),
      }),
    }).catch(() => null);
    out.emailed = !!(r && r.ok);
  }

  out.notion = await syncNotion(P, name, email, new Date().toISOString());

  if (process.env.SLACK_WEBHOOK_URL) {
    await fetch(process.env.SLACK_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: `✅ ${P.company} accepted the proposal. ${name} (${email}). Scope: ${items.map((i) => i.name).join(', ')}. Total ${money(P.currency, total)}, deposit ${money(P.currency, scope.deposit)} pending. ${P.url}` }),
    }).catch(() => null);
  }

  return res.status(200).json(out);
};
