import { contentFile } from '../store';

/**
 * Prose templates. Syntax (see render/engine.ts):
 *   {slot}            value of a slot; missing slots are an error
 *   {slot|cap}        capitalize first letter; also |a (add a/an), |lower
 *   [ ... ]           optional segment, dropped if any slot inside is empty
 *   <sing/plur>       verb form chosen by the subject's grammatical number
 *   when: {...}       the template is eligible only if every listed fact matches
 * A rendered field picks one eligible template by weight and seeded RNG.
 */
export interface Template {
  text: string;
  weight?: number;
  when?: Record<string, readonly string[]>;
}

/** A description is a sequence of sentence groups, each its own template pool. */
export type TemplateGroups = Template[][];

// ---------------------------------------------------------------------------
// Planet

/** Shape of content/prose/templates.json. */
export interface TemplatesContent {
  planet_taglines: Template[];
  planet_description: TemplateGroups;
  country_taglines: Template[];
  country_description: TemplateGroups;
  settlement_taglines: Template[];
  settlement_description: TemplateGroups;
  district_descriptions: Template[];
  poi_descriptions: Template[];
  /** Places out in the wilds: {status} is "abandoned" or "forgotten", {near} the nearest settlement. */
  wild_descriptions: Template[];
  /** Homes: {owner} is the head of the household. */
  home_descriptions: Template[];
  /** Treasures. {where} is "kept at X in Y" or "carried by X"; {detail} explains a fact-based treasure. */
  treasure_descriptions: Template[];
  org_taglines: Template[];
  org_description: TemplateGroups;
  npc_taglines: Template[];
  npc_description: TemplateGroups;
  npc_backstory_openings: Template[];
  npc_backstory_events: Template[];
  npc_backstory_roles: Template[];
  npc_backstory_motives: Template[];
  /** Greeting tone groups: cold (hostile, suspicious, wary), neutral (neutral, curious), warm (friendly, welcoming). */
  npc_greetings: Template[];
}

const data = contentFile<TemplatesContent>('prose/templates');

export const PLANET_TAGLINES = data.planet_taglines;
export const PLANET_DESCRIPTION = data.planet_description;
export const COUNTRY_TAGLINES = data.country_taglines;
export const COUNTRY_DESCRIPTION = data.country_description;
export const SETTLEMENT_TAGLINES = data.settlement_taglines;
export const SETTLEMENT_DESCRIPTION = data.settlement_description;
export const DISTRICT_DESCRIPTIONS = data.district_descriptions;
export const POI_DESCRIPTIONS = data.poi_descriptions;
export const WILD_DESCRIPTIONS = data.wild_descriptions;
export const HOME_DESCRIPTIONS = data.home_descriptions;
export const TREASURE_DESCRIPTIONS = data.treasure_descriptions;
export const ORG_TAGLINES = data.org_taglines;
export const ORG_DESCRIPTION = data.org_description;
export const NPC_TAGLINES = data.npc_taglines;
export const NPC_DESCRIPTION = data.npc_description;
export const NPC_BACKSTORY_OPENINGS = data.npc_backstory_openings;
export const NPC_BACKSTORY_EVENTS = data.npc_backstory_events;
export const NPC_BACKSTORY_ROLES = data.npc_backstory_roles;
export const NPC_BACKSTORY_MOTIVES = data.npc_backstory_motives;
export const NPC_GREETINGS = data.npc_greetings;

// ---------------------------------------------------------------------------
// Country

// ---------------------------------------------------------------------------
// Settlement

// ---------------------------------------------------------------------------
// Organization

// ---------------------------------------------------------------------------
// NPC

