import { contentFile } from '../store';

/**
 * Shape of content/naming/words.json: word pools for compound names ("The
 * Ashen Concord", "Sela the Unbowed", "Glimmering Reach"). Used alongside
 * language-generated roots. Every pool has at least 50 entries.
 */
export interface WordsContent {
  adjectives: string[];
  nouns: string[];
  epithets: string[];
  landforms: string[];
  /** Nouns for planetary governments ("The Concord of X"). */
  government_nouns: Record<'unified' | 'federation', string[]>;
  /** Titles for world-government leaders. */
  world_leader_titles: Record<'unified' | 'federation', string[]>;
  /** Roman numerals for catalog designations ("Teshvar IV"). */
  roman: string[];
}

const data = contentFile<WordsContent>('naming/words');

export const ADJECTIVES = data.adjectives;
export const NOUNS = data.nouns;
export const EPITHETS = data.epithets;
export const LANDFORMS = data.landforms;
export const GOVERNMENT_NOUNS = data.government_nouns;
export const WORLD_LEADER_TITLES = data.world_leader_titles;
export const ROMAN = data.roman;

