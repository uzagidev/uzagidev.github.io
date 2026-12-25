type Listener = (t: number, homeward: boolean) => void;
const listeners = new Set<Listener>();
let current: Parameters<Listener> = [0, false];

export function reportTravel(...travel: Parameters<Listener>) {
  current = travel;
  listeners.forEach((listener) => listener(...travel));
}

export function onTravel(listener: Listener) {
  listeners.add(listener);
  listener(...current);
  return () => void listeners.delete(listener);
}
