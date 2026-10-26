import type {
  CultureValue, GoalType, GoverningBody, GovernmentType, MilitaryDoctrine, Mood, OrgType, PoliticalStructure, SettlementOrigin,
  SettlementType, SocialStructure, StateRole,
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

  // How the government shapes the rest of the country. All are optional; maps are multipliers (missing = 1) unless noted.

  /** Weight multiplier when the country's main faith is devout (held by over 55%, and not secular). */
  devout?: number;
  /** Military doctrine weight multipliers. */
  doctrines?: Partial<Record<MilitaryDoctrine, number>>;
  /**
   * State organizations the country gets, with the chance (0..1) of each: state_church is a church of the main faith,
   * state_corporation a corporation, royal_house a noble house.
   */
  stateOrgs?: Partial<Record<StateRole, number>>;
  /** Weight multipliers for country-scope organization types. */
  orgTypes?: Partial<Record<OrgType, number>>;
  /** Multipliers on the weight of organizations of these types being outlawed in the country. */
  outlawed?: Partial<Record<OrgType, number>>;
  /** Added to the relation score between the country and organizations of these types; negative is hostile. */
  orgRelations?: Partial<Record<OrgType, number>>;
  /** Settlement type weight multipliers. */
  settlementTypes?: Partial<Record<SettlementType, number>>;
  /** Settlement mood weight multipliers. A monastery is pious anyway: for it, the larger of 4 and this pious multiplier applies. */
  moods?: Partial<Record<Mood, number>>;
  /** Multipliers on the goals of the country's ruler. */
  leaderGoals?: Partial<Record<GoalType, number>>;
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

