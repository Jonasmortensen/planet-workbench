import { CONFIG } from '../../config';
import { BIOME_TABLE, HAZARD_TABLE, PLANET_TYPE_TABLE, eligible, type ConstraintContext } from '../../content';
import { normalizeShares, type Rng } from '../../rng';
import { hasAtmosphere, hasLiquidWater, isSeaBiome } from '../../rules/physical';
import type { Planet, PlanetBiomeShare, TerrainShare } from '../../types/entities';
import { round } from '../util';
import { BIOMES, HAZARD_TYPES, SEVERITY_LEVELS, SIZE_CLASSES, TERRAINS, type Biome } from '../../types/enums';

/** How the planet's surface water behaves, from its temperature and air. */
function liquidStateOf(p: Planet): 'none' | 'frozen' | 'boiled' | 'liquid' {
  const { mean } = p.temperature_range;
  const water = p.water_coverage;
  // Without real air pressure, surface water can only exist as ice.
  const airless = p.atmosphere.pressure === 'none' || p.atmosphere.pressure === 'trace';
  return water < 0.005 ? 'none' : mean < -20 || airless ? 'frozen' : mean > 100 ? 'boiled' : 'liquid';
}

/** The biomes that stand for open sea (water 'sea' in world/biomes.json). */
export const SEA_BIOMES: Biome[] = BIOMES.filter(isSeaBiome);

/**
 * Assign biome shares. The sea biome takes the water share when the water is
 * liquid; land biomes split the rest. Each biome then rolls its water level
 * from its range, or 0 on a planet without liquid water.
 */
export function rollBiomes(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const { min, max } = p.temperature_range;
  const liquid = liquidStateOf(p) === 'liquid';
  const shares: { biome: Biome; weight: number }[] = [];
  // Frozen water is no sea, and 'boiled' water was already reduced to near zero in rollPhysical.
  if (liquid) for (const b of SEA_BIOMES) shares.push({ biome: b, weight: p.water_coverage / SEA_BIOMES.length });

  const land = 1 - shares.reduce((a, s) => a + s.weight, 0);
  const lRng = rng.fork('land');
  const candidates = BIOMES.filter((b) => {
    const bd = BIOME_TABLE[b];
    if (bd.water === 'sea' || (def.biomes[b] ?? 0) <= 0) return false;
    if (bd.water === 'wet' && !liquid) return false;
    return bd.temp[0] <= max && bd.temp[1] >= min;
  });
  if (land > 0.005) {
    let pool = candidates.map((b) => ({ value: b, weight: def.biomes[b]! }));
    if (pool.length === 0) {
      // Nothing fits the climate: fall back to the type's most typical dry biome.
      const fallback = BIOMES.filter((b) => BIOME_TABLE[b].water === 'dry' || BIOME_TABLE[b].water === 'any')
        .sort((a, b) => (def.biomes[b] ?? 0) - (def.biomes[a] ?? 0))[0];
      pool = [{ value: fallback, weight: 1 }];
    }
    const n = Math.min(pool.length, lRng.int(2, 6));
    const chosen = lRng.weightedSample(pool, n);
    const weights = chosen.map((b) => (def.biomes[b] ?? 1) * lRng.float(0.3, 1.6));
    const landShares = normalizeShares(weights, land);
    chosen.forEach((b, i) => shares.push({ biome: b, weight: landShares[i] }));
  }

  const normalized = normalizeShares(shares.map((s) => s.weight));
  const wRng = rng.fork('water_level');
  p.biomes = shares
    .map((s, i): PlanetBiomeShare => {
      const [low, high] = BIOME_TABLE[s.biome].waterLevel;
      const level = wRng.float(low, high);
      return { biome: s.biome, share: normalized[i], water_level: liquid ? round(level, 3) : 0 };
    })
    .filter((b) => b.share > 0)
    .sort((a, b) => b.share - a.share);
}

/** Assign terrain shares: landforms of the land. The sea is the ocean biome. */
export function rollTerrains(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  let pool = TERRAINS.filter((t) => (def.terrains[t] ?? 0) > 0).map((t) => ({ value: t, weight: def.terrains[t]! }));
  if (pool.length === 0) pool = [{ value: 'plains', weight: 1 }];
  const chosen = rng.weightedSample(pool, Math.min(pool.length, rng.int(2, 5)));
  const weights = chosen.map((t) => (def.terrains[t] ?? 1) * rng.float(0.3, 1.6));
  const normalized = normalizeShares(weights);
  p.terrains = chosen
    .map((t, i): TerrainShare => ({ terrain: t, share: normalized[i] }))
    .filter((t) => t.share > 0)
    .sort((a, b) => b.share - a.share);
}

export function planetContext(p: Planet, extra: Partial<ConstraintContext> = {}): ConstraintContext {
  return {
    planetType: p.planet_type,
    biomes: p.biomes.map((b) => b.biome),
    hasAtmosphere: hasAtmosphere(p),
    pressure: p.atmosphere.pressure,
    liquidWater: hasLiquidWater(p),
    biosphere: p.biosphere,
    meanTemp: p.temperature_range.mean,
    sizeIndex: SIZE_CLASSES.indexOf(p.size_class),
    natives: p.native_sapients,
    colonists: p.settlement_origin !== 'native',
    origin: p.settlement_origin,
    precursors: p.precursor_presence !== 'none',
    techLevel: p.tech_level,
    ...extra,
  };
}

export function rollHazards(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const hazardPool = eligible(HAZARD_TYPES, HAZARD_TABLE, planetContext(p), (k, d) => d.weight * (def.hazardBias?.[k] ?? 1));
  const hazards = rng.weightedSample(hazardPool, rng.int(...CONFIG.planet.hazards));
  p.hazards = hazards.map((type) => ({
    type,
    severity: rng.weighted(SEVERITY_LEVELS.map((s, i) => ({ value: s, weight: [4, 4, 2, 0.5][i] }))),
  }));
}
