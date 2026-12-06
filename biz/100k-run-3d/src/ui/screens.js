// Full-screen layers: title, how-to, Idiot Index, ending, debrief.
import { $, h, button } from "./dom.js";
import { money, quadBadge } from "./format.js";
import { drawChart } from "./chart.js";
import * as D from "../../../100k-run/src/data.js";

const root = () => $("#screens");
const show = (el) => { root().replaceChildren(el); };
export const clearScreens = () => root().replaceChildren();

export function titleScreen({ seed, canContinue, onStart, onContinue, onHelp, onIndex }) {
  const input = h("input", { id: "seed", type: "text", placeholder: "random", value: seed ?? "", spellcheck: "false", autocomplete: "off" });
  const start = () => onStart(input.value.trim());
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") start(); });
  show(h("div.screen.title",
    h("div.logo", h("small", "THE"), h("h1", "$100K RUN"), h("p", "A business roguelite. 24 months, $60K, one bet.")),
    h("div.panel.title-menu",
      h("p", "You can automate anything. You are not good at market research, marketing or sales. Reach ", h("b", "$100K a month"), " before the money runs out."),
      canContinue ? button("Continue run", onContinue, { cls: "primary wide big" }) : null,
      button("Start a new run", start, { cls: `wide big ${canContinue ? "" : "primary"}`, id: "btn-start" }),
      h("label.seed", { for: "seed" }, "Seed", input),
      h("div.row", button("How to play", onHelp, { cls: "ghost" }), button("The Idiot Index", onIndex, { cls: "ghost" })),
      h("small.muted", "Sound starts with your first click. Market numbers are learning estimates, not investment advice."))));
}

/** A readable sheet layered over whatever is currently shown. */
function sheet(title, ...body) {
  const el = h("div.sheet",
    h("div.panel.sheet-card", h("div.row.spread", h("h2", title), button("Close", () => el.remove(), { cls: "ghost small" })), ...body));
  el.addEventListener("pointerdown", (e) => { if (e.target === el) el.remove(); });
  document.body.append(el);
}
export const closeSheets = () => document.querySelectorAll(".sheet").forEach((el) => el.remove());

export function helpSheet() {
  const rows = [
    ["The goal", "Reach $100K monthly recurring revenue by month 24, starting with $60K."],
    ["Turns", "Each month gives 2 action slots. End the month to collect revenue, pay burn, close deals and roll events."],
    ["Scout", "Click a stall in the market. Probes reveal hidden numbers, with error that shrinks as research improves."],
    ["Build", "Choose one of three prototypes in the garage. Cheap builds raise acquisition cost and churn for the whole run."],
    ["Grow", "Click a site in your district to run a campaign. Every channel has a ceiling. Hire, price, automate or pivot."],
    ["Reading the world", "The glass tower fills toward $100K. Your office gains floors as revenue grows. Parcels on the table are open deals."],
    ["Help", "Pip, the robot, suggests a next move and can do it for you. Autoplay lets you watch a full run."],
    ["Camera and keys", "Drag to look around, scroll to zoom. Keys 1–5 pick a stall or channel, Esc goes back, M mutes."],
  ];
  sheet("How to play", rows.map(([k, v]) => h("p", h("b", `${k}. `), v)));
}

export function indexSheet() {
  sheet("The Idiot Index",
    h("p.muted", "Difficulty to operate against realistic money. The boat matters more than the swimmer."),
    h("div.grid", Object.entries(D.QUADRANTS).map(([key, q]) =>
      h("div.entry", h("div.row", quadBadge(key), h("b", q.label)), h("p", h("em", q.examples)), h("p.muted", q.desc)))));
}

export function endingScreen(game, { onDebrief, onReplay, onNew }) {
  const s = game.state;
  const o = s.outcome;
  const info = {
    win: {
      title: `🏁 ${o.tier}`, tone: "good",
      text: `${money(o.mrr)} MRR${o.hitMonth ? `, target first hit in month ${o.hitMonth}` : ""}. The boat was right and you swam.`,
    },
    flip: {
      title: "💸 The flip", tone: "warn",
      text: `You sold at month ${s.month} and walked with ${money(o.proceeds)}. No $100K a month, and no autopsy either.`,
    },
    loss: {
      title: `🌧 ${o.tier}`, tone: "bad",
      text: `Month ${o.month ?? D.MONTHS}: capital ${money(s.capital)}, MRR ${money(o.mrr ?? game.mrr())}.`,
    },
  }[o.type];
  const autopsy = o.type === "loss" ? game.debrief().autopsy ?? [] : [];
  show(h("div.screen.ending",
    h("div.panel.end-card",
      h("h1", { class: info.tone }, info.title),
      h("p", info.text),
      autopsy.length ? [h("h3", "Autopsy"), h("ul", autopsy.map((a) => h("li", a)))] : null,
      button("Read the debrief", onDebrief, { cls: "primary wide" }),
      h("div.row", button("Replay this seed", onReplay), button("New run", onNew)))));
}

export function debriefScreen(game, { onBack, onReplay, onNew }) {
  const d = game.debrief();
  const chart = h("canvas.chart", { width: 1100, height: 340 });
  drawChart(chart, game.state.history);
  const quad = d.myCard && D.QUADRANTS[d.myCard.quadrant];
  show(h("div.screen.debrief",
    h("div.panel.debrief-card",
      h("div.row.spread", h("h2", "Debrief"), h("span.muted", `seed ${d.seed}`)),
      chart,
      h("p", h("b", d.outcome?.tier ?? "—"), ` · final MRR ${money(d.finalMrr)} · capital ${money(d.finalCapital)}`),
      d.myCard
        ? [h("div.row", quadBadge(d.myCard.quadrant), h("b", d.myCard.name), h("span.muted", quad.label)),
          h("p", { class: d.myReachable ? "good" : "bad" },
            `Vehicle check: reachable ceiling ≈ ${money(d.myPotential)}/mo, ${d.myReachable ? "enough for the target" : "below $100K a month inside 24 months"}. Rank ${d.myRank} of ${d.ranked.length}.`)]
        : h("p", "You never committed. Scouting forever is also a choice."),
      h("div.columns",
        h("div", h("h3", "Lessons your decisions exercised"),
          d.knowledge.length ? d.knowledge.map((k) => h("div.entry", h("b", k.title), h("p.muted", k.body))) : h("p.muted", "None triggered.")),
        h("div", h("h3", "Every vehicle, by ceiling"),
          d.ranked.map((c, i) => h("div.entry", { class: c.mine ? "mine" : "" },
            h("div.row", h("span.muted", `#${i + 1}`), quadBadge(c.quadrant), h("b", c.name)),
            h("small", { class: c.reachable ? "good" : "bad" }, `${money(c.potential)}/mo ${c.reachable ? "reachable" : "capped"}${c.mine ? " · yours" : ""}`))),
          h("h3", "Case files"),
          d.cases.map((c) => h("div.entry", h("b", c.name), h("p.muted", c.lesson))))),
      h("div.row.end", button("Back", onBack, { cls: "ghost" }), button("Replay this seed", onReplay), button("New run", onNew, { cls: "primary" })))));
}
