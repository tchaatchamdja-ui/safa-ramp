# RAMP - Système d'Inspection sur Aire de Trafic

## 🏗️ Architecture du Système
```mermaid
graph TD;
    Client[Navigateur Web] -->|HTTP/HTTPS| Express[Backend Express JS];
    Express -->|Prisma ORM| DB[(Base de Données LibSQL/SQLite)];
    Express -->|Serve statique| ViteBuild[Frontend React - /dist];
    
    subgraph "Audit & Sécurité"
        Audit[npm run audit:run] -.->|Vérifie| Express;
        Audit -.->|Vérifie| ViteBuild;
        Audit -.->|Génère| Report[audit-report.html];
    end
```

## 📱 Application mobile terrain « SAFA Terrain »

Application mobile (PWA installable sur Android / iOS) pour réaliser l'inspection SAFA **sur l'aire de trafic, même sans réseau**, puis synchroniser vers ce back-office.

- **Accès** : `https://<serveur>/terrain` → menu du navigateur « Ajouter à l'écran d'accueil ». Mêmes identifiants que le back-office.
- **Référentiel EASA embarqué** (`mobile/src/data/easa.js`) : 54 items de la check-list d'inspection au sol (A Poste de pilotage, B Cabine, C État de l'aéronef, D Fret, E Général) avec consignes de contrôle et références OACI ; catégories de constats (Cat 1/2/3/G) ; classes d'actions (1, 2, 3a–3d) avec la règle EASA catégorie → classe d'action appliquée à la saisie et contrôlée côté serveur.
- **Déroulé** : identification du vol → check-list par section (Conforme / Écart / N/A) → constats (description, catégorie, classe d'action, référence, photos) → synthèse + signature du commandant de bord → compte-rendu imprimable / PDF.
- **Hors-ligne** : données stockées sur l'appareil (IndexedDB), application en cache (service worker), synchronisation automatique au retour du réseau. Envoi idempotent (pas de doublon en cas de nouvelle tentative).
- **Back-office** : les inspections reçues apparaissent avec `source = MOBILE`, statut `Ouvert` (constat Cat 2/3 en attente d'actions correctives) ou `Clôturé`. Les codes items, catégories (`1`,`2`,`3`,`G`) et actions (`1`,`2`,`3a`…) sont ceux déjà utilisés par l'import Excel.
- **API** : `POST /api/field/inspections` (authentifié, JSON ≤ 30 Mo avec photos), `GET /api/field/photos/:nom`.
- **Dév.** : `npm run dev:mobile` → http://localhost:3001/terrain/ (proxy `/api` vers Express).

> Les « libellés suggérés » des constats sont des exemples non officiels : à remplacer par la liste EASA des constats prédéfinis (*pre-described findings*) diffusée aux autorités participantes.

## 🔐 Audit et Tests Automatisés
Ce projet intègre un workflow complet d'audit testant la sécurité (Helmet, Rate Limit), les performances, le SEO, et les dépendances.
- **Lancer l'audit complet :** `npm run audit:run`
- **Correction automatique :** `npm run audit:fix`
- **Exécuter les tests unitaires API :** `cd backend && npm test`

## 🐳 Déploiement Docker (Recommandé)
Le projet contient une configuration de production multi-stage.
```bash
docker-compose up --build -d
```
L'application sera accessible sur `http://localhost:5070`.

---

## Démarrage rapide

### Mode développement (HMR — deux serveurs, deux ports)
```bash
npm run dev
```
- **Frontend (Vite + HMR)** : http://localhost:3000
- **API (Express)** : http://localhost:5070/api  
- Les appels `/api` depuis Vite sont proxy-forwarded vers Express automatiquement

> **Note** : Pour le mode dev, modifiez `backend/.env` et passez `NODE_ENV=development`

### Mode production (port unique 5070)
```bash
# 1. Construire le frontend
npm run build

# 2. Démarrer (NODE_ENV=production dans backend/.env)
npm start
```
- **Application complète** : http://localhost:5070

---

## Structure du projet

```
safa_db_projet_1/
├── package.json          # Scripts racine (dev, build, start)
│
├── backend/              # Serveur Express + API
│   ├── index.js          # Point d'entrée Express
│   ├── routes/           # Routes API (/users, /inspections, /settings)
│   ├── prisma/           # Schéma base de données
│   ├── db.js             # Client Prisma
│   └── dev.db            # Base SQLite (locale)
│
└── frontend/             # Application React (Vite)
    ├── src/
    │   ├── App.jsx        # Racine React
    │   ├── api.js         # Client HTTP
    │   ├── config/        # Contextes, traductions, constantes
    │   ├── hooks/         # useSortableTable, useAdvancedFilters
    │   ├── components/    # Sidebar, Topbar, Modal, Toast, FilterBar
    │   ├── pages/         # 8 pages (Dashboard, Stats, Import, etc.)
    │   └── utils/         # helpers.js
    └── dist/              # Build production (généré par `npm run build`)
```

---

## Scripts disponibles

| Commande | Description |
|---|---|
| `npm run dev` | Lance backend + frontend en parallèle (développement) |
| `npm run dev:backend` | Lance uniquement Express (port 5070) |
| `npm run dev:frontend` | Lance uniquement Vite (port 3000) |
| `npm run dev:mobile` | Lance uniquement l'app mobile terrain (port 3001) |
| `npm run build:mobile` | Compile uniquement l'app mobile terrain |
| `npm run build` | Compile le back-office et l'app mobile terrain pour la production |
| `npm start` | Lance Express en production avec le frontend intégré |
| `npm run seed` | Initialise la base de données avec les données de test |
| `npm run migrate` | Applique les migrations Prisma |

---

## Configuration

### Variables d'environnement (`backend/.env`)
```
DATABASE_URL="file:./dev.db"
JWT_SECRET="votre-cle-secrete-changerenprod"
PORT=5070
```

### Comptes par défaut
- **Administrateur** : `admin` / `admin` (changement obligatoire à la 1ère connexion)

---

## Rôles utilisateurs

| Rôle | Import | Paramètres | Admin |
|---|---|---|---|
| Administrateur | ✅ | ✅ Lecture + Écriture | ✅ |
| Coordonnateur Régional | ❌ | ✅ Lecture seule | ❌ |
| Coordonnateur National | ✅ | ✅ Lecture seule | ❌ |

---

## Déploiement sur un serveur

```bash
# Cloner le dépôt
git clone <repo-url>
cd safa_db_projet_1

# Installer les dépendances
npm run setup

# Initialiser la base de données
npm run migrate
npm run seed

# Construire et démarrer
npm run build
NODE_ENV=production npm start
```

© UEMOA / DATC / URSAC
