# Playbook

What has worked in accepted proposals (Nickel AI, Ofiuko, Rojo, SISU, Trolley.ai, SYNC, CozmicGo). Use it to shape the proposal, not as a script. Add a rule here only when the team asks for it or it shows up in two proposals.

**The reference is CozmicGo** (`proposals/cozmicgo/proposal.json`, live at `proposals.eureka.ceo/cozmicgo`). Every new proposal has its sections, its visual blocks and about its amount of text. If a block needs more text than its CozmicGo equivalent, cut it.

## Structure

Order: Cover, Context, Goal, Proposal, Team, Start. Minimal, important things first.

1. **A simple first screen** (`cover`). Eyebrow with the type of proposal (`tag`) and the client logo in black. One headline: a heavy roman line with two or three words in purple italic ("An operating system for<br>*your next* 20 people."). An intro (`lede`) of two sentences at most. Two cards only: **The goal** (`goal`, one short phrase) and **Duration** (weeks are computed; `price_note` says the milestones, fixed fee and start week: "Four milestones, fixed fee. Starts the week of November 30."). One footer line with client, contact, who prepared it, date and valid until (automatic). Set `show_price: false`: no pains, prices, lists or quotes on the first screen; the price first shows in Proposal.
2. **Context with numbers and an illustration** (`context`). "What we heard": about three sentences with one idea in bold. Three stat cards, a big number and one line each, from the transcripts ("2 / founders running everything today", "10 to 20 / teammates over the next 12 months"). "The challenge": a headline with one italic word ("Three things to solve *before* the team grows."), the `too-many-apps` illustration (the overwhelmed character surrounded by tool logos), then three numbered cards at most: a one-word kicker, a title, a client quote and one or two sentences. Then one pull quote from the decision-maker and a short "The opportunity" paragraph. Clients accept when they recognize themselves here.
3. **Goal: what changes for the team** (`focus`). One bold lead sentence, then an illustrative prototype of one Notion view (`focus.dashboard`, see below). After it, six outcome cards at most, each a short title and one sentence; the first is the approval step ("A structure you approve first"). These outcomes are the acceptance criteria, and `why` says so in one line.
4. **A simple breakdown of scope and price** (`proposal`). "What we'll build *and what it costs.*" with one intro line: each milestone has its price and they add up to one fixed fee. One card per milestone: number, title, price, weeks and "Included" (automatic), a summary of one or two sentences, 3 to 5 deliverables with titles of two or three words (the detail opens on the item), up to three "Your part" items, and one illustration. Audit or discovery first, then build, then training. No importance tags: the client pays the whole proposal. Only a phase the team explicitly offers as optional gets `"tag": "optional"`, which shows an "Optional" label.
5. **Total, included and not included.** The total block shows Total and Duration; the 50/50 split and transfer or card go in `payment.schedule`. Always both "Included" and "Not included", as short lists; clients read "not included" closely. No tables and no long paragraphs in this section.
6. **Guarantee.** One line: 2 weeks to 3 months of fixes within the delivered scope.
7. **Team and client logos.**
8. **Start.** Next steps (accept, deposit, NDA if needed, kickoff) and accept on the page.

## The Notion view prototype

- One view the decision-maker would open every day (CozmicGo: the Founders dashboard). Built with `focus.dashboard`: window frame, breadcrumb (Client / Area / View), tabs, a first row of three small charts, a second row of two short lists, and an optional progress line (`foot`).
- The client's own words for databases, statuses and items (trips, leads, hosts). The data is invented but believable; the caption says it is illustrative. Never real client data.
- Everything shown must be covered by a phase in the scope (CozmicGo's dashboard is a deliverable of milestone 3).
- Colors: brand colors (`purple`, `magenta`, `orange`) for the main data; `green`, `amber` and `grey` only for statuses and neutral values (done, in progress, open).
- **Optional, only when the team asks:** a Notion AI chat window (`focus.mockups`, type `chat`) with their real question, the answer and its sources, example questions, and what Notion reads. One box, never several.

## Design defaults

- Illustrations (`template/assets/illustrations/`): `too-many-apps` in The challenge, `map` discovery or audit, `build` build, `scale` training, `team-work` next to the closing. Phase drawings are small, on the left of the deliverables.
- Client logo in black (`client.logo`); `logo_height` for tall logos.

## Prices (USD)

- Standard: **audit or discovery 500**, **training 300**. The build carries the rest; split a large build into two milestones (CozmicGo: 700 and 1,000).
- Small teams (under 15 people): total usually 1,200 to 3,500. Migrations sit at the high end.

| Piece | Typical price | Duration | Seen in |
|---|---|---|---|
| Workspace audit and report | 1,500 | 2 to 3 weeks | Nickel AI |
| Discovery and roadmap (large org) | 1,500 | 2 weeks | Trolley.ai |
| Discovery and blueprint (small team) | 500 | 1 week | CozmicGo |
| Core implementation (small team) | 1,500 to 2,400 | 3 to 5 weeks | Ofiuko, SISU, Rojo, SYNC, CozmicGo |
| Data migration from Drive or Sheets | 500 | about 1 week | Ofiuko |
| Monthly build for large orgs | 4,000 to 6,000 a month | monthly | Trolley.ai |

- Credit what the client already paid for earlier work.
- Free months of Notion Business (partner benefit): confirm with the team and check the client didn't already get them. Show them in the Proposal intro and in "Included", on a new workspace.
- If asked for hours, give an average with a range.

## Payment and terms

- 50% on accepting, 50% on delivery. Monthly builds: start of each month. Big discoveries: 100% upfront.
- Bank transfer, or card through Stripe with a 4% fee.
- Deliverables count as accepted if there are no written objections within 5 business days of delivery (in `data/company.json` terms).
- Valid about two weeks; start the week after acceptance. NDA before the kickoff when they share sensitive data.

## Wording

Use:
- Two-line titles, second line in italics. Proposal section: "What we'll build / *and what it costs.*" (ES: "Lo que vamos a construir / *y lo que cuesta.*").
- Closing: "We're ready to build *your Eureka moment.*" / "Listos para construir *tu momento Eureka.*"

Avoid:
- Titles that need their detail to make sense ("Optimized operating guide" → "Your AI tools connected").
- "Products database" for product knowledge → "Product catalog and specs".
- "No AI credits" (Notion agents use credits) → "One plan, everything included".
- Vague exclusions → "Additional custom AI agents", "Moving media files out of Google Drive".
- Naming one of their team members in a pain.
