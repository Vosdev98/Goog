import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Procedural, code-only texture kit. No external files, no APIs.
// Used for surface grain, candy/sand floors, sky gradients, soft sprites.
// ---------------------------------------------------------------------------

type Ctx = CanvasRenderingContext2D;

function makeCanvas(size: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('ProceduralTextures: 2D context unavailable');
  return { canvas, ctx };
}

// Tileable value noise -------------------------------------------------------
function hash2(ix: number, iy: number, period: number, seed: number): number {
  const x = ((ix % period) + period) % period;
  const y = ((iy % period) + period) % period;
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 53.7) * 43758.5453;
  return n - Math.floor(n);
}

const smooth = (t: number): number => t * t * (3 - 2 * t);

function valueNoise(x: number, y: number, period: number, seed: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smooth(x - ix);
  const fy = smooth(y - iy);
  const v00 = hash2(ix, iy, period, seed);
  const v10 = hash2(ix + 1, iy, period, seed);
  const v01 = hash2(ix, iy + 1, period, seed);
  const v11 = hash2(ix + 1, iy + 1, period, seed);
  const top = v00 + (v10 - v00) * fx;
  const bot = v01 + (v11 - v01) * fx;
  return top + (bot - top) * fy;
}

function fbm(x: number, y: number, basePeriod: number, octaves: number, seed: number): number {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    sum += amp * valueNoise(x * freq, y * freq, basePeriod * freq, seed + o * 17);
    norm += amp;
    amp *= 0.5;
    freq *= 2;
  }
  return sum / norm;
}

export interface NoiseOptions {
  size?: number;
  period?: number;
  octaves?: number;
  seed?: number;
  contrast?: number;
  brightness?: number;
  tint?: THREE.ColorRepresentation;
  srgb?: boolean;
}

/** Grayscale (or tinted) fbm noise. Linear by default — good for roughness/bump maps. */
export function makeNoiseTexture(opts: NoiseOptions = {}): THREE.CanvasTexture {
  const size = opts.size ?? 256;
  const period = opts.period ?? 8;
  const octaves = opts.octaves ?? 4;
  const seed = opts.seed ?? 1;
  const contrast = opts.contrast ?? 0.4;
  const brightness = opts.brightness ?? 0;
  const { canvas, ctx } = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const base = new THREE.Color(opts.tint ?? '#ffffff');
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let n = fbm((x / size) * period, (y / size) * period, period, octaves, seed);
      n = (n - 0.5) * (1 + contrast * 3) + 0.5 + brightness;
      n = Math.min(1, Math.max(0, n));
      const i = (y * size + x) * 4;
      img.data[i] = base.r * 255 * n;
      img.data[i + 1] = base.g * 255 * n;
      img.data[i + 2] = base.b * 255 * n;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = opts.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Glossy checker with subtle grain — candy / tile floors. */
export function makeCheckerTexture(
  colorA: THREE.ColorRepresentation,
  colorB: THREE.ColorRepresentation,
  cells = 8,
  size = 512,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(size);
  const step = size / cells;
  const a = new THREE.Color(colorA);
  const b = new THREE.Color(colorB);
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const c = (cx + cy) % 2 === 0 ? a : b;
      ctx.fillStyle = `rgb(${c.r * 255},${c.g * 255},${c.b * 255})`;
      ctx.fillRect(cx * step, cy * step, step, step);
    }
  }
  // soft vignette per-cell sheen
  for (let cy = 0; cy < cells; cy++) {
    for (let cx = 0; cx < cells; cx++) {
      const g = ctx.createRadialGradient(
        cx * step + step * 0.35,
        cy * step + step * 0.3,
        step * 0.05,
        cx * step + step * 0.5,
        cy * step + step * 0.5,
        step * 0.75,
      );
      g.addColorStop(0, 'rgba(255,255,255,0.16)');
      g.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = g;
      ctx.fillRect(cx * step, cy * step, step, step);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Grainy sand/ground albedo for the desert act. */
export function makeSandTexture(size = 512): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(size);
  const img = ctx.createImageData(size, size);
  const light = new THREE.Color('#d9bd86');
  const dark = new THREE.Color('#a8884f');
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const big = fbm((x / size) * 5, (y / size) * 5, 5, 4, 7);
      const fine = fbm((x / size) * 40, (y / size) * 40, 40, 3, 23);
      const t = Math.min(1, Math.max(0, big * 0.75 + fine * 0.35));
      const r = dark.r + (light.r - dark.r) * t;
      const g = dark.g + (light.g - dark.g) * t;
      const b = dark.b + (light.b - dark.b) * t;
      const i = (y * size + x) * 4;
      img.data[i] = r * 255;
      img.data[i + 1] = g * 255;
      img.data[i + 2] = b * 255;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Vertical sky gradient. Map onto a back-side sphere dome. */
export function makeSkyTexture(
  top: THREE.ColorRepresentation,
  mid: THREE.ColorRepresentation,
  bottom: THREE.ColorRepresentation,
  size = 512,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(size);
  const g = ctx.createLinearGradient(0, 0, 0, size);
  g.addColorStop(0, new THREE.Color(top).getStyle());
  g.addColorStop(0.55, new THREE.Color(mid).getStyle());
  g.addColorStop(1, new THREE.Color(bottom).getStyle());
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

/** Soft radial sprite (white core -> transparent). Use for glows & contact shadows. */
export function makeRadialSprite(
  inner = 'rgba(255,255,255,1)',
  outer = 'rgba(255,255,255,0)',
  size = 128,
): THREE.CanvasTexture {
  const { canvas, ctx } = makeCanvas(size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  g.addColorStop(0, inner);
  g.addColorStop(0.55, inner);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
