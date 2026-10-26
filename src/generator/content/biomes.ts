import type { Biome, Satmap, Terrain } from '../types/enums';
import { contentFile } from './store';

export type BiomeWater = 'sea' | 'wet' | 'dry' | 'any';

export interface BiomeDef {
  /** Local temperature range (°C) in which this biome can exist. */
  temp: [number, number];
  /** 'sea' biomes take their share from water coverage; the rest share the land. */
  water: BiomeWater;
  /** 0..1, how well this biome supports dense population. */
  habitability: number;
  /** Frozen water counts as surface water but is not liquid. */
  frozen?: boolean;
  exotic?: boolean;
  /** Typical terrains for settlements in this biome, a hint for the placement system. */
  terrains: Terrain[];
  /** Colour ramp for flat ground (satmap_table key). Used by the placement system, not the generator. */
  gradientFlat: Satmap;
  /** Colour ramp for sloped ground and cliffs (satmap_table key). */
  gradientSlope: Satmap;
}

/** One stop of a colour ramp. */
export interface SatmapStop {
  /** Position along the ramp, 0 (low, dark) to 1 (high, bright). Stops are in increasing order. */
  at: number;
  /** sRGB colour, "#rrggbb". */
  color: string;
}

/**
 * A satmap: a colour ramp that terrain shading samples by height or a mask,
 * in the spirit of Gaea's satmaps. Original colours.
 *
 * `materials`, `streak` and `stopCount` are the authoring source; `npm run
 * content:satmaps` builds `stops` from them. Readers only need `stops`.
 */
export interface SatmapDef {
  /** Materials in order, "#rrggbb"; a leading "|" starts that material with a hard cut instead of a blend. */
  materials: string[];
  /** Lightness variation between streaks (default 0.07). */
  streak?: number;
  /** Approximate number of stops to build (default 140). */
  stopCount?: number;
  stops: SatmapStop[];
}

/** Shape of content/world/biomes.json. */
export interface BiomesContent {
  biome_table: Record<Biome, BiomeDef>;
  satmap_table: Record<Satmap, SatmapDef>;
}

const data = contentFile<BiomesContent>('world/biomes');

export const BIOME_TABLE = data.biome_table;
export const SATMAP_TABLE = data.satmap_table;

