import type { CurrentEventType, Mood, OrgType } from '../types/enums';
import type { WeightedDef } from './constraints';
import { contentFile } from './store';

export interface CurrentEventDef extends WeightedDef {
  /** Settlement mood multipliers. */
  moods?: Partial<Record<Mood, number>>;
  /** Organization types likely to be involved (x3 when present). */
  orgTypes?: OrgType[];
  /** How many present organizations get drawn in. */
  orgCount: [number, number];
  /** Involves another country (foreign delegations, sieges). */
  foreignCountry?: boolean;
  minSize?: number;
  /** Prefer unstable places (0 = neutral, positive = unstable, negative = stable). */
  instability?: number;
}

/** Shape of content/world/events.json. */
export interface EventsContent {
  current_event_table: Record<CurrentEventType, CurrentEventDef>;
  /** Current events per settlement, by settlement size (1..5). */
  current_event_counts: Record<number, [number, number]>;
}

const data = contentFile<EventsContent>('world/events');

export const CURRENT_EVENT_TABLE = data.current_event_table;
export const CURRENT_EVENT_COUNTS = data.current_event_counts;




