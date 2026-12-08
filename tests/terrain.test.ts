import { describe, expect, it } from 'vitest';
import { BIOME_TABLE, TERRAIN_TABLE } from '../src/generator/content';
import { countrySiteProblems } from '../src/generator/rules/settlement';
import { bundleContext } from '../src/generator/steps/context';
import { generatePlanet } from '../src/mock';

const bundles = Array.from({ length: 150 }, (_, i) => generatePlanet(`terrain-${i}`));
const total = (parts: { share: number }[]) => parts.reduce((a, p) => a + p.share, 0);

describe('terrain and biomes', () => {
  it('each have shares summing to 1', () => {
    for (const { planet, countries } of bundles) {
      for (const h of [planet, ...Object.values(countries)]) {
        expect(total(h.biomes), planet.seed).toBeCloseTo(1, 2);
        expect(total(h.terrains), planet.seed).toBeCloseTo(1, 2);
      }
    }
  });

  it('agree on how much of the planet is sea', () => {
    for (const { planet } of bundles) {
      const seaBiomes = total(planet.biomes.filter((b) => BIOME_TABLE[b.biome].water === 'sea'));
      const seaTerrains = total(planet.terrains.filter((t) => TERRAIN_TABLE[t.terrain].water === 'sea'));
      expect(seaTerrains, planet.seed).toBeCloseTo(seaBiomes, 2);
    }
  });

  it('give every settlement somewhere to stand, without validation issues', () => {
    for (const bundle of bundles) {
      for (const s of Object.values(bundle.settlements)) {
        if (s.settlement_type === 'capital') continue;
        const c = bundle.countries[s.country_id];
        const ctx = bundleContext(bundle, { techLevel: c.tech_level, biomes: c.biomes.map((b) => b.biome) });
        expect(countrySiteProblems(s.settlement_type, c, bundle.planet, ctx), bundle.planet.seed).toEqual([]);
      }
      expect(bundle.validation.filter((v) => v.severity === 'error' || /terrain|biome|settlement\.type/.test(v.code)), bundle.planet.seed).toEqual([]);
    }
  });
});
