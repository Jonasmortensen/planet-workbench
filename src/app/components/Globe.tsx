import { useId } from 'react';
import type { AtmosphereComposition, Planet } from '../../generator';
import { BIOME_TABLE, SATMAP_TABLE } from '../../generator/content';

/** Halo colour per atmosphere; none for airless worlds. */
const HALO: Partial<Record<AtmosphereComposition, string>> = {
  breathable: '#8cc8ff', tainted: '#b9c98a', toxic: '#c9d65a', corrosive: '#e39a4c', inert: '#b7c3d6',
  methane: '#7fd6c4', spore_laden: '#d79acb', exotic: '#b08cff',
};

const R = 84;

/** A small integer from the planet seed, so each planet's terrain noise differs. */
function seedOf(seed: string): number {
  let h = 0;
  for (const ch of seed) h = (h * 31 + ch.charCodeAt(0)) % 997;
  return h;
}
const C = 105;

/**
 * The planet as seen from orbit: its biomes as latitude bands (cold ones
 * toward the poles), each painted with its flat-ground satmap, tilted by the
 * axial tilt and lit from one side. A schematic, not a map: where things lie
 * is up to the placement system.
 */
export function Globe({ planet }: { planet: Planet }) {
  const uid = useId().replace(/:/g, '');
  const mid = (b: string) => (BIOME_TABLE[b as keyof typeof BIOME_TABLE].temp[0] + BIOME_TABLE[b as keyof typeof BIOME_TABLE].temp[1]) / 2;
  // Coldest at the poles: lay each hemisphere from pole to equator, then mirror it.
  const bands = [...planet.biomes].sort((a, b) => mid(a.biome) - mid(b.biome));
  const north: { biome: string; y0: number; y1: number }[] = [];
  let y = C - R;
  for (const b of bands) {
    const h = b.share * R;
    north.push({ biome: b.biome, y0: y, y1: y + h });
    y += h;
  }
  const all = [...north, ...north.map((b) => ({ biome: b.biome, y0: 2 * C - b.y1, y1: 2 * C - b.y0 }))];
  const halo = planet.atmosphere.pressure === 'none' ? undefined : HALO[planet.atmosphere.composition];
  const thick = ['dense', 'crushing'].includes(planet.atmosphere.pressure);
  const tilt = Math.max(-40, Math.min(40, planet.axial_tilt));

  return (
    <svg className="globe" viewBox="0 0 210 210" role="img" aria-label={`${planet.name} seen from orbit`}>
      <defs>
        {[...new Set(bands.map((b) => b.biome))].map((biome) => (
          <linearGradient key={biome} id={`${uid}-${biome}`} x1="0" x2="0" y1="0" y2="1">
            {SATMAP_TABLE[BIOME_TABLE[biome as keyof typeof BIOME_TABLE].gradientFlat].stops.map((s, i) => (
              <stop key={i} offset={s.at} stopColor={s.color} />
            ))}
          </linearGradient>
        ))}
        <clipPath id={`${uid}-disc`}><circle cx={C} cy={C} r={R} /></clipPath>
        {/* Wobble band edges and streaks so they read as terrain, not stripes. */}
        <filter id={`${uid}-terrain`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.035 0.11" numOctaves="3" seed={seedOf(planet.seed)} />
          <feDisplacementMap in="SourceGraphic" scale="14" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <radialGradient id={`${uid}-shade`} cx="0.36" cy="0.32" r="0.78">
          <stop offset="0" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.55" stopColor="#000" stopOpacity="0" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0.55" />
          <stop offset="1" stopColor="#000" stopOpacity="0.8" />
        </radialGradient>
        {halo && (
          <radialGradient id={`${uid}-halo`}>
            <stop offset={R / (R + 16)} stopColor={halo} stopOpacity={thick ? 0.55 : 0.35} />
            <stop offset="1" stopColor={halo} stopOpacity="0" />
          </radialGradient>
        )}
      </defs>
      {halo && <circle cx={C} cy={C} r={R + 16} fill={`url(#${uid}-halo)`} />}
      {planet.moons.length > 0 && (
        <ellipse cx={C} cy={C} rx={R + 14} ry={22} fill="none" stroke="var(--line)" strokeDasharray="2 4" transform={`rotate(-18 ${C} ${C})`} />
      )}
      <g clipPath={`url(#${uid}-disc)`}>
        <g transform={`rotate(${tilt} ${C} ${C})`} filter={`url(#${uid}-terrain)`}>
          {all.map((b, i) => (
            <rect key={i} x={C - R - 30} y={b.y0} width={2 * R + 60} height={b.y1 - b.y0 + 0.6} fill={`url(#${uid}-${b.biome})`} />
          ))}
        </g>
        <circle cx={C} cy={C} r={R} fill={`url(#${uid}-shade)`} />
      </g>
      <circle cx={C} cy={C} r={R} fill="none" stroke="rgba(255,255,255,0.12)" />
      {planet.moons.length > 0 && (
        <g>
          {planet.moons.slice(0, 4).map((m, i) => {
            const a = (i / Math.min(4, planet.moons.length)) * Math.PI * 2 + 0.6;
            const r = { tiny: 2.5, small: 3.5, medium: 4.5, large: 5.5, huge: 6.5 }[m.size_class];
            const x = C + Math.cos(a) * (R + 14);
            const yy = C + Math.sin(a) * 22;
            const [mx, my] = [C + (x - C) * Math.cos(-0.314) - (yy - C) * Math.sin(-0.314), C + (x - C) * Math.sin(-0.314) + (yy - C) * Math.cos(-0.314)];
            // Moons on the far side pass behind the planet.
            const behind = Math.sin(a) < 0 && Math.hypot(mx - C, my - C) < R;
            return behind ? null : <circle key={i} cx={mx} cy={my} r={r} fill="var(--muted)" stroke="var(--bg)" strokeWidth="1.5" />;
          })}
        </g>
      )}
    </svg>
  );
}
