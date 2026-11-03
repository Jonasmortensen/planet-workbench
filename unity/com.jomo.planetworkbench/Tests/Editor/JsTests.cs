using System.Collections.Generic;
using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    public class JsTests
    {
        [TestCase(2.5, 3)]
        [TestCase(-2.5, -2)]
        [TestCase(0.49999999999999994, 0)]
        [TestCase(1.4999, 1)]
        [TestCase(-0.5, 0)]
        [TestCase(-1.5000001, -2)]
        public void RoundMatchesMathRound(double x, double expected) => Assert.AreEqual(expected, Js.Round(x));

        [Test]
        public void SortIsStable()
        {
            var items = new List<(int key, string tag)> { (2, "a"), (1, "b"), (2, "c"), (1, "d"), (0, "e"), (2, "f") };
            Js.Sort(items, (x, y) => x.key - y.key);
            Assert.AreEqual(new[] { "e", "b", "d", "a", "c", "f" }, items.ConvertAll(i => i.tag).ToArray());
        }

        [Test]
        public void TablesIterateInJavaScriptKeyOrder()
        {
            var t = new Table<int> { { "b", 1 }, { "10", 2 }, { "a", 3 }, { "2", 4 }, { "01", 5 }, { "1", 6 } };
            Assert.AreEqual(new[] { "1", "2", "10", "b", "a", "01" }, new List<string>(t.Keys).ToArray());
            t.Remove("2");
            t.Add("3", 7);
            Assert.AreEqual(new[] { "1", "3", "10", "b", "a", "01" }, new List<string>(t.Keys).ToArray());
        }
    }
}
