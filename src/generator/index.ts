/**
 * Planet generator: a pure, deterministic library. No DOM, no browser APIs,
 * no unseeded randomness, no clock.
 *
 * Generation runs in three stages, with an external placement system in
 * between that owns the physical map:
 *
 *   generateWorld(seed)                    planet, peoples, faiths, nations (no territory)
 *     -> landscape system places the countries          (Landscape)
 *   generateSettlements(world, landscape)  populations, settlements (no positions)
 *     -> distribution system places the settlements     (Distribution)
 *   generateSociety(settled, distribution) connections, organizations, NPCs, places, prose
 *
 * Each stage returns a new bundle and never changes its input. The same seed,
 * generator version and placement answers always give the same bundle.
 */
import { Rng } from './rng';
import { generateConnectionsStep } from './steps/connections';
import { generateCountriesStep, settleCountriesStep } from './steps/countries';
import { emptyPlanet, generatePlanetStep } from './steps/planet';
import { generateCurrentEventsStep } from './steps/currentEvents';
import { renderStep } from './render';
import { generateLeadersStep } from './steps/leaders';
import { generateMotivesStep } from './steps/motives';
import { generateNotablesStep } from './steps/notables';
import { generateOrganizationsStep } from './steps/organizations';
import { generatePlacesStep } from './steps/places';
import { generateRelationshipsStep } from './steps/relationships';
import { generateKeyBuildingsStep } from './steps/keyBuildings';
import { generateSettlementsStep } from './steps/settlements';
import type { GenerationStage, PlanetBundle } from './types/entities';
import type { Distribution, Landscape } from './types/placement';
import { applyLandscape, checkDistribution } from './placement';
import { validate } from './validate';

export const GENERATOR_VERSION = '0.14.0';

type Step = { key: string; run: (bundle: PlanetBundle, rng: Rng) => void };

/** Steps per stage, in order. Each receives the bundle built so far and its own stream. */
const WORLD: Step[] = [
  { key: 'planet', run: generatePlanetStep },
  { key: 'countries', run: generateCountriesStep },
];
const SETTLEMENTS: Step[] = [
  { key: 'territory', run: settleCountriesStep },
  { key: 'settlements', run: generateSettlementsStep },
  { key: 'key_buildings', run: generateKeyBuildingsStep },
];
const SOCIETY: Step[] = [
  { key: 'organizations', run: generateOrganizationsStep },
  { key: 'current-events', run: generateCurrentEventsStep },
  { key: 'leaders', run: generateLeadersStep },
  { key: 'notables', run: generateNotablesStep },
  { key: 'relationships', run: generateRelationshipsStep },
  { key: 'motives', run: generateMotivesStep },
  { key: 'places', run: generatePlacesStep },
  { key: 'render', run: renderStep },
];

function runSteps(bundle: PlanetBundle, steps: Step[]): void {
  const root = new Rng(bundle.seed);
  for (const step of steps) step.run(bundle, root.fork(step.key));
}

function requireStage(bundle: PlanetBundle, stage: GenerationStage, call: string): void {
  if (bundle.stage !== stage) throw new Error(`${call} needs a bundle at the "${stage}" stage, got "${bundle.stage}"`);
  if (bundle.generator_version !== GENERATOR_VERSION) {
    throw new Error(`${call} got a bundle from generator ${bundle.generator_version}; this is ${GENERATOR_VERSION}`);
  }
}

/** Stage 1: the planet, its peoples and faiths, and its nations, without territory. */
export function generateWorld(seed: string): PlanetBundle {
  const root = new Rng(seed);
  const bundle: PlanetBundle = {
    generator_version: GENERATOR_VERSION,
    seed,
    stage: 'world',
    planet: emptyPlanet(root.childSeed('planet')),
    countries: {},
    settlements: {},
    organizations: {},
    npcs: {},
    species: {},
    languages: {},
    religions: {},
    pois: {},
    treasures: {},
    validation: [],
  };
  runSteps(bundle, WORLD);
  return bundle;
}

/** Stage 2: country populations and history, and every settlement, once the landscape system has placed the countries. */
export function generateSettlements(world: PlanetBundle, landscape: Landscape): PlanetBundle {
  requireStage(world, 'world', 'generateSettlements');
  const bundle = structuredClone(world);
  applyLandscape(bundle, landscape);
  runSteps(bundle, SETTLEMENTS);
  bundle.stage = 'settlements';
  return bundle;
}

/** Stage 3: everything else, once the distribution system has placed the settlements. Ends with validation. */
export function generateSociety(settled: PlanetBundle, distribution: Distribution): PlanetBundle {
  requireStage(settled, 'settlements', 'generateSociety');
  checkDistribution(settled, distribution);
  const bundle = structuredClone(settled);
  generateConnectionsStep(bundle, new Rng(bundle.seed).fork('connections'), distribution);
  runSteps(bundle, SOCIETY);
  bundle.stage = 'complete';
  bundle.validation = validate(bundle);
  return bundle;
}

export { validate } from './validate';
export { holderId, isSurprising, npcsAt, treasureSite, treasuresAt, treasuresCarriedBy } from './rules/places';
export * from './types';
