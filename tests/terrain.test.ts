import { describe, expect, it } from 'vitest';
import { BIOME_TABLE } from '../src/generator/content';
import { hasLiquidWater, isSeaBiome } from '../src/generator/rules/physical';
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

  it('keep the sea biome within the water coverage', () => {
    for (const { planet } of bundles) {
      const sea = total(planet.biomes.filter((b) => isSeaBiome(b.biome)));
      expect(sea, planet.seed).toBeLessThanOrEqual(planet.water_coverage + 0.01);
    }
  });

  it('roll each planet biome a water level within its range, and none without liquid water', () => {
    for (const { planet } of bundles) {
      const liquid = hasLiquidWater(planet);
      for (const b of planet.biomes) {
        const [low, high] = BIOME_TABLE[b.biome].waterLevel;
        if (!liquid) expect(b.water_level, planet.seed).toBe(0);
        else {
          expect(b.water_level, planet.seed).toBeGreaterThanOrEqual(low - 0.001);
          expect(b.water_level, planet.seed).toBeLessThanOrEqual(high + 0.001);
        }
      }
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
