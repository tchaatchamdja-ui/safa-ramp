import { ITEMS, SECTIONS, ITEM_BY_CODE, ACTIONS, REFERENTIEL_VERSION } from '../data/easa.js';
import { stats, statutServeur } from '../lib/inspection.js';
import { formatDate } from './util.js';

const ETAT = { C: 'Conforme', E: 'Écart', NA: 'N/A' };

// Compte-rendu d'inspection (imprimable / PDF via le navigateur)
export default function Report({ insp, update, go, online, onSync, onDelete, syncing }) {
  const s = stats(insp);
  const draft = insp.statutLocal === 'brouillon';
  const synced = insp.statutLocal === 'synchronisee';

  return (
    <div className="screen">
      <header className="topbar no-print">
        <button className="back" onClick={() => go(draft ? 'summary' : 'home')} aria-label="Retour">‹</button>
        <div className="title">Compte-rendu</div>
        <button className="btn btn-small" onClick={() => window.print()}>Imprimer / PDF</button>
      </header>
      <main className="content report">
        {draft && <p className="warn small no-print">Brouillon — non clôturé.</p>}
        {synced && <p className="ok small no-print">Synchronisée avec le back-office le {new Date(insp.syncedAt).toLocaleString('fr-FR')}.</p>}
        {insp.statutLocal === 'cloturee' && insp.syncError && <p className="error small no-print">Dernière tentative : {insp.syncError}</p>}

        <h2 className="center">Compte-rendu d'inspection au sol (SAFA)</h2>
        <p className="center small muted">Programme EASA d'inspection au sol — Règl. (UE) 965/2012, ARO.RAMP</p>

        <table className="kv">
          <tbody>
            <tr><th>Date</th><td>{formatDate(insp.date)} {insp.heureDebut}{insp.heureFin && ` – ${insp.heureFin}`}</td><th>Lieu</th><td>{insp.aeroport || '—'} ({insp.pays})</td></tr>
            <tr><th>Exploitant</th><td>{insp.exploitant}</td><th>État exploitant</th><td>{insp.etatExploitant || '—'}</td></tr>
            <tr><th>Aéronef</th><td>{insp.aeronef}</td><th>Immatriculation</th><td>{insp.immatriculation}</td></tr>
            <tr><th>Vol</th><td>{insp.vol || '—'}</td><th>Route</th><td>{insp.provenance || '—'} → {insp.destination || '—'}</td></tr>
            <tr><th>Inspecteur(s)</th><td colSpan={3}>{insp.inspecteurs || '—'}</td></tr>
          </tbody>
        </table>

        <h3>Items inspectés ({s.inspected})</h3>
        {SECTIONS.map((sec) => {
          const its = ITEMS.filter((i) => i.section === sec.id && insp.items[i.code]);
          if (!its.length) return null;
          return (
            <p key={sec.id} className="small"><b>{sec.id}. {sec.label} :</b> {its.map((i) => `${i.code} (${ETAT[insp.items[i.code]]})`).join(', ')}</p>
          );
        })}

        <h3>Constats ({insp.findings.length})</h3>
        {insp.findings.length === 0 ? <p>Aucun écart constaté.</p> : (
          <table className="grid">
            <thead><tr><th>Item</th><th>Cat</th><th>Constat</th><th>Réf.</th><th>Action</th></tr></thead>
            <tbody>
              {insp.findings.map((f) => (
                <tr key={f.id}>
                  <td>{f.itemCode}<div className="small muted">{ITEM_BY_CODE[f.itemCode]?.label}</div></td>
                  <td>{f.categorie}</td>
                  <td>{f.description}{f.photos?.length > 0 && <div className="thumbs">{f.photos.map((p, i) => <img key={i} src={p} alt="" />)}</div>}</td>
                  <td className="small">{f.stdRef}</td>
                  <td>{f.categorie === 'G' ? '—' : ACTIONS.find((a) => a.code === f.action)?.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {insp.observations && (<><h3>Observations</h3><p>{insp.observations}</p></>)}
        <p className="small">Statut : <b>{statutServeur(insp)}</b>{s.maxAction && ` · classe d'action la plus élevée : ${s.maxAction}`}</p>

        <div className="signatures">
          <div><div className="small muted">Inspecteur</div><div className="sigline">{insp.inspecteurs}</div></div>
          <div>
            <div className="small muted">Commandant de bord (accusé de réception)</div>
            {insp.signatureCdb && <img src={insp.signatureCdb} alt="Signature CDB" className="sigimg" />}
            <div className="sigline">{insp.nomCdb || '—'}</div>
          </div>
        </div>
        <p className="tiny muted center">La signature du CDB atteste de la réception du compte-rendu et non de l'acceptation des constats. {REFERENTIEL_VERSION}</p>
      </main>
      <footer className="bottombar no-print">
        {!synced && <button className="btn btn-danger" onClick={() => window.confirm('Supprimer définitivement cette inspection de l’appareil ?') && onDelete()}>Supprimer</button>}
        {insp.statutLocal === 'cloturee' && <button className="btn" onClick={() => { update({ statutLocal: 'brouillon' }); go('checklist'); }}>Rouvrir</button>}
        {draft && <button className="btn grow" onClick={() => go('checklist')}>Continuer la saisie</button>}
        {insp.statutLocal === 'cloturee' && <button className="btn btn-primary grow" disabled={!online || syncing} onClick={onSync}>{syncing ? '…' : online ? 'Synchroniser' : 'Hors-ligne'}</button>}
      </footer>
    </div>
  );
}
