/** Công cụ đang được trỏ tới trong bảng, để món đồ 3D tương ứng nổi lên. -1 là không có. */
export const toolFocus = { group: -1, item: -1 };

export function focusTool(group: number, item: number) {
  toolFocus.group = group;
  toolFocus.item = item;
}
