/** Lệnh cho phi thuyền đưa thư: chờ ở nút gửi, phóng đi khi gửi xong, hoặc quay về khi lỗi. */
export type CourierOrder = { type: "hold"; from: DOMRect } | { type: "launch" } | { type: "cancel" };

const EVENT = "courier";

export function orderCourier(order: CourierOrder) {
  window.dispatchEvent(new CustomEvent<CourierOrder>(EVENT, { detail: order }));
}

export function onCourierOrder(listener: (order: CourierOrder) => void) {
  const handler = (e: Event) => listener((e as CustomEvent<CourierOrder>).detail);
  window.addEventListener(EVENT, handler);
  return () => window.removeEventListener(EVENT, handler);
}
