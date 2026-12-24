/** Màn mở đầu nằm sẵn trong index.html để hiện ngay, trước cả khi React tải xong. */
const overlay = document.getElementById("intro");
/** Đủ thời gian để logo vẽ xong nét cuối, tính từ lúc mở trang. */
const DRAWN = 1500;
/** Mạng chậm thì vẫn cho đọc nội dung, cảnh 3D hiện sau. */
const LIMIT = 6000;

const wait = (until: number) => new Promise<void>((resolve) => setTimeout(resolve, Math.max(0, until - performance.now())));

let sceneSettled = () => {};
const scene = new Promise<void>((resolve) => (sceneSettled = resolve));

/** Báo cảnh 3D đã sẵn sàng (hoặc không dựng được). */
export const finishIntro = () => sceneSettled();

export const introDone = Promise.all([wait(DRAWN), Promise.race([scene, wait(LIMIT)])]).then(() => {
  overlay?.classList.add("is-done");
  setTimeout(() => overlay?.remove(), 900);
});
