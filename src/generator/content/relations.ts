import type { GovernmentType, OrgType, RelationReason } from '../types/enums';
import { contentFile } from './store';

/**
 * Relation tendencies. Scores add up; the total maps to an attitude
 * (see ATTITUDE_THRESHOLDS). Positive is friendlier.
 */

/** Shape of content/society/relations.json. */
export interface RelationsContent {
  /** Organization type pairs with a natural tendency. Order within a pair does not matter. */
  org_affinity: { a: OrgType; b: OrgType; score: number; reason: RelationReason }[];
  /** Same-type organizations in the same area compete. */
  same_type_rivalry: Partial<Record<OrgType, { score: number; reason: RelationReason }>>;
  /** Broad government families; different families distrust each other. */
  government_family: Record<GovernmentType, 'popular' | 'autocratic' | 'traditional' | 'mercantile' | 'exotic'>;
  /** Score thresholds, best attitude first: score >= threshold picks that attitude. */
  attitude_thresholds: { attitude: 'allied' | 'friendly' | 'neutral' | 'rival' | 'hostile'; min: number }[];
}

const data = contentFile<RelationsContent>('society/relations');

export const ORG_AFFINITY = data.org_affinity;
export const SAME_TYPE_RIVALRY = data.same_type_rivalry;
export const GOVERNMENT_FAMILY = data.government_family;
export const ATTITUDE_THRESHOLDS = data.attitude_thresholds;

