/**
 * JSON Schemas for content/, generated from the TypeScript content types so
 * their doc comments become schema descriptions. Run `npm run content:schemas`
 * after changing a content type or an enum; a test fails when they are stale.
 */
import { resolve } from 'node:path';
import { createGenerator } from 'ts-json-schema-generator';

const ROOT = resolve(import.meta.dirname, '../..');

/** Schema name (content file without .json; `enums` covers every file in content/enums/) to its root type. */
export const CONTENT_SCHEMAS: Record<string, string> = {
  enums: 'EnumsFile',
  config: 'GeneratorConfig',
  'world/planet': 'PlanetContent',
  'world/biomes': 'BiomesContent',
  'world/geography': 'GeographyContent',
  'world/species': 'SpeciesContent',
  'world/civilization': 'CivilizationContent',
  'world/oddities': 'OdditiesContent',
  'world/history': 'HistoryContent',
  'world/events': 'EventsContent',
  'society/religion': 'ReligionContent',
  'society/government': 'GovernmentContent',
  'society/culture': 'CultureContent',
  'society/settlement': 'SettlementContent',
  'society/places': 'PlacesContent',
  'society/treasures': 'TreasuresContent',
  'society/organizations': 'OrganizationsContent',
  'society/npc': 'NpcContent',
  'society/relations': 'RelationsContent',
  'society/motives': 'MotivesContent',
  'society/rumors': 'RumorsContent',
  'naming/styles': 'StylesContent',
  'naming/words': 'WordsContent',
  'naming/patterns': 'PatternsContent',
  'prose/lexicon': 'LexiconContent',
  'prose/templates': 'TemplatesContent',
  'explore/facts': 'FactsContent',
  'explore/lines': 'LinesContent',
};

type Schema = Record<string, unknown> & { definitions?: Record<string, Record<string, unknown>> };

/** Build every schema, keyed by content file name. */
export function buildSchemas(): Record<string, Schema> {
  const generator = createGenerator({
    path: resolve(ROOT, 'scripts/content/schema-roots.ts'),
    tsconfig: resolve(ROOT, 'tsconfig.json'),
    skipTypeCheck: true,
    expose: 'export',
    topRef: true,
    jsDoc: 'extended',
    sortProps: false,
    additionalProperties: false,
  });
  const out: Record<string, Schema> = {};
  for (const [file, type] of Object.entries(CONTENT_SCHEMAS)) {
    const schema = generator.createSchema(type) as Schema;
    // Content files name their schema for editor support; allow that key at the root.
    const root = schema.definitions![type];
    root.properties = { $schema: { type: 'string' }, ...(root.properties as object) };
    out[file] = { $id: `${file}.schema.json`, ...schema };
  }
  return out;
}
