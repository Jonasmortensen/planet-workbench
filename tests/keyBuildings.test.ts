import { describe, expect, it } from 'vitest';
import { CONFIG } from '../src/generator/config';
import { POI_TABLE, SETTLEMENT_TYPE_TABLE } from '../src/generator/content';
import { generateSettlements, generateWorld, LAND_USES, TECH_LEVELS, type PlanetBundle } from '../src/generator';
import { generatePlanet, mockLandscape } from '../src/mock';

const settledOf = (seed: string): PlanetBundle => {
  const w = generateWorld(seed);
  return generateSettlements(w, mockLandscape(w));
};
const settled = Array.from({ length: 60 }, (_, i) => settledOf(`key-${i}`));
const settlements = settled.flatMap((b) => Object.values(b.settlements).map((s) => ({ b, s })));
const keysOf = (b: PlanetBundle, id: string) => b.settlements[id].poi_ids.map((p) => b.pois[p]).filter((p) => p.key_building);
const mean = (xs: number[]) => xs.reduce((a, x) => a + x, 0) / xs.length;

describe('land use', () => {
  it('splits every settlement into shares of each use that sum to 1', () => {
    for (const { b, s } of settlements) {
      expect(Object.keys(s.land_use), `${b.seed} ${s.id}`).toEqual([...LAND_USES]);
      expect(Object.values(s.land_use).reduce((a, x) => a + x, 0)).toBeCloseTo(1, 6);
    }
  });

  it('follows the settlement: fortresses are military, trade hubs commercial, villages farmland', () => {
    const avg = (type: string, use: keyof PlanetBundle['settlements'][string]['land_use']) =>
      mean(settlements.filter(({ s }) => s.settlement_type === type).map(({ s }) => s.land_use[use]));
    const all = (use: 'military' | 'commercial' | 'agricultural') => mean(settlements.map(({ s }) => s.land_use[use]));
    expect(avg('fortress', 'military')).toBeGreaterThan(2 * all('military'));
    expect(avg('village', 'agricultural')).toBeGreaterThan(all('agricultural'));
    expect(avg('capital', 'civic')).toBeGreaterThan(avg('village', 'civic'));
  });

  it('grows the military quarter with the garrison', () => {
    const by = (g: string) => mean(settlements.filter(({ s }) => s.garrison_strength === g).map(({ s }) => s.land_use.military));
    expect(by('heavy')).toBeGreaterThan(by('light'));
  });
});

describe('key buildings', () => {
  it('gives every settlement distinct key buildings, more for bigger places', () => {
    for (const { b, s } of settlements) {
      const size = SETTLEMENT_TYPE_TABLE[s.settlement_type].size;
      const keys = keysOf(b, s.id);
      const [, hi] = CONFIG.settlement.keyBuildings[size];
      expect(keys.length, `${b.seed} ${s.id}`).toBeGreaterThan(0);
      expect(keys.length).toBeLessThanOrEqual(hi);
      expect(new Set(keys.map((p) => p.type)).size).toBe(keys.length);
      for (const p of keys) {
        expect(POI_TABLE[p.type].key, `${b.seed} ${p.id} ${p.type}`).toBeDefined();
        expect(POI_TABLE[p.type].minSize).toBeLessThanOrEqual(size);
        expect(p.settlement_id).toBe(s.id);
        expect(p.status).toBe('in_use');
      }
    }
    const bySize = (n: number) => mean(settlements.filter(({ s }) => SETTLEMENT_TYPE_TABLE[s.settlement_type].size === n).map(({ b, s }) => keysOf(b, s.id).length));
    expect(bySize(5)).toBeGreaterThan(bySize(3));
    expect(bySize(3)).toBeGreaterThan(bySize(1));
  });

  it('respects tech: no factories before civilized, no spaceports before civilized', () => {
    for (const { b, s } of settlements) {
      const tech = TECH_LEVELS.indexOf(b.countries[s.country_id].tech_level);
      for (const p of keysOf(b, s.id)) {
        const min = POI_TABLE[p.type].constraints?.minTech;
        if (min) expect(tech, `${b.seed} ${p.id} ${p.type}`).toBeGreaterThanOrEqual(TECH_LEVELS.indexOf(min));
      }
    }
  });

  it('follows industries: mining towns get mines, trade towns warehouses or markets', () => {
    const share = (industry: string, types: string[]) => {
      const with_ = settlements.filter(({ s }) => s.primary_industries.includes(industry as never));
      return with_.filter(({ b, s }) => keysOf(b, s.id).some((p) => types.includes(p.type))).length / with_.length;
    };
    expect(share('mining', ['mine'])).toBeGreaterThan(0.6);
    expect(share('trade', ['warehouse', 'market', 'trading_house'])).toBeGreaterThan(0.6);
  });

  it('has the society stage work in them rather than open another of the same type', () => {
    for (let i = 0; i < 30; i++) {
      const b = generatePlanet(`key-society-${i}`);
      for (const s of Object.values(b.settlements)) {
        const pois = s.poi_ids.map((id) => b.pois[id]);
        for (const k of pois.filter((p) => p.key_building)) {
          // Another place of the same type is only an organization's or an owner's own, once the key building is taken.
          for (const other of pois.filter((p) => p.type === k.type && p.id !== k.id)) {
            const msg = `${b.seed} ${s.id}: ${other.id} beside key ${k.id} (${k.type})`;
            expect(other.organization_id ?? other.owner_npc_id, msg).not.toBeNull();
            expect(k.organization_id ?? k.owner_npc_id, msg).not.toBeNull();
          }
        }
      }
    }
  });
});
