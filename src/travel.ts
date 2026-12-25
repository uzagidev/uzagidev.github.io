type Listener = (t: number) => void;
const listeners = new Set<Listener>();
let current = 0;

export function reportTravel(t: number) {
  current = t;
  listeners.forEach((listener) => listener(t));
}

export function onTravel(listener: Listener) {
  listeners.add(listener);
  listener(current);
  return () => void listeners.delete(listener);
}
