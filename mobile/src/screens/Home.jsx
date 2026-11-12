import { CATEGORIES } from '../data/easa.js';
import { stats } from '../lib/inspection.js';
import { formatDate } from './util.js';

const STATUTS = {
  brouillon: { label: 'En cours', cls: 'chip-draft' },
  cloturee: { label: 'À synchroniser', cls: 'chip-pending' },
  synchronisee: { label: 'Synchronisée', cls: 'chip-ok' }
};

export default function Home({ user, inspections, online, syncing, referentiel, onNew, onOpen, onSync, onLogout, go }) {
  const pending = inspections.filter((i) => i.statutLocal === 'cloturee').length;
  return (
    <div className="screen">
      <header className="topbar">
        <div>
          <div className="title">SAFA Terrain</div>
          <div className="subtitle">{user.fullName || user.username}</div>
        </div>
        <span className={`net ${online ? 'net-on' : 'net-off'}`}>{online ? 'En ligne' : 'Hors-ligne'}</span>
      </header>

      <main className="content">
        <div className="row gap">
          <button className="btn btn-primary grow" onClick={onNew}>＋ Nouvelle inspection</button>
        </div>
        <div className="row gap">
          <button className="btn grow" onClick={onSync} disabled={!online || syncing}>
            {syncing ? 'Synchronisation…' : `⟳ Synchroniser${pending ? ` (${pending})` : ''}`}
          </button>
          <button className="btn" onClick={() => go('referentiel')}>Référentiel EASA</button>
        </div>
        {!referentiel.fetchedAt && <p className="warn small">Listes (exploitants, types, États) non encore téléchargées : connectez-vous au réseau puis synchronisez.</p>}

        <h2>Mes inspections</h2>
        {inspections.length === 0 && <p className="muted">Aucune inspection sur cet appareil.</p>}
        <ul className="list">
          {inspections.map((i) => {
            const s = stats(i);
            const st = STATUTS[i.statutLocal];
            return (
              <li key={i.id} className="card card-tap" onClick={() => onOpen(i.id)}>
                <div className="row between">
                  <strong>{i.exploitant || 'Exploitant ?'} — {i.immatriculation || '…'}</strong>
                  <span className={`chip ${st.cls}`}>{st.label}</span>
                </div>
                <div className="muted small">{formatDate(i.date)} · {i.aeroport || i.pays || '—'} · {i.aeronef || '—'} {i.vol && `· ${i.vol}`}</div>
                <div className="row gap small mt">
                  <span>{s.inspected} item(s)</span>
                  {CATEGORIES.map((c) => s.byCat[c.code] > 0 && (
                    <span key={c.code} className="badge" style={{ background: c.color }}>{c.label}: {s.byCat[c.code]}</span>
                  ))}
                </div>
                {i.syncError && i.statutLocal === 'cloturee' && <div className="error small">Échec synchro : {i.syncError}</div>}
              </li>
            );
          })}
        </ul>
        <button className="btn btn-ghost btn-block mt" onClick={onLogout}>Se déconnecter</button>
        <p className="muted small center">Les données restent sur l'appareil jusqu'à leur synchronisation.</p>
      </main>
    </div>
  );
}
