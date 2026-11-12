import { ITEM_BY_CODE, CATEGORIES, ACTIONS, ITEMS } from '../data/easa.js';
import { stats, closingErrors, statutServeur, nowHM } from '../lib/inspection.js';
import SignaturePad from '../components/SignaturePad.jsx';

export default function Summary({ insp, update, go, onClosed }) {
  const s = stats(insp);
  const errors = closingErrors(insp);
  const maxAction = ACTIONS.find((a) => a.code === s.maxAction);

  const close = async () => {
    if (errors.length) return;
    if (!window.confirm("Clôturer l'inspection ? Elle ne sera plus modifiable après synchronisation.")) return;
    await update({ statutLocal: 'cloturee', heureFin: insp.heureFin || nowHM(), closedAt: new Date().toISOString() });
    onClosed();
  };

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={() => go('checklist')} aria-label="Retour">‹</button>
        <div className="title">Synthèse</div>
      </header>
      <main className="content form">
        <section className="card">
          <div className="kpis">
            <div><b>{s.inspected}<small>/{ITEMS.length}</small></b><span>items</span></div>
            {CATEGORIES.map((c) => <div key={c.code} style={{ color: c.color }}><b>{s.byCat[c.code]}</b><span>{c.label}</span></div>)}
          </div>
          {maxAction && <p className={`small mt ${maxAction.code.startsWith('3') ? 'error' : ''}`}>Classe d'action la plus élevée : <b>{maxAction.label}</b> — {maxAction.desc}</p>}
          <p className="small muted">Statut transmis au back-office : <b>{statutServeur(insp)}</b></p>
        </section>

        {insp.findings.length > 0 && (
          <section className="card">
            <h3>Constats</h3>
            <ul className="plain">
              {insp.findings.map((f) => (
                <li key={f.id} onClick={() => go('finding', { itemCode: f.itemCode, findingId: f.id })} className="tap">
                  <b>{f.itemCode}</b> {ITEM_BY_CODE[f.itemCode]?.label} — Cat {f.categorie}{f.action && `, cl. ${f.action}`}
                  <div className="small muted">{f.description}{f.photos?.length ? ` · ${f.photos.length} photo(s)` : ''}</div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <label>Observations générales
          <textarea rows={3} value={insp.observations} onChange={(e) => update({ observations: e.target.value })} />
        </label>
        <label>Heure de fin<input type="time" value={insp.heureFin} onChange={(e) => update({ heureFin: e.target.value })} /></label>

        <section className="card">
          <h3>Accusé de réception du commandant de bord</h3>
          <label>Nom du CDB<input value={insp.nomCdb} onChange={(e) => update({ nomCdb: e.target.value })} /></label>
          <SignaturePad value={insp.signatureCdb} onChange={(v) => update({ signatureCdb: v })} />
          <p className="small muted">Facultatif : le refus de signer n'empêche pas la clôture (le mentionner en observation).</p>
        </section>

        {errors.length > 0 && (
          <div className="card warn-box">
            <b>Avant clôture :</b>
            <ul>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
          </div>
        )}
      </main>
      <footer className="bottombar">
        <button className="btn" onClick={() => go('report')}>Aperçu</button>
        <button className="btn btn-primary grow" disabled={errors.length > 0} onClick={close}>Clôturer l'inspection</button>
      </footer>
    </div>
  );
}
