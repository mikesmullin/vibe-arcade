# THE $100K RUN — game proposal

*Game-Anything-style educational game. Working title; alternatives below.*

## The learner (design brief)

- Technical generalist founder; can automate any process with AI/robotics.
- Weak in: **market research, marketing, sales**.
- Goal state: choose a business with a TAM large enough to reach **$100K/mo**,
  and find a repeatable path to get there.
- The game must teach the three weaknesses *by forcing decisions in them*,
  while making the automation strength real but **not sufficient**.

## One-line pitch

A 24-month turn-based business roguelite: scout hidden markets, validate with
probes, build fast with automation, then fight the real bottleneck —
distribution — to hit $100K MRR before you run out of runway.

## Core loop

**Scout → Validate → Build → Go-to-market → Scale → Reflect** (repeat with a
better strategy; seeded RNG so any run can be replayed and compared).

- 24 months. Each month = **2 action slots** + passive ops (revenue collects,
  burn runs). Time and money are the two scarce resources; every probe,
  campaign and hire costs one or both.
- Start capital: e.g. $60K runway. Runway hits $0 → loss + autopsy debrief.
- Win: **$100K MRR by month 24**. Ending tier depends on margin, runway left,
  and whether you sold / bootstrapped / pivoted.

## Phase 1 — Scout (the market-research lesson)

A deck of ~30 business **market cards** (seeded; draw 8, keep up to 3).
Each card shows a tempting visible face and hides 5 stats:

| Hidden stat | Teaches |
| --- | --- |
| TAM (bottom-up: customers × price) | bottom-up beats top-down |
| Willingness to pay / price point | revenue ≠ units |
| Competition intensity | crowded markets raise CAC |
| Sales cycle length | enterprise TAM ≠ reachable in 24 mo |
| Churn + automation leverage | margin & scalability of the model |

- Visible faces deliberately include **top-down bait** ("$48B industry —
  just 0.001% is $480K!") that is mathematically unreachable. 3–5 cards per
  run are traps: big TAM, but SOM reachable ≤ $100K/mo in 24 months is false.
- **Research probes** (action slot, cost $ and weeks): competitor revenue
  teardown, 10 customer interviews, search-volume check, **pre-sell/pilot
  offer**. Each reveals one hidden stat; accuracy scales with your market
  research skill (starts 1/5 — your weakness). Committing to a card you never
  probed = flying blind on churn and sales cycle.
- The $100K gate: you may only *commit* if your estimated reachable SOM ≥
  $100K/mo. Wrong estimate → you chase a mirage and burn months discovering it.

Sample cards (real-ish numbers, bottom-up):

1. **AI voice reception for dental clinics** — ~42K US clinics × $300/mo
   → $12.6M/mo SAM; need ~0.8% share. Short sales cycle, high automation
   leverage. A *solvable* card.
2. **Enterprise predictive maintenance** — $9B industry bait; 12–18 mo sales
   cycle, 40 competitors. Trap: TAM huge, unreachable in the run.
3. **Compliance automation for food trucks** — 300K operators but $20/mo
   willingness to pay → needs 5K customers in 24 mo. Trap: price floor.
4. **AI bookkeeping for e-commerce sellers** — mid TAM, community-sellable,
   medium competition. Workable but CAC-heavy without marketing skill.
5. **Custom robotics integration (services)** — fast revenue, hours-based,
   no scale ceiling until you productize. Teaches services-vs-product.
6. **Robot window-cleaning routes** — small TAM, high ticket. Lifestyle trap.

## Phase 2 — Build (the strength lesson)

- MVP quality vs speed tradeoff; your **automation perk** cuts build time and
  opex ~50%, and raises margin on every card with automation leverage.
- The lesson lands in numbers: automation improves **margin and scalability,
  never distribution**. A high-leverage card with a long sales cycle still
  loses to a mediocre card with fast distribution.

## Phase 3 — Go-to-market (the marketing lesson)

- Channels: cold outreach, paid ads, content/SEO, communities, partnerships,
  marketplaces. Each hides a **CAC range**, time-to-first-result, and a
  **ceiling bounded by the card's TAM**.
- Weakness simulation: your marketing skill (1/5) multiplies CAC ~1.5× and
  slows learning. Fixes are real founder tradeoffs:
  - take a course (cheap, costs months),
  - hire a growth marketer (effective, adds burn),
  - learn by doing (skill creeps up per campaign).
- Funnel viz per month: impressions → clicks → trials → paid, with
  conversion rates. **Price slider = positioning**: higher price raises LTV,
  lowers conversion, changes which channels work.
- Dashboard after each month shows CAC : LTV and payback months — the two
  numbers the game keeps whispering until you internalize them (≥3:1,
  payback < 12 mo).

## Phase 4 — Sales & scale

- High-ticket cards get **pipeline mechanics**: deals with stages, win-rate
  checks, cycle delays; your sales skill (1/5) bites here until trained/hired.
- Churn vs growth: MRR simulation each month; whale inbound events are
  sales-skill checks.
- Random events: competitor launch, viral thread, churn spike, recession,
  a marketplace algorithm change.

## Endings

- **Win tiers**: sold the company / bootstrapped cash-flow machine /
  lifestyle business (honest — the game labels a $100K/mo solo business as a
  win *and* shows its fragility).
- **Loss**: runway $0 → autopsy screen listing the month things broke.
- Always available: sell the MVP, fall back to consulting (safe ending),
  or pivot to another kept card (costs months).

## Reflect layer (Game-Anything's step 4)

End-of-run debrief:
- MRR / burn / CAC / LTV per-month chart, decisions marked.
- "Decisions that mattered" list — each mapped to the framework it exercised
  (TAM check, SOM vs target, CAC:LTV, payback, channel ceiling,
  founder-market fit, automation-as-margin-not-GTM).
- Coach notes: what the optimal play was on this seed, and the counterfactual.
- Replay same seed with different decisions.

## Knowledge encoding

`knowledge.json`-style sidecar (borrowed from Game-Anything's structure,
without their harness): every mechanic → the real-world principle and a
source (bottom-up TAM, CAC:LTV, payback period, channel-product fit,
services-vs-product ceiling). Powers the debrief and an optional
`sandbox` mode that reveals all stats to study the math.

## Tech plan (your constraints)

- **No Node, no Python, no Playwright.**
- Single self-contained browser game: `index.html` + `game.js` + `style.css`
  (vanilla JS, zero deps, no build step). Seeded RNG, `?seed=` param,
  localStorage save/replay.
- Served by a ~15-line Bun static server (`server.mjs` using `Bun.serve`),
  `bun run server.mjs` → http://localhost:8091.
- Verified in the **VS Code integrated browser** (own tab; screenshots,
  console, `?seed=` replays).
- Optional later: expose the sim as a Gym-style `reset/step` env in JS for
  agent play (Game-Anything's AI-practice angle) — same JS, no Python needed.

## Concept alternatives considered

- **B. TAM Detective** — investigation/deduction game: each business is a
  case file; gather evidence, estimate reachability of $100K/mo. Pure
  market-research trainer. Lighter; teaches only one of your three weaknesses.
- **C. Founder Draft** — card roguelite: businesses are drafted like cards,
  months are mana, events are hazards. Faster/arcadey; shallower on
  marketing/sales math.
- **Recommendation: A**, with C's seeded-replay and deck-draft DNA. B becomes
  the tutorial for Phase 1 if A's market phase feels too abstract.

## Open questions

1. Title: *The $100K Run* / *Venture Scout* / *Founder's Fumble* / your pick?
2. Depth: full 4-phase sim (bigger build) vs Phase 1+3 only (market research
   + marketing, skip sales pipeline)?
3. Art style: clean "dashboard/terminal" minimal (fits business sim, fastest
   to build) vs illustrated card-art look?
4. Scope check: single English, desktop-first, 60fps-not-needed DOM/Canvas UI.
   OK?
---

## STATUS — built 2026-12-06 (see `100k-run/`)

Decisions taken: **title "The $100K Run"**, **full 4-phase scope**, **minimal
terminal-dashboard art**. Stack: vanilla JS + Bun static server (no Node deps,
no Python, no Playwright); verified in the VS Code integrated browser and by a
headless balance harness (`bun test-sim.mjs`).

Added beyond the original sketch, from the source material:

- **Idiot Index vehicle classes** on every market card (labor-heavy /
  easy-low / expert-dependent / moat-built / easy-high arbitrage), with an
  in-game reference screen and a debrief "vehicle check" (Buffett's boat:
  was the card's reachable share even big enough?).
- **Headcount-per-$10K-MRR** stat so labor-heavy cards die on payroll even
  when top-line TAM "looks reachable" (the `smb-agency` trap card).
- **Capacity ceilings** for expert-class cards ("great job, weak asset").
- **Case files** (Wingstop / DQ / Dunkin' / Foot Locker / McDonald's /
  late-night TV) as one-line debrief epilogues — popular-source summaries,
  explicitly not audited data.
- Data is **plausible bottom-up estimates** per card (`note` shows the math).
  Next step when wanted: real County-level data (Census/ACS, BLS), starting
  with Salt Lake County.
