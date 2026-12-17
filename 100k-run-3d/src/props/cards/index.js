// Registry: card id → 3D model. Add a business model in the matching file.
import { group, box } from "../../gfx/kit.js";
import arbitrage from "./arbitrage.js";
import starter from "./starter.js";
import expert from "./expert.js";
import moat from "./moat.js";
import labor from "./labor.js";

const BUILDERS = { ...arbitrage, ...starter, ...expert, ...moat, ...labor };

export function cardModel(id) {
  const g = group();
  if (BUILDERS[id]) BUILDERS[id](g);
  else box(g, [0.6, 0.6, 0.6], 0xff00ff, [0, 0.3, 0]); // missing model: loud placeholder
  return g;
}
