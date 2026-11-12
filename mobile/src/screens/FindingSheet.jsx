import { useState } from 'react';
import { ITEM_BY_CODE, CATEGORIES, ACTIONS, SUGGESTIONS, actionsAutorisees, actionParDefaut } from '../data/easa.js';
import { uid, findingErrors } from '../lib/inspection.js';
import { compressImage } from '../lib/image.js';

const MAX_PHOTOS = 6;

export default function FindingSheet({ insp, update, go, notify, itemCode, findingId }) {
  const item = ITEM_BY_CODE[itemCode];
  const existing = insp.findings.find((f) => f.id === findingId);
  const [f, setF] = useState(existing || { id: uid(), itemCode, description: '', categorie: '', action: '', stdRef: item.ref, photos: [] });
  const [tried, setTried] = useState(false);
  const errors = findingErrors(f);

  const setCat = (categorie) => setF((p) => ({
    ...p, categorie,
    action: actionsAutorisees(categorie).includes(p.action) ? p.action : actionParDefaut(categorie)
  }));

  const addPhotos = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, MAX_PHOTOS - f.photos.length);
    e.target.value = '';
    try {
      const imgs = await Promise.all(files.map((file) => compressImage(file)));
      setF((p) => ({ ...p, photos: [...p.photos, ...imgs].slice(0, MAX_PHOTOS) }));
    } catch (err) { notify(err.message, 'error'); }
  };

  const save = () => {
    setTried(true);
    if (errors.length) return;
    const findings = existing ? insp.findings.map((x) => (x.id === f.id ? f : x)) : [...insp.findings, f];
    update({ findings, items: { ...insp.items, [itemCode]: 'E' } });
    go('checklist');
  };

  const remove = () => {
    if (!window.confirm('Supprimer ce constat ?')) return;
    const findings = insp.findings.filter((x) => x.id !== f.id);
    const items = { ...insp.items };
    if (!findings.some((x) => x.itemCode === itemCode)) delete items[itemCode];
    update({ findings, items });
    go('checklist');
  };

  const cancel = () => {
    // Écart sélectionné mais aucun constat saisi : on revient à « non inspecté »
    if (!insp.findings.some((x) => x.itemCode === itemCode)) {
      const items = { ...insp.items }; delete items[itemCode]; update({ items });
    }
    go('checklist');
  };

  const allowed = actionsAutorisees(f.categorie);

  return (
    <div className="screen">
      <header className="topbar">
        <button className="back" onClick={cancel} aria-label="Annuler">‹</button>
        <div>
          <div className="title">Constat {item.code}</div>
          <div className="subtitle">{item.label}</div>
        </div>
      </header>
      <main className="content form">
        {SUGGESTIONS[itemCode] && (
          <div className="card">
            <div className="small muted">Libellés suggérés (exemples non officiels)</div>
            <div className="chips">
              {SUGGESTIONS[itemCode].map((s) => (
                <button key={s} className="chip chip-tap" onClick={() => setF((p) => ({ ...p, description: s }))}>{s}</button>
              ))}
            </div>
          </div>
        )}

        <label>Description du constat<span className="req"> *</span>
          <textarea rows={4} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} placeholder="Décrire factuellement l'écart constaté…" />
        </label>

        <fieldset className="card">
          <legend>Catégorie<span className="req"> *</span></legend>
          <div className="cats">
            {CATEGORIES.map((c) => (
              <button key={c.code} className={`cat ${f.categorie === c.code ? 'cat-on' : ''}`} style={{ '--c': c.color }} onClick={() => setCat(c.code)}>
                <b>{c.label}</b><span>{c.desc}</span>
              </button>
            ))}
          </div>
        </fieldset>

        {f.categorie && f.categorie !== 'G' && (
          <fieldset className="card">
            <legend>Classe d'action<span className="req"> *</span></legend>
            {ACTIONS.filter((a) => allowed.includes(a.code)).map((a) => (
              <label key={a.code} className="radio">
                <input type="radio" name="action" checked={f.action === a.code} onChange={() => setF({ ...f, action: a.code })} />
                <span><b>{a.label}</b> — {a.desc}</span>
              </label>
            ))}
            {f.categorie === '3' && <p className="small muted">Cat 3 : information au CDB (cl. 1) et à l'autorité/exploitant (cl. 2) incluses ; choisir la mesure de classe 3.</p>}
            {f.action === '3d' && <p className="warn small">Interdiction d'exploitation immédiate : informer sans délai l'autorité compétente.</p>}
          </fieldset>
        )}

        <label>Référence normative
          <input value={f.stdRef} onChange={(e) => setF({ ...f, stdRef: e.target.value })} />
        </label>

        <div className="card">
          <div className="row between">
            <b>Photos ({f.photos.length}/{MAX_PHOTOS})</b>
            {f.photos.length < MAX_PHOTOS && (
              <label className="btn btn-small file-btn">📷 Ajouter
                <input type="file" accept="image/*" capture="environment" multiple onChange={addPhotos} hidden />
              </label>
            )}
          </div>
          <div className="photos">
            {f.photos.map((p, i) => (
              <div key={i} className="photo">
                <img src={p} alt={`Photo ${i + 1}`} />
                <button aria-label="Retirer la photo" onClick={() => setF({ ...f, photos: f.photos.filter((_, j) => j !== i) })}>×</button>
              </div>
            ))}
          </div>
        </div>

        {tried && errors.length > 0 && <p className="error">À compléter : {errors.join(', ')}</p>}
      </main>
      <footer className="bottombar">
        {existing && <button className="btn btn-danger" onClick={remove}>Supprimer</button>}
        <button className="btn btn-primary grow" onClick={save}>Enregistrer le constat</button>
      </footer>
    </div>
  );
}
