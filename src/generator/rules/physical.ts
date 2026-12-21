import { BIOME_TABLE } from '../content/biomes';
import { PLANET_TYPE_TABLE } from '../content/planet';
import type { Planet } from '../types/entities';
import { ATMOSPHERE_PRESSURES, SIZE_CLASSES, type Biome } from '../types/enums';

/**
 * Physical consistency rules. The generator is built to respect them; the
 * validator warns when a planet breaks one.
 */
export interface PhysicalRule {
  /** Stable id, used in the validation code ("physical.<code>"). */
  code: string;
  describe: string;
  violated(p: Planet): boolean;
}

/** Reference radius for 1.0 g at density 1.0. */
export const STANDARD_RADIUS_KM = 1500;

/** Equilibrium temperature in kelvin at insolation 1.0 with no atmosphere. */
export const BASE_EQUILIBRIUM_K = 255;

/** Whether a biome is open sea (water 'sea' in world/biomes.json): the ocean. */
export function isSeaBiome(b: Biome): boolean {
  return BIOME_TABLE[b].water === 'sea';
}

/** Liquid water exists where the planet has a sea biome. */
export function hasLiquidWater(p: Pick<Planet, 'biomes'>): boolean {
  return p.biomes.some((b) => isSeaBiome(b.biome) && b.share > 0);
}

export function pressureIndex(p: Pick<Planet, 'atmosphere'>): number {
  return ATMOSPHERE_PRESSURES.indexOf(p.atmosphere.pressure);
}

export function hasAtmosphere(p: Pick<Planet, 'atmosphere'>): boolean {
  return pressureIndex(p) >= ATMOSPHERE_PRESSURES.indexOf('thin');
}

export function expectedGravity(p: Pick<Planet, 'radius_km' | 'planet_type'>): number {
  return (p.radius_km / STANDARD_RADIUS_KM) * PLANET_TYPE_TABLE[p.planet_type].density;
}

export const PHYSICAL_RULES: PhysicalRule[] = [
  {
    code: 'gravity_mismatch',
    describe: 'Surface gravity is far from what size and density predict',
    violated: (p) => {
      const ratio = p.gravity / expectedGravity(p);
      return ratio < 0.75 || ratio > 1.33;
    },
  },
  {
    code: 'atmosphere_retention',
    describe: 'Atmosphere is too thick for a body this small to hold',
    violated: (p) => {
      const size = SIZE_CLASSES.indexOf(p.size_class);
      const pressure = pressureIndex(p);
      return (size === 0 && pressure >= ATMOSPHERE_PRESSURES.indexOf('standard'))
        || (size === 1 && pressure >= ATMOSPHERE_PRESSURES.indexOf('crushing'));
    },
  },
  {
    code: 'impossible_liquid_water',
    describe: 'Liquid oceans exist where water should be frozen, boiled away or lost to vacuum',
    violated: (p) => hasLiquidWater(p)
      && (p.temperature_range.mean < -25 || p.temperature_range.mean > 100
        || pressureIndex(p) <= ATMOSPHERE_PRESSURES.indexOf('trace')),
  },
  {
    code: 'life_against_odds',
    describe: 'A complex biosphere thrives without liquid water, air or survivable temperatures',
    violated: (p) => (p.biosphere === 'complex' || p.biosphere === 'lush')
      && (pressureIndex(p) <= ATMOSPHERE_PRESSURES.indexOf('trace')
        || p.temperature_range.mean < -40
        || p.temperature_range.mean > 70
        || !hasLiquidWater(p)),
  },
  {
    code: 'unexplained_oxygen',
    describe: 'Breathable air with no biosphere to produce it',
    violated: (p) => p.atmosphere.composition === 'breathable' && p.biosphere === 'none',
  },
  {
    code: 'climate_mismatch',
    describe: 'Mean temperature is far outside what this planet type implies',
    violated: (p) => {
      const [lo, hi] = PLANET_TYPE_TABLE[p.planet_type].meanTemp;
      return p.temperature_range.mean < lo - 15 || p.temperature_range.mean > hi + 15;
    },
  },
  {
    code: 'impossible_rotation',
    describe: 'The planet spins faster than it should be able to hold together',
    violated: (p) => !p.tidally_locked && p.day_length_hours < 4,
  },
];
