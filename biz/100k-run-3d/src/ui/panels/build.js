// Side panel in the workshop: pick an MVP tier.
import { h } from "../dom.js";
import { action, quadBadge, statTiles, money } from "../format.js";
import { courses } from "./scout.js";
import * as D from "../../../../100k-run/src/data.js";

export function buildPanel(ctx) {
  const { game } = ctx;
  const s = game.state;
  const card = game.card();
  return [
    h("h2", "Build the MVP"),
    h("div.row", quadBadge(card.quadrant), h("b", card.name)),
    statTiles(s.revealed[card.id]),
    h("section",
      h("h3", "Pick a tier"),
      D.MVP.map((t) => {
        const cost = D.buildCost(card, t.id);
        return action({
          label: t.name, sub: t.desc, cost: `${money(cost)} · 1 slot`, id: `tier-${t.id}`,
          disabled: s.slots <= 0 || s.capital < cost,
          onclick: () => ctx.act("build", t.id),
        });
      }),
      h("p.muted", "Your automation skill is already discounting these prices. It buys margin, never distribution.")),
    courses(ctx),
  ];
}
