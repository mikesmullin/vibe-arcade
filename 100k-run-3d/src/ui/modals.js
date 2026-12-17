// Mid-run dialogs: commit, campaign, price, pivot, sell, month report.
import { h, button, modal, closeModal } from "./dom.js";
import { action, statRow, money } from "./format.js";
import * as D from "../../../100k-run/src/data.js";
import { seasonOf } from "../worlds/district.js";

const cancel = (label = "Cancel") => button(label, closeModal, { cls: "ghost" });

export function confirmCommit(ctx, card) {
  const probes = ctx.game.state.probes[card.id]?.length ?? 0;
  modal({
    title: `Commit to ${card.name}?`,
    body: [
      probes
        ? h("p", `${probes} probe(s) done. Anything still marked “?” stays unknown.`)
        : h("p.bad", "You have probed nothing. Churn, price and sales cycle are pure guesswork."),
      h("p.muted", "Uses 1 slot. The only way out after building is a pivot."),
    ],
    actions: [cancel(), button("Commit", () => { closeModal(); ctx.act("commit", card.id); }, { cls: "primary" })],
  });
}

export function campaignModal(ctx, channelId = D.CHANNELS[0].id) {
  const { game } = ctx;
  const s = game.state;
  const co = s.company;
  let chId = channelId;
  const maxBudget = Math.max(500, Math.min(30000, Math.floor(s.capital / 500) * 500));
  let budget = Math.min(5000, maxBudget);

  const picker = h("div.segments");
  const info = h("div");
  const desc = h("p.muted");
  const amount = h("b.big");
  const slider = h("input", { type: "range", id: "budget", min: 500, max: Math.max(maxBudget, 1000), step: 500, value: budget, "aria-label": "Campaign budget" });
  const go = button("", () => { closeModal(); ctx.act("campaign", chId, budget); }, { cls: "primary" });

  function update() {
    const ch = D.CHANNELS.find((c) => c.id === chId);
    const cac = game.cacEff(co.card, chId);
    const won = Math.floor(budget / cac);
    const room = Math.max(0, ch.ceiling * game.shareCapCustomers(co.card) - (co.channelCustomers[chId] ?? 0));
    const small = co.card.truth.price * co.priceMult < 2.5 * ch.baseCAC;
    const pipeline = co.card.truth.salesCycle >= 3;
    const ratio = game.ltv() / cac;
    picker.replaceChildren(...D.CHANNELS.map((c) => button(c.name, () => { chId = c.id; update(); }, { cls: c.id === chId ? "seg active" : "seg" })));
    desc.textContent = ch.desc;
    amount.textContent = money(budget);
    info.replaceChildren(
      statRow("Estimated CAC", money(cac), small ? "bad" : ""),
      statRow("CAC : LTV", `${ratio.toFixed(1)} : 1`, ratio >= 3 ? "good" : ratio >= 1.5 ? "warn" : "bad"),
      statRow(pipeline ? "Deals created" : "Customers", `~${Math.min(won, Math.floor(room))}`),
      statRow("Room left in channel", `${Math.floor(room)}`, room < won ? "warn" : ""),
      statRow("Timing", pipeline ? `closes after ~${Math.max(1, Math.round(co.card.truth.salesCycle / 2))} mo` : ch.delay ? `${ch.delay} month lag` : "instant"),
      ...[small ? h("p.bad", "Ticket too small for this channel: CAC ×1.5.") : null,
        room <= 0 ? h("p.bad", "Channel saturated. Pick another.") : null].filter(Boolean));
    go.textContent = `Spend ${money(budget)} · 1 slot`;
    go.disabled = s.slots <= 0 || s.capital < budget || room <= 0;
  }
  slider.addEventListener("input", () => { budget = +slider.value; update(); });
  update();
  modal({ title: "Run a campaign", body: [picker, desc, h("div.row.spread", h("span.muted", "Budget"), amount), slider, info], actions: [cancel(), go] });
}

export function priceModal(ctx) {
  const { game } = ctx;
  const co = game.state.company;
  let mult = co.priceMult;
  const info = h("div");
  const slider = h("input", { type: "range", id: "price", min: 60, max: 180, step: 5, value: Math.round(mult * 100), "aria-label": "Price as percent of list" });
  function update() {
    // preview by borrowing the engine's own formulas
    const real = co.priceMult;
    co.priceMult = mult;
    const churn = game.churnEff(), ltv = game.ltv(), mrr = game.mrr();
    co.priceMult = real;
    info.replaceChildren(
      statRow("Price", `${money(co.card.truth.price * mult)}/mo (${Math.round(mult * 100)}%)`),
      statRow("Projected churn", `${(churn * 100).toFixed(1)}%/mo`),
      statRow("Projected LTV", money(ltv)),
      statRow("MRR at current customers", money(mrr)));
  }
  slider.addEventListener("input", () => { mult = +slider.value / 100; update(); });
  update();
  modal({
    title: "Adjust price",
    body: [slider, info, h("p.muted", "Higher price means more value per customer, and also more churn.")],
    actions: [cancel(), button("Set price · 1 slot", () => { closeModal(); ctx.act("setPrice", mult); }, { cls: "primary" })],
  });
}

export function pivotModal(ctx) {
  const { game } = ctx;
  const s = game.state;
  modal({
    title: "Pivot to another business",
    body: [
      h("p.muted", `${money(D.PIVOT_COST)} and 1 slot. Customers, deals and automation reset. Skills and team carry over.`),
      s.hand.filter((id) => id !== s.company.cardId).map((id) => {
        const card = D.CARD_BY_ID[id];
        return action({
          label: card.name, sub: `${D.QUADRANTS[card.quadrant].short} · reachable ≈ ${money(game.potentialOf(id))}/mo`, cost: "pivot",
          onclick: () => { closeModal(); ctx.act("pivot", id); },
        });
      }),
    ],
    actions: [cancel()],
  });
}

export function sellModal(ctx) {
  modal({
    title: "Sell the MVP?",
    body: h("p", `This ends the run. You walk with about ${D.SELL_MULT}× your build cost plus a multiple on traction.`),
    actions: [cancel("Keep going"), button("Sell and exit", () => { closeModal(); ctx.act("sellMvp"); }, { cls: "primary" })],
  });
}

export function reportModal(report) {
  const season = ["🌸 Spring", "☀️ Summer", "🍂 Autumn", "❄️ Winter"][seasonOf(report.month)];
  modal({
    title: `Month ${report.month} closed`,
    body: [
      h("p.muted", season),
      report.lines.length ? report.lines.map((l) => h("p", l)) : h("p", "Nothing to collect yet. No product, no revenue."),
      report.event ? h("div.callout", { class: report.event.cls }, h("b", `⚡ ${report.event.name}`), h("p", report.event.text)) : null,
      report.hints.length ? [h("h3", "Pip's notes"), report.hints.map((x) => h("p.warn", `▸ ${x}`))] : null,
    ],
    actions: [button("Next month", closeModal, { cls: "primary" })],
  });
}
