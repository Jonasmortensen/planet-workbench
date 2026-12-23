import { ORDINARY_REASONS, POI_TABLE, TREASURE_TABLE } from '../content';
import type { Npc, PlanetBundle, PointOfInterest, Treasure } from '../types/entities';
import {
  SOCIAL_RANKS, WEALTH_LEVELS,
  type LocationReason, type PoiType, type TreasureCategory,
} from '../types/enums';

/**
 * Rules for points of interest, NPC locations and treasures, shared by the
 * places step and the validator.
 */

/** A location that needs explaining (anything but work or home). */
export const isSurprising = (reason: LocationReason) => !ORDINARY_REASONS.includes(reason);

export const needsSubject = (c: TreasureCategory) => TREASURE_TABLE[c].needsSubject;

/**
 * Significance of a place type in a settlement of a size, before who is there
 * counts: an index into POI_SIGNIFICANCES. Capitals make their great places
 * greater; hamlets make everything humbler.
 */
export function sizedSignificance(type: PoiType, size: number): number {
  let sig = POI_TABLE[type].significance;
  if ((size >= 5 && sig >= 1) || (size === 4 && sig >= 2)) sig += 1;
  if (size <= 1 && sig >= 2) sig -= 1;
  return sig;
}

/** Evidence and secrets can be hidden anywhere; everything else should suit the place. */
export function treasureFits(type: PoiType, c: TreasureCategory): boolean {
  return (POI_TABLE[type].treasures[c] ?? 0) > 0 || c === 'leverage' || c === 'intel';
}

/** Homes by standing, grandest first. */
export function residencesFor(n: Pick<Npc, 'wealth_level' | 'social_rank'>, size: number): PoiType[] {
  const w = WEALTH_LEVELS.indexOf(n.wealth_level);
  const r = SOCIAL_RANKS.indexOf(n.social_rank);
  if (r >= SOCIAL_RANKS.indexOf('noble') || w >= 5) return ['estate', 'manor'];
  if (w >= 4 || r >= SOCIAL_RANKS.indexOf('elite')) return ['manor', 'townhouse'];
  if (w >= 3) return ['townhouse', 'house'];
  if (w >= 2) return ['house', 'cottage'];
  if (w >= 1) return size >= 3 ? ['tenement', 'cottage'] : ['cottage'];
  return ['hovel'];
}

export const npcsAt = (b: PlanetBundle, poiId: string): Npc[] => Object.values(b.npcs).filter((n) => n.location_poi_id === poiId);

export const treasuresAt = (b: PlanetBundle, poiId: string): Treasure[] =>
  Object.values(b.treasures).filter((t) => 'poi_id' in t.holder && t.holder.poi_id === poiId);

export const treasuresCarriedBy = (b: PlanetBundle, npcId: string): Treasure[] =>
  Object.values(b.treasures).filter((t) => 'npc_id' in t.holder && t.holder.npc_id === npcId);

export const holderId = (t: Treasure): string => ('poi_id' in t.holder ? t.holder.poi_id : t.holder.npc_id);

/** The point of interest a treasure is at: its own, or the one its carrier is at. */
export function treasureSite(b: PlanetBundle, t: Treasure): PointOfInterest | undefined {
  if ('poi_id' in t.holder) return b.pois[t.holder.poi_id];
  const n = b.npcs[t.holder.npc_id];
  return n ? b.pois[n.location_poi_id] : undefined;
}
