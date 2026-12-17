// Side panel in the district: tabs for actions, team, numbers and the log.
import { h, button } from "../dom.js";
import { action, quadBadge, statRow, money } from "../format.js";
import { courses } from "./scout.js";
import { drawChart } from "../chart.js";
import * as D from "../../../../100k-run/src/data.js";

const TABS = [["grow", "Grow"], ["team", "Team"], ["numbers", "Numbers"], ["log", "Log"]];

function grow(ctx) {
  const { game } = ctx;
  const s = game.state;
  const co = s.company;
  const none = s.slots <= 0;
  return [
    h("section",
      h("h3", "Campaigns"),
      D.CHANNELS.map((ch) => action({
        label: ch.name,
        sub: `spent ${money(co.channelSpend[ch.id] ?? 0)} · won ${co.channelCustomers[ch.id] ?? 0}${ch.delay ? ` · ${ch.delay} mo lag` : ""}`,
        cost: "open →", id: ch.id,
        disabled: none || s.capital < 500,
        onclick: () => ctx.campaign(ch.id),
      }))),
    h("section",
      h("h3", "Operations"),
      co.deals.length ? action({ label: "Work the pipeline", sub: `${co.deals.length} open deal(s), +15% win each`, cost: "1 slot", disabled: none, tone: "hot", onclick: () => ctx.act("workPipeline") }) : null,
      co.pending.map((p) => h("p.muted", `⏱ ${p.count} customers from ${D.CHANNELS.find((c) => c.id === p.channel).name} land in month ${p.due}`)),
      action({ label: "Adjust price", sub: `now ${Math.round(co.priceMult * 100)}% of list`, cost: "1 slot", disabled: none, onclick: () => ctx.price() }),
      action({ label: `Automate ops (${co.autoStacks}/3)`, sub: "churn ×0.85 and burn ×0.85", cost: "$4,000 · 1 slot", disabled: none || co.autoStacks >= 3 || s.capital < 4000, onclick: () => ctx.act("autoOps") })),
    h("section",
      h("h3", "Survival and exits"),
      action({ label: "Consulting month", sub: `+${money(D.CONSULT_INCOME)} · used ${s.consults}/${D.CONSULT_MAX}`, cost: "1 slot", disabled: none || s.consults >= D.CONSULT_MAX, onclick: () => ctx.act("consult") }),
      action({ label: "Pivot", sub: "Switch to another card in your hand", cost: `${money(D.PIVOT_COST)} · 1 slot`, disabled: none || s.capital < D.PIVOT_COST || s.hand.length < 2, onclick: () => ctx.pivot() }),
      action({ label: "Sell the MVP", sub: "Ends the run", cost: "free", tone: "danger", onclick: () => ctx.sell() })),
  ];
}

function team(ctx) {
  const s = ctx.game.state;
  const co = s.company;
  return [
    h("section",
      h("h3", "Hires"),
      Object.entries(D.HIRING).map(([role, hire]) => {
        const on = co.hires[role];
        return action({
          label: `${on ? "✓ " : ""}${hire.name}`, sub: hire.effect,
          cost: on ? `${money(hire.salary)}/mo · let go` : `${money(hire.salary)}/mo · 1 slot`,
          tone: on ? "on" : "", disabled: !on && s.slots <= 0,
          onclick: () => ctx.act(on ? "fire" : "hire", role),
        });
      })),
    courses(ctx),
  ];
}

function numbers(ctx) {
  const { game } = ctx;
  const s = game.state;
  const co = s.company;
  const mrr = game.mrr(), ltv = game.ltv(), cac = co.lastCac;
  const ratio = cac && ltv ? ltv / cac : null;
  const payback = game.paybackMonths();
  const runway = game.runwayMonths();
  const chart = h("canvas.chart", { width: 640, height: 300 });
  drawChart(chart, s.history);
  return [
    h("section",
      h("h3", "Unit economics"),
      statRow("CAC : LTV", ratio ? `${ratio.toFixed(1)} : 1` : "—", ratio == null ? "" : ratio >= 3 ? "good" : ratio >= 1.5 ? "warn" : "bad"),
      statRow("CAC payback", payback ? `${payback.toFixed(1)} mo` : "—", payback == null ? "" : payback <= 12 ? "good" : "bad"),
      statRow("Last CAC", cac ? money(cac) : "—"),
      statRow("LTV", ltv ? money(ltv) : "—"),
      statRow("Churn", `${(game.churnEff() * 100).toFixed(1)}%/mo`),
      statRow("Price", `${money(co.card.truth.price * co.priceMult)}/mo`)),
    h("section",
      h("h3", "P&L per month"),
      statRow("MRR", money(mrr)),
      statRow("Gross profit", money(mrr * game.marginEff())),
      statRow("Burn", money(game.burn()), "bad"),
      statRow("Delivery staff", `${game.staffCount()} @ $5.2K`),
      statRow("Runway", runway === Infinity ? "∞" : `${runway} mo`, runway !== Infinity && runway < 3 ? "bad" : "")),
    s.mods.length ? h("section", h("h3", "Active effects"), s.mods.map((m) => h("p.warn", `⚡ ${m.label}`))) : null,
    h("section", h("h3", "Trend"), chart),
  ];
}

const log = (ctx) => [h("section.log", [...ctx.game.state.log].reverse().slice(0, 60).map((e) => h("p", { class: e.kind }, h("span", `M${e.m}`), e.text)))];

const BODY = { grow, team, numbers, log };

export function growPanel(ctx, tab) {
  const co = ctx.game.state.company;
  return [
    h("div.row", quadBadge(co.card.quadrant), h("b", co.card.name)),
    h("nav.tabs", TABS.map(([id, label]) => button(label, () => ctx.setTab(id), { cls: id === tab ? "tab active" : "tab" }))),
    ...BODY[tab](ctx),
  ];
}
