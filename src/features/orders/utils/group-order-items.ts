/**
 * Lines of one order that sell the same thing — same plan, same chosen days,
 * same price — shown as one product (vande-0612 #003, row 2). A bulk order
 * books one line per eSIM, so "2 × Discover Global 2 GB" read as two identical
 * products. Each line keeps its own supplier error and retry inside the group.
 */
export interface GroupableItem {
  id: number | string;
  planId?: number | string | null;
  periodNum?: number | null;
  vndPrice?: number | string | null;
  price?: number | string | null;
  quantity?: number | null;
}

export interface ItemGroup<T extends GroupableItem> {
  key: string;
  /** The first line, for the plan and prices the group shares. */
  head: T;
  items: T[];
  quantity: number;
}

export function groupOrderItems<T extends GroupableItem>(
  items: T[] | null | undefined
): ItemGroup<T>[] {
  const groups = new Map<string, ItemGroup<T>>();
  for (const item of items ?? []) {
    const key = [
      item.planId ?? `item-${item.id}`,
      item.periodNum ?? '',
      Number(item.vndPrice ?? 0),
      Number(item.price ?? 0)
    ].join('|');
    const qty = Number(item.quantity ?? 1) || 1;
    const g = groups.get(key);
    if (g) {
      g.items.push(item);
      g.quantity += qty;
    } else {
      groups.set(key, { key, head: item, items: [item], quantity: qty });
    }
  }
  return Array.from(groups.values());
}
