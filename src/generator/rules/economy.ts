import { CONFIG } from '../config';
import type { Planet } from '../types/entities';

/**
 * Spaceflight rules, shared by the generator, the renderer and the validator.
 */
export function isSpacefaring(p: Pick<Planet, 'tech_level'>): boolean {
  return p.tech_level >= CONFIG.spaceflightTech;
}
