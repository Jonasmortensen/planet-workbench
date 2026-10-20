import { createHash } from 'node:crypto';
import { generatePlanet, type PlanetBundle } from '../src/generator';
import { GENERIC_OPTIONS, aboutOption, applyTurn, ask, createKnowledge, meet, randomNpc } from '../src/explore';
import { Rng } from '../src/generator/rng';

/**
 * Golden outputs: a hash per seed of the full bundle (including rendered
 * prose) and of a scripted explorer session. Content changes that are meant
 * to change output regenerate the file with `npm run golden:update`.
 */
export const GOLDEN_PATH = new URL('./golden.json', import.meta.url);

export const GOLDEN_SEEDS = [
  ...Array.from({ length: 150 }, (_, i) => `golden-${i}`),
  'alpha', 'beta', '12345', 'a long seed with spaces', '22',
];

const EXPLORE_SEEDS = GOLDEN_SEEDS.slice(0, 20);

const hash = (s: string) => createHash('sha256').update(s).digest('hex').slice(0, 16);

function transcript(b: PlanetBundle, seed: string): string[] {
  const rng = new Rng(`explore-${seed}`);
  let k = createKnowledge(b);
  let npc = randomNpc(b, k, rng.next());
  k = meet(b, k, npc).knowledge;
  const lines: string[] = [];
  for (let i = 0; i < 40; i++) {
    if (rng.chance(0.15)) {
      npc = randomNpc(b, k, rng.next());
      k = meet(b, k, npc).knowledge;
    }
    const option = rng.chance(0.5) ? rng.pick(GENERIC_OPTIONS) : aboutOption(b, rng.pick(Object.keys(k.entities)));
    const turn = ask(b, k, npc, option);
    lines.push(`${option.label} => ${turn.answer}`);
    k = applyTurn(b, k, turn);
    if (turn.referral && rng.chance(0.7)) {
      npc = turn.referral;
      k = meet(b, k, npc).knowledge;
    }
  }
  return lines;
}

export function computeGolden(): Record<string, string> {
  const out: Record<string, string> = {};
  for (const seed of GOLDEN_SEEDS) {
    const b = generatePlanet(seed);
    out[seed] = hash(JSON.stringify(b));
    if (EXPLORE_SEEDS.includes(seed)) out[`explore:${seed}`] = hash(transcript(b, seed).join('\n'));
  }
  return out;
}
