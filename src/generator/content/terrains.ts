import type { Terrain } from '../types/enums';
import { contentFile } from './store';

/** A landform. Every terrain is land; the sea is the ocean biome (world/biomes.json). */
export interface TerrainDef {
  /** 0..1, how well this landform supports dense population. */
  habitability: number;
}

/** Shape of content/world/terrains.json. */
export interface TerrainsContent {
  terrain_table: Record<Terrain, TerrainDef>;
}

const data = contentFile<TerrainsContent>('world/terrains');

export const TERRAIN_TABLE = data.terrain_table;
