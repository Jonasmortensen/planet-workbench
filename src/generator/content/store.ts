import { CONTENT_FILES, type ContentFileName } from './files';

/**
 * Content store. Every table the generator reads comes from a JSON file in
 * the top-level content/ folder, through contentFile(). Modules keep a
 * reference to each table object, so replaceContent() updates tables in
 * place: the next generation run sees the new content without a reload.
 *
 * Code that copies values out of a table at import time (rather than reading
 * the table when it runs) will not see replacements.
 */

type ContentData = Record<string, unknown>;

const live = CONTENT_FILES as Record<ContentFileName, ContentData>;

export function contentFile<T>(name: ContentFileName): T {
  const data = live[name];
  if (!data) throw new Error(`Unknown content file: ${name}`);
  return data as T;
}

/** Replace a file's tables with new data, keeping every table object's identity. */
export function replaceContent(name: ContentFileName, next: ContentData): void {
  const current = live[name];
  if (!current) throw new Error(`Unknown content file: ${name}`);
  for (const key of Object.keys(current)) {
    if (key === '$schema') continue;
    if (!(key in next)) throw new Error(`Content file ${name} is missing ${key}`);
    const target = current[key];
    const source = next[key];
    if (Array.isArray(target) && Array.isArray(source)) {
      target.splice(0, target.length, ...source);
    } else if (isObject(target) && isObject(source)) {
      for (const k of Object.keys(target)) delete target[k];
      Object.assign(target, source);
    } else if (typeof target !== 'object' && typeof source !== 'object') {
      // Only safe where the module holds the file object itself (config.json).
      current[key] = source;
    } else {
      throw new Error(`Content ${name}.${key} must stay ${Array.isArray(target) ? 'an array' : 'an object'}`);
    }
  }
}

function isObject(x: unknown): x is Record<string, unknown> {
  return x !== null && typeof x === 'object' && !Array.isArray(x);
}
