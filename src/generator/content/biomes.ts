import type { Biome, Satmap } from '../types/enums';
import { contentFile } from './store';

export type BiomeWater = 'wet' | 'dry' | 'any' | 'sea';

export interface BiomeDef {
  /** Local temperature range (°C) in which this biome can exist. */
  temp: [number, number];
  /** 'wet' biomes need liquid surface water. The 'sea' biome takes the liquid water coverage; the rest share the land. */
  water: BiomeWater;
  /** 0..1, how well this biome supports dense population. */
  habitability: number;
  /**
   * Range each planet rolls its water level in (see PlanetBiomeShare.water_level), 0..1: how wet the ground
   * under this biome is. Roughly that fraction of it ends up under water in the placement system: 0 dry land,
   * 0.5 a wetland that is half water, 1 the sea floor. Below 0.5 counts as land.
   */
  waterLevel: [number, number];
  /** Frozen water counts as surface water but is not liquid. */
  frozen?: boolean;
  exotic?: boolean;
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
  /** Density of stops to build (default 140: roughly 35 stops, spaced 1.4-4.3% apart). */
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

