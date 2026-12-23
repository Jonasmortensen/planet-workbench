using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench.Generation
{
    /// <summary>steps/keyBuildings.ts</summary>
    static class KeyBuildings
    {
        /// <summary>
        /// Settlements stage, after the settlements: each one's land use, and
        /// its key buildings (factories, warehouses, barracks, the town hall),
        /// picked from that land use, its industries and its country's tech.
        /// </summary>
        public static void Generate(Gen g, PlanetBundle bundle, Rng rng)
        {
            var counter = bundle.Pois.Count;
            foreach (var pair in bundle.Settlements)
            {
                var s = pair.Value;
                var r = rng.Fork(s.Id);
                s.LandUse = RollLandUse(g, bundle, r.Fork("land_use"), s);
                PlaceKeyBuildings(g, bundle, r.Fork("buildings"), s, ref counter);
            }
        }

        /// <summary>Shares of the area by use: type, tech, industries, market, garrison and the country's military, with some noise.</summary>
        static Table<double> RollLandUse(Gen g, PlanetBundle b, Rng rng, Settlement s)
        {
            var c = g.C.Settlement;
            var country = b.Countries[s.CountryId];
            var def = c.SettlementTypeTable[s.SettlementType];
            var uses = g.Values(E.LandUse.Key);
            var weights = new List<double>(uses.Count);
            foreach (var u in uses)
            {
                var w = c.LandUseBase[u] * def.LandUse.GetOr(u, 1) * c.LandUseByTech[country.TechLevel].GetOr(u, 1);
                foreach (var ind in s.PrimaryIndustries) w += c.LandUseByIndustry[ind].GetOr(u, 0);
                if (u == E.LandUse.Commercial) w *= c.LandUseByMarket[s.MarketSize];
                if (u == E.LandUse.Military) w *= c.LandUseByGarrison[s.GarrisonStrength] * c.LandUseByMilitaryStrength[country.MilitaryStrength];
                weights.Add(w * Math.Exp(rng.Normal(0, 0.2)));
            }
            var shares = Rng.NormalizeShares(weights);
            var output = new Table<double>();
            for (var i = 0; i < uses.Count; i++) output[uses[i]] = shares[i];
            return output;
        }

        /// <summary>Significance of a place type in a settlement of a size, before who is there counts (rules/places.ts).</summary>
        public static int SizedSignificance(Gen g, string type, int size)
        {
            var sig = g.C.Places.PoiTable[type].Significance;
            if ((size >= 5 && sig >= 1) || (size == 4 && sig >= 2)) sig += 1;
            if (size <= 1 && sig >= 2) sig -= 1;
            return sig;
        }

        /// <summary>
        /// Distinct key building types, more for bigger places. A town's seat of
        /// government comes first, then a building for each of its industries;
        /// each other building draws a land use by its share, then a type of that
        /// use by its weight and the settlement's industries.
        /// </summary>
        static void PlaceKeyBuildings(Gen g, PlanetBundle b, Rng rng, Settlement s, ref int counter)
        {
            var table = g.C.Places.PoiTable;
            var size = g.C.Settlement.SettlementTypeTable[s.SettlementType].Size;
            var candidates = new List<string>();
            foreach (var t in g.Values(E.PoiType.Key))
            {
                var d = table[t];
                if (d.Key != null && !d.WildOnly && d.MinSize <= size) candidates.Add(t);
            }
            var pool = g.C.Eligible(candidates, table, g.CountryContext(b, b.Countries[s.CountryId]), (_, d) =>
            {
                double boost = 0;
                foreach (var i in s.PrimaryIndustries) boost += d.Key.Industries.GetOr(i, 0);
                return d.Key.Weight * (1 + boost);
            });
            bool InPool(string t) => pool.Exists(e => e.Value == t);

            var count = rng.Int(g.Config.Settlement.KeyBuildings[size.ToString()]);
            var types = new List<string>();
            if (size >= 2)
            {
                var seat = Array.Find(g.C.Places.GovernmentSeats[s.GoverningBody], InPool);
                if (seat != null) types.Add(seat);
            }
            // Then a building for each of its industries, in order, while there is room.
            foreach (var ind in s.PrimaryIndustries)
            {
                if (types.Count >= count) break;
                var serves = pool.FindAll(e => !types.Contains(e.Value) && table[e.Value].Key.Industries.GetOr(ind, 0) > 0);
                if (serves.Count > 0) types.Add(rng.WeightedBy(serves, e => e.Weight * table[e.Value].Key.Industries[ind]).Value);
            }
            var landUses = g.Values(E.LandUse.Key);
            while (types.Count < count)
            {
                var left = pool.FindAll(e => !types.Contains(e.Value));
                var uses = new List<string>();
                foreach (var u in landUses)
                    if (left.Exists(e => table[e.Value].Key.LandUse == u)) uses.Add(u);
                if (uses.Count == 0) break;
                var use = rng.WeightedBy(uses, u => s.LandUse[u]);
                types.Add(rng.Weighted(left.FindAll(e => table[e.Value].Key.LandUse == use)));
            }

            var naming = new Naming(g);
            var ph = b.Languages[s.Languages[0]].Phonology;
            var words = g.C.Words;
            var used = new HashSet<string>();
            foreach (var id in s.PoiIds) used.Add(b.Pois[id].Name);
            var significances = g.Values(E.PoiSignificance.Key);
            for (var k = 0; k < types.Count; k++)
            {
                var type = types[k];
                var pr = rng.Fork($"building:{k}");
                var name = "";
                for (var i = 0; i < 6 && (name.Length == 0 || used.Contains(name)); i++)
                {
                    var nr = pr.Fork($"name:{i}");
                    name = Naming.FillPattern(Naming.PickPattern(nr, table[type].NamePatterns), new Dictionary<string, Func<string>>
                    {
                        ["adjective"] = () => nr.Pick(words.Adjectives),
                        ["noun"] = () => nr.Pick(words.Nouns),
                        ["noun2"] = () => nr.Pick(words.Nouns),
                        ["root"] = () => naming.MakeBareName(ph, nr, 2),
                        ["family"] = () => naming.MakeBareName(ph, nr, 2),
                    });
                }
                used.Add(name);
                var poiId = $"poi_{counter++}";
                b.Pois[poiId] = new PointOfInterest
                {
                    Id = poiId, Seed = pr.ChildSeed(poiId), SettlementId = s.Id, NearSettlementId = null, Status = E.PoiStatus.InUse,
                    Name = name, Type = type, Significance = significances[(int)Gen.Clamp(SizedSignificance(g, type, size), 0, 3)],
                    OwnerNpcId = null, OrganizationId = null, KeyBuilding = true, Description = "",
                };
                s.PoiIds.Add(poiId);
            }
        }
    }
}
