using NUnit.Framework;

namespace Jomo.PlanetWorkbench.Tests
{
    /// <summary>Unity only: the content in Resources loads and is the same as on disk.</summary>
    public class BuiltInContentTests
    {
        [Test]
        public void LoadsFromResources()
        {
            BuiltInContent.Reload();
            Assert.AreEqual(Fixtures.Content.Hash(), BuiltInContent.Load().Hash());
        }
    }
}
