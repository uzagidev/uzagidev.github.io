export function openAtHash() {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (entry?.type === "back_forward") return;
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  const jump = () => target.scrollIntoView({ behavior: "instant" });
  jump();
  const landed = scrollY;
  document.fonts.ready.then(() => {
    if (Math.abs(scrollY - landed) < 2) jump();
  });
}
