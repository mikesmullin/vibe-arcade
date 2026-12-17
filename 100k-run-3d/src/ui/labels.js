// HTML labels pinned to 3D anchor points of the active world.
import * as THREE from "three";
import { $, h } from "./dom.js";

export function createLabels(camera) {
  const root = $("#labels");
  const nodes = new Map();       // id → element
  const v = new THREE.Vector3();
  let content = {};              // id → { html, cls, onclick }

  return {
    set(next) {
      content = next;
      for (const [id, el] of nodes) if (!next[id]) { el.remove(); nodes.delete(id); }
      for (const [id, spec] of Object.entries(next)) {
        let el = nodes.get(id);
        if (!el) { el = h("button.label", { type: "button" }); root.append(el); nodes.set(id, el); }
        if (el._html !== spec.html) { el.innerHTML = spec.html; el._html = spec.html; }
        el.className = `label ${spec.cls ?? ""}`;
        el.onclick = spec.onclick ?? null;
        el.tabIndex = spec.onclick ? 0 : -1;
      }
    },
    update(world) {
      const seen = new Set();
      for (const anchor of world.anchors) {
        const el = nodes.get(anchor.id);
        if (!el || !content[anchor.id]) continue;
        v.copy(anchor.pos).project(camera);
        const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
        el.style.display = visible ? "" : "none";
        el.style.transform = `translate(-50%, -50%) translate(${((v.x + 1) / 2) * window.innerWidth}px, ${((1 - v.y) / 2) * window.innerHeight}px)`;
        seen.add(anchor.id);
      }
      for (const [id, el] of nodes) if (!seen.has(id)) el.style.display = "none";
    },
  };
}
