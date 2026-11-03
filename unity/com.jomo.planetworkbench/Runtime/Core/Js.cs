using System;
using System.Collections.Generic;

namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// JavaScript semantics the TypeScript generator relies on. The port uses
    /// these wherever .NET behaves differently, so the same seed gives the
    /// same values in both implementations.
    /// </summary>
    public static class Js
    {
        /// <summary>
        /// <c>Math.round</c>: halves round toward positive infinity (2.5 to 3,
        /// -2.5 to -2). <see cref="Math.Round(double)"/> rounds halves to even.
        /// </summary>
        public static double Round(double x)
        {
            if (double.IsNaN(x) || double.IsInfinity(x)) return x;
            // floor(x + 0.5) would round 0.49999999999999994 up.
            var f = Math.Floor(x);
            return x - f >= 0.5 ? f + 1 : f;
        }

        /// <summary><c>Math.round</c> to an int.</summary>
        public static int RoundToInt(double x) => (int)Round(x);

        /// <summary>
        /// <c>Array.prototype.sort</c> with a comparator: stable, in place.
        /// <see cref="List{T}.Sort()"/> is not stable. The comparator returns a
        /// number like a JavaScript one (negative, zero or positive).
        /// </summary>
        public static void Sort<T>(List<T> items, Func<T, T, double> compare)
        {
            if (items.Count < 2) return;
            var buffer = new T[items.Count];
            MergeSort(items, buffer, 0, items.Count, compare);
        }

        /// <summary>A stably sorted copy (<c>[...items].sort(compare)</c>).</summary>
        public static List<T> Sorted<T>(IEnumerable<T> items, Func<T, T, double> compare)
        {
            var list = new List<T>(items);
            Sort(list, compare);
            return list;
        }

        static void MergeSort<T>(List<T> items, T[] buffer, int lo, int hi, Func<T, T, double> compare)
        {
            if (hi - lo < 2) return;
            var mid = (lo + hi) / 2;
            MergeSort(items, buffer, lo, mid, compare);
            MergeSort(items, buffer, mid, hi, compare);
            int i = lo, j = mid, k = lo;
            // Take from the left run on ties, which keeps equal items in order.
            while (i < mid && j < hi) buffer[k++] = compare(items[j], items[i]) < 0 ? items[j++] : items[i++];
            while (i < mid) buffer[k++] = items[i++];
            while (j < hi) buffer[k++] = items[j++];
            for (k = lo; k < hi; k++) items[k] = buffer[k];
        }

        /// <summary>
        /// <c>Math.hypot</c> as V8 computes it: normalized by the largest value,
        /// Kahan-summed. Plain <c>Math.Sqrt(x * x + y * y)</c> can differ in the
        /// last bit, which can flip a distance comparison.
        /// </summary>
        public static double Hypot(double x, double y)
        {
            x = Math.Abs(x);
            y = Math.Abs(y);
            if (double.IsInfinity(x) || double.IsInfinity(y)) return double.PositiveInfinity;
            if (double.IsNaN(x) || double.IsNaN(y)) return double.NaN;
            var max = Math.Max(x, y);
            if (max == 0) return 0;
            double sum = 0, compensation = 0;
            foreach (var v in new[] { x, y })
            {
                var n = v / max;
                var summand = n * n - compensation;
                var preliminary = sum + summand;
                compensation = preliminary - sum - summand;
                sum = preliminary;
            }
            return Math.Sqrt(sum) * max;
        }

        /// <summary>
        /// Whether a string is an array index key ("0", "17", not "01" or "-1").
        /// JavaScript objects list these keys first, in numeric order, before
        /// all other keys in insertion order.
        /// </summary>
        public static bool IsArrayIndex(string key, out uint index)
        {
            index = 0;
            if (string.IsNullOrEmpty(key) || key.Length > 10) return false;
            if (key.Length > 1 && key[0] == '0') return false;
            ulong n = 0;
            foreach (var c in key)
            {
                if (c < '0' || c > '9') return false;
                n = n * 10 + (ulong)(c - '0');
            }
            if (n >= uint.MaxValue) return false;
            index = (uint)n;
            return true;
        }
    }
}
