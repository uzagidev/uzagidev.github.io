export const toolFocus = { group: -1, item: -1 };

export function focusTool(group: number, item: number) {
  toolFocus.group = group;
  toolFocus.item = item;
}
