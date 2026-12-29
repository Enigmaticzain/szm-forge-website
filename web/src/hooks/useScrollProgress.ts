import { useEffect, useRef, useState } from 'react';

/**
 * Scroll progress (0 → 1) for a chapter.
 *
 * Tall sticky chapters (height well above the viewport) report how far the
 * reader has scrolled through the pinned stage. Short, stacked chapters —
 * the mobile composition — report how far the section has entered the
 * viewport, so the same storytelling still completes without pinning.
 */
export function useScrollProgress<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      let p: number;
      if (rect.height > vh * 1.3) {
        p = -rect.top / (rect.height - vh);
      } else {
        p = (vh * 0.85 - rect.top) / (vh * 0.7);
      }
      const next = Math.round(Math.min(1, Math.max(0, p)) * 1000) / 1000;
      setProgress((prev) => (prev === next ? prev : next));
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  return { ref, progress };
}

/** Maps progress inside [start, end] to 0 → 1. */
export function segment(progress: number, start: number, end: number) {
  if (end <= start) return progress >= end ? 1 : 0;
  return Math.min(1, Math.max(0, (progress - start) / (end - start)));
}
