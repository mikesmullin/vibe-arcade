import { boot } from "./ui.js";
import { initBots } from "./bots.js";
import { initAbbr } from "./abbr.js";

boot();
initBots(() => window.__game?.g ?? null);
initAbbr();