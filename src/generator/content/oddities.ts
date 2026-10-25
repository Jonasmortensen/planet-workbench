import type { PrecursorPresence } from '../types/enums';
import { contentFile } from './store';

/** Shape of content/world/oddities.json. */
export interface OdditiesContent {
  precursor_weights: Record<PrecursorPresence, number>;
}

const data = contentFile<OdditiesContent>('world/oddities');

export const PRECURSOR_WEIGHTS = data.precursor_weights;
