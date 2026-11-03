namespace Jomo.PlanetWorkbench
{
    /// <summary>
    /// cyrb128: fast 128-bit string hash. Turns seed strings into PRNG state
    /// and derives child seeds. Hashes UTF-16 code units, like JavaScript's
    /// <c>charCodeAt</c>.
    /// </summary>
    public static class Hash
    {
        public static uint[] Cyrb128(string str)
        {
            unchecked
            {
                uint h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
                foreach (uint k in str)
                {
                    h1 = h2 ^ ((h1 ^ k) * 597399067);
                    h2 = h3 ^ ((h2 ^ k) * 2869860233);
                    h3 = h4 ^ ((h3 ^ k) * 951274213);
                    h4 = h1 ^ ((h4 ^ k) * 2716044179);
                }
                h1 = (h3 ^ (h1 >> 18)) * 597399067;
                h2 = (h4 ^ (h2 >> 22)) * 2869860233;
                h3 = (h1 ^ (h3 >> 17)) * 951274213;
                h4 = (h2 ^ (h4 >> 19)) * 2716044179;
                h1 ^= h2 ^ h3 ^ h4;
                h2 ^= h1;
                h3 ^= h1;
                h4 ^= h1;
                return new[] { h1, h2, h3, h4 };
            }
        }

        /// <summary>64-bit hex digest of a string (16 hex chars).</summary>
        public static string HashHex(string str)
        {
            var h = Cyrb128(str);
            return h[0].ToString("x8") + h[1].ToString("x8");
        }

        /// <summary>
        /// A stable child seed from a parent seed and a key. Depends only on
        /// (parent, key), never on how much randomness the parent stream has used.
        /// </summary>
        public static string DeriveSeed(string parent, string key) => HashHex(parent + "::" + key);
    }
}
