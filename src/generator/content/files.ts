/**
 * Every content file, imported statically so bundlers include them. Keep in
 * step with content/manifest.json (a test checks this).
 */
import config from '../../../content/config.json';
import worldPlanet from '../../../content/world/planet.json';
import worldBiomes from '../../../content/world/biomes.json';
import worldGeography from '../../../content/world/geography.json';
import worldSpecies from '../../../content/world/species.json';
import worldCivilization from '../../../content/world/civilization.json';
import worldOddities from '../../../content/world/oddities.json';
import worldHistory from '../../../content/world/history.json';
import worldEvents from '../../../content/world/events.json';
import societyReligion from '../../../content/society/religion.json';
import societyGovernment from '../../../content/society/government.json';
import societyCulture from '../../../content/society/culture.json';
import societySettlement from '../../../content/society/settlement.json';
import societyPlaces from '../../../content/society/places.json';
import societyTreasures from '../../../content/society/treasures.json';
import societyOrganizations from '../../../content/society/organizations.json';
import societyNpc from '../../../content/society/npc.json';
import societyRelations from '../../../content/society/relations.json';
import societyMotives from '../../../content/society/motives.json';
import societyRumors from '../../../content/society/rumors.json';
import namingStyles from '../../../content/naming/styles.json';
import namingWords from '../../../content/naming/words.json';
import namingPatterns from '../../../content/naming/patterns.json';
import proseLexicon from '../../../content/prose/lexicon.json';
import proseTemplates from '../../../content/prose/templates.json';
import exploreFacts from '../../../content/explore/facts.json';
import exploreLines from '../../../content/explore/lines.json';

export const CONTENT_FILES = {
  'config': config,
  'world/planet': worldPlanet,
  'world/biomes': worldBiomes,
  'world/geography': worldGeography,
  'world/species': worldSpecies,
  'world/civilization': worldCivilization,
  'world/oddities': worldOddities,
  'world/history': worldHistory,
  'world/events': worldEvents,
  'society/religion': societyReligion,
  'society/government': societyGovernment,
  'society/culture': societyCulture,
  'society/settlement': societySettlement,
  'society/places': societyPlaces,
  'society/treasures': societyTreasures,
  'society/organizations': societyOrganizations,
  'society/npc': societyNpc,
  'society/relations': societyRelations,
  'society/motives': societyMotives,
  'society/rumors': societyRumors,
  'naming/styles': namingStyles,
  'naming/words': namingWords,
  'naming/patterns': namingPatterns,
  'prose/lexicon': proseLexicon,
  'prose/templates': proseTemplates,
  'explore/facts': exploreFacts,
  'explore/lines': exploreLines,
};

export type ContentFileName = keyof typeof CONTENT_FILES;
