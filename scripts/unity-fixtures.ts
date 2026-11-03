import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { buildFixtures } from './unity/fixtures';
import { FIXTURES_DIR, ROOT } from './unity/paths';

/** Write the C# port's test fixtures (see scripts/unity/fixtures.ts). */
const files = buildFixtures();
rmSync(FIXTURES_DIR, { recursive: true, force: true });
for (const [name, text] of files) {
  const target = resolve(FIXTURES_DIR, name);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text);
}
console.log(`Wrote ${files.size} fixture files to ${relative(ROOT, FIXTURES_DIR)}`);
