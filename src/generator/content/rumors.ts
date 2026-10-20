import type { RumorClaim, SecretType } from '../types/enums';
import type { EntityKind } from '../types/ids';
import { contentFile } from './store';

/**
 * Rumor content. Whether a rumor is true is decided in rules/rumors.ts.
 */

/** Shape of content/society/rumors.json. */
export interface RumorsContent {
  /** Claims that make sense for each kind of subject. */
  claims_by_kind: Partial<Record<EntityKind, RumorClaim[]>>;
  /** Which NPC secrets make which claims true. */
  secret_claims: Partial<Record<SecretType, RumorClaim>>;
}

const data = contentFile<RumorsContent>('society/rumors');

export const CLAIMS_BY_KIND = data.claims_by_kind;
export const SECRET_CLAIMS = data.secret_claims;

