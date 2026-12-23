# Changelog

## 0.9.0

- Land use and key buildings per settlement (generator 0.14.0), made in the settlements stage by a new `key_buildings` step.
  - `Settlement.LandUse` gives the shares of the settlement's area that are residential, commercial, industrial, military, civic and agricultural. They come from its type, tech, industries, market, garrison and its country's military strength.
  - `PlanetBundle.Pois` holds a new `PointOfInterest` model. In the settlements stage it holds each settlement's key buildings (`KeyBuilding` set), listed in `Settlement.PoiIds`. A capital gets 8–12 of them, a hamlet 1–2.
- New place types: factory, foundry, refinery, textile mill, power plant, military base, armory, clinic and granary. Factories, refineries, power plants and military bases need civilized tech.
- Content:
  - `society/places.json` is now typed as `PlacesContent`, with `PoiDef.Key` (`KeyBuildingDef`).
  - New `land_use_*` tables in `society/settlement.json`, and `SettlementTypeDef.LandUse`.
  - `settlement.keyBuildings` in `config.json`.
  - The `LandUse` enum.
- Settlement names, populations and everything else are unchanged. Bundles from 0.13.0 are no longer accepted by `GenerateSettlements`.

## 0.8.1

- Generator 0.13.0: in the society stage (web tool only, not ported yet), every organization now has its seat in its headquarters settlement. No change to what this package generates; bundles from 0.12.0 are no longer accepted by `GenerateSettlements`.

## 0.8.0

- Imperial allegiance per nation (generator 0.12.0): `Country.ImperialAllegiance` is `indifferent`, `enemy` or `ally`, set in the world stage. The planet's tech level picks a planet-wide pattern (`country.imperialPatterns` in `config.json`):
  - primitive: all indifferent, or (1 in 4) one nation took the empire for a god and is an ally
  - civilized: all indifferent (40%), mostly indifferent (40%: one nation, up to a third of them, each an ally or an enemy), all allies (10%) or all enemies (10%)
  - space-faring: all allies, all enemies, or a mix of both (a third each)
- A space-faring nation is never indifferent, whatever its planet's pattern. Every other generated value is unchanged.

## 0.7.0

- Weather per planet (generator 0.11.0): `Planet.CloudCover` and `Planet.Storminess`, both 0..1. Cloud cover comes from moisture (open sea, warmth, ice), hazes from the atmosphere's composition, and the air pressure. Storminess comes from pressure, moisture, seasons, temperature contrast and spin, plus weather hazards (superstorms, sandstorms, blizzards, floods, acid rain) by severity. Every other generated value is unchanged.
- Content: `cloud_by_pressure`, `haze_by_composition` and `storm_by_pressure` in `world/planet.json`, `CloudBias` and `StormBias` on planet types, and `HazardDef.Storminess` in `world/geography.json`.

## 0.6.0

- The sea is a biome now, not a terrain (generator 0.10.0): the `ocean` biome (water `"sea"`) takes the liquid water coverage and land biomes share the rest. Terrains are all land and share the whole surface.
- Every planet biome has a water level: `Planet.Biomes` holds `PlanetBiomeShare` with `WaterLevel`, 0..1, rolled per planet from `BiomeDef.WaterLevel` (0 on planets without liquid water): how wet the ground under the biome is, roughly the fraction of it the placement system puts under water. 0 is dry land, 0.5 a wetland that is half water, 1 the sea floor; below 0.5 counts as land.
- Breaking: `ocean_basin` is gone, and so are `TerrainDef.Water` and `TerrainDef.Frozen`. `Gen.HasLiquidWater`, `PlanetHasLand` and the settlement rules read the sea from the biomes (`IsSeaBiome`); `submerged_city` stands in the ocean biome, `floating_city` may, and `port` stands on plains or hills by the coast.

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
