import type { BiomeShare, CountryId, SettlementId, TerrainShare } from './entities';

/**
 * The hand-offs to the external placement system. That system owns the
 * physical map: it decides where countries lie and where settlements stand.
 * Positions are normalized planet-surface coordinates in [0, 1].
 */
export interface Point {
  x: number;
  y: number;
}

/** Where the landscape system put one country. */
export interface CountryPlacement {
  /** Share of the planet surface; all countries together sum to 1. */
  area_share: number;
  center: Point;
  /** Biomes within its borders, with shares summing to 1. Only biomes the planet has. */
  biomes: BiomeShare[];
  /**
   * Terrains within its borders, with shares summing to 1. Only terrains the planet has. At least one must
   * share water or land with one of the biomes.
   */
  terrains: TerrainShare[];
  /** Countries sharing a border. Must be symmetric. */
  neighbor_ids: CountryId[];
}

/** Answer to the world stage: every country, placed. */
export interface Landscape {
  countries: Record<CountryId, CountryPlacement>;
}

/** Answer to the settlements stage: where every settlement stands. */
export interface Distribution {
  settlements: Record<SettlementId, Point>;
}
