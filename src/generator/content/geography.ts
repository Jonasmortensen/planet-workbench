import type { FeatureType, HazardType, ResourceType, TradeGood } from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface FeatureDef extends WeightedDef {
  /** Nouns used when naming this feature ("the Weeping {noun}"). */
  nouns: string[];
}

/** Shape of content/world/geography.json. */
export interface GeographyContent {
  feature_table: Record<FeatureType, FeatureDef>;
  resource_table: Record<ResourceType, ResourceDef>;
  hazard_table: Record<HazardType, HazardDef>;
}

const data = contentFile<GeographyContent>('world/geography');

export const FEATURE_TABLE = data.feature_table;
export const RESOURCE_TABLE = data.resource_table;
export const HAZARD_TABLE = data.hazard_table;



export interface ResourceDef extends WeightedDef {
  good: TradeGood;
}



export interface HazardDef extends WeightedDef {
  /** How much this hazard contributes to planet danger (0..3). */
  danger: number;
}


