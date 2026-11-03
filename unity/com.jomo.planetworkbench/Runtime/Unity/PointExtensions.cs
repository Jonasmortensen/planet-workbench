using UnityEngine;

namespace Jomo.PlanetWorkbench
{
    /// <summary>Between the generator's <see cref="Point"/> (doubles, no UnityEngine) and Unity's Vector2.</summary>
    public static class PointExtensions
    {
        public static Vector2 ToVector2(this Point p) => new Vector2((float)p.X, (float)p.Y);

        public static Point ToPoint(this Vector2 v) => new Point(v.x, v.y);
    }
}
