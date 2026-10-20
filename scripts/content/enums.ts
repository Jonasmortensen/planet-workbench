/**
 * content/enums.json is the source of every enum. This module renders it as
 * src/generator/types/enums.ts so TypeScript gets literal union types; a
 * test fails when the generated file is stale (`npm run content:enums`).
 */

export interface EnumDef {
  /** TypeScript union type name. */
  type: string;
  /** Section heading the enum is listed under. */
  group: string;
  /** Index order is meaningful (a scale, low to high unless the comment says otherwise). */
  ordered: boolean;
  /** Safe to add values from content alone; false when code refers to values by name. */
  extensible: boolean;
  comment?: string;
  values: string[];
}

export interface EnumsFile {
  $schema?: string;
  enums: Record<string, EnumDef>;
}

const WIDTH = 120;
const RULE = `// ${'-'.repeat(75)}`;

const HEADER = `/**
 * GENERATED from content/enums.json by \`npm run content:enums\`. Do not edit.
 *
 * Every enum used for branching logic, as a const array plus a derived union
 * type. Content tables are typed as Record<EnumValue, Def>, and the content
 * schemas list every value, so adding a value means adding its entries too.
 *
 * Enums marked "ordered" are scales: index order matters (low to high).
 */

const e = <T extends string>(...values: T[]) => values as readonly T[];
type Of<A extends readonly string[]> = A[number];
`;

function docComment(def: EnumDef): string {
  const text = def.comment ?? (def.ordered ? 'ordered' : '');
  if (!text) return '';
  const lines = text.split('\n');
  if (lines.length === 1 && text.length + 7 <= WIDTH) return `/** ${text} */\n`;
  return `/**\n${lines.map((l) => (l ? ` * ${l}` : ' *')).join('\n')}\n */\n`;
}

function constLine(name: string, values: string[]): string {
  const quoted = values.map((v) => `'${v}'`);
  const one = `export const ${name} = e(${quoted.join(', ')});`;
  if (one.length <= WIDTH) return one;
  const lines: string[] = [];
  let line = ' ';
  for (const q of quoted) {
    if (line.length + q.length + 2 > WIDTH - 1 && line.trim()) {
      lines.push(line);
      line = ' ';
    }
    line += ` ${q},`;
  }
  lines.push(line);
  return `export const ${name} = e(\n${lines.join('\n')}\n);`;
}

export function renderEnumsTs(file: EnumsFile): string {
  let out = HEADER;
  let group = '';
  for (const [key, def] of Object.entries(file.enums)) {
    if (def.group !== group) {
      group = def.group;
      out += `\n${RULE}\n// ${group}\n${RULE}\n`;
    }
    const name = key.toUpperCase();
    out += `\n${docComment(def)}${constLine(name, def.values)}\nexport type ${def.type} = Of<typeof ${name}>;\n`;
  }
  return out;
}
