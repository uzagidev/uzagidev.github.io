const HEIGHT_UNITS = ["--vh", "--svh", "--vmax"];
const root = document.documentElement;
const portrait = matchMedia("(max-aspect-ratio: 95/100)");
const touch = matchMedia("(pointer: coarse)");

let held: { width: number; height: number } | undefined;

const typing = () => !!document.activeElement?.matches("input, textarea");

function hold() {
  if (held || !touch.matches || !typing()) return;
  held = { width: root.clientWidth, height: root.clientHeight };
  const current = getComputedStyle(root);
  HEIGHT_UNITS.forEach((unit) => root.style.setProperty(unit, current.getPropertyValue(unit)));
}

function follow() {
  const keyboardOpen = held?.width === root.clientWidth && (typing() || root.clientHeight < held.height);
  if (keyboardOpen) return;
  held = undefined;
  HEIGHT_UNITS.forEach((unit) => root.style.removeProperty(unit));
  root.classList.toggle("tall", portrait.matches);
}

export function steadyViewport() {
  follow();
  addEventListener("focusin", hold);
  addEventListener("focusout", follow);
  addEventListener("resize", follow);
  portrait.addEventListener("change", follow);
}
