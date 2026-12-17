// ============================================================
// THE $100K RUN — game data
// Market numbers are plausible bottom-up ESTIMATES built for
// learning (order-of-magnitude from public industry stats),
// not audited figures. Card `note` shows the sizing math.
// ============================================================

export const MONTHS = 24;
export const START_CAPITAL = 60000;
export const TARGET_MRR = 100000;
export const SLOTS_PER_MONTH = 2;
export const HAND_SIZE = 5;

// ---------- The Idiot Index (vehicle classes) ----------
// Source framework: a business-leader YouTube lecture summarizing
// common businesses by operating difficulty vs realistic money.
export const QUADRANTS = {
  labor: {
    label: "LABOR-HEAVY COMMODITY", short: "AVOID", cls: "q-labor", color: "#e05c4b",
    examples: "restaurants, gyms, SMB agencies, retail, event planning",
    desc: "Low barriers → fierce competition, limited scalability. The framework's extreme data point: zero $1B service-gym owners. You scale by hiring humans, and humans eat the margin.",
  },
  easy: {
    label: "EASY / LOW MONEY", short: "STARTER", cls: "q-easy", color: "#4ade80",
    examples: "dropshipping, power washing, vending machines, Airbnb arbitrage, affiliate content",
    desc: "Top-1% income potential — but no billionaires from this class. Great first cash flow, wrong vehicle for a $100K/mo asset. The ceiling is in the market size × price, not your effort.",
  },
  expert: {
    label: "EXPERT-DEPENDENT", short: "GREAT JOB", cls: "q-expert", color: "#e8b34b",
    examples: "coaching, AI implementation, construction, surgeons, influencers",
    desc: "Wealthy income, but hard to sell — the business IS the expert. A great job, a weak asset. Capacity caps what you can serve; you rent yourself a salary, not build equity.",
  },
  moat: {
    label: "MOAT-BUILT ENTERPRISE", short: "BIG GAME", cls: "q-moat", color: "#b48ce8",
    examples: "real AI, pharma, chips, cannabis, franchising, roll-ups, marketplaces, SaaS, CPG, finance, banks, energy",
    desc: "Barriers to entry ARE the advantage: fewer competitors, but deep skill + capital + often regulation required. Right vehicle, wrong clock — most need years, not 24 months.",
  },
  arb: {
    label: "EASY / HIGH MONEY", short: "ARBITRAGE", cls: "q-arb", color: "#5ad7d7",
    examples: "med spas, wealth advisory, GLP-1 clinics, eldercare, debt collection, real-estate syndication, commercial cleaning, elevator maintenance",
    desc: "The sweet spot the framework calls out: demand windows where the work is unglamorous or awkward, so few competitors show up. Boring + growing + automatable = founder-shaped.",
  },
};

// ---------- Reachability math ----------
// How much of a market one new competitor can realistically take in
// 24 months. Competition and sales cycle eat share hard.
export function shareCap(card) {
  if (card.truth.shareCap != null) return card.truth.shareCap;
  const t = card.truth;
  const s = 0.06 - 0.01 * ((t.competition ?? 3) - 1) - 0.006 * ((t.salesCycle ?? 1) - 1);
  return Math.max(0.002, Math.min(0.06, s));
}
// Effective reachable customers: market-share cap, also bounded by
// personal capacity for expert-class vehicles.
export function effCustomers(card) {
  const t = card.truth;
  return Math.min(t.customers * shareCap(card), t.capacity ?? Infinity);
}
export function potentialMRR(card) {
  return effCustomers(card) * card.truth.price;
}
export function isReachable(card) { return potentialMRR(card) >= TARGET_MRR; }

// ---------- Market cards ----------
// truth = hidden stats. customers = addressable buyer universe
// (US unless scope says SLC). price = $/month per customer.
export const CARDS = [
  // ===== ARBITRAGE — the sweet spot =====
  { id: "dental-voice", name: "AI Voice Reception for Dental Clinics", quadrant: "arb", scope: "US",
    blurb: "Answers the missed calls, books the appointment, texts back. Clinics bleed $1K+/missed lead.",
    bait: "US dental services: $157B/yr. Even 0.06% of that is $78M.",
    truth: { customers: 42000, price: 300, competition: 3, salesCycle: 1, churn: 0.04, autoLeverage: 5, margin: 0.82, headcountPer10k: 0.2, opex: 3000, demandHot: true },
    note: "Bottom-up: 42,000 US clinics × $300/mo = $12.6M/mo SAM. $100K/mo = 0.8% of SAM ≈ 334 clinics. The top-down bait is 40× the real number — and the real number still works." },
  { id: "eldercare", name: "Eldercare Coordination Platform", quadrant: "arb", scope: "SLC+",
    blurb: "Siblings coordinate care for aging parents: meds, visits, money, paperwork in one place.",
    bait: "US senior care: $500B/yr and the demographic wave is just starting.",
    truth: { customers: 9500, price: 450, competition: 2, salesCycle: 2, churn: 0.03, autoLeverage: 4, margin: 0.75, headcountPer10k: 0.3, opex: 2500, demandHot: true },
    note: "9,500 agencies/family-groups in metro markets × $450/mo = $4.3M/mo. Need ~222 customers. Unglamorous work, low competition, sticky churn." },
  { id: "robot-cleaning", name: "Robot-Assisted Commercial Cleaning Routes", quadrant: "arb", scope: "SLC+",
    blurb: "Night robots + one human check per building. Bid against human crews at fixed margin.",
    bait: "US commercial cleaning: $90B/yr. Everyone needs clean offices.",
    truth: { customers: 4200, price: 800, competition: 2, salesCycle: 1, churn: 0.05, autoLeverage: 5, margin: 0.55, headcountPer10k: 1.2, opex: 4000 },
    note: "4,200 metro commercial accounts × $800/mo = $3.4M/mo. Need 125 accounts — but headcount creeps in with routes. Automation is the whole margin story." },
  { id: "elevator-iot", name: "Elevator Maintenance IoT + Dispatch", quadrant: "arb", scope: "US",
    blurb: "Sensors on old elevators predict failures; dispatch replaces 3 AM panic calls with planned work.",
    bait: "Elevator maintenance: $12B/yr, contracts are sticky forever.",
    truth: { customers: 2600, price: 1400, competition: 2, salesCycle: 4, churn: 0.02, autoLeverage: 4, margin: 0.8, headcountPer10k: 0.3, opex: 3500 },
    note: "2,600 independent elevator firms/building owners × $1,400/mo = $3.6M/mo SAM. 4-month sales cycle eats your share cap — this one lives at the reachability line. Measure twice." },
  { id: "glp1-clinic", name: "GLP-1 Clinic Ops Stack", quadrant: "arb", scope: "US",
    blurb: "Booking, labs, dose-titration follow-up, churn prevention for the weight-loss clinic gold rush.",
    bait: "GLP-1 market: $100B+/yr and every med-spa wants a piece.",
    truth: { customers: 2600, price: 1100, competition: 1, salesCycle: 2, churn: 0.03, autoLeverage: 5, margin: 0.85, headcountPer10k: 0.2, opex: 3000, demandHot: true },
    note: "2,600 clinics scaling GLP-1 programs × $1,100/mo = $2.9M/mo. Demand window is wide open NOW; windows close. Timing is part of the vehicle." },
  { id: "medspa-os", name: "Med-Spa Operating System", quadrant: "arb", scope: "US",
    blurb: "Booking, inventory, re-treatment reminders, injector scheduling. Med-spas run on Instagram and Excel.",
    bait: "US med-spa market: $20B/yr growing 13% a year.",
    truth: { customers: 11000, price: 400, competition: 3, salesCycle: 1, churn: 0.05, autoLeverage: 4, margin: 0.78, headcountPer10k: 0.3, opex: 3000 },
    note: "11,000 US med-spas × $400/mo = $4.4M/mo SAM. Need 250 (2.3%). Arbitrage class: cash-rich owners, undigitized operations." },
  { id: "med-debt", name: "Medical-Debt Recovery Automation", quadrant: "arb", scope: "US",
    blurb: "Compliance-safe automated collections for small medical practices. Nobody likes this phone call.",
    bait: "US medical debt: $200B+ outstanding. Practices write it off.",
    truth: { customers: 15000, price: 350, competition: 3, salesCycle: 2, churn: 0.06, autoLeverage: 5, margin: 0.7, headcountPer10k: 0.4, opex: 3500, regulatory: true },
    note: "15,000 specialty practices × $350/mo = $5.25M/mo. Need 190. Regulatory risk is real — events can bite. Unglamorous = under-built." },

  // ===== EASY / LOW MONEY — starter traps =====
  { id: "power-plans", name: "Home Exterior Maintenance Plans", quadrant: "easy", scope: "SLC+",
    blurb: "Robot-assisted house washing + gutter checks on a subscription. You know the tech. Neighbors know the truck.",
    bait: "US home services: hundreds of $B. Every homeowner needs this.",
    truth: { customers: 8000, price: 120, competition: 4, salesCycle: 1, churn: 0.09, autoLeverage: 3, margin: 0.5, headcountPer10k: 1.5, opex: 2500 },
    note: "8,000 metro households × $120/mo = $960K/mo SAM. Even 3% share = $29K/mo. Top-1% income class — a fine living, not a $100K/mo asset. The vehicle caps you, not you it." },
  { id: "vending", name: "Smart Vending Route", quadrant: "easy", scope: "SLC+",
    blurb: "Telemetry-restocked machines in offices and gyms. Classic side-business with a robotics upgrade.",
    bait: "US vending: $12B/yr in snacks and drinks. Passive-income favorite.",
    truth: { customers: 3000, price: 250, competition: 3, salesCycle: 1, churn: 0.06, autoLeverage: 4, margin: 0.45, headcountPer10k: 0.8, opex: 2000 },
    note: "3,000 good metro locations × $250/mo net = $750K/mo. Location scarcity is the real TAM. Ceiling ≈ $30K/mo in this market." },
  { id: "airbnb-arb", name: "Short-Term Rental Arbitrage Mgmt", quadrant: "easy", scope: "SLC+",
    blurb: "Manage other people's condos for ski season and conferences. Software-y, but the inventory isn't yours.",
    bait: "US STR: $14B/yr. Utah tourism is booming.",
    truth: { customers: 2400, price: 600, competition: 4, salesCycle: 1, churn: 0.08, autoLeverage: 2, margin: 0.4, headcountPer10k: 1.2, opex: 2000 },
    note: "2,400 owner-clients × $600/mo fee = $1.44M/mo SAM; 4-way competition + churn → ~$43K/mo realistic ceiling. You're a property manager with extra steps." },
  { id: "seo-studio", name: "AI SEO Content Studio", quadrant: "easy", scope: "SLC+",
    blurb: "Programmatic content for local businesses. Your automation strength, pointed at the most commoditized service on earth.",
    bait: "Content marketing: $300B/yr globally. Every business needs traffic.",
    truth: { customers: 900, price: 1500, competition: 5, salesCycle: 1, churn: 0.10, autoLeverage: 5, margin: 0.6, headcountPer10k: 0.6, opex: 2000 },
    note: "900 metro SMB clients × $1,500/mo = $1.35M/mo SAM, but 5/5 competition and 10% churn → ~$27K/mo. AI made supply infinite; price followed." },

  // ===== EXPERT-DEPENDENT — great jobs =====
  { id: "ai-consulting", name: "Productized AI Implementation (Manufacturing)", quadrant: "expert", scope: "US",
    blurb: "You walk the floor, find the automatable process, ship it. Retainer pricing. Utah's Silicon Slopes is your backyard.",
    bait: "AI consulting: $80B/yr. Every plant wants a roadmap.",
    truth: { customers: 1400, price: 4000, competition: 3, salesCycle: 4, churn: 0.05, autoLeverage: 2, margin: 0.5, headcountPer10k: 1.2, opex: 3000, capacity: 25 },
    note: "Market is big enough (need 25 clients × $4K = $100K exactly) — but YOUR capacity is 25. The cap is you. Great job; the day you stop billing, revenue stops." },
  { id: "robotics-integration", name: "Robotics Integration → Maintenance Contracts", quadrant: "expert", scope: "US",
    blurb: "Install cells for mid-market manufacturers, then sell the maintenance contract. Hardware-flavored SaaS.",
    bait: "Industrial robotics: $60B/yr. Labor shortage forces the buy.",
    truth: { customers: 600, price: 6000, competition: 3, salesCycle: 6, churn: 0.03, autoLeverage: 4, margin: 0.55, headcountPer10k: 1.5, opex: 4000, capacity: 20, shareCap: 0.035 },
    note: "600 plants × $6K/mo contracts; capacity 20 = $120K/mo at the cap. 6-month cycles mean every deal must start early. Reachable — if your calendar obeys the sales cycle." },
  { id: "exec-coaching", name: "AI Executive Coaching", quadrant: "expert", scope: "US",
    blurb: "Execs will pay to not feel stupid about AI. Group programs scale better than 1:1 — but you're still the product.",
    bait: "Executive coaching: $10B/yr. AI anxiety is at an all-time high.",
    truth: { customers: 5000, price: 800, competition: 4, salesCycle: 1, churn: 0.07, autoLeverage: 1, margin: 0.7, headcountPer10k: 1.0, opex: 1500, capacity: 30 },
    note: "30 seats × $800/mo = $24K/mo hard ceiling. No automation leverage — the deliverable is you. Income class masquerading as a software play." },
  { id: "construction-cert", name: "Construction Tech Certification", quadrant: "expert", scope: "SLC+",
    blurb: "Train the trades on the new tools. Utah builds; contractors need upskilling.",
    bait: "US construction: $2T/yr. Chronic labor shortage = chronic training need.",
    truth: { customers: 2200, price: 250, competition: 3, salesCycle: 1, churn: 0.08, autoLeverage: 3, margin: 0.6, headcountPer10k: 0.8, opex: 2000 },
    note: "2,200 regional firms × $250/mo = $550K/mo SAM; realistic ceiling ≈ $22K/mo. Regional cap. Good income, wrong size." },
  { id: "vet-teletriage", name: "Veterinary Tele-Triage", quadrant: "expert", scope: "US",
    blurb: "AI first-pass triage for after-hours vet calls; clinics subscribe per location.",
    bait: "US pet care: $150B/yr. People spend on pets like nothing else.",
    truth: { customers: 9000, price: 350, competition: 3, salesCycle: 2, churn: 0.04, autoLeverage: 4, margin: 0.78, headcountPer10k: 0.3, opex: 3000 },
    note: "9,000 clinics × $350/mo = $3.15M/mo SAM; need 286 (3.2%) — right at the share cap line. Reachable but not comfortable." },

  // ===== MOAT-BUILT — right vehicles, wrong clocks =====
  { id: "saas-autorepair", name: "Vertical SaaS for Auto Repair Shops", quadrant: "moat", scope: "US",
    blurb: "Estimates, parts ordering, customer texts for indies. The classic vertical-SaaS wedge — and a crowded one.",
    bait: "US auto repair: $500B/yr. Shops are analog goldmines.",
    truth: { customers: 42000, price: 300, competition: 4, salesCycle: 3, churn: 0.03, autoLeverage: 5, margin: 0.85, headcountPer10k: 0.15, opex: 4000 },
    note: "42,000 shops × $300/mo = $12.6M/mo SAM; share cap 3.2% → $400K/mo potential. Mathematically the strongest card in the deck — and it demands near-perfect execution, capital discipline, and months of GTM before revenue." },
  { id: "trades-marketplace", name: "Skilled-Trades Labor Marketplace", quadrant: "moat", scope: "SLC+",
    blurb: "Uber for certified tradespeople. Both sides of the marketplace are cold at month one.",
    bait: "Skilled trades: $600B/yr. Finding a plumber is still pain.",
    truth: { customers: 15000, price: 200, competition: 5, salesCycle: 6, churn: 0.07, autoLeverage: 3, margin: 0.6, headcountPer10k: 0.5, opex: 4500 },
    note: "Two-sided cold-start: liquidity takes years, not months. Share cap collapses to 0.2% → $6K/mo potential. Textbook 'right idea, wrong clock'." },
  { id: "cleaning-rollup", name: "Cleaning Franchise Roll-Up", quadrant: "moat", scope: "US",
    blurb: "Buy 3–5 local cleaning franchises, standardize, automate dispatch, resell at multiple. The PE playbook.",
    bait: "Cleaning franchises print money; roll-ups are the 2020s PE favorite.",
    truth: { customers: 250, price: 3000, competition: 3, salesCycle: 9, churn: 0.04, autoLeverage: 3, margin: 0.35, headcountPer10k: 3.0, opex: 5000 },
    note: "Acquisition cycles run 9+ months and capital gates the first deal. In a 24-month window with $60K: structurally impossible. This is a 5-year vehicle with other people's money." },
  { id: "ai-chips", name: "AI Inference Chip Startup", quadrant: "moat", scope: "US",
    blurb: "Design an inference accelerator for edge devices. You have ambition; do you have a fab relationship?",
    bait: "AI compute: $300B+/yr and still climbing.",
    truth: { customers: 120, price: 25000, competition: 5, salesCycle: 18, churn: 0.02, autoLeverage: 3, margin: 0.5, headcountPer10k: 2.0, opex: 8000 },
    note: "120 plausible design-win accounts; 18-month cycles; share cap 0.2% → $6K/mo. The bait number is real and irrelevant. Billionaire-class vehicle, month-24 impossibility." },
  { id: "trial-match", name: "Clinical-Trial Matching AI", quadrant: "moat", scope: "US",
    blurb: "Match patient records to open trials. Real problem, real regulation, real sales cycles.",
    bait: "Clinical trials: $70B/yr. Patient matching is famously broken.",
    truth: { customers: 900, price: 5000, competition: 4, salesCycle: 12, churn: 0.02, autoLeverage: 4, margin: 0.75, headcountPer10k: 0.5, opex: 4500 },
    note: "900 sites × $5K/mo = $4.5M/mo SAM, but 12-month cycles + HIPAA review → share cap 0.2% → $9K/mo in-window. Right vehicle; you'd see revenue in month 3 of year two at best." },
  { id: "smb-lending", name: "Embedded Lending for SMBs", quadrant: "moat", scope: "US",
    blurb: "Point-of-care credit for small businesses, embedded in software you also sell.",
    bait: "SMB credit: $1T+ outstanding. Banks underserve everyone.",
    truth: { customers: 30000, price: 150, competition: 5, salesCycle: 6, churn: 0.05, autoLeverage: 4, margin: 0.6, headcountPer10k: 0.5, opex: 5000, regulatory: true },
    note: "Take-rate math is fine; licensing, underwriting model validation and bank partnerships are not a 24-month job. Regulatory event risk compounds it." },
  { id: "cpg-soda", name: "Functional Soda Brand", quadrant: "moat", scope: "US",
    blurb: "A better-for-you sparkling line. DTC first, then retail. CPG is where margin goes to die — politely.",
    bait: "Functional beverages: $30B/yr. Health consumers pay premiums.",
    truth: { customers: 3500, price: 400, competition: 4, salesCycle: 3, churn: 0.09, autoLeverage: 3, margin: 0.3, headcountPer10k: 1.8, opex: 3500 },
    note: "3,500 retail accounts × $400/mo wholesale = $1.4M/mo; 30% margin after co-packing + slotting → structural ceiling ≈ $42K/mo profit-class revenue. Brand wars are capital wars." },

  // ===== LABOR-HEAVY COMMODITY — the avoid list =====
  { id: "smb-agency", name: "SMB Marketing Agency", quadrant: "labor", scope: "SLC+",
    blurb: "Every business needs marketing. So does every other freelancer with a Canva account.",
    bait: "SMB marketing: $400B/yr. Recession-proof — every business needs leads.",
    truth: { customers: 6000, price: 1200, competition: 5, salesCycle: 1, churn: 0.14, autoLeverage: 2, margin: 0.35, headcountPer10k: 2.5, opex: 2500 },
    note: "Top-line math LOOKS reachable ($144K/mo potential) — read the headcount line: 2.5 humans per $10K MRR. At $100K/mo you'd employ 15 people costing $78K/mo against $35K/mo gross profit. The agency is a job with a firing problem." },
  { id: "tech-gym", name: "Tech-Enabled Boutique Gym", quadrant: "labor", scope: "SLC+",
    blurb: "SLC is the fittest state in America. Your gym has app check-ins and recovery tech. It still has mops.",
    bait: "US fitness: $100B/yr. Utah demographics are perfect.",
    truth: { customers: 1200, price: 150, competition: 4, salesCycle: 1, churn: 0.05, autoLeverage: 3, margin: 0.3, headcountPer10k: 3.0, opex: 6000 },
    note: "A gym's TAM is its radius: 1,200 members × $150 = $180K/mo at FULL saturation of one metro market. The framework's data point: zero $1B service-gym owners. Low barrier, local ceiling, staff-heavy." },
  { id: "event-av", name: "Event Tech + AV Robotics", quadrant: "labor", scope: "SLC+",
    blurb: "Camera robots, LED walls, automated coverage for events. Fun work. Feast-or-famine work.",
    bait: "US events: $70B/yr. Experiential spending keeps growing.",
    truth: { customers: 2500, price: 900, competition: 4, salesCycle: 1, churn: 0.12, autoLeverage: 2, margin: 0.4, headcountPer10k: 2.8, opex: 3000 },
    note: "2,500 event clients × $900/mo retainer = $2.25M/mo SAM; 12% churn + 2.8 staff per $10K → structural ceiling well under target. Commodity labor with seasonal demand." },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

// ---------- Research probes ----------
// cost $, reveal stats with error shrinking as research skill grows.
export const PROBES = [
  { id: "search", name: "Search-Volume Check", cost: 1000, reveals: ["tam"],
    desc: "Keyword + census counts. Reveals a bottom-up TAM estimate." },
  { id: "teardown", name: "Competitor Teardown", cost: 2500, reveals: ["competition", "tam"],
    desc: "Reverse-engineer what incumbents charge and how crowded it is." },
  { id: "interviews", name: "10 Customer Interviews", cost: 3000, reveals: ["price", "churn"],
    desc: "Ask buyers what they'd pay and why they'd leave. Reveals price point + churn." },
  { id: "presell", name: "Pre-Sell Pilot Offer", cost: 5000, reveals: ["demand", "cycle", "price"],
    desc: "Sell it before you build it. Reveals demand window, sales cycle, price. Validates the business (better unit economics later)." },
];

// ---------- Skills & courses ----------
export const SKILLS = ["research", "marketing", "sales"];
export const SKILL_LABEL = { research: "Market Research", marketing: "Marketing", sales: "Sales" };
export const COURSE = { cost: 3000, cap: 4 }; // courses raise to 4; doing raises to 5
export const HIRING = {
  growth: { name: "Growth Marketer", salary: 7000, effect: "marketing skill effectively +2 (CAC penalty)" },
  sales: { name: "Sales Lead", salary: 9000, effect: "sales skill effectively +2 (deal win rates)" },
  ops: { name: "Ops Automator", salary: 5000, effect: "churn ×0.75, burn ×0.85 — your strength, hired" },
};
export const CONSULT_INCOME = 12000;
export const CONSULT_MAX = 3;
export const PIVOT_COST = 5000;
export const SELL_MULT = 2.2;

// ---------- MVP tiers ----------
export const MVP = [
  { id: 0, name: "Quick MVP", cost: 8000, quality: 1, desc: "Ugly, fast. CAC ×1.15, churn ×1.15." },
  { id: 1, name: "Standard Build", cost: 20000, quality: 2, desc: "Balanced. No modifiers." },
  { id: 2, name: "Polished Launch", cost: 40000, quality: 3, desc: "Solid first impression. CAC ×0.9, churn ×0.85." },
];
// Your automation perk: build cost × (1 − 0.08 × autoLeverage) → up to −40%
export function buildCost(card, tier) {
  return Math.round(MVP[tier].cost * (1 - 0.08 * card.truth.autoLeverage));
}

// ---------- Channels ----------
export const CHANNELS = [
  { id: "cold", name: "Cold Outbound", baseCAC: 180, delay: 0, ceiling: 0.30,
    desc: "Emails/DMs/calls. Works for B2B tickets ≥ $300/mo." },
  { id: "ads", name: "Paid Ads", baseCAC: 320, delay: 0, ceiling: 0.25,
    desc: "Scalable spend, brutal CAC. Needs high ticket + margin." },
  { id: "seo", name: "Content / SEO", baseCAC: 90, delay: 3, ceiling: 0.45,
    desc: "Cheap customers with a 3-month lag. Compounds if you survive the wait." },
  { id: "community", name: "Communities & Partnerships", baseCAC: 140, delay: 2, ceiling: 0.22,
    desc: "Referrals, integrations, local groups. Slow trust, warm leads." },
  { id: "market", name: "Marketplaces & Directories", baseCAC: 220, delay: 1, ceiling: 0.18,
    desc: "Listing platforms bring buyers — at commission-adjacent CAC." },
];

// ---------- Random events ----------
// when(s): eligible?  apply(g): mutate state; return log text.
export const EVENTS = [
  { id: "viral", name: "A viral thread about your product", cls: "good",
    when: (s) => s.company && s.company.customers > 5,
    apply: (g) => { g.addMod("cacMult", 0.6, 2, "viral buzz: CAC ×0.6"); return "CAC ×0.6 for 2 months — the algorithm loved you."; } },
  { id: "competitor", name: "A funded competitor launches in your niche", cls: "bad",
    when: (s) => s.company != null,
    apply: (g) => { g.addMod("compAdd", 1, 3, "competitor: competition +1"); return "Competition +1 for 3 months. CAC up, share cap down."; } },
  { id: "churn-spike", name: "Churn spike — a bad review cycle", cls: "bad",
    when: (s) => s.company && s.company.customers > 20,
    apply: (g) => { g.addMod("churnMult", 1.4, 2, "churn spike ×1.4"); return "Churn ×1.4 for 2 months. Fix the leak or drown."; } },
  { id: "whale", name: "A whale inquires — enterprise interest", cls: "good",
    when: (s) => s.company && s.company.card.truth.price >= 800,
    apply: (g) => { g.spawnWhaleDeal(); return "A big-ticket deal entered your pipeline. Work it (sales check)."; } },
  { id: "platform", name: "Platform algorithm change", cls: "bad",
    when: (s) => s.company && s.company.channelSpend.seo > 0,
    apply: (g) => { g.addMod("channel-seo", 1.8, 2, "SEO reach cut"); return "SEO channel CAC ×1.8 for 2 months. You don't own the distribution."; } },
  { id: "recession", name: "Macro wobble — buyers tighten spend", cls: "bad",
    when: (s) => s.month >= 8,
    apply: (g) => { g.addMod("churnMult", 1.25, 3, "recession churn ×1.25"); g.addMod("winMult", 0.8, 3, "recession win-rate ×0.8"); return "Churn ×1.25 and deal win-rate ×0.8 for 3 months."; } },
  { id: "referral", name: "Referral wave from happy customers", cls: "good",
    when: (s) => s.company && s.company.customers > 30,
    apply: (g) => { const n = g.addCustomers(Math.max(1, Math.round(g.state.company.customers * 0.15))); g.log(`+${n} customers from referrals. Word of mouth is the only free channel.`, "good"); g.grantKnowledge("channel-ceiling"); return `+${n} customers, free.`; } },
  { id: "reg-break", name: "Regulatory scare in your category", cls: "bad",
    when: (s) => s.company && s.company.card.truth.regulatory,
    apply: (g) => { g.addMod("cacMult", 1.35, 3, "regulatory chill"); return "CAC ×1.35 for 3 months — buyers wait when regulators talk. This was the hidden risk you may not have probed."; } },
  { id: "window-close", name: "The demand window starts closing", cls: "bad",
    when: (s) => s.company && s.company.card.truth.demandHot && s.month >= 10,
    apply: (g) => { g.addMod("compAdd", 1, 99, "window closing: competition +1"); g.log("The arbitrage window is closing — copycats arrived. Hot demands don't stay hot.", "warn"); return "Competition +1 until end of run. Windows close; that's what made them windows."; } },
  { id: "grant", name: "Small-business innovation grant", cls: "good",
    when: (s) => s.month <= 12 && s.capital < 40000,
    apply: (g) => { g.state.capital += 8000; g.log("+$8,000 grant for automating local business. Free money exists — it just takes paperwork.", "good"); return "+$8,000 capital."; } },
  { id: "key-hire", name: "A star applicant wants in (cheap)", cls: "good",
    when: (s) => s.company && !s.company.hires.ops && s.month >= 6,
    apply: (g) => { g.state.company.hires.ops = true; g.log("Ops automator hired at half salary this month (you'll pay full from next).", "good"); return "Free ops automator hire this month."; } },
  { id: "copycat", name: "A copycat undercuts your price 40%", cls: "bad",
    when: (s) => s.company && s.company.customers > 50,
    apply: (g) => { g.addMod("churnMult", 1.3, 2, "copycat churn ×1.3"); return "Churn ×1.3 for 2 months. Price wars are a commodity-class weapon — check what class you're playing."; } },
];

// ---------- Knowledge base (debrief lessons) ----------
export const KNOWLEDGE = {
  "tam-bottomup": { title: "Bottom-up TAM beats top-down bait",
    body: "“0.001% of a $48B market” is a feeling, not a number. TAM = (countable buyers) × (what they actually pay). The bait number is always 10–100× the reachable one — and sometimes the honest bottom-up number is still enough." },
  "som-vs-target": { title: "SOM vs. your number",
    body: "Before committing: can the reachable share of this market hit $100K/mo in 24 months? Competition and sales cycle eat share cap. Some vehicles mathematically cannot get you there — no effort fixes a wrong boat." },
  "validate-before-build": { title: "Validate before you build",
    body: "Probes cost months and dollars; building on guesses costs everything. Every hidden stat you didn't reveal (churn, cycle, price) is a bet you placed without seeing the board." },
  "presell": { title: "Pre-selling is the cheapest market research",
    body: "Money changes opinions: a pre-sold pilot reveals real demand, real price tolerance and real cycle time — and validated businesses get better unit economics later." },
  "cac-ltv": { title: "CAC : LTV must be ≥ 3 : 1",
    body: "LTV ≈ (price × margin) ÷ churn. If acquisition costs more than a third of a customer's lifetime value, growth burns cash by construction — bigger budgets just burn faster." },
  "payback": { title: "CAC payback under 12 months",
    body: "Payback = CAC ÷ (price × margin). Slow payback means every new customer is a loan you make to the market. Runway dies quietly this way." },
  "channel-ceiling": { title: "Every channel has a ceiling",
    body: "Channels saturate: the same audience, the same auction, the same directory. Spend past a channel's ceiling just raises CAC. Growth needs multiple channels — each with its own math." },
  "price-positioning": { title: "Price is positioning — and churn answers",
    body: "Raising price lifts LTV but lifts churn and lowers win rate. There is no free margin; there is only a trade you chose (or didn't) with your eyes open." },
  "vehicle-quadrant": { title: "The boat matters more than the swimmer",
    body: "The Idiot Index thesis: effort multiplies whatever vehicle you picked. A labor-heavy commodity scales by hiring humans until payroll eats the margin; an arbitrage window scales by showing up where competitors don't." },
  "headcount-trap": { title: "Labor-heavy vehicles scale by hiring",
    body: "Headcount per $10K MRR is the tell. Agencies, gyms, events: 2–3 humans per $10K. Automation can't touch delivery that IS human labor — the P&L shows it every month." },
  "automation-margin-not-gtm": { title: "Automation buys margin, not distribution",
    body: "Your strength (automating anything with AI/robotics) improves gross margin, opex and churn — never who finds out you exist. Founder-trap #1: shipping better instead of selling more." },
  "capacity-ceiling": { title: "Expert businesses cap out — great job, weak asset",
    body: "If the deliverable is you (or your team's hours), revenue caps at capacity. Hitting $100K/mo as a consultancy means you built yourself an expensive job with no exit." },
  "deal-pipeline": { title: "High-ticket sales are a pipeline, not a switch",
    body: "Long cycles mean deals opened this month close months later — and die of staleness if unworked. Campaigns that ignore cycle time are donations to next quarter's hope." },
  "opportunity-cost": { title: "Consulting income has an opportunity cost",
    body: "Every $12K side-gig month bought runway and cost a GTM action. Sometimes that's right (survival); the debrief shows what the slot would have earned instead." },
};

// ---------- Case files (rise & fall, from the documentary set) ----------
// Popular-source summaries; used as flavor in debriefs, not as data.
export const CASE_FILES = [
  { name: "Wingstop", lesson: "Franchisor overbuilding + delivery take rates: growth funded by franchisee pain ends at the litigation table." },
  { name: "Dairy Queen", lesson: "Remodel demands vs. franchisee economics: when the brand's capex lands on the operator's P&L, the alliance cracks." },
  { name: "Dunkin'", lesson: "PE buyout + leverage: the business becomes the debt service. Incentives decide outcomes, not effort." },
  { name: "Foot Locker", lesson: "One supplier went DTC (Nike) and the malls declined — a platform built on someone else's channel dies when they walk." },
  { name: "McDonald's", lesson: "Rent-vs-royalty real-estate model: the operator who owns the ground owns the game. Also: the real business is often not the one on the menu." },
  { name: "Late-night TV", lesson: "Distribution shifted (DVR → YouTube → podcasts); appointment audiences aged out. The format survived; the window didn't." },
];