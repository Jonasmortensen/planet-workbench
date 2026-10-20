import type { EntityKind } from '../generator';
import { contentFile } from '../generator/content/store';

/**
 * Knowledge is tracked per entity and per fact group: "country_2 / government"
 * is known or not. Groups follow the data model's categories, finely enough
 * that what you can see (a town's size) and what you must be told (who runs
 * it) are separate.
 *
 * `seen` marks when a group is revealed without anyone saying it:
 *   orbit   - visible on arrival from space
 *   arrival - visible on walking into a settlement (for that settlement and its country)
 *   meet    - visible on meeting an NPC face to face
 * Groups without `seen` must be learned in conversation.
 */
export type SeenWhen = 'orbit' | 'arrival' | 'meet';

export interface FactGroup {
  key: string;
  label: string;
  seen?: SeenWhen;
}

/** Shape of content/explore/facts.json. */
export interface FactsContent {
  fact_groups: Record<EntityKind, FactGroup[]>;
}

const data = contentFile<FactsContent>('explore/facts');

export const FACT_GROUPS = data.fact_groups;



export function groupsSeen(kind: EntityKind, when: SeenWhen): string[] {
  return FACT_GROUPS[kind].filter((g) => g.seen === when).map((g) => g.key);
}

export function allGroups(kind: EntityKind): string[] {
  return FACT_GROUPS[kind].map((g) => g.key);
}
