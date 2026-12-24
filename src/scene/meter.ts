/** Bảng đo độ mượt, chỉ hiện khi mở trang với ?fps. Dùng để tìm chỗ khựng trên máy thật. */
export function makeMeter(gpu: string) {
  const box = document.createElement("pre");
  box.style.cssText =
    "position:fixed;left:8px;bottom:8px;z-index:9;margin:0;padding:8px 10px;max-width:92vw;white-space:pre-wrap;" +
    "font:12px/1.5 monospace;color:#7fe8cf;background:rgb(0 0 0/.8);user-select:text;pointer-events:auto";
  document.body.append(box);
  const freezes: string[] = [];
  let frames = 0;
  let since = performance.now();
  let worst = 0;
  const note = (at: number, ms: number, what: string) => {
    freezes.push(`${(at / 1000).toFixed(1)}s: ${Math.round(ms)}ms ${what}`);
    if (freezes.length > 12) freezes.shift();
  };
  if (PerformanceObserver.supportedEntryTypes.includes("longtask"))
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) if (e.duration > 100) note(e.startTime, e.duration, "(CPU)");
    }).observe({ type: "longtask", buffered: true });
  return (elapsed: number, state: string) => {
    frames++;
    worst = Math.max(worst, elapsed);
    const now = performance.now();
    if (elapsed > 100) note(now, elapsed, state);
    if (now - since < 500) return;
    const fps = Math.round((frames * 1000) / (now - since));
    box.textContent = `${fps} fps, chậm nhất ${Math.round(worst)}ms\n${state}\n${gpu}\nKhựng:\n${freezes.join("\n") || "chưa có"}`;
    frames = worst = 0;
    since = now;
  };
}
