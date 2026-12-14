# Changelog

## 0.5.0

- `GenerateSettlements` now makes the settlements too, matching the web tool for every fixture seed: count and types per country, populations, peoples, governance, economy, defences, names and nicknames, mood, customs and history. `PlanetBundle.Settlements` holds them, and each country's `CapitalSettlementId` is set.
- `Settlement`, `Connection` and `CurrentEvent` model types. Connections, places, leaders, current events and prose stay empty until the society stage.
- The Planet Workbench window lists each country's settlements.

## 0.4.0

- Terrain and biome are now separate layers with separate shares (generator 0.9.0). Terrains dictate height, biomes colour: `Planet.Terrains`, `Country.Terrains`, `CountryPlacement.Terrains` and `world/terrains.json`.
- Breaking: the landscape answer needs terrains per country; `LandscapeBuilder` takes the content and has `Terrain(...)`; `Landscape.Problems` takes the content.
- Breaking: the biomes `mountains`, `highlands`, `badlands`, `caverns`, `dunes`, `floating_isles` and `shard_fields` are gone (now terrains, or replaced by `alpine`, `heath` and `barren_rock`), and so is the settlement terrain list on biomes.

## 0.3.0

- Countries in the world stage, and `GenerateSettlements(world, landscape)`: territory, populations, military strength and country history.
- The country placement hand-off: `Landscape`, `LandscapeBuilder` (normalizes raw measurements, mirrors borders), `PlacementException`, and `MockLandscape`, all matching the web tool.
- `Point` with `ToVector2` and `ToPoint` helpers in Unity.

## 0.2.0

- `PlanetGenerator.GenerateWorld`: the planet step (physical traits, biomes, life, precursors, tech, peoples, hazards, society, economy, history, names), matching the web tool for every fixture seed.
- The naming system: phonologies, words, place and personal names.
- `PlanetBundle` with JSON export, and a Planet Workbench editor window.

## 0.1.0

- Package skeleton, content loading and enum constants, the seeded RNG, constraints, and tests against fixtures from the TypeScript generator.
