import type {
  AtmosphereComposition, AtmospherePressure, Biome, Biosphere, HazardType, MoonType,
  PlanetType, Seasonality, SizeClass, TechLevel, Terrain,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface PlanetTypeDef extends WeightedDef {
  /** Strange worlds; rare by weight, tagged for stats and prose. */
  exotic: boolean;
  /** Target mean surface temperature range in °C. The orbit is solved to land here. */
  meanTemp: [number, number];
  /** Water coverage range (liquid or frozen). */
  water: [number, number];
  atmospheres: Partial<Record<AtmosphereComposition, number>>;
  pressures: Partial<Record<AtmospherePressure, number>>;
  /** Bulk density relative to a standard rocky world; gravity scales with it. */
  density: number;
  sizes?: Partial<Record<SizeClass, number>>;
  biomes: Partial<Record<Biome, number>>;
  /** Landform weights; independent of the biomes. Sea terrains follow the water coverage instead. */
  terrains: Partial<Record<Terrain, number>>;
  /** Multipliers applied to the derived biosphere weights. */
  biosphereBias?: Partial<Record<Biosphere, number>>;
  /** Internal heat or other warming in °C, added after the greenhouse effect. */
  tempBias?: number;
  /** Lowest tech level a civilization on this world can have (e.g. city worlds). */
  minTech?: TechLevel;
  populationFactor?: number;
  hazardBias?: Partial<Record<HazardType, number>>;
  /** Multiplier on cloud cover (missing = 1). */
  cloudBias?: number;
  /** Multiplier on storminess, before weather hazards add theirs (missing = 1). */
  stormBias?: number;
}

/** Shape of content/world/planet.json. */
export interface PlanetContent {
  planet_type_table: Record<PlanetType, PlanetTypeDef>;
  size_class_table: Record<SizeClass, SizeClassDef>;
  /** Greenhouse warming in kelvin for each pressure class, before composition multiplier. */
  pressure_greenhouse: Record<AtmospherePressure, number>;
  composition_greenhouse: Record<AtmosphereComposition, number>;
  moon_type_table: Record<MoonType, MoonTypeDef>;
  /** Moon count weights, index = number of moons (capped by size class). */
  moon_count_weights: number[];
  /** Seasonality from axial tilt in degrees (upper bound exclusive). */
  seasonality_by_tilt: { maxTilt: number; value: 'none' | 'mild' | 'moderate' | 'strong' | 'extreme' }[];
  spread_by_pressure: Record<AtmospherePressure, number>;
  spread_by_season: Record<Seasonality, number>;
  /** Most cloud cover the air can hold, by pressure (0..1). */
  cloud_by_pressure: Record<AtmospherePressure, number>;
  /** Haze that is not water cloud (smog, sulfur, spores), by composition (0..1). Overlaps with water clouds. */
  haze_by_composition: Record<AtmosphereComposition, number>;
  /** How much energy weather can have, by pressure (0..1). */
  storm_by_pressure: Record<AtmospherePressure, number>;
}

const data = contentFile<PlanetContent>('world/planet');

export const PLANET_TYPE_TABLE = data.planet_type_table;
export const SIZE_CLASS_TABLE = data.size_class_table;
export const PRESSURE_GREENHOUSE = data.pressure_greenhouse;
export const COMPOSITION_GREENHOUSE = data.composition_greenhouse;
export const MOON_TYPE_TABLE = data.moon_type_table;
export const MOON_COUNT_WEIGHTS = data.moon_count_weights;
export const SEASONALITY_BY_TILT = data.seasonality_by_tilt;
export const SPREAD_BY_PRESSURE = data.spread_by_pressure;
export const SPREAD_BY_SEASON = data.spread_by_season;
export const CLOUD_BY_PRESSURE = data.cloud_by_pressure;
export const HAZE_BY_COMPOSITION = data.haze_by_composition;
export const STORM_BY_PRESSURE = data.storm_by_pressure;

export interface SizeClassDef {
  weight: number;
  radiusKm: [number, number];
  maxMoons: number;
}

export interface MoonTypeDef extends WeightedDef {
  sizes: SizeClass[];
}

