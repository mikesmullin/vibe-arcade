// Shared bits of game-flavoured markup.
import { h, esc } from "./dom.js";
import { QUADRANTS } from "../../../100k-run/src/data.js";
import { money } from "../../../100k-run/src/engine.js";
import { QUAD_COLOR, hex } from "../config.js";

export { money };

export const quadBadge = (q) =>
  h("span.badge", { style: `--c:${hex(QUAD_COLOR[q])}`, title: QUADRANTS[q].label }, QUADRANTS[q].short);

export const statRow = (k, v, tone = "") => h("div.stat", h("span", k), h("b", { class: tone }, v));

/** An action row: label + sublabel on the left, cost on the right. */
export function action({ label, sub, cost, onclick, disabled, tone = "", id }) {
  return h("button.action", { type: "button", disabled, class: tone, onclick, "data-id": id },
    h("span.action-main", h("b", label), sub ? h("small", sub) : null),
    cost ? h("span.cost", cost) : null);
}

export const STATS = [
  { key: "tam", label: "Market (SAM)", icon: "🗺️", fmt: (v) => `${money(v)}/mo` },
  { key: "price", label: "Price point", icon: "🏷️", fmt: (v) => `${money(v)}/mo` },
  { key: "competition", label: "Competition", icon: "⚔️", fmt: (v) => `${v} / 5` },
  { key: "churn", label: "Churn", icon: "🚪", fmt: (v) => `${(v * 100).toFixed(1)}%/mo` },
  { key: "cycle", label: "Sales cycle", icon: "⏳", fmt: (v) => `${v} mo` },
  { key: "demand", label: "Demand", icon: "🔥", fmt: (v) => String(v).toUpperCase() },
];

export function statTiles(revealed = {}) {
  return h("div.tiles", STATS.map((s) => {
    const r = revealed[s.key];
    return h("div.tile", { class: r ? "known" : "" },
      h("small", `${s.icon} ${s.label}`),
      h("b", r ? `~${s.fmt(r.value)}` : "?"),
      r && typeof r.value === "number" ? h("em", `±${r.errPct}%`) : null);
  }));
}

export const escapeHtml = esc;
