import type { ConstraintContext } from '../content';
import type { PlanetBundle, Settlement } from '../types/entities';
import { planetContext } from './planet/geography';

/** Constraint context for the whole bundle: planet facts plus species body plans. */
export function bundleContext(bundle: PlanetBundle, extra: Partial<ConstraintContext> = {}): ConstraintContext {
  const p = bundle.planet;
  return {
    ...planetContext(p),
    bodyPlans: p.species.map((s) => bundle.species[s.species_id].body_plan),
    ...extra,
  };
}

/**
 * Constraint context for a settlement: its country's tech and biomes. Which
 * biome the settlement itself stands in is up to the placement system.
 */
export function settlementContext(bundle: PlanetBundle, s: Settlement, extra: Partial<ConstraintContext> = {}): ConstraintContext {
  const country = bundle.countries[s.country_id];
  return bundleContext(bundle, { techLevel: country.tech_level, biomes: country.biomes.map((b) => b.biome), ...extra });
}
