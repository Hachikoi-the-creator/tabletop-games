import { useLayoutEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

export type DragPoint = { x: number; y: number };

export function useDragDrop(onDrop: (point: DragPoint) => void) {
  const [point, setPoint] = useState<DragPoint | null>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const onDropRef = useRef(onDrop);

  useLayoutEffect(() => {
    onDropRef.current = onDrop;
  });

  const bind = {
    onPointerDown(event: ReactPointerEvent<HTMLElement>) {
      event.currentTarget.setPointerCapture?.(event.pointerId);
      drag.current = { x: event.clientX, y: event.clientY, moved: false };
    },
    onPointerMove(event: ReactPointerEvent<HTMLElement>) {
      const current = drag.current;
      if (!current) return;
      if (
        !current.moved &&
        Math.hypot(event.clientX - current.x, event.clientY - current.y) < 8
      )
        return;
      current.moved = true;
      setPoint({ x: event.clientX, y: event.clientY });
    },
    onPointerUp(event: ReactPointerEvent<HTMLElement>) {
      const moved = drag.current?.moved ?? false;
      drag.current = null;
      setPoint(null);
      if (moved) onDropRef.current({ x: event.clientX, y: event.clientY });
    },
    onPointerCancel() {
      drag.current = null;
      setPoint(null);
    },
  };

  return { point, bind };
}
