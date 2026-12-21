import { describe, expect, it } from 'vitest';
import { generateWorld, type PlanetBundle } from '../src/generator';

/** Imperial allegiance: the patterns per planet tech level. */
describe('imperial allegiance', () => {
  const worlds: PlanetBundle[] = Array.from({ length: 400 }, (_, i) => generateWorld(`imperial-${i}`));
  const stances = (b: PlanetBundle) => Object.values(b.countries).map((c) => c.imperial_allegiance);
  const count = (b: PlanetBundle, s: string) => stances(b).filter((x) => x === s).length;
  const byTech = (tech: string) => worlds.filter((b) => b.planet.tech_level === tech);

  it('never leaves a space-faring nation indifferent', () => {
    for (const b of worlds) {
      for (const c of Object.values(b.countries)) {
        if (c.tech_level === 'space_faring') expect(c.imperial_allegiance, `${b.seed} ${c.id}`).not.toBe('indifferent');
      }
    }
  });

  it('gives a primitive planet at most one ally and no enemies', () => {
    const primitive = byTech('primitive');
    expect(primitive.length).toBeGreaterThan(10);
    for (const b of primitive) {
      expect(count(b, 'enemy'), b.seed).toBe(0);
      expect(count(b, 'ally'), b.seed).toBeLessThanOrEqual(1);
    }
    // Usually nobody worships the empire, but sometimes one nation does.
    const withAlly = primitive.filter((b) => count(b, 'ally') === 1).length;
    expect(withAlly).toBeGreaterThan(0);
    expect(withAlly).toBeLessThan(primitive.length / 2);
  });

  it('makes a civilized planet indifferent, mostly indifferent, or unanimous', () => {
    const civilized = byTech('civilized');
    expect(civilized.length).toBeGreaterThan(50);
    let allIndifferent = 0;
    let mostly = 0;
    let unanimous = 0;
    for (const b of civilized) {
      // Space-faring nations take a side whatever the planet's pattern; leave them out.
      const s = Object.values(b.countries).filter((c) => c.tech_level !== 'space_faring').map((c) => c.imperial_allegiance);
      if (s.length === 0) continue;
      const indifferent = s.filter((x) => x === 'indifferent').length;
      if (indifferent === s.length) allIndifferent++;
      else if (indifferent > 0) {
        mostly++;
        expect(s.length - indifferent, b.seed).toBeLessThanOrEqual(Math.max(1, Math.floor(stances(b).length / 3)));
      } else {
        unanimous++;
        expect(new Set(s).size, b.seed).toBe(1);
      }
    }
    expect(allIndifferent).toBeGreaterThan(0);
    expect(mostly).toBeGreaterThan(0);
    expect(unanimous).toBeGreaterThan(0);
  });

  it('splits space-faring planets into all allies, all enemies, or a mix of both', () => {
    let mixed = 0;
    for (const b of byTech('space_faring')) {
      const allies = count(b, 'ally');
      const enemies = count(b, 'enemy');
      expect(allies + enemies, b.seed).toBe(stances(b).length);
      if (allies > 0 && enemies > 0) mixed++;
    }
    expect(mixed).toBeGreaterThan(0);
  });
});
