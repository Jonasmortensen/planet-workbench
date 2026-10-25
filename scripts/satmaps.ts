/**
 * Authoring tool for the satmap library in content/world/biomes.json.
 *
 * A satmap is a colour lookup ramp in the spirit of Gaea's SatMaps, which are
 * sampled from satellite imagery: many narrow bands, small shifts in hue and
 * brightness, and the odd band of something else (a rock outcrop in a dune
 * sea, a wet hollow in the steppe). Each entry below gives the palette a
 * landscape shows from low to high, plus optional inclusions; this script
 * expands it into a noisy, seeded ramp of stops and writes it into the
 * content. The output is plain data, so readers of the content need nothing
 * from here. Run with `npx tsx scripts/satmaps.ts` after editing a palette.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { formatContent } from '../src/generator/content/format';
import { Rng } from '../src/generator/rng';

interface Palette {
  /** Main colours, from low (dark, wet, deep) to high (bright, dry, high). */
  colors: string[];
  /** Rare narrow bands of a different material. */
  inclusions?: string[];
  /** Brightness jitter, 0..1 (default 0.06). */
  noise?: number;
  /** Number of stops (default 24). */
  stops?: number;
}

const PALETTES: Record<string, Palette> = {
  // Water: deep trenches to shelf
  deep_ocean: { colors: ['#020a1c', '#061631', '#0a2347', '#0e3159', '#14406c', '#1c4f7c'], noise: 0.04 },
  shallow_water: { colors: ['#0b3a55', '#0f5672', '#167485', '#24928f', '#4cae9e', '#86c8b3'], inclusions: ['#c9b98a', '#3d6a5c'], noise: 0.05 },
  reef_lagoon: { colors: ['#0a4a63', '#0e6f86', '#1898a0', '#3bb8ad', '#7fd3c0', '#c4ead6', '#efe6c8'], inclusions: ['#5b7f5a', '#e8dcb0'], noise: 0.06 },
  // Sand, soil, vegetation
  beach_sand: { colors: ['#5c4a33', '#8b7350', '#b29a6c', '#cdb688', '#e0cfa4', '#efe4c6', '#f8f3e3'], inclusions: ['#6f6a5a', '#8a7a54'] },
  temperate_meadow: { colors: ['#1d2b13', '#2f441c', '#435c24', '#5a7330', '#748a3e', '#8f9f52', '#a9b46c', '#c2c48c'], inclusions: ['#6b5a3a', '#3a4a2a', '#9a8a5a'] },
  green_plain: { colors: ['#273d17', '#3a5520', '#4f6d2a', '#668436', '#7f9a45', '#98ad59', '#b3c174', '#cdd497'], inclusions: ['#7a6a44', '#56603a'] },
  rainforest_canopy: { colors: ['#071a0b', '#0d2a12', '#143a18', '#1d4b1e', '#285c25', '#356d2d', '#467e37'], inclusions: ['#5a4a2a', '#2a3a3a', '#6a8a3a'], noise: 0.08 },
  boreal_floor: { colors: ['#121b13', '#1d2a1d', '#2a3826', '#3a4731', '#4d573e', '#646a50', '#7e7f66', '#9a9a86'], inclusions: ['#5a5040', '#2a3a3a', '#b8b8aa'] },
  savanna_gold: { colors: ['#4a3518', '#6b4d22', '#8d672e', '#ad823c', '#c49b4e', '#d6b268', '#e4c98a', '#efdcae'], inclusions: ['#5a6a2a', '#7a3a22', '#3a3a22'] },
  steppe_sage: { colors: ['#3a3826', '#525036', '#6b6847', '#83815a', '#9b986f', '#b2ae87', '#c8c4a2', '#dcd9c0'], inclusions: ['#6a5a3a', '#4a5a3a', '#a89a7a'] },
  desert_sand: { colors: ['#5a3a1e', '#7d5229', '#a06c36', '#bd8746', '#d2a25c', '#e1bb7a', '#ecd09c', '#f5e3c0'], inclusions: ['#4a2e22', '#8a4a2a', '#6a5a4a'] },
  dune_sea: { colors: ['#6a3a1a', '#8f4f22', '#b0662c', '#c97f3a', '#dc994e', '#e9b266', '#f2c985', '#f8dfae'], inclusions: ['#5a2e1a', '#a0582a'], noise: 0.05 },
  salt_crust: { colors: ['#5a564c', '#7c776b', '#9d988b', '#bab5a8', '#d2cec3', '#e5e2da', '#f2f0ea', '#fbfaf6'], inclusions: ['#8a7a5a', '#6a8a9a', '#c8b48a'] },
  tundra_moss: { colors: ['#2a2c22', '#3c3f31', '#505342', '#656756', '#7b7c6b', '#929280', '#aaa998', '#c4c4b6'], inclusions: ['#6a4a3a', '#3a4a4a', '#d8dde2'] },
  highland_heath: { colors: ['#241f17', '#352d20', '#4a3d2a', '#5f4f36', '#756244', '#8b7656', '#a28c6c', '#bba585'], inclusions: ['#4a3a4a', '#5a6a3a', '#8a8a82'] },
  alpine_scree: { colors: ['#2a2826', '#3e3b37', '#55514c', '#6d6862', '#86807a', '#a19c96', '#c1c0bf', '#e0e4e8', '#f8fafc'], inclusions: ['#4a5a3a', '#6a5a4a'] },
  wetland_marsh: { colors: ['#121a12', '#1c2a1a', '#283a22', '#364a2c', '#465a36', '#5a6c42', '#717e52', '#8b9266'], inclusions: ['#1a2a32', '#3a4a52', '#7a6a42'], noise: 0.08 },
  snow_ice: { colors: ['#6f8aa6', '#8ea6bf', '#acc0d4', '#c6d5e3', '#dae4ee', '#e9f0f6', '#f5f8fb', '#ffffff'], inclusions: ['#9aa6b0', '#b8c8d8'], noise: 0.03 },
  // Rock and cliffs
  granite_cliff: { colors: ['#1e1c1b', '#2f2c2a', '#433f3c', '#58534f', '#6e6863', '#857e78', '#9d958e', '#b6aea7', '#d0c9c3'], inclusions: ['#5a4a42', '#3a3a3e', '#7a6a5a'], noise: 0.08 },
  sandstone_cliff: { colors: ['#3a1e12', '#552c1a', '#723e24', '#8e5230', '#a8683e', '#be8050', '#d09968', '#e0b386', '#ecccaa'], inclusions: ['#6a3a2a', '#c8a888', '#4a3a32'], noise: 0.07 },
  limestone_cliff: { colors: ['#3e3a33', '#56514a', '#6f6a61', '#89837a', '#a29c92', '#b9b4aa', '#cfcac1', '#e2ded6'], inclusions: ['#6a6a5a', '#8a7a6a'] },
  mossy_rock: { colors: ['#161c14', '#232c1f', '#33392c', '#44493a', '#565a4a', '#6a6c5c', '#7f8070', '#959686'], inclusions: ['#3a5a2a', '#5a6a3a', '#6a5a4a'], noise: 0.08 },
  red_badlands: { colors: ['#3a140c', '#561e12', '#72291a', '#8d3822', '#a74a2e', '#bd603e', '#cf7a54', '#dd986e', '#e9b68e'], inclusions: ['#d8c8a8', '#5a3a2a', '#8a6a4a'], noise: 0.08 },
  glacier_ice: { colors: ['#1f3e58', '#2e5675', '#426f8f', '#5a89a8', '#76a2bf', '#95bbd3', '#b6d2e4', '#d6e7f2', '#f2f8fc'], inclusions: ['#4a5258', '#8a9aa8'], noise: 0.04 },
  dark_basalt: { colors: ['#0b0b0b', '#141312', '#1e1c1a', '#2a2724', '#37332f', '#45403b', '#55504a'], inclusions: ['#3a2a22', '#4a4a52'], noise: 0.07 },
  volcanic_lava: { colors: ['#0a0908', '#161312', '#221d1a', '#2f2723', '#3e322b', '#552e1e', '#7a2c14', '#b23c12', '#e5641a', '#ffb347'], inclusions: ['#4a4038', '#6a1a0a'], noise: 0.07 },
  ash_grey: { colors: ['#211f1e', '#33302e', '#46433f', '#5a5652', '#6f6a65', '#86807a', '#9d9790', '#b5afa7'], inclusions: ['#3a2a22', '#5a5a52'] },
  cavern_dark: { colors: ['#060505', '#0e0c0b', '#171412', '#211d1a', '#2c2723', '#38322c', '#463e37'], inclusions: ['#2a3a3a', '#4a3a2a'], noise: 0.05 },
  storm_slate: { colors: ['#12161b', '#1c2229', '#272f38', '#333d48', '#414c59', '#505d6b', '#62707e', '#768592'], inclusions: ['#3a4a5a', '#5a5a4a'] },
  // Strange worlds
  crystal_glow: { colors: ['#140f2a', '#211843', '#30235f', '#40307d', '#53409b', '#6a55b6', '#8670cc', '#a690df', '#c8b6ef', '#ebe2fb'], inclusions: ['#3a6a8a', '#8a4aa0', '#e0f0ff'], noise: 0.07 },
  crystal_rock: { colors: ['#0f0d1a', '#1a1630', '#262046', '#332c5c', '#423a72', '#534a88', '#665e9e', '#7d76b4'], inclusions: ['#2a4a5a', '#5a3a6a'], noise: 0.07 },
  fungal_spore: { colors: ['#1a0e1c', '#2a142c', '#3c1c3c', '#50264c', '#64325c', '#7a406c', '#91527e', '#a96a92', '#c288a8', '#dcaabe'], inclusions: ['#5a6a3a', '#e8d8a8', '#3a2a4a'], noise: 0.08 },
  spore_rock: { colors: ['#171215', '#241c21', '#32282e', '#41353c', '#51444b', '#62545b', '#75666d', '#897a80'], inclusions: ['#4a2a3a', '#5a5a4a'] },
  toxic_bloom: { colors: ['#10160a', '#1b250e', '#283612', '#374a16', '#495f1a', '#5d771e', '#748f22', '#8ea82a', '#acc23a', '#cfdd58'], inclusions: ['#6a4a1a', '#2a3a3a', '#e8e85a'], noise: 0.08 },
  toxic_rock: { colors: ['#15150c', '#222212', '#303018', '#3f3f1f', '#4f4f26', '#61602f', '#74733a', '#898746'], inclusions: ['#4a3a1a', '#5a6a2a'] },
  glass_shimmer: { colors: ['#162021', '#22302f', '#33463f', '#4a5f58', '#647a72', '#82988f', '#a2b6ad', '#c4d6ce', '#e2f0ea', '#fbfffd'], inclusions: ['#5a4a3a', '#2a3a5a', '#d8c8a8'], noise: 0.07 },
  obsidian_glass: { colors: ['#050508', '#0c0c13', '#15151f', '#1f1f2d', '#2a2a3c', '#37374c', '#46465e', '#575772', '#6b6b88'], inclusions: ['#3a2a3a', '#5a5a6a'], noise: 0.07 },
  sky_isle: { colors: ['#1f3020', '#2e4529', '#3f5a33', '#53703f', '#6a874d', '#839d5f', '#9fb476', '#bccb94', '#d9e2b8'], inclusions: ['#6a5a42', '#8a8a82', '#e8eef2'] },
  flesh_tone: { colors: ['#240a0d', '#3a1115', '#52191c', '#6b2425', '#843330', '#9c463d', '#b35d4f', '#c87866', '#da9680', '#e9b49e'], inclusions: ['#5a3a4a', '#d8b8a0', '#3a1a2a'], noise: 0.07 },
  sinew: { colors: ['#17070a', '#250c10', '#351216', '#46191c', '#582224', '#6b2d2d', '#7f3a38', '#934a44'], inclusions: ['#4a2a32', '#a86a5a'] },
  machine_rust: { colors: ['#121315', '#1e2023', '#2b2d31', '#3b3b3d', '#4c4743', '#5f5346', '#755a3e', '#8d6236', '#a87038', '#c4884a'], inclusions: ['#4a5a62', '#2a3a3a', '#9a9aa2'], noise: 0.08 },
  steel_plate: { colors: ['#0f1012', '#1a1c1f', '#26292d', '#33373c', '#41464c', '#50565d', '#61676f', '#747a82', '#898f97', '#a0a6ae'], inclusions: ['#5a4a3a', '#3a4a5a'], noise: 0.06 },
  urban_concrete: { colors: ['#18191b', '#25272a', '#33363a', '#43464a', '#54575b', '#66696d', '#7a7d81', '#8f9296', '#a6a9ad', '#bfc1c4'], inclusions: ['#3a4a32', '#6a5a4a', '#2a2c34'], noise: 0.08 },
  shard_iridescent: { colors: ['#10132a', '#1a1f40', '#262d58', '#333d70', '#434f88', '#55649f', '#6b7cb4', '#8596c6', '#a4b1d6', '#c7c8e6', '#e6d8f2'], inclusions: ['#6a3a7a', '#3a7a8a', '#e8f0d8'], noise: 0.07 },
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

function expand(name: string, p: Palette): { at: number; color: string }[] {
  const rng = new Rng(`satmap:${name}`);
  const anchors = p.colors.map(hexToLab);
  const inclusions = (p.inclusions ?? []).map(hexToLab);
  const n = p.stops ?? 24;
  const noise = p.noise ?? 0.06;
  // Uneven spacing: some bands wide, some narrow, like real ground cover.
  const gaps = Array.from({ length: n - 1 }, () => 0.35 + rng.next() ** 2 * 1.8);
  const total = gaps.reduce((a, b) => a + b, 0);
  const positions = [0];
  for (const g of gaps) positions.push(positions[positions.length - 1] + g / total);
  positions[n - 1] = 1;

  let drift = 0;
  return positions.map((at, i) => {
    // Position along the palette, nudged so neighbouring bands sometimes swap order slightly.
    const u = Math.min(1, Math.max(0, at + rng.normal(0, 0.035))) * (anchors.length - 1);
    const k = Math.min(anchors.length - 2, Math.floor(u));
    let c = mix(anchors[k], anchors[k + 1], u - k);
    // Slow brightness drift plus per-band jitter; ends stay close to the palette.
    drift = drift * 0.6 + rng.normal(0, noise * 0.5);
    const edge = i === 0 || i === n - 1 ? 0.3 : 1;
    c = [c[0] * (1 + (drift + rng.normal(0, noise)) * edge), c[1] * (1 + rng.normal(0, 0.12) * edge), c[2] * (1 + rng.normal(0, 0.12) * edge)];
    // A narrow band of another material now and then.
    if (inclusions.length && i > 0 && i < n - 1 && rng.chance(0.14)) c = mix(c, rng.pick(inclusions), rng.float(0.45, 0.8));
    return { at: Math.round(at * 1000) / 1000, color: labToHex(c) };
  });
}

const path = resolve(import.meta.dirname, '../content/world/biomes.json');
const json = JSON.parse(readFileSync(path, 'utf8'));
const missing = Object.keys(json.satmap_table).filter((k) => !PALETTES[k]);
if (missing.length) throw new Error(`No palette for ${missing.join(', ')}`);
json.satmap_table = Object.fromEntries(Object.entries(PALETTES).map(([k, p]) => [k, { stops: expand(k, p) }]));
writeFileSync(path, formatContent(json));
console.log(`Wrote ${Object.keys(PALETTES).length} satmaps to ${path}`);
