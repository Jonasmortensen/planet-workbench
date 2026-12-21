import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { readEnumFiles } from '../scripts/content/enums';
import { ENUMS_CS_PATH, renderEnumsCs } from '../scripts/unity/enums-cs';
import { buildFixtures } from '../scripts/unity/fixtures';
import { FIXTURES_DIR, PACKAGE_CONTENT_DIR, ROOT, contentPaths } from '../scripts/unity/paths';

function jsonFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = resolve(dir, f);
    return statSync(p).isDirectory() ? jsonFiles(p) : p.endsWith('.json') ? [relative(PACKAGE_CONTENT_DIR, p).split('\\').join('/')] : [];
  });
}

describe('Unity package', () => {
  it('carries the same content as content/ (npm run unity:sync)', () => {
    expect(jsonFiles(PACKAGE_CONTENT_DIR).sort()).toEqual(contentPaths().sort());
    for (const p of contentPaths()) {
      expect(readFileSync(resolve(PACKAGE_CONTENT_DIR, p), 'utf8'), p).toBe(readFileSync(resolve(ROOT, 'content', p), 'utf8'));
    }
  });

  it('has current C# enum constants (npm run unity:sync)', () => {
    const read = (p: string) => readFileSync(resolve(ROOT, p), 'utf8');
    expect(existsSync(ENUMS_CS_PATH) && readFileSync(ENUMS_CS_PATH, 'utf8') === renderEnumsCs(readEnumFiles(read))).toBe(true);
  });

  it('has fixtures matching this generator and content (npm run unity:fixtures)', () => {
    for (const [name, text] of buildFixtures()) {
      const path = resolve(FIXTURES_DIR, name);
      expect(existsSync(path) && readFileSync(path, 'utf8') === text, `${name} is stale`).toBe(true);
    }
  });
});
