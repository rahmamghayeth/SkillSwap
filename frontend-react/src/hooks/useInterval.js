import { useEffect, useRef } from "react";

export default function useInterval(callback, delayMs) {
  const callbackRef = useRef(callback);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => {
    if (delayMs === null) return undefined;
    function tick() {
      if (!document.hidden) callbackRef.current();
    }
    function handleVisibility() {
      if (!document.hidden) callbackRef.current();
    }
    const interval = setInterval(tick, delayMs);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [delayMs]);
}
