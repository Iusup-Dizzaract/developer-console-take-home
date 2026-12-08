import { useCallback, useEffect, useRef, useState } from "react";

/** A flag that switches itself off after `ms`. For "Copied" style feedback. */
export function useResetAfter(ms: number): [boolean, () => void] {
  const [active, setActive] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const trigger = useCallback(() => {
    setActive(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setActive(false), ms);
  }, [ms]);

  return [active, trigger];
}
