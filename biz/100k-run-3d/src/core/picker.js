// Mouse picking: objects with userData.pick = { type, id } are clickable.
import * as THREE from "three";

export function createPicker({ camera, dom, rig, getWorld, onHover, onPick }) {
  const ray = new THREE.Raycaster();
  const mouse = new THREE.Vector2();
  let hovered = null;
  let moved = false;
  let at = null;

  const findPick = () => {
    const world = getWorld();
    if (!world || !at) return null;
    mouse.set((at.x / window.innerWidth) * 2 - 1, -(at.y / window.innerHeight) * 2 + 1);
    ray.setFromCamera(mouse, camera);
    for (const hit of ray.intersectObjects(world.pickables, true)) {
      let o = hit.object;
      while (o && !o.userData.pick) o = o.parent;
      if (o) return o;
    }
    return null;
  };

  dom.addEventListener("pointermove", (e) => { at = { x: e.clientX, y: e.clientY }; moved = true; });
  dom.addEventListener("pointerleave", () => { at = null; moved = true; });
  dom.addEventListener("pointerup", (e) => {
    if (rig.dragged || e.button !== 0) return;
    at = { x: e.clientX, y: e.clientY };
    const o = findPick();
    if (o) onPick(o.userData.pick, o);
  });

  return {
    update() {
      if (!moved) return;
      moved = false;
      const o = findPick();
      if (o === hovered) return;
      hovered = o;
      dom.style.cursor = o ? "pointer" : "";
      onHover(o?.userData.pick ?? null, o);
    },
  };
}
