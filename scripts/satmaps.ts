/**
 * Authoring tool for the satmap library in content/world/biomes.json.
 *
 * A satmap is a colour lookup ramp in the spirit of Gaea's SatMaps, which are
 * built from satellite imagery. They are not light-to-dark ramps: a ramp
 * runs through a sequence of materials (blue-grey rock, rust, bone-white
 * dust) in any order of brightness, some blending into the next, some cut off
 * hard, sometimes with a thin seam. Inside each material the colour is
 * streaked: many thin bands of slightly different tone, wider ones now and
 * then, and the odd thin dark or bright line.
 *
 * Each satmap_table entry lists its materials in order. A colour starting
 * with "|" begins with a hard cut instead of a blend. The script lays them
 * out with seeded widths and streaks and writes the stops next to them; the
 * stops are plain data, so readers of the content need nothing from here.
 * Run `npm run content:satmaps` after editing materials.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { SatmapDef } from '../src/generator/content/biomes';
import { formatContent } from '../src/generator/content/format';
import { Rng } from '../src/generator/rng';

type Satmap = Pick<SatmapDef, 'materials' | 'streak' | 'stopCount'>;

// --- colour maths (OKLab) ---------------------------------------------------
type Lab = [number, number, number];
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toSrgb = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function hexToLab(hex: string): Lab {
  const [r, g, b] = [1, 3, 5].map((i) => toLin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function labToHex([L, A, B]: Lab): string {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  const rgb = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
  return '#' + rgb.map((c) => Math.round(Math.min(1, Math.max(0, toSrgb(c))) * 255).toString(16).padStart(2, '0')).join('');
}
const mix = (a: Lab, b: Lab, t: number): Lab => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const dist = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/** Minimum OKLab distance between neighbouring stops. */
const MIN_DELTA = 0.05;
/** Maximum OKLab distance between neighbouring stops. */
const MAX_DELTA = 0.09;
/** Pulls c toward prev until they are at most max apart. */
function limit(prev: Lab, c: Lab, max: number): Lab {
  const d = dist(prev, c);
  return d <= max ? c : mix(prev, c, max / d);
}
/** The colour as it will be written: clipped to sRGB and rounded. */
const realize = (c: Lab): Lab => hexToLab(labToHex(c));
/**
 * Moves c away from prev until they are at least min apart once written as
 * sRGB: along their difference, against it, or in lightness; the first that
 * works, else the best.
 */
function separate(prev: Lab, c: Lab, min: number, sign: number): Lab {
  if (dist(prev, realize(c)) >= min) return c;
  const d = dist(prev, c);
  const dir: Lab = d > 1e-6 ? [(c[0] - prev[0]) / d, (c[1] - prev[1]) / d, (c[2] - prev[2]) / d] : [sign, 0, 0];
  const dirs: Lab[] = [dir, [-dir[0], -dir[1], -dir[2]], [sign, 0, 0], [-sign, 0, 0]];
  let best = c;
  let bestD = 0;
  for (const k of [1, 1.3]) {
    for (const v of dirs) {
      const out: Lab = [prev[0] + v[0] * min * k, prev[1] + v[1] * min * k, prev[2] + v[2] * min * k];
      const got = dist(prev, realize(out));
      if (got >= min) return out;
      if (got > bestD) { bestD = got; best = out; }
    }
  }
  return best;
}
const smooth = (t: number) => t * t * (3 - 2 * t);

type Stop = { at: number; color: string };

function build(name: string, map: Satmap): Stop[] {
  const rng = new Rng(`satmap:${name}`);
  const segs = map.materials.map((s) => ({ hard: s.startsWith('|'), color: hexToLab(s.replace('|', '')) }));
  const streak = (map.streak ?? 0.07) * 0.8;
  const target = map.stopCount ?? 140;

  // Segment boundaries: a few broad materials dominate, the rest are narrow bands.
  const widths = segs.map(() => 0.4 + rng.next() ** 2.5 * 1.6);
  const sum = widths.reduce((a, b) => a + b, 0);
  const starts = [0];
  for (const w of widths) starts.push(starts[starts.length - 1] + w / sum);

  const raw: { x: number; c: Lab }[] = [];
  const centre = (i: number) => (starts[i] + starts[i + 1]) / 2;
  const colorAt = (x: number, i: number): Lab => {
    const j = x < centre(i) ? i - 1 : i;
    if (j < 0 || j + 1 >= segs.length || segs[j + 1].hard) return segs[i].color;
    return mix(segs[j].color, segs[j + 1].color, smooth((x - centre(j)) / (centre(j + 1) - centre(j))));
  };
  segs.forEach((seg, i) => {
    const [a, b] = [starts[i], starts[i + 1]];
    const next = segs[i + 1];
    const r = rng.fork(`seg:${i}`);
    // Thin seam at some hard cuts.
    if (seg.hard && i > 0 && r.chance(0.4)) {
      const seam: Lab = [seg.color[0] * r.float(0.35, 0.6), seg.color[1] * 0.5, seg.color[2] * 0.5];
      raw.push({ x: a, c: seam }, { x: a + 0.003, c: seam });
    }
    let drift = 0;
    let x = a + (seg.hard && i > 0 ? 0.004 : 0);
    while (x < b) {
      // Material colours sit at segment centres and blend smoothly between them, so no stretch stays flat.
      let c = colorAt(x, i);
      drift = drift * 0.7 + r.normal(0, streak * 0.6);
      let light = 1 + drift + r.normal(0, streak);
      c = [c[0] * light, c[1] * (1 + r.normal(0, 0.12)) + r.normal(0, 0.004), c[2] * (1 + r.normal(0, 0.12)) + r.normal(0, 0.004)];
      // Neighbouring stops must differ visibly: push away from the previous one if too close.
      const prev = raw.length && !(seg.hard && raw[raw.length - 1].x < a + 0.01) ? raw[raw.length - 1].c : undefined;
      if (prev) c = limit(prev, separate(realize(prev), c, MIN_DELTA, r.chance(0.5) ? 1 : -1), MAX_DELTA);
      raw.push({ x, c });
      // Evenly spread stops: spacing varies by at most a factor of three.
      x += (4 / target) * r.float(0.5, 1.5);
    }
    // The last stop sits right at a hard cut, so the colour holds up to it.
    if (next?.hard) raw[raw.length - 1].x = b - 0.001;
  });

  // Stops at 3-decimal positions, strictly increasing, from exactly 0 to 1.
  const out: Stop[] = [];
  for (const { x, c } of raw) {
    const at = Math.round(Math.min(1, x) * 1000) / 1000;
    if (out.length && at <= out[out.length - 1].at) continue;
    if (at > 0.999) break;
    out.push({ at, color: labToHex(c) });
  }
  out[0].at = 0;
  out[out.length - 1].at = 1;
  return out;
}

const path = resolve(import.meta.dirname, '../content/world/biomes.json');
const json = JSON.parse(readFileSync(path, 'utf8'));
const table: Record<string, SatmapDef> = json.satmap_table;
for (const [k, m] of Object.entries(table)) m.stops = build(k, m);
writeFileSync(path, formatContent(json));
const counts = Object.values(table).map((m) => m.stops.length);
console.log(`Wrote ${counts.length} satmaps (${Math.min(...counts)}-${Math.max(...counts)} stops) to ${path}`);
