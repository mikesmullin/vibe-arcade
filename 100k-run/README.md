# THE $100K RUN

A 24-month business roguelite that teaches **market research, marketing and
sales** by making them the game — built for a technical founder who can
automate anything but wants to find a business that reaches **$100K/mo**.

Design rationale: `../GAME_PROPOSAL.md`.

## Run it

```sh
bun server.mjs          # → http://localhost:8091
bun server.mjs 9000     # custom port
```

No build step, no dependencies, no Python. Open in any browser; add
`?seed=foo` to replay a run. Saves live in `localStorage` (continue from the
title screen).

Headless balance test (no browser needed):

```sh
bun test-sim.mjs
```

## The loop

**Scout → Validate → Build → Go-to-market → Scale → Reflect.**
24 months, 2 action slots per month, $60K start. Win: $100K MRR by month 24.

- **Scout** — a hand of market cards. Each hides its true numbers (bottom-up
  TAM, price, competition, sales cycle, churn, automation leverage,
  headcount-per-$10K). Visible faces carry deliberate *top-down bait*
  ("$48B industry — 0.001% is $480K!"). Probes reveal stats with error that
  shrinks as your research skill grows.
- **Build** — three MVP tiers. Your automation perk discounts cost up to 40%,
  but automation buys margin and scale, *never* distribution.
- **Go-to-market** — five channels with hidden CAC (±15% noise), hard
  per-channel ceilings, and a ticket-size fit rule. Your weak marketing
  multiplies CAC until you take courses, hire, or grind campaigns.
  High-ticket cards run a **pipeline**: deals close after a delay and die if
  unworked.
- **Scale/Survive** — price slider (LTV vs churn vs win-rate), automate-ops
  stacks, hires, consulting months (opportunity cost), pivot, sell-the-MVP.
- **Reflect** — debrief: MRR/capital chart, vehicle check (was your card's
  reachable share even big enough?), the frameworks your decisions
  exercised, and the full deck ranked by potential.

## Acronym glossary (hover)

Financial/accounting acronyms in the UI — **MRR, CAC, LTV, CAC:LTV, TAM,
SAM, SOM, P&L** — carry a dotted underline; hovering shows a native tooltip
explaining the term and the rule of thumb the game enforces (e.g. CAC:LTV ≥
3:1, bottom-up vs top-down market sizing). Implemented in `src/abbr.js`: a
MutationObserver wraps tokens in `<span class="abbr" title="…">` as any text
enters the DOM, so logs, modals, coach advice and the debrief are covered
without touching every template.

## Bots (top-right HUD toggles)

- **🤖 BOT** — an autoplay bot that plays while you watch: probes before
  committing, builds to budget, rotates channels before their ceilings
  saturate, works pipelines, hires/trains when rich, consults when runway is
  thin. `1×/2×/4×` speed chip next to it. It logs its reasoning as `[bot]`
  lines; month-end report modals are suppressed while it plays so the board
  stays readable.
- **🎓 COACH** — tutorial bot and **step machine**: a fixed panel (bottom-right)
  explains the current trade-off in plain words, **highlights the exact UI
  element** it means (amber pulse), and its **DO IT** button executes the
  suggested move. Every click re-plans: probes in order (search → interviews →
  pre-sell), commit, build to budget, run affordable campaigns (never more
  than capital allows), work pipelines, consult in runway crises, close the
  month silently with the P&L summary shown in the panel, and fall back to
  “end month” in dead ends so play never stalls. A whole run can be completed
  clicking only that button (verified: seed `foxtrot` → TARGET HIT, 54 clicks,
  no stuck steps). It also warns on sub-3:1 CAC:LTV, headcount-heavy and
  capacity-capped vehicles, and comments on last month's events.

Both are testable headlessly via `window.__bots`.

## Data & the Idiot Index

Cards are tagged with the five **Idiot Index** vehicle classes
(labor-heavy commodity / easy-low / expert-dependent / moat-built /
easy-high arbitrage) — see `src/data.js` `QUADRANTS` and the in-game
reference screen (▦ button). Reachability math:
`shareCap = 0.06 − 0.01·(comp−1) − 0.006·(cycle−1)`, capped by personal
capacity for expert cards; `potential = shareCap × customers × price`.

Numbers are **plausible estimates**, not audited data — order-of-magnitude
bottom-up figures per card (`note` field shows the math). Planned upgrade:
replace with real bottoms-up data (Census/ACS county counts, BLS,
industry associations), starting with Salt Lake County.

## Layout

```
index.html      screens: title / idiot index / help / game / ending / debrief
style.css       minimal terminal-dashboard aesthetic (no images, no fonts)
src/data.js     26 market cards, channels, probes, events, knowledge, quadrants
src/engine.js   seeded RNG (replays are exact), actions, monthly P&L, debrief
src/ui.js       rendering + modals (custom DOM confirms, no alert/confirm/prompt)
test-sim.mjs    headless balance harness: reachable decks win, capped decks don't
server.mjs      20-line Bun static server
```

## Verified

- Headless: 12/12 seeds deterministic; reachable-strategy bot wins ~40%
  (skill matters); capped-card bot wins 0/8; labor-trap card
  (`smb-agency`) burns runway on headcount even though its top-line TAM
  "looks reachable".
- Browser (VS Code integrated, localhost): title → probe → commit (custom
  confirm modal) → build → campaign modal → monthly report → ending →
  debrief; save/continue across reloads; zero console errors.