# Planet Workbench (Unity)

A C# port of the planet-workbench generator. The same seed gives the same
planet as the web tool, read from the same JSON content.

## Install

In another project's `Packages/manifest.json`:

```json
"com.jomo.planetworkbench": "https://github.com/<owner>/planet-workbench.git?path=/unity/com.jomo.planetworkbench"
```

Or, for working on the package next to a checkout of this repo:
`"file:../../planet-workbench/unity/com.jomo.planetworkbench"`.

## Layout

| Folder | What |
| --- | --- |
| `Runtime/Core` | The generator. Plain C# with no UnityEngine reference (`Jomo.PlanetWorkbench`). |
| `Runtime/Unity` | Unity glue: loading the built-in content from Resources (assembly `Jomo.PlanetWorkbench.Unity`). |
| `Runtime/Resources/PlanetWorkbench/Content` | A copy of the repo's `content/`. Do not edit here. |
| `Editor` | The Planet Workbench window, and build support that keeps the core whole under IL2CPP stripping. |
| `Tests/Editor` | EditMode tests. They also run outside Unity through `unity/dotnet`. |
| `Tests/Fixtures~` | Output of the TypeScript generator that the tests compare against. Unity does not import it. |

## Generating

```csharp
using Jomo.PlanetWorkbench;

var content = BuiltInContent.Load();
var generator = new PlanetGenerator(content);

// Stage 1: planet, peoples, faiths and nations, without territory
PlanetBundle world = generator.GenerateWorld("my-seed");

// Your placement system decides where the countries lie (or use the mock)
Landscape landscape = MockLandscape.Place(world, content);

// Stage 2: territory, populations, country history, and the settlements
PlanetBundle settled = generator.GenerateSettlements(world, landscape);

string json = settled.ToJson(indented: true);   // the same JSON as the web tool's bundle
```

Each stage returns a new bundle and leaves its input alone, so the placement
system can take as long as it needs (frames, jobs, a server) before the next
call. **Window → Planet Workbench** generates a planet from a seed in the
editor.

The society stage (connections, organizations, people, places and prose) is
not ported yet.

Everything public is in the `Jomo.PlanetWorkbench` namespace, whichever
assembly it lives in, so one `using` covers it.

## Placing the countries

The landscape says, for every country of the world bundle:

- its share of the surface
- its center (x and y in [0, 1])
- the biomes within its borders, as shares (only biomes the planet has)
- the terrains within its borders, as shares (only terrains the planet has)
- its neighbors

Fill a `Landscape` directly when the placement system already has shares,
or let a `LandscapeBuilder` turn raw measurements into them:

```csharp
var b = new LandscapeBuilder(world, content);
foreach (var region in myMap.Regions)
{
    b.Country(region.CountryId)
     .Area(region.CellCount)                        // any unit; normalized to shares
     .Center(region.Centroid.ToPoint())             // Vector2 → Point
     .Biome(E.Biome.Desert, region.DesertCells)     // any unit; amounts add up
     .Biome(E.Biome.Coast, region.CoastCells)
     .Terrain(E.Terrain.Plains, region.PlainsCells)
     .Terrain(E.Terrain.Mountains, region.MountainCells);
}
foreach (var (a, c) in myMap.Borders) b.Border(a, c);   // both directions
Landscape landscape = b.Build();
```

`Build()`, and `GenerateSettlements` for a hand-made landscape, throw a
`PlacementException` that lists every problem: a missing or unknown country,
no area, a missing or off-surface center, no biomes or terrains or one the
planet lacks, no terrain that can meet a biome (a sea biome needs a sea
terrain, a land biome a land one), or a border with an unknown country.
`landscape.Problems(world, content)` gives the same list without throwing.

What a placement system can read to decide:

- `world.Countries`: names, governments, tech, peoples and stance toward
  the empire (`ImperialAllegiance`)
- `world.Planet.Biomes`: which biomes exist and their planet-wide shares
- `world.Planet.Terrains`: the same for terrains, which dictate height
- `world.Planet.CloudCover` and `world.Planet.Storminess`: the weather,
  each 0..1 (clear to never clear, calm to violent storms all the time)
- `content.Terrains.TerrainTable[terrain]`: `Water`, `Frozen`, `Habitability`
- `content.Biomes.BiomeTable[biome]` (biomes dictate colour):
  - `Habitability`: where people crowd
  - `Water`: sea biomes lie on the water share
  - `GradientFlat` and `GradientSlope`: satmap keys into `SatmapTable`

## Settlements

`settled.Settlements` holds every settlement, keyed by id. Each country's
`CapitalSettlementId` names its capital, its largest place. A settlement
has a type, population, peoples, governance, economy, defences, mood,
customs and history, but no position: placing the settlements is the
distribution system's job. Its type tells the distribution system where it
can stand:

- `content.Settlement.SettlementTypeTable[type].Biomes` and `.Terrains`: the
  only biomes and terrains it can stand on. Null biomes means any biome;
  null terrains means any land terrain (or a frozen sea), and on a world
  with no land, any terrain
- every settlement but the capital has a type that fits at least one
  biome and terrain pair of its country (the capital comes first, whatever
  the ground)

Each settlement also has its land use and its key buildings:

- `LandUse`: shares of its area that are residential, commercial,
  industrial, military, civic and agricultural, summing to 1. They come from
  its type (`SettlementTypeDef.LandUse`), its country's tech, its industries,
  its market, its garrison and its country's military strength, with a
  little noise (the `land_use_*` tables in `society/settlement.json`).
- `PoiIds`: its key buildings, in `settled.Pois` with `KeyBuilding` set.
  These are factories, warehouses, barracks, the town hall and the like, and
  bigger places have more (`settlement.keyBuildings` in `config.json`). A
  town's seat of government comes first, then a building for each of its
  industries. The rest are drawn by land use, then by type within it
  (`PoiDef.Key` in `society/places.json`). There is no repeated type, and
  each type's tech and minimum size are respected. A city might get, for
  example, a market, a foundry and a granary.

Connections, the other places, leaders, current events, organizations and
prose stay empty until the society stage. That stage puts people to work in
the key buildings rather than opening a second one of the same type.

## Content

```csharp
var content = BuiltInContent.Load();                 // the content that ships with the package
var custom  = ContentSet.FromDirectory(path);        // a folder laid out like content/
var tweaked = content.WithFile("world/biomes", json); // swap one file
```

`ContentSet` is immutable and checked as it loads. It rejects:

- a manifest `format` it does not support
- a field the port does not know about
- a missing file

Enum values are strings. The constants in `E` (`E.PlanetType.Ocean`) are
generated from the enum files, and the value order comes from
`content.Enums`.

## Keeping in step with the web tool

Run these from the repo root:

- `npm run unity:sync` copies `content/` into the package and regenerates
  `Runtime/Core/Content/E.g.cs`.
- `npm run unity:fixtures` re-exports the fixtures. Run it after any change
  meant to change output.
- `npm run unity:test` runs the C# tests with `dotnet test`.

`npm test` fails when the package's content, its enum constants or its
fixtures are stale.

Commit the `.meta` files Unity creates in this folder. A package installed
from git is read-only, so Unity cannot create them there.
