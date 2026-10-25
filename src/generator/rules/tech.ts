import type { Planet } from '../types/entities';
import { TECH_LEVELS, type TechLevel } from '../types/enums';

/**
 * Tech level rules, shared by the generator, the renderer and the validator.
 */
export function techIndex(tech: TechLevel): number {
  return TECH_LEVELS.indexOf(tech);
}

/** A people can travel between worlds. */
export function isSpacefaring(p: Pick<Planet, 'tech_level'>): boolean {
  return p.tech_level === 'space_faring';
}
