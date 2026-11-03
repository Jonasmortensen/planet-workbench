import { GENERATOR_VERSION, generateSettlements, generateWorld, type PlanetBundle } from '../../src/generator';
import { Rng, cyrb128, deriveSeed, hashHex, normalizeShares } from '../../src/generator/rng';
import { emptyPlanet, generatePlanetStep } from '../../src/generator/steps/planet';
import { mockDistribution, mockLandscape } from '../../src/mock';
import { contentHash } from './paths';

/**
 * Export what the C# port checks itself against: RNG sequences, and for a set
 * of seeds the bundle after each stage plus the mock placement answers.
 * Run after a generator change that is meant to change output, then bring the
 * port in line until its tests pass.
 */

const BUNDLE_SEEDS = [...Array.from({ length: 40 }, (_, i) => `golden-${i}`), 'alpha', 'beta', '12345', 'a long seed with spaces'];
/** Seeds for the planet step alone: enough to reach rare branches (airless worlds, creoles, odd planet types). */
const PLANET_SEEDS = Array.from({ length: 300 }, (_, i) => `planet-${i}`);
const RNG_SEEDS = ['alpha', '', 'a long seed with spaces', 'ünïcødé ☃', '12345', 'golden-0::planet'];

type Op = { op: string; args: unknown[]; result: unknown };

function rngOps(seed: string): Op[] {
  const r = new Rng(seed);
  const ops: Op[] = [];
  const run = (op: string, args: unknown[], fn: () => unknown) => ops.push({ op, args, result: fn() });
  const entries: [string, number][] = [['a', 1], ['b', 0], ['c', 2.5], ['d', 0.5]];
  const weighted = () => entries.map(([value, weight]) => ({ value, weight }));
  const items = Array.from({ length: 10 }, (_, i) => i);

  for (let i = 0; i < 8; i++) run('next', [], () => r.next());
  for (let i = 0; i < 3; i++) run('float', [-3, 7], () => r.float(-3, 7));
  for (let i = 0; i < 5; i++) run('int', [1, 6], () => r.int(1, 6));
  for (let i = 0; i < 3; i++) run('int', [-10, 10], () => r.int(-10, 10));
  run('int', [0, 0], () => r.int(0, 0));
  for (let i = 0; i < 5; i++) run('chance', [0.3], () => r.chance(0.3));
  for (let i = 0; i < 3; i++) run('pick', [['a', 'b', 'c', 'd', 'e']], () => r.pick(['a', 'b', 'c', 'd', 'e']));
  for (let i = 0; i < 5; i++) run('weighted', [entries], () => r.weighted(weighted()));
  run('shuffle', [items], () => r.shuffle(items));
  run('sample', [items, 4], () => r.sample(items, 4));
  run('sample', [items, 20], () => r.sample(items, 20));
  run('weightedSample', [entries, 2], () => r.weightedSample(weighted(), 2));
  run('weightedSample', [entries, 10], () => r.weightedSample(weighted(), 10));
  for (let i = 0; i < 4; i++) run('normal', [0, 1], () => r.normal());
  run('normal', [10, 3], () => r.normal(10, 3));
  for (let i = 0; i < 3; i++) run('normalClamped', [0, 1, -0.5, 0.5], () => r.normalClamped(0, 1, -0.5, 0.5));
  run('shares', [5, 1], () => r.shares(5));
  run('shares', [3, 0.7], () => r.shares(3, 0.7));
  run('shares', [4, 1.6], () => r.shares(4, 1.6));
  run('shares', [0, 1], () => r.shares(0));
  run('childSeed', ['planet'], () => r.childSeed('planet'));
  run('fork', ['physical'], () => {
    const f = r.fork('physical');
    return { seed: f.seed, next: [f.next(), f.next(), f.next()] };
  });
  run('next', [], () => r.next());
  return ops;
}

function rngFixture() {
  const strings = ['', 'a', 'alpha', 'a long seed with spaces', 'ünïcødé ☃', 'golden-17::planet'];
  return {
    hashes: strings.map((s) => ({ input: s, cyrb128: cyrb128(s), hashHex: hashHex(s), deriveSeed: deriveSeed(s, 'key') })),
    normalizeShares: [
      { weights: [1, 1, 1], total: 1 },
      { weights: [3, 1, 0.5, 0.25], total: 1 },
      { weights: [0.2, 0.7], total: 0.62 },
      { weights: [1000, 1, 0.001], total: 1 },
      { weights: [0, 0], total: 1 },
    ].map((c) => ({ ...c, result: normalizeShares(c.weights, c.total) })),
    streams: RNG_SEEDS.map((seed) => ({ seed, ops: rngOps(seed) })),
  };
}

/**
 * The world stage stopped after its first step, the planet. Later steps add
 * languages and faiths, so this is what the planet step alone must produce.
 * Built the way generateWorld builds it.
 */
function planetStage(seed: string) {
  const root = new Rng(seed);
  const bundle: PlanetBundle = {
    generator_version: GENERATOR_VERSION, seed, stage: 'world', planet: emptyPlanet(root.childSeed('planet')),
    countries: {}, settlements: {}, organizations: {}, npcs: {}, species: {}, languages: {}, religions: {}, pois: {},
    treasures: {}, validation: [],
  };
  generatePlanetStep(bundle, root.fork('planet'));
  return { planet: bundle.planet, species: bundle.species, languages: bundle.languages, religions: bundle.religions };
}

/** Every fixture file, by path relative to the fixtures folder, as written to disk. */
export function buildFixtures(): Map<string, string> {
  const files = new Map<string, string>();
  const add = (name: string, data: unknown) => files.set(name, `${JSON.stringify(data)}\n`);
  add('index.json', { generator_version: GENERATOR_VERSION, content_hash: contentHash(), bundle_seeds: BUNDLE_SEEDS });
  add('rng.json', rngFixture());
  add('planets.json', PLANET_SEEDS.map((seed) => ({ seed, ...planetStage(seed) })));
  BUNDLE_SEEDS.forEach((seed, i) => {
    const world = generateWorld(seed);
    const landscape = mockLandscape(world);
    const settlements = generateSettlements(world, landscape);
    const distribution = mockDistribution(settlements);
    add(`bundles/${i}.json`, { seed, planet_stage: planetStage(seed), world, landscape, settlements, distribution });
  });
  return files;
}
