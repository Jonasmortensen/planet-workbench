# Planet generator content: format spec

This folder holds every table, word list, prose template and tuning number
the planet generator uses. It is plain JSON so that any implementation (the
TypeScript web tool, a Unity C# port) reads the same content. Algorithms are
not in here; this document describes how the code is expected to read the
data, so implementations agree on what it means.

Content is English only.

## Files

- `manifest.json` lists every content file (`files`) and every enum file
  (`enums`). `format` is bumped whenever a schema change would break an
  existing reader.
- `enums/` defines every enum, one file per category (see below).
- `config.json` holds counts and probabilities: how much of each kind of
  content a planet gets.
- Every other file groups related tables by topic: `world/`, `society/`,
  `naming/`, `prose/`. A file is one JSON object mapping
  **table names** (snake_case) to their data:

  ```json
  {
    "$schema": "../schemas/society/government.schema.json",
    "government_table": { "absolute_monarchy": { "weight": 5, ... }, ... },
    "military_doctrine_table": { ... }
  }
  ```

  A table is always an object or an array, never a bare number or string.
  The only exception is `config.json`, whose top level is the config object.
- `schemas/` has one JSON Schema (draft-07) per file. They are generated from
  the TypeScript types (`npm run content:build`), so do not edit them by hand.
  Field descriptions come from the code's doc comments. Point an editor such as
  VS Code at a file's `$schema` to get validation and autocomplete.

## Formatting

All files use one canonical layout so diffs stay small: 2-space indent; an
object or array is written on a single line when it fits in 120 columns;
otherwise objects get one member per line and lists of plain values (strings,
numbers) are packed onto as few lines as fit. Key
order is meaningful only where noted below, but writers must preserve it. The
TypeScript formatter is `formatContent()` in `src/generator/content/format.ts`.
A test fails if a file is not in canonical form.

## Enums

Each file in `enums/` covers one category (`scales`, `planet`, `npcs`, ...)
and has a `title` plus `enums`, which maps each enum (snake_case, e.g.
`planet_types`) to:

| Field | Meaning |
| --- | --- |
| `type` | The TypeScript type name (`PlanetType`). |
| `values` | The allowed values, in order. |
| `ordered` | `true` for scales. Index order is meaningful (low to high unless `comment` says otherwise); code compares and shifts by index. |
| `extensible` | `true` when a new value can be added from content alone: some table is keyed by the enum, the generator draws from it by weight, and no code needs a case for every value. `false` means code gives values specific meaning; a new value would need code changes. |
| `comment` | Optional note. |

Enum names are unique across all enum files. Every enum value used as a key
or value in a table must be listed in its enum; the schemas enforce this. Tables keyed by a full enum (in the
schemas, objects that list every value as required) must have an entry for
every value, so adding an enum value means adding its entries everywhere the
validator asks for them.

## Weights

- A weight is a non-negative number. A weighted pick chooses an entry with
  probability `weight / sum(weights)`; entries with weight 0 never appear.
  Weights are relative, not percentages.
- Weight maps (`{ "unified": 1.5, "anarchic": 0.2 }`) are usually read by
  iterating the enum's values in the order its enum file lists them and looking each key up,
  with a missing key meaning 0. Fields documented as **multipliers** or
  **bias** (`biosphereBias`, `resourceBias`, `structures`) treat a missing key
  as 1.
- `*_count_weights` arrays give the weight for count 0, 1, 2 and so on by
  index.
- Ranges are `[min, max]`. Count ranges include both ends.
- Chances are probabilities from 0 to 1.
- Numbers are 64-bit floats. Readers should use `double`, never `float`.

## Constraints

Many entries carry an optional `constraints` object restricting where the
entry may be used. An entry is eligible only if every constraint present is
satisfied. A constraint is skipped when the generator has no value for the
matching context (for example, tech constraints while generating physical
planet traits).

| Field | Satisfied when |
| --- | --- |
| `minTech` / `maxTech` | tech level is within the bound (inclusive, `tech_levels` order) |
| `planetTypes` | planet type is in the list |
| `excludePlanetTypes` | planet type is not in the list |
| `anyBiome` | the planet (or place) has at least one of these biomes |
| `requiresAtmosphere` | pressure is at least `thin` |
| `pressures` | pressure is in the list |
| `requiresLiquidWater` | the planet has liquid surface water |
| `biospheres` | biosphere is in the list |
| `minMeanTemp` / `maxMeanTemp` | mean temperature (°C) is within the bound |
| `minSize` | size class is at least this (`size_classes` order) |
| `requiresNatives` / `requiresColonists` | native sapients / colonists are present |
| `origins` | settlement origin is in the list |
| `requiresPrecursors` | precursor ruins or tech are present |
| `governments` | government type is in the list |
| `bodyPlans` | at least one present species has one of these body plans |

## Prose templates

Used in `prose/templates.json`. A template is
`{ "text": "...", "weight"?: number, "when"?: { "fact": ["value", ...] } }`.

- `when`: the template is eligible only if, for every listed fact, the fact's
  current value is one of the listed strings. Facts are strings set by the
  renderer (often `"yes"` / `"no"`).
- A field picks one eligible template by weight (default 1). A
  **template group** list (`Template[][]`) renders one template per inner list
  and joins the non-empty sentences with spaces.
- In `text`:

| Syntax | Meaning |
| --- | --- |
| `{slot}` | the slot's value; a slot the renderer does not supply is an error |
| `{slot\|a}` | prefix "a" or "an" (an before a vowel, except uni-, use-, eu-, one-) |
| `{slot\|cap}` / `{slot\|lower}` | capitalize / lowercase the first letter; modifiers apply left to right |
| `[ ... ]` | optional segment: dropped if any slot inside is missing or empty; no nesting |
| `<sing/plur>` | `sing` for a singular subject, `plur` for a plural one ("they") |

After filling, whitespace is collapsed, spaces before punctuation and doubled
commas or periods left by dropped segments are removed, and a name starting
with "The " mid-sentence becomes "the ".

### Slots and facts per pool

Every slot below is always supplied, so a template may use any of them. A
slot whose subject is absent is the empty string, which is what `[ ... ]`
segments test for. Scale and enum values (`stability`, `wealth`, `mood`,
`law`, ...) are passed as the raw enum value; every other slot is finished
text. Facts are `"yes"` / `"no"` unless a value set is given.

**Planet** (`planet_taglines`, `planet_description`). Singular.
- Facts: `divided`, `has_world_gov`, `two_biomes`, `renamed`, `spacefaring`;
  `origin` (a `settlement_origins` value).
- Slots: `name`, `native_name`, `system`, `type_noun`, `size`, `atmosphere`,
  `biome1`, `biome2`, `biomes` (up to three land biomes), `water`, `temp_min`,
  `temp_max`, `day`, `moons`, `biosphere_sentence`, `population`,
  `species_main`, `species_minor`, `species_list`, `languages`, `world_gov`,
  `seat`, `politics`, `stability`, `wealth`, `first_event`, `first_ago`,
  `first_outcome`, `last_event`, `last_ago`, `last_outcome`.

**Country** (`country_taglines`, `country_description`). Singular.
- Facts: `at_war`, `has_relation`, `has_events`.
- Slots: `name`, `government`, `stability`, `ruler_title`, `ruler_name`,
  `capital`, `demonym`, `motto`, `biome1`, `industry`, `species_main`,
  `species_minor`, `language`, `faith`, `values`, `custom`, `wealth`,
  `industries`, `exports`, `currency`, `military`, `doctrine`, `relation`,
  `other_country`, `relation_reason`, `enemy`, `founded_ago`, `last_event`,
  `last_outcome`, `population`.

**Settlement** (`settlement_taglines`, `settlement_description`). Plural when
more than one public organization is present.
- Facts: `has_poi`, `has_event`, `capital`, `has_org`, `has_events`,
  `event_fits` (the current event suits the mood).
- Slots: `name`, `nickname`, `type_noun`, `country`, `mood`, `wealth`,
  `goods`, `poi`, `event`, `species_main`, `species_minor`, `industry`,
  `org`, `population`, `language`, `faith`, `leader_title`, `leader_name`,
  `corruption` (empty for none), `law`, `governing_body`, `industries`,
  `pois`, `orgs`, `founded_ago`, `last_event`.

**Organization** (`org_taglines`, `org_description`). Singular.
- Facts: `visibility` (a `visibility_levels` value), `state`, `has_rival`,
  `leader_known`.
- Slots: `name`, `org_noun`, `home`, `stated_goal`, `hq`, `motto`, `symbol`,
  `influence`, `wealth`, `relation`, `relation_short`, `rival`,
  `relation_reason`, `scope`, `visibility`, `legality`, `state_role`,
  `country`, `leader_title`, `leader_name`, `leader_home`, `structure`,
  `activities`, `founded_ago`, `founded_ago_short`, `first_event`.

**NPC** (`npc_taglines`, `npc_description`, `npc_greetings`,
`npc_backstory_openings`, `npc_backstory_roles`, `npc_backstory_motives`).
Plural when the NPC's pronouns are (`lexicon.pronouns`).
- Facts: `category` (`leader` or `notable`), `has_org`, `has_faith`, `tone`
  (`cold`, `neutral` or `warm`, from `disposition_tone`), `speech` (a
  `speech_styles` value).
- Slots: `name`, `given`, `occupation`, `settlement`, `country`, `epithet`,
  `title`, `led`, `trait1`, `trait2`, `traits`, `species`, `species_word`,
  `species_plural`, `species_age`, `goal`, `goal_reason`, `fear`, `speech`,
  `disposition`, `disposition_word`, `appearance`, `appearance1`,
  `appearance_bare` (without its article), `mark`, `clothing`, `workplace`,
  `orgs`, `faith`, `They`, `they`, `them`, `their`, `born_ago`, `birthplace`,
  `age`.
- `npc_backstory_events` gets all of the above plus `clause`, `when`,
  `age_then` and `parent_event`, once per life event (up to three, birth
  excluded, only event types with a `life_event_clause`). The backstory is the
  opening, the events, the role and the motive, each with its first letter
  capitalized, joined by spaces.

**Places and treasures.** No facts unless listed; singular.
- `poi_descriptions`: `name`, `poi`, `settlement`, `owner`, `flavor`,
  `significance`.
- `home_descriptions`: the same plus `household` and `residents`.
- `wild_descriptions`: `name`, `poi`, `status` (`abandoned` or `forgotten`),
  `near`, `flavor`, `significance`.
- `treasure_descriptions`: fact `embodied`; slots `name`, `rarity`, `noun`,
  `where`, `holder`, `gift` (`gift` or `knowledge`), `detail`, `guards`,
  `visibility`.

### Lexicon phrases

Most `prose/lexicon.json` entries are plain text dropped into a slot. Some
are themselves filled with the template syntax before use: goal, fear and
secret phrases (`{target}`, `{they}`, `{them}`, `{their}`, and `<a/b>` by the
subject's number), `speech_phrase` (`<a/b>`), `political_phrase`
(`{count}`), `scope_phrase` (`{planet}`, `{country}`, `{settlement}`),
`significance_phrase` and `wild_significance_phrase` (`{settlement}`,
`{country}`), `wild_treasure_visibility_line` (`{settlement}`),
`life_event_clause` (the NPC slots), and the number, treasure and one-off
phrases, whose slots are listed in their schema descriptions.

Shared text rules:

- Lists read "a", "a and b", "a, b and c"; empty items are skipped.
- An enum value used as a word has its underscores replaced by spaces.
- Counts of years and small numbers use en-US digit grouping ("12,400").
- A number given in `population_phrase` units is shown with no decimals from
  100 up, one decimal (trailing ".0" dropped) from 10, otherwise two decimals
  with trailing zeros dropped. Numbers below every `min` are written in full.

## Name patterns

`{ "pattern": "...", "weight": number }`, picked by weight. `{slot}` is
replaced with a generated value; slots differ per table and are listed in the
TypeScript type docs (for example `{root}` is a word in the relevant language,
`{adjective}` / `{noun}` / `{epithet}` / `{landform}` come from
`naming/words.json`). An unknown slot is left as written.

## Placement

The generator does not decide where anything lies. An external placement
system builds the landscape between generation stages: it places the
countries after the world stage, and the settlements after the settlements
stage. Positions are normalized planet-surface coordinates, `{ x, y }` in
[0, 1]. The two hand-offs:

- After the world stage, for every country: `area_share` (all countries sum
  to 1), `center`, `biomes` and `terrains` (shares within its borders, each
  list summing to 1, only ones the planet has) and `neighbor_ids` (countries
  sharing a border; must be symmetric).
- After the settlements stage, a position for every settlement. Each
  settlement's `land_use` (area shares by use, summing to 1) and its key
  buildings (points of interest with `key_building` set) can guide how the
  placement system lays out its districts.

Content it should respect:

- Terrain and biome are separate layers with separate shares: the terrain
  dictates height, the biome dictates colour. Biomes are all land; water comes
  only from the sea terrain (`ocean_basin`), which takes the planet's water share
  when the water is liquid, and the water level itself.
- `world/terrains.json` `terrain_table`: `water` (`sea` or `land`), `frozen`
  (sea that can be built on) and `habitability`. Turning a terrain name into
  heights is the placement system's job.
- `world/biomes.json` `biome_table`: `habitability`, `water` (`wet` needs liquid
  water) and `gradientFlat` / `gradientSlope`, the
  colour ramps for flat and sloped ground. Both name an entry of
  `satmap_table`, a library of ramps (`stops`: `at` from 0 to 1 in increasing
  order, `color` as `#rrggbb`) sampled the way Gaea samples its satmaps.
  Readers only need `stops`. They are built from each entry's `materials`
  (plus optional `streak` and `stopCount`) by the web tool's
  `npm run content:satmaps`; edit the materials, not the stops.
- `society/settlement.json` `settlement_type_table`: `biomes` and `terrains`,
  the only ones a type may stand in and on (a mine needs rock to dig, a
  submerged city lies under the sea). Omitted means any land (or frozen sea);
  on a world without land, any. Every settlement must be placed on a biome and
  terrain of its country that its type allows; the generator only creates types
  that have such a spot.
- Areas that need one habitability number (population) take the geometric mean
  of the biome and terrain averages.
- Places in the wilds have no position: each names the settlement it lies
  near (`near_settlement_id`), and the placement system puts it there.

## Editing content

- In this repo, edit the JSON and run `npm test`. The golden test fails if
  generation output changes; when the change is intended, run
  `npm run golden:update`.
- After adding an enum value or changing a content type, run
  `npm run content:build` to regenerate `src/generator/types/enums.ts` and the
  schemas.
- After editing satmap `materials`, run `npm run content:satmaps`.
- At runtime, the web tool can swap content without a reload:
  `replaceContent(file, data)` (in `src/generator/content/store.ts`) replaces a
  file's tables in place, and the next generation uses them.
