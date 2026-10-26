import { POI_TABLE } from '../content';
import {
  POI_FLAVOR, RARITY_PHRASE, SIGNIFICANCE_PHRASE, TREASURE_CATEGORY_NOUN, TREASURE_DETAIL, TREASURE_VISIBILITY_LINE, TREASURE_WHERE,
  WILD_FLAVOR, WILD_SIGNIFICANCE_PHRASE, WILD_TREASURE_VISIBILITY_LINE,
} from '../content/prose/lexicon';
import { HOME_DESCRIPTIONS, POI_DESCRIPTIONS, TREASURE_DESCRIPTIONS, WILD_DESCRIPTIONS } from '../content/prose/templates';
import type { Rng } from '../rng';
import type { PlanetBundle, PointOfInterest, Settlement, Treasure } from '../types/entities';
import { POI_SIGNIFICANCES } from '../types/enums';
import { entityName, kindOf } from '../types/ids';
import { fill, listOf, render } from './engine';
import { pronounsFor, secretPhrase, words } from './words';

const yes = (x: boolean) => (x ? 'yes' : 'no');

/** Places worth naming in a settlement's prose: public venues, grandest first. Homes and hideouts stay out. */
export function showcasePois(b: PlanetBundle, s: Settlement): PointOfInterest[] {
  return s.poi_ids.map((id) => b.pois[id])
    .filter((p) => !POI_TABLE[p.type].residence && p.type !== 'hideout'
      && (!p.organization_id || b.organizations[p.organization_id].visibility !== 'secret'))
    .sort((a, c) => POI_SIGNIFICANCES.indexOf(c.significance) - POI_SIGNIFICANCES.indexOf(a.significance));
}

export function renderPoi(b: PlanetBundle, rng: Rng, poi: PointOfInterest): void {
  if (!poi.settlement_id) return renderWildPoi(b, rng, poi);
  const s = b.settlements[poi.settlement_id];
  const owner = poi.owner_npc_id ? b.npcs[poi.owner_npc_id] : null;
  const slots = {
    name: poi.name, poi: words(poi.type), settlement: s.name, owner: owner?.name ?? '', flavor: rng.pick(POI_FLAVOR[poi.type]),
    significance: fill(SIGNIFICANCE_PHRASE[poi.significance], { facts: {}, slots: { settlement: s.name, country: b.countries[s.country_id].name } }),
  };
  if (POI_TABLE[poi.type].residence && owner) {
    // Only the people who live here; visitors may be a secret.
    const household = Object.values(b.npcs).filter((n) => n.location_poi_id === poi.id && n.location_reason === 'lives_here' && n.id !== owner.id);
    poi.description = render(rng.fork('home'), HOME_DESCRIPTIONS, { facts: {}, slots: { ...slots, household: listOf(household.map((n) => n.name)), residents: listOf([owner, ...household].map((n) => n.name)) } });
  } else {
    poi.description = render(rng.fork('venue'), POI_DESCRIPTIONS, { facts: {}, slots });
  }
}

/** A place out in the wilds: what it is, how lost it is, and the settlement it lies near. */
function renderWildPoi(b: PlanetBundle, rng: Rng, poi: PointOfInterest): void {
  const near = b.settlements[poi.near_settlement_id!];
  const status = poi.status === 'forgotten' ? 'forgotten' : 'abandoned';
  const flavor = rng.pick([...WILD_FLAVOR[status], ...POI_FLAVOR[poi.type].filter(() => POI_TABLE[poi.type].wildOnly)]);
  poi.description = render(rng.fork('wild'), WILD_DESCRIPTIONS, {
    facts: {},
    slots: {
      name: poi.name, poi: words(poi.type), status, near: near.name, flavor,
      significance: fill(WILD_SIGNIFICANCE_PHRASE[poi.significance], { facts: {}, slots: { settlement: near.name, country: b.countries[near.country_id].name } }),
    },
  });
}

export function renderTreasure(b: PlanetBundle, rng: Rng, t: Treasure): void {
  const carrier = 'npc_id' in t.holder ? b.npcs[t.holder.npc_id] : null;
  const poi = 'poi_id' in t.holder ? b.pois[t.holder.poi_id] : null;
  const near = poi && !poi.settlement_id ? b.settlements[poi.near_settlement_id!] : null;
  const where = carrier ? sentence(TREASURE_WHERE.carried, { holder: carrier.name })
    : near ? sentence(poi!.status === 'forgotten' ? TREASURE_WHERE.wild_forgotten : TREASURE_WHERE.wild, { place: poi!.name, near: near.name })
      : sentence(TREASURE_WHERE.kept, { place: poi!.name, settlement: b.settlements[poi!.settlement_id!].name });
  t.description = render(rng.fork('description'), TREASURE_DESCRIPTIONS, {
    facts: { embodied: yes(t.embodied) },
    slots: {
      name: t.name, rarity: RARITY_PHRASE[t.rarity], noun: TREASURE_CATEGORY_NOUN[t.category], where,
      holder: carrier?.name ?? '', gift: t.subject_refs[0] === carrier?.id ? 'gift' : 'knowledge',
      detail: detailOf(b, t), guards: listOf(t.guarded_by_npc_ids.map((id) => b.npcs[id].name)),
      visibility: near ? WILD_TREASURE_VISIBILITY_LINE[t.visibility].replace('{settlement}', near.name) : TREASURE_VISIBILITY_LINE[t.visibility],
    },
  });
}

function sentence(text: string, slots: Record<string, string>): string {
  return fill(text, { facts: {}, slots });
}

/** What a fact-based treasure is about, in one sentence. */
function detailOf(b: PlanetBundle, t: Treasure): string {
  const [first] = t.subject_refs;
  if (!first) return '';
  const names = listOf(t.subject_refs.map((id) => entityName(b, id)));
  const kind = kindOf(first);
  const D = TREASURE_DETAIL;
  switch (t.category) {
    case 'leverage': {
      const n = b.npcs[first];
      return n?.secret ? sentence(D.leverage_secret, { name: n.name, secret: secretPhrase(b, n.secret, pronounsFor(n)) }) : sentence(D.leverage, { names });
    }
    case 'intel': {
      const o = b.organizations[first];
      if (o && o.true_goal.type !== o.stated_goal.type) return sentence(D.intel_true_aims, { org: o.name });
      return sentence(D.intel, { names });
    }
    case 'knowledge':
      // A gift needs no explaining; it is about the holder.
      return 'npc_id' in t.holder && first === t.holder.npc_id ? '' : sentence(D.knowledge, { names });
    case 'access':
      return sentence(kind === 'poi' ? D.access_poi : kind === 'organization' ? D.access_organization : D.access_other, { names });
    case 'map': {
      const target = b.pois[first];
      if (!target) return sentence(D.map, { names });
      if (target.settlement_id) return sentence(D.map_hidden, { names, settlement: b.settlements[target.settlement_id].name });
      return sentence(D.map_wild, {
        names, status: target.status === 'forgotten' ? 'forgotten' : 'abandoned', poi: words(target.type),
        settlement: b.settlements[target.near_settlement_id!].name,
      });
    }
    case 'relic':
      return sentence(kind === 'religion' ? D.relic_religion : D.relic, { names });
    default:
      return '';
  }
}
