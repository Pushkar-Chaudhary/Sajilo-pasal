import { useEffect, useRef } from 'react';

export const STEPS = [['CONFIRMED', 'Confirmed'], ['PROCESSING', 'Being prepared'], ['SHIPPED', 'On its way'], ['DELIVERED', 'Delivered']];
export const stepIndex = (status) => STEPS.findIndex(([value]) => value === status);
export const isFinal = (status) => ['DELIVERED', 'CANCELLED'].includes(status);

// Re-runs the task while the page is visible, and right away when someone comes back to it.
export function useRefresh(task, active, every = 20_000) {
  const latest = useRef(task);
  useEffect(() => { latest.current = task; });
  useEffect(() => {
    if (!active) return undefined;
    const run = () => { if (!document.hidden) latest.current(); };
    const timer = window.setInterval(run, every);
    document.addEventListener('visibilitychange', run);
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', run); };
  }, [active, every]);
}
