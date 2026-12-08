import { BIOME_TABLE, TERRAIN_TABLE } from '../content';
import type { BiomeShare, TerrainShare } from '../types/entities';

/**
 * 0..1, how well an area supports dense population: the geometric mean of
 * what its biomes and its terrains allow, each averaged by share.
 */
export function habitability(biomes: BiomeShare[], terrains: TerrainShare[]): number {
  const average = (parts: { share: number; habitability: number }[]) => {
    const total = parts.reduce((a, x) => a + x.share, 0);
    return total > 0 ? parts.reduce((a, x) => a + x.share * x.habitability, 0) / total : 0;
  };
  return Math.sqrt(
    average(biomes.map((b) => ({ share: b.share, habitability: BIOME_TABLE[b.biome].habitability })))
    * average(terrains.map((t) => ({ share: t.share, habitability: TERRAIN_TABLE[t.terrain].habitability }))),
  );
}
