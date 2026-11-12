import { SECTIONS, ITEMS, CATEGORIES, ACTIONS, REFERENTIEL_VERSION } from '../data/easa.js';

export default function Referentiel({ go }) {
  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={() => go('home')} aria-label="Retour">‹</button>
        <div className="title">Référentiel EASA</div>
      </header>
      <main className="content">
        <p className="small muted">{REFERENTIEL_VERSION}. Sources : Règl. (UE) 965/2012 (ARO.RAMP), Règl. (CE) 2111/2005, check-list d'inspection au sol EASA.</p>
        <h3>Catégories de constats</h3>
        <ul className="plain">{CATEGORIES.map((c) => <li key={c.code}><b style={{ color: c.color }}>{c.label}</b> — {c.desc}</li>)}</ul>
        <h3>Classes d'actions</h3>
        <ul className="plain">{ACTIONS.map((a) => <li key={a.code}><b>{a.label}</b> — {a.desc}</li>)}</ul>
        <p className="small muted">Cat 1 → classe 1 · Cat 2 → classe 2 · Cat 3 → classe 2 + classe 3 (a à d).</p>
        {SECTIONS.map((s) => (
          <details key={s.id} className="card">
            <summary><b>{s.id}. {s.label}</b> <span className="muted">({ITEMS.filter((i) => i.section === s.id).length} items)</span></summary>
            <ul className="plain">
              {ITEMS.filter((i) => i.section === s.id).map((i) => (
                <li key={i.code}><b>{i.code}</b> {i.label} <span className="muted small">/ {i.en}</span><div className="small">{i.guide}</div>{i.ref && <div className="small muted">Réf. : {i.ref}</div>}</li>
              ))}
            </ul>
          </details>
        ))}
      </main>
    </div>
  );
}
