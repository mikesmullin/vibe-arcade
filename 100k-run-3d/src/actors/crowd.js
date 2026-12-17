// A population of characters that wander, queue and commute.
import { createCharacter } from "./character.js";
import { popIn } from "../core/tween.js";

export class Crowd {
  constructor(parent) {
    this.parent = parent;
    this.people = [];   // { char, wander, pause, temp }
  }

  add({ x, z, look, wander, anim = "idle", facing = Math.random() * 6.28, scale = 1, temp = false }) {
    const char = createCharacter(look);
    char.object.position.set(x, 0, z);
    char.object.rotation.y = facing;
    char.setAnim(anim);
    this.parent.add(char.object);
    popIn(char.object, 0, scale);
    const p = { char, wander, pause: Math.random() * 3, temp };
    this.people.push(p);
    return p;
  }

  remove(p) {
    this.parent.remove(p.char.object);
    this.people.splice(this.people.indexOf(p), 1);
  }

  clear() { for (const p of [...this.people]) this.remove(p); }

  /** Send a temporary visitor from `a` to `b`, then vanish. */
  commute(a, b, { delay = 0, speed = 3.2, arrive } = {}) {
    setTimeout(() => {
      const p = this.add({ x: a[0], z: a[1], scale: 0.85, temp: true });
      p.char.walkTo(b[0], b[1], { speed, done: () => { arrive?.(p.char.object.position); this.remove(p); } });
    }, delay * 1000);
  }

  update(dt) {
    for (const p of [...this.people]) {
      p.char.update(dt);
      if (!p.wander || p.char.anim === "walk") continue;
      p.pause -= dt;
      if (p.pause > 0) continue;
      p.pause = 1.5 + Math.random() * 4;
      const [x, z] = p.wander();
      p.char.walkTo(x, z, { speed: 0.9 + Math.random() * 0.6 });
    }
  }
}
