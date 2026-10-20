import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import Ajv from 'ajv';
import { describe, expect, it } from 'vitest';
import { renderEnumsTs } from '../scripts/content/enums';
import { CONTENT_SCHEMAS, buildSchemas } from '../scripts/content/schemas';
import { CONTENT_FILES } from '../src/generator/content/files';
import { formatContent } from '../src/generator/content/format';
import { generatePlanet } from '../src/generator';
import { contentFile, replaceContent } from '../src/generator/content/store';
import { STAR_SYSTEM_PATTERNS } from '../src/generator/content';

const ROOT = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');
const manifest = JSON.parse(read('content/manifest.json')) as { files: string[]; enums: string };
const allFiles = ['enums', ...manifest.files];

describe('content files', () => {
  it('manifest, static imports and schema list name the same files', () => {
    expect(Object.keys(CONTENT_FILES)).toEqual(manifest.files);
    expect(Object.keys(CONTENT_SCHEMAS).sort()).toEqual([...allFiles].sort());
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
    for (const f of allFiles) {
      const schema = JSON.parse(read(`content/schemas/${f}.schema.json`));
      const validate = ajv.compile(schema);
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

  it('enum values are unique within each enum', () => {
    const { enums } = JSON.parse(read('content/enums.json')) as { enums: Record<string, { values: string[] }> };
    for (const [k, e] of Object.entries(enums)) expect(new Set(e.values).size, k).toBe(e.values.length);
  });
});

describe('generated code', () => {
  it('src/generator/types/enums.ts is up to date (npm run content:build)', () => {
    expect(read('src/generator/types/enums.ts')).toBe(renderEnumsTs(JSON.parse(read('content/enums.json'))));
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
