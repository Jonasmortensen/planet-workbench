import type { Terrain } from '../types/enums';
import { contentFile } from './store';

export interface TerrainDef {
  /** 'sea' terrains take their share from water coverage; the rest share the land. */
  water: 'sea' | 'land';
  /** 0..1, how well this landform supports dense population. */
  habitability: number;
  /** Frozen water counts as surface water but can be built on. */
  frozen?: boolean;
}

/** Shape of content/world/terrains.json. */
export interface TerrainsContent {
  terrain_table: Record<Terrain, TerrainDef>;
}

const data = contentFile<TerrainsContent>('world/terrains');

export const TERRAIN_TABLE = data.terrain_table;
