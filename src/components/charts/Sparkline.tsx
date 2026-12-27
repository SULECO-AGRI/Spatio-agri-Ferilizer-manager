import { useId } from "react";
import { curvePath } from "./curve";

/** A small trend for a card. The full graph with its values is elsewhere on the page. */
export function Sparkline({ values, className = "" }: { values: number[]; className?: string }) {
  const id = useId();
  const max = Math.max(...values);
  if (values.length < 2 || max <= 0) return null;
  const line = curvePath(
    values.map((v, i) => [(i * 100) / (values.length - 1), 96 - (Math.max(0, v) / max) * 90]),
  );
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={`reveal-right ${className}`}
      aria-hidden="true"
    >
      <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="currentColor" stopOpacity="0.22" />
        <stop offset="1" stopColor="currentColor" stopOpacity="0" />
      </linearGradient>
      <path d={`${line} L100,100 L0,100 Z`} fill={`url(#${id})`} />
      <path
        d={line}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
