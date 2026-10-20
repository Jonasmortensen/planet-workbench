import type { Aesthetic, CultureValue, Custom, Industry, ResourceType, TradeGood } from '../types/enums';
import type { WeightedDef } from './constraints';
import type { NamePattern } from './naming/patterns';
import { contentFile } from './store';

export interface IndustryDef extends WeightedDef {
  goods: TradeGood[];
  /** Resources that make this industry much more likely (x3 each). */
  resources?: ResourceType[];
}

/** Shape of content/society/culture.json. */
export interface CultureContent {
  industry_table: Record<Industry, IndustryDef>;
  culture_value_table: Record<CultureValue, CultureValueDef>;
  custom_table: Record<Custom, WeightedDef>;
  aesthetic_table: Record<Aesthetic, WeightedDef>;
  /** Country names. {state} is a state noun from the government type. */
  country_name_patterns: NamePattern[];
  /** Demonym suffixes by the ending of the root (vowel or consonant). */
  demonym_suffixes: { vowel: string[]; consonant: string[] };
  motto_patterns: NamePattern[];
  flag_colors: string[];
  flag_layouts: string[];
  flag_emblems: Record<'default' | 'faith' | 'martial' | 'trade' | 'knowledge' | 'nature', string[]>;
  currency_nouns: string[];
  currency_patterns: NamePattern[];
}

const data = contentFile<CultureContent>('society/culture');

export const INDUSTRY_TABLE = data.industry_table;
export const CULTURE_VALUE_TABLE = data.culture_value_table;
export const CUSTOM_TABLE = data.custom_table;
export const AESTHETIC_TABLE = data.aesthetic_table;
export const COUNTRY_NAME_PATTERNS = data.country_name_patterns;
export const DEMONYM_SUFFIXES = data.demonym_suffixes;
export const MOTTO_PATTERNS = data.motto_patterns;
export const FLAG_COLORS = data.flag_colors;
export const FLAG_LAYOUTS = data.flag_layouts;
export const FLAG_EMBLEMS = data.flag_emblems;
export const CURRENCY_NOUNS = data.currency_nouns;
export const CURRENCY_PATTERNS = data.currency_patterns;



export interface CultureValueDef {
  weight: number;
  /** Noun used in mottos ("Honor and Iron"). */
  noun: string;
}







// ---------------------------------------------------------------------------
// Country naming and symbols
// ---------------------------------------------------------------------------
















