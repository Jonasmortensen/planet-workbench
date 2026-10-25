import { PLANET_TYPE_TABLE, PRECURSOR_WEIGHTS } from '../../content';
import type { Rng } from '../../rng';
import type { Planet } from '../../types/entities';
import { PRECURSOR_PRESENCE } from '../../types/enums';

export function rollPrecursors(p: Planet, rng: Rng): void {
  const exotic = PLANET_TYPE_TABLE[p.planet_type].exotic;
  p.precursor_presence = rng.weightedBy(PRECURSOR_PRESENCE, (k) => PRECURSOR_WEIGHTS[k] * (exotic && k !== 'none' ? 3 : 1));
}
