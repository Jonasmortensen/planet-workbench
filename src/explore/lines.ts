import type { Template } from '../generator/content/prose/templates';
import type { Occupation, RelationshipType, RewardType, SpeechStyle } from '../generator';
import type { DialogueOption, Topic } from './dialogue';
import { contentFile } from '../generator/content/store';

/**
 * Dialogue lines. Same template syntax as the prose templates
 * ({slot}, {slot|a|cap}, [optional], <sing/plur>, when-conditions).
 */

/** Shape of content/explore/lines.json. */
export interface LinesContent {
  /** How an answer opens, by speech style. An empty line means "no preamble". */
  answer_openers: Record<SpeechStyle, string[]>;
  /** Refusals, by tone (cold: hostile/suspicious/wary, neutral otherwise). */
  refusals: Template[];
  referrals: Template[];
  dont_know: Template[];
  nothing_new: Template[];
  no_rumors: Template[];
  no_work: Template[];
  rumor_lines: Template[];
  work_lines: Template[];
  reward_phrase: Record<RewardType, string>;
  /**
   * Fact sentences: one pool per entity kind and fact group, in the speaker's
   * voice. Where the speaker could be the person named (a leader, ruler or
   * member), the `speaker`/`member` facts pick a first-person line.
   * Self-description uses SELF_LINES.
   */
  fact_lines: Record<string, Template[]>;
  /** The NPC talking about themself. */
  self_lines: Record<string, Template[]>;
  /** Minimum disposition (index into DISPOSITIONS) for an NPC to discuss each topic. */
  topic_min: Record<Topic, number>;
  generic_options: DialogueOption[];
  learned_occupations: Occupation[];
  trader_occupations: Occupation[];
  martial_occupations: Occupation[];
  outdoor_occupations: Occupation[];
  close_relationships: RelationshipType[];
}

const data = contentFile<LinesContent>('explore/lines');

export const ANSWER_OPENERS = data.answer_openers;
export const REFUSALS = data.refusals;
export const REFERRALS = data.referrals;
export const DONT_KNOW = data.dont_know;
export const NOTHING_NEW = data.nothing_new;
export const NO_RUMORS = data.no_rumors;
export const NO_WORK = data.no_work;
export const RUMOR_LINES = data.rumor_lines;
export const WORK_LINES = data.work_lines;
export const REWARD_PHRASE = data.reward_phrase;
export const FACT_LINES = data.fact_lines;
export const SELF_LINES = data.self_lines;
export const TOPIC_MIN = data.topic_min;
export const GENERIC_OPTIONS = data.generic_options;
export const LEARNED_OCCUPATIONS = data.learned_occupations;
export const TRADER_OCCUPATIONS = data.trader_occupations;
export const MARTIAL_OCCUPATIONS = data.martial_occupations;
export const OUTDOOR_OCCUPATIONS = data.outdoor_occupations;
export const CLOSE_RELATIONSHIPS = data.close_relationships;

