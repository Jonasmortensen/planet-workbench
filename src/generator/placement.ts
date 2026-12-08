import { sameGround } from './rules/settlement';
import type { PlanetBundle } from './types/entities';
import type { Distribution, Landscape, Point } from './types/placement';

/**
 * Taking in the external placement system's answers. Structural problems
 * (a missing country, an unknown id, a biome or terrain the planet
 * does not have) throw,
 * because nothing sensible can be generated from them. Softer problems, such
 * as shares that do not quite sum to 1 or one-sided borders, are reported by
 * the validator at the end like any other inconsistency.
 */

const inUnitSquare = (p: Point | undefined) =>
  !!p && Number.isFinite(p.x) && Number.isFinite(p.y) && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1;

export function applyLandscape(bundle: PlanetBundle, landscape: Landscape): void {
  const ids = Object.keys(bundle.countries);
  const problems: string[] = [];
  const planetTerrains = new Set(bundle.planet.terrains.map((t) => t.terrain));
  const planetBiomes = new Set(bundle.planet.biomes.map((b) => b.biome));
  for (const id of ids) {
    const placed = landscape.countries[id];
    if (!placed) { problems.push(`${id} is missing`); continue; }
    if (!(placed.area_share > 0)) problems.push(`${id} has no area`);
    if (!inUnitSquare(placed.center)) problems.push(`${id} has its center outside the planet surface`);
    if (placed.biomes.length === 0) problems.push(`${id} has no biomes`);
    for (const b of placed.biomes) if (!planetBiomes.has(b.biome)) problems.push(`${id} has biome ${b.biome}, which the planet does not have`);
    if (placed.terrains.length === 0) problems.push(`${id} has no terrains`);
    for (const t of placed.terrains) if (!planetTerrains.has(t.terrain)) problems.push(`${id} has terrain ${t.terrain}, which the planet does not have`);
    const known = placed.biomes.filter((b) => planetBiomes.has(b.biome));
    const grounds = placed.terrains.filter((t) => planetTerrains.has(t.terrain));
    if (known.length && grounds.length && !known.some((b) => grounds.some((t) => sameGround(b.biome, t.terrain)))) {
      problems.push(`${id} has no terrain that can meet its biomes`);
    }
    for (const n of placed.neighbor_ids) if (!(n in bundle.countries) || n === id) problems.push(`${id} borders unknown country ${n}`);
  }
  for (const id of Object.keys(landscape.countries)) if (!(id in bundle.countries)) problems.push(`${id} is not a country of this planet`);
  if (problems.length) throw new Error(`Landscape rejected: ${problems.join('; ')}`);

  for (const id of ids) {
    const placed = landscape.countries[id];
    const c = bundle.countries[id];
    c.area_share = placed.area_share;
    c.center = { x: placed.center.x, y: placed.center.y };
    c.biomes = placed.biomes.map((b) => ({ biome: b.biome, share: b.share })).sort((a, b) => b.share - a.share);
    c.terrains = placed.terrains.map((t) => ({ terrain: t.terrain, share: t.share })).sort((a, b) => b.share - a.share);
    c.neighbor_ids = [...placed.neighbor_ids];
  }
}

export function checkDistribution(bundle: PlanetBundle, distribution: Distribution): void {
  const problems: string[] = [];
  for (const id of Object.keys(bundle.settlements)) {
    if (!inUnitSquare(distribution.settlements[id])) problems.push(`${id} has no position on the planet surface`);
  }
  for (const id of Object.keys(distribution.settlements)) if (!(id in bundle.settlements)) problems.push(`${id} is not a settlement of this planet`);
  if (problems.length) throw new Error(`Distribution rejected: ${problems.join('; ')}`);
}
