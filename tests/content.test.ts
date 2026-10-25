import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import { describe, expect, it } from 'vitest';
import { readEnumFiles, renderEnumsTs } from '../scripts/content/enums';
import { CONTENT_SCHEMAS, buildSchemas } from '../scripts/content/schemas';
import { CONTENT_FILES } from '../src/generator/content/files';
import { formatContent } from '../src/generator/content/format';
import { generatePlanet } from '../src/mock';
import { contentFile, replaceContent } from '../src/generator/content/store';
import { BIOME_TABLE, SATMAP_TABLE, STAR_SYSTEM_PATTERNS } from '../src/generator/content';

const ROOT = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');
const manifest = JSON.parse(read('content/manifest.json')) as { files: string[]; enums: string[] };
const allFiles = [...manifest.enums, ...manifest.files];
const schemaOf = (file: string) => (file.startsWith('enums/') ? 'enums' : file);

describe('content files', () => {
  it('manifest, static imports and schema list name the same files', () => {
    expect(Object.keys(CONTENT_FILES)).toEqual(manifest.files);
    expect(Object.keys(CONTENT_SCHEMAS).sort()).toEqual(['enums', ...manifest.files].sort());
    for (const f of allFiles) expect(existsSync(resolve(ROOT, `content/${f}.json`)), f).toBe(true);
  });

  it('every file is canonically formatted', () => {
    for (const f of allFiles) {
      const text = read(`content/${f}.json`);
      expect(formatContent(JSON.parse(text)), f).toBe(text);
    }
  });

  it('every file validates against its schema', () => {
    const ajv = new Ajv({ allErrors: true, strict: false });
    const validators = new Map<string, ReturnType<typeof ajv.compile>>();
    for (const f of allFiles) {
      const name = schemaOf(f);
      if (!validators.has(name)) validators.set(name, ajv.compile(JSON.parse(read(`content/schemas/${name}.schema.json`))));
      const validate = validators.get(name)!;
      const ok = validate(JSON.parse(read(`content/${f}.json`)));
      expect(ok ? [] : validate.errors!.slice(0, 5), f).toEqual([]);
    }
  });

  it('every table is an object or an array (the store replaces tables in place)', () => {
    // config.json is read as one object (CONFIG), so its top-level numbers are fine.
    for (const f of manifest.files.filter((x) => x !== 'config')) {
      for (const [k, v] of Object.entries(JSON.parse(read(`content/${f}.json`)))) {
        if (k !== '$schema') expect(typeof v === 'object' && v !== null, `${f}.${k}`).toBe(true);
      }
    }
  });

  it('enum names are unique, and values are unique within each enum', () => {
    const names = new Set<string>();
    for (const file of readEnumFiles(read)) {
      for (const [k, e] of Object.entries(file.enums)) {
        expect(names.has(k), `${k} is defined twice`).toBe(false);
        names.add(k);
        expect(new Set(e.values).size, k).toBe(e.values.length);
      }
    }
  });
});

describe('satmaps', () => {
  it('are ramps of at least two #rrggbb stops, in order from 0 to 1', () => {
    for (const [key, { stops }] of Object.entries(SATMAP_TABLE)) {
      expect(stops.length, key).toBeGreaterThanOrEqual(2);
      expect(stops[0].at, key).toBe(0);
      expect(stops[stops.length - 1].at, key).toBe(1);
      for (let i = 1; i < stops.length; i++) expect(stops[i].at, key).toBeGreaterThan(stops[i - 1].at);
      for (const stop of stops) expect(stop.color, key).toMatch(/^#[0-9a-f]{6}$/);
    }
  });

  it('cover both gradients of every biome', () => {
    for (const [biome, def] of Object.entries(BIOME_TABLE)) {
      expect(SATMAP_TABLE[def.gradientFlat], `${biome} flat`).toBeDefined();
      expect(SATMAP_TABLE[def.gradientSlope], `${biome} slope`).toBeDefined();
    }
  });
});

describe('generated code', () => {
  it('src/generator/types/enums.ts is up to date (npm run content:build)', () => {
    expect(read('src/generator/types/enums.ts')).toBe(renderEnumsTs(readEnumFiles(read)));
  });

  it('content/schemas are up to date (npm run content:build)', () => {
    for (const [f, schema] of Object.entries(buildSchemas())) {
      expect(read(`content/schemas/${f}.schema.json`), f).toBe(formatContent(schema));
    }
  }, 60_000);
});

describe('content store', () => {
  it('replaces a table in place, and generation sees the change', () => {
    const original = structuredClone(contentFile<Record<string, unknown>>('naming/patterns'));
    const before = generatePlanet('store-test').planet.star_system;
    try {
      replaceContent('naming/patterns', { ...original, star_system_patterns: [{ pattern: 'Testworld', weight: 1 }] });
      expect(STAR_SYSTEM_PATTERNS).toEqual([{ pattern: 'Testworld', weight: 1 }]);
      expect(generatePlanet('store-test').planet.star_system).toBe('Testworld');
    } finally {
      replaceContent('naming/patterns', original);
    }
    expect(generatePlanet('store-test').planet.star_system).toBe(before);
  });
});
