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
 * Each entry below lists its materials in order. A colour starting with "|"
 * begins with a hard cut instead of a blend. The script lays them out with
 * seeded widths and streaks and writes the stops into the content; the output
 * is plain data, so readers of the content need nothing from here.
 * Run `npm run content:satmaps` after editing.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatContent } from '../src/generator/content/format';
import { Rng } from '../src/generator/rng';

interface Satmap {
  /** Materials in order; "|#rrggbb" starts that material with a hard cut. */
  segments: string[];
  /** Lightness variation between streaks (default 0.07). */
  streak?: number;
  /** Approximate number of stops (default 140). */
  stops?: number;
}

const SATMAPS: Record<string, Satmap> = {
  // Water
  deep_ocean: { segments: ['#020a1c', '#071733', '#0b2547', '#06142c', '#0e3157', '#12406c', '#0a2747', '#1a4f7d', '#123b63', '#20598a'], streak: 0.05 },
  shallow_water: { segments: ['#0b3a55', '#11607a', '#1a8591', '#0f5672', '#2a9c98', '#5fb9a6', '|#c9b98a', '#8fcdb8', '#3aa59c', '#a9d9c2'], streak: 0.05 },
  reef_lagoon: { segments: ['#0a4a63', '#1898a0', '#0d6f86', '#3bb8ad', '|#e8dcb0', '#7fd3c0', '#c4ead6', '#4a8a6a', '#2aa8a8', '#efe6c8'] },
  // Sand, soil and vegetation
  beach_sand: { segments: ['#6f6a5a', '#8b7350', '#cdb688', '#b29a6c', '|#5c4a33', '#e0cfa4', '#efe4c6', '#a89272', '#f8f3e3', '#d4c09a'] },
  temperate_meadow: { segments: ['#1d2b13', '#435c24', '#2f441c', '#748a3e', '|#6b5a3a', '#5a7330', '#a9b46c', '#3a4a2a', '#8f9f52', '#c2c48c', '#55663a'] },
  green_plain: { segments: ['#3a5520', '#668436', '#4f6d2a', '#98ad59', '#7a6a44', '#7f9a45', '#cdd497', '#56603a', '#b3c174', '#8aa04c'] },
  rainforest_canopy: { segments: ['#071a0b', '#1d4b1e', '#0d2a12', '#356d2d', '#143a18', '|#5a4a2a', '#285c25', '#467e37', '#0f2414', '#2f6b2a'], streak: 0.09 },
  boreal_floor: { segments: ['#121b13', '#2a3826', '#4d573e', '#1d2a1d', '#646a50', '|#b8b8aa', '#9a9a86', '#3a4731', '#7e7f66', '#2a3a3a', '#5a6048'] },
  savanna_gold: { segments: ['#6b4d22', '#c49b4e', '#ad823c', '#5a6a2a', '#d6b268', '|#7a3a22', '#8d672e', '#efdcae', '#e4c98a', '#4a3518', '#c9a24e'] },
  steppe_sage: { segments: ['#525036', '#9b986f', '#6b6847', '#c8c4a2', '|#4a5a3a', '#83815a', '#dcd9c0', '#a89a7a', '#b2ae87', '#6a5a3a'] },
  desert_sand: { segments: ['#7d5229', '#bd8746', '#a06c36', '#e1bb7a', '|#4a2e22', '#d2a25c', '#f5e3c0', '#ecd09c', '#8a4a2a', '#c18e52', '#e8c48c'] },
  dune_sea: { segments: ['#8f4f22', '#c97f3a', '#b0662c', '#e9b266', '#dc994e', '|#5a2e1a', '#f2c985', '#a0582a', '#f8dfae', '#d18d4a'], streak: 0.06 },
  salt_crust: { segments: ['#5a564c', '#9d988b', '#d2cec3', '|#fbfaf6', '#e5e2da', '#6a8a9a', '#bab5a8', '#f2f0ea', '#c8b48a', '#7c776b', '#eceae2'] },
  tundra_moss: { segments: ['#2a2c22', '#505342', '#3c3f31', '#7b7c6b', '|#6a4a3a', '#656756', '#aaa998', '#3a4a4a', '#929280', '|#d8dde2', '#c4c4b6'] },
  highland_heath: { segments: ['#241f17', '#4a3d2a', '#352d20', '#756244', '#4a3a4a', '#5f4f36', '#a28c6c', '|#8a8a82', '#8b7656', '#5a6a3a', '#bba585'] },
  alpine_scree: { segments: ['#3e3b37', '#6d6862', '#55514c', '#a19c96', '#4a5a3a', '#86807a', '|#2a2826', '#c1c0bf', '#e0e4e8', '#9a948e', '#f8fafc'] },
  wetland_marsh: { segments: ['#121a12', '#283a22', '#1a2a32', '#465a36', '#364a2c', '|#3a4a52', '#5a6c42', '#8b9266', '#1c2a1a', '#717e52', '#7a6a42'], streak: 0.09 },
  snow_ice: { segments: ['#6f8aa6', '#acc0d4', '#8ea6bf', '#dae4ee', '|#9aa6b0', '#c6d5e3', '#f5f8fb', '#b8c8d8', '#ffffff', '#e9f0f6'], streak: 0.03 },
  // Rock and cliffs
  granite_cliff: { segments: ['#2f2c2a', '#58534f', '#433f3c', '#857e78', '|#1e1c1b', '#6e6863', '#b6aea7', '#5a4a42', '#9d958e', '#3a3a3e', '#d0c9c3', '#7a6a5a'], streak: 0.09 },
  sandstone_cliff: { segments: ['#552c1a', '#8e5230', '#723e24', '#be8050', '|#3a1e12', '#a8683e', '#e0b386', '#c8a888', '#d09968', '#4a3a32', '#ecccaa', '#b0703f'], streak: 0.08 },
  limestone_cliff: { segments: ['#3e3a33', '#89837a', '#6f6a61', '#b9b4aa', '|#56514a', '#cfcac1', '#e2ded6', '#8a7a6a', '#a29c92', '#6a6a5a', '#d8d2c6'] },
  mossy_rock: { segments: ['#161c14', '#44493a', '#232c1f', '#6a6c5c', '#3a5a2a', '#565a4a', '|#959686', '#33392c', '#7f8070', '#5a6a3a', '#2a3324'], streak: 0.09 },
  red_badlands: { segments: ['#561e12', '#a74a2e', '#72291a', '#cf7a54', '|#d8c8a8', '#8d3822', '#e9b68e', '#bd603e', '#5a3a2a', '#dd986e', '#3a140c', '#8a6a4a'], streak: 0.08 },
  glacier_ice: { segments: ['#1f3e58', '#5a89a8', '#2e5675', '#95bbd3', '|#4a5258', '#76a2bf', '#d6e7f2', '#426f8f', '#f2f8fc', '#b6d2e4', '#8a9aa8'], streak: 0.05 },
  dark_basalt: { segments: ['#0b0b0b', '#2a2724', '#141312', '#45403b', '|#4a4a52', '#1e1c1a', '#37332f', '#3a2a22', '#55504a', '#0e0d0d'], streak: 0.08 },
  volcanic_lava: { segments: ['#0a0908', '#2f2723', '#161312', '#4a4038', '|#7a2c14', '#221d1a', '#3e322b', '#b23c12', '|#0e0c0b', '#e5641a', '#552e1e', '#ffb347', '#2a1a14'], streak: 0.08 },
  ash_grey: { segments: ['#211f1e', '#46433f', '#33302e', '#6f6a65', '|#3a2a22', '#5a5652', '#9d9790', '#86807a', '#b5afa7', '#5a5a52', '#2e2b29'] },
  cavern_dark: { segments: ['#060505', '#171412', '#0e0c0b', '#2c2723', '|#2a3a3a', '#211d1a', '#463e37', '#38322c', '#4a3a2a', '#0f0d0c'], streak: 0.05 },
  storm_slate: { segments: ['#12161b', '#333d48', '#1c2229', '#505d6b', '|#3a4a5a', '#272f38', '#768592', '#414c59', '#5a5a4a', '#62707e', '#1a1f25'] },
  // Strange worlds
  crystal_glow: { segments: ['#140f2a', '#40307d', '#211843', '#6a55b6', '|#3a6a8a', '#53409b', '#c8b6ef', '#8a4aa0', '#a690df', '|#e0f0ff', '#8670cc', '#ebe2fb'], streak: 0.08 },
  crystal_rock: { segments: ['#0f0d1a', '#332c5c', '#1a1630', '#534a88', '|#2a4a5a', '#262046', '#7d76b4', '#423a72', '#5a3a6a', '#665e9e', '#14111f'], streak: 0.08 },
  fungal_spore: { segments: ['#1a0e1c', '#50264c', '#2a142c', '#7a406c', '|#e8d8a8', '#64325c', '#c288a8', '#5a6a3a', '#a96a92', '#3a2a4a', '#dcaabe', '#91527e'], streak: 0.08 },
  spore_rock: { segments: ['#171215', '#41353c', '#241c21', '#62545b', '|#4a2a3a', '#32282e', '#897a80', '#51444b', '#5a5a4a', '#75666d', '#1e181b'] },
  toxic_bloom: { segments: ['#10160a', '#374a16', '#1b250e', '#5d771e', '|#6a4a1a', '#495f1a', '#acc23a', '#2a3a3a', '#8ea82a', '|#e8e85a', '#748f22', '#cfdd58'], streak: 0.08 },
  toxic_rock: { segments: ['#15150c', '#3f3f1f', '#222212', '#61602f', '|#4a3a1a', '#303018', '#898746', '#4f4f26', '#5a6a2a', '#74733a', '#1b1b10'] },
  glass_shimmer: { segments: ['#162021', '#4a5f58', '#22302f', '#82988f', '|#d8c8a8', '#647a72', '#e2f0ea', '#2a3a5a', '#c4d6ce', '|#fbfffd', '#a2b6ad', '#5a4a3a'], streak: 0.08 },
  obsidian_glass: { segments: ['#050508', '#1f1f2d', '#0c0c13', '#37374c', '|#3a2a3a', '#15151f', '#575772', '#2a2a3c', '#6b6b88', '#46465e', '#08080c'], streak: 0.08 },
  sky_isle: { segments: ['#1f3020', '#53703f', '#2e4529', '#839d5f', '|#6a5a42', '#6a874d', '#d9e2b8', '#8a8a82', '#bccb94', '|#e8eef2', '#9fb476', '#3f5a33'] },
  flesh_tone: { segments: ['#240a0d', '#6b2425', '#3a1115', '#9c463d', '|#d8b8a0', '#843330', '#da9680', '#3a1a2a', '#c87866', '#5a3a4a', '#e9b49e', '#b35d4f'], streak: 0.08 },
  sinew: { segments: ['#17070a', '#46191c', '#250c10', '#6b2d2d', '|#a86a5a', '#351216', '#934a44', '#582224', '#4a2a32', '#7f3a38', '#1e090c'] },
  machine_rust: { segments: ['#121315', '#3b3b3d', '#1e2023', '#5f5346', '|#9a9aa2', '#2b2d31', '#8d6236', '#4a5a62', '#c4884a', '|#121315', '#755a3e', '#a87038', '#2a3a3a'], streak: 0.09 },
  steel_plate: { segments: ['#0f1012', '#33373c', '#1a1c1f', '#50565d', '|#5a4a3a', '#26292d', '#747a82', '#41464c', '#a0a6ae', '|#3a4a5a', '#898f97', '#61676f'], streak: 0.06 },
  urban_concrete: { segments: ['#18191b', '#43464a', '#25272a', '#66696d', '|#3a4a32', '#33363a', '#8f9296', '#54575b', '#bfc1c4', '|#2a2c34', '#a6a9ad', '#7a7d81', '#6a5a4a'], streak: 0.08 },
  shard_iridescent: { segments: ['#10132a', '#333d70', '#1a1f40', '#55649f', '|#e8f0d8', '#434f88', '#a4b1d6', '#6a3a7a', '#8596c6', '|#3a7a8a', '#c7c8e6', '#e6d8f2', '#262d58'], streak: 0.08 },
};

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
const smooth = (t: number) => t * t * (3 - 2 * t);

type Stop = { at: number; color: string };

function build(name: string, map: Satmap): Stop[] {
  const rng = new Rng(`satmap:${name}`);
  const segs = map.segments.map((s) => ({ hard: s.startsWith('|'), color: hexToLab(s.replace('|', '')) }));
  const streak = (map.streak ?? 0.07) * 0.8;
  const target = map.stops ?? 140;

  // Segment boundaries: a few broad materials dominate, the rest are narrow bands.
  const widths = segs.map(() => 0.12 + rng.next() ** 2.5 * 2.2);
  const sum = widths.reduce((a, b) => a + b, 0);
  const starts = [0];
  for (const w of widths) starts.push(starts[starts.length - 1] + w / sum);

  const raw: { x: number; c: Lab }[] = [];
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
      const t = (x - a) / (b - a);
      // Blend into the next material over the last stretch, unless it starts with a hard cut.
      let c = next && !next.hard && t > 0.55 ? mix(seg.color, next.color, smooth((t - 0.55) / 0.45)) : seg.color;
      drift = drift * 0.7 + r.normal(0, streak * 0.6);
      let light = 1 + drift + r.normal(0, streak);
      // The odd thin line of something much darker or brighter.
      if (r.chance(0.035)) light *= r.pick([0.6, 0.75, 1.15, 1.25]);
      c = [c[0] * light, c[1] * (1 + r.normal(0, 0.12)) + r.normal(0, 0.004), c[2] * (1 + r.normal(0, 0.12)) + r.normal(0, 0.004)];
      raw.push({ x, c });
      // Mostly thin streaks, some wide ones.
      x += Math.max(0.0015, (-Math.log(1 - r.next()) / target) * (r.chance(0.12) ? 3 : 1));
    }
    // Hold the colour right up to a hard cut.
    if (next?.hard) raw.push({ x: b - 0.001, c: raw[raw.length - 1].c });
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
  out.push({ at: 1, color: labToHex(raw[raw.length - 1].c) });
  return out;
}

const path = resolve(import.meta.dirname, '../content/world/biomes.json');
const json = JSON.parse(readFileSync(path, 'utf8'));
const missing = Object.keys(json.satmap_table).filter((k) => !SATMAPS[k]);
if (missing.length) throw new Error(`No satmap for ${missing.join(', ')}`);
json.satmap_table = Object.fromEntries(Object.entries(SATMAPS).map(([k, m]) => [k, { stops: build(k, m) }]));
writeFileSync(path, formatContent(json));
const counts = Object.values(json.satmap_table).map((m: any) => m.stops.length);
console.log(`Wrote ${counts.length} satmaps (${Math.min(...counts)}-${Math.max(...counts)} stops) to ${path}`);
