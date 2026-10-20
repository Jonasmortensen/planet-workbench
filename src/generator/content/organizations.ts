import type {
  GoalType, Legality, Occupation, OrgActivity, OrgResource, OrgStructure, OrgType, Recruitment, ScopeLevel, Visibility,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import type { NamePattern } from './naming/patterns';
import { contentFile } from './store';

export interface OrgCounts {
  planet: [number, number];
  country: [number, number];
  /** By settlement size (1..5). */
  settlement: Record<number, [number, number]>;
}

export interface OrgTypeDef extends WeightedDef {
  /** Weight per scope level (missing = never at that scope). */
  scopes: Partial<Record<ScopeLevel, number>>;
  visibility: Partial<Record<Visibility, number>>;
  legality: Partial<Record<Legality, number>>;
  structures: Partial<Record<OrgStructure, number>>;
  recruitment: Partial<Record<Recruitment, number>>;
  leaderTitles: string[];
  /** Alternative rank ladders, lowest rank first. */
  ranks: string[][];
  /** Nouns for names ("the Ashen {noun}"). */
  nouns: string[];
  activities: Partial<Record<OrgActivity, number>>;
  resources: Partial<Record<OrgResource, number>>;
  goals: Partial<Record<GoalType, number>>;
  /** Occupations of leaders and members. */
  occupations: Partial<Record<Occupation, number>>;
  /** Emblems for symbol descriptions. */
  emblems: string[];
}

/** Shape of content/society/organizations.json. */
export interface OrganizationsContent {
  org_type_table: Record<OrgType, OrgTypeDef>;
  org_name_patterns: NamePattern[];
  org_motto_patterns: NamePattern[];
  /** Adjectives fit for mottos ("Ever watchful, ever faithful"). */
  motto_virtues: string[];
  /** Org counts. Settlement-scope counts depend on settlement size (1..5). */
  org_counts: OrgCounts;
}

const data = contentFile<OrganizationsContent>('society/organizations');

export const ORG_TYPE_TABLE = data.org_type_table;
export const ORG_NAME_PATTERNS = data.org_name_patterns;
export const ORG_MOTTO_PATTERNS = data.org_motto_patterns;
export const MOTTO_VIRTUES = data.motto_virtues;
export const ORG_COUNTS = data.org_counts;

