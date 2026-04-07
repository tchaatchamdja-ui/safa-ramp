import fs from 'fs';
import path from 'path';

console.log('🚀 Démarrage du script Auto-Fix RAMP...');

// Fix Backend Index.js (if not already containing helmet, compression, rate-limit)
const backendIndex = path.join(process.cwd(), 'backend', 'index.js');
if (fs.existsSync(backendIndex)) {
  let content = fs.readFileSync(backendIndex, 'utf8');
  let changed = false;
  
  if (!content.includes('import helmet')) {
    content = content.replace("import cors from 'cors';", "import cors from 'cors';\nimport helmet from 'helmet';\nimport compression from 'compression';\nimport rateLimit from 'express-rate-limit';");
    changed = true;
  }
  
  if (!content.includes('app.use(helmet())')) {
    content = content.replace("app.use(cors());", "app.use(cors());\napp.use(helmet({ contentSecurityPolicy: false }));\napp.use(compression());\n// Config limitation de requêtes\nconst limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 200, message: 'Too many requests' });\napp.use('/api', limiter);");
    changed = true;
  }

  if (changed) {
    fs.writeFileSync(backendIndex, content);
    console.log('✅ auto-fix: Configuré Helmet, Compression et Rate Limiting dans backend/index.js');
  } else {
    console.log('ℹ️ auto-fix: backend/index.js déjà sécurisé.');
  }
}

// Ensure .env rules in .gitignore
const gitignoreFile = path.join(process.cwd(), '.gitignore');
if (fs.existsSync(gitignoreFile)) {
  let gitignoreContent = fs.readFileSync(gitignoreFile, 'utf8');
  if (!gitignoreContent.includes('.env')) {
    fs.appendFileSync(gitignoreFile, '\n.env\n.env.local\n');
    console.log('✅ auto-fix: .env ajouté au .gitignore');
  }
}

console.log('✅ Auto-Fix terminé avec succès ! Reste à faire un `npm i helmet compression express-rate-limit` dans /backend.\n');
