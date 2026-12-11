import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

export interface PointerReorderState {
  draggingIndex: number | null;
  overIndex: number | null;
  ghostLeft: number;
  ghostTop: number;
  ghostWidth: number;
  ghostHeight: number;
}

const INITIAL_STATE: PointerReorderState = {
  draggingIndex: null,
  overIndex: null,
  ghostLeft: 0,
  ghostTop: 0,
  ghostWidth: 0,
  ghostHeight: 0,
};

interface ActiveDrag {
  fromIndex: number;
  startX: number;
  startY: number;
  grabOffsetX: number;
  grabOffsetY: number;
  width: number;
  height: number;
  activated: boolean;
}

export function usePointerReorder(
  onReorder: (fromIndex: number, toIndex: number) => void,
) {
  const [state, setState] = useState<PointerReorderState>(INITIAL_STATE);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const activeDragRef = useRef<ActiveDrag | null>(null);
  const overIndexRef = useRef<number | null>(null);
  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;

  const setItemRef = (index: number) => (node: HTMLElement | null) => {
    itemRefs.current[index] = node;
  };

  useEffect(() => {
    const handlePointerMove = (event: PointerEvent) => {
      const drag = activeDragRef.current;
      if (!drag) return;

      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (!drag.activated) {
        if (Math.hypot(dx, dy) < 4) return;
        drag.activated = true;
      }

      let bestIdx = drag.fromIndex;
      for (let i = 0; i < itemRefs.current.length; i += 1) {
        const el = itemRefs.current[i];
        if (!el || !el.isConnected) continue;
        const rect = el.getBoundingClientRect();
        if (event.clientY >= rect.top && event.clientY <= rect.bottom) {
          bestIdx = i;
          break;
        }
        if (event.clientY > rect.bottom) {
          bestIdx = i;
        }
      }

      overIndexRef.current = bestIdx;
      setState({
        draggingIndex: drag.fromIndex,
        overIndex: bestIdx,
        ghostLeft: event.clientX - drag.grabOffsetX,
        ghostTop: event.clientY - drag.grabOffsetY,
        ghostWidth: drag.width,
        ghostHeight: drag.height,
      });
    };

    const handlePointerUp = () => {
      const drag = activeDragRef.current;
      if (!drag) return;
      const targetIndex = overIndexRef.current;
      if (drag.activated && targetIndex !== null && targetIndex !== drag.fromIndex) {
        onReorderRef.current(drag.fromIndex, targetIndex);
      }
      activeDragRef.current = null;
      overIndexRef.current = null;
      setState(INITIAL_STATE);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, []);

  const startDrag = (index: number, event: ReactPointerEvent<HTMLElement>) => {
    if (event.button !== 0) return;
    const rowEl = itemRefs.current[index] ?? event.currentTarget;
    const rect = rowEl.getBoundingClientRect();
    activeDragRef.current = {
      fromIndex: index,
      startX: event.clientX,
      startY: event.clientY,
      grabOffsetX: event.clientX - rect.left,
      grabOffsetY: event.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      activated: false,
    };
    overIndexRef.current = index;
  };

  return {
    reorderState: state,
    setItemRef,
    startDrag,
  };
}
