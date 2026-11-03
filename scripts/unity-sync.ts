import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { readEnumFiles } from './content/enums';
import { ENUMS_CS_PATH, renderEnumsCs } from './unity/enums-cs';
import { PACKAGE_CONTENT_DIR, ROOT, contentPaths } from './unity/paths';

/**
 * Copy content/ into the Unity package. Unity's .meta files next to the
 * copies are kept, so asset GUIDs stay stable; files that left the manifest
 * are removed together with their .meta. Also regenerates the C# enum
 * constants.
 */
const wanted = new Set(contentPaths());

for (const p of wanted) {
  const target = resolve(PACKAGE_CONTENT_DIR, p);
  mkdirSync(dirname(target), { recursive: true });
  copyFileSync(resolve(ROOT, 'content', p), target);
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = resolve(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

let removed = 0;
for (const file of walk(PACKAGE_CONTENT_DIR)) {
  if (!file.endsWith('.json')) continue;
  if (wanted.has(relative(PACKAGE_CONTENT_DIR, file).split('\\').join('/'))) continue;
  rmSync(file);
  if (existsSync(`${file}.meta`)) rmSync(`${file}.meta`);
  removed++;
}

mkdirSync(dirname(ENUMS_CS_PATH), { recursive: true });
writeFileSync(ENUMS_CS_PATH, renderEnumsCs(readEnumFiles((p) => readFileSync(resolve(ROOT, p), 'utf8'))));

console.log(`Synced ${wanted.size} content files to ${relative(ROOT, PACKAGE_CONTENT_DIR)}${removed ? `, removed ${removed}` : ''}`);
