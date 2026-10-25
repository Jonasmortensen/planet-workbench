import { useEffect, useMemo, useRef, useState } from 'react';
import { generatePlanet } from '../mock';
import { collectRefs } from '../generator/validate';
import { Sidebar, VALIDATION_VIEW } from './components/Sidebar';
import { BundleContext, buildReverseIndex, type BundleContextValue } from './context';
import { EntityPage } from './pages/EntityPage';
import { randomSeed, useRoute } from './route';

export function App() {
  const [route, navigate] = useRoute();
  const [draft, setDraft] = useState(route.seed);
  useEffect(() => setDraft(route.seed), [route.seed]);
  // On phones the sidebar is a drawer; any navigation closes it.
  const [navOpen, setNavOpen] = useState(false);
  useEffect(() => setNavOpen(false), [route.seed, route.entityId]);

  const { bundle, ms } = useMemo(() => {
    const t0 = performance.now();
    const b = generatePlanet(route.seed);
    return { bundle: b, ms: performance.now() - t0 };
  }, [route.seed]);
  const referencedBy = useMemo(() => buildReverseIndex(collectRefs(bundle)), [bundle]);

  const ctx: BundleContextValue = useMemo(() => ({
    bundle,
    referencedBy,
    selectedId: route.entityId,
    open: (entityId) => navigate({ seed: route.seed, entityId }),
    goSeed: (seed) => navigate({ seed, entityId: null }),
  }), [bundle, referencedBy, route.entityId, route.seed, navigate]);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `planet-${bundle.seed.replace(/[^\w-]+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const errors = bundle.validation.filter((v) => v.severity === 'error').length;
  const warnings = bundle.validation.length - errors;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const seed = draft.trim();
    if (seed) navigate({ seed, entityId: null });
  };

  return (
    <BundleContext.Provider value={ctx}>
      <div className={navOpen ? 'app nav-open' : 'app'}>
        <header className="topbar">
          <button className="nav-toggle" type="button" aria-label="Toggle navigation" aria-expanded={navOpen}
            onClick={() => setNavOpen((o) => !o)}>☰</button>
          <div className="brand">
            <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <path d="M9 13.5c4 1.6 10 1.6 14 0M8.2 18c4.6 1.8 11 1.8 15.6 0" fill="none" stroke="currentColor" strokeWidth="1" opacity="0.6" />
              <ellipse cx="16" cy="16" rx="15" ry="5" fill="none" stroke="var(--signal)" strokeWidth="1.3" transform="rotate(-20 16 16)" />
            </svg>
            Planet <span className="brand-sub">Workbench</span>
          </div>
          <form className="seed-form" onSubmit={submit}>
            <label htmlFor="seed" className="seed-label">Seed</label>
            <input id="seed" className="seed-input" value={draft} onChange={(e) => setDraft(e.target.value)} spellCheck={false} />
            <button className="btn" type="submit">Generate</button>
            <button className="btn btn-ghost" type="button" onClick={() => navigate({ seed: randomSeed(), entityId: null })}>
              Random seed
            </button>
          </form>
          <div className="topbar-status">
            <button className={errors ? 'badge badge-error' : 'badge badge-ok'} title="Open the validation panel" onClick={() => ctx.open(VALIDATION_VIEW)}>{errors} errors</button>
            <button className={warnings ? 'badge badge-warn' : 'badge badge-ok'} title="Open the validation panel" onClick={() => ctx.open(VALIDATION_VIEW)}>{warnings} warnings</button>
            <button className="btn btn-ghost btn-small" onClick={exportJson} title="Download the whole planet bundle as JSON">Export JSON</button>
            <span className="muted small">
              {Object.keys(bundle.countries).length} countries · {Object.keys(bundle.settlements).length} settlements · {ms.toFixed(0)} ms · v{bundle.generator_version}
            </span>
          </div>
        </header>
        <MainLayout routeKey={`${route.seed}/${route.entityId}`} />
        <div className="nav-backdrop" onClick={() => setNavOpen(false)} />
      </div>
    </BundleContext.Provider>
  );
}

function useScrollTop(key: string) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => { ref.current?.scrollTo({ top: 0 }); }, [key]);
  return ref;
}

function MainLayout({ routeKey }: { routeKey: string }) {
  const mainRef = useScrollTop(routeKey);
  return (
    <div className="layout">
      <Sidebar />
      <main className="main" ref={mainRef}><EntityPage /></main>
    </div>
  );
}
