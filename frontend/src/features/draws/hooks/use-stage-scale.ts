"use client";

import { useEffect, useState } from "react";

// The scale that fits a width × height stage in the window, kept up to date on resize.
export function useStageScale(width: number, height: number): number {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const fit = () => setScale(Math.min(window.innerWidth / width, window.innerHeight / height));
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [width, height]);

  return scale;
}
