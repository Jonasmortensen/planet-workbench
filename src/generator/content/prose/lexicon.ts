import type {
  LocationReason, PoiSignificance, TreasureCategory, TreasureRarity,
  AgeCategory, AnomalyType, AppearanceDetail, AtmosphereComposition, Attitude, Biome, Biosphere, ClothingStyle, CurrentEventType,
  Disposition, DistinguishingMark, DistrictType, EventOutcome, FearType, GoalType, GovernmentType, HistoricalEventType,
  Legality, MegastructureCondition, MilitaryDoctrine, MotiveReason, OrgStructure, OrgType, PlanetType, PoiType, PoliticalStructure, QuestType, RelationReason, RumorClaim,
  ScopeLevel, SecretType, SettlementType, SizeClass, SpeechStyle, Terrain, Visibility,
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
  terrain_phrase: Record<Terrain, string>;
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
  quest_phrase: Record<QuestType, string>;
  rumor_phrase: Record<RumorClaim, string>;
  district_flavor: Record<DistrictType, string[]>;
  poi_flavor: Record<PoiType, string[]>;
  /** Flavor for places out in the wilds, by status. */
  wild_flavor: Record<'abandoned' | 'forgotten', string[]>;
  wild_significance_phrase: Record<PoiSignificance, string>;
  /** How well known a treasure at a place in the wilds is. */
  wild_treasure_visibility_line: Record<Visibility, string>;
  /** Why someone is where they are, as a clause after their name ("Varn is at X, {phrase}"). */
  location_reason_phrase: Record<LocationReason, string>;
  significance_phrase: Record<PoiSignificance, string>;
  treasure_category_noun: Record<TreasureCategory, string>;
  rarity_phrase: Record<TreasureRarity, string>;
  treasure_visibility_line: Record<Visibility, string>;
  anomaly_phrase: Record<AnomalyType, string>;
  megastructure_condition_phrase: Record<MegastructureCondition, string>;
  doctrine_phrase: Record<MilitaryDoctrine, string>;
  org_structure_phrase: Record<OrgStructure, string>;
  disposition_tone: Record<string, 'cold' | 'neutral' | 'warm'>;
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
export const TERRAIN_PHRASE = data.terrain_phrase;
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
export const QUEST_PHRASE = data.quest_phrase;
export const RUMOR_PHRASE = data.rumor_phrase;
export const DISTRICT_FLAVOR = data.district_flavor;
export const POI_FLAVOR = data.poi_flavor;
export const WILD_FLAVOR = data.wild_flavor;
export const WILD_SIGNIFICANCE_PHRASE = data.wild_significance_phrase;
export const WILD_TREASURE_VISIBILITY_LINE = data.wild_treasure_visibility_line;
export const LOCATION_REASON_PHRASE = data.location_reason_phrase;
export const SIGNIFICANCE_PHRASE = data.significance_phrase;
export const TREASURE_CATEGORY_NOUN = data.treasure_category_noun;
export const RARITY_PHRASE = data.rarity_phrase;
export const TREASURE_VISIBILITY_LINE = data.treasure_visibility_line;
export const ANOMALY_PHRASE = data.anomaly_phrase;
export const MEGASTRUCTURE_CONDITION_PHRASE = data.megastructure_condition_phrase;
export const DOCTRINE_PHRASE = data.doctrine_phrase;
export const ORG_STRUCTURE_PHRASE = data.org_structure_phrase;
export const DISPOSITION_TONE = data.disposition_tone;

