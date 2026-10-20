import type {
  AtmosphereComposition, Biology, Biosphere, BodyPlan, GenderSystem, LanguageStyle, PlanetType,
} from '../types/enums';
import { contentFile } from './store';

export interface GalacticSpeciesDef {
  weight: number;
  name: string;
  plural: string;
  biology: Biology;
  body_plan: BodyPlan;
  gender_system: GenderSystem;
  lifespan: number;
  /** Comfortable mean surface temperature range in °C. */
  comfort: [number, number];
  breathes: AtmosphereComposition[];
  /** Language styles this species' colonists tend to speak. */
  styles: Partial<Record<LanguageStyle, number>>;
  /** Planet types this species favors as colonists (multipliers). */
  favors?: Partial<Record<PlanetType, number>>;
  blurb: string;
}

/** Shape of content/world/species.json. */
export interface SpeciesContent {
  /** Spacefaring species found across the galaxy. All names are original. */
  galactic_species: Record<string, GalacticSpeciesDef>;
  /** Biology weights for natives, by planet type (overrides) and then by biosphere. */
  native_biology_by_type: Partial<Record<PlanetType, Partial<Record<Biology, number>>>>;
  native_biology_by_biosphere: Partial<Record<Biosphere, Partial<Record<Biology, number>>>>;
  native_biology_table: Record<Biology, NativeBiologyDef>;
  /** Suffixes appended to a generated root when naming a native species (exonym). */
  species_name_suffixes: string[];
}

const data = contentFile<SpeciesContent>('world/species');

export const GALACTIC_SPECIES = data.galactic_species;
export const NATIVE_BIOLOGY_BY_TYPE = data.native_biology_by_type;
export const NATIVE_BIOLOGY_BY_BIOSPHERE = data.native_biology_by_biosphere;
export const NATIVE_BIOLOGY_TABLE = data.native_biology_table;
export const SPECIES_NAME_SUFFIXES = data.species_name_suffixes;

// ---------------------------------------------------------------------------
// Native species generation
// ---------------------------------------------------------------------------

export interface NativeBiologyDef {
  bodyPlans: Partial<Record<BodyPlan, number>>;
  lifespan: [number, number];
  genders: Partial<Record<GenderSystem, number>>;
  /** Native language style tendencies. */
  styles: Partial<Record<LanguageStyle, number>>;
  /** Comfort temperature range width around the planet's mean. */
  comfortSpread: number;
  /** Which atmospheres they breathe, in addition to their homeworld's. */
  breathesExtra: AtmosphereComposition[];
}

