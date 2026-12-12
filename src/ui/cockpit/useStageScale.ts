import { useEffect, useState } from 'react';

/** The cockpit is laid out on a fixed 16:9 stage and scaled to fit the window. */
export const STAGE_W = 1440;
export const STAGE_H = 810;
/** Below this the stage stops shrinking and the page scrolls, so text stays readable. */
const MIN_SCALE = 0.68;

const fit = () => Math.max(MIN_SCALE, Math.min(window.innerWidth / STAGE_W, window.innerHeight / STAGE_H));

export function useStageScale(): number {
  const [scale, setScale] = useState(() => (typeof window === 'undefined' ? 1 : fit()));
  useEffect(() => {
    const onResize = () => setScale(fit());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return scale;
}
