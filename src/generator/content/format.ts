/**
 * Canonical formatting for content JSON files. Every writer (scripts, the
 * future in-app editor) uses this, so a file saved by a tool is byte-identical
 * to one written by hand and diffs stay small.
 *
 * Objects and arrays are written on one line when they fit within `width`
 * columns, otherwise one member per line with 2-space indentation. Key order
 * is kept as given.
 */
export function formatContent(value: unknown, width = 120): string {
  return `${format(value, '', 0, width)}\n`;
}

function inline(value: unknown): string {
  if (Array.isArray(value)) return value.length ? `[${value.map(inline).join(', ')}]` : '[]';
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value);
    return entries.length ? `{ ${entries.map(([k, v]) => `${JSON.stringify(k)}: ${inline(v)}`).join(', ')} }` : '{}';
  }
  const s = JSON.stringify(value);
  if (s === undefined || (typeof value === 'number' && !Number.isFinite(value))) {
    throw new Error(`Value cannot be written as JSON: ${String(value)}`);
  }
  return s;
}

/** `used` is the number of columns already taken on the line (indent plus key). */
function format(value: unknown, indent: string, used: number, width: number): string {
  const flat = inline(value);
  if (value === null || typeof value !== 'object' || used + flat.length <= width) return flat;
  const inner = `${indent}  `;
  if (Array.isArray(value)) {
    return `[\n${value.map((v) => inner + format(v, inner, inner.length, width)).join(',\n')}\n${indent}]`;
  }
  const lines = Object.entries(value).map(([k, v]) => {
    const key = `${JSON.stringify(k)}: `;
    return inner + key + format(v, inner, inner.length + key.length, width);
  });
  return `{\n${lines.join(',\n')}\n${indent}}`;
}
