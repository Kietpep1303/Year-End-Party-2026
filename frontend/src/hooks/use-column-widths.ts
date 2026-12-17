"use client";

import { useCallback, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

const MIN_WIDTH = 80;

// Pixel widths for a resizable table. `startResize(index)` is meant for a handle's onPointerDown.
// Hand `containerRef` to the table's scroll container: the columns are scaled from `initial` to fill
// it, and again whenever its width changes (window resize, sidebar, a vertical scrollbar appearing).
// Once the user drags a column the widths are exactly what they chose, so a drag follows the mouse
// 1:1 and nothing rescales under it.
// With `grow`, the starting widths are the least each column needs. On a wider card, `grow.column` takes
// `grow.share` of the room left over and the others share the rest by their widths; on a narrower one,
// only `grow.column` gives up room (down to the drag minimum, past which every column scales). Pass
// `grow` as a constant (it is a dependency, like `initial`).
export function useColumnWidths(
  initial: readonly number[],
  { grow }: { grow?: { column: number; share: number } } = {}
) {
  const [widths, setWidths] = useState<number[]>([...initial]);
  const resized = useRef(false);

  const containerRef = useCallback(
    (node: HTMLElement | null) => {
      if (!node) return;
      const total = initial.reduce((sum, w) => sum + w, 0);
      const fill = () => {
        if (resized.current) return;
        // clientWidth leaves out the vertical scrollbar, so the table never ends up wider than what is visible.
        const room = node.clientWidth;
        // Fill the card; never squeeze a column below the drag minimum.
        if (room < MIN_WIDTH * initial.length) {
          setWidths([...initial]);
          return;
        }
        if (grow) {
          const extra = room - total;
          const { column, share } = grow;
          if (extra >= 0) {
            const others = total - initial[column];
            const next = initial.map((w, index) =>
              index === column ? w : Math.floor(w + (extra * (1 - share) * w) / others)
            );
            // The grow column takes its share and whatever rounding left, so the table fills the card exactly.
            next[column] += room - next.reduce((sum, w) => sum + w, 0);
            setWidths(next);
            return;
          }
          if (initial[column] + extra >= MIN_WIDTH) {
            setWidths(initial.map((w, index) => (index === column ? w + extra : w)));
            return;
          }
        }
        const scaled = initial.map((w) => Math.floor((w * room) / total));
        // Rounding leaves a few px over; the last column takes them so the table is exactly as wide as the card.
        scaled[scaled.length - 1] += room - scaled.reduce((sum, w) => sum + w, 0);
        setWidths(scaled);
      };
      fill();
      const observer = new ResizeObserver(fill);
      observer.observe(node);
      return () => observer.disconnect();
    },
    [initial, grow]
  );

  const startResize = useCallback(
    (index: number) => (event: ReactPointerEvent) => {
      event.preventDefault();
      event.stopPropagation();
      resized.current = true;
      const startX = event.clientX;
      // The handle sits inside its <th>, whose rendered width is the drag's starting point.
      const startWidth = (event.currentTarget as HTMLElement).parentElement?.offsetWidth ?? MIN_WIDTH;

      const onMove = (move: PointerEvent) => {
        const next = Math.max(MIN_WIDTH, startWidth + move.clientX - startX);
        setWidths((current) => current.map((w, i) => (i === index ? next : w)));
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      };

      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    []
  );

  return { widths, startResize, containerRef };
}
