using System;
using System.Collections.Generic;
using Jomo.PlanetWorkbench.Generation;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// The planet generator: deterministic, no clock, no unseeded randomness.
    /// The same seed, content and generator version always give the same
    /// bundle, and the same bundle as the web tool.
    ///
    /// Generation runs in stages, with an external placement system in
    /// between that owns the physical map:
    /// <code>
    /// GenerateWorld(seed)                    planet, peoples, faiths, nations (no territory)
    ///   -> landscape system places the countries
    /// GenerateSettlements(world, landscape)  populations, settlements (no positions)
    ///   -> distribution system places the settlements
    /// </code>
    /// </summary>
    public sealed class PlanetGenerator
    {
        /// <summary>The web tool's generator version this port matches.</summary>
        public const string Version = "0.14.0";

        delegate void Step(Gen g, PlanetBundle bundle, Rng rng);

        /// <summary>Steps per stage, in order. Each receives the bundle built so far and its own stream.</summary>
        static readonly List<(string key, Step run)> World = new List<(string, Step)>
        {
            ("planet", PlanetStep.Run),
            ("countries", Countries.Generate),
        };

        static readonly List<(string key, Step run)> Settlements = new List<(string, Step)>
        {
            ("territory", Countries.Settle),
            ("settlements", Generation.Settlements.Generate),
            ("key_buildings", Generation.KeyBuildings.Generate),
        };

        readonly Gen g;

        public PlanetGenerator(ContentSet content)
        {
            g = new Gen(content ?? throw new ArgumentNullException(nameof(content)));
        }

        public ContentSet Content => g.C;

        /// <summary>
        /// Stage 1: the planet, its peoples and faiths, and its nations, without
        /// territory. Place the countries (a <see cref="Landscape"/>) and pass
        /// both to <see cref="GenerateSettlements"/>.
        /// </summary>
        public PlanetBundle GenerateWorld(string seed)
        {
            if (seed == null) throw new ArgumentNullException(nameof(seed));
            var root = new Rng(seed);
            var bundle = new PlanetBundle
            {
                GeneratorVersion = Version,
                Seed = seed,
                Stage = GenerationStage.World,
                Planet = PlanetStep.Empty(root.ChildSeed("planet")),
            };
            RunSteps(bundle, World);
            return bundle;
        }

        /// <summary>
        /// Stage 2, once the placement system has placed the countries:
        /// territory, populations and country history, and every settlement
        /// (without a position: the distribution system places them). Returns a
        /// new bundle; <paramref name="world"/> is not changed.
        /// Throws a <see cref="PlacementException"/> when the landscape cannot be used.
        /// </summary>
        public PlanetBundle GenerateSettlements(PlanetBundle world, Landscape landscape)
        {
            RequireStage(world, GenerationStage.World, nameof(GenerateSettlements));
            if (landscape == null) throw new ArgumentNullException(nameof(landscape));
            var problems = landscape.Problems(world, Content);
            if (problems.Count > 0) throw new PlacementException("Landscape", problems);

            var bundle = world.Clone();
            foreach (var pair in bundle.Countries)
            {
                var placed = landscape.Countries[pair.Key];
                var c = pair.Value;
                c.AreaShare = placed.AreaShare;
                c.Center = placed.Center;
                c.Biomes = placed.Biomes.ConvertAll(b => new BiomeShare { Biome = b.Biome, Share = b.Share });
                Js.Sort(c.Biomes, (a, b) => b.Share - a.Share);
                c.Terrains = placed.Terrains.ConvertAll(t => new TerrainShare { Terrain = t.Terrain, Share = t.Share });
                Js.Sort(c.Terrains, (a, b) => b.Share - a.Share);
                c.NeighborIds = new List<string>(placed.NeighborIds);
            }
            RunSteps(bundle, Settlements);
            bundle.Stage = GenerationStage.Settlements;
            return bundle;
        }

        static void RequireStage(PlanetBundle bundle, string stage, string call)
        {
            if (bundle == null) throw new ArgumentNullException(nameof(bundle));
            if (bundle.Stage != stage) throw new ArgumentException($"{call} needs a bundle at the \"{stage}\" stage, got \"{bundle.Stage}\"");
            if (bundle.GeneratorVersion != Version)
                throw new ArgumentException($"{call} got a bundle from generator {bundle.GeneratorVersion}; this is {Version}");
        }

        void RunSteps(PlanetBundle bundle, List<(string key, Step run)> steps)
        {
            var root = new Rng(bundle.Seed);
            foreach (var (key, run) in steps) run(g, bundle, root.Fork(key));
        }
    }
}
