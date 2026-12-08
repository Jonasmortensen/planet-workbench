import { describe, expect, it } from 'vitest';
import { generateSettlements, generateSociety, generateWorld, type Landscape } from '../src/generator';
import { mockDistribution, mockLandscape } from '../src/mock';

describe('generation stages', () => {
  const world = generateWorld('stages');
  const landscape = mockLandscape(world);
  const settled = generateSettlements(world, landscape);
  const distribution = mockDistribution(settled);
  const complete = generateSociety(settled, distribution);

  it('leaves territory and positions to the placement system', () => {
    expect(world.stage).toBe('world');
    expect(Object.keys(world.countries).length).toBe(world.planet.country_count);
    for (const c of Object.values(world.countries)) {
      expect(c.area_share).toBe(0);
      expect(c.center).toBeNull();
      expect(c.biomes).toEqual([]);
      expect(c.terrains).toEqual([]);
      expect(c.neighbor_ids).toEqual([]);
    }
    expect(world.settlements).toEqual({});

    expect(settled.stage).toBe('settlements');
    expect(Object.keys(settled.settlements).length).toBeGreaterThan(0);
    for (const s of Object.values(settled.settlements)) expect(s.connections).toEqual([]);
    expect(settled.npcs).toEqual({});

    expect(complete.stage).toBe('complete');
    expect(Object.keys(complete.npcs).length).toBeGreaterThan(0);
    expect(complete.validation.filter((v) => v.severity === 'error')).toEqual([]);
  });

  it('copies the landscape onto the countries', () => {
    for (const [id, placed] of Object.entries(landscape.countries)) {
      const c = settled.countries[id];
      expect(c.area_share).toBe(placed.area_share);
      expect(c.center).toEqual(placed.center);
      expect(c.neighbor_ids).toEqual(placed.neighbor_ids);
      expect([...c.biomes].sort((a, b) => a.biome.localeCompare(b.biome))).toEqual([...placed.biomes].sort((a, b) => a.biome.localeCompare(b.biome)));
    }
  });

  it('never changes its input', () => {
    const w = generateWorld('stages');
    const snapshot = structuredClone(w);
    const s = generateSettlements(w, mockLandscape(w));
    expect(w).toEqual(snapshot);
    const sSnapshot = structuredClone(s);
    generateSociety(s, mockDistribution(s));
    expect(s).toEqual(sSnapshot);
  });

  it('gives the same result for the same placement answers', () => {
    const again = generateSociety(generateSettlements(generateWorld('stages'), landscape), distribution);
    expect(again).toEqual(complete);
  });

  it('follows the landscape: a bigger country gets more people', () => {
    if (world.planet.country_count < 2) return;
    const ids = Object.keys(world.countries);
    const skewed: Landscape = structuredClone(landscape);
    for (const id of ids) skewed.countries[id].area_share = id === ids[0] ? 0.9 : 0.1 / (ids.length - 1);
    const big = generateSettlements(world, skewed);
    expect(big.countries[ids[0]].population).toBeGreaterThan(settled.countries[ids[0]].population);
  });

  it('rejects malformed placement answers', () => {
    const [first] = Object.keys(world.countries);
    const missing: Landscape = structuredClone(landscape);
    delete missing.countries[first];
    expect(() => generateSettlements(world, missing)).toThrow(/missing/);

    const foreignBiome: Landscape = structuredClone(landscape);
    const unused = (['glass_plains', 'flesh_plains', 'machine_wastes', 'ocean'] as const).find((b) => !world.planet.biomes.some((x) => x.biome === b))!;
    foreignBiome.countries[first].biomes = [{ biome: unused, share: 1 }];
    expect(() => generateSettlements(world, foreignBiome)).toThrow(/does not have/);

    const wet = new Set(['ocean_basin', 'shelf', 'ice_pack']);
    const dryCountry: Landscape = structuredClone(landscape);
    const land = world.planet.terrains.find((t) => !wet.has(t.terrain))!.terrain;
    const sea = world.planet.biomes.find((b) => ['ocean', 'shallow_sea', 'reef', 'ice_sheet'].includes(b.biome));
    if (sea) {
      dryCountry.countries[first].biomes = [{ biome: sea.biome, share: 1 }];
      dryCountry.countries[first].terrains = [{ terrain: land, share: 1 }];
      expect(() => generateSettlements(world, dryCountry)).toThrow(/no terrain that can meet/);
    }

    const [settlement] = Object.keys(settled.settlements);
    const lost = structuredClone(distribution);
    delete lost.settlements[settlement];
    expect(() => generateSociety(settled, lost)).toThrow(/no position/);
  });

  it('runs stages in order only', () => {
    expect(() => generateSociety(world, distribution)).toThrow(/"settlements" stage/);
    expect(() => generateSettlements(settled, landscape)).toThrow(/"world" stage/);
  });
});
