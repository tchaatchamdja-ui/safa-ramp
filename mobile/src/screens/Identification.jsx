import { identificationErrors } from '../lib/inspection.js';

function Field({ label, required, children }) {
  return <label>{label}{required && <span className="req"> *</span>}{children}</label>;
}

export default function Identification({ insp, update, go, referentiel }) {
  const set = (k) => (e) => update({ [k]: e.target.value });
  const up = (k) => (e) => update({ [k]: e.target.value.toUpperCase() });
  const errors = identificationErrors(insp);

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={() => go('home')} aria-label="Retour">‹</button>
        <div className="title">Identification du vol</div>
      </header>
      <main className="content form">
        <datalist id="dl-states">{referentiel.states.map((s) => <option key={s} value={s} />)}</datalist>
        <datalist id="dl-ops">{referentiel.exploitants.map((s) => <option key={s} value={s} />)}</datalist>
        <datalist id="dl-ac">{referentiel.aeronefs.map((s) => <option key={s} value={s} />)}</datalist>

        <section className="card">
          <h3>Lieu et date</h3>
          <div className="grid2">
            <Field label="Date" required><input type="date" value={insp.date} onChange={set('date')} /></Field>
            <Field label="Aéroport (OACI)"><input value={insp.aeroport} onChange={up('aeroport')} maxLength={4} placeholder="DIAP" /></Field>
            <Field label="Heure début"><input type="time" value={insp.heureDebut} onChange={set('heureDebut')} /></Field>
            <Field label="Heure fin"><input type="time" value={insp.heureFin} onChange={set('heureFin')} /></Field>
          </div>
          <Field label="État d'inspection" required><input list="dl-states" value={insp.pays} onChange={set('pays')} /></Field>
          <Field label="Inspecteur(s)"><input value={insp.inspecteurs} onChange={set('inspecteurs')} /></Field>
        </section>

        <section className="card">
          <h3>Exploitant et aéronef</h3>
          <Field label="Exploitant" required><input list="dl-ops" value={insp.exploitant} onChange={set('exploitant')} /></Field>
          <Field label="État de l'exploitant"><input list="dl-states" value={insp.etatExploitant} onChange={set('etatExploitant')} /></Field>
          <div className="grid2">
            <Field label="Type d'aéronef" required><input list="dl-ac" value={insp.aeronef} onChange={set('aeronef')} /></Field>
            <Field label="Immatriculation" required><input value={insp.immatriculation} onChange={up('immatriculation')} placeholder="TU-TSX" /></Field>
            <Field label="N° de vol"><input value={insp.vol} onChange={up('vol')} placeholder="HF500" /></Field>
            <span />
            <Field label="Provenance (OACI)"><input value={insp.provenance} onChange={up('provenance')} maxLength={4} /></Field>
            <Field label="Destination (OACI)"><input value={insp.destination} onChange={up('destination')} maxLength={4} /></Field>
          </div>
        </section>

        {errors.length > 0 && <p className="warn small">À compléter : {errors.join(', ')}</p>}
      </main>
      <footer className="bottombar">
        <button className="btn btn-primary grow" onClick={() => go('checklist')}>Check-list EASA ›</button>
      </footer>
    </div>
  );
}
