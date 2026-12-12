import type { ReactNode } from 'react';

/** The windscreen: starry sky, a moving neon wireframe ground, wireframe ridges and the canopy frame. HUD goes on top. */
export function CockpitWindow({ children }: { children: ReactNode }) {
  return (
    <div className="cp-window relative overflow-hidden">
      <div className="cp-sky absolute inset-0" aria-hidden="true" />
      <svg className="cp-ridges absolute inset-x-0 bottom-[38%] h-[22%] w-full" viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points="0,95 40,60 80,72 130,30 175,58 220,40 270,70 320,52 380,90" />
        <polyline points="0,95 60,80 130,30 200,82 270,70 330,88" />
        <polyline points="620,90 680,55 720,68 770,25 820,50 870,35 920,62 1000,45" />
        <polyline points="680,95 770,25 850,85 920,62 1000,90" />
        <line x1="0" y1="99" x2="1000" y2="99" />
      </svg>
      <div className="cp-horizon absolute inset-x-0" aria-hidden="true" />
      <div className="cp-ground absolute inset-x-0 bottom-0" aria-hidden="true">
        <div className="cp-plane" />
      </div>
      {/* canopy frame */}
      <svg className="absolute inset-0 h-full w-full" viewBox="0 0 1000 340" preserveAspectRatio="none" aria-hidden="true">
        <g className="cp-frame">
          <path d="M0 0 H1000 V26 Q500 64 0 26 Z" className="cp-frame-fill" />
          <path d="M0 110 L330 36" />
          <path d="M1000 110 L670 36" />
          <path d="M300 340 C300 150 360 92 500 88 C640 92 700 150 700 340" />
          <path d="M372 340 C372 196 420 164 500 160 C580 164 628 196 628 340" className="cp-frame-thin" />
          <path d="M140 340 L170 150" />
          <path d="M860 340 L830 150" />
        </g>
      </svg>
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
