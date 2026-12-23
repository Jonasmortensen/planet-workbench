using System.Collections.Generic;
using System.Linq;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>Invariants of the settlements step, over many seeds and the mock landscape.</summary>
    public class SettlementTests
    {
        static PlanetGenerator generator;
        static PlanetGenerator Generator => generator ?? (generator = new PlanetGenerator(Fixtures.Content));

        static List<PlanetBundle> settled;

        static List<PlanetBundle> Settled
        {
            get
            {
                if (settled != null) return settled;
                settled = new List<PlanetBundle>();
                for (var i = 0; i < 60; i++)
                {
                    var world = Generator.GenerateWorld($"settlement-{i}");
                    settled.Add(Generator.GenerateSettlements(world, MockLandscape.Place(world, Fixtures.Content)));
                }
                return settled;
            }
        }

        static void ForEachSettlement(System.Action<PlanetBundle, Settlement, Country> check)
        {
            foreach (var b in Settled)
                foreach (var s in b.Settlements.Select(p => p.Value))
                    check(b, s, b.Countries[s.CountryId]);
        }

        [Test]
        public void EveryCountryHasOneCapitalThatIsItsLargestPlace()
        {
            foreach (var b in Settled)
            {
                foreach (var c in b.Countries.Select(p => p.Value))
                {
                    var own = b.Settlements.Select(p => p.Value).Where(s => s.CountryId == c.Id).ToList();
                    Assert.IsNotEmpty(own, $"{b.Seed} {c.Id} has no settlements");
                    var capitals = own.Where(s => s.SettlementType == E.SettlementType.Capital).ToList();
                    Assert.AreEqual(1, capitals.Count, $"{b.Seed} {c.Id}");
                    Assert.AreEqual(capitals[0].Id, c.CapitalSettlementId, $"{b.Seed} {c.Id}");
                    Assert.AreEqual(own.Max(s => s.Population), capitals[0].Population, $"{b.Seed} {c.Id}");
                    Assert.LessOrEqual(own.Sum(s => s.Population), c.Population, $"{b.Seed} {c.Id}");
                }
            }
        }

        [Test]
        public void EveryTypeHasSomewhereToStandInItsCountry()
        {
            var content = Fixtures.Content;
            ForEachSettlement((b, s, c) =>
            {
                var def = content.Settlement.SettlementTypeTable[s.SettlementType];
                var spot = c.Biomes.Any(bs => c.Terrains.Any(ts =>
                    (def.Biomes == null || def.Biomes.Contains(bs.Biome))
                    && (def.Terrains == null || def.Terrains.Contains(ts.Terrain))));
                Assert.IsTrue(spot, $"{b.Seed} {s.Id}: no spot for {s.SettlementType} in {c.Id}");
            });
        }

        [Test]
        public void TechLimitsHold()
        {
            var content = Fixtures.Content;
            var techs = content.Enums.Values(E.TechLevel.Key).ToList();
            ForEachSettlement((b, s, c) =>
            {
                var constraints = content.Settlement.SettlementTypeTable[s.SettlementType].Constraints;
                if (constraints == null) return;
                var tech = techs.IndexOf(c.TechLevel);
                if (constraints.MinTech != null) Assert.GreaterOrEqual(tech, techs.IndexOf(constraints.MinTech), $"{b.Seed} {s.Id}");
                if (constraints.MaxTech != null) Assert.LessOrEqual(tech, techs.IndexOf(constraints.MaxTech), $"{b.Seed} {s.Id}");
            });
        }

        [Test]
        public void PeoplesComeFromTheCountry()
        {
            ForEachSettlement((b, s, c) =>
            {
                Assert.IsTrue(s.Species.All(x => c.Species.Any(y => y.SpeciesId == x.SpeciesId)), $"{b.Seed} {s.Id} species");
                Assert.AreEqual(c.Languages[0], s.Languages[0], $"{b.Seed} {s.Id} main language");
                Assert.IsTrue(s.Languages.All(c.Languages.Contains), $"{b.Seed} {s.Id} languages");
                Assert.AreEqual(1, s.Species.Sum(x => x.Share), 1e-9, $"{b.Seed} {s.Id} species shares");
            });
        }

        [Test]
        public void HistoryStartsWithTheFounding()
        {
            ForEachSettlement((b, s, c) =>
            {
                Assert.AreEqual(E.HistoricalEventType.Founding, s.KeyEvents[0].EventType, $"{b.Seed} {s.Id}");
                Assert.AreEqual(s.FoundingDate, s.KeyEvents[0].Date, $"{b.Seed} {s.Id}");
                Assert.LessOrEqual(s.FoundingDate, -2, $"{b.Seed} {s.Id}");
                for (var i = 0; i < s.KeyEvents.Count; i++)
                {
                    Assert.AreEqual($"event_{s.Id}_{i}", s.KeyEvents[i].Id);
                    if (i > 0) Assert.LessOrEqual(s.KeyEvents[i - 1].Date, s.KeyEvents[i].Date, $"{b.Seed} {s.Id}");
                }
            });
        }

        [Test]
        public void SocietyFieldsWaitForTheSocietyStage()
        {
            ForEachSettlement((b, s, c) =>
            {
                Assert.IsEmpty(s.Connections);
                // Only the key buildings are there yet, and nobody is in them.
                Assert.IsTrue(s.PoiIds.All(id => b.Pois[id].KeyBuilding && b.Pois[id].OwnerNpcId == null && b.Pois[id].OrganizationId == null));
                Assert.IsEmpty(s.CurrentEvents);
                Assert.IsNull(s.LeaderNpcId);
                Assert.AreEqual("", s.Tagline);
            });
        }

        [Test]
        public void LandUseSharesSumToOne()
        {
            ForEachSettlement((b, s, c) =>
            {
                CollectionAssert.AreEqual(Fixtures.Content.Enums.Values(E.LandUse.Key), s.LandUse.Select(p => p.Key));
                Assert.AreEqual(1, s.LandUse.Sum(p => p.Value), 1e-9);
            });
        }

        [Test]
        public void KeyBuildingsAreDistinctAndFitTheSettlement()
        {
            var places = Fixtures.Content.Places.PoiTable;
            ForEachSettlement((b, s, c) =>
            {
                var size = Fixtures.Content.Settlement.SettlementTypeTable[s.SettlementType].Size;
                var types = s.PoiIds.Select(id => b.Pois[id].Type).ToList();
                Assert.IsNotEmpty(types, s.Id);
                Assert.LessOrEqual(types.Count, Fixtures.Content.Config.Settlement.KeyBuildings[size.ToString()].Max);
                Assert.AreEqual(types.Count, types.Distinct().Count());
                foreach (var t in types)
                {
                    Assert.IsNotNull(places[t].Key, t);
                    Assert.LessOrEqual(places[t].MinSize, size);
                }
            });
        }

        [Test]
        public void TheWorldStageHasNoSettlements()
        {
            var world = Generator.GenerateWorld("alpha");
            Assert.IsEmpty(world.Settlements);
            Assert.IsTrue(world.Countries.Select(p => p.Value).All(c => c.CapitalSettlementId == null));
        }
    }
}
