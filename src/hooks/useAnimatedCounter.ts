import { useState, useEffect, useRef } from "react";

export function useAnimatedCounter(target: number, duration = 900): number {
  const [value, setValue]   = useState(0);
  const prevTarget          = useRef(0);

  useEffect(() => {
    if (target === prevTarget.current) return;
    prevTarget.current = target;

    const start     = performance.now();
    const startVal  = value;

    const step = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased    = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      setValue(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) requestAnimationFrame(step);
    };

    requestAnimationFrame(step);
  }, [target]);

  return value;
}