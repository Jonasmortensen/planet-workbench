import { SETTLEMENT_TYPE_TABLE, meets, techWithin, type ConstraintContext } from '../content';
import { isSeaBiome } from './physical';
import type { Country, Planet } from '../types/entities';
import type { Biome, SettlementType, Terrain } from '../types/enums';

/**
 * Settlement type compatibility, shared by the settlements step (to filter
 * choices) and the validator (to warn about incompatible results).
 */

/** Biomes a settlement can stand in by default: land, not open sea. */
export function isSettleableBiome(b: Biome): boolean {
  return !isSeaBiome(b);
}

export function planetHasLand(p: Pick<Planet, 'biomes'>): boolean {
  return p.biomes.some((b) => isSettleableBiome(b.biome) && b.share > 0);
}

/**
 * Whether a settlement type may stand in a biome: the ones the type lists, or by default any land biome. Sea is
 * allowed everywhere on worlds with no land at all.
 */
export function typeAllowsBiome(type: SettlementType, biome: Biome, planet: Pick<Planet, 'biomes'>): boolean {
  const def = SETTLEMENT_TYPE_TABLE[type];
  if (def.biomes) return def.biomes.includes(biome);
  return isSettleableBiome(biome) || !planetHasLand(planet);
}

/** Whether a settlement type may stand on a terrain: any, unless the type lists its own. */
export function typeAllowsTerrain(type: SettlementType, terrain: Terrain): boolean {
  const def = SETTLEMENT_TYPE_TABLE[type];
  return def.terrains ? def.terrains.includes(terrain) : true;
}

/** Reasons a settlement type is incompatible with a spot and its context; empty when compatible. */
export function settlementTypeProblems(
  type: SettlementType, biome: Biome, terrain: Terrain, planet: Pick<Planet, 'biomes'>, ctx: ConstraintContext,
): string[] {
  const def = SETTLEMENT_TYPE_TABLE[type];
  const problems: string[] = [];
  if (!typeAllowsBiome(type, biome, planet)) problems.push(`${type} cannot stand in biome ${biome}`);
  if (!typeAllowsTerrain(type, terrain)) problems.push(`${type} cannot stand on terrain ${terrain}`);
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
  type: SettlementType, country: Pick<Country, 'biomes' | 'terrains'>, planet: Pick<Planet, 'biomes'>, ctx: ConstraintContext,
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
