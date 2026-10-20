/**
 * Regenerates everything derived from content/: src/generator/types/enums.ts
 * from content/enums/*.json, and content/schemas/ from the content types.
 *
 *   npm run content:build
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { formatContent } from '../src/generator/content/format';
import { readEnumFiles, renderEnumsTs } from './content/enums';
import { buildSchemas } from './content/schemas';

const ROOT = resolve(import.meta.dirname, '..');

const enums = readEnumFiles((path) => readFileSync(resolve(ROOT, path), 'utf8'));
writeFileSync(resolve(ROOT, 'src/generator/types/enums.ts'), renderEnumsTs(enums));
console.log('Wrote src/generator/types/enums.ts');

for (const [file, schema] of Object.entries(buildSchemas())) {
  const path = resolve(ROOT, 'content/schemas', `${file}.schema.json`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, formatContent(schema));
}
console.log('Wrote content/schemas/');
