import type { ReligionKind, ReligionTenet } from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface ReligionKindDef extends WeightedDef {
  /** Which naming pattern family to use. */
  family: 'theistic' | 'mystic' | 'secular' | 'folk';
  /** Whether the faith centers on a named deity, prophet or principle. */
  hasFocus: boolean;
  tenets: Partial<Record<ReligionTenet, number>>;
}

/** Shape of content/society/religion.json. */
export interface ReligionContent {
  religion_kind_table: Record<ReligionKind, ReligionKindDef>;
}

const data = contentFile<ReligionContent>('society/religion');

export const RELIGION_KIND_TABLE = data.religion_kind_table;

