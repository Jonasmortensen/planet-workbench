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

Which slots and facts exist for each template pool is defined by the
renderer (`src/generator/render/`).

## Name patterns

`{ "pattern": "...", "weight": number }`, picked by weight. `{slot}` is
replaced with a generated value; slots differ per table and are listed in the
TypeScript type docs (for example `{root}` is a word in the relevant language,
`{adjective}` / `{noun}` / `{epithet}` / `{landform}` come from
`naming/words.json`). An unknown slot is left as written.

## Placement

The generator does not decide where anything lies. An external placement
system builds the landscape between generation stages: it places the
countries (area share, center, biomes, neighbors) after the world stage, and
the settlements after the settlements stage. The hand-off types are in
`src/generator/types/placement.ts`. Content it should respect:

- `world/biomes.json` `biome_table`: `habitability` (where people crowd),
  `water` (sea biomes lie on the water share), `terrains` (typical terrain for
  a settlement in that biome), and `gradientFlat` / `gradientSlope`, the
  colour ramps for flat and sloped ground. Both name an entry of
  `satmap_table`, a library of ramps (`stops`: `at` from 0 to 1 in increasing
  order, `color` as `#rrggbb`) sampled the way Gaea samples its satmaps.
  The ramps are generated from a list of materials per satmap by
  `npm run content:satmaps` (`scripts/satmaps.ts`); edit the materials there,
  not the stops.
- `society/settlement.json` `settlement_type_table`: `biomes` (the only biomes
  a type may stand in) and `terrains` (the terrain a type implies: an orbital
  station is in orbit, a port on the coast). Every settlement must be placed
  in one of its country's biomes that its type allows; the generator only
  creates types that fit at least one.
- Places in the wilds have no position: each names the settlement it lies
  near (`near_settlement_id`), and the placement system puts it there.

## Editing content

- In this repo, edit the JSON and run `npm test`. The golden test fails if
  generation output changes; when the change is intended, run
  `npm run golden:update`.
- After adding an enum value or changing a content type, run
  `npm run content:build` to regenerate `src/generator/types/enums.ts` and the
  schemas.
- At runtime, the web tool can swap content without a reload:
  `replaceContent(file, data)` (in `src/generator/content/store.ts`) replaces a
  file's tables in place, and the next generation uses them.
