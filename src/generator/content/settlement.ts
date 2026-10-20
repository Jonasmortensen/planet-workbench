import type {
  Biome, DefenseType, DistrictType, GoverningBody, Industry, LinkType, Mood, SettlementType, Terrain,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import type { NamePattern } from './naming/patterns';
import { contentFile } from './store';

export interface SettlementTypeDef extends WeightedDef {
  /** 1 (hamlet) to 5 (capital). Drives district, POI and NPC counts. */
  size: 1 | 2 | 3 | 4 | 5;
  /**
   * Population: a fixed [min, max] range, or a fraction range of the
   * country's urban population (for capitals and cities).
   */
  pop: { fixed: [number, number] } | { urbanShare: [number, number] };
  /** Biomes this type can be built in. Omitted = any land biome. */
  biomes?: Biome[];
  /** Terrain override; otherwise terrain comes from the biome. */
  terrains?: Terrain[];
  governingBodies: Partial<Record<GoverningBody, number>>;
  industries: Partial<Record<Industry, number>>;
  /** District weight multipliers for this type. */
  districts: Partial<Record<DistrictType, number>>;
  namePatterns: NamePattern[];
}







/** Shape of content/society/settlement.json. */
export interface SettlementContent {
  settlement_type_table: Record<SettlementType, SettlementTypeDef>;
  governing_body_table: Record<GoverningBody, GoverningBodyDef>;
  link_type_table: Record<LinkType, LinkTypeDef>;
  defense_table: Record<DefenseType, WeightedDef>;
  district_table: Record<DistrictType, DistrictDef>;
  district_name_patterns: NamePattern[];
  nickname_patterns: NamePattern[];
  /** Nicknames by settlement size (index = size 1..5). */
  nickname_nouns: Record<1 | 2 | 3 | 4 | 5, string[]>;
  /** Mood weights by stability index (0 collapsing .. 5 secure); refined in code by wealth and danger. */
  mood_by_stability: Partial<Record<Mood, number[]>>;
  /** Landform words that fit each terrain, for settlement names and nicknames ("the Jewel of the {landform}"). */
  terrain_landforms: Record<Terrain, string[]>;
}

const data = contentFile<SettlementContent>('society/settlement');

export const SETTLEMENT_TYPE_TABLE = data.settlement_type_table;
export const GOVERNING_BODY_TABLE = data.governing_body_table;
export const LINK_TYPE_TABLE = data.link_type_table;
export const DEFENSE_TABLE = data.defense_table;
export const DISTRICT_TABLE = data.district_table;
export const DISTRICT_NAME_PATTERNS = data.district_name_patterns;
export const NICKNAME_PATTERNS = data.nickname_patterns;
export const NICKNAME_NOUNS = data.nickname_nouns;
export const MOOD_BY_STABILITY = data.mood_by_stability;
export const TERRAIN_LANDFORMS = data.terrain_landforms;



export interface GoverningBodyDef {
  titles: string[];
}



export interface LinkTypeDef {
  weight: number;
  minTech: number;
  maxTech: number;
}





export interface DistrictDef extends WeightedDef {
  nouns: string[];
  /** Minimum settlement size. */
  minSize: number;
}












