/**
 * Mở link có # (ví dụ /#contact) thì tới đúng phần đó. Nội dung do React dựng sau khi trình duyệt
 * đã tìm vị trí, nên phải tự nhảy. Bấm Back thì để trình duyệt trả về chỗ cũ.
 */
export function openAtHash() {
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (entry?.type === "back_forward") return;
  const target = document.getElementById(location.hash.slice(1));
  if (!target) return;
  const jump = () => target.scrollIntoView({ behavior: "instant" });
  jump();
  // Phông chữ tải xong làm chiều cao đổi: chỉnh lại, trừ khi người xem đã tự cuộn
  const landed = scrollY;
  document.fonts.ready.then(() => {
    if (Math.abs(scrollY - landed) < 2) jump();
  });
}
