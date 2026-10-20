import type {
  GalacticConnectivity, GalacticFaction, PoliticalStructure, SettlementOrigin, StabilityLevel, TradeGood,
} from '../types/enums';
import { contentFile } from './store';

export interface SettlementOriginWeights {
  /** When the planet has native sapients. */
  withNatives: Partial<Record<SettlementOrigin, number>>;
  /** When it does not. */
  withoutNatives: Partial<Record<SettlementOrigin, number>>;
}

/** Shape of content/world/civilization.json. */
export interface CivilizationContent {
  tech_level_labels: string[];
  /** Tech level weights (index = tech level) by settlement origin. */
  tech_weights_by_origin: Record<SettlementOrigin, number[]>;
  settlement_origin_weights: SettlementOriginWeights;
  political_structure_table: Record<PoliticalStructure, PoliticalStructureDef>;
  /** Connectivity weights by settlement origin. Tech level then shifts them (see steps/planet/civilization). */
  connectivity_by_origin: Record<SettlementOrigin, Partial<Record<GalacticConnectivity, number>>>;
  faction_table: Record<GalacticFaction, FactionDef>;
  /** Goods produced at each tech band, for exports: [0-3, 4-6, 7-10]. */
  tech_goods: [TradeGood[], TradeGood[], TradeGood[]];
  /** Population density per km² of habitable land, by tech level. */
  density_by_tech: number[];
}

const data = contentFile<CivilizationContent>('world/civilization');

export const TECH_LEVEL_LABELS = data.tech_level_labels;
export const TECH_WEIGHTS_BY_ORIGIN = data.tech_weights_by_origin;
export const SETTLEMENT_ORIGIN_WEIGHTS = data.settlement_origin_weights;
export const POLITICAL_STRUCTURE_TABLE = data.political_structure_table;
export const CONNECTIVITY_BY_ORIGIN = data.connectivity_by_origin;
export const FACTION_TABLE = data.faction_table;
export const TECH_GOODS = data.tech_goods;
export const DENSITY_BY_TECH = data.density_by_tech;

export interface PoliticalStructureDef {
  /** Weights by tech band: [0-3, 4-6, 7-10]. */
  weightByTech: [number, number, number];
  stability: Partial<Record<StabilityLevel, number>>;
  hasWorldGovernment: boolean;
}

export interface FactionDef {
  name: string;
  weight: number;
  /** Minimum connectivity index (CONNECTIVITY_LEVELS) for a planet to be a member. */
  minConnectivity: number;
  description: string;
}

