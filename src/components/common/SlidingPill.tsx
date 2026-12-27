import { useCallback, useEffect, useLayoutEffect, useRef } from "react";

/**
 * Highlight that glides to the item marked `data-active="true"`.
 * Put it first inside a `relative` container that holds the items.
 */
export function SlidingPill({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);

  const place = useCallback(() => {
    const pill = ref.current;
    if (!pill?.parentElement) return;
    const target = pill.parentElement.querySelector<HTMLElement>('[data-active="true"]');
    pill.style.opacity = target ? "1" : "0";
    if (!target) return;
    pill.style.width = `${target.offsetWidth}px`;
    pill.style.height = `${target.offsetHeight}px`;
    pill.style.transform = `translate(${target.offsetLeft}px, ${target.offsetTop}px)`;
  }, []);

  // The parent re-renders when the choice or a label changes
  useLayoutEffect(place);

  useEffect(() => {
    const parent = ref.current?.parentElement;
    if (!parent) return;
    const observer = new ResizeObserver(place);
    observer.observe(parent);
    parent.querySelectorAll("[data-active]").forEach((item) => observer.observe(item));
    // The first position is taken without a slide
    const frame = requestAnimationFrame(() => ref.current?.classList.add("is-ready"));
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [place]);

  return <span ref={ref} aria-hidden="true" className={`sliding-pill ${className}`} />;
}
