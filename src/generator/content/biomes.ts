import type { Biome, Terrain } from '../types/enums';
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
  /** Typical terrains for settlements in this biome (used from milestone 2). */
  terrains: Terrain[];
}

/** Shape of content/world/biomes.json. */
export interface BiomesContent {
  biome_table: Record<Biome, BiomeDef>;
}

const data = contentFile<BiomesContent>('world/biomes');

export const BIOME_TABLE = data.biome_table;

