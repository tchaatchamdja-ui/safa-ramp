import express from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../db.js';

const router = express.Router();

// Get all users
router.get('/', async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, fullName: true, username: true, role: true, state: true, isActive: true, mustChangePassword: true, tempPassword: true, createdAt: true }
    });
    res.json(users);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create user
router.post('/', async (req, res) => {
  try {
    const { fullName, username, password, role, state } = req.body;
    
    const existing = await prisma.user.findUnique({ where: { username } });
    if (existing) return res.status(400).json({ error: "Ce nom d'utilisateur existe déjà." });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = await prisma.user.create({
      data: { fullName, username, password: hashedPassword, tempPassword: password, state: state || null, role, mustChangePassword: true, isActive: true }
    });
    
    // Log audit
    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Création de l'utilisateur: ${username}` } });

    res.status(201).json({ id: newUser.id, fullName: newUser.fullName, username: newUser.username, role: newUser.role, isActive: newUser.isActive });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update user
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { fullName, username, role, password, state } = req.body;

    const data = { fullName, username, role, state: state || null };
    if (password) {
      data.password = await bcrypt.hash(password, 10);
      data.tempPassword = password; // Stocker en clair pour démasquage admin
      data.mustChangePassword = true;
    }

    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data
    });

    await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Modification de l'utilisateur: ${username}` } });

    res.json({ id: updatedUser.id, fullName: updatedUser.fullName, username: updatedUser.username, role: updatedUser.role, isActive: updatedUser.isActive });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle status
router.patch('/:id/status', async (req, res) => {
    try {
      const { id } = req.params;
      const userToToggle = await prisma.user.findUnique({ where: { id: parseInt(id) } });

      if (userToToggle.username.toLowerCase() === 'admin' || userToToggle.id === req.user?.id) {
          return res.status(400).json({ error: "Action impossible sur ce compte." });
      }

      const updatedUser = await prisma.user.update({
        where: { id: parseInt(id) },
        data: { isActive: !userToToggle.isActive }
      });
      await prisma.auditLog.create({ data: { user: req.user?.username || 'Admin', action: `Modification statut utilisateur: ${userToToggle.username}` } });
      
      res.json({ isActive: updatedUser.isActive });
    } catch (error) {
      res.status(500).json({ error: error.message });
    }
});

// Get audit logs
router.get('/audit', async (req, res) => {
  try {
    const logs = await prisma.auditLog.findMany({
      orderBy: { timestamp: 'desc' },
      take: 500
    });
    res.json(logs);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Post an audit log manually
router.post('/audit', async (req, res) => {
  try {
    const { action, username } = req.body;
    const log = await prisma.auditLog.create({
      data: { user: username || req.user?.username || 'Système', action }
    });
    res.status(201).json(log);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

export default router;
