namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/planet/index.ts</summary>
    static class PlanetStep
    {
        public static Planet Empty(string seed) => new Planet { Seed = seed };

        /// <summary>
        /// World stage, step 1: the planet. Each sub-step gets its own forked
        /// stream, so adding rolls to one sub-step never shifts the others.
        /// </summary>
        public static void Run(Gen g, PlanetBundle bundle, Rng rng)
        {
            var p = bundle.Planet;
            Physical.Roll(g, p, rng.Fork("physical"));
            Geography.RollBiomes(g, p, rng.Fork("biomes"));
            Geography.RollTerrains(g, p, rng.Fork("terrains"));
            Life.Roll(g, p, rng.Fork("life"));
            Life.RollPrecursors(g, p, rng.Fork("precursors"));
            Civilization.RollTech(g, bundle, rng.Fork("tech"));
            Peoples.Roll(g, bundle, rng.Fork("peoples"));
            Geography.RollHazards(g, p, rng.Fork("hazards"));
            Weather.Roll(g, p, rng.Fork("weather"));
            Civilization.RollSociety(g, bundle, rng.Fork("society"));
            Civilization.RollEconomy(g, bundle, rng.Fork("economy"));
            History.Roll(g, bundle, rng.Fork("history"));
            PlanetNames.Roll(g, bundle, rng.Fork("names"));
        }
    }
}
