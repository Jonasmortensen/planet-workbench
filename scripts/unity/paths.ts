import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * The Unity package (unity/com.jomo.planetworkbench) is a C# port of the
 * generator. It carries a copy of content/ as Resources so other Unity
 * projects get it with the package, and test fixtures exported from this
 * implementation so the port can check it generates the same output.
 */
export const ROOT = resolve(import.meta.dirname, '..', '..');
export const PACKAGE_DIR = resolve(ROOT, 'unity', 'com.jomo.planetworkbench');
export const PACKAGE_CONTENT_DIR = resolve(PACKAGE_DIR, 'Runtime', 'Resources', 'PlanetWorkbench', 'Content');
export const FIXTURES_DIR = resolve(PACKAGE_DIR, 'Tests', 'Fixtures~');

/** Content paths the package carries, relative to content/: the manifest, then every enum and content file. */
export function contentPaths(): string[] {
  const manifest = JSON.parse(readFileSync(resolve(ROOT, 'content', 'manifest.json'), 'utf8')) as { enums: string[]; files: string[] };
  return ['manifest.json', ...manifest.enums.map((f) => `${f}.json`), ...manifest.files.map((f) => `${f}.json`)];
}

/**
 * Hash of the content, in contentPaths() order. Fixtures record it, so the
 * C# tests can tell stale fixtures from a real mismatch.
 */
export function contentHash(dir = resolve(ROOT, 'content')): string {
  const h = createHash('sha256');
  for (const p of contentPaths()) {
    h.update(p);
    h.update('\n');
    h.update(readFileSync(resolve(dir, p)));
    h.update('\n');
  }
  return h.digest('hex').slice(0, 16);
}
