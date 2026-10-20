import type {
  AgeCategory, AppearanceDetail, ClothingStyle, DistinguishingMark, Gender, GoverningBody, GovernmentType, Occupation, PoiType, Possession,
  PresenceStrength, Prevalence, Quirk, RelationshipNote, RelationshipType, RoleType, Skill, SocialRank, SpeechStyle, Trait,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface OccupationDef extends WeightedDef {
  rank: SocialRank;
  skills: Partial<Record<Skill, number>>;
  possessions: Partial<Record<Possession, number>>;
  clothing: Partial<Record<ClothingStyle, number>>;
  /** Role types this occupation tends to play in stories. */
  roles: Partial<Record<RoleType, number>>;
  /** Points of interest this occupation works at or owns, most typical first. */
  pois: PoiType[];
}

/** Shape of content/society/npc.json. */
export interface NpcContent {
  occupation_table: Record<Occupation, OccupationDef>;
  trait_table: Record<Trait, TraitDef>;
  quirk_table: Record<Quirk, WeightedDef>;
  appearance_table: Record<AppearanceDetail, WeightedDef>;
  distinguishing_mark_table: Record<DistinguishingMark, WeightedDef>;
  clothing_constraints: Partial<Record<ClothingStyle, WeightedDef>>;
  skill_constraints: Partial<Record<Skill, WeightedDef>>;
  possession_constraints: Partial<Record<Possession, WeightedDef>>;
  /** Typical clothing by social rank (blended with occupation clothing). */
  clothing_by_rank: Record<SocialRank, Partial<Record<ClothingStyle, number>>>;
  /** Base speech style weights, before traits and rank. */
  speech_base: Record<SpeechStyle, number>;
  /** Note keys that fit each relationship type. */
  relationship_note_table: Record<RelationshipType, Partial<Record<RelationshipNote, number>>>;
  /**
   * The type each relationship mirrors to on the other side. Asymmetric pairs
   * mirror to their inverse (parent <-> child); all others to themselves.
   */
  relationship_inverse: Record<RelationshipType, RelationshipType>;
  ruler_occupation: Partial<Record<GovernmentType, Occupation>>;
  body_occupation: Record<GoverningBody, Occupation>;
  presence_weight: Record<PresenceStrength, number>;
  /** Age category thresholds as fractions of species lifespan (upper bounds; null = no limit). */
  age_fractions: [AgeCategory, number | null][];
  genders_by_system: Record<string, Partial<Record<Gender, number>>>;
  rank_wealth: Record<SocialRank, number>;
  ability_chance: Record<Prevalence, number>;
}

const data = contentFile<NpcContent>('society/npc');

export const OCCUPATION_TABLE = data.occupation_table;
export const TRAIT_TABLE = data.trait_table;
export const QUIRK_TABLE = data.quirk_table;
export const APPEARANCE_TABLE = data.appearance_table;
export const DISTINGUISHING_MARK_TABLE = data.distinguishing_mark_table;
export const CLOTHING_CONSTRAINTS = data.clothing_constraints;
export const SKILL_CONSTRAINTS = data.skill_constraints;
export const POSSESSION_CONSTRAINTS = data.possession_constraints;
export const CLOTHING_BY_RANK = data.clothing_by_rank;
export const SPEECH_BASE = data.speech_base;
export const RELATIONSHIP_NOTE_TABLE = data.relationship_note_table;
export const RELATIONSHIP_INVERSE = data.relationship_inverse;
export const RULER_OCCUPATION = data.ruler_occupation;
export const BODY_OCCUPATION = data.body_occupation;
export const PRESENCE_WEIGHT = data.presence_weight;
export const AGE_FRACTIONS = data.age_fractions;
export const GENDERS_BY_SYSTEM = data.genders_by_system;
export const RANK_WEALTH = data.rank_wealth;
export const ABILITY_CHANCE = data.ability_chance;

export interface TraitDef {
  weight: number;
  /** Traits that cannot appear together with this one. */
  opposites: Trait[];
  speech: Partial<Record<SpeechStyle, number>>;
  /** Shift on the disposition scale (hostile .. welcoming). */
  disposition: number;
}

