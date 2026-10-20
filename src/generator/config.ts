import { contentFile } from './content/store';
import type { PoliticalStructure } from './types/enums';

/**
 * Generator tuning: counts and probabilities, loaded from content/config.json.
 * Content (what values exist and how common they are) lives in the other
 * content files; this controls how much of it each planet gets.
 */
export interface GeneratorConfig {
  /** Tech level at which a people can travel and trade between worlds (6 = early spaceflight). */
  spaceflightTech: number;

  /** Country count range per political structure. */
  countryCount: Record<PoliticalStructure, [number, number]>;

  planet: {
    historyEvents: [number, number];
    notableFeatures: [number, number];
    resources: [number, number];
    hazards: [number, number];
    exports: [number, number];
    imports: [number, number];
    /** Languages on the planet (before dominance filtering). */
    maxLanguages: number;
    religions: [number, number];
  };

  /** Chance that a physical roll ignores its usual constraints (produces an anomaly). */
  deviation: {
    gravity: number;
    atmosphereRetention: number;
    liquidWater: number;
    biosphere: number;
    rotation: number;
  };

  country: {
    biomes: [number, number];
    values: [number, number];
    customs: [number, number];
    industries: [number, number];
    keyEvents: [number, number];
    /** Chance a country speaks its own dialect, distinct from the planet's languages. */
    dialectChance: number;
    /** Chance a country has a local faith of its own. */
    localFaithChance: number;
    /** Chance a country's tech level deviates from the planet's. */
    techDeviationChance: number;
    maxLanguages: number;
    maxReligions: number;
  };

  settlement: {
    perCountry: [number, number];
    /** Districts by settlement size (1..5). */
    districts: Record<number, [number, number]>;
    /** Points of interest by settlement size (1..5). */
    pois: Record<number, [number, number]>;
    /** Fraction of a country's population living in its notable settlements, by tech level. */
    urbanFraction: number[];
    keyEvents: [number, number];
  };

  leaders: {
    /** Chance to reuse an existing leader for a new leadership slot (spec: 10 to 15%). */
    overlapChance: number;
    /** Maximum leadership roles one NPC can hold. */
    maxLeads: number;
    /** Chance an organization leader lives in its headquarters. */
    livesAtHeadquarters: number;
    /** Chance a monarchy has a royal noble house. */
    royalHouseChance: number;
  };

  notables: {
    /** Notable NPCs per settlement, by settlement size (1..5). */
    perSettlement: Record<number, [number, number]>;
    joinOrgChance: number;
    currentEventChance: number;
    epithetChance: number;
  };

  places: {
    /**
     * Abandoned and forgotten places outside settlements, per settlement: base expected count, plus more
     * around ruinous settlements and on worlds the precursors left behind. They lie distance (planet units) away;
     * greater is the chance one is a step more significant than its type.
     */
    wild: { base: number; ruinBoost: number; precursorBoost: number; distance: [number, number]; greater: number };
    /** Chance an NPC is at work rather than home, before adjustments (elders and nobles stay home more). */
    atWork: number;
    /** The same for NPCs who publicly lead something. */
    leaderAtWork: number;
    /** Chance an NPC whose occupation runs a business owns their own place. */
    ownsBusiness: number;
    /** Chance to share an existing place of a fitting type instead of opening another. */
    reuseVenue: number;
    /**
     * Chance of a surprising location for an NPC whose data offers one:
     * base + perWeight x (total weight of their options), capped. Tuned for 20 to 30% overall.
     */
    surprising: { base: number; perWeight: number; max: number };
    /** NPC-carried treasures: chance = base + perScore x power score, capped. Tuned for 10 to 20% of NPCs. */
    npcTreasure: { base: number; perScore: number; max: number };
  };

  relationships: {
    /** Chance two non-neighboring countries have a relation at all. */
    distantCountryRelation: number;
    /** Target relationships per NPC (soft cap). */
    maxPerNpc: number;
    familyChance: number;
    leaderLinkChance: number;
    randomLinks: [number, number];
  };

  /** Rumors per entity. */
  rumors: {
    planet: [number, number];
    country: [number, number];
    settlement: [number, number];
    organization: [number, number];
    leader: [number, number];
    notable: [number, number];
  };

  nativeSapientsChance: {
    /** Biosphere complex, lush, exotic or synthetic. */
    rich: number;
    /** Any other biosphere with life. */
    poor: number;
  };
}

export const CONFIG = contentFile<GeneratorConfig>('config');
