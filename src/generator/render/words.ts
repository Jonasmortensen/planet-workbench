import {
  FEAR_PHRASE, GOAL_PHRASE, POPULATION_PHRASE, PRONOUNS, SECRET_PHRASE, TEMPERATURE_PHRASE, YEARS_AGO_PHRASE, YEARS_PHRASE,
  type PronounSet, type RangePhrases,
} from '../content/prose/lexicon';
import type { Motive, Npc, PlanetBundle } from '../types/entities';
import type { FearType, GoalType, SecretType } from '../types/enums';
import { entityName } from '../types/ids';
import { fill, listOf } from './engine';

/** Small text helpers for renderers. All inputs are structured data; nothing here invents facts. */

export function words(value: string): string {
  return value.replace(/_/g, ' ');
}

/** Fill a lexicon phrase whose only slot is {n}. */
export function numberPhrase(text: string, n: string): string {
  return fill(text, { facts: {}, slots: { n } });
}

/** The first range the value falls in, else the fallback. */
export function rangePhrase(table: RangePhrases, value: number): string {
  const hit = table.ranges.find((r) => (r.above === undefined || value > r.above) && (r.below === undefined || value < r.below));
  return hit ? hit.text : table.otherwise;
}

export function populationWords(n: number): string {
  const fmt = (x: number) => (x >= 100 ? x.toFixed(0) : x >= 10 ? x.toFixed(1).replace(/\.0$/, '') : x.toFixed(2).replace(/\.?0+$/, ''));
  const scale = POPULATION_PHRASE.find((x) => n >= x.min);
  return scale ? numberPhrase(scale.text, fmt(n / scale.unit)) : n.toLocaleString('en-US');
}

function yearsPhrase(table: { one: string; many: string }, years: number): string {
  return years <= 1 ? table.one : numberPhrase(table.many, years.toLocaleString('en-US'));
}

export function yearsAgo(date: number): string {
  return yearsPhrase(YEARS_AGO_PHRASE, -date);
}

export function yearsShort(date: number): string {
  return yearsPhrase(YEARS_PHRASE, -date);
}

export function tempWords(c: number): string {
  return numberPhrase(c < 0 ? TEMPERATURE_PHRASE.below_zero : TEMPERATURE_PHRASE.other, String(Math.abs(c)));
}

export type Pronouns = PronounSet;

export function pronounsFor(n: Pick<Npc, 'gender'>): Pronouns {
  return PRONOUNS.npc[n.gender];
}

/** Organizations read as "it". */
export function orgPronouns(): Pronouns {
  return PRONOUNS.organization;
}

function targetName(b: PlanetBundle, m: Motive<string>): string | null {
  const id = m.target_npc_id ?? m.target_org_id ?? m.target_settlement_id ?? m.target_country_id;
  return id ? entityName(b, id) : null;
}

function phrase(b: PlanetBundle, m: Motive<string>, table: { target: string; alone: string }, p: Pronouns): string {
  const target = targetName(b, m);
  return fill(target ? table.target : table.alone, {
    facts: {}, plural: p.plural,
    slots: { target: target ?? '', they: p.they, them: p.them, their: p.their },
  });
}

export function goalPhrase(b: PlanetBundle, m: Motive<GoalType>, p: Pronouns): string {
  return phrase(b, m, GOAL_PHRASE[m.type], p);
}

export function fearPhrase(b: PlanetBundle, m: Motive<FearType>, p: Pronouns): string {
  return phrase(b, m, FEAR_PHRASE[m.type], p);
}

export function secretPhrase(b: PlanetBundle, m: Motive<SecretType>, p: Pronouns): string {
  return phrase(b, m, SECRET_PHRASE[m.type], p);
}

export { listOf };
