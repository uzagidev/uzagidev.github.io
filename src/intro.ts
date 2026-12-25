const overlay = document.getElementById("intro");
const DRAWN = 1500;
const LIMIT = 6000;

const wait = (until: number) => new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, until - performance.now())));

let sceneSettled = () => {};
const scene = new Promise<void>((resolve) => (sceneSettled = resolve));

export const finishIntro = () => sceneSettled();

export const introDone = Promise.all([wait(DRAWN), Promise.race([scene, wait(LIMIT)])]).then(() => {
  overlay?.classList.add("is-done");
  setTimeout(() => overlay?.remove(), 900);
});
