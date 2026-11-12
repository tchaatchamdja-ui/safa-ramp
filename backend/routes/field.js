// Routes de l'application mobile terrain (inspection SAFA sur l'aire de trafic)
import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { prisma } from '../db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const photosDir = path.join(__dirname, '..', 'uploads', 'field');

const router = express.Router();

const CATEGORIES = ['1', '2', '3', 'G'];
// Règle EASA : Cat 1 → classe 1 ; Cat 2 → classe 2 ; Cat 3 → classe 3 (a à d)
const ACTIONS_PAR_CATEGORIE = { '1': ['1'], '2': ['2'], '3': ['3a', '3b', '3c', '3d'] };
const MAX_PHOTOS_PER_FINDING = 6;
// Signature du CDB : PNG ou SVG (tracé vectoriel produit par l'application mobile)
const SIGNATURE_RE = /^data:image\/(png|svg\+xml);base64,[A-Za-z0-9+/=]+$/;
// Une signature SVG ne doit contenir que des éléments <svg>/<path> (aucun script, lien ni gestionnaire d'événement)
export function signatureValide(dataUrl) {
  if (typeof dataUrl !== 'string' || dataUrl.length > 500000 || !SIGNATURE_RE.test(dataUrl)) return false;
  if (dataUrl.startsWith('data:image/png')) return true;
  const svg = Buffer.from(dataUrl.split(',')[1], 'base64').toString('utf8');
  const tags = [...svg.matchAll(/<\/?\s*([a-zA-Z][\w:-]*)/g)].map((m) => m[1].toLowerCase());
  return tags.length > 0 && tags.every((t) => t === 'svg' || t === 'path') && !/\son\w+\s*=|href|javascript:/i.test(svg);
}

const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/;

const str = (v, max = 500) => (v === undefined || v === null ? '' : String(v).trim().slice(0, max));

export function validateFieldInspection(body) {
  const errors = [];
  if (!body || typeof body !== 'object') return ['Corps de requête invalide'];
  if (!str(body.clientId, 100)) errors.push('clientId manquant');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(str(body.date, 10))) errors.push('Date invalide (AAAA-MM-JJ)');
  for (const f of ['pays', 'exploitant', 'aeronef', 'immatriculation']) {
    if (!str(body[f])) errors.push(`Champ obligatoire manquant : ${f}`);
  }
  if (body.itemsDetail !== undefined && !Array.isArray(body.itemsDetail)) errors.push('itemsDetail doit être une liste');
  const anomalies = body.anomalies ?? [];
  if (!Array.isArray(anomalies)) errors.push('anomalies doit être une liste');
  else anomalies.forEach((a, i) => {
    if (!str(a?.itemCode, 10)) errors.push(`Écart #${i + 1} : item manquant`);
    if (!str(a?.description, 4000)) errors.push(`Écart #${i + 1} : description manquante`);
    if (!CATEGORIES.includes(str(a?.categorie))) errors.push(`Écart #${i + 1} : catégorie invalide`);
    const cat = str(a?.categorie);
    if (cat !== 'G' && !(ACTIONS_PAR_CATEGORIE[cat] || []).includes(str(a?.action))) errors.push(`Écart #${i + 1} : classe d'action incohérente avec la catégorie ${cat}`);
    if (a?.photos !== undefined && (!Array.isArray(a.photos) || a.photos.length > MAX_PHOTOS_PER_FINDING)) errors.push(`Écart #${i + 1} : photos invalides`);
    (Array.isArray(a?.photos) ? a.photos : []).forEach((p) => { if (!PHOTO_RE.test(p)) errors.push(`Écart #${i + 1} : format photo non supporté`); });
  });
  return errors;
}

function savePhotos(photos = []) {
  if (!photos.length) return null;
  fs.mkdirSync(photosDir, { recursive: true });
  const names = photos.map((dataUrl) => {
    const [, ext, b64] = dataUrl.match(PHOTO_RE);
    const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext === 'jpeg' ? 'jpg' : ext}`;
    fs.writeFileSync(path.join(photosDir, name), Buffer.from(b64, 'base64'));
    return name;
  });
  return JSON.stringify(names);
}

// POST /api/field/inspections — reçoit une inspection clôturée sur le terrain
router.post('/inspections', async (req, res) => {
  try {
    const b = req.body;
    const errors = validateFieldInspection(b);
    if (errors.length) return res.status(400).json({ error: errors.join(' ; '), details: errors });

    // Synchro idempotente : si déjà reçue, renvoyer l'existante
    const existing = await prisma.inspection.findUnique({ where: { clientId: str(b.clientId, 100) } });
    if (existing) return res.status(200).json({ id: existing.id, duplicate: true });

    const itemsDetail = Array.isArray(b.itemsDetail) ? b.itemsDetail.map((c) => str(c, 10)).filter(Boolean) : [];
    const anomalies = (b.anomalies || []).map((a) => ({
      itemCode: str(a.itemCode, 10),
      stdRef: str(a.stdRef, 300) || null,
      description: str(a.description, 4000),
      categorie: str(a.categorie),
      action: str(a.categorie) === 'G' ? '' : str(a.action),
      suivi: '',
      photos: savePhotos(a.photos || [])
    }));

    const created = await prisma.inspection.create({
      data: {
        clientId: str(b.clientId, 100),
        source: 'MOBILE',
        date: str(b.date, 10),
        pays: str(b.pays),
        exploitant: str(b.exploitant),
        aeronef: str(b.aeronef),
        immatriculation: str(b.immatriculation, 20).toUpperCase(),
        vol: str(b.vol, 20).toUpperCase(),
        status: str(b.status, 50) || (anomalies.some((a) => a.categorie !== 'G') ? 'Ouvert' : 'Clôturé'),
        itemsInspectes: itemsDetail.length || Number.parseInt(b.itemsInspectes, 10) || 0,
        itemsDetail: JSON.stringify(itemsDetail),
        aeroport: str(b.aeroport, 10).toUpperCase() || null,
        heureDebut: str(b.heureDebut, 5) || null,
        heureFin: str(b.heureFin, 5) || null,
        etatExploitant: str(b.etatExploitant) || null,
        provenance: str(b.provenance, 10).toUpperCase() || null,
        destination: str(b.destination, 10).toUpperCase() || null,
        inspecteurs: str(b.inspecteurs) || req.user?.username || null,
        observations: str(b.observations, 4000) || null,
        nomCdb: str(b.nomCdb) || null,
        signatureCdb: signatureValide(b.signatureCdb) ? b.signatureCdb : null,
        anomalies: { create: anomalies }
      }
    });

    await prisma.auditLog.create({
      data: { user: req.user?.username || 'mobile', action: `Inspection terrain reçue (${created.exploitant} ${created.immatriculation} ${created.date}) : ${anomalies.length} écart(s)` }
    });

    res.status(201).json({ id: created.id, duplicate: false });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /api/field/photos/:name — photo d'un écart
router.get('/photos/:name', (req, res) => {
  const name = path.basename(req.params.name);
  if (!/^[\w-]+\.(jpg|png|webp)$/.test(name)) return res.status(400).json({ error: 'Nom invalide' });
  const file = path.join(photosDir, name);
  if (!fs.existsSync(file)) return res.status(404).json({ error: 'Photo introuvable' });
  res.sendFile(file);
});

export default router;
