import type {
  GoverningBody, Industry, LandUse, LocationReason, Occupation, OrgType, PoiSignificance, PoiType, SettlementType,
  TreasureCategory,
} from '../types/enums';
import type { WeightedDef } from './constraints';
import type { NamePattern } from './naming/patterns';
import { contentFile } from './store';

/**
 * Points of interest. They are created to hold NPCs (steps/places.ts), so a
 * type only appears where someone works, lives or turns up.
 *
 * Name slots: {adjective} {noun} {noun2} {root}, and for residences
 * {family} (family name, or a coined root), {given} and {street}.
 */
export interface PoiDef extends WeightedDef {
  /** Minimum settlement size (1 hamlet .. 5 capital). */
  minSize: number;
  /** Base significance, an index into POI_SIGNIFICANCES (minor .. landmark). */
  significance: number;
  /** A home rather than a venue: NPCs live here. */
  residence?: boolean;
  /** Can also lie abandoned or forgotten outside settlements. */
  wild?: WildDef;
  /** Only ever found outside settlements. */
  wildOnly?: boolean;
  /** Treasure categories that fit here, weighted. Others still appear through world facts (intel, leverage). */
  treasures: Partial<Record<TreasureCategory, number>>;
  namePatterns: NamePattern[];
  /** A settlement's key building of this type can be made in the settlements stage. */
  key?: KeyBuildingDef;
}

/**
 * How a type is picked as one of a settlement's key buildings: weight times
 * the settlement's share of the land use, times 1 plus the boosts of the
 * settlement's industries.
 */
export interface KeyBuildingDef {
  landUse: LandUse;
  weight: number;
  /** Added to the multiplier for each of the settlement's industries listed. */
  industries?: Partial<Record<Industry, number>>;
}

/** A place outside settlements: how often it is picked there, and the share that is forgotten rather than abandoned. */
export interface WildDef {
  weight: number;
  forgotten: number;
  /** Names for the abandoned version; the type's own names are used otherwise. */
  namePatterns?: NamePattern[];
}

/** Shape of content/society/places.json. */
export interface PlacesContent {
  poi_table: Record<PoiType, PoiDef>;
  /** Street names for residences ("{given}'s house on {street}"). */
  street_patterns: NamePattern[];
  settlement_type_work: Record<SettlementType, WorkFlavor>;
  industry_work: Record<Industry, WorkFlavor>;
  /** Occupations that run a business of their own. */
  owners: Occupation[];
  guards: Occupation[];
  /** One of these per settlement is enough. */
  single_poi_types: PoiType[];
  /** Places in a settlement with hidden depths a map can show the way into. */
  hidden_depths: PoiType[];
  ordinary_reasons: readonly LocationReason[];
  /** Treasures a point of interest holds itself, by significance. NPC-carried treasures do not count. */
  treasures_by_significance: Record<PoiSignificance, [number, number]>;
  /** Where leaders of each kind of settlement government sit. */
  government_seats: Record<GoverningBody, PoiType[]>;
  /** An organization's headquarters or local chapter, by organization type. Secret organizations meet in hideouts. */
  org_seats: Record<OrgType, PoiType[]>;
  /** Places for each surprising reason (some reasons go to a specific place instead, such as a relative's home). */
  reason_places: Partial<Record<LocationReason, PoiType[]>>;
}

const data = contentFile<PlacesContent>('society/places');

export const POI_TABLE = data.poi_table;
export const STREET_PATTERNS = data.street_patterns;
export const SETTLEMENT_TYPE_WORK = data.settlement_type_work;
export const INDUSTRY_WORK = data.industry_work;
export const OWNERS = data.owners;
export const GUARDS = data.guards;
export const SINGLE_POI_TYPES = data.single_poi_types;
export const HIDDEN_DEPTHS = data.hidden_depths;
export const ORDINARY_REASONS = data.ordinary_reasons;
export const TREASURES_BY_SIGNIFICANCE = data.treasures_by_significance;
export const GOVERNMENT_SEATS = data.government_seats;
export const ORG_SEATS = data.org_seats;
export const REASON_PLACES = data.reason_places;

/**
 * What a settlement's character adds to who works there and which places it
 * has: weights added to occupation choice for its notables, and to place
 * types when a new place is opened. Industries do the same per trade.
 */
export interface WorkFlavor {
  occupations: Partial<Record<Occupation, number>>;
  pois: Partial<Record<PoiType, number>>;
}

