import type { LanguageStyle } from '../../types/enums';
import { contentFile } from '../store';

type W = Record<string, number>;

/**
 * Phonology templates for each language style. A concrete language is built
 * from a style by sampling and re-weighting these pools (see naming/language.ts),
 * so every language of a style sounds related but distinct.
 *
 * Strings in onsets/nuclei/codas are joined directly; '' means "empty".
 */
export interface NameStyleDef {
  label: string;
  description: string;
  onsets: W;
  nuclei: W;
  codas: W;
  /** Syllables per root word. */
  syllables: Record<number, number>;
  /** Chance a non-final syllable has a coda. */
  codaChance: number;
  /** Chance the final syllable has a coda. */
  finalCodaChance: number;
  /** Chance of an apostrophe between two syllables. */
  apostropheChance: number;
  /** Chance a word repeats one of its syllables ("lalimo"). */
  reduplicationChance: number;
  /** Fraction of onsets/nuclei/codas each language keeps. */
  keep: number;
  placeSuffixes: string[];
  givenFemale: string[];
  givenMale: string[];
  givenNeutral: string[];
  familySuffixes: string[];
  /** Suffix for the language's own name ("Kethric"). */
  languageSuffixes: string[];
  /** How a full name is assembled. */
  nameOrder: 'given_family' | 'family_given' | 'given_only' | 'designation';
}

/** Shape of content/naming/styles.json. */
export interface StylesContent {
  name_styles: Record<LanguageStyle, NameStyleDef>;
  /**
   * Substrings that generated words must never contain: real-world words that
   * read badly and names from existing fiction. Checked case-insensitively.
   */
  name_blocklist: string[];
}

const data = contentFile<StylesContent>('naming/styles');

export const NAME_STYLES = data.name_styles;
export const NAME_BLOCKLIST = data.name_blocklist;




