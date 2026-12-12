export interface CrewVisual {
  accent: string;
  suit: string;
  trim: string;
  skin: string;
  hair: string;
  variant: 0 | 1 | 2 | 3;
}

const CREW_VISUALS: CrewVisual[] = [
  // 0 · Melissa Lewis — cyan headset & starry collar
  { accent: '#38bdf8', suit: '#0e7490', trim: '#7dd3fc', skin: '#f3c6a5', hair: '#3b281c', variant: 0 },
  // 1 · Amelia Brand — warm gold & crimson festive trim
  { accent: '#fbbf24', suit: '#1e3a8a', trim: '#fde68a', skin: '#f1c19f', hair: '#d4a359', variant: 1 },
  // 2 · Joseph Cooper — amber suit & festive holly pin
  { accent: '#fb923c', suit: '#9a3412', trim: '#fdba74', skin: '#f6ceb2', hair: '#eab308', variant: 2 },
  // 3 · Matt Kowalski — emerald suit & snowflake clip
  { accent: '#34d399', suit: '#065f46', trim: '#6ee7b7', skin: '#ecc0a1', hair: '#475569', variant: 3 },
];

export function visualForCrewIndex(index: number): CrewVisual {
  return CREW_VISUALS[index % CREW_VISUALS.length]!;
}

interface Props {
  index: number;
  speaking?: boolean;
  size?: 'md' | 'sm' | 'xs';
}

/**
 * Animated illustrated sci-fi Christmas astronaut portrait for the return-to-Earth
 * speech bubble cards: gentle zero-G bobbing, visor reflection sweep, blinking eyes,
 * talking mouth, and live radio voice equalizer bars.
 */
export function AstronautPortrait({ index, speaking = true, size = 'md' }: Props) {
  const v = visualForCrewIndex(index);
  const dim = size === 'xs' ? 'h-11 w-11' : size === 'sm' ? 'h-16 w-16' : 'h-20 w-20';

  return (
    <div
      className={`voyage-astro-avatar relative shrink-0 ${dim} ${speaking ? 'is-speaking' : ''}`}
      style={{ ['--astro-accent' as string]: v.accent }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 100 100" className="voyage-astro-svg block h-full w-full">
        <defs>
          <radialGradient id={`va-bg-${v.variant}-${size}`} cx="50%" cy="40%" r="62%">
            <stop offset="0%" stopColor={v.accent} stopOpacity="0.38" />
            <stop offset="100%" stopColor="#050b1c" stopOpacity="0.96" />
          </radialGradient>
          <linearGradient id={`va-suit-${v.variant}-${size}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={v.suit} />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id={`va-glass-${v.variant}-${size}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.32" />
            <stop offset="35%" stopColor="#bae6fd" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Circular cosmic badge background */}
        <circle cx="50" cy="50" r="47" fill={`url(#va-bg-${v.variant}-${size})`} stroke={v.accent} strokeWidth="2.4" />

        {/* Subtle space stars inside helmet backdrop */}
        <circle cx="20" cy="24" r="1.4" fill="#fef9c3" opacity="0.8" />
        <circle cx="80" cy="22" r="1.2" fill="#bae6fd" opacity="0.75" />
        <circle cx="84" cy="40" r="1" fill="#ffffff" opacity="0.6" />

        {/* Animated zero-G nodding head & torso group */}
        <g className="astro-float-group" style={{ animationDelay: `${index * 0.45}s` }}>
          {/* Space suit shoulders & illuminated collar ring */}
          <path
            d="M14 96 C18 75, 32 70, 50 70 C68 70, 82 75, 86 96 Z"
            fill={`url(#va-suit-${v.variant}-${size})`}
            stroke={v.trim}
            strokeWidth="2"
          />
          <ellipse cx="50" cy="72" rx="18" ry="4.5" fill="#0f172a" stroke={v.trim} strokeWidth="1.8" />

          {/* Festive suit pin / insignia */}
          {v.variant === 1 && (
            <g stroke="#fde047" strokeWidth="2" fill="none" strokeLinecap="round">
              <path d="M27 83 L31 79 L35 83" />
              <path d="M65 83 L69 79 L73 83" />
            </g>
          )}
          {v.variant === 2 && (
            <g>
              <ellipse cx="66" cy="83" rx="4.2" ry="2" transform="rotate(-25 66 83)" fill="#22c55e" />
              <ellipse cx="72" cy="84" rx="4.2" ry="2" transform="rotate(24 72 84)" fill="#16a34a" />
              <circle cx="69" cy="84" r="2.1" fill="#ef4444" />
            </g>
          )}
          {v.variant === 3 && (
            <polygon
              points="69,77 70.8,81 75,81.4 71.8,84.2 72.8,88.2 69,86 65.2,88.2 66.2,84.2 63,81.4 67.2,81"
              fill="#fde047"
            />
          )}

          {/* Outer clear astronaut helmet */}
          <circle cx="50" cy="46" r="27" fill="rgb(15 23 42 / 0.45)" stroke="#cbd5e1" strokeWidth="2.4" />

          {/* Shoulder-length hair behind the head: Lewis (0) and Brand (1) */}
          {(v.variant === 0 || v.variant === 1) && (
            <path d="M32 42 C29 56, 31 67, 37 70 L63 70 C69 67, 71 56, 68 42 Z" fill={v.hair} />
          )}

          {/* Neck & Head */}
          <rect x="44" y="61" width="12" height="10" rx="4" fill={v.skin} />
          <ellipse cx="50" cy="46" rx="17" ry="18.5" fill={v.skin} />

          {/* Hair styles */}
          {v.variant === 0 && (
            <path d="M33 41 C34 25, 66 25, 67 41 C61 34, 39 34, 33 41 Z" fill={v.hair} />
          )}
          {v.variant === 1 && (
            <path d="M32 42 C32 24, 52 21, 66 29 C69 33, 68 39, 67 42 C60 33, 42 33, 32 42 Z" fill={v.hair} />
          )}
          {v.variant === 2 && (
            <path d="M33 42 C34 25, 66 25, 67 42 C60 33, 42 33, 33 42 Z" fill={v.hair} />
          )}
          {v.variant === 3 && (
            <path d="M33 42 C34 26, 66 26, 67 42 C61 35, 49 32, 42 35 C37 36, 35 38, 33 42 Z" fill={v.hair} />
          )}

          {/* Comms headset on Lewis */}
          {v.variant === 0 && (
            <g>
              <path d="M31 45 C31 24, 69 24, 69 45" fill="none" stroke="#38bdf8" strokeWidth="2.6" />
              <rect x="28" y="40" width="5.5" height="12" rx="2.5" fill="#0f172a" stroke="#7dd3fc" strokeWidth="1.4" />
              <rect x="66.5" y="40" width="5.5" height="12" rx="2.5" fill="#0f172a" stroke="#7dd3fc" strokeWidth="1.4" />
              <path d="M32 51 Q36 59 44 59" fill="none" stroke="#94a3b8" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="44.5" cy="59" r="2" fill="#38bdf8" />
            </g>
          )}

          {/* Friendly eyes with blink animation */}
          <g className="cast-eyes-blink" style={{ animationDelay: `${index * 0.9}s` }}>
            <circle cx="42.5" cy="46.5" r="2.6" fill="#0f172a" />
            <circle cx="57.5" cy="46.5" r="2.6" fill="#0f172a" />
            <circle cx="43.3" cy="45.6" r="1" fill="#ffffff" />
            <circle cx="58.3" cy="45.6" r="1" fill="#ffffff" />
          </g>

          {/* Warm rosy cheeks */}
          <ellipse cx="38" cy="52" rx="3.4" ry="1.8" fill="#fb7185" opacity="0.34" />
          <ellipse cx="62" cy="52" rx="3.4" ry="1.8" fill="#fb7185" opacity="0.34" />

          {/* Animated happy talking mouth */}
          <path
            d="M43 56 Q50 62 57 56"
            fill="none"
            stroke="#7c2d12"
            strokeWidth="2.2"
            strokeLinecap="round"
            className={speaking ? 'cast-mouth-talk' : ''}
            style={{ animationDelay: `${index * 0.18}s` }}
          />

          {/* Helmet glass reflection sheen */}
          <path d="M28 38 A24 24 0 0 1 64 25 A26 26 0 0 0 28 38 Z" fill={`url(#va-glass-${v.variant}-${size})`} />
        </g>
      </svg>

      {speaking && (
        <span className="cast-voice-bars" aria-hidden="true">
          <span />
          <span />
          <span />
        </span>
      )}
    </div>
  );
}
