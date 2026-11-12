// Compte-rendu d'inspection au format HTML (converti en PDF par expo-print)
import { ITEMS, SECTIONS, ITEM_BY_CODE, ACTIONS, REFERENTIEL_VERSION } from '../data/easa';
import { stats, statutServeur, formatDate, type Inspection } from './inspection';

const ETAT: Record<string, string> = { C: 'Conforme', E: 'Écart', NA: 'N/A' };
const esc = (s: string) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

/** `photoSrc` permet d'intégrer les photos (data URL) ; si absent, elles sont omises. */
export function reportHtml(insp: Inspection, photoSrc: Record<string, string> = {}) {
  const s = stats(insp);
  const sections = SECTIONS.map((sec) => {
    const its = ITEMS.filter((i) => i.section === sec.id && insp.items[i.code]);
    return its.length ? `<p><b>${sec.id}. ${esc(sec.label)} :</b> ${its.map((i) => `${i.code} (${ETAT[insp.items[i.code]]})`).join(', ')}</p>` : '';
  }).join('');
  const rows = insp.findings.map((f) => `
    <tr>
      <td><b>${esc(f.itemCode)}</b><br/><small>${esc(ITEM_BY_CODE[f.itemCode]?.label || '')}</small></td>
      <td>${esc(f.categorie)}</td>
      <td>${esc(f.description)}${f.photos.map((p) => (photoSrc[p] ? `<img class="ph" src="${photoSrc[p]}"/>` : '')).join('')}</td>
      <td><small>${esc(f.stdRef)}</small></td>
      <td>${f.categorie === 'G' ? '—' : esc(ACTIONS.find((a) => a.code === f.action)?.label || '')}</td>
    </tr>`).join('');
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"/>
<style>
  body{font-family:Helvetica,Arial,sans-serif;font-size:11px;color:#0f172a;margin:24px}
  h1{font-size:16px;text-align:center;margin:0;color:#0a2342} .sub{text-align:center;color:#64748b;margin:4px 0 14px}
  h2{font-size:13px;color:#0a2342;margin:14px 0 6px}
  table{width:100%;border-collapse:collapse} th,td{border:1px solid #cbd5e1;padding:4px 6px;text-align:left;vertical-align:top}
  .kv th{background:#f1f5f9;width:18%} .grid thead th{background:#0a2342;color:#fff}
  .ph{width:110px;height:110px;object-fit:cover;margin:4px 4px 0 0;border-radius:3px}
  .sig{display:flex;gap:24px;margin-top:22px} .sig>div{flex:1} .line{border-top:1px solid #94a3b8;margin-top:4px;padding-top:2px}
  .sigimg{height:70px} .foot{color:#64748b;font-size:9px;text-align:center;margin-top:16px}
</style></head><body>
  <h1>Compte-rendu d'inspection au sol (SAFA)</h1>
  <div class="sub">Programme EASA d'inspection au sol — Règl. (UE) 965/2012, ARO.RAMP</div>
  <table class="kv">
    <tr><th>Date</th><td>${formatDate(insp.date)} ${esc(insp.heureDebut)}${insp.heureFin ? ' – ' + esc(insp.heureFin) : ''}</td><th>Lieu</th><td>${esc(insp.aeroport || '—')} (${esc(insp.pays)})</td></tr>
    <tr><th>Exploitant</th><td>${esc(insp.exploitant)}</td><th>État exploitant</th><td>${esc(insp.etatExploitant || '—')}</td></tr>
    <tr><th>Aéronef</th><td>${esc(insp.aeronef)}</td><th>Immatriculation</th><td>${esc(insp.immatriculation)}</td></tr>
    <tr><th>Vol</th><td>${esc(insp.vol || '—')}</td><th>Route</th><td>${esc(insp.provenance || '—')} → ${esc(insp.destination || '—')}</td></tr>
    <tr><th>Inspecteur(s)</th><td colspan="3">${esc(insp.inspecteurs || '—')}</td></tr>
  </table>
  <h2>Items inspectés (${s.inspected})</h2>${sections || '<p>—</p>'}
  <h2>Constats (${insp.findings.length})</h2>
  ${insp.findings.length ? `<table class="grid"><thead><tr><th>Item</th><th>Cat</th><th>Constat</th><th>Réf.</th><th>Action</th></tr></thead><tbody>${rows}</tbody></table>` : '<p>Aucun écart constaté.</p>'}
  ${insp.observations ? `<h2>Observations</h2><p>${esc(insp.observations)}</p>` : ''}
  <p>Statut : <b>${statutServeur(insp)}</b>${s.maxAction ? ` · classe d'action la plus élevée : ${s.maxAction}` : ''}</p>
  <div class="sig">
    <div><small>Inspecteur</small><div class="line">${esc(insp.inspecteurs)}</div></div>
    <div><small>Commandant de bord (accusé de réception)</small><br/>${insp.signatureCdb ? `<img class="sigimg" src="${insp.signatureCdb}"/>` : ''}<div class="line">${esc(insp.nomCdb || '—')}</div></div>
  </div>
  <div class="foot">La signature du CDB atteste de la réception du compte-rendu et non de l'acceptation des constats. ${esc(REFERENTIEL_VERSION)}</div>
</body></html>`;
}
