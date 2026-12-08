import { CONFIG } from '../../config';
import { BIOME_TABLE, HAZARD_TABLE, PLANET_TYPE_TABLE, TERRAIN_TABLE, eligible, type ConstraintContext } from '../../content';
import { normalizeShares, type Rng } from '../../rng';
import { hasAtmosphere, hasLiquidWater } from '../../rules/physical';
import type { BiomeShare, Planet, TerrainShare } from '../../types/entities';
import { BIOMES, HAZARD_TYPES, SEVERITY_LEVELS, SIZE_CLASSES, TERRAINS, type Biome, type Terrain } from '../../types/enums';

/** Assign biome shares. Sea biomes take the water share; land biomes split the rest. */
export function rollBiomes(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const { min, mean, max } = p.temperature_range;
  const water = p.water_coverage;
  // Without real air pressure, surface water can only exist as ice.
  const airless = p.atmosphere.pressure === 'none' || p.atmosphere.pressure === 'trace';
  const liquidState = water < 0.005 ? 'none' : mean < -20 || airless ? 'frozen' : mean > 100 ? 'boiled' : 'liquid';
  const liquid = liquidState === 'liquid';

  const shares: { biome: Biome; weight: number }[] = [];

  // Sea biomes
  if (water >= 0.005) {
    if (liquid) {
      const iceFraction = clamp01((-min - 10) / 80) * 0.5;
      const ice = water * iceFraction;
      const open = water - ice;
      const sRng = rng.fork('sea');
      const reefFraction = mean > 18 ? sRng.float(0.03, 0.15) : 0;
      const shallowFraction = sRng.float(0.08, 0.3);
      shares.push({ biome: 'ocean', weight: open * (1 - reefFraction - shallowFraction) });
      shares.push({ biome: 'shallow_sea', weight: open * shallowFraction });
      if (reefFraction > 0) shares.push({ biome: 'reef', weight: open * reefFraction });
      if (ice > 0.005) shares.push({ biome: 'ice_sheet', weight: ice });
    } else if (liquidState === 'frozen') {
      shares.push({ biome: 'ice_sheet', weight: water });
    }
    // 'boiled' water was already reduced to near zero in rollPhysical.
  }

  // Land biomes
  const land = 1 - shares.reduce((a, s) => a + s.weight, 0);
  const lRng = rng.fork('land');
  const candidates = BIOMES.filter((b) => {
    const bd = BIOME_TABLE[b];
    if (bd.water === 'sea') return false;
    if ((def.biomes[b] ?? 0) <= 0) return false;
    if (bd.water === 'wet' && !liquid) return false;
    return bd.temp[0] <= max && bd.temp[1] >= min;
  });
  if (land > 0.005) {
    let pool = candidates.map((b) => ({ value: b, weight: def.biomes[b]! }));
    if (pool.length === 0) {
      // Nothing fits the climate: fall back to the type's most typical dry biome.
      const fallback = BIOMES.filter((b) => BIOME_TABLE[b].water !== 'sea' && BIOME_TABLE[b].water !== 'wet')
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
 * Assign terrain shares, independently of the biomes except for water: the
 * sea terrains cover exactly what the sea biomes do, so run this after
 * rollBiomes.
 */
export function rollTerrains(p: Planet, rng: Rng): void {
  const def = PLANET_TYPE_TABLE[p.planet_type];
  const biomeShare = (...of: Biome[]) => p.biomes.reduce((a, b) => a + (of.includes(b.biome) ? b.share : 0), 0);
  const shares: { terrain: Terrain; weight: number }[] = [
    { terrain: 'ocean_basin' as const, weight: biomeShare('ocean') },
    { terrain: 'shelf' as const, weight: biomeShare('shallow_sea', 'reef') },
    { terrain: 'ice_pack' as const, weight: biomeShare('ice_sheet') },
  ].filter((s) => s.weight > 0);

  const land = p.biomes.reduce((a, b) => a + (BIOME_TABLE[b.biome].water !== 'sea' ? b.share : 0), 0);
  if (land > 0) {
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

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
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
