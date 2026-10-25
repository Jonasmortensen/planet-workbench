import type { ConstraintContext } from '../content';
import type { PlanetBundle } from '../types/entities';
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
