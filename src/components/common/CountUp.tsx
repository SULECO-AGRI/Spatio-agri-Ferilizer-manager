import { useLayoutEffect, useRef, useState } from "react";

const NUMBER = /-?\d[\d,]*(\.\d+)?/;

const read = (text: string) => {
  const match = text.match(NUMBER);
  return match ? Number(match[0].replace(/,/g, "")) : null;
};

/** Counts from the last figure to the new one. Text around the number stays as it is. */
export function CountUp({ value }: { value: string | number }) {
  const text = String(value);
  const from = useRef(0);
  const [shown, setShown] = useState(text);

  // Before paint, so the final figure never flashes first
  useLayoutEffect(() => {
    const target = read(text);
    const start = from.current;
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target === null || target === start || isReduced) {
      from.current = target ?? 0;
      setShown(text);
      return;
    }
    const decimals = text.match(NUMBER)?.[1]?.length ?? 0;
    const digits = Math.max(0, decimals - 1);
    const began = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - began) / 900));
      if (progress === 1) {
        from.current = target;
        setShown(text);
        return;
      }
      const current = start + (target - start) * (1 - (1 - progress) ** 4);
      from.current = current;
      setShown(
        text.replace(
          NUMBER,
          current.toLocaleString("en-US", {
            minimumFractionDigits: digits,
            maximumFractionDigits: digits,
          }),
        ),
      );
      frame = requestAnimationFrame(tick);
    };
    tick(began);
    return () => cancelAnimationFrame(frame);
  }, [text]);

  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{text}</span>
    </>
  );
}
