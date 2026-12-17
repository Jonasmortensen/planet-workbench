import {
  ATMOSPHERE_PRESSURES, SEASONALITY_LEVELS, SIZE_CLASSES, STABILITY_LEVELS, TECH_LEVELS, WEALTH_LEVELS,
} from '../../generator';
import { BIOME_TABLE } from '../../generator/content';
import { Enum, Facts, Field, RawJson, Satmap, Scale, Section, ShareBar, Table } from '../components/Fields';
import { Globe } from '../components/Globe';
import { Ref, RefList } from '../components/Ref';
import { HistoryTable, Prose, ReligionTable, SpeciesTable } from '../components/Shared';
import { useBundle } from '../context';
import { formatHours, formatPopulation, formatTemp, humanize } from '../format';

export function PlanetPage() {
  const { bundle } = useBundle();
  const p = bundle.planet;
  const countries = Object.values(bundle.countries);

  return (
    <article className="entity-page">
    <header className="entity-header">
      <div className="entity-header-grid">
        <div>
          <div className="entity-kind">Planet</div>
          <h1>{p.name}</h1>
          <div className="entity-sub">
            {p.native_name !== p.name && <>Native name <strong>{p.native_name}</strong> · </>}
            {p.star_system} system, orbit {p.orbital_position}
          </div>
          <Prose tagline={p.tagline} description={p.description} />
        </div>
        <div>
          <Globe planet={p} />
          <div className="globe-caption">{humanize(p.planet_type)} · {p.radius_km.toLocaleString()} km</div>
        </div>
      </div>
      <Facts items={[
        ['Population', formatPopulation(p.population)],
        ['Tech', humanize(p.tech_level)],
        ['Politics', humanize(p.political_structure)],
        ['Countries', countries.length],
        ['Settlements', Object.keys(bundle.settlements).length],
        ['Mean temp', formatTemp(p.temperature_range.mean)],
        ['Gravity', `${p.gravity} g`],
      ]} />
    </header>

    <div className="sections">
      <Section title="Identity">
        <Field label="Name">{p.name}</Field>
        <Field label="Native name">{p.native_name}</Field>
        <Field label="Star system">{p.star_system}</Field>
        <Field label="Orbital position">{p.orbital_position}</Field>
        <Field label="Orbital distance">{p.orbital_distance_au} AU</Field>
        <Field label="Insolation" hint="Stellar flux relative to a temperate standard">{p.insolation}×</Field>
        <Field label="Seed"><code>{p.seed}</code></Field>
      </Section>

      <Section title="Physical">
        <Field label="Planet type"><Enum value={p.planet_type} /></Field>
        <Field label="Size class"><Scale value={p.size_class} scale={SIZE_CLASSES} /></Field>
        <Field label="Radius">{p.radius_km.toLocaleString()} km</Field>
        <Field label="Gravity">{p.gravity} g</Field>
        <Field label="Day length">{p.tidally_locked ? <>Tidally locked ({formatHours(p.day_length_hours)})</> : formatHours(p.day_length_hours)}</Field>
        <Field label="Year length">{p.year_length_days.toLocaleString()} standard days</Field>
        <Field label="Axial tilt">{p.axial_tilt}°</Field>
        <Field label="Seasonality"><Scale value={p.seasonality} scale={SEASONALITY_LEVELS} /></Field>
        <Field label="Atmosphere">
          <Enum value={p.atmosphere.composition} /> <Scale value={p.atmosphere.pressure} scale={ATMOSPHERE_PRESSURES} />
        </Field>
        <Field label="Temperature">
          {formatTemp(p.temperature_range.min)} to {formatTemp(p.temperature_range.max)}, mean {formatTemp(p.temperature_range.mean)}
        </Field>
        <Field label="Water coverage"><ShareBar share={p.water_coverage} /></Field>
        <Field label="Cloud cover"><ShareBar share={p.cloud_cover} /></Field>
        <Field label="Storminess"><ShareBar share={p.storminess} /></Field>
        <Field label="Moons">
          {p.moons.length > 0 && (
            <Table head={['Name', 'Size', 'Type']} rows={p.moons.map((m) => [m.name, <Enum value={m.size_class} />, <Enum value={m.moon_type} />])} />
          )}
        </Field>
      </Section>

      <Section title="Geography and hazards" wide>
        <Field label="Terrains">
          <Table head={['Terrain', 'Share']} rows={p.terrains.map((t) => [<Enum value={t.terrain} />, <ShareBar share={t.share} />])} />
        </Field>
        <Field label="Biomes">
          <Table
            head={['Biome', 'Share', 'Flat', 'Slope']}
            rows={p.biomes.map((b) => [
              <Enum value={b.biome} />, <ShareBar share={b.share} />,
              <Satmap name={BIOME_TABLE[b.biome].gradientFlat} />, <Satmap name={BIOME_TABLE[b.biome].gradientSlope} />,
            ])}
          />
        </Field>
        <Field label="Hazards">
          {p.hazards.length > 0 && (
            <Table head={['Hazard', 'Severity']} rows={p.hazards.map((h) => [<Enum value={h.type} />, <Enum value={h.severity} />])} />
          )}
        </Field>
      </Section>

      <Section title="Life">
        <Field label="Biosphere"><Enum value={p.biosphere} /></Field>
        <Field label="Native sapients">{p.native_sapients ? <>Yes: <Ref id={p.native_species_id!} /></> : 'No'}</Field>
        <Field label="Settlement origin"><Enum value={p.settlement_origin} /></Field>
        <Field label="Species"><SpeciesTable shares={p.species} /></Field>
      </Section>

      <Section title="Civilization">
        <Field label="Population">{formatPopulation(p.population)} <span className="muted">({p.population.toLocaleString()})</span></Field>
        <Field label="Tech level"><Scale value={p.tech_level} scale={TECH_LEVELS} /></Field>
        <Field label="Political structure"><Enum value={p.political_structure} /></Field>
        <Field label="Country count">{p.country_count}</Field>
        <Field label="World government">
          {p.world_government && (
            <>{p.world_government.name}, led by the {p.world_government.leader_title}
              {p.world_government.leader_npc_id && <> (<Ref id={p.world_government.leader_npc_id} />)</>}</>
          )}
        </Field>
        <Field label="Stability"><Scale value={p.stability} scale={STABILITY_LEVELS} /></Field>
        <Field label="Dominant languages"><RefList ids={p.dominant_languages} /></Field>
        <Field label="Religions and ideologies"><ReligionTable shares={p.dominant_religions_or_ideologies} /></Field>
      </Section>

      <Section title="Countries" wide>
        <Table
          head={['Country', 'Government', 'Ruler', 'Capital', 'Population', 'Area', 'Stability', 'Tech']}
          rows={countries.map((c) => [
            <Ref id={c.id} />, <Enum value={c.government_type} />,
            c.ruler_npc_id ? <Ref id={c.ruler_npc_id} /> : '-',
            c.capital_settlement_id ? <Ref id={c.capital_settlement_id} /> : '-',
            formatPopulation(c.population),
            <ShareBar share={c.area_share} />,
            <Enum value={c.stability} />, <Enum value={c.tech_level} />,
          ])}
        />
      </Section>

      <Section title="History" wide>
        <HistoryTable events={p.history} />
      </Section>

      <Section title="Economy">
        <Field label="Wealth"><Scale value={p.wealth_level} scale={WEALTH_LEVELS} /></Field>
      </Section>

      <Section title="Notable oddities">
        <Field label="Precursor presence"><Enum value={p.precursor_presence} /></Field>
      </Section>

    </div>

    <RawJson data={p} />
    </article>
  );
}
