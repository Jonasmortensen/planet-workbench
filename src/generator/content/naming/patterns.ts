import { contentFile } from '../store';

/**
 * Naming patterns. Slots:
 *   {root}       a word generated from the relevant language
 *   {Root2}      a second generated word
 *   {adjective}  from ADJECTIVES
 *   {noun}       from NOUNS
 *   {landform}   from LANDFORMS
 *   {gov}        government noun
 *   {epithet}    from EPITHETS
 *   {name}       an already generated name
 *   {numeral}    roman numeral
 * Each pattern has a weight.
 */
export interface NamePattern {
  pattern: string;
  weight: number;
}

/** Shape of content/naming/patterns.json. */
export interface PatternsContent {
  planet_name_patterns: NamePattern[];
  star_system_patterns: NamePattern[];
  moon_name_patterns: NamePattern[];
  world_government_patterns: NamePattern[];
  religion_name_patterns: Record<'theistic' | 'mystic' | 'secular' | 'folk', NamePattern[]>;
}

const data = contentFile<PatternsContent>('naming/patterns');

export const PLANET_NAME_PATTERNS = data.planet_name_patterns;
export const STAR_SYSTEM_PATTERNS = data.star_system_patterns;
export const MOON_NAME_PATTERNS = data.moon_name_patterns;
export const WORLD_GOVERNMENT_PATTERNS = data.world_government_patterns;
export const RELIGION_NAME_PATTERNS = data.religion_name_patterns;














