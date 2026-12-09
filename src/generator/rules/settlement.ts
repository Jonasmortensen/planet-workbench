import { SETTLEMENT_TYPE_TABLE, TERRAIN_TABLE, meets, techWithin, type ConstraintContext } from '../content';
import type { Country, Planet } from '../types/entities';
import type { Biome, SettlementType, Terrain } from '../types/enums';

/**
 * Settlement type compatibility, shared by the settlements step (to filter
 * choices) and the validator (to warn about incompatible results).
 */

/** Terrains a settlement can stand on by default: land, plus frozen seas. */
export function isSettleableTerrain(t: Terrain): boolean {
  const def = TERRAIN_TABLE[t];
  return def.water !== 'sea' || def.frozen === true;
}

export function planetHasLand(p: Pick<Planet, 'terrains'>): boolean {
  return p.terrains.some((t) => isSettleableTerrain(t.terrain));
}

/** Whether a settlement type may stand in a biome: any, unless the type lists its own. */
export function typeAllowsBiome(type: SettlementType, biome: Biome): boolean {
  const def = SETTLEMENT_TYPE_TABLE[type];
  return def.biomes ? def.biomes.includes(biome) : true;
}

/** Whether a settlement type may stand on a terrain. Sea is allowed everywhere on worlds with no land at all. */
export function typeAllowsTerrain(type: SettlementType, terrain: Terrain, planet: Pick<Planet, 'terrains'>): boolean {
  const def = SETTLEMENT_TYPE_TABLE[type];
  if (def.terrains) return def.terrains.includes(terrain);
  return isSettleableTerrain(terrain) || !planetHasLand(planet);
}

/** Reasons a settlement type is incompatible with a spot and its context; empty when compatible. */
export function settlementTypeProblems(
  type: SettlementType, biome: Biome, terrain: Terrain, planet: Pick<Planet, 'terrains'>, ctx: ConstraintContext,
): string[] {
  const def = SETTLEMENT_TYPE_TABLE[type];
  const problems: string[] = [];
  if (!typeAllowsBiome(type, biome)) problems.push(`${type} cannot stand in biome ${biome}`);
  if (!typeAllowsTerrain(type, terrain, planet)) problems.push(`${type} cannot stand on terrain ${terrain}`);
  // Biome checks are handled above; the remaining constraints use the shared context.
  if (!meets(def.constraints, { ...ctx, biomes: undefined })) {
    const c = def.constraints ?? {};
    const parts: string[] = [];
    if (c.minTech !== undefined && ctx.techLevel !== undefined && !techWithin(ctx.techLevel, c.minTech)) parts.push(`needs ${c.minTech} tech or higher`);
    if (c.maxTech !== undefined && ctx.techLevel !== undefined && !techWithin(ctx.techLevel, undefined, c.maxTech)) parts.push(`needs ${c.maxTech} tech or lower`);
    problems.push(`${type} is incompatible with its context${parts.length ? ` (${parts.join(', ')})` : ''}`);
  }
  return problems;
}

/**
 * The problems of the first spot a country offers, or none if any of its
 * biome and terrain combinations suits the type.
 */
export function countrySiteProblems(
  type: SettlementType, country: Pick<Country, 'biomes' | 'terrains'>, planet: Pick<Planet, 'terrains'>, ctx: ConstraintContext,
): string[] {
  let first: string[] | undefined;
  for (const b of country.biomes) {
    for (const t of country.terrains) {
      const problems = settlementTypeProblems(type, b.biome, t.terrain, planet, ctx);
      if (problems.length === 0) return [];
      first ??= problems;
    }
  }
  return first ?? [`${type} has nowhere to stand`];
}
