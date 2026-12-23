import type {
  Biome, DefenseType, GarrisonStrength, GoverningBody, Industry, LandUse, LinkType, MarketSize, MilitaryStrength, Mood,
  SettlementType, TechLevel, Terrain,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import type { NamePattern } from './naming/patterns';
import { contentFile } from './store';

export interface SettlementTypeDef extends WeightedDef {
  /** 1 (hamlet) to 5 (capital). Drives POI and NPC counts. */
  size: 1 | 2 | 3 | 4 | 5;
  /**
   * Population: a fixed [min, max] range, or a fraction range of the
   * country's urban population (for capitals and cities).
   */
  pop: { fixed: [number, number] } | { urbanShare: [number, number] };
  /** Biomes this type can be built in. Omitted = any land biome. */
  biomes?: Biome[];
  /** Terrains this type can be built on. Omitted = any land terrain. */
  terrains?: Terrain[];
  governingBodies: Partial<Record<GoverningBody, number>>;
  industries: Partial<Record<Industry, number>>;
  namePatterns: NamePattern[];
  /** Land use multipliers (missing = 1). */
  landUse?: Partial<Record<LandUse, number>>;
}







/** Shape of content/society/settlement.json. */
export interface SettlementContent {
  settlement_type_table: Record<SettlementType, SettlementTypeDef>;
  governing_body_table: Record<GoverningBody, GoverningBodyDef>;
  link_type_table: Record<LinkType, LinkTypeDef>;
  defense_table: Record<DefenseType, WeightedDef>;
  nickname_patterns: NamePattern[];
  /** Nicknames by settlement size (index = size 1..5). */
  nickname_nouns: Record<1 | 2 | 3 | 4 | 5, string[]>;
  /** Mood weights by stability index (0 collapsing .. 5 secure); refined in code by wealth and settlement type. */
  mood_by_stability: Partial<Record<Mood, number[]>>;
  /** Land use weights every settlement starts from. */
  land_use_base: Record<LandUse, number>;
  /** Land use multipliers by the country's tech level (missing = 1). */
  land_use_by_tech: Record<TechLevel, Partial<Record<LandUse, number>>>;
  /** Land use weights each of the settlement's industries adds. */
  land_use_by_industry: Record<Industry, Partial<Record<LandUse, number>>>;
  /** Multiplier on commercial land by market size. */
  land_use_by_market: Record<MarketSize, number>;
  /** Multiplier on military land by garrison strength. */
  land_use_by_garrison: Record<GarrisonStrength, number>;
  /** Multiplier on military land by the country's military strength. */
  land_use_by_military_strength: Record<MilitaryStrength, number>;
}

const data = contentFile<SettlementContent>('society/settlement');

export const SETTLEMENT_TYPE_TABLE = data.settlement_type_table;
export const GOVERNING_BODY_TABLE = data.governing_body_table;
export const LINK_TYPE_TABLE = data.link_type_table;
export const DEFENSE_TABLE = data.defense_table;
export const NICKNAME_PATTERNS = data.nickname_patterns;
export const NICKNAME_NOUNS = data.nickname_nouns;
export const MOOD_BY_STABILITY = data.mood_by_stability;
export const LAND_USE_BASE = data.land_use_base;
export const LAND_USE_BY_TECH = data.land_use_by_tech;
export const LAND_USE_BY_INDUSTRY = data.land_use_by_industry;
export const LAND_USE_BY_MARKET = data.land_use_by_market;
export const LAND_USE_BY_GARRISON = data.land_use_by_garrison;
export const LAND_USE_BY_MILITARY_STRENGTH = data.land_use_by_military_strength;



export interface GoverningBodyDef {
  titles: string[];
}



export interface LinkTypeDef {
  weight: number;
  minTech?: TechLevel;
  maxTech?: TechLevel;
}

















