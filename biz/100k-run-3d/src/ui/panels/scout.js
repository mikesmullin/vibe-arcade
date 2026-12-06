// Side panel while scouting: market overview, or one card's dossier.
import { h, button, toast } from "../dom.js";
import { action, quadBadge, statTiles, money } from "../format.js";
import * as D from "../../../../100k-run/src/data.js";

export function courses(ctx) {
  const { game } = ctx;
  const s = game.state;
  return h("section",
    h("h3", "Founder skills"),
    D.SKILLS.map((k) => {
      const level = s.skills[k];
      const capped = level >= D.COURSE.cap;
      return action({
        label: `Course: ${D.SKILL_LABEL[k]}`,
        sub: `${"★".repeat(Math.round(level))}${"☆".repeat(5 - Math.round(level))}  ${capped ? "reach 5 by doing" : "+1 level"}`,
        cost: capped ? "maxed" : `${money(D.COURSE.cost)} · 1 slot`,
        disabled: capped || s.slots <= 0 || s.capital < D.COURSE.cost,
        onclick: () => ctx.act("takeCourse", k),
      });
    }));
}

export function scoutOverview(ctx) {
  const s = ctx.game.state;
  return [
    h("h2", "Scout the market"),
    h("p.muted", "Five founders are pitching. Click a stall to probe it. Commit when the reachable share can carry $100K a month."),
    h("section",
      action({
        label: "Scout new deals", sub: "Fresh stalls from the deck", cost: "$1,000 · 1 slot",
        disabled: s.slots <= 0 || s.capital < 1000, onclick: () => ctx.act("redrawHand"),
      })),
    courses(ctx),
    h("p.muted", `Probe error right now: ±${ctx.game.probeErr()}%`),
  ];
}

export function dossier(ctx, cardId) {
  const { game } = ctx;
  const s = game.state;
  const card = D.CARD_BY_ID[cardId];
  const probes = s.probes[cardId] ?? [];
  const revealed = s.revealed[cardId] ?? {};
  const quad = D.QUADRANTS[card.quadrant];
  return [
    button("← All stalls", () => ctx.select(null), { cls: "ghost small" }),
    h("h2", card.name),
    h("div.row", quadBadge(card.quadrant), h("span.muted", `${quad.label} · ${card.scope}`)),
    h("p", card.blurb),
    h("blockquote", `“${card.bait}”`),
    statTiles(revealed),
    revealed.__validated ? h("p.good", "✓ Pre-sold: better unit economics and 3 pilot customers.") : null,
    h("details", h("summary", "About this vehicle class"), h("p.muted", quad.desc)),
    h("section",
      h("h3", `Probes · error ±${game.probeErr()}%`),
      D.PROBES.map((p) => {
        const done = probes.includes(p.id);
        return action({
          label: p.name, sub: p.desc, cost: done ? "done ✓" : `${money(p.cost)} · 1 slot`,
          disabled: done || s.slots <= 0 || s.capital < p.cost,
          onclick: () => ctx.act("probe", cardId, p.id),
        });
      })),
    h("div.sticky",
      button(s.slots <= 0 ? "No slots left · end the month" : "Commit to this business", () => ctx.confirmCommit(card), {
        cls: "primary wide", disabled: s.slots <= 0,
      })),
  ];
}
