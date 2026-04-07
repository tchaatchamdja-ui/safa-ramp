import express from 'express';
import { prisma } from '../db.js';

const router = express.Router();

// Get all settings
router.get('/', async (req, res) => {
  try {
    const settings = await prisma.setting.findMany({
      orderBy: { label: 'asc' }
    });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add a setting
router.post('/', async (req, res) => {
  try {
    const { type, code, label, cat, ponderation } = req.body;
    
    // Generate a unique ID fallback (Prisma UUID will handle id in DB)
    const newSetting = await prisma.setting.create({
      data: { type, code, label, cat, ponderation: ponderation !== undefined ? parseFloat(ponderation) : null, isActive: true }
    });

    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Ajout paramètre de type ${type}: ${label}` } });
    
    res.status(201).json(newSetting);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a setting
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { label, code, cat, ponderation } = req.body;

    const updatedSetting = await prisma.setting.update({
      where: { id },
      data: { label, code, cat, ponderation: ponderation !== undefined ? parseFloat(ponderation) : null }
    });

    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Modification paramètre: ${label}` } });

    res.json(updatedSetting);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle setting status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const settingToToggle = await prisma.setting.findUnique({ where: { id } });
    
    if (!settingToToggle) return res.status(404).json({ error: 'Setting not found' });

    const updatedSetting = await prisma.setting.update({
      where: { id },
      data: { isActive: !settingToToggle.isActive }
    });

    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Modification statut paramètre: ${settingToToggle.label}` } });

    res.json({ isActive: updatedSetting.isActive });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete a setting
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.setting.delete({ where: { id } });
    
    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Suppression paramètre ID: ${id}` } });

    res.json({ message: 'Setting supprimé' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
