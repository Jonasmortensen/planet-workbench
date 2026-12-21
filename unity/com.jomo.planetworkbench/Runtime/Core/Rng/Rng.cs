using System;
using System.Collections.Generic;
using Newtonsoft.Json;

namespace Jomo.PlanetWorkbench
{
    /// <summary>A value with a weight, <c>{ "value": ..., "weight": ... }</c> in JSON.</summary>
    public readonly struct WeightedEntry<T>
    {
        [JsonProperty("value")] public readonly T Value;
        [JsonProperty("weight")] public readonly double Weight;

        [JsonConstructor]
        public WeightedEntry(T value, double weight)
        {
            Value = value;
            Weight = weight;
        }
    }

    /// <summary>
    /// Seeded random stream (sfc32 seeded by cyrb128). Every generator step
    /// gets one and forks child streams with stable keys, so adding a roll in
    /// one place never shifts the values rolled elsewhere. Matches the
    /// TypeScript <c>Rng</c> call for call.
    /// </summary>
    public sealed class Rng
    {
        public string Seed { get; }

        uint a, b, c, d;

        public Rng(string seed)
        {
            Seed = seed;
            var h = Hash.Cyrb128(seed);
            a = h[0];
            b = h[1];
            c = h[2];
            d = h[3];
            for (var i = 0; i < 12; i++) Next();
        }

        /// <summary>Child stream derived from this stream's seed and a key (not its state).</summary>
        public Rng Fork(string key) => new Rng(Hash.DeriveSeed(Seed, key));

        /// <summary>Child seed string, for entities that store their own seed.</summary>
        public string ChildSeed(string key) => Hash.DeriveSeed(Seed, key);

        /// <summary>Float in [0, 1).</summary>
        public double Next()
        {
            unchecked
            {
                var t = a + b;
                a = b ^ (b >> 9);
                b = c + (c << 3);
                c = (c << 21) | (c >> 11);
                d = d + 1;
                t = t + d;
                c = c + t;
                return t / 4294967296.0;
            }
        }

        /// <summary>Float in [min, max).</summary>
        public double Float(double min, double max) => min + (max - min) * Next();

        public double Float(MinMax range) => Float(range.Min, range.Max);

        /// <summary>Integer in [min, max], inclusive.</summary>
        public int Int(int min, int max)
        {
            if (max < min) throw new ArgumentException($"Rng.Int: max ({max}) < min ({min})");
            return min + (int)Math.Floor(Next() * (max - min + 1));
        }

        public int Int(MinMax range) => Int(range.IntMin, range.IntMax);

        public bool Chance(double p) => Next() < p;

        public T Pick<T>(IReadOnlyList<T> items)
        {
            if (items.Count == 0) throw new InvalidOperationException("Rng.Pick: empty list");
            return items[(int)Math.Floor(Next() * items.Count)];
        }

        /// <summary>Weighted pick. Entries with weight &lt;= 0 are never chosen.</summary>
        public T Weighted<T>(IReadOnlyList<WeightedEntry<T>> entries)
        {
            double total = 0;
            foreach (var e in entries)
                if (e.Weight > 0) total += e.Weight;
            if (total <= 0) throw new InvalidOperationException("Rng.Weighted: no positive weights");
            var roll = Next() * total;
            foreach (var e in entries)
            {
                if (e.Weight <= 0) continue;
                roll -= e.Weight;
                if (roll < 0) return e.Value;
            }
            // Floating point fallthrough: return the last positive entry.
            for (var i = entries.Count - 1; i >= 0; i--)
                if (entries[i].Weight > 0) return entries[i].Value;
            throw new InvalidOperationException("unreachable");
        }

        /// <summary>Weighted pick over items with a weight accessor.</summary>
        public T WeightedBy<T>(IReadOnlyList<T> items, Func<T, double> weightOf)
        {
            var entries = new List<WeightedEntry<T>>(items.Count);
            foreach (var item in items) entries.Add(new WeightedEntry<T>(item, weightOf(item)));
            return Weighted(entries);
        }

        /// <summary>Weighted pick of keys, in the given key order; a key missing from the weights weighs 0.</summary>
        public string WeightedKeys(IReadOnlyList<string> keys, IReadOnlyTable<double> weights) =>
            WeightedBy(keys, k => weights.GetOr(k, 0));

        /// <summary>Fisher-Yates shuffle; returns a new list.</summary>
        public List<T> Shuffle<T>(IReadOnlyList<T> items)
        {
            var output = new List<T>(items);
            for (var i = output.Count - 1; i > 0; i--)
            {
                var j = (int)Math.Floor(Next() * (i + 1));
                var tmp = output[i];
                output[i] = output[j];
                output[j] = tmp;
            }
            return output;
        }

        /// <summary>n distinct items, uniform, without replacement.</summary>
        public List<T> Sample<T>(IReadOnlyList<T> items, int n)
        {
            var shuffled = Shuffle(items);
            var count = Math.Max(0, Math.Min(n, items.Count));
            return shuffled.GetRange(0, count);
        }

        /// <summary>n distinct items, weighted, without replacement. Returns fewer if not enough positive weights.</summary>
        public List<T> WeightedSample<T>(IReadOnlyList<WeightedEntry<T>> entries, int n)
        {
            var pool = new List<WeightedEntry<T>>();
            foreach (var e in entries)
                if (e.Weight > 0) pool.Add(e);
            var output = new List<T>();
            var indices = new List<WeightedEntry<int>>(pool.Count);
            while (output.Count < n && pool.Count > 0)
            {
                indices.Clear();
                for (var i = 0; i < pool.Count; i++) indices.Add(new WeightedEntry<int>(i, pool[i].Weight));
                var picked = Weighted(indices);
                output.Add(pool[picked].Value);
                pool.RemoveAt(picked);
            }
            return output;
        }

        /// <summary>Standard normal via Box-Muller.</summary>
        public double Normal(double mean = 0, double sd = 1)
        {
            double u = 0;
            while (u == 0) u = Next();
            var v = Next();
            return mean + sd * Math.Sqrt(-2 * Math.Log(u)) * Math.Cos(2 * Math.PI * v);
        }

        /// <summary>Normal clamped into [min, max].</summary>
        public double NormalClamped(double mean, double sd, double min, double max) =>
            Math.Min(max, Math.Max(min, Normal(mean, sd)));

        /// <summary>
        /// Split 1.0 into n positive shares. Lower <paramref name="evenness"/> gives
        /// more uneven splits. Shares are rounded to 3 decimals and sum to exactly 1.
        /// </summary>
        public double[] Shares(int n, double evenness = 1)
        {
            if (n <= 0) return new double[0];
            var raw = new double[n];
            for (var i = 0; i < n; i++) raw[i] = Math.Pow(Float(0.05, 1), 1 / Math.Max(0.05, evenness));
            return NormalizeShares(raw);
        }

        /// <summary>Normalize weights to shares rounded to 3 decimals that sum to exactly 1 (or to <paramref name="total"/>).</summary>
        public static double[] NormalizeShares(IReadOnlyList<double> weights, double total = 1)
        {
            double sum = 0;
            foreach (var w in weights) sum += w;
            var scaled = new double[weights.Count];
            if (sum <= 0) return scaled;
            for (var i = 0; i < scaled.Length; i++) scaled[i] = Math.Max(0.001, Js.Round(weights[i] / sum * total * 1000) / 1000);
            double scaledSum = 0;
            foreach (var s in scaled) scaledSum += s;
            var diff = Js.Round((total - scaledSum) * 1000) / 1000;
            // Push rounding error onto the largest share.
            var maxIdx = 0;
            for (var i = 1; i < scaled.Length; i++)
                if (scaled[i] > scaled[maxIdx]) maxIdx = i;
            if (scaled.Length > 0) scaled[maxIdx] = Js.Round((scaled[maxIdx] + diff) * 1000) / 1000;
            return scaled;
        }
    }
}
