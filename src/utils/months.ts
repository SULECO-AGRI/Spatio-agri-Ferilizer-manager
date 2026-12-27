export interface MonthBucket {
  key: string;
  /** Short name for the axis, e.g. "Dec" */
  label: string;
  /** Full name, e.g. "December 2026" */
  title: string;
  value: number;
}

const keyOf = (d: Date) => `${d.getFullYear()}-${d.getMonth()}`;

/** Adds up items into the last `count` calendar months, oldest first. */
export function groupByMonth<T>(
  items: T[],
  getDate: (item: T) => string | null | undefined,
  getValue: (item: T) => number,
  count = 6,
): MonthBucket[] {
  const now = new Date();
  const buckets = Array.from({ length: count }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (count - 1 - i), 1);
    return {
      key: keyOf(d),
      label: d.toLocaleDateString("en-GB", { month: "short" }),
      title: d.toLocaleDateString("en-GB", { month: "long", year: "numeric" }),
      value: 0,
    };
  });
  const byKey = new Map(buckets.map((b) => [b.key, b]));
  for (const item of items) {
    const raw = getDate(item);
    const bucket = raw ? byKey.get(keyOf(new Date(raw))) : undefined;
    if (bucket) bucket.value += getValue(item) || 0;
  }
  return buckets;
}
