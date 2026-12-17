// ============================================================
// THE $100K RUN — UI (DOM rendering + interaction)
// ============================================================
import { Game, money } from "./engine.js";
import * as D from "./data.js";

let game = null;
let selCard = null;      // selected card id (scout board)
let backTo = "title";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function show(id) {
  for (const s of document.querySelectorAll(".screen")) s.classList.add("hidden");
  $(`screen-${id}`).classList.remove("hidden");
}
function goBack() {
  if (backTo === "game") { show("game"); renderGame(); }
  else show(backTo);
}

// ---------- toasts ----------
function toast(msg, kind = "") {
  if (!msg) return;
  const el = document.createElement("div");
  el.className = `toast ${kind}`;
  el.textContent = msg;
  $("toast-root").appendChild(el);
  setTimeout(() => el.remove(), 4200);
}

// ---------- confirm dialog (custom DOM, no native dialogs) ----------
function askYesNo(title, bodyHtml, onYes, yesLabel = "CONFIRM") {
  const m = modal(`<h3>${title}</h3>${bodyHtml}
    <div class="row"><button class="btn primary" id="yn-yes">${yesLabel}</button><button class="btn" id="yn-no">CANCEL</button></div>`);
  m.querySelector("#yn-yes").onclick = () => { closeModal(); onYes(); };
  m.querySelector("#yn-no").onclick = closeModal;
}

// ---------- modal ----------
function modal(html) {
  const root = $("modal-root");
  root.innerHTML = `<div class="modal">${html}</div>`;
  root.classList.remove("hidden");
  root.onclick = (e) => { if (e.target === root) closeModal(); };
  return root.querySelector(".modal");
}
function closeModal() { $("modal-root").classList.add("hidden"); $("modal-root").innerHTML = ""; }

// ============================================================
// TITLE / HELP / IDIOT INDEX
// ============================================================
export function initTitle() {
  const params = new URLSearchParams(location.search);
  if (params.get("seed")) $("seed-input").value = params.get("seed");
  $("btn-start").onclick = () => startRun($("seed-input").value.trim());
  $("btn-continue").onclick = () => {
    const g = Game.load();
    if (g && !g.state.ended) { game = g; show("game"); renderGame(); toast("Run restored."); }
    else toast("No usable save.", "warn");
  };
  $("btn-idiot").onclick = () => { renderIdiot(); show("idiot"); };
  $("btn-help").onclick = () => { renderHelp(); show("help"); };
  $("btn-continue").classList.toggle("hidden", !Game.load());
  for (const b of document.querySelectorAll("[data-back]")) b.onclick = goBack;
}

function renderIdiot() {
  const Q = D.QUADRANTS;
  const cell = (q, sub) => `
    <div class="iquad ${Q[q].cls}">
      <h4>${Q[q].label} <span class="dim">— ${Q[q].short}</span></h4>
      <p><b>${Q[q].examples}</b></p>
      <p>${Q[q].desc}</p>
    </div>`;
  $("idiot-grid").innerHTML = `
    <div class="axis"></div><div class="axis">EASY TO OPERATE</div><div class="axis">HARD TO OPERATE</div>
    <div class="axis" style="writing-mode:vertical-rl">MONEY: LOW</div>
    ${cell("easy")}${cell("labor")}
    <div class="axis" style="writing-mode:vertical-rl">MONEY: HIGH</div>
    ${cell("arb")}${cell("moat")}
    <div class="axis"></div>
    <div class="iquad ${Q.expert.cls}" style="grid-column: 2 / 4"><h4>${Q.expert.label} — ${Q.expert.short} <span class="dim">(medium difficulty, medium money)</span></h4><p><b>${Q.expert.examples}</b></p><p>${Q.expert.desc}</p></div>`;
}

function renderHelp() {
  $("help-body").innerHTML = `
    <section><b> premise.</b> 24 months, $60K, one business. Goal: <b>$100K MRR</b> by month 24. You are technical (automation perk: cheaper builds, better margins) but weak at market research, marketing and sales — the game charges you for that until you train, hire, or learn by doing.</section>
    <section><b>turns.</b> Each month you get <b>2 action slots</b>. Actions cost slots and money. END MONTH resolves revenue, churn, burn, deals and events.</section>
    <section><b>scout.</b> A hand of 5 market cards. Each hides its true numbers (TAM, price, competition, sales cycle, churn, automation leverage). <b>Probes</b> reveal stats with error that shrinks as your research skill grows. Committing blind is allowed — and expensive.</section>
    <section><b>the math that matters.</b> Reachability = share-cap × buyers × price. Competition and long sales cycles crush share caps. Some vehicles <i>mathematically</i> cannot reach $100K/mo in 24 months. That's the Idiot Index lesson: the boat matters more than the swimmer.</section>
    <section><b>build.</b> Three MVP tiers. Your automation perk discounts cost by up to 40% — but automation buys margin, never distribution.</section>
    <section><b>go-to-market.</b> Channels hide real CACs and have hard ceilings. Low marketing skill inflates CAC ~40%. High-ticket cards sell through a <b>pipeline</b>: deals close after a delay and die if unworked. Price is a slider with consequences: higher price → more LTV, more churn, lower win rate.</section>
    <section><b>endings.</b> Win tiers by final MRR; loss = runway $0 or out of time. You can also flip (sell the MVP) or pivot (switch vehicles mid-run, at a cost). Every run ends in a <b>debrief</b>: the lessons your decisions actually exercised, and the vehicles you didn't pick.</section>
    <section><b>replays.</b> Runs are seeded — share a seed, compare decisions. Educational fiction: numbers are order-of-magnitude estimates for learning, not investment advice.</section>`;
}

// ============================================================
// RUN LIFECYCLE
// ============================================================
function startRun(seed) {
  game = new Game(seed || undefined);
  selCard = null;
  show("game");
  renderGame();
}

function afterAction(res) {
  if (res && !res.ok) toast(res.msg, "bad");
  else if (res && res.msg) toast(res.msg, res.state?.outcome ? "" : "good");
  renderGame();
  if (game?.state.ended) showEnding();
}

// ============================================================
// GAME RENDER
// ============================================================
function renderGame() {
  const s = game.state;
  $("hud-month").innerHTML = `MONTH <b>${Math.min(s.month, D.MONTHS)}</b>/${D.MONTHS}`;
  $("hud-capital").innerHTML = `CAPITAL <b class="${s.capital < 15000 ? "warn" : ""}">${money(s.capital)}</b>`;
  $("hud-mrr").innerHTML = `MRR <b class="${game.mrr() >= D.TARGET_MRR ? "good" : ""}">${money(game.mrr())}</b>`;
  $("hud-slots").innerHTML = `SLOTS <span class="slots-pip">${"●".repeat(s.slots)}<span class="spent">${"○".repeat(D.SLOTS_PER_MONTH - s.slots)}</span></span>`;
  $("hud-phase").textContent = s.ended ? "—" : ({ scout: "SCOUT", build: "BUILD", gtm: "GO-TO-MARKET" })[s.phase];

  renderActions();
  renderBoard();
  renderSide();
  window.__bots?.onRender?.();
}

// ---------- actions column ----------
function actRow(label, sub, cost, onclick, disabled, cls = "") {
  const el = document.createElement("div");
  el.className = "act" + (disabled ? " disabled" : "") + (cls ? " " + cls : "");
  el.innerHTML = `<span>${esc(label)}${sub ? `<span class="sub">${esc(sub)}</span>` : ""}</span><span class="cost">${esc(cost)}</span>`;
  if (!disabled) el.onclick = onclick;
  return el;
}

function renderActions() {
  const s = game.state;
  const col = $("col-actions");
  col.innerHTML = "";
  const noSlots = s.slots <= 0 || s.ended;

  if (s.phase === "scout" || s.phase === "build") {
    const p = document.createElement("div");
    p.className = "panel";
    p.innerHTML = `<h3>ACTIONS</h3>`;
    col.appendChild(p);
    if (s.phase === "scout") {
      p.appendChild(actRow("Scout new deals", "Replace your hand with the next deals in the deck", "$1,000 · 1 slot",
        () => afterAction(game.redrawHand()), noSlots || s.capital < 1000));
    } else {
      p.appendChild(actRow("Committed", game.card()?.name ?? "", "", () => {}, true));
    }
    for (const sk of D.SKILLS) {
      const lvl = s.skills[sk];
      p.appendChild(actRow(`Course: ${D.SKILL_LABEL[sk]}`, lvl >= D.COURSE.cap ? `at course cap (${D.COURSE.cap}) — reach 5 by doing` : `+1 → ${lvl + 1}`, `$${D.COURSE.cost} · 1 slot`,
        () => afterAction(game.takeCourse(sk)), noSlots || lvl >= D.COURSE.cap || s.capital < D.COURSE.cost));
    }
    const hint = document.createElement("div");
    hint.className = "panel hint";
    hint.innerHTML = s.phase === "scout"
      ? "Click a card to probe it and read the vehicle class. Commit when the reachable-share math clears $100K/mo — or accept the risk."
      : "Pick a build tier. Your automation perk discounts cost by up to 40%.";
    col.appendChild(hint);
  }

  if (s.phase === "gtm" && !s.ended) {
    const co = s.company;
    const p1 = document.createElement("div"); p1.className = "panel"; p1.innerHTML = "<h3>OPERATIONS</h3>";
    p1.appendChild(actRow("Run campaign", "Pick a channel, set budget, see estimated CAC", "budget · 1 slot",
      () => campaignModal(), noSlots || s.capital < 500));
    if (co.deals.length) p1.appendChild(actRow("Work pipeline", `${co.deals.length} open deal(s): +15% win each`, "1 slot",
      () => afterAction(game.workPipeline()), noSlots));
    p1.appendChild(actRow("Adjust price", "60%–180% of list. Churn & win-rate respond.", "1 slot",
      () => priceModal(), noSlots));
    if (co.autoStacks < 3) p1.appendChild(actRow(`Automate ops (${co.autoStacks}/3)`, "churn ×0.85, burn ×0.85 per stack", "$4,000 · 1 slot",
      () => afterAction(game.autoOps()), noSlots || s.capital < 4000));
    col.appendChild(p1);

    const p2 = document.createElement("div"); p2.className = "panel"; p2.innerHTML = "<h3>TEAM</h3>";
    for (const [role, h] of Object.entries(D.HIRING)) {
      const hired = co.hires[role];
      p2.appendChild(actRow(`${hired ? "✓ " : ""}${h.name}`, h.effect, hired ? `${money(h.salary)}/mo — fire free` : `${money(h.salary)}/mo · 1 slot`,
        () => hired ? afterAction(game.fire(role)) : afterAction(game.hire(role)), !hired && noSlots, hired ? "danger" : ""));
    }
    col.appendChild(p2);

    const p3 = document.createElement("div"); p3.className = "panel"; p3.innerHTML = "<h3>SURVIVAL & EXITS</h3>";
    p3.appendChild(actRow("Consulting month", `+$${D.CONSULT_INCOME.toLocaleString()} — bought with a GTM slot (${s.consults}/${D.CONSULT_MAX} used)`, "1 slot",
      () => afterAction(game.consult()), noSlots || s.consults >= D.CONSULT_MAX));
    p3.appendChild(actRow("Pivot vehicle", "Switch to another card in your hand. Resets customers, keeps skills & team.", `$${D.PIVOT_COST.toLocaleString()} · 1 slot`,
      () => pivotModal(), noSlots || s.capital < D.PIVOT_COST || s.hand.length < 2));
    p3.appendChild(actRow("Sell the MVP", `Flip: ~${D.SELL_MULT}× build cost + traction multiple. Ends the run.`, "free action",
      () => askYesNo("SELL THE MVP?", `<p class="warn">This ends the run. No $100K/mo, no autopsy — you walk with the proceeds.</p>`,
        () => afterAction(game.sellMvp()), "SELL"), false, "danger"));
    col.appendChild(p3);
  }
}

// ---------- board column ----------
function qBadge(q) {
  const Q = D.QUADRANTS[q];
  return `<span class="q-badge" style="color:${Q.color}">${Q.short}</span>`;
}

function chip(label, cls = "") { return `<span class="chip ${cls}">${esc(label)}</span>`; }

function revealedChips(cardId) {
  const rev = game.state.revealed[cardId] ?? {};
  const out = [];
  if (rev.tam) out.push(chip(`SAM ~${money(rev.tam.value)}/mo`, "est"));
  if (rev.competition) out.push(chip(`comp ~${rev.competition.value}/5`, "est"));
  if (rev.price) out.push(chip(`price ~${money(rev.price.value)}/mo`, "est"));
  if (rev.churn) out.push(chip(`churn ~${(rev.churn.value * 100).toFixed(1)}%/mo`, "est"));
  if (rev.cycle) out.push(chip(`cycle ~${rev.cycle.value}mo`, "est"));
  if (rev.demand) out.push(chip(rev.demand.value === "hot" ? "demand HOT" : "demand cold", rev.demand.value === "hot" ? "hot" : ""));
  if (rev.__validated) out.push(chip("✓ presold"));
  return out.join("");
}

function renderBoard() {
  const s = game.state;
  const board = $("col-board");
  board.innerHTML = "";
  if (s.phase === "scout") {
    const p = document.createElement("div"); p.className = "panel";
    p.innerHTML = `<h3>DEAL FLOW <span class="dim">— click a card: probe / read / commit</span></h3><div class="hand" id="hand"></div>`;
    board.appendChild(p);
    const hand = p.querySelector("#hand");
    for (const id of s.hand) {
      const c = D.CARD_BY_ID ?? null; void c;
      const card = game.cardDefs.find((x) => x.id === id);
      const el = document.createElement("div");
      el.className = "mcard" + (selCard === id ? " sel" : "");
      el.innerHTML = `<h4>${esc(card.name)}</h4>${qBadge(card.quadrant)}
        <div class="blurb">${esc(card.blurb)}</div>
        <div class="bait">📣 ${esc(card.bait)}</div>
        <div class="chips">${revealedChips(id)}</div>`;
      el.onclick = () => cardModal(id);
      hand.appendChild(el);
    }
  } else if (s.phase === "build") {
    const card = game.card();
    const p = document.createElement("div"); p.className = "panel";
    p.innerHTML = `<h3>BUILD — ${esc(card.name)} ${qBadge(card.quadrant)}</h3>
      <div class="blurb dim">${esc(card.blurb)}</div>
      <div class="chips" style="margin:8px 0">${revealedChips(card.id)}</div>
      <h3>CHOOSE A TIER <span class="dim">— automation perk already discounts these prices</span></h3><div id="tiers"></div>`;
    board.appendChild(p);
    const tiers = p.querySelector("#tiers");
    for (const t of D.MVP) {
      const cost = D.buildCost(card, t.id);
      tiers.appendChild(actRow(t.name, t.desc, `${money(cost)} · 1 slot`,
        () => afterAction(game.build(t.id)), s.slots <= 0 || s.capital < cost));
    }
  } else if (s.phase === "gtm") {
    const co = s.company; const card = co.card;
    const mrr = game.mrr();
    const p = document.createElement("div"); p.className = "panel";
    p.innerHTML = `<h3>${esc(card.name)} ${qBadge(card.quadrant)} <span class="dim">— MRR ${money(mrr)} · ${co.customers} customer(s)</span></h3>
      <div id="chan"></div>`;
    board.appendChild(p);
    const chan = p.querySelector("#chan");
    for (const ch of D.CHANNELS) {
      const spent = co.channelSpend[ch.id] ?? 0;
      const got = co.channelCustomers[ch.id] ?? 0;
      const el = actRow(ch.name, `${ch.desc} — spent ${money(spent)}, yielded ${got}`, "open →",
        () => campaignModal(ch.id), s.slots <= 0 || s.ended || s.capital < 500);
      el.dataset.ch = ch.id;
      chan.appendChild(el);
    }
    if (co.deals.length) {
      const dp = document.createElement("div"); dp.className = "panel";
      dp.innerHTML = `<h3>PIPELINE — ${co.deals.length} open deal(s)</h3>` +
        co.deals.map((d) => {
          const age = s.month - d.created;
          const delay = Math.max(1, Math.round(card.truth.salesCycle / 2));
          const ready = age >= delay;
          return `<div class="deal ${ready ? "ready" : ""}">${d.whale ? "🐋 " : ""}${money(d.value)} · age ${age}mo · ${ready ? "closable — work it" : `cycle ${delay}mo`} · worked ×${d.worked}</div>`;
        }).join("");
      board.appendChild(dp);
    }
    if (co.pending.length) {
      const pp = document.createElement("div"); pp.className = "panel";
      pp.innerHTML = `<h3>INBOUND</h3>` + co.pending.map((x) =>
        `<div class="deal">${D.CHANNELS.find((c) => c.id === x.channel).name}: +${x.count} customers landing month ${x.due}</div>`).join("");
      board.appendChild(pp);
    }
  }
}

// ---------- side column ----------
function skillBar(label, lvl, eff) {
  const n = Math.round(lvl);
  const stars = "★".repeat(n) + `<span class="off">${"☆".repeat(5 - n)}</span>`;
  const bonus = eff > lvl ? ` <span class="good">(+${eff - lvl} team)</span>` : "";
  return `<div class="stat-row"><span class="k">${label}</span><span class="skillbar">${stars}${bonus}</span></div>`;
}

function renderSide() {
  const s = game.state;
  const co = s.company;
  const side = $("col-side");
  side.innerHTML = "";

  const p1 = document.createElement("div"); p1.className = "panel";
  p1.innerHTML = `<h3>FOUNDER</h3>` +
    skillBar("Research", s.skills.research, s.skills.research) +
    skillBar("Marketing", s.skills.marketing, game.mktEff()) +
    skillBar("Sales", s.skills.sales, game.salesEff()) +
    `<div class="stat-row"><span class="k">probe error</span><span>±${game.probeErr()}%</span></div>`;
  side.appendChild(p1);

  if (co) {
    const mrr = game.mrr(); const ltv = game.ltv();
    const cac = co.lastCac;
    const ratio = cac && ltv ? ltv / cac : null;
    const pb = game.paybackMonths();
    const run = game.runwayMonths();
    const churn = game.churnEff();
    const p2 = document.createElement("div"); p2.className = "panel";
    p2.innerHTML = `<h3>P&L</h3>
      <div class="stat-row"><span class="k">customers</span><span>${co.customers}${co.validated ? " ✓" : ""}</span></div>
      <div class="stat-row"><span class="k">price</span><span>${money(co.card.truth.price)} × ${co.priceMult.toFixed(2)}</span></div>
      <div class="stat-row"><span class="k">MRR</span><span class="${mrr >= D.TARGET_MRR ? "good" : ""}">${money(mrr)}</span></div>
      <div class="stat-row"><span class="k">churn</span><span>${(churn * 100).toFixed(1)}%/mo</span></div>
      <div class="stat-row"><span class="k">last CAC</span><span>${cac ? money(cac) : "—"}</span></div>
      <div class="stat-row"><span class="k">LTV</span><span>${ltv ? money(ltv) : "—"}</span></div>
      <div class="stat-row"><span class="k">CAC:LTV</span><span class="${ratio == null ? "" : ratio >= 3 ? "good" : ratio >= 1.5 ? "warn" : "bad"}">${ratio ? ratio.toFixed(1) + ":1" : "—"}</span></div>
      <div class="stat-row"><span class="k">payback</span><span class="${pb == null ? "" : pb <= 12 ? "good" : "bad"}">${pb ? pb.toFixed(1) + " mo" : "—"}</span></div>
      <div class="stat-row"><span class="k">gross/mo</span><span>${money(mrr * game.marginEff())}</span></div>
      <div class="stat-row"><span class="k">burn/mo</span><span class="bad">${money(game.burn())}</span></div>
      <div class="stat-row"><span class="k">staff</span><span>${game.staffCount()} @ $5.2K</span></div>
      <div class="stat-row"><span class="k">runway</span><span class="${run !== Infinity && run < 3 ? "bad" : ""}">${run === Infinity ? "∞" : run + " mo"}</span></div>
      ${s.mods.length ? `<div class="stat-row"><span class="k">effects</span><span>${s.mods.map((m) => esc(m.label)).join(", ")}</span></div>` : ""}`;
    side.appendChild(p2);
  }

  const p3 = document.createElement("div"); p3.className = "panel";
  p3.innerHTML = `<h3>TREND</h3><canvas class="spark" id="spark" width="240" height="54"></canvas>`;
  side.appendChild(p3);
  drawSpark($("spark"), s.history);

  const p4 = document.createElement("div"); p4.className = "panel";
  p4.innerHTML = `<h3>LOG</h3><div class="log" id="log"></div>`;
  side.appendChild(p4);
  const log = p4.querySelector("#log");
  for (const e of [...s.log].reverse().slice(0, 40)) {
    const el = document.createElement("div");
    el.className = `e ${e.kind}`;
    el.innerHTML = `<span class="m">M${e.m}</span>${esc(e.text)}`;
    log.appendChild(el);
  }
}

function drawSpark(cv, hist) {
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  if (hist.length < 2) {
    ctx.fillStyle = "#3a4a3a"; ctx.font = "10px monospace";
    ctx.fillText("no data yet", 6, H / 2);
    return;
  }
  const maxV = Math.max(D.TARGET_MRR, ...hist.map((h) => Math.max(h.capital, h.mrr))) * 1.1;
  const x = (i) => (i / (hist.length - 1)) * (W - 8) + 4;
  const y = (v) => H - 4 - (v / maxV) * (H - 10);
  // target line
  ctx.strokeStyle = "#2c3d2c"; ctx.setLineDash([3, 3]);
  ctx.beginPath(); ctx.moveTo(4, y(D.TARGET_MRR)); ctx.lineTo(W - 4, y(D.TARGET_MRR)); ctx.stroke();
  ctx.setLineDash([]);
  for (const [key, color] of [["capital", "#5ad7d7"], ["mrr", "#7cfc9a"]]) {
    ctx.strokeStyle = color; ctx.lineWidth = 1.5;
    ctx.beginPath();
    hist.forEach((h, i) => { const px = x(i), py = y(Math.max(0, h[key])); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
    ctx.stroke();
  }
}

// ============================================================
// MODALS
// ============================================================
function cardModal(cardId) {
  const card = game.cardDefs.find((c) => c.id === cardId);
  const s = game.state;
  const probes = s.probes[cardId] ?? [];
  const rev = s.revealed[cardId] ?? {};
  const m = modal(`
    <h3>${esc(card.name)} <span style="color:${D.QUADRANTS[card.quadrant].color}">— ${D.QUADRANTS[card.quadrant].short}</span></h3>
    <p class="dim">${esc(card.blurb)} · scope: ${esc(card.scope)}</p>
    <p style="color:var(--amber)">📣 ${esc(card.bait)}</p>
    <h3>VEHICLE CLASS — ${D.QUADRANTS[card.quadrant].label}</h3>
    <p class="dim">${esc(D.QUADRANTS[card.quadrant].desc)}</p>
    <h3>REVEALED</h3>
    <div>${Object.keys(rev).length ? revealedLines(cardId) : '<span class="dim">nothing yet — probe to reveal stats</span>'}</div>
    <h3>PROBES <span class="dim">— error ±${game.probeErr()}% at research ${s.skills.research}</span></h3>
    <div id="probe-list"></div>
    <div class="row">
      ${s.phase === "scout" ? `<button class="btn primary" id="m-commit">COMMIT → BUILD</button>` : ""}
      <button class="btn" id="m-close">CLOSE</button>
    </div>`);
  const list = m.querySelector("#probe-list");
  for (const p of D.PROBES) {
    const done = probes.includes(p.id);
    list.appendChild(actRow(p.name, p.desc, done ? "done ✓" : `${money(p.cost)} · 1 slot`,
      () => {
        const res = game.probe(cardId, p.id);
        if (!res.ok) { toast(res.msg, "bad"); return; }
        closeModal(); renderGame(); cardModal(cardId);
        toast(res.msg, "good");
      }, done || s.phase !== "scout" || s.slots <= 0 || s.capital < p.cost));
  }
  m.querySelector("#m-close").onclick = closeModal;
  const cb = m.querySelector("#m-commit");
  if (cb) cb.onclick = () => {
    const probesDone = (s.probes[cardId] ?? []).length;
    const warn = probesDone === 0
      ? `<p class="bad">You have probed NOTHING. Churn, price, cycle: pure guesswork.</p>`
      : `<p class="dim">${probesDone} probe(s) done. Hidden stats stay hidden until you probe them.</p>`;
    askYesNo(`COMMIT — ${esc(card.name)}`, `${warn}<p>Commits 1 slot. After building you cannot un-commit except by pivoting.</p>`,
      () => afterAction(game.commit(cardId)), "COMMIT");
  };
}

function revealedLines(cardId) {
  const rev = game.state.revealed[cardId];
  const rows = [];
  const fmt = {
    tam: (v) => `${money(v.value)}/mo SAM  (±${v.errPct}%)`,
    competition: (v) => `competition ~${v.value}/5  (±${v.errPct}%)`,
    price: (v) => `price ~${money(v.value)}/mo per customer  (±${v.errPct}%)`,
    churn: (v) => `churn ~${(v.value * 100).toFixed(1)}%/mo  (±${v.errPct}%)`,
    cycle: (v) => `sales cycle ~${v.value} months  (±${v.errPct}%)`,
    demand: (v) => `demand window: ${v.value.toUpperCase()}`,
  };
  for (const [k, v] of Object.entries(rev)) {
    if (k === "__validated") { rows.push(`<div class="reveal-line"><span class="k">presold pilot:</span> ✓ validated — better unit economics, +3 pilot customers on build</div>`); continue; }
    rows.push(`<div class="reveal-line"><span class="k">${k}:</span> ${fmt[k] ? fmt[k](v) : esc(String(v.value))}</div>`);
  }
  return rows.join("");
}

function campaignModal(presetChannel) {
  const s = game.state; const co = s.company;
  let chId = presetChannel ?? D.CHANNELS[0].id;
  let budget = 5000;
  const m = modal("");
  function redraw() {
    const ch = D.CHANNELS.find((c) => c.id === chId);
    const cac = game.cacEff(co.card, chId); // noise-free estimate
    const est = Math.floor(budget / cac);
    const capCust = ch.ceiling * game.shareCapCustomers(co.card);
    const room = Math.max(0, capCust - (co.channelCustomers[chId] ?? 0));
    const price = co.card.truth.price * co.priceMult;
    const smallTicket = price < 2.5 * ch.baseCAC;
    const highTicket = co.card.truth.salesCycle >= 3;
    m.innerHTML = `
      <h3>RUN CAMPAIGN</h3>
      <label class="dim">channel</label><br>
      <select id="c-ch" class="btn" style="margin:4px 0 10px">
        ${D.CHANNELS.map((c) => `<option value="${c.id}" ${c.id === chId ? "selected" : ""}>${c.name} — base CAC ${money(c.baseCAC)}, ceiling ${Math.round(c.ceiling * 100)}%, ${c.delay ? c.delay + "mo lag" : "instant"}</option>`).join("")}
      </select><br>
      <label class="dim">budget: <b id="c-b">${money(budget)}</b></label>
      <input type="range" id="c-budget" min="500" max="30000" step="500" value="${budget}">
      <table class="tbl">
        <tr><td>estimated CAC</td><td>${money(cac)} ${smallTicket ? '<span class="bad">⚠ ticket too small for this channel (×1.5)</span>' : ""}</td></tr>
        <tr><td>${highTicket ? "deals created" : "customers"}</td><td>~${est}${est > room ? ` <span class="warn">⚠ channel room left: ${Math.floor(room)}</span>` : ""}</td></tr>
        <tr><td>high-ticket?</td><td>${highTicket ? `yes — closes after ~${Math.max(1, Math.round(co.card.truth.salesCycle / 2))}mo cycle` : "no — instant"}</td></tr>
        <tr><td>channel room</td><td>${room <= 0 ? '<span class="bad">⚠ saturated — ceiling fully used</span>' : `${Math.floor(room)} customer(s)`}</td></tr>
      </table>
      <div class="row">
        <button class="btn primary" id="c-go" ${s.slots <= 0 || s.capital < budget || room <= 0 ? "disabled" : ""}>SPEND ${money(budget)} · 1 SLOT</button>
        <button class="btn" id="c-x">CANCEL</button>
      </div>`;
    m.querySelector("#c-ch").onchange = (e) => { chId = e.target.value; redraw(); };
    m.querySelector("#c-budget").oninput = (e) => { budget = +e.target.value; redraw(); };
    m.querySelector("#c-x").onclick = closeModal;
    m.querySelector("#c-go").onclick = () => {
      const res = game.campaign(chId, budget);
      closeModal(); afterAction(res);
    };
  }
  redraw();
}

function priceModal() {
  const co = game.state.company;
  let mult = co.priceMult;
  const m = modal("");
  function redraw() {
    const churn = game.churnEff();
    m.innerHTML = `
      <h3>ADJUST PRICE</h3>
      <label class="dim">price: <b id="p-v">${Math.round(mult * 100)}%</b> of list (${money(co.card.truth.price * mult)}/mo)</label>
      <input type="range" id="p-r" min="60" max="180" step="5" value="${Math.round(mult * 100)}">
      <table class="tbl">
        <tr><td>projected churn</td><td>${(churn * 100).toFixed(1)}%/mo ${mult > 1 ? '<span class="warn">↑ price lifts churn</span>' : ""}</td></tr>
        <tr><td>LTV</td><td>${money(game.ltv())}</td></tr>
        <tr><td>effect</td><td class="dim">higher price = more LTV, more churn, lower win-rate on deals</td></tr>
      </table>
      <div class="row">
        <button class="btn primary" id="p-go" ${game.state.slots <= 0 ? "disabled" : ""}>SET PRICE · 1 SLOT</button>
        <button class="btn" id="p-x">CANCEL</button>
      </div>`;
    m.querySelector("#p-r").oninput = (e) => { mult = +e.target.value / 100; redraw(); };
    m.querySelector("#p-x").onclick = closeModal;
    m.querySelector("#p-go").onclick = () => { const res = game.setPrice(mult); closeModal(); afterAction(res); };
  }
  redraw();
}

function pivotModal() {
  const s = game.state;
  const m = modal(`<h3>PIVOT — switch vehicle</h3>
    <p class="dim">Costs ${money(D.PIVOT_COST)} + 1 slot. Customers, deals and automation reset. Skills and team carry over.</p>
    <div id="pv"></div><div class="row"><button class="btn" id="pv-x">CANCEL</button></div>`);
  const list = m.querySelector("#pv");
  for (const id of s.hand) {
    if (id === s.company.cardId) continue;
    const card = game.cardDefs.find((c) => c.id === id);
    list.appendChild(actRow(card.name, `${D.QUADRANTS[card.quadrant].short} · reachable ≈ ${money(game.potentialOf(id))}/mo`, "PIVOT",
      () => { closeModal(); afterAction(game.pivot(id)); }, false));
  }
  m.querySelector("#pv-x").onclick = closeModal;
}

// ============================================================
// MONTH REPORT / ENDING / DEBRIEF
// ============================================================
function bindHud() {
  $("btn-endmonth").onclick = doEndMonth;
  $("btn-ref-idiot").onclick = () => { backTo = "game"; renderIdiot(); show("idiot"); };
  $("btn-ref-help").onclick = () => { backTo = "game"; renderHelp(); show("help"); };
  $("btn-menu").onclick = () => askYesNo("BACK TO TITLE?", `<p class="dim">The run auto-saves; you can continue later.</p>`,
    () => { game.save(); show("title"); $("btn-continue").classList.remove("hidden"); }, "TITLE");
}

function doEndMonth(silent = false) {
  game.endMonth();
  renderGame();
  if (game.state.ended) { showEnding(); return; }
  const rep = game.state.lastReport;
  if (window.__bots?.playActive || silent) return; // bot/coach: no modal flash
  const m = modal(`<h3>MONTH ${rep.month} CLOSED</h3>
    ${rep.lines.map((l) => `<p>${esc(l)}</p>`).join("")}
    ${rep.event ? `<p style="color:var(--amber)">⚡ EVENT — ${esc(rep.event.name)}: ${esc(rep.event.text)}</p>` : ""}
    ${rep.hints.length ? `<h3>COACH</h3>` + rep.hints.map((h) => `<p class="warn">▸ ${esc(h)}</p>`).join("") : ""}
    <div class="row"><button class="btn primary" id="mr-ok">NEXT MONTH</button></div>`);
  m.querySelector("#mr-ok").onclick = closeModal;
}

function showEnding() {
  window.__bots?.onEnded?.();
  const s = game.state;
  const o = s.outcome;
  Game.clearSave();
  show("end");
  const titleEl = $("end-title");
  const bodyEl = $("end-body");
  if (o.type === "win") {
    titleEl.innerHTML = `<span class="good">🏁 ${esc(o.tier)}</span>`;
    bodyEl.textContent =
`Final MRR: ${money(o.mrr)}${o.hitMonth ? ` (target hit at month ${o.hitMonth})` : ""}
Capital: ${money(s.capital)}
Months: ${D.MONTHS}

The boat was right AND you swam. Debrief shows the lessons
your decisions exercised — and the vehicles you left on the table.`;
  } else if (o.type === "flip") {
    titleEl.innerHTML = `<span class="warn">💸 THE FLIP</span>`;
    bodyEl.textContent =
`You sold the business at month ${s.history.length} and walked with capital.
No $100K/mo — but no autopsy either.
A flip is a legitimate ending: you bought back optionality.
Debrief shows what the vehicle's ceiling really was.`;
  } else {
    titleEl.innerHTML = `<span class="bad">☠ ${esc(o.tier)}</span>`;
    const autopsy = game.debrief().autopsy ?? [];
    bodyEl.textContent =
`Month ${o.month ?? D.MONTHS}: capital ${money(s.capital)}, MRR ${money(o.mrr ?? game.mrr())}.

Autopsy:
${autopsy.map((a) => " • " + a).join("\n")}

The debrief maps every lesson — including the one about
checking the vehicle before month one.`;
  }
  $("btn-debrief").onclick = () => { renderDebrief(); show("debrief"); };
  $("btn-replay").onclick = () => startRun(s.seed);
  $("btn-newrun").onclick = () => { $("seed-input").value = ""; show("title"); };
}

function renderDebrief() {
  const d = game.debrief();
  $("debrief-seed").textContent = `— seed ${d.seed}`;
  // chart
  const cv = $("debrief-chart");
  const ctx = cv.getContext("2d");
  const W = cv.width, H = cv.height;
  ctx.clearRect(0, 0, W, H);
  const hist = game.state.history;
  if (hist.length) {
    const maxV = Math.max(D.TARGET_MRR, ...hist.map((h) => Math.max(h.capital, h.mrr))) * 1.1;
    const x = (i) => (i / Math.max(1, hist.length - 1)) * (W - 60) + 50;
    const y = (v) => H - 28 - (v / maxV) * (H - 50);
    ctx.strokeStyle = "#e8b34b"; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(50, y(D.TARGET_MRR)); ctx.lineTo(W - 10, y(D.TARGET_MRR)); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "#e8b34b"; ctx.font = "10px monospace";
    ctx.fillText("$100K target", W - 88, y(D.TARGET_MRR) - 4);
    for (const [key, color, label] of [["capital", "#5ad7d7", "capital"], ["mrr", "#7cfc9a", "MRR"]]) {
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath();
      hist.forEach((h, i) => { const px = x(i), py = y(Math.max(0, h[key])); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(label, 8, key === "capital" ? 16 : 30);
    }
    ctx.fillStyle = "#6d8a6d";
    hist.forEach((h, i) => { if (i % 4 === 0 || i === hist.length - 1) ctx.fillText(`m${h.m}`, x(i) - 6, H - 10); });
  }
  // verdict
  const v = [];
  v.push(`<b>Outcome:</b> ${esc(d.outcome?.tier ?? "—")} · final MRR ${money(d.finalMrr)} · capital ${money(d.finalCapital)}${d.hitMonth ? ` · target hit month ${d.hitMonth}` : ""}`);
  if (d.myCard) {
    const Q = D.QUADRANTS[d.myCard.quadrant];
    v.push(`<b>Your vehicle:</b> ${esc(d.myCard.name)} — <span style="color:${Q.color}">${Q.label}</span> (${Q.short})`);
    v.push(`<b>Vehicle check:</b> reachable-share ceiling ≈ ${money(d.myPotential)}/mo ${d.myReachable ? "— <span class='good'>could reach target</span>" : "— <span class='bad'>mathematically below $100K/mo in 24 months</span>"} · rank #${d.myRank} of ${d.ranked.length} by potential.`);
    v.push(`<span class="dim">Buffett's boat: effort multiplies the vehicle. ${d.myReachable ? "You picked a boat that floats — then it was execution." : "No amount of swimming fixes a boat with a hole this size. That's the lesson the Index teaches first."}</span>`);
  } else {
    v.push("<b>You never committed to a vehicle.</b> Scouting forever is also a choice — and the most expensive one.");
  }
  $("debrief-verdict").innerHTML = v.map((x) => `<p>${x}</p>`).join("");
  // lessons
  $("debrief-lessons").innerHTML = d.knowledge.length
    ? d.knowledge.map((k) => `<div class="lesson"><h4>${esc(k.title)}</h4><p>${esc(k.body)}</p></div>`).join("")
    : `<p class="dim">No lessons triggered — a short or passive run.</p>`;
  // ranked vehicles
  $("debrief-cards").innerHTML = d.ranked.map((c, i) => {
    const Q = D.QUADRANTS[c.quadrant];
    return `<div class="vcard" ${c.mine ? 'style="border-color:var(--phosphor)"' : ""}>
      #${i + 1} <b>${esc(c.name)}</b> ${c.mine ? "◀ YOURS" : ""}<br>
      <span class="k">ceiling ≈ ${money(c.potential)}/mo ·</span>
      <span style="color:${Q.color}">${Q.short}</span> ·
      <span class="${c.reachable ? "good" : "bad"}">${c.reachable ? "reachable" : "capped below target"}</span>
    </div>`;
  }).join("") + `<h3>Case files (rise &amp; fall)</h3>` +
    D.CASE_FILES.map((c) => `<div class="vcard"><b>${esc(c.name)}</b><br><span class="k">${esc(c.lesson)}</span></div>`).join("");
  $("btn-debrief-replay").onclick = () => startRun(d.seed);
  $("btn-debrief-new").onclick = () => { $("seed-input").value = ""; show("title"); };
}

// ============================================================
// public API for bots
// ============================================================
export const uiApi = {
  renderGame,
  toast,
  closeModal,
  endMonth: doEndMonth,
  game: () => game,
};

// ============================================================
// boot
// ============================================================
export function boot() {
  initTitle();
  bindHud();
  // debug/test hooks
  window.__uiApi = uiApi;
  window.__game = {
    get g() { return game; },
    get state() { return game?.state; },
    start: (seed) => startRun(seed),
    D,
  };
}