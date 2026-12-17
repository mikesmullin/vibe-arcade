// Boot + wiring: session (rules) → worlds (3D) + HUD (DOM) + audio.
import { createRenderer } from "./core/renderer.js";
import { CameraRig } from "./core/camera.js";
import { createPicker } from "./core/picker.js";
import { updateTweens } from "./core/tween.js";
import { createSession } from "./game/session.js";
import { createAssist } from "./game/assist.js";
import { MarketWorld } from "./worlds/market.js";
import { WorkshopWorld } from "./worlds/workshop.js";
import { DistrictWorld } from "./worlds/district.js";
import { SummitWorld, BeachWorld, RainWorld } from "./worlds/finale.js";
import { audio } from "./audio/engine.js";
import { createMusic } from "./audio/music.js";
import { createAmbience } from "./audio/ambience.js";
import { sfx } from "./audio/sfx.js";
import { $, h, button, toast, clearToasts, modal, closeModal, modalOpen } from "./ui/dom.js";
import { createLabels } from "./ui/labels.js";
import { createHud } from "./ui/hud.js";
import { initTooltips } from "./ui/tooltip.js";
import * as modals from "./ui/modals.js";
import * as screens from "./ui/screens.js";
import { money } from "./ui/format.js";
import * as D from "../../100k-run/src/data.js";
import { initAbbr } from "../../100k-run/src/abbr.js";

// canvas textures need the fonts before the first world is painted
await Promise.all(['700 40px Fredoka', '600 20px Nunito'].map((f) => document.fonts.load(f))).catch(() => {});

const canvas = $("#stage");
const gfx = createRenderer(canvas);
const rig = new CameraRig(gfx.camera, canvas);
const session = createSession();
const music = createMusic();
const ambience = createAmbience();
const labels = createLabels(gfx.camera);

const WORLDS = { market: MarketWorld, workshop: WorkshopWorld, district: DistrictWorld, win: SummitWorld, flip: BeachWorld, loss: RainWorld };
const PHASE_WORLD = { scout: "market", build: "workshop", gtm: "district" };

let worlds = {};
let world = null;
let worldName = "";
let mode = "title";        // title | play | ending
let lastLog = null;
const view = { selected: null, hover: null, tab: "grow" };

// ---------------------------------------------------------------- worlds
function getWorld(name) {
  return (worlds[name] ??= new WORLDS[name]({ envMap: gfx.envMap }));
}
function dropWorlds() {
  for (const w of Object.values(worlds)) w.sky.sun.shadow.dispose();
  worlds = {};
  world = null;
  worldName = "";
}

function enterWorld(name) {
  world = getWorld(name);
  worldName = name;
  world.sync(session);
  rig.autoOrbit = 0;
  rig.flyTo(world.view, true);
  // arrive with a short dolly-in
  rig.cur.dist = world.view.dist * 1.35;
  rig.cur.pitch = world.view.pitch + 0.12;
  music.play(world.music);
  ambience.play(world.ambience);
  if (name === "win") world.onFirework = () => sfx("firework");
}

let switching = null;
function showWorld(name, then) {
  if (name === worldName && !switching) { then?.(); return; }
  clearTimeout(switching);
  const fade = $("#fade");
  fade.classList.add("on");
  sfx("whoosh");
  switching = setTimeout(() => {
    switching = null;
    enterWorld(name);
    refresh();
    then?.();
    fade.classList.remove("on");
  }, 380);
}

// ---------------------------------------------------------------- app actions (called by UI)
const app = {
  select(index) {
    if (mode !== "play") return;
    view.selected = index;
    if (worldName === "market") {
      world.selected = index;
      if (index == null) { world.unfocus(); rig.flyTo(world.view); }
      else rig.flyTo(world.focus(index));
    }
    sfx(index == null ? "click" : "select");
    refresh();
  },
  endMonth() {
    if (modalOpen()) return;
    session.endMonth(false);
  },
  followCoach() { assist.follow(); },
  toggleAutoplay() { closeModal(); assist.toggle(); refresh(); },
  cycleSpeed() { assist.cycleSpeed(); refresh(); },
  toggleMute() { audio.set("muted", !audio.settings.muted); refresh(); },
  soundSettings() {
    const slider = (key, label) => {
      const input = h("input", { type: "range", id: `vol-${key}`, min: 0, max: 100, value: Math.round(audio.settings[key] * 100) });
      input.addEventListener("input", () => { audio.set(key, input.value / 100); audio.set("muted", false); });
      input.addEventListener("change", () => sfx("coin"));
      return h("label.volume", { for: `vol-${key}` }, label, input);
    };
    modal({ title: "Sound", body: [slider("music", "Music"), slider("sfx", "Effects and ambience")], actions: [button("Done", () => { closeModal(); refresh(); }, { cls: "primary" })] });
  },
  help: screens.helpSheet,
  index: screens.indexSheet,
  quit() {
    assist.stop();
    modal({
      title: "Back to the title?", body: h("p", "The run is saved. You can continue it later."),
      actions: [button("Stay", closeModal, { cls: "ghost" }), button("Go to title", () => { closeModal(); session.game.save(); goTitle(); }, { cls: "primary" })],
    });
  },
};

const assist = createAssist(session, { toast: (m) => toast(m) });
app.assist = assist;
const hud = createHud(app);

/** Context handed to panels and modals. */
const context = () => ({
  game: session.game,
  selected: view.selected,
  tab: view.tab,
  select: app.select,
  setTab(tab) { view.tab = tab; refresh(); },
  act: (name, ...args) => { assist.stop(); return session.act(name, ...args); },
  confirmCommit: (card) => modals.confirmCommit(context(), card),
  campaign: (id) => { assist.stop(); modals.campaignModal(context(), id); },
  price: () => modals.priceModal(context()),
  pivot: () => modals.pivotModal(context()),
  sell: () => modals.sellModal(context()),
});

// ---------------------------------------------------------------- rendering state → UI
let advice = null;
function labelSpecs() {
  const g = session.game;
  if (mode !== "play" || !g || !world) return {};
  const s = g.state;
  const out = {};
  const hint = advice?.target;
  const mark = (on) => (on ? "hinted" : "");
  if (worldName === "market" && s.phase === "scout") {
    s.hand.slice(0, 5).forEach((id, i) => {
      if (view.selected != null) return;
      const card = D.CARD_BY_ID[id];
      const n = s.probes[id]?.length ?? 0;
      out[`card-${i}`] = { html: `<b>${D.QUADRANTS[card.quadrant].short}</b> ${n ? `· ${n} probe${n > 1 ? "s" : ""}` : "· unprobed"}`, cls: mark(hint?.kind === "card" && hint.index === i), onclick: () => app.select(i) };
    });
  } else if (worldName === "workshop" && s.phase === "build") {
    const card = g.card();
    D.MVP.forEach((t, i) => {
      out[`tier-${i}`] = { html: `<b>${money(D.buildCost(card, i))}</b> ${t.name}`, cls: mark(hint?.kind === "tier" && hint.index === i), onclick: () => buildTier(i) };
    });
  } else if (worldName === "district" && s.company) {
    const co = s.company;
    for (const ch of D.CHANNELS) {
      out[`channel-${ch.id}`] = { html: `<b>${ch.name.split(" &")[0]}</b> CAC ~${money(g.cacEff(co.card, ch.id))}`, cls: mark(hint?.kind === "channel" && hint.id === ch.id), onclick: () => context().campaign(ch.id) };
    }
    out.goal = { html: `<b>${money(g.mrr())}</b> of $100K`, cls: "gold" };
    out.hq = { html: `<b>${co.customers}</b> customer${co.customers === 1 ? "" : "s"}`, cls: "gold" };
    if (co.deals.length) out.pipeline = { html: `<b>${co.deals.length}</b> open deal${co.deals.length > 1 ? "s" : ""}` };
  }
  return out;
}

function buildTier(i) {
  const s = session.game.state;
  const cost = D.buildCost(session.game.card(), i);
  if (s.slots <= 0 || s.capital < cost) { context().act("build", i); return; } // engine explains why not
  modal({
    title: `${D.MVP[i].name} for ${money(cost)}?`, body: h("p", D.MVP[i].desc),
    actions: [button("Cancel", closeModal, { cls: "ghost" }), button("Build it", () => { closeModal(); context().act("build", i); }, { cls: "primary" })],
  });
}

function highlight() {
  if (!world || mode !== "play") return;
  const t = advice?.target;
  const kind = { market: "card", workshop: "tier", district: "channel" }[worldName];
  world.highlight({
    hover: view.hover?.type === kind ? view.hover.id : null,
    selected: worldName === "market" ? view.selected : null,
    coach: t?.kind === kind ? t.index ?? t.id : null,
  });
}

function refresh() {
  if (mode === "play" && session.game && !session.game.state.ended) {
    advice = hud.render(context());
    rig.shift = hud.sideWidth;
    rig.lift = hud.sheetHeight;
  } else if (mode !== "title") rig.shift = rig.lift = 0;
  labels.set(labelSpecs());
  highlight();
}

// ---------------------------------------------------------------- session events
session.on("start", (g) => {
  mode = "play";
  closeModal();
  screens.closeSheets();
  screens.clearScreens();
  dropWorlds();
  assist.reset();
  clearToasts();
  Object.assign(view, { selected: null, hover: null, tab: "grow" });
  lastLog = g.state.log.at(-1);
  hud.show(true);
  showWorld(PHASE_WORLD[g.state.phase]);
  toast(`Seed “${g.seedStr}”. 24 months, $60K, target $100K a month.`);
});

function announceLog() {
  const log = session.game.state.log;
  const from = log.lastIndexOf(lastLog);
  const fresh = log.slice(from + 1);
  lastLog = log.at(-1);
  return fresh;
}

session.on("change", ({ was, now }) => {
  const fresh = announceLog();
  const monthClosed = now.month !== was.month;
  if (!monthClosed) for (const e of fresh.slice(-2)) toast(e.text, e.kind);

  if (now.hand !== was.hand || now.phase !== was.phase) {
    view.selected = null;
    if (worldName === "market") { world.selected = null; world.unfocus(); rig.flyTo(world.view); }
  }

  // sound follows what actually changed, whoever did it
  if (now.probes > was.probes) sfx("reveal");
  if (now.phase !== was.phase) sfx(now.phase === "build" ? "commit" : "build");
  if (Object.keys(now.spend).some((k) => now.spend[k] > (was.spend[k] ?? 0))) { sfx("campaign"); setTimeout(() => sfx("customer"), 500); setTimeout(() => sfx("customer"), 800); }
  if (Object.keys(now.hires).some((k) => now.hires[k] && !was.hires[k])) sfx("hire");
  if (now.consults > was.consults) sfx("cash");
  if (now.auto > was.auto || now.price !== was.price) sfx("good");
  if (now.hand !== was.hand && now.phase === "scout") sfx("whoosh");
  if (monthClosed) {
    sfx("month");
    if (now.capital > was.capital) setTimeout(() => sfx("coin"), 350);
    const event = session.game.state.lastReport?.event;
    if (event) setTimeout(() => sfx(event.cls === "good" ? "good" : "bad"), 650);
    if (now.mrrHit && !was.mrrHit) setTimeout(() => sfx("win"), 900);
  }

  if (now.ended) return;
  world?.sync(session);
  world?.react({ was, now });
  const next = PHASE_WORLD[now.phase];
  if (next !== worldName) showWorld(next);
  refresh();
});

session.on("error", (msg) => { sfx("error"); toast(msg, "bad"); });
session.on("report", (report) => { if (!assist.play.active) modals.reportModal(report); });

session.on("end", (outcome) => {
  mode = "ending";
  assist.stop();
  closeModal();
  screens.closeSheets();
  hud.show(false);
  labels.set({});
  clearToasts();
  const game = session.game;
  showWorld(outcome.type, () => {
    sfx(outcome.type === "loss" ? "lose" : "win");
    showEnding(game);
  });
});

function showEnding(game) {
  const onReplay = () => session.start(game.seedStr);
  const onNew = () => goTitle();
  screens.endingScreen(game, {
    onReplay, onNew,
    onDebrief: () => screens.debriefScreen(game, { onReplay, onNew, onBack: () => showEnding(game) }),
  });
}

function goTitle() {
  mode = "title";
  assist.stop();
  session.leave();
  hud.show(false);
  labels.set({});
  clearToasts();
  closeModal();
  dropWorlds();
  enterWorld("market");
  rig.flyTo(world.titleView, true);
  rig.autoOrbit = 0.16;
  rig.shift = window.innerWidth > 900 ? -430 : 0;
  rig.curShift = rig.shift;
  rig.lift = rig.curLift = 0;
  screens.titleScreen({
    seed: new URLSearchParams(location.search).get("seed"),
    canContinue: session.hasSave(),
    onStart: (seed) => session.start(seed),
    onContinue: () => { if (!session.resume()) toast("No saved run found.", "warn"); },
    onHelp: screens.helpSheet,
    onIndex: screens.indexSheet,
  });
}

// ---------------------------------------------------------------- input
createPicker({
  camera: gfx.camera, dom: canvas, rig,
  getWorld: () => (mode === "play" ? world : null),
  onHover(pick) {
    view.hover = pick;
    if (pick) sfx("hover");
    highlight();
  },
  onPick(pick) {
    if (pick.type === "card") app.select(pick.id);
    else if (pick.type === "tier") buildTier(pick.id);
    else if (pick.type === "channel") context().campaign(pick.id);
    else { view.tab = pick.type === "pipeline" ? "grow" : "numbers"; sfx("select"); refresh(); }
  },
});

window.addEventListener("keydown", (e) => {
  if (e.target.matches("input, textarea") || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "m" || e.key === "M") app.toggleMute();
  if (e.key === "Escape") {
    if (document.querySelector(".sheet")) screens.closeSheets();
    else if (modalOpen()) closeModal();
    else if (view.selected != null) app.select(null);
  }
  const n = +e.key;
  if (mode !== "play" || modalOpen() || !(n >= 1 && n <= 5)) return;
  const s = session.game.state;
  if (s.phase === "scout" && s.hand[n - 1]) app.select(n - 1);
  if (s.phase === "gtm" && s.slots > 0) context().campaign(D.CHANNELS[n - 1].id);
});

window.addEventListener("pointerdown", () => audio.unlock(), { capture: true });
window.addEventListener("keydown", () => audio.unlock(), { capture: true });
window.addEventListener("resize", () => refresh());

// ---------------------------------------------------------------- loop
gfx.onFrame((dt, t) => {
  if (!world) return;
  updateTweens(dt);
  world.update(dt, t);
  rig.update(dt, t);
  gfx.render(world.scene);
  gfx.camera.updateMatrixWorld();
  labels.update(world);
});

goTitle();
initAbbr();
initTooltips();
$("#boot").remove();

// debug / test harness
window.__run3d = {
  session, assist, rig, app, audio, music, ambience, renderer: gfx.renderer,
  get world() { return world; },
  get worldName() { return worldName; },
  get state() { return session.game?.state; },
};
