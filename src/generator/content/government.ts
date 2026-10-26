import type {
  CultureValue, GoverningBody, GovernmentType, MilitaryDoctrine, PoliticalStructure, SettlementOrigin, SocialStructure,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface GovernmentDef extends WeightedDef {
  /** A monarchy: countries of this type usually get a royal house, and noble houses are common. */
  monarchy?: boolean;
  /** Weight multipliers by planetary political structure (missing = 1). */
  structures: Partial<Record<PoliticalStructure, number>>;
  origins?: Partial<Record<SettlementOrigin, number>>;
  /** Gender-neutral ruler titles. */
  rulerTitles: string[];
  /** Nouns for the state in country names ("Kingdom of X", "X Republic"). */
  stateNouns: string[];
  /** Shifts on ordered scales relative to the planet baseline. */
  law: number;
  freedom: number;
  stability: number;
  values: Partial<Record<CultureValue, number>>;
  socialStructures: Partial<Record<SocialStructure, number>>;
  /** Default governing bodies for settlements in a country of this type. */
  governingBodies: Partial<Record<GoverningBody, number>>;
}

/** Shape of content/society/government.json. */
export interface GovernmentContent {
  government_table: Record<GovernmentType, GovernmentDef>;
  military_doctrine_table: Record<MilitaryDoctrine, MilitaryDoctrineDef>;
}

const data = contentFile<GovernmentContent>('society/government');

export const GOVERNMENT_TABLE = data.government_table;
export const MILITARY_DOCTRINE_TABLE = data.military_doctrine_table;

export interface MilitaryDoctrineDef extends WeightedDef {
  /** Multiplier on military strength. */
  strength: number;
}

