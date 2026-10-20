import type {
  AnomalyType, Builder, ExplanationKey, MegastructureCondition, MegastructureType, PrecursorPresence,
  Prevalence, SpecialAbilityType,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface AnomalyDef extends WeightedDef {
  /**
   * Physical anomalies are never rolled as flavor; they are recorded only when
   * a rule in rules/physical.ts detects the matching inconsistency.
   */
  physical: boolean;
  explanations: Partial<Record<ExplanationKey, number>>;
}

/** Shape of content/world/oddities.json. */
export interface OdditiesContent {
  anomaly_table: Record<AnomalyType, AnomalyDef>;
  anomaly_count_weights: number[];
  precursor_weights: Record<PrecursorPresence, number>;
  megastructure_table: Record<MegastructureType, MegastructureDef>;
  megastructure_condition_weights: Record<Builder, Partial<Record<MegastructureCondition, number>>>;
  /** Chance of 0, 1, 2 megastructures. */
  megastructure_count_weights: number[];
  special_ability_table: Record<SpecialAbilityType, WeightedDef>;
  /** Chance of 0, 1, 2 special abilities. */
  special_ability_count_weights: number[];
  prevalence_weights: Record<Prevalence, number>;
}

const data = contentFile<OdditiesContent>('world/oddities');

export const ANOMALY_TABLE = data.anomaly_table;
export const ANOMALY_COUNT_WEIGHTS = data.anomaly_count_weights;
export const PRECURSOR_WEIGHTS = data.precursor_weights;
export const MEGASTRUCTURE_TABLE = data.megastructure_table;
export const MEGASTRUCTURE_CONDITION_WEIGHTS = data.megastructure_condition_weights;
export const MEGASTRUCTURE_COUNT_WEIGHTS = data.megastructure_count_weights;
export const SPECIAL_ABILITY_TABLE = data.special_ability_table;
export const SPECIAL_ABILITY_COUNT_WEIGHTS = data.special_ability_count_weights;
export const PREVALENCE_WEIGHTS = data.prevalence_weights;

export interface MegastructureDef extends WeightedDef {
  nouns: string[];
  /** Minimum tech level for natives or colonists to have built it. */
  minTech: number;
}

