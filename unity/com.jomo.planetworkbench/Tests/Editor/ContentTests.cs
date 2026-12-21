using System.Linq;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    public class ContentTests
    {
        static ContentSet Content => Fixtures.Content;

        [Test]
        public void MatchesTheContentTheFixturesWereMadeFrom()
        {
            var index = Fixtures.Load("index.json");
            Assert.AreEqual((string)index["content_hash"], Content.Hash(),
                "Package content and fixtures are out of step: run npm run unity:sync and npm run unity:fixtures in planet-workbench");
        }

        [Test]
        public void LoadsEveryEnumAndFile()
        {
            Assert.AreEqual(ContentSet.SupportedFormat, Content.Manifest.Format);
            Assert.AreEqual(Content.Manifest.Files.Length, Content.Texts.Count - 1 - Content.Manifest.Enums.Length);
            Assert.Greater(Content.Enums.All.Count, 50);
            foreach (var f in Content.Manifest.Files) Assert.IsNotNull(Content.Raw(f), f);
        }

        [Test]
        public void EnumConstantsNameRealEnums()
        {
            Assert.AreEqual("terrestrial", Content.Enums.Values(E.PlanetType.Key)[0]);
            Assert.AreEqual(new[] { "tiny", "small", "medium", "large", "huge" }, Content.Enums.Values(E.SizeClass.Key).ToArray());
            Assert.AreEqual(2, Content.Enums.IndexOf(E.TechLevel.Key, E.TechLevel.SpaceFaring));
        }

        [Test]
        public void TypedTablesCoverTheirEnums()
        {
            var e = Content.Enums;
            foreach (var t in e.Values(E.PlanetType.Key)) Assert.IsTrue(Content.Planet.PlanetTypeTable.ContainsKey(t), t);
            foreach (var b in e.Values(E.Biome.Key))
            {
                var def = Content.Biomes.BiomeTable[b];
                Assert.IsTrue(Content.Biomes.SatmapTable.ContainsKey(def.GradientFlat), b);
                Assert.IsTrue(Content.Biomes.SatmapTable.ContainsKey(def.GradientSlope), b);
            }
            foreach (var t in e.Values(E.Terrain.Key)) Assert.IsTrue(Content.Terrains.TerrainTable.ContainsKey(t), t);
            foreach (var g in e.Values(E.GovernmentType.Key)) Assert.IsTrue(Content.Government.GovernmentTable.ContainsKey(g), g);
            foreach (var s in e.Values(E.SettlementType.Key))
            {
                var pop = Content.Settlement.SettlementTypeTable[s].Pop;
                Assert.IsTrue((pop.Fixed == null) != (pop.UrbanShare == null), s);
            }
            Assert.AreEqual(new[] { "1", "2", "3", "4", "5" }, Content.Config.Settlement.Pois.Keys.ToArray());
            Assert.AreEqual(1, Content.Config.CountryCount[E.PoliticalStructure.Unified].IntMax);
        }

        [Test]
        public void ConstraintsFilterPools()
        {
            var keys = Content.Enums.Values(E.HazardType.Key);
            var all = Content.Eligible(keys, Content.Geography.HazardTable, new ConstraintContext());
            var airless = Content.Eligible(keys, Content.Geography.HazardTable, new ConstraintContext { HasAtmosphere = false, LiquidWater = false });
            Assert.Greater(all.Count, airless.Count);
            Assert.IsTrue(all.All(x => x.Weight > 0));
        }

        [Test]
        public void RejectsUnknownFieldsAndFormats()
        {
            var planet = Content.Texts["world/planet.json"];
            var withExtra = planet.Replace("\"weight\": 14,", "\"weight\": 14, \"unknownField\": 1,");
            Assert.AreNotEqual(planet, withExtra);
            Assert.Throws<ContentException>(() => Content.WithFile("world/planet", withExtra));
            var manifest = Content.Texts["manifest.json"].Replace("\"format\": 1", "\"format\": 99");
            Assert.Throws<ContentException>(() => Content.WithFile("manifest.json", manifest));
        }
    }
}
