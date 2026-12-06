// Headless sim test: a cheat-bot plays full runs to verify the
// engine (no crashes, reachable cards winnable, traps capped).
// Run: bun test-sim.mjs   (from this dir)
import { Game } from "./src/engine.js";
import { CARDS, TARGET_MRR, shareCap, potentialMRR, isReachable, CHANNELS } from "./src/data.js";

function playRun(seed, strategy = "reachable", opts = {}) {
  const g = new Game(String(seed));
  const s = g.state;
  let guard = 0;
  while (!s.ended && guard++ < 200) {
    if (s.slots <= 0 && s.phase !== "scout" || (s.slots <= 0 && s.phase === "scout" && s.committed)) { g.endMonth(); continue; }
    if (s.slots <= 0) { g.endMonth(); continue; }
    // --- pick & commit (cheat: read truth to choose) ---
    if (s.phase === "scout" && !s.committed) {
      let pickId = null;
      if (strategy === "reachable") {
        const isR = (id) => isReachable(CARDS.find((c) => c.id === id));
        pickId = s.hand.find((id) => isR(id) && potentialMRR(CARDS.find((c) => c.id === id)) >= 140000)
          ?? s.hand.find(isR);
      } else if (strategy === "trap") {
        const isCapped = (id) => !isReachable(CARDS.find((c) => c.id === id));
        pickId = s.hand.find(isCapped);
        if (!pickId && s.slots > 0 && s.capital > 2000 && guard < 150) {
          g.redrawHand(); // no capped cards in hand: scout again
          continue;
        }
      } else if (strategy === "blind") {
        pickId = s.hand[0];
      }
      if (!pickId) {
        const r = g.redrawHand();
        if (!r.ok && s.capital < 1000) { // broke while scouting: consult not available pre-commit; just commit blind
          pickId = s.hand[0];
        }
      }
      if (pickId) {
        // probe a couple times on reachable strategy to exercise probes
        if (strategy === "reachable" && s.slots > 0 && s.capital > 12000) {
          const pr = g.probe(pickId, s.probes[pickId]?.includes("interviews") ? "search" : "interviews");
          if (pr.ok) continue;
        }
        const r = g.commit(pickId);
        if (!r.ok) throw new Error("commit failed: " + r.msg);
        continue;
      }
      const r = g.commit(s.hand[0]);
      if (!r.ok) throw new Error("commit fallback failed: " + r.msg);
      continue;
    }
    // --- build ---
    if (s.phase === "build") {
      const card = CARDS.find((c) => c.id === s.committed);
      const tier = opts.cheap ? 0 : 1;
      const r = g.build(tier);
      if (!r.ok) throw new Error("build failed: " + r.msg);
      continue;
    }
    // --- gtm ---
    const co = s.company;
    if (s.slots <= 0) { g.endMonth(); continue; }
    // survival
    if (s.capital < 25000 && s.consults < 3) { g.consult(); continue; }
    if (co.autoStacks < 2 && s.capital > 40000 && s.slots > 0) { g.autoOps(); continue; }
    if (co.deals.length > 0 && s.slots > 0) { g.workPipeline(); continue; }
    if (s.slots > 0 && s.capital > 6000) {
      // pick channel with most room, decent budget
      const ch = CHANNELS.find((c) => (co.channelCustomers[c.id] ?? 0) < c.ceiling * g.shareCapCustomers(co.card) * 0.9) ?? CHANNELS[0];
      const budget = Math.min(Math.floor(s.capital * 0.25), 12000);
      const r = g.campaign(ch.id, budget);
      if (r.ok) continue;
    }
    g.endMonth();
  }
  if (!s.ended) throw new Error("run did not terminate (guard)");
  return {
    seed, strategy,
    outcome: s.outcome?.tier,
    type: s.outcome?.type,
    months: s.history.length,
    mrr: Math.round(g.mrr()),
    capital: Math.round(s.capital),
    card: s.company?.cardId,
    reachable: s.company ? isReachable(CARDS.find((c) => c.id === s.company.cardId)) : null,
    committedCard: s.committed,
  };
}

// sanity: share caps & reachability across the deck
console.log("== deck reachability ==");
for (const c of CARDS) {
  console.log(
    c.id.padEnd(20),
    c.quadrant.padEnd(7),
    ("cap " + (shareCap(c) * 100).toFixed(1) + "%").padEnd(9),
    ("pot " + Math.round(potentialMRR(c))).padEnd(10),
    isReachable(c) ? "REACHABLE" : "capped",
  );
}
const reachable = CARDS.filter(isReachable).length;
console.log(`\n${reachable}/${CARDS.length} cards reachable\n`);

// win-rate test: cheat-bot on reachable cards should usually win
let wins = 0, n = 0;
for (let seed = 1; seed <= 12; seed++) {
  const r = playRun(seed, "reachable");
  n++;
  if (r.type === "win") wins++;
  console.log(`seed ${String(seed).padStart(2)} → ${r.outcome?.padEnd(18)} mrr ${String(r.mrr).padStart(7)} card ${r.card} (reachable=${r.reachable}) months ${r.months}`);
}
console.log(`\nreachable-strategy wins: ${wins}/${n}\n`);

// trap test: committing to capped cards should never hit target
let trapWins = 0;
for (let seed = 1; seed <= 8; seed++) {
  const r = playRun(seed, "trap");
  if (r.type === "win") trapWins++;
  console.log(`trap seed ${seed} → ${r.outcome} mrr ${r.mrr} card ${r.card}`);
}
console.log(`trap-strategy wins (should be 0): ${trapWins}`);

// determinism: same seed → same outcome
const a = playRun(424242, "blind");
const b = playRun(424242, "blind");
console.log("determinism:", JSON.stringify(a) === JSON.stringify(b) ? "OK" : "MISMATCH");