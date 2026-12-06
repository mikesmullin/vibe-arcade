// ============================================================
// THE $100K RUN — bots
//  🤖 PLAY BOT — plays the game while you watch
//  🎓 COACH BOT — re-plans after every interaction: explains the
//                 trade-off, highlights the UI, and its DO IT
//                 button executes the suggested next step, so a
//                 whole run can be completed clicking only that.
// Toggled from the HUD top-right. window.__bots for tests.
// ============================================================
import * as D from "./data.js";

const cardOf = (id) => D.CARDS.find((c) => c.id === id);
const PROBE_ORDER = ["search", "interviews", "presell"];

// Host UI API. Default = v1 DOM ui; the 3D version injects its own
// (world-space render/toast/endMonth) so bots never touch missing DOM.
let API = null;
export function setBotApi(api) { API = api; }
const api = () => API ?? { render: () => {}, toast: () => {}, endMonth: () => {} };

// shared card scoring: reachable + big enough beats everything
function scoreCard(card) {
  const pot = D.potentialMRR(card);
  if (!D.isReachable(card)) return pot * 0.05;
  return pot + (card.truth.salesCycle <= 3 ? 20000 : 0);
}
function bestCard(s) {
  return s.hand
    .map((id) => ({ id, c: cardOf(id), score: scoreCard(cardOf(id)) }))
    .sort((a, b) => b.score - a.score)[0];
}

// ============================================================
// PLAY BOT
// ============================================================
export class PlayBot {
  constructor(getGame) {
    this.getGame = getGame;
    this.active = false;
    this.speed = 1;
    this.timer = null;
    this.chRot = 0;
  }
  enable() {
    if (this.active) return;
    this.active = true;
    this.loop();
    api().toast("Play bot ON — watching it play. 🤖", "good");
  }
  disable(silent) {
    this.active = false;
    clearInterval(this.timer);
    this.timer = null;
    if (!silent) api().toast("Play bot off.");
  }
  loop() { this.timer = setInterval(() => this.tick(), 1000 / this.speed); }
  tick() {
    const g = this.getGame();
    if (!g) return;
    const s = g.state;
    if (s.ended) { this.disable(true); return; }
    if (s.slots <= 0) { api().endMonth(); return; }
    try { this.act(g, s); } catch (e) { console.error("[bot]", e); }
    api().render();
  }
  act(g, s) {
    if (s.phase === "gtm" && s.capital < 10000 && s.consults < D.CONSULT_MAX) {
      g.consult();
      g.log("[bot] runway thin — taking a consulting month.", "warn");
      return;
    }
    if (s.phase === "scout") {
      const pick = bestCard(s);
      if (!pick) { api().endMonth(); return; }
      const probes = s.probes[pick.id] ?? [];
      const next = PROBE_ORDER.find((p) => !probes.includes(p));
      if (next && probes.length < 2 && s.capital > 15000) {
        const r = g.probe(pick.id, next);
        if (r.ok) g.log(`[bot] probing "${pick.c.name}" before committing — ${next}.`, "info");
        return;
      }
      g.commit(pick.id);
      g.log(`[bot] committing to "${pick.c.name}" — reachable share ≈ $${Math.round(D.potentialMRR(pick.c) / 1000)}K/mo.`, "good");
      return;
    }
    if (s.phase === "build") {
      g.build(s.capital > 45000 ? 2 : s.capital > 25000 ? 1 : 0);
      return;
    }
    const co = s.company;
    if (co.deals.length) { g.workPipeline(); return; }
    const ids = D.CHANNELS.map((c) => c.id);
    for (let i = 0; i < ids.length; i++) {
      const id = ids[(this.chRot + i) % ids.length];
      const ch = D.CHANNELS.find((c) => c.id === id);
      const cap = ch.ceiling * g.shareCapCustomers(co.card);
      const used = co.channelCustomers[id] ?? 0;
      if (used < cap * 0.9) {
        this.chRot = (this.chRot + 1) % ids.length;
        const budget = Math.max(1500, Math.min(10000, Math.round((s.capital * 0.22) / 500) * 500));
        if (s.capital > budget + 2000) {
          g.campaign(id, budget);
          g.log(`[bot] ${ch.name}: $${budget.toLocaleString()} — spreading spend across channels (ceilings are real).`, "info");
          return;
        }
      }
    }
    if (s.capital > 80000 && s.skills.marketing < 3) { g.takeCourse("marketing"); return; }
    if (s.capital > 150000 && !co.hires.growth) { g.hire("growth"); return; }
    if (s.capital > 45000 && co.autoStacks < 2) { g.autoOps(); return; }
    api().endMonth();
  }
}

// ============================================================
// COACH BOT — a step machine: every DO IT re-plans the next step
// ============================================================
export class CoachBot {
  constructor(getGame) {
    this.getGame = getGame;
    this.active = false;
    this.highlightEl = null;
    this.redraws = 0;
  }
  enable() { this.active = true; this.update(); api().toast("Coach ON — click its button to play step by step. 🎓", "good"); }
  disable() { this.active = false; this.clearHl(); const p = document.getElementById("coach"); if (p) p.classList.add("hidden"); }

  clearHl() {
    if (this.highlightEl) this.highlightEl.classList.remove("bot-hl");
    this.highlightEl = null;
  }
  hl(selector) {
    this.clearHl();
    const el = selector && document.querySelector(selector);
    if (el) { el.classList.add("bot-hl"); this.highlightEl = el; }
  }

  update() {
    if (!this.active) return;
    const g = this.getGame();
    const panel = document.getElementById("coach");
    if (panel) panel.classList.remove("hidden");
    if (!g) return;
    const s = g.state;
    let advice = "", why = "", sel = null, doIt = null, doLabel = "DO IT";

    // fresh monthly P&L summary, so silent closes still inform
    const rep = s.lastReport;
    const summary = rep && rep.month === s.month - 1 && !s.ended
      ? (() => { const pl = rep.lines.find((l) => l.startsWith("P&L:")); return pl ? `Month ${rep.month}: ${pl.replace(/^P&L:\s*/, "")} · ` : ""; })()
      : "";

    if (s.ended) {
      advice = "Run over. The debrief maps every decision to the framework it exercised.";
      why = "Replay the same seed (?seed=) and play it differently — or open the debrief to read the lessons.";
      this.clearHl();
    } else if (s.slots <= 0) {
      // nothing else is actionable until the month closes
      advice = `Out of action slots — close month ${s.month}.`;
      why = "The close collects revenue, applies churn and burn, and refreshes your two slots. Watch CAC:LTV and runway before you spend again.";
      sel = "#btn-endmonth";
      doIt = () => { api().endMonth(true); api().render(); };
      doLabel = "END MONTH";
    } else if (s.phase === "scout") {
      const pick = bestCard(s);
      if (!pick) {
        advice = "Empty hand — scout new deals.";
        doIt = () => { g.redrawHand(); api().render(); };
        doLabel = "SCOUT";
        sel = "#col-actions .act";
      } else {
        const probes = s.probes[pick.id] ?? [];
        const next = PROBE_ORDER.find((p) => !probes.includes(p));
        const P = next && D.PROBES.find((x) => x.id === next);
        const idx = s.hand.indexOf(pick.id);
        if (P && probes.length < 2 && s.capital > P.cost + 2000) {
          advice = `Probe “${pick.c.name}” — ${P.name} ($${P.cost}). ${P.desc}`;
          why = probes.length === 0
            ? "Committing blind hides churn and sales cycle — the two numbers that kill runs. Probe error shrinks as research skill grows."
            : `${probes.length} probe(s) done on this card. ${P.name} reveals what's still hidden: ${P.reveals.join(", ")}.`;
          sel = `#col-board .mcard:nth-child(${idx + 1})`;
          doIt = () => { g.probe(pick.id, next); api().render(); };
          doLabel = `PROBE $${P.cost / 1000}K`;
        } else if (!D.isReachable(pick.c) && this.redraws < 2 && s.capital > 5000) {
          advice = `This hand's best card tops out ≈ $${Math.round(D.potentialMRR(pick.c) / 1000)}K/mo — under the $100K target. Scout a new hand ($1K), or commit anyway and accept the ceiling.`;
          why = D.QUADRANTS[pick.c.quadrant].desc;
          sel = `#col-board .mcard:nth-child(${idx + 1})`;
          doIt = () => { this.redraws += 1; g.redrawHand(); api().render(); };
          doLabel = "SCOUT NEW HAND";
        } else {
          const pot = D.potentialMRR(pick.c);
          advice = `Commit to “${pick.c.name}”? Reachable share ≈ $${Math.round(pot / 1000)}K/mo ${D.isReachable(pick.c) ? "(enough for $100K)" : "(too small for $100K — the vehicle check fails)"}.`;
          why = D.QUADRANTS[pick.c.quadrant].desc;
          sel = `#col-board .mcard:nth-child(${idx + 1})`;
          doIt = () => { g.commit(pick.id); api().render(); };
          doLabel = "COMMIT";
        }
      }
    } else if (s.phase === "build") {
      const card = g.card();
      const tier = s.capital > 45000 ? 2 : s.capital > 25000 ? 1 : 0;
      const cost = D.buildCost(card, tier);
      advice = `Build ${D.MVP[tier].name} ($${Math.round(cost / 1000)}K). ${tier === 0 ? "Cheap, but q1 quality inflates CAC ×1.15 and churn ×1.15." : tier === 2 ? "Polished is comfy — but it's capital you'll want for CAC later." : "Balanced tier keeps runway for acquisition."}`;
      why = "Your automation perk already discounts this build up to −40%. The quality tier decides your early CAC and churn multipliers.";
      sel = `#tiers .act:nth-child(${tier + 1})`;
      doIt = () => { g.build(tier); api().render(); };
      doLabel = "BUILD IT";
    } else if (s.phase === "gtm") {
      const co = s.company;
      const card = co.card;
      const runway = g.runwayMonths();
      const ltv = g.ltv();
      if (runway !== Infinity && runway < 3) {
        advice = `Runway ≈ ${runway} month(s). ${s.consults < D.CONSULT_MAX ? "Consult (+$12K) to buy time." : "No consults left — you need revenue now."}`;
        why = "Payback longer than runway is how good businesses die: every customer is a loan to the market.";
        sel = "#hud-capital";
        if (s.consults < D.CONSULT_MAX) {
          doIt = () => { g.consult(); api().render(); };
          doLabel = "CONSULT +$12K";
        }
      } else if (co.deals.length) {
        advice = `Work the pipeline — ${co.deals.length} open deal(s), some past their cycle.`;
        why = "Unworked deals decay and die. Each work adds +15% win probability; sales skill compounds.";
        sel = "#col-actions .panel:nth-child(1) .act:nth-child(2)";
        doIt = () => { g.workPipeline(); api().render(); };
        doLabel = "WORK DEALS";
      } else {
        let best = null;
        for (const ch of D.CHANNELS) {
          const cap = ch.ceiling * g.shareCapCustomers(card);
          const used = co.channelCustomers[ch.id] ?? 0;
          if (used >= cap * 0.9) continue;
          const cac = g.cacEff(card, ch.id);
          const ratio = ltv > 0 ? ltv / cac : 0;
          const score = ratio - ch.delay * 0.4;
          if (!best || score > best.score) best = { ch, cac, ratio, score };
        }
        const budget = best ? Math.max(0, Math.min(10000, Math.min(Math.round((s.capital * 0.22) / 500) * 500, s.capital - 3000))) : 0;
        if (best && budget >= 1500) {
          const ok = best.ratio >= 3;
          advice = `Run ${best.ch.name} — $${budget.toLocaleString()} → est CAC $${Math.round(best.cac)}, CAC:LTV ≈ ${best.ratio.toFixed(1)}:1 ${ok ? "✓" : "⚠ below 3:1"}.`;
          why = ok
            ? `${best.ch.desc} Ceilings are absolute — spend before saturation pushes CAC up.`
            : "Below 3:1 means buying growth at a loss at this price/quality. Consider a price increase, better quality, or a cheaper channel first.";
          sel = `#col-board .panel .act[data-ch="${best.ch.id}"]`;
          doIt = () => { g.campaign(best.ch.id, budget); api().render(); };
          doLabel = "RUN CAMPAIGN";
        } else if (s.consults < D.CONSULT_MAX) {
          advice = `No channel can take a meaningful bet at this capital — consult (+$12K) to keep the lights on.`;
          why = "Consulting trades a GTM slot for cash. The opportunity cost is real, but so is the runway.";
          doIt = () => { g.consult(); api().render(); };
          doLabel = "CONSULT +$12K";
        } else if (best) {
          advice = `Every channel is saturated — the vehicle's ceiling is reached. Pivot to another card or sell the MVP.`;
          why = "Hitting every ceiling means you've taken what this boat can carry. That's the lesson, not a bug.";
        } else {
          advice = `Nothing worth spending on right now — save the slots and close the month.`;
          why = "Patience is a position: forcing a sub-3:1 bet burns runway without buying customers.";
        }
      }
      if (card.truth.headcountPer10k >= 2) why += " ⚠ This vehicle scales by hiring (2+ staff per $10K MRR): watch the staff line — payroll eats gross profit.";
      if (card.truth.capacity) why += " ⚠ Capacity-capped vehicle: revenue stops at your seat count. Great job, weak asset.";
      if (rep?.event?.cls === "bad" && rep.event.name) advice += ` ⚡ Last month: ${rep.event.name}.`;
    }

    // dead-end fallback: closing the month is always a legal next step,
    // so coach-only play never stalls
    if (!s.ended && !doIt) {
      doIt = () => { api().endMonth(true); api().render(); };
      doLabel = "END MONTH";
      sel = sel || "#btn-endmonth";
      advice += " Nothing productive left this slot — close the month.";
    }

    why = summary + why;

    const body = document.getElementById("coach-body");
    if (body) {
      body.innerHTML = `
      <p>${advice}</p>
      <p class="why">${why}</p>
      ${doIt ? `<div class="row" style="margin-top:8px"><button class="btn primary" id="coach-do">${doLabel}</button></div>` : ""}`;
      const btn = document.getElementById("coach-do");
      if (btn) btn.onclick = () => { doIt(); this.update(); };
    }
    // world-space hosts (3D) read this to render the mentor bubble
    this.current = { advice, why, doLabel, doIt };
    this.hl(sel);
  }
}

// ============================================================
// wiring
// ============================================================
export function initBots(getGame) {
  const play = new PlayBot(getGame);
  const coach = new CoachBot(getGame);
  const api = {
    play, coach,
    get playActive() { return play.active; },
    get coachActive() { return coach.active; },
    onRender: () => coach.update(),
    onEnded: () => { play.disable(true); coach.update(); },
  };
  window.__bots = api;

  const btnBot = document.getElementById("btn-bot");
  const btnSpeed = document.getElementById("btn-bot-speed");
  const btnCoach = document.getElementById("btn-coach");
  if (btnBot) btnBot.onclick = () => {
    if (play.active) play.disable(); else play.enable();
    btnBot.classList.toggle("active", play.active);
    if (btnSpeed) btnSpeed.classList.toggle("hidden", !play.active);
  };
  if (btnSpeed) btnSpeed.onclick = () => { btnSpeed.textContent = play.cycleSpeed() + "×"; };
  if (btnCoach) btnCoach.onclick = () => {
    if (coach.active) coach.disable(); else coach.enable();
    btnCoach.classList.toggle("active", coach.active);
  };
  const cc = document.getElementById("coach-close");
  if (cc) cc.onclick = () => {
    coach.disable();
    if (btnCoach) btnCoach.classList.remove("active");
  };
}