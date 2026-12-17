// ============================================================
// THE $100K RUN — simulation engine (no DOM, no deps)
// Deterministic per seed: every random draw goes through the
// serializable mulberry32 state, so ?seed= replays are exact.
// ============================================================
import {
  MONTHS, START_CAPITAL, TARGET_MRR, SLOTS_PER_MONTH, HAND_SIZE,
  CARDS, CARD_BY_ID, PROBES, SKILLS, COURSE, HIRING, CONSULT_INCOME, CONSULT_MAX,
  PIVOT_COST, SELL_MULT, MVP, CHANNELS, EVENTS, KNOWLEDGE, QUADRANTS, CASE_FILES,
  shareCap, potentialMRR, isReachable, buildCost, effCustomers,
} from "./data.js";

const STAFF_SALARY = 5200;
const AUTOMATION_BUILD_DISCOUNT = 0.08; // per autoLeverage point

// company.card is a derived, non-enumerable accessor (stays out of JSON saves)
function attachCard(co) {
  Object.defineProperty(co, "card", {
    get() { return CARD_BY_ID[this.cardId]; },
    enumerable: false, configurable: true,
  });
  return co;
}

// ---------- seeded RNG ----------
export function hashSeed(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h ^ (h >>> 16)) >>> 0;
}
function rngFrom(state) {
  // mulberry32; returns [next(), nextState]
  return function () {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return { v: ((t ^ (t >>> 14)) >>> 0) / 4294967296, s: state };
  };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const money = (n) => {
  const a = Math.abs(n);
  const s = n < 0 ? "-" : "";
  if (a >= 1e6) return `${s}$${(a / 1e6).toFixed(a >= 1e7 ? 1 : 2)}M`;
  if (a >= 1000) return `${s}$${(a / 1000).toFixed(a >= 1e5 ? 0 : 1)}K`;
  return `${s}$${Math.round(a)}`;
};
export { money };

// ---------- Game ----------
export class Game {
  constructor(seedStr) {
    this.seedStr = String(seedStr ?? Math.floor(Math.random() * 1e9));
    this.reset();
  }

  reset() {
    this.rngState = hashSeed(this.seedStr);
    this.state = {
      seed: this.seedStr,
      month: 1,
      capital: START_CAPITAL,
      skills: { research: 1, marketing: 1, sales: 1 },
      slots: SLOTS_PER_MONTH,
      phase: "scout", // scout → build → gtm
      hand: [],
      deck: [],
      deckPos: 0,
      probes: {},     // cardId → [probeId,...]
      revealed: {},   // cardId → { stat: {value, errPct} }
      committed: null,
      company: null,
      consults: 0,
      mods: [],       // {kind, mult, months, label}
      log: [],
      history: [],
      knowledge: [],
      mrrHitMonth: null,
      outcome: null,  // {type:'win'|'loss'|'flip', tier, ...}
      ended: false,
    };
    this.shuffleDeck();
    this.state.hand = this.state.deck.slice(0, HAND_SIZE);
    this.state.deckPos = HAND_SIZE;
    this.log(`Run started. Seed "${this.seedStr}". ${MONTHS} months, ${money(START_CAPITAL)}, target ${money(TARGET_MRR)}/mo MRR.`, "sys");
  }

  // ---------- rng helpers ----------
  rand() { const next = rngFrom(this.rngState); const r = next(); this.rngState = r.s; return r.v; }
  randBetween(a, b) { return a + (b - a) * this.rand(); }
  pick(arr) { return arr[Math.floor(this.rand() * arr.length)]; }

  shuffleDeck() {
    const deck = CARDS.map((c) => c.id);
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(this.rand() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    this.state.deck = deck;
  }

  // ---------- logging / knowledge ----------
  log(text, kind = "info") {
    this.state.log.push({ m: this.state.month, text, kind });
    if (this.state.log.length > 200) this.state.log.splice(0, this.state.log.length - 200);
  }
  grantKnowledge(tag) {
    if (KNOWLEDGE[tag] && !this.state.knowledge.includes(tag)) this.state.knowledge.push(tag);
  }
  addXp(skill, amt) {
    this.state.skills[skill] = clamp(this.state.skills[skill] + amt, 0, 5);
  }

  // ---------- derived numbers ----------
  card(id) { return CARD_BY_ID[id ?? this.state.committed] ?? null; }
  modSum(kind) { return this.state.mods.filter((m) => m.kind === kind).reduce((a, m) => a + m.mult, 0); }
  compEff(card) { return clamp((card?.truth.competition ?? 3) + this.modSum("compAdd"), 1, 6); }
  mktEff() { return this.state.skills.marketing + (this.state.company?.hires.growth ? 2 : 0); }
  salesEff() { return this.state.skills.sales + (this.state.company?.hires.sales ? 2 : 0); }
  skillPenalty(eff) { return clamp(1.55 - 0.14 * eff, 0.8, 1.45); }
  qualityCac(q) { return q === 1 ? 1.15 : q === 3 ? 0.9 : 1; }
  qualityChurn(q) { return q === 1 ? 1.15 : q === 3 ? 0.85 : 1; }

  probeErrPct() { return Math.max(5, Math.round(32 - 9 * this.state.skills.research)); }

  shareCapCustomers(card) {
    return effCustomers(card);
  }

  // Add customers, respecting personal capacity (expert-class ceiling).
  addCustomers(n) {
    const co = this.state.company; if (!co) return 0;
    const cap = co.card.truth.capacity ?? Infinity;
    const added = Math.max(0, Math.min(n, cap - co.customers));
    co.customers += added;
    return added;
  }

  cacEff(card, channelId, noise = 1.0) {
    const ch = CHANNELS.find((c) => c.id === channelId);
    const t = card.truth;
    const comp = this.compEff(card);
    let cac = ch.baseCAC * (1 + 0.25 * (comp - 3)) * this.skillPenalty(this.mktEff());
    const price = t.price * (this.state.company?.priceMult ?? 1);
    if (price < 2.5 * ch.baseCAC) cac *= 1.5;               // ticket too small for channel
    cac *= this.qualityCac(this.state.company?.quality ?? 2);
    if (this.state.company?.validated) cac *= 0.75;
    cac *= 1 + this.modSum("cacMult");
    if (channelId === "seo") cac *= 1 + this.modSum("channel-seo");
    return cac * noise;
  }

  churnEff() {
    const co = this.state.company; if (!co) return 0;
    const t = co.card.truth;
    const pm = co.priceMult;
    const priceChurn = pm >= 1 ? Math.pow(pm, 1.6) : 1 - (1 - pm) * 0.5;
    let c = t.churn * this.qualityChurn(co.quality) * Math.pow(0.85, co.autoStacks);
    if (co.hires.ops) c *= 0.75;
    c *= priceChurn * (1 + this.modSum("churnMult"));
    return clamp(c, 0.005, 0.5);
  }

  mrr() {
    const co = this.state.company; if (!co) return 0;
    return co.customers * co.card.truth.price * co.priceMult;
  }
  marginEff() { const co = this.state.company; return co ? co.card.truth.margin : 0; }
  ltv() {
    const co = this.state.company; if (!co) return 0;
    const p = co.card.truth.price * co.priceMult;
    return (p * this.marginEff()) / this.churnEff();
  }
  staffCount() {
    const co = this.state.company; if (!co) return 0;
    const h = co.card.truth.headcountPer10k;
    return Math.ceil(Math.max(0, (this.mrr() / 10000) * h * 0.6));
  }
  salaries() {
    const co = this.state.company; if (!co) return 0;
    return Object.keys(HIRING).reduce((a, k) => a + (co.hires[k] ? HIRING[k].salary : 0), 0);
  }
  burnMult() {
    const co = this.state.company; if (!co) return 1;
    return Math.pow(0.85, co.autoStacks) * (co.hires.ops ? 0.85 : 1);
  }
  burn() {
    const co = this.state.company; if (!co) return 0;
    return (co.card.truth.opex + this.staffCount() * STAFF_SALARY + this.salaries()) * this.burnMult();
  }
  paybackMonths() {
    const co = this.state.company; if (!co || !co.lastCac) return null;
    const p = co.card.truth.price * co.priceMult * this.marginEff();
    return p > 0 ? co.lastCac / p : null;
  }
  runwayMonths() {
    const b = this.burn(); const g = this.mrr() * this.marginEff();
    const net = b - g;
    if (net <= 0) return Infinity;
    return Math.max(0, Math.floor(this.state.capital / net));
  }

  // ---------- action plumbing ----------
  #spend(slot = 1, cash = 0) {
    const s = this.state;
    if (s.ended) return "Run is over.";
    if (s.slots < slot) return "No action slots left this month. End the month.";
    if (s.capital < cash) return `Not enough capital (need ${money(cash)}).`;
    s.slots -= slot;
    s.capital -= cash;
    return null;
  }
  #res(ok, msg, kind = "info") {
    if (msg) this.log(msg, kind);
    this.save();
    return { ok, msg, state: this.state };
  }

  // ---------- scout phase ----------
  redrawHand() {
    const err = this.#spend(1, 1000);
    if (err) return this.#res(false, err);
    if (this.state.deckPos >= this.state.deck.length) this.shuffleDeck(), (this.state.deckPos = 0);
    const n = Math.min(HAND_SIZE, this.state.deck.length - this.state.deckPos);
    this.state.hand = this.state.deck.slice(this.state.deckPos, this.state.deckPos + n);
    this.state.deckPos += n;
    return this.#res(true, "Scouted fresh deals ($1,000).", "info");
  }

  probe(cardId, probeId) {
    const probe = PROBES.find((p) => p.id === probeId);
    const card = CARD_BY_ID[cardId];
    if (!probe || !card) return this.#res(false, "Unknown probe.");
    if (this.state.phase !== "scout") return this.#res(false, "Probes only happen while scouting.");
    this.state.probes[cardId] ??= [];
    if (this.state.probes[cardId].includes(probeId)) return this.#res(false, "Already probed that.");
    const err = this.#spend(1, probe.cost);
    if (err) return this.#res(false, err);

    const errPct = this.probeErrPct();
    this.state.revealed[cardId] ??= {};
    const revealedStats = [];
    const truth = card.truth;
    const values = {
      tam: truth.customers * truth.price,           // $/mo SAM (bottom-up)
      competition: truth.competition,
      price: truth.price,
      churn: truth.churn,
      demand: truth.demandHot ? "hot" : "cold",
      cycle: truth.salesCycle,
    };
    for (const stat of probe.reveals) {
      if (this.state.revealed[cardId][stat] != null) continue;
      let value = values[stat];
      if (typeof value === "number") {
        const noise = 1 + (this.rand() * 2 - 1) * (errPct / 100);
        value = stat === "churn" ? Math.round(value * noise * 1000) / 1000
              : stat === "competition" ? clamp(Math.round(value * noise), 1, 6)
              : Math.round(value * noise);
      }
      this.state.revealed[cardId][stat] = { value, errPct };
      revealedStats.push(stat);
    }
    if (probeId === "presell" && !this.state.revealed[cardId].__validated) {
      this.state.revealed[cardId].__validated = true;
    }
    this.state.probes[cardId].push(probeId);
    this.addXp("research", 0.12);
    this.grantKnowledge("tam-bottomup");
    if (probe.reveals.includes("tam")) this.grantKnowledge("som-vs-target");
    if (probeId === "presell") this.grantKnowledge("presell");
    return this.#res(true, `${probe.name} on “${card.name}” — ${revealedStats.length} stat(s) revealed (±${errPct}% at your research level).`, "good");
  }

  takeCourse(skill) {
    if (!SKILLS.includes(skill)) return this.#res(false, "Unknown skill.");
    const err = this.#spend(1, COURSE.cost);
    if (err) return this.#res(false, err);
    if (this.state.skills[skill] >= COURSE.cap) return this.#res(false, `Courses cap at ${COURSE.cap}. Reach 5 by doing the work.`);
    this.state.skills[skill] += 1;
    return this.#res(true, `Course taken: ${skill} → ${this.state.skills[skill]} ($${COURSE.cost}, 1 slot).`, "good");
  }

  commit(cardId) {
    const card = CARD_BY_ID[cardId];
    if (!card) return this.#res(false, "Unknown card.");
    if (this.state.phase !== "scout") return this.#res(false, "Can only commit while scouting.");
    const err = this.#spend(1, 0);
    if (err) return this.#res(false, err);
    this.state.committed = cardId;
    this.state.phase = "build";
    this.state.hand = this.state.hand.includes(cardId) ? this.state.hand : [...this.state.hand, cardId];
    const probes = this.state.probes[cardId]?.length ?? 0;
    const rev = this.state.revealed[cardId] ?? {};
    if (probes === 0) this.log(`Committed to ${card.name} with ZERO probes. Churn, cycle, price: all guesses.`, "warn");
    else this.grantKnowledge("validate-before-build");
    if (!isReachable(card)) {
      this.grantKnowledge("vehicle-quadrant");
      this.log(`Note: reachable-share math says ${card.name} caps near ${money(potentialMRR(card))}/mo — under target. The boat matters more than the swimmer.`, "warn");
    }
    if (rev.demand?.value === "hot") this.log("Demand window reads HOT. Windows close.", "warn");
    return this.#res(true, `Committed: ${card.name}. Phase → BUILD.`, "good");
  }

  // ---------- build phase ----------
  build(tier) {
    const card = this.card();
    if (!card) return this.#res(false, "No commitment.");
    if (this.state.phase !== "build") return this.#res(false, "Not in build phase.");
    const cost = buildCost(card, tier);
    const err = this.#spend(1, cost);
    if (err) return this.#res(false, `${err} (automation discount already applied: ${money(MVP[tier].cost)} → ${money(cost)})`);
    const validated = !!this.state.revealed[card.id]?.__validated;
    this.state.company = {
      cardId: card.id,
      quality: MVP[tier].quality,
      tier,
      customers: 0,
      validated,
      priceMult: 1,
      autoStacks: 0,
      deals: [],
      pending: [],
      hires: { growth: false, sales: false, ops: false },
      channelSpend: {},
      channelCustomers: {},
      buildSpent: cost,
      lastCac: null,
      monthsActive: 0,
    };
    attachCard(this.state.company);
    this.state.phase = "gtm";
    this.grantKnowledge("automation-margin-not-gtm");
    if (validated) this.addCustomers(3); // pre-sold pilot customers
    const perk = Math.round((1 - cost / MVP[tier].cost) * 100);
    return this.#res(true, `${MVP[tier].name} shipped for ${money(cost)} (your automation perk: −${perk}%). ${validated ? "3 pilot customers pre-sold. " : ""}Phase → GO-TO-MARKET.`, "good");
  }

  // ---------- gtm phase ----------
  campaign(channelId, budget) {
    const co = this.state.company; const card = co?.card;
    if (!co) return this.#res(false, "Build first.");
    const ch = CHANNELS.find((c) => c.id === channelId);
    if (!ch) return this.#res(false, "Unknown channel.");
    budget = Math.round(budget);
    // channel ceiling (absolute share of reachable customers) — reject before charging
    const capCust = ch.ceiling * this.shareCapCustomers(card);
    const spentHere = co.channelCustomers[channelId] ?? 0;
    const room = Math.max(0, capCust - spentHere);
    if (room <= 0) {
      return this.#res(false, `${ch.name} is saturated — its ceiling (${Math.round(capCust)} customers) is fully used. Try another channel.`);
    }
    const err = this.#spend(1, budget);
    if (err) return this.#res(false, err);

    this.grantKnowledge("channel-ceiling");
    const cac = this.cacEff(card, channelId, this.randBetween(0.85, 1.15)); // ±15% market noise; UI shows the median estimate
    co.lastCac = cac;
    co.channelSpend[channelId] = (co.channelSpend[channelId] ?? 0) + budget;
    this.addXp("marketing", 0.12);

    let gained = Math.floor(budget / cac);
    const saturated = gained > room;
    gained = Math.min(gained, Math.floor(room));

    const ltv = this.ltv();
    if (ltv > 0 && cac > ltv / 2.5) this.grantKnowledge("cac-ltv");
    const pb = this.paybackMonths();
    if (pb != null && pb > 12) this.grantKnowledge("payback");

    if (card.truth.salesCycle >= 3) {
      // high-ticket: campaigns create pipeline deals
      let deals = gained;
      if (deals > room) deals = Math.floor(room);
      for (let i = 0; i < deals; i++) {
        co.deals.push({ created: this.state.month, worked: 0, value: card.truth.price * co.priceMult, whale: false });
      }
      co.channelCustomers[channelId] = spentHere + deals;
      const delay = Math.max(1, Math.round(card.truth.salesCycle / 2));
      return this.#res(true, `${ch.name}: ${money(budget)} → ${deals} deal(s) at ~${money(cac)} CAC. Cycle ~${delay} mo before they can close.${saturated ? " ⚠ channel saturating." : ""}`, saturated ? "warn" : "good");
    }

    co.channelCustomers[channelId] = spentHere + gained;
    if (ch.delay > 0 && gained > 0) {
      co.pending.push({ due: this.state.month + ch.delay, channel: channelId, count: gained });
      this.log(`${ch.name}: ${gained} customers land in ${ch.delay} months (content lag). ~${money(cac)} CAC.`, "info");
    } else {
      const added = this.addCustomers(gained);
      this.log(`${ch.name}: ${money(budget)} → ${added} customers at ~${money(cac)} CAC.${added < gained ? " ⚠ capacity ceiling hit." : ""}${saturated ? " ⚠ channel saturated — ceiling hit." : ""}`, saturated || added < gained ? "warn" : "good");
    }
    if (co.customers > 0 && co.card.truth.headcountPer10k >= 2) this.grantKnowledge("headcount-trap");
    return this.#res(true, null);
  }

  setPrice(mult) {
    const co = this.state.company;
    if (!co) return this.#res(false, "Build first.");
    const err = this.#spend(1, 0);
    if (err) return this.#res(false, err);
    co.priceMult = clamp(mult, 0.6, 1.8);
    this.grantKnowledge("price-positioning");
    return this.#res(true, `Price set to ${Math.round(co.priceMult * 100)}% of list. Churn and win-rate will answer.`, "info");
  }

  workPipeline() {
    const co = this.state.company;
    if (!co) return this.#res(false, "Build first.");
    if (co.deals.length === 0) return this.#res(false, "No open deals to work.");
    const err = this.#spend(1, 0);
    if (err) return this.#res(false, err);
    for (const d of co.deals) d.worked += 1;
    this.addXp("sales", 0.12);
    this.grantKnowledge("deal-pipeline");
    return this.#res(true, `Worked ${co.deals.length} deal(s). Win probability up.`, "good");
  }

  autoOps() {
    const co = this.state.company;
    if (!co) return this.#res(false, "Build first.");
    if (co.autoStacks >= 3) return this.#res(false, "Automation fully stacked (3×).");
    const err = this.#spend(1, 4000);
    if (err) return this.#res(false, err);
    co.autoStacks += 1;
    this.grantKnowledge("automation-margin-not-gtm");
    return this.#res(true, `Automated ops (${co.autoStacks}/3): churn ×0.85, burn ×0.85. Your strength doing what it's for.`, "good");
  }

  hire(role) {
    const co = this.state.company;
    if (!co) return this.#res(false, "Build first.");
    if (co.hires[role]) return this.#res(false, "Already hired.");
    const err = this.#spend(1, 0);
    if (err) return this.#res(false, err);
    co.hires[role] = true;
    const h = HIRING[role];
    this.log(`Hired ${h.name} — ${money(h.salary)}/mo. ${h.effect}.`, "info");
    return this.#res(true, null);
  }
  fire(role) {
    const co = this.state.company;
    if (!co?.hires[role]) return this.#res(false, "Not hired.");
    co.hires[role] = false;
    this.log(`Let go of the ${HIRING[role].name}. Payroll saved; skill penalty returns.`, "warn");
    return this.#res(true, null, "warn");
  }

  consult() {
    if (this.state.phase !== "gtm") return this.#res(false, "Consulting is a GTM-phase survival move.");
    if (this.state.consults >= CONSULT_MAX) return this.#res(false, `Max ${CONSULT_MAX} consulting months.`);
    const err = this.#spend(1, 0);
    if (err) return this.#res(false, err);
    this.state.capital += CONSULT_INCOME;
    this.state.consults += 1;
    this.grantKnowledge("opportunity-cost");
    return this.#res(true, `Consulting month: +${money(CONSULT_INCOME)} (runway bought with a GTM slot).`, "info");
  }

  pivot(cardId) {
    const co = this.state.company;
    const card = CARD_BY_ID[cardId];
    if (!co || !card) return this.#res(false, "Nothing to pivot from/to.");
    if (cardId === co.cardId) return this.#res(false, "Already committed to that one.");
    const err = this.#spend(1, PIVOT_COST);
    if (err) return this.#res(false, err);
    // keep skills + hires, reset the business
    co.cardId = cardId;
    co.customers = 0; co.deals = []; co.pending = [];
    co.priceMult = 1; co.autoStacks = 0;
    co.channelSpend = {}; co.channelCustomers = {};
    co.validated = !!this.state.revealed[cardId]?.__validated;
    if (co.validated) co.customers = 3;
    this.state.committed = cardId;
    this.grantKnowledge("vehicle-quadrant");
    this.log(`PIVOT → ${card.name}. ${money(PIVOT_COST)} + a month of momentum spent. Skills and team carried over.`, "warn");
    return this.#res(true, null, "warn");
  }

  sellMvp() {
    const co = this.state.company;
    if (!co) return this.#res(false, "Nothing built to sell.");
    const proceeds = Math.round(co.buildSpent * SELL_MULT + co.customers * co.card.truth.price * 8);
    this.state.capital += proceeds;
    this.endRun({ type: "flip", tier: "FLIP", proceeds });
    this.log(`Sold the MVP + early traction for ${money(proceeds)}. Out at ${this.state.month} months.`, "info");
    return this.#res(true, null);
  }

  // ---------- month resolution ----------
  addMod(kind, mult, months, label) {
    this.state.mods.push({ kind, mult, months, label });
  }
  spawnWhaleDeal() {
    const co = this.state.company; if (!co) return;
    co.deals.push({ created: this.state.month, worked: 1, value: co.card.truth.price * co.priceMult * 3, whale: true });
    this.log("Whale deal: 3× ticket, already warmed (worked +1).", "good");
  }

  endMonth() {
    const s = this.state;
    if (s.ended) return this.#res(false, "Run is over.");
    const report = { month: s.month, lines: [], hints: [], event: null };
    const cap0 = s.capital;

    // 1) pending channel acquisitions (SEO lag)
    const co = s.company;
    if (co) {
      const due = co.pending.filter((p) => p.due <= s.month);
      co.pending = co.pending.filter((p) => p.due > s.month);
      for (const p of due) {
        const added = this.addCustomers(p.count);
        report.lines.push(`${CHANNELS.find((c) => c.id === p.channel).name} lag landed: +${added} customers.`);
      }

      // 2) deals: close or stale
      const winMult = 1 + this.modSum("winMult");
      const comp = this.compEff(co.card);
      const stillOpen = [];
      for (const d of co.deals) {
        const age = s.month - d.created;
        const delay = Math.max(1, Math.round(co.card.truth.salesCycle / 2));
        if (age >= delay) {
          let p = (0.30 + 0.13 * this.salesEff() - 0.06 * (comp - 3)) * winMult + 0.15 * d.worked;
          p = clamp(p, 0.05, 0.9);
          if (this.rand() < p) {
            const n = d.whale ? 3 : 1; // whale = bulk account
            const added = this.addCustomers(n);
            report.lines.push(`${d.whale ? "🐋 Whale" : "Deal"} closed (+${added} customer(s) at ${money(d.value)}).`);
            this.grantKnowledge("deal-pipeline");
          } else if (age > delay + 3) {
            report.lines.push("A deal went stale and died. Pipelines leak.");
          } else {
            stillOpen.push(d);
          }
        } else stillOpen.push(d);
      }
      co.deals = stillOpen;

      // 3) P&L
      const mrr = this.mrr();
      const churned = Math.floor(co.customers * this.churnEff());
      co.customers = Math.max(0, co.customers - churned);
      const gross = this.mrr() * this.marginEff(); // after churn
      const staff = this.staffCount();
      const burn = this.burn();
      s.capital += gross - burn;
      co.monthsActive += 1;
      report.lines.push(`P&L: capital ${money(s.capital)} (${s.capital >= cap0 ? "+" : ""}${money(s.capital - cap0)}) · MRR ${money(this.mrr())} · ${co.customers} customers · churned ${churned} · gross ${money(gross)} · burn ${money(burn)} (staff ${staff}, salaries ${money(this.salaries())}).`);
      report.mrr = this.mrr();
      report.capital = s.capital;
      report.customers = co.customers;
      if (staff > 0 && staff * STAFF_SALARY > gross * 0.8) this.grantKnowledge("headcount-trap");
      if (s.mrrHitMonth == null && this.mrr() >= TARGET_MRR) {
        s.mrrHitMonth = s.month;
        report.lines.push(`🏁 ${money(TARGET_MRR)}/mo MRR REACHED at month ${s.month}! Keep compounding — the tier depends on how you finish.`);
        this.grantKnowledge("som-vs-target");
      }
    }

    // 4) mods tick
    for (const m of s.mods) m.months -= 1;
    s.mods = s.mods.filter((m) => m.months > 0);

    // 5) history
    s.history.push({
      m: s.month, capital: Math.round(s.capital), mrr: Math.round(this.mrr()),
      customers: s.company?.customers ?? 0, gross: Math.round(this.mrr() * this.marginEff()),
      burn: Math.round(this.burn()),
    });

    // 6) coach hints
    report.hints = this.#coachHints(report);

    // 7) loss check
    if (s.capital < 0) {
      this.endRun({ type: "loss", tier: "RUNWAY EXHAUSTED", month: s.month });
      report.outcome = s.outcome;
      this.#autopsy(report);
      s.lastReport = report;
      s.slots = SLOTS_PER_MONTH;
      return this.#res(true, null);
    }

    // 8) advance month / final
    s.month += 1;
    s.slots = SLOTS_PER_MONTH;
    if (s.month > MONTHS) {
      const mrr = this.mrr();
      if (mrr >= TARGET_MRR) {
        const tier = mrr >= 250000 ? "COMPOUNDING MACHINE" : "TARGET HIT";
        this.endRun({ type: "win", tier, mrr, hitMonth: s.mrrHitMonth });
      } else {
        this.endRun({ type: "loss", tier: "OUT OF TIME", mrr, month: MONTHS });
      }
      report.outcome = s.outcome;
      s.lastReport = report;
      return this.#res(true, null);
    }

    // 9) event roll
    if (this.rand() < 0.55) {
      const eligible = EVENTS.filter((e) => { try { return e.when(s); } catch { return false; } });
      if (eligible.length) {
        const ev = this.pick(eligible);
        const text = ev.apply(this);
        report.event = { name: ev.name, text, cls: ev.cls };
        this.log(`EVENT — ${ev.name}: ${text}`, ev.cls === "good" ? "good" : "warn");
      }
    }

    this.save();
    s.lastReport = report;
    return this.#res(true, null);
  }

  #coachHints(report) {
    const s = this.state; const co = s.company; const hints = [];
    if (!co) {
      if (s.phase === "build") hints.push("Build tier choice: quick is cheap but poisons CAC and churn for the whole run.");
      else hints.push("Scout: probes turn guesses into estimates. The cheaper the probe, the more you're guessing.");
      return hints;
    }
    const mrr = this.mrr();
    const ltv = this.ltv();
    if (co.lastCac && ltv > 0 && co.lastCac > ltv / 3) hints.push(`CAC:LTV is ${(ltv / co.lastCac).toFixed(1)}:1 — below the 3:1 line. Growth is buying losses.`);
    const pb = this.paybackMonths();
    if (pb != null && pb > 12) hints.push(`CAC payback ≈ ${pb.toFixed(0)} months. Every customer is a loan to the market.`);
    const run = this.runwayMonths();
    if (run !== Infinity && run < 3) hints.push(`Runway ≈ ${run} month(s) at current net burn. ${run < 1 ? "You are out of money this month." : "Cut burn or land revenue."}`);
    if (co.deals.length) hints.push(`${co.deals.length} open deal(s). Unworked deals decay; WORK pipeline action closes them.`);
    if (co.pending.length) hints.push(`${co.pending.length} lagging acquisition(s) landing soon (content/SEO delay).`);
    if (mrr === 0 && co.monthsActive > 1) hints.push("Zero customers after months of trying. Check channel ceilings, ticket-size fit, and whether you ever validated demand.");
    if (this.staffCount() > 0 && this.staffCount() * STAFF_SALARY > mrr * this.marginEff() * 0.7)
      hints.push("Payroll is eating most of your gross profit — this vehicle scales by hiring. That's the labor-heavy signature.");
    if (s.month > 6 && mrr < 20000 && co.monthsActive > 4) hints.push(`Month ${s.month} and MRR is ${money(mrr)}. The vehicle's reachable share may cap below target — check the Idiot Index class before burning more months.`);
    return hints;
  }

  #autopsy(report) {
    const s = this.state;
    report.autopsy = [];
    const h = s.history;
    if (h.length >= 2) {
      const last = h[h.length - 1], prev = h[h.length - 2];
      if (last.burn > last.gross * 1.5) report.autopsy.push("Burn outpaced gross profit for the final months — the P&L said so every month before it went dark.");
      if (prev.customers > 0 && last.customers < prev.customers * 0.7) report.autopsy.push("Churn ate the base faster than acquisition replaced it.");
    }
    if (s.company?.lastCac && this.ltv() > 0 && s.company.lastCac > this.ltv() / 2) report.autopsy.push("You paid more than half of lifetime value per customer. CAC:LTV never recovered.");
    report.autopsy.push("The Buffett boat: at some point the question stops being 'work harder' and becomes 'wrong vehicle?'");
    return report;
  }

  endRun(outcome) {
    const s = this.state;
    s.ended = true;
    s.outcome = outcome;
    this.save();
  }

  // ---------- debrief ----------
  debrief() {
    const s = this.state;
    const co = s.company;
    const ranked = [...CARDS].sort((a, b) => potentialMRR(b) - potentialMRR(a));
    const myCard = co ? this.card(co.cardId) : null;
    const myRank = myCard ? ranked.findIndex((c) => c.id === myCard.id) + 1 : null;
    return {
      outcome: s.outcome,
      seed: s.seed,
      months: s.history.length,
      finalMrr: Math.round(this.mrr()),
      finalCapital: Math.round(s.capital),
      hitMonth: s.mrrHitMonth,
      myCard,
      myRank,
      myPotential: myCard ? Math.round(potentialMRR(myCard)) : null,
      myReachable: myCard ? isReachable(myCard) : null,
      knowledge: s.knowledge.map((k) => ({ id: k, ...KNOWLEDGE[k] })),
      ranked: ranked.map((c) => ({
        id: c.id, name: c.name, quadrant: c.quadrant,
        potential: Math.round(potentialMRR(c)), reachable: isReachable(c),
        mine: co?.cardId === c.id,
      })),
      cases: CASE_FILES,
      autopsy: s.outcome?.type === "loss" ? this.#autopsy({}).autopsy : null,
    };
  }

  // ---------- persistence ----------
  save() {
    try { localStorage.setItem("100krun-save", JSON.stringify({ seed: this.seedStr, rngState: this.rngState, state: this.state })); } catch {}
  }
  static load() {
    try {
      const raw = localStorage.getItem("100krun-save");
      if (!raw) return null;
      const { seed, rngState, state } = JSON.parse(raw);
      if (state?.company) attachCard(state.company);
      const g = new Game(seed);
      g.rngState = rngState;
      g.state = state;
      return g;
    } catch { return null; }
  }
  static clearSave() { try { localStorage.removeItem("100krun-save"); } catch {} }
  hasSave() { try { return !!localStorage.getItem("100krun-save"); } catch { return false; } }

  // exposed for UI/tests
  get consts() { return { MONTHS, START_CAPITAL, TARGET_MRR, SLOTS_PER_MONTH, QUADRANTS, PROBES, CHANNELS, MVP, HIRING, COURSE, CONSULT_INCOME, CONSULT_MAX, PIVOT_COST, SELL_MULT, KNOWLEDGE }; }
  get cardDefs() { return CARDS; }
  potentialOf(cardId) { return Math.round(potentialMRR(CARD_BY_ID[cardId])); }
  reachableOf(cardId) { return isReachable(CARD_BY_ID[cardId]); }
  probeErr() { return this.probeErrPct(); }
}