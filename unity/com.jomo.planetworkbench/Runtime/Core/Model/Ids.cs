namespace Jomo.PlanetWorkbench
{
    /// <summary>Entity ids: a kind prefix and an index ("country_3", "lang_0"), so the kind reads from the id alone.</summary>
    public static class Ids
    {
        public const string Planet = "planet";

        public const string Country = "country";
        public const string Settlement = "settlement";
        public const string Organization = "org";
        public const string Npc = "npc";
        public const string Poi = "poi";
        public const string Treasure = "treasure";
        public const string Species = "species";
        public const string Language = "lang";
        public const string Religion = "religion";

        public static string Make(string prefix, int index) => prefix + "_" + index;
    }
}
