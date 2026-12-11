import { useCallback, useRef, type RefObject } from 'react';

function attachWheelHandler(el: HTMLElement): () => void {
  const onWheel = (event: WheelEvent) => {
    if (el.scrollWidth <= el.clientWidth) return;
    const delta =
      Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (delta === 0) return;
    event.preventDefault();
    el.scrollLeft += delta;
  };

  el.addEventListener('wheel', onWheel, { passive: false });
  return () => el.removeEventListener('wheel', onWheel);
}

export function useHorizontalWheelCallback(): (node: HTMLElement | null) => void {
  const cleanupRef = useRef<(() => void) | null>(null);

  return useCallback((node: HTMLElement | null) => {
    if (cleanupRef.current) {
      cleanupRef.current();
      cleanupRef.current = null;
    }
    if (node) {
      cleanupRef.current = attachWheelHandler(node);
    }
  }, []);
}

export function useHorizontalWheel(ref: RefObject<HTMLElement | null>): void {
  const callback = useHorizontalWheelCallback();
  if (ref.current) {
    // Kept for backwards compatibility if called with a ref; callback ref is preferred
    void callback;
  }
}
