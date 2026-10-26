import type {
  PoiSignificance, TreasureCategory, TreasureRarity, AgeCategory, AppearanceDetail, AtmosphereComposition, Attitude,
  Biome, Biosphere, ClothingStyle, CurrentEventType, Disposition, DistinguishingMark, EventOutcome, FearType, GoalType,
  GovernmentType, HistoricalEventType, Legality, MilitaryDoctrine, MotiveReason, OrgStructure, OrgType, PlanetType,
  PoiType, PoliticalStructure, RelationReason, ScopeLevel, SecretType, SettlementType, SizeClass, SpeechStyle,
  Visibility, Gender,
} from '../../types/enums';
import { contentFile } from '../store';

/**
 * Shape of content/prose/lexicon.json: how each enum value reads in prose.
 * Records are keyed by the full enum, so the schema requires a phrase for
 * every value. Phrases with {target}, {their}, {them} or {they} are filled
 * by the renderer.
 */
export interface LexiconContent {
  planet_type_noun: Record<PlanetType, string>;
  size_adj: Record<SizeClass, string>;
  atmosphere_adj: Record<AtmosphereComposition, string>;
  biome_phrase: Record<Biome, string>;
  biosphere_sentences: Record<Biosphere, string[]>;
  political_phrase: Record<PoliticalStructure, string>;
  government_noun: Record<GovernmentType, string>;
  settlement_noun: Record<SettlementType, string>;
  org_noun: Record<OrgType, string>;
  scope_phrase: Record<ScopeLevel, string>;
  visibility_phrase: Record<Visibility, string>;
  legality_phrase: Record<Legality, string>;
  age_adj: Record<AgeCategory, string>;
  /** Goals as verb phrases ("wants to ..."), with and without a target. */
  goal_phrase: Record<GoalType, { target: string; alone: string }>;
  /** Fears as noun phrases ("fears ..."), with and without a target. */
  fear_phrase: Record<FearType, { target: string; alone: string }>;
  /** Secrets as noun phrases. Only used where secrets are meant to be known (debug views, future reveals). */
  secret_phrase: Record<SecretType, { target: string; alone: string }>;
  reason_phrase: Record<MotiveReason, string>;
  appearance_phrase: Record<AppearanceDetail, string>;
  clothing_phrase: Record<ClothingStyle, string>;
  mark_phrase: Record<DistinguishingMark, string>;
  /** Speech styles as verb phrases; <a/b> picks the singular or plural verb. */
  speech_phrase: Record<SpeechStyle, string>;
  disposition_phrase: Record<Disposition, string>;
  event_noun: Record<HistoricalEventType, string>;
  outcome_phrase: Record<EventOutcome, string>;
  /** Personal life events as past-tense clauses for backstories. */
  life_event_clause: Partial<Record<HistoricalEventType, string[]>>;
  attitude_phrase: Record<Attitude, string>;
  relation_reason_phrase: Record<RelationReason, string>;
  current_event_phrase: Record<CurrentEventType, string>;
  poi_flavor: Record<PoiType, string[]>;
  /** Flavor for places out in the wilds, by status. */
  wild_flavor: Record<'abandoned' | 'forgotten', string[]>;
  wild_significance_phrase: Record<PoiSignificance, string>;
  /** How well known a treasure at a place in the wilds is. */
  wild_treasure_visibility_line: Record<Visibility, string>;
  significance_phrase: Record<PoiSignificance, string>;
  treasure_category_noun: Record<TreasureCategory, string>;
  rarity_phrase: Record<TreasureRarity, string>;
  treasure_visibility_line: Record<Visibility, string>;
  doctrine_phrase: Record<MilitaryDoctrine, string>;
  org_structure_phrase: Record<OrgStructure, string>;
  disposition_tone: Record<string, 'cold' | 'neutral' | 'warm'>;
  /** How much of the planet is sea, by water coverage (0..1). */
  water_phrase: RangePhrases;
  /** Day length, by hours; `locked` for a tidally locked planet. */
  day_length_phrase: RangePhrases & { locked: string };
  /** {name} is the only moon's name, {count} the number of moons. */
  moon_phrase: { none: string; one: string; many: string };
  /** Large numbers, biggest first: the first entry whose `min` the number reaches renders it, {n} being number / `unit`. */
  population_phrase: { min: number; unit: number; text: string }[];
  /** {n} is the number of years. */
  years_ago_phrase: { one: string; many: string };
  /** A span of years ("founded {n} years ago" reads "for {n} years"). {n} is the number of years. */
  years_phrase: { one: string; many: string };
  /** {n} is the temperature in °C without its sign. */
  temperature_phrase: { below_zero: string; other: string };
  /** Pronouns for NPCs by gender, and for organizations. `plural` picks the plural verb form in templates. */
  pronouns: { npc: Record<Gender, PronounSet>; organization: PronounSet };
  /** Where a treasure is. {holder} carries it; {place} keeps it, in {settlement} or out in the wilds near {near}. */
  treasure_where: { carried: string; kept: string; wild: string; wild_forgotten: string };
  /**
   * The {detail} sentence of a treasure built from facts, by category and case. {names} lists its subjects; {name} and
   * {secret} are the NPC whose secret it proves; {org} the organization whose true aims it shows; {settlement},
   * {status} and {poi} describe a mapped place.
   */
  treasure_detail: {
    leverage_secret: string; leverage: string; intel_true_aims: string; intel: string; knowledge: string;
    access_poi: string; access_organization: string; access_other: string;
    map: string; map_hidden: string; map_wild: string; relic_religion: string; relic: string;
  };
  /** One-off phrases. `first_event_fallback` stands in for a planet's first event when it has none; `age_then` has {n}. */
  phrases: { first_event_fallback: string; age_then: string };
}

/**
 * A phrase picked by a number: the first range the value is in (strictly
 * above `above` and strictly below `below`, where given), else `otherwise`.
 */
export interface RangePhrases {
  ranges: { above?: number; below?: number; text: string }[];
  otherwise: string;
}

export interface PronounSet {
  they: string;
  them: string;
  their: string;
  plural: boolean;
}

const data = contentFile<LexiconContent>('prose/lexicon');

export const PLANET_TYPE_NOUN = data.planet_type_noun;
export const SIZE_ADJ = data.size_adj;
export const ATMOSPHERE_ADJ = data.atmosphere_adj;
export const BIOME_PHRASE = data.biome_phrase;
export const BIOSPHERE_SENTENCES = data.biosphere_sentences;
export const POLITICAL_PHRASE = data.political_phrase;
export const GOVERNMENT_NOUN = data.government_noun;
export const SETTLEMENT_NOUN = data.settlement_noun;
export const ORG_NOUN = data.org_noun;
export const SCOPE_PHRASE = data.scope_phrase;
export const VISIBILITY_PHRASE = data.visibility_phrase;
export const LEGALITY_PHRASE = data.legality_phrase;
export const AGE_ADJ = data.age_adj;
export const GOAL_PHRASE = data.goal_phrase;
export const FEAR_PHRASE = data.fear_phrase;
export const SECRET_PHRASE = data.secret_phrase;
export const REASON_PHRASE = data.reason_phrase;
export const APPEARANCE_PHRASE = data.appearance_phrase;
export const CLOTHING_PHRASE = data.clothing_phrase;
export const MARK_PHRASE = data.mark_phrase;
export const SPEECH_PHRASE = data.speech_phrase;
export const DISPOSITION_PHRASE = data.disposition_phrase;
export const EVENT_NOUN = data.event_noun;
export const OUTCOME_PHRASE = data.outcome_phrase;
export const LIFE_EVENT_CLAUSE = data.life_event_clause;
export const ATTITUDE_PHRASE = data.attitude_phrase;
export const RELATION_REASON_PHRASE = data.relation_reason_phrase;
export const CURRENT_EVENT_PHRASE = data.current_event_phrase;
export const POI_FLAVOR = data.poi_flavor;
export const WILD_FLAVOR = data.wild_flavor;
export const WILD_SIGNIFICANCE_PHRASE = data.wild_significance_phrase;
export const WILD_TREASURE_VISIBILITY_LINE = data.wild_treasure_visibility_line;
export const SIGNIFICANCE_PHRASE = data.significance_phrase;
export const TREASURE_CATEGORY_NOUN = data.treasure_category_noun;
export const RARITY_PHRASE = data.rarity_phrase;
export const TREASURE_VISIBILITY_LINE = data.treasure_visibility_line;
export const DOCTRINE_PHRASE = data.doctrine_phrase;
export const ORG_STRUCTURE_PHRASE = data.org_structure_phrase;
export const DISPOSITION_TONE = data.disposition_tone;
export const WATER_PHRASE = data.water_phrase;
export const DAY_LENGTH_PHRASE = data.day_length_phrase;
export const MOON_PHRASE = data.moon_phrase;
export const POPULATION_PHRASE = data.population_phrase;
export const YEARS_AGO_PHRASE = data.years_ago_phrase;
export const YEARS_PHRASE = data.years_phrase;
export const TEMPERATURE_PHRASE = data.temperature_phrase;
export const PRONOUNS = data.pronouns;
export const TREASURE_WHERE = data.treasure_where;
export const TREASURE_DETAIL = data.treasure_detail;
export const PHRASES = data.phrases;

