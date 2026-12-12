import { useEffect, useRef } from 'react';

// Procedural Earth seen from orbit, drawn on a canvas (decorative, aria-hidden).
// 1. Build an equirectangular planet texture once from seeded noise: oceans, continents,
//    deserts, mountains, ice caps, clouds and city lights.
// 2. Project it onto a sphere lit from the upper left; the night side shows city lights.
// 3. Rotate slowly by shifting the longitude (no rotation with reduced motion).
// Deterministic: no Math.random, so every visit sees the same planet.

const TW = 2048;
const TH = 1024;
/** CSS size of the cockpit .earth element (cockpit.css). */
const EARTH_CSS = 1560;
/** Canvas resolution follows the screen (stage scale × device pixels), capped for speed. */
const N_MIN = 800;
const N_MAX = 1400;
/** Only the top ~quarter of the globe is ever inside the window, even when the launch zooms in. */
const ROWS_PART = 0.24;
/** The right part of the globe is past the stage edge (the .earth element starts at x=220). */
const COLS_PART = 0.8;

function horizonSize(): number {
  if (typeof window === 'undefined') return N_MIN;
  const stageScale = Math.min(window.innerWidth / 1440, window.innerHeight / 810);
  const px = EARTH_CSS * stageScale * (window.devicePixelRatio || 1);
  // round to a multiple of 100 so a few sizes share one cached projection
  return Math.max(N_MIN, Math.min(N_MAX, Math.round(px / 100) * 100));
}

const fract = (x: number) => x - Math.floor(x);
/** Integer hash → 0–1 (much faster than the sin trick, needed for the 2K texture). */
function hash(x: number, y: number, s: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoothstep = (a: number, b: number, x: number) => smooth(clamp01((x - a) / (b - a)));

/** Value noise, periodic in x with period `px` lattice cells (no seam at the date line). */
function noise(x: number, y: number, px: number, s: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const a = ((x0 % px) + px) % px;
  const b = (a + 1) % px;
  const v00 = hash(a, y0, s);
  const v10 = hash(b, y0, s);
  const v01 = hash(a, y0 + 1, s);
  const v11 = hash(b, y0 + 1, s);
  return v00 + (v10 - v00) * fx + (v01 - v00) * fy + (v00 - v10 - v01 + v11) * fx * fy;
}

function fbm(u: number, v: number, base: number, octaves: number, s: number): number {
  let sum = 0;
  let amp = 0.5;
  let f = base;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * noise(u * f, v * f, f, s + o * 13);
    norm += amp;
    amp *= 0.5;
    f *= 2;
  }
  return sum / norm;
}

const mix = (a: number[], b: number[], t: number) => [a[0]! + (b[0]! - a[0]!) * t, a[1]! + (b[1]! - a[1]!) * t, a[2]! + (b[2]! - a[2]!) * t];

const DEEP = [8, 30, 72];
const SHALLOW = [28, 96, 150];
const COAST = [62, 140, 170];
const GREEN = [52, 96, 48];
const FOREST = [30, 70, 38];
const DESERT = [176, 150, 98];
const ROCK = [112, 98, 82];
const ICE = [232, 240, 248];

interface Texture {
  color: Uint8ClampedArray; // rgb
  cloud: Float32Array; // 0–1
  lights: Float32Array; // 0–1
}

function emptyTexture(): Texture {
  return { color: new Uint8ClampedArray(TW * TH * 3), cloud: new Float32Array(TW * TH), lights: new Float32Array(TW * TH) };
}

function buildRows(tex: Texture, y0: number, y1: number): void {
  const { color, cloud, lights } = tex;
  for (let y = y0; y < y1; y++) {
    const v = y / TH;
    const lat = (0.5 - v) * 180;
    const alat = Math.abs(lat);
    for (let x = 0; x < TW; x++) {
      const u = x / TW;
      const i = y * TW + x;
      // domain warp gives continents ragged, Earth-like coasts
      const wx = fbm(u, v, 3, 3, 91) - 0.5;
      const h = fbm(u + wx * 0.12, v + wx * 0.08, 3, 8, 7) - 0.04 * Math.cos((lat * Math.PI) / 90);
      const sea = 0.5;
      let c: number[];
      if (h < sea) {
        const d = clamp01((sea - h) / 0.12);
        c = d < 0.15 ? mix(COAST, SHALLOW, d / 0.15) : mix(SHALLOW, DEEP, (d - 0.15) / 0.85);
      } else {
        const e = h - sea;
        const moist = fbm(u, v, 5, 4, 33);
        const dryBelt = smoothstep(42, 18, Math.abs(alat - 24)) * smoothstep(0.55, 0.38, moist);
        c = mix(GREEN, FOREST, smoothstep(0.45, 0.65, moist));
        c = mix(c, DESERT, dryBelt);
        c = mix(c, ROCK, smoothstep(0.08, 0.16, e));
        c = mix(c, ICE, smoothstep(0.17, 0.22, e));
        // city lights: clustered, mostly in temperate, wetter land near coasts
        const cluster = fbm(u, v, 24, 2, 57);
        const near = smoothstep(0.1, 0.0, e);
        lights[i] = alat < 62 ? smoothstep(0.62, 0.8, cluster) * (0.4 + near) * (hash(x, y, 3) > 0.55 ? 1 : 0.25) : 0;
      }
      const ice = smoothstep(66, 74, alat + (fbm(u, v, 8, 3, 21) - 0.5) * 16);
      c = mix(c, ICE, ice);
      const o = i * 3;
      color[o] = c[0]!;
      color[o + 1] = c[1]!;
      color[o + 2] = c[2]!;
      // clouds: stretched along latitude, a few big storm swirls
      const cw = fbm(u * 1 + fbm(u, v, 4, 2, 71) * 0.08, v * 2.2, 6, 6, 101);
      cloud[i] = smoothstep(0.54, 0.74, cw) * 0.88;
    }
  }
}

/** The 2K texture takes ~1 s to build, so it is built in small slices that yield to the
 *  browser (while the intro screen is up), never in one long frame-blocking task. */
let texPromise: Promise<Texture> | null = null;
function loadTexture(): Promise<Texture> {
  texPromise ??= new Promise((resolve) => {
    const tex = emptyTexture();
    const SLICE = 24;
    let y = 0;
    const step = () => {
      const end = Math.min(TH, y + SLICE);
      buildRows(tex, y, end);
      y = end;
      if (y < TH) window.setTimeout(step, 0);
      else resolve(tex);
    };
    step();
  });
  return texPromise;
}

interface Projection {
  idx: Int32Array; // canvas pixel index, or -1 outside the disc
  ty: Int32Array; // texture row
  lon: Float32Array; // base longitude 0–1
  day: Float32Array; // 0 night … 1 full day
  limb: Float32Array; // atmosphere strength near the edge
}

function buildProjection(size: number, rows: number, cols = size): Projection {
  const count = size * rows;
  const p: Projection = {
    idx: new Int32Array(count).fill(-1),
    ty: new Int32Array(count),
    lon: new Float32Array(count),
    day: new Float32Array(count),
    limb: new Float32Array(count),
  };
  const tilt = (-18 * Math.PI) / 180;
  const ct = Math.cos(tilt);
  const st = Math.sin(tilt);
  // Sun from the upper left and slightly behind the viewer.
  const L = [-0.62, -0.48, 0.62];
  const ln = Math.hypot(L[0]!, L[1]!, L[2]!);
  const c = size / 2;
  let k = 0;
  for (let py = 0; py < rows; py++) {
    for (let px = 0; px < size; px++, k++) {
      if (px >= cols) continue;
      const nx = (px + 0.5 - c) / c;
      const ny = (py + 0.5 - c) / c;
      const rr = nx * nx + ny * ny;
      if (rr >= 1) continue;
      const z = Math.sqrt(1 - rr);
      const x = nx * ct - ny * st;
      const y = nx * st + ny * ct;
      const lat = Math.asin(-y);
      const lon = Math.atan2(x, z);
      p.idx[k] = py * size + px;
      p.ty[k] = Math.min(TH - 1, Math.max(0, Math.floor((0.5 - lat / Math.PI) * TH)));
      p.lon[k] = lon / (2 * Math.PI) + 0.5;
      const lambert = (nx * L[0]! + ny * L[1]! + z * L[2]!) / ln;
      p.day[k] = smoothstep(-0.12, 0.35, lambert);
      p.limb[k] = Math.pow(1 - z, 2.4);
    }
  }
  return p;
}

const FULL_N = 420;
const horizonProj = new Map<number, Projection>();
let fullProj: Projection | null = null;

function draw(ctx: CanvasRenderingContext2D, img: ImageData, tex: Texture, proj: Projection, spin: number, cloudSpin: number) {
  const out = img.data;
  const count = proj.idx.length;
  for (let k = 0; k < count; k++) {
    const pi = proj.idx[k]!;
    if (pi < 0) continue;
    const ty = proj.ty[k]!;
    const tx = Math.floor(fract(proj.lon[k]! + spin) * TW);
    const ti = ty * TW + tx;
    const cx = Math.floor(fract(proj.lon[k]! + cloudSpin) * TW);
    const cl = tex.cloud[ty * TW + cx]!;
    const day = proj.day[k]!;
    const limb = proj.limb[k]!;
    const light = 0.06 + 1.08 * day;
    let r = tex.color[ti * 3]! * light;
    let g = tex.color[ti * 3 + 1]! * light;
    let b = tex.color[ti * 3 + 2]! * light;
    // clouds catch the sunlight
    const cs = 235 * (0.1 + 0.95 * day);
    r += (cs - r) * cl;
    g += (cs - g) * cl;
    b += (cs + 8 - b) * cl;
    // city lights on the night side, dimmed by clouds
    const night = (1 - day) * (1 - cl * 0.8);
    const lt = tex.lights[ti]! * night * 255;
    r += lt;
    g += lt * 0.78;
    b += lt * 0.38;
    // atmosphere: blue haze toward the edge, stronger on the day side
    const atm = limb * (0.2 + 0.7 * day);
    r += (110 - r) * atm * 0.55;
    g += (175 - g) * atm * 0.6;
    b += (255 - b) * atm * 0.75;
    const o = pi * 4;
    out[o] = r;
    out[o + 1] = g;
    out[o + 2] = b;
    out[o + 3] = 255;
  }
  // Only the rows that are ever drawn (the horizon view never shows the lower globe).
  ctx.putImageData(img, 0, 0, 0, 0, img.width, Math.ceil(proj.idx.length / img.width));
}

/** One revolution in ms (sped up for the game; the real Earth seen from orbit moves ~4°/min). */
const SPIN_MS = 240_000;

export function EarthCanvas({
  reducedMotion = false,
  fullGlobe = false,
  spinMs = SPIN_MS,
}: {
  reducedMotion?: boolean;
  fullGlobe?: boolean;
  spinMs?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const size = fullGlobe ? FULL_N : horizonSize();

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const proj = fullGlobe
      ? (fullProj ??= buildProjection(FULL_N, FULL_N))
      : (horizonProj.get(size) ??
        horizonProj.set(size, buildProjection(size, Math.round(size * ROWS_PART), Math.round(size * COLS_PART))).get(size)!);
    const img = ctx.createImageData(size, size);
    const start = fullGlobe ? 0.32 : 0.18;
    let id = 0;
    let cancelled = false;
    void loadTexture().then((tex) => {
      if (cancelled) return;
      draw(ctx, img, tex, proj, start, start + 0.05);
      if (reducedMotion) return;
      let last = 0;
      const t0 = performance.now();
      const stepMs = fullGlobe ? 60 : 100;
      const tick = (now: number) => {
        if (now - last > stepMs) {
          last = now;
          const t = (now - t0) / spinMs;
          draw(ctx, img, tex, proj, start + t, start + 0.05 + t * 1.25);
        }
        id = requestAnimationFrame(tick);
      };
      id = requestAnimationFrame(tick);
    });
    return () => {
      cancelled = true;
      cancelAnimationFrame(id);
    };
  }, [reducedMotion, fullGlobe, size, spinMs]);

  return <canvas ref={ref} width={size} height={size} className="earth-canvas" aria-hidden="true" />;
}
