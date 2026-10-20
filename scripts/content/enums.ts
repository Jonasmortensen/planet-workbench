/**
 * content/enums/*.json (one file per category, listed in the manifest) are
 * the source of every enum. This module renders them as
 * src/generator/types/enums.ts so TypeScript gets literal union types; a
 * test fails when the generated file is stale (`npm run content:build`).
 */

export interface EnumDef {
  /** TypeScript union type name. */
  type: string;
  /** Index order is meaningful (a scale, low to high unless the comment says otherwise). */
  ordered: boolean;
  /** Safe to add values from content alone; false when code gives specific values their meaning. */
  extensible: boolean;
  comment?: string;
  values: string[];
}

/** One category of enums. */
export interface EnumsFile {
  $schema?: string;
  /** Category heading, shown as a section in the generated code. */
  title: string;
  enums: Record<string, EnumDef>;
}

const WIDTH = 120;
const RULE = `// ${'-'.repeat(75)}`;

const HEADER = `/**
 * GENERATED from content/enums/*.json by \`npm run content:build\`. Do not edit.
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

/** Render the enum files, in manifest order, as one TypeScript module. */
export function renderEnumsTs(files: EnumsFile[]): string {
  let out = HEADER;
  for (const file of files) {
    out += `\n${RULE}\n// ${file.title}\n${RULE}\n`;
    for (const [key, def] of Object.entries(file.enums)) {
      const name = key.toUpperCase();
      out += `\n${docComment(def)}${constLine(name, def.values)}\nexport type ${def.type} = Of<typeof ${name}>;\n`;
    }
  }
  return out;
}

/** Read the enum files listed in content/manifest.json, in order. */
export function readEnumFiles(read: (path: string) => string): EnumsFile[] {
  const manifest = JSON.parse(read('content/manifest.json')) as { enums: string[] };
  return manifest.enums.map((f) => JSON.parse(read(`content/${f}.json`)) as EnumsFile);
}
