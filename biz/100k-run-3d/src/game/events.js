// Tiny pub/sub.
export function createEmitter() {
  const map = new Map();
  return {
    on(type, fn) { (map.get(type) ?? map.set(type, []).get(type)).push(fn); },
    emit(type, payload) { for (const fn of map.get(type) ?? []) fn(payload); },
  };
}
