import { CONFIG } from '../../config';
import { BIOME_TABLE, HAZARD_TABLE, PLANET_TYPE_TABLE, TERRAIN_TABLE, eligible, type ConstraintContext } from '../../content';
import { normalizeShares, type Rng } from '../../rng';
import { hasAtmosphere, hasLiquidWater } from '../../rules/physical';
import type { BiomeShare, Planet, TerrainShare } from '../../types/entities';
import { BIOMES, HAZARD_TYPES, SEVERITY_LEVELS, SIZE_CLASSES, TERRAINS, type Biome, type Terrain } from '../../types/enums';

/** How the planet's surface water behaves, from its temperature and air. */
function liquidStateOf(p: Planet): 'none' | 'frozen' | 'boiled' | 'liquid' {
  const { mean } = p.temperature_range;
  const water = p.water_coverage;
  // Without real air pressure, surface water can only exist as ice.
  const airless = p.atmosphere.pressure === 'none' || p.atmosphere.pressure === 'trace';
  return water < 0.005 ? 'none' : mean < -20 || airless ? 'frozen' : mean > 100 ? 'boiled' : 'liquid';
}

/** Assign biome shares. Biomes are all land; water is a matter of terrain and water level. */
export function rollBiomes(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const { min, max } = p.temperature_range;
  const liquid = liquidStateOf(p) === 'liquid';
  const shares: { biome: Biome; weight: number }[] = [];

  const land = 1;
  const lRng = rng.fork('land');
  const candidates = BIOMES.filter((b) => {
    const bd = BIOME_TABLE[b];
    if ((def.biomes[b] ?? 0) <= 0) return false;
    if (bd.water === 'wet' && !liquid) return false;
    return bd.temp[0] <= max && bd.temp[1] >= min;
  });
  if (land > 0.005) {
    let pool = candidates.map((b) => ({ value: b, weight: def.biomes[b]! }));
    if (pool.length === 0) {
      // Nothing fits the climate: fall back to the type's most typical dry biome.
      const fallback = BIOMES.filter((b) => BIOME_TABLE[b].water !== 'wet')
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
  p.biomes = shares
    .map((s, i): BiomeShare => ({ biome: s.biome, share: normalized[i] }))
    .filter((b) => b.share > 0)
    .sort((a, b) => b.share - a.share);
}

/**
 * Assign terrain shares. The sea terrain takes the water share when the water
 * is liquid; land terrains split the rest.
 */
export function rollTerrains(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const shares: { terrain: Terrain; weight: number }[] = [];
  // Frozen water is no sea, and 'boiled' water was already reduced to near zero in rollPhysical.
  if (liquidStateOf(p) === 'liquid') shares.push({ terrain: 'ocean_basin', weight: p.water_coverage });

  const land = 1 - shares.reduce((a, s) => a + s.weight, 0);
  if (land > 0.005) {
    let pool = TERRAINS.filter((t) => TERRAIN_TABLE[t].water === 'land' && (def.terrains[t] ?? 0) > 0)
      .map((t) => ({ value: t, weight: def.terrains[t]! }));
    if (pool.length === 0) pool = [{ value: 'plains', weight: 1 }];
    const chosen = rng.weightedSample(pool, Math.min(pool.length, rng.int(2, 5)));
    const weights = chosen.map((t) => (def.terrains[t] ?? 1) * rng.float(0.3, 1.6));
    const landShares = normalizeShares(weights, land);
    chosen.forEach((t, i) => shares.push({ terrain: t, weight: landShares[i] }));
  }

  const normalized = normalizeShares(shares.map((s) => s.weight));
  p.terrains = shares
    .map((s, i): TerrainShare => ({ terrain: s.terrain, share: normalized[i] }))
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
