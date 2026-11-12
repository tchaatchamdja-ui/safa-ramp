import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import path from 'path';
import { fileURLToPath } from 'url';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProd = process.env.NODE_ENV === 'production';

import userRoutes from './routes/users.js';
import inspectionRoutes from './routes/inspections.js';
import settingRoutes from './routes/settings.js';
import depotRoutes from './routes/depot.js';
import fieldRoutes from './routes/field.js';

const app = express();
const PORT = process.env.PORT || 5070;
const SECRET_KEY = process.env.JWT_SECRET || 'super-secret-key-change-in-prod';

// CORS : autorisé en dev (Vite port 3000), restreint en prod
app.use(cors({
  origin: isProd ? false : ['http://localhost:3000', 'http://localhost:5070'],
  credentials: true
}));
// Les inspections terrain embarquent photos et signature : limite élargie sur /api/field uniquement
app.use('/api/field', express.json({ limit: '30mb' }));
app.use(express.json());

// --- STATIC FILES (Production) ---
// Sert le build React depuis frontend/dist
if (isProd) {
  const distPath = path.join(__dirname, '..', 'frontend', 'dist');
  // Application mobile terrain (PWA) servie sous /terrain
  const mobilePath = path.join(__dirname, '..', 'mobile', 'dist');
  app.use('/terrain', express.static(mobilePath));
  app.use(express.static(distPath));
  console.log(`[Static] Serving frontend from: ${distPath}`);
  console.log(`[Static] Serving mobile app from: ${mobilePath} (/terrain)`);
}

// --- MIDDLEWARE AUTH ---
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Accès refusé' });

  jwt.verify(token, SECRET_KEY, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token invalide' });
    req.user = user;
    next();
  });
};

// --- ROUTES AUTH ---
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await prisma.user.findUnique({ where: { username } });
    
    if (!user) return res.status(401).json({ error: 'Identifiants incorrects' });
    if (!user.isActive) return res.status(403).json({ error: 'Compte désactivé' });

    // En production on utilisera bcrypt.compare, mais si c'est la première connexion et password est en clair,
    // On doit gérer ça. Pour la simplicité ici, on compare textuellement si le hash match, ou on fait compare.
    const isMatch = await bcrypt.compare(password, user.password).catch(() => false);
    
    // Fallback: si le mot de passe n'est pas encore hashé (par ex l'Admin initial créé via script)
    if (!isMatch && password !== user.password) {
      return res.status(401).json({ error: 'Identifiants incorrects' });
    }

    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, SECRET_KEY, { expiresIn: '8h' });
    res.json({ token, user: { id: user.id, username: user.username, fullName: user.fullName, role: user.role, isActive: user.isActive, mustChangePassword: user.mustChangePassword } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/auth/change-password', async (req, res) => {
    try {
        const { username, oldPassword, newPassword } = req.body;
        const user = await prisma.user.findUnique({ where: { username } });
        if (!user) return res.status(404).json({ error: "Utilisateur non trouvé" });

        const hashedNew = await bcrypt.hash(newPassword, 10);
        const updatedUser = await prisma.user.update({
            where: { id: user.id },
            data: { password: hashedNew, tempPassword: null, mustChangePassword: false }
        });

        const token = jwt.sign({ id: updatedUser.id, username: updatedUser.username, role: updatedUser.role }, SECRET_KEY, { expiresIn: '8h' });
        res.json({ token, user: { id: updatedUser.id, username: updatedUser.username, fullName: updatedUser.fullName, role: updatedUser.role, isActive: updatedUser.isActive, mustChangePassword: false } });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Seed admin
app.get('/api/setup', async (req, res) => {
  const adminExists = await prisma.user.findUnique({ where: { username: 'admin' } });
  if (!adminExists) {
    const hashedPassword = await bcrypt.hash('admin', 10);
    await prisma.user.create({
      data: {
        fullName: 'Administrateur Principal',
        username: 'admin',
        password: hashedPassword,
        role: 'Coordonnateur Régional',
        mustChangePassword: true,
        isActive: true
      }
    });
    return res.json({ message: 'Compte Admin créé !' });
  }
  res.json({ message: 'Compte Admin existe déjà.' });
});

// Vérification du mot de passe (utilisé pour démasquer les mots de passe dans la page Gestion des accès)
app.post('/api/auth/verify-password', authenticateToken, async (req, res) => {
  try {
    const { password } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

    const isMatch = await bcrypt.compare(password, user.password).catch(() => false);
    // Fallback si le mot de passe n'est pas encore hashé
    const isValid = isMatch || password === user.password;

    if (!isValid) return res.status(401).json({ error: 'Mot de passe incorrect' });
    res.json({ valid: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Protect all /api/ endpoints below
app.use('/api/users', authenticateToken, userRoutes);
app.use('/api/inspections', authenticateToken, inspectionRoutes);
app.use('/api/settings', authenticateToken, settingRoutes);
app.use('/api/depot', authenticateToken, depotRoutes);
app.use('/api/field', authenticateToken, fieldRoutes);

// --- SPA FALLBACK (Production) ---
// Toutes les routes non-API renvoient index.html pour le router React
if (isProd) {
  app.get(['/terrain', '/terrain/{*path}'], (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'mobile', 'dist', 'index.html'));
  });
  app.get('/{*path}', (req, res) => {
    const indexPath = path.join(__dirname, '..', 'frontend', 'dist', 'index.html');
    res.sendFile(indexPath);
  });
}

// --- LANCER LE SERVEUR ---
app.listen(PORT, () => {
  console.log(`Serveur RAMP démarré sur le port ${PORT}`);
  if (isProd) {
    console.log(`Application disponible sur http://localhost:${PORT}`);
  } else {
    console.log(`API disponible sur http://localhost:${PORT}/api`);
    console.log(`Frontend dev sur http://localhost:3000 (proxy → :${PORT})`);
  }
});

export default app;
