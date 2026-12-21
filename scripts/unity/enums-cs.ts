import { resolve } from 'node:path';
import type { EnumDef, EnumsFile } from '../content/enums';
import { PACKAGE_DIR } from './paths';

/**
 * Renders content/enums/*.json as C# constants for the Unity package, the
 * counterpart of src/generator/types/enums.ts. Values stay strings in C#
 * (extensible enums get new values from content alone); the constants only
 * name the enum keys and the values code refers to. Value lists and their
 * order come from the content at runtime.
 */
export const ENUMS_CS_PATH = resolve(PACKAGE_DIR, 'Runtime', 'Core', 'Content', 'E.g.cs');

const pascal = (s: string) => s.split('_').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');

function summary(def: EnumDef, indent: string): string {
  const text = def.comment ?? (def.ordered ? 'Ordered.' : '');
  if (!text) return '';
  const lines = text.split('\n').map((l) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
  return `${indent}/// <summary>\n${lines.map((l) => `${indent}/// ${l}`.trimEnd()).join('\n')}\n${indent}/// </summary>\n`;
}

export function renderEnumsCs(files: EnumsFile[]): string {
  let out = `// GENERATED from content/enums/*.json by \`npm run unity:sync\` in planet-workbench. Do not edit.

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// Enum keys and values as constants. <c>Key</c> names the enum in the
    /// content's <see cref="EnumRegistry"/>, which holds the value order.
    /// </summary>
    public static class E
    {`;
  let first = true;
  for (const file of files) {
    out += `${first ? '' : '\n'}\n        // ${file.title}\n`;
    first = false;
    for (const [key, def] of Object.entries(file.enums)) {
      out += `\n${summary(def, '        ')}        public static class ${def.type}\n        {\n`;
      out += `            public const string Key = "${key}";\n`;
      for (const v of def.values) out += `            public const string ${pascal(v)} = "${v}";\n`;
      out += '        }\n';
    }
  }
  return `${out}    }\n}\n`;
}
