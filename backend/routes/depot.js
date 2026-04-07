import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { prisma } from '../db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const router = express.Router();

// Dossier de stockage des fichiers
const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50 MB max
});

// Helpers
const isAdmin = (user) => user?.role?.includes('Admin') || user?.username?.toLowerCase() === 'admin';
const canModify = (user, depot) => isAdmin(user) || user?.username === depot.uploadedBy;
const canDownload = (user, depot) =>
  isAdmin(user) ||
  user?.username === depot.uploadedBy ||
  user?.role === 'Coordonnateur Régional';

// GET /api/depot — Liste tous les dépôts
router.get('/', async (req, res) => {
  try {
    const depots = await prisma.depot.findMany({ orderBy: { uploadedAt: 'desc' } });
    res.json(depots);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/depot — Déposer un fichier (Coordonnateurs Nationaux + Admin)
router.post('/', upload.single('file'), async (req, res) => {
  try {
    const { name, year, month } = req.body;
    if (!req.file) return res.status(400).json({ error: 'Aucun fichier fourni.' });
    if (!name || !year || !month) return res.status(400).json({ error: 'Nom, année et mois sont obligatoires.' });

    const depot = await prisma.depot.create({
      data: {
        name,
        year,
        month,
        originalName: req.file.originalname,
        filePath: req.file.filename,
        fileSize: req.file.size,
        uploadedBy: req.user.username
      }
    });

    await prisma.auditLog.create({
      data: { user: req.user.username, action: `Dépôt de fichier: "${name}" (${month} ${year})` }
    });

    res.status(201).json(depot);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/depot/:id — Modifier les métadonnées (déposant + admin)
router.put('/:id', async (req, res) => {
  try {
    const depot = await prisma.depot.findUnique({ where: { id: req.params.id } });
    if (!depot) return res.status(404).json({ error: 'Dépôt introuvable.' });
    if (!canModify(req.user, depot)) return res.status(403).json({ error: 'Action non autorisée.' });

    const { name, year, month } = req.body;
    const updated = await prisma.depot.update({
      where: { id: req.params.id },
      data: { name: name || depot.name, year: year || depot.year, month: month || depot.month }
    });

    await prisma.auditLog.create({
      data: { user: req.user.username, action: `Modification dépôt: "${updated.name}"` }
    });

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/depot/:id — Supprimer (déposant + admin)
router.delete('/:id', async (req, res) => {
  try {
    const depot = await prisma.depot.findUnique({ where: { id: req.params.id } });
    if (!depot) return res.status(404).json({ error: 'Dépôt introuvable.' });
    if (!canModify(req.user, depot)) return res.status(403).json({ error: 'Action non autorisée.' });

    // Supprimer le fichier sur disque
    const fullPath = path.join(uploadsDir, depot.filePath);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);

    await prisma.depot.delete({ where: { id: req.params.id } });

    await prisma.auditLog.create({
      data: { user: req.user.username, action: `Suppression dépôt: "${depot.name}"` }
    });

    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/depot/:id/download — Télécharger un fichier
router.get('/:id/download', async (req, res) => {
  try {
    const depot = await prisma.depot.findUnique({ where: { id: req.params.id } });
    if (!depot) return res.status(404).json({ error: 'Dépôt introuvable.' });
    if (!canDownload(req.user, depot)) return res.status(403).json({ error: 'Téléchargement non autorisé.' });

    const fullPath = path.join(uploadsDir, depot.filePath);
    if (!fs.existsSync(fullPath)) return res.status(404).json({ error: 'Fichier introuvable sur le serveur.' });

    await prisma.auditLog.create({
      data: { user: req.user.username, action: `Téléchargement dépôt: "${depot.name}"` }
    });

    res.download(fullPath, depot.originalName);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export default router;
