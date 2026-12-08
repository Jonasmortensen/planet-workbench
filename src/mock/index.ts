/**
 * A stand-in for the external placement system, so the web app and the tests
 * can run all three generator stages. It lays out territory and settlements
 * the simple way the generator used to: spread points on a unit square, with
 * borders from a Gabriel graph. The real system replaces all of this.
 * Deterministic: everything is seeded from the bundle's seed.
 */
import {
  generateSettlements, generateSociety, generateWorld,
  type BiomeShare, type Distribution, type Landscape, type PlanetBundle, type Settlement, type TerrainShare,
} from '../generator';
import type { Terrain } from '../generator/types/enums';
import { BIOME_TABLE, SETTLEMENT_TYPE_TABLE, TERRAIN_TABLE } from '../generator/content';
import { Rng, normalizeShares } from '../generator/rng';
import { isSettleableLand, planetHasLand } from '../generator/rules/settlement';
import { dist } from '../generator/steps/geometry';
import { gabrielEdges, spreadPoints } from './geometry';

/** How many of the planet's biomes one country gets, unless it is the only country. */
const COUNTRY_BIOMES: [number, number] = [1, 4];
const COUNTRY_TERRAINS: [number, number] = [1, 4];

/** Place every country of a world-stage bundle. */
export function mockLandscape(world: PlanetBundle): Landscape {
  const p = world.planet;
  const ids = Object.keys(world.countries);
  const rng = new Rng(`${world.seed}:mock-landscape`);

  const centers = spreadPoints(rng.fork('centers'), ids.length);
  const evenness = p.political_structure === 'rival_powers' ? 1.6 : p.political_structure === 'fragmented' ? 0.7 : 1;
  const shares = rng.fork('shares').shares(ids.length, evenness);
  const neighbors = ids.map(() => new Set<number>());
  const edgeRng = rng.fork('edges');
  for (const [a, b] of gabrielEdges(centers)) {
    // Seas separate some territories on watery worlds.
    if (edgeRng.chance(p.water_coverage * 0.5)) continue;
    neighbors[a].add(b);
    neighbors[b].add(a);
  }

  const landscape: Landscape = { countries: {} };
  ids.forEach((id, i) => {
    const biomes = countryBiomes(world, rng.fork(`biomes:${id}`));
    landscape.countries[id] = {
      area_share: shares[i],
      center: centers[i],
      biomes,
      terrains: countryTerrains(world, biomes, rng.fork(`terrains:${id}`)),
      neighbor_ids: [...neighbors[i]].sort((a, b) => a - b).map((j) => ids[j]),
    };
  });
  return landscape;
}

/** A subset of the planet's biomes, weighted by planet share; the whole planet for a single country. */
function countryBiomes(world: PlanetBundle, r: Rng): BiomeShare[] {
  const p = world.planet;
  if (p.country_count === 1) return p.biomes.map((b) => ({ ...b }));
  const hasLand = planetHasLand(p);
  const pool = p.biomes.filter((b) => !hasLand || isSettleableLand(b.biome)).map((b) => ({ value: b.biome, weight: b.share }));
  const chosen = r.weightedSample(pool, r.int(...COUNTRY_BIOMES));
  const sea = p.biomes.find((b) => !isSettleableLand(b.biome) && !chosen.includes(b.biome));
  if (hasLand && sea && r.chance(0.2 + 0.6 * p.water_coverage)) chosen.push(sea.biome);
  const weights = chosen.map((b) => (p.biomes.find((x) => x.biome === b)?.share ?? 0.1) * r.float(0.5, 1.5));
  const s = normalizeShares(weights);
  return chosen.map((b, i) => ({ biome: b, share: s[i] })).sort((a, b) => b.share - a.share);
}

/**
 * Terrains for one country: a few of the planet's landforms for its land, and
 * the sea terrain under each of its sea biomes. The whole planet for a single
 * country.
 */
function countryTerrains(world: PlanetBundle, biomes: BiomeShare[], r: Rng): TerrainShare[] {
  const p = world.planet;
  if (p.country_count === 1) return p.terrains.map((t) => ({ ...t }));
  const chosen: Terrain[] = [];
  if (biomes.some((b) => BIOME_TABLE[b.biome].water !== 'sea')) {
    const pool = p.terrains.filter((t) => TERRAIN_TABLE[t.terrain].water === 'land').map((t) => ({ value: t.terrain, weight: t.share }));
    chosen.push(...r.weightedSample(pool, r.int(...COUNTRY_TERRAINS)));
  }
  for (const b of biomes) {
    if (BIOME_TABLE[b.biome].water !== 'sea') continue;
    const under: Terrain = b.biome === 'ice_sheet' ? 'ice_pack' : b.biome === 'ocean' ? 'ocean_basin' : 'shelf';
    if (!chosen.includes(under) && p.terrains.some((t) => t.terrain === under)) chosen.push(under);
  }
  const weights = chosen.map((t) => (p.terrains.find((x) => x.terrain === t)?.share ?? 0.1) * r.float(0.5, 1.5));
  const s = normalizeShares(weights);
  return chosen.map((t, i) => ({ terrain: t, share: s[i] })).sort((a, b) => b.share - a.share);
}

/** Place every settlement inside its country's territory: the biggest nearest the heartland. */
export function mockDistribution(settled: PlanetBundle): Distribution {
  const rng = new Rng(`${settled.seed}:mock-distribution`);
  const distribution: Distribution = { settlements: {} };
  for (const c of Object.values(settled.countries)) {
    const center = c.center!;
    const rank = (s: Settlement) => (s.settlement_type === 'capital' ? 99 : SETTLEMENT_TYPE_TABLE[s.settlement_type].size);
    const own = Object.values(settled.settlements).filter((s) => s.country_id === c.id).sort((a, b) => rank(b) - rank(a));
    const radius = Math.min(0.45, Math.max(0.03, 0.32 * Math.sqrt(c.area_share)));
    const points = spreadPoints(rng.fork(c.id), own.length, center, radius).sort((a, b) => dist(a, center) - dist(b, center));
    own.forEach((s, i) => { distribution.settlements[s.id] = points[i]; });
  }
  return distribution;
}

/** All three stages with the mock placement system in between. */
export function generatePlanet(seed: string): PlanetBundle {
  const world = generateWorld(seed);
  const settled = generateSettlements(world, mockLandscape(world));
  return generateSociety(settled, mockDistribution(settled));
}
