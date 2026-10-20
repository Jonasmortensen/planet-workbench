import type { EventOutcome, HistoricalEventType } from '../types/enums';
import type { Constraints } from './constraints';
import { contentFile } from './store';

export type EventScope = 'planet' | 'country' | 'settlement' | 'organization' | 'npc';

export interface HistoricalEventDef {
  /** Weight per scope; missing scope means the event never occurs at that scope. */
  weights: Partial<Record<EventScope, number>>;
  outcomes: Partial<Record<EventOutcome, number>>;
  constraints?: Constraints;
  /** Event can only happen once per timeline (e.g. colonization). */
  unique?: boolean;
}

/** Shape of content/world/history.json. */
export interface HistoryContent {
  historical_event_table: Record<HistoricalEventType, HistoricalEventDef>;
  /** Event types that pull several countries in when they happen planet-wide. */
  multi_country_events: HistoricalEventType[];
  single_country_events: HistoricalEventType[];
  /** Event types that naturally involve a faith. */
  faith_events: HistoricalEventType[];
  /** Event types that naturally involve a species. */
  species_events: HistoricalEventType[];
  personal_events: HistoricalEventType[];
}

const data = contentFile<HistoryContent>('world/history');

export const HISTORICAL_EVENT_TABLE = data.historical_event_table;
export const MULTI_COUNTRY_EVENTS = data.multi_country_events;
export const SINGLE_COUNTRY_EVENTS = data.single_country_events;
export const FAITH_EVENTS = data.faith_events;
export const SPECIES_EVENTS = data.species_events;
export const PERSONAL_EVENTS = data.personal_events;

