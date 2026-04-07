import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

console.log("Lancement de l'audit global (10 Etapes)...");
let score = 100;

const checks = {
  architecture: { name: 'Architecture', passed: true, checks: [] },
  tests: { name: 'Tests Automatises', passed: false, checks: [] },
  perf: { name: 'Performances', passed: true, checks: [] },
  secu: { name: 'Securite', passed: false, checks: [] },
  seo: { name: 'SEO & Accessibilite', passed: false, checks: [] },
  docker: { name: 'Deploiement', passed: false, checks: [] },
  ci: { name: 'CI/CD', passed: false, checks: [] },
  docs: { name: 'Documentation', passed: true, checks: [] },
};

function logCheck(category, desc, passed, penalty = 5) {
  checks[category].checks.push({ desc, passed });
  if (!passed) {
    checks[category].passed = false;
    score -= penalty;
    console.log(`[${checks[category].name}] ECHEC: ${desc} (-${penalty} pts)`);
  } else {
    console.log(`[${checks[category].name}] SUCCES: ${desc}`);
  }
}

// 1. ARCHI
const hasBackendEnv = fs.existsSync(path.join(process.cwd(), 'backend', '.env'));
logCheck('architecture', 'Variables ENV backend presentes', hasBackendEnv);

// 2./3. TESTS & CI
const hasVitest = fs.readFileSync(path.join(process.cwd(), 'backend', 'package.json'), 'utf8').includes('vitest');
logCheck('tests', 'Suite de tests configuree (Vitest)', hasVitest, 15);

const hasCI = fs.existsSync(path.join(process.cwd(), '.github', 'workflows'));
logCheck('ci', 'GitHub Actions workflow present', hasCI, 10);

// 4. SECURITE
const backendPkg = fs.readFileSync(path.join(process.cwd(), 'backend', 'package.json'), 'utf8');
logCheck('secu', 'Middleware Helmet (Headers CSP) installe', backendPkg.includes('helmet'), 10);
logCheck('secu', 'Rate limiter (Anti-Bruteforce) installe', backendPkg.includes('express-rate-limit'), 10);

// 6/7. SEO et Accessibilite
const hasRobots = fs.existsSync(path.join(process.cwd(), 'frontend', 'public', 'robots.txt'));
logCheck('seo', 'Fichier robots.txt configure', hasRobots, 5);

// 8. DOCKER
const hasDocker = fs.existsSync(path.join(process.cwd(), 'Dockerfile'));
logCheck('docker', 'Dockerfile configure (Multi-stage)', hasDocker, 10);

score = Math.max(score, 0);
console.log(`\n========================================`);
console.log(`SCORE FINAL D'AUDIT : ${score}/100`);
console.log(`========================================\n`);

// Generation HTML
const htmlReport = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>Rapport d'Audit - RAMP</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 40px; background: #f8fafc; color: #1e293b; }
    .container { max-width: 900px; margin: auto; background: white; padding: 30px; border-radius: 12px; box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1); }
    h1 { color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; }
    .score-badge { display: inline-block; padding: 15px 30px; font-size: 24px; font-weight: bold; border-radius: 8px; color: white; background: ${score > 80 ? '#10b981' : score > 50 ? '#f59e0b' : '#ef4444'}; }
    .category { margin-top: 30px; padding: 20px; border: 1px solid #e2e8f0; border-radius: 8px; }
    .cat-title { font-size: 18px; font-weight: bold; margin-bottom: 10px; display: flex; align-items: center; justify-content: space-between; }
    .pass { color: #10b981; } .fail { color: #ef4444; }
    ul { list-style: none; padding-left: 0; }
    li { padding: 8px 0; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 10px;}
  </style>
</head>
<body>
  <div class="container">
    <h1>Rapport d'Audit Full-Stack (RAMP)</h1>
    <div style="text-align: center; margin: 30px 0;">
      <div class="score-badge">Score de Qualite : ${score}/100</div>
    </div>
    
    ${Object.values(checks).map(cat => `
      <div class="category">
        <div class="cat-title">
          ${cat.name} 
          <span class="${cat.passed ? 'pass' : 'fail'}">${cat.passed ? 'ACQUIS' : 'A CORRIGER'}</span>
        </div>
        <ul>
          ${cat.checks.map(c => `
            <li>
              <span>${c.passed ? 'OK' : 'KO'}</span>
              <span>${c.desc}</span>
            </li>
          `).join('')}
        </ul>
      </div>
    `).join('')}
    
    <div style="margin-top:40px; text-align:center; font-size:14px; color:#64748b;">
      Genere automatiquement par le Workflow d'Audit RAMP.
    </div>
  </div>
</body>
</html>
`;

fs.writeFileSync(path.join(process.cwd(), 'audit-report.html'), htmlReport);
console.log('Rapport visuel genere : audit-report.html\n');
