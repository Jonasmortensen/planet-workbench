# Changelog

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
