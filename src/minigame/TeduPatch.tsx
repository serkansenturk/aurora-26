import { useEffect, useState } from 'react';
import { artUrl } from '../ui/art';

/**
 * Easter egg: a faded TED Üniversitesi mission patch stuck on the hull above the
 * crew list, between the upper-right and right windows. It brightens on hover/focus;
 * pressing it shows a short
 * greeting. Purely cosmetic: it never reads or changes the simulation (rule 5).
 */
export function TeduPatch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => setOpen(false), 5000);
    return () => window.clearTimeout(t);
  }, [open]);

  return (
    <div className="absolute" style={{ left: 1226, top: 118, zIndex: 5 }}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Görev arması"
        title="Görev arması"
        className="tedu-patch block rounded-full"
      >
        <img src={artUrl('tedu-patch.png')} alt="" width={30} height={30} draggable={false} />
      </button>
      <p aria-live="polite" className="pointer-events-none absolute left-1/2 top-10 w-60 -translate-x-1/2">
        {open && (
          <span className="tedu-card flex items-center gap-2 rounded-lg border border-amber-300/50 px-3 py-2 text-xs text-amber-50">
            <img src={artUrl('tedu-patch.png')} alt="" width={36} height={36} />
            <span>
              <b className="block text-amber-200">TED Üniversitesi</b>
              Bu görev TEDÜ ekibinden sevgilerle. Mutlu Noeller! 🎄
            </span>
          </span>
        )}
      </p>
    </div>
  );
}
