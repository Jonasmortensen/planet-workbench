import type { HazardType } from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

/** Shape of content/world/geography.json. */
export interface GeographyContent {
  hazard_table: Record<HazardType, HazardDef>;
}

const data = contentFile<GeographyContent>('world/geography');

export const HAZARD_TABLE = data.hazard_table;





export type HazardDef = WeightedDef;


