import { createHash } from 'node:crypto';
import { generatePlanet } from '../src/generator';

/**
 * Golden outputs: a hash per seed of the full bundle (including rendered
 * prose). Content changes that are meant to change output regenerate the
 * file with `npm run golden:update`.
 */
export const GOLDEN_PATH = new URL('./golden.json', import.meta.url);

export const GOLDEN_SEEDS = [
  ...Array.from({ length: 150 }, (_, i) => `golden-${i}`),
  'alpha', 'beta', '12345', 'a long seed with spaces', '22',
];

const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

export function computeGolden(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const seed of GOLDEN_SEEDS) {
    const b = generatePlanet(seed);
    out[seed] = hash(JSON.stringify(b));
  }
  return out;
}
