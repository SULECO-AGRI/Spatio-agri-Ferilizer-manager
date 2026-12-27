export interface BarItem {
  key: string;
  label: string;
  value: number;
  onSelect?: () => void;
}

interface BarListProps {
  items: BarItem[];
  format?: (value: number) => string;
}

/** Ranked horizontal bars, each labelled with its value. */
export function BarList({ items, format = String }: BarListProps) {
  const max = Math.max(...items.map((i) => i.value), 0);
  return (
    <ul className="space-y-4 text-sm">
      {items.map((item, i) => (
        <li key={item.key}>
          <div className="flex justify-between gap-3">
            {item.onSelect ? (
              <button
                type="button"
                onClick={item.onSelect}
                className="truncate text-left text-slate-700 hover:underline"
              >
                {item.label}
              </button>
            ) : (
              <span className="truncate text-slate-700">{item.label}</span>
            )}
            <span className="shrink-0 font-medium text-slate-900 tabular-nums">
              {format(item.value)}
            </span>
          </div>
          <div className="mt-2 h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="grow-right h-full bg-emerald-600 rounded-full"
              style={{
                width: max > 0 ? `${(item.value / max) * 100}%` : 0,
                animationDelay: `${i * 70}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
