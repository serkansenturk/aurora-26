import { useState } from 'react';
import { artUrl } from '../ui/art';

/**
 * Easter egg on the finale: the landing parachute carries a TED Üniversitesi patch instead of
 * a cargo box. Hover, focus or press it to show a short greeting. Purely cosmetic: it never
 * reads or changes the simulation (rule 5). Sits above the finale card so it can be hovered.
 */
export function TeduChute({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const [pinned, setPinned] = useState(false);

  return (
    <div className={`tedu-chute ${reducedMotion ? 'is-still' : ''} ${pinned ? 'is-open' : ''}`}>
      <button
        type="button"
        className="tedu-chute-btn"
        aria-label="Paraşüt: TED Üniversitesi"
        aria-expanded={pinned}
        onClick={() => setPinned((p) => !p)}
      >
        <svg viewBox="0 0 120 140" className="tedu-chute-svg" aria-hidden="true">
          <path d="M12 52 C14 14, 106 14, 108 52 Q84 44 60 52 Q36 44 12 52 Z" fill="#fef2f2" stroke="#ef4444" strokeWidth="2.5" />
          <path d="M36 48 C40 20, 80 20, 84 48" fill="none" stroke="#ef4444" strokeWidth="3" />
          <line x1="16" y1="52" x2="49" y2="108" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="60" y1="50" x2="60" y2="102" stroke="#cbd5e1" strokeWidth="1.2" />
          <line x1="104" y1="52" x2="71" y2="108" stroke="#cbd5e1" strokeWidth="1.2" />
          <circle cx="60" cy="119" r="17.5" fill="#ffffff" stroke="#fbbf24" strokeWidth="1.8" />
          <image href={artUrl('tedu-patch.png')} x="43" y="102" width="34" height="34" />
        </svg>
      </button>
      <p className="tedu-chute-card" role="status">
        <img src={artUrl('tedu-patch.png')} alt="" width={40} height={40} />
        <span>
          <b className="block text-amber-200">TED Üniversitesi</b>
          Bu görev TEDÜ ekibinden sevgilerle. Mutlu Noeller! 🎄
        </span>
      </p>
    </div>
  );
}
