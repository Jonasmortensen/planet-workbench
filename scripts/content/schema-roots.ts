/**
 * Root types for the content schemas: one per content file. Read by
 * scripts/content/schemas.ts; see CONTENT_SCHEMAS there for the file mapping.
 */
export type { EnumsFile } from './enums';
export type { GeneratorConfig } from '../../src/generator/config';
export type { PlanetContent } from '../../src/generator/content/planet';
export type { BiomesContent } from '../../src/generator/content/biomes';
export type { GeographyContent } from '../../src/generator/content/geography';
export type { SpeciesContent } from '../../src/generator/content/species';
export type { CivilizationContent } from '../../src/generator/content/civilization';
export type { OdditiesContent } from '../../src/generator/content/oddities';
export type { HistoryContent } from '../../src/generator/content/history';
export type { EventsContent } from '../../src/generator/content/events';
export type { ReligionContent } from '../../src/generator/content/religion';
export type { GovernmentContent } from '../../src/generator/content/government';
export type { CultureContent } from '../../src/generator/content/culture';
export type { SettlementContent } from '../../src/generator/content/settlement';
export type { PlacesContent } from '../../src/generator/content/places';
export type { TreasuresContent } from '../../src/generator/content/treasures';
export type { OrganizationsContent } from '../../src/generator/content/organizations';
export type { NpcContent } from '../../src/generator/content/npc';
export type { RelationsContent } from '../../src/generator/content/relations';
export type { MotivesContent } from '../../src/generator/content/motives';
export type { RumorsContent } from '../../src/generator/content/rumors';
export type { StylesContent } from '../../src/generator/content/naming/styles';
export type { WordsContent } from '../../src/generator/content/naming/words';
export type { PatternsContent } from '../../src/generator/content/naming/patterns';
export type { LexiconContent } from '../../src/generator/content/prose/lexicon';
export type { TemplatesContent } from '../../src/generator/content/prose/templates';
export type { FactsContent } from '../../src/explore/facts';
export type { LinesContent } from '../../src/explore/lines';
