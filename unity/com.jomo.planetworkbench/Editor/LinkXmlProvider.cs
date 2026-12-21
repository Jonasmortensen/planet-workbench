using System.IO;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEditor.UnityLinker;

namespace Jomo.PlanetWorkbench.Editor
{
    /// <summary>
    /// Keeps the core assembly whole in IL2CPP builds. Content classes are only
    /// built by JSON reflection, so the linker would otherwise strip their
    /// setters and constructors. A link.xml inside a package is not picked up,
    /// so this hands one to the linker at build time.
    /// </summary>
    sealed class LinkXmlProvider : IUnityLinkerProcessor
    {
        public int callbackOrder => 0;

        public string GenerateAdditionalLinkXmlFile(BuildReport report, UnityLinkerBuildPipelineData data)
        {
            var path = Path.Combine(data.inputDirectory, "Jomo.PlanetWorkbench.link.xml");
            File.WriteAllText(path, "<linker>\n  <assembly fullname=\"Jomo.PlanetWorkbench\" preserve=\"all\" />\n</linker>\n");
            return path;
        }
    }
}
