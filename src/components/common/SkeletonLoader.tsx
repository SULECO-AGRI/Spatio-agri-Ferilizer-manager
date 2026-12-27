import { memo } from "react";

export const Skeleton = memo(function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} />;
});

const cellWidths = ["w-32", "w-24", "w-28", "w-16", "w-20"];

/** Placeholder rows that keep a table's shape while its data loads. */
export const SkeletonRows = memo(function SkeletonRows({
  rows = 6,
  cols,
}: {
  rows?: number;
  cols: number;
}) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} aria-hidden="true">
          {Array.from({ length: cols }, (_, c) => (
            <td key={c}>
              <Skeleton className={`h-4 my-1 ${cellWidths[(r + c) % cellWidths.length]}`} />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
});

export default Skeleton;
