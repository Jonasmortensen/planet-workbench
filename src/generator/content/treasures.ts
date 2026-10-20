import type { Possession, SecretType, SpecialAbilityType, TreasureCategory, Visibility } from '../types/enums';
import type { NamePattern } from './naming/patterns';
import { contentFile } from './store';

/**
 * Treasures: rare, valuable or dangerous things worth a journey. Physical
 * treasures get coined names; knowledge, intel, leverage, access and maps are
 * built from facts already in the bundle and named after their subjects.
 *
 * Name slots: {epithet} {noun} {root}, and per kind {subject} {npc} {target}
 * {org} {family} {resource} {feature}.
 */
export interface TreasureCategoryDef {
  /** Must name the real entities it is about (subject_refs). */
  needsSubject: boolean;
  /** How widely its existence is known. */
  visibility: Partial<Record<Visibility, number>>;
}

/** Shape of content/society/treasures.json. */
export interface TreasuresContent {
  treasure_table: Record<TreasureCategory, TreasureCategoryDef>;
  treasure_epithets: string[];
  /** Physical nouns per category, by tech band: [low (0-3), mid (4-6), high (7+)]. */
  treasure_nouns: Partial<Record<TreasureCategory, [string[], string[], string[]]>>;
  physical_name_patterns: NamePattern[];
  wealth_name_patterns: NamePattern[];
  relic_name_patterns: NamePattern[];
  resource_name_patterns: NamePattern[];
  /** Leverage: evidence of an NPC's secret. {npc} is the NPC, {target} the secret's target if any. */
  leverage_names: Record<SecretType, NamePattern[]>;
  /** Intel about an organization, settlement, country or person. */
  intel_names: NamePattern[];
  knowledge_names: Record<'religion' | 'species' | 'planet' | 'settlement' | 'organization' | 'country', NamePattern[]>;
  access_names: Record<'organization' | 'poi' | 'country' | 'settlement', NamePattern[]>;
  /** Maps always lead to a real point of interest: out in the wilds, or hidden ways into one in a settlement. */
  map_names: Record<'wild' | 'hidden', NamePattern[]>;
  /** NPCs who are a treasure because of what they can do or know. */
  ability_treasure_names: Partial<Record<SpecialAbilityType, string>>;
  /** Possessions that make an NPC's treasure, and what kind of treasure it is. */
  possession_treasure: Partial<Record<Possession, TreasureCategory>>;
}

const data = contentFile<TreasuresContent>('society/treasures');

export const TREASURE_TABLE = data.treasure_table;
export const TREASURE_EPITHETS = data.treasure_epithets;
export const TREASURE_NOUNS = data.treasure_nouns;
export const PHYSICAL_NAME_PATTERNS = data.physical_name_patterns;
export const WEALTH_NAME_PATTERNS = data.wealth_name_patterns;
export const RELIC_NAME_PATTERNS = data.relic_name_patterns;
export const RESOURCE_NAME_PATTERNS = data.resource_name_patterns;
export const LEVERAGE_NAMES = data.leverage_names;
export const INTEL_NAMES = data.intel_names;
export const KNOWLEDGE_NAMES = data.knowledge_names;
export const ACCESS_NAMES = data.access_names;
export const MAP_NAMES = data.map_names;
export const ABILITY_TREASURE_NAMES = data.ability_treasure_names;
export const POSSESSION_TREASURE = data.possession_treasure;

