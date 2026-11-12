import { useState } from 'react';
import { ITEMS, SECTIONS, CATEGORIES } from '../data/easa.js';
import { stats } from '../lib/inspection.js';

const CAT_COLOR = Object.fromEntries(CATEGORIES.map((c) => [c.code, c.color]));

export default function Checklist({ insp, update, go }) {
  const [section, setSection] = useState(insp.lastSection || 'A');
  const [openInfo, setOpenInfo] = useState(null);
  const s = stats(insp);

  const choose = (section) => { setSection(section); update({ lastSection: section }); };

  const setState = (code, value) => {
    const current = insp.items[code];
    const findings = insp.findings.filter((f) => f.itemCode === code);
    if (current === value) { // désélection → non inspecté
      if (value === 'E' && findings.length && !window.confirm(`Supprimer les ${findings.length} constat(s) de ${code} ?`)) return;
      const items = { ...insp.items }; delete items[code];
      update({ items, findings: value === 'E' ? insp.findings.filter((f) => f.itemCode !== code) : insp.findings });
      return;
    }
    if (current === 'E' && findings.length && !window.confirm(`Supprimer les ${findings.length} constat(s) de ${code} ?`)) return;
    update({ items: { ...insp.items, [code]: value }, findings: current === 'E' ? insp.findings.filter((f) => f.itemCode !== code) : insp.findings });
    if (value === 'E' && !findings.length) go('finding', { itemCode: code });
  };

  const items = ITEMS.filter((i) => i.section === section);

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={() => go('home')} aria-label="Retour">‹</button>
        <div>
          <div className="title">{insp.exploitant || 'Inspection'} {insp.immatriculation}</div>
          <div className="subtitle">{s.inspected}/{ITEMS.length} items · {s.total} constat(s)</div>
        </div>
        <button className="btn btn-small" onClick={() => go('ident')}>Vol</button>
      </header>

      <nav className="tabs" role="tablist">
        {SECTIONS.map((sec) => {
          const its = ITEMS.filter((i) => i.section === sec.id);
          const done = its.filter((i) => insp.items[i.code]).length;
          const ecarts = its.filter((i) => insp.items[i.code] === 'E').length;
          return (
            <button key={sec.id} role="tab" aria-selected={section === sec.id} className={`tab ${section === sec.id ? 'tab-on' : ''}`} onClick={() => choose(sec.id)}>
              <span className="tab-id">{sec.id}</span>
              <span className="tab-count">{done}/{its.length}{ecarts > 0 && <b className="dot" />}</span>
            </button>
          );
        })}
      </nav>

      <main className="content">
        <h2 className="section-title">{section}. {SECTIONS.find((x) => x.id === section).label}</h2>
        <ul className="list">
          {items.map((it) => {
            const st = insp.items[it.code];
            const fs = insp.findings.filter((f) => f.itemCode === it.code);
            return (
              <li key={it.code} className={`item item-${st || 'none'}`}>
                <div className="item-head" onClick={() => setOpenInfo(openInfo === it.code ? null : it.code)}>
                  <span className="code">{it.code}</span>
                  <span className="item-label">{it.label}<span className="muted small block">{it.en}</span></span>
                  <span className="info">ⓘ</span>
                </div>
                {openInfo === it.code && (
                  <div className="guide small">
                    <p>{it.guide}</p>
                    {it.ref && <p className="muted">Réf. : {it.ref}</p>}
                  </div>
                )}
                <div className="seg">
                  <button className={`seg-btn ${st === 'C' ? 'seg-ok' : ''}`} onClick={() => setState(it.code, 'C')}>Conforme</button>
                  <button className={`seg-btn ${st === 'E' ? 'seg-ko' : ''}`} onClick={() => setState(it.code, 'E')}>Écart</button>
                  <button className={`seg-btn ${st === 'NA' ? 'seg-na' : ''}`} onClick={() => setState(it.code, 'NA')}>N/A</button>
                </div>
                {st === 'E' && (
                  <div className="findings">
                    {fs.map((f) => (
                      <button key={f.id} className="finding-row" onClick={() => go('finding', { itemCode: it.code, findingId: f.id })}>
                        <span className="badge" style={{ background: CAT_COLOR[f.categorie] || '#999' }}>Cat {f.categorie || '?'}</span>
                        <span className="grow left">{f.description || <em>Sans description</em>}</span>
                        {f.categorie !== 'G' && f.action && <span className="chip">Cl. {f.action}</span>}
                      </button>
                    ))}
                    <button className="btn btn-small" onClick={() => go('finding', { itemCode: it.code })}>＋ Ajouter un constat</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </main>

      <footer className="bottombar">
        {section !== 'A' && <button className="btn" onClick={() => choose(SECTIONS[SECTIONS.findIndex((x) => x.id === section) - 1].id)}>‹</button>}
        {section !== 'E'
          ? <button className="btn grow" onClick={() => choose(SECTIONS[SECTIONS.findIndex((x) => x.id === section) + 1].id)}>Section suivante ›</button>
          : <span className="grow" />}
        <button className="btn btn-primary" onClick={() => go('summary')}>Synthèse</button>
      </footer>
    </div>
  );
}
