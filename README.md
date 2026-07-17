# CPI Immobilier — Plateforme cpi-chues.com

Monorepo de la plateforme immobilière **CPI** ([cpi-chues.com](https://cpi-chues.com)) : site public, espace client, back-office super-admin, API et base de données.

## Architecture

Monorepo géré avec **npm workspaces** (`apps/*`), composé de trois applications :

| Dossier | Rôle | Stack | Port (dev) |
|---------|------|-------|------------|
| `apps/web` | Front-end (site public + espace client + super-admin) | React + Vite | `3000` |
| `apps/api` | API applicative (mailing, CRM, notifications, proxy) | Node.js + Express | `3001` |
| `apps/pocketbase` | Base de données + auth + hooks + migrations | PocketBase (Go) | `8090` |

Le front-end appelle l'API (`apps/api`) et PocketBase. PocketBase gère l'authentification, les collections (programmes, biens, inscriptions, leads/CRM…) et les données.

## Prérequis

- **Node.js 20.19.1** (voir `.nvmrc` — `nvm use` pour l'activer)
- npm 10+
- Un binaire **PocketBase** compatible avec votre OS (voir plus bas)

## Installation

```bash
# 1. Cloner le dépôt
git clone git@github.com:emdji/cpi-chues.git
cd cpi-chues

# 2. Utiliser la bonne version de Node
nvm use            # -> Node 20.19.1

# 3. Installer les dépendances de tout le monorepo
npm install
```

### Binaire PocketBase

Le binaire versionné dans `apps/pocketbase/pocketbase` est compilé pour **Linux x86-64** (serveur de production). Pour développer en local sur **macOS ou Windows**, téléchargez le binaire correspondant à votre OS sur [pocketbase.io/docs](https://pocketbase.io/docs/) (même version majeure) et remplacez le fichier `apps/pocketbase/pocketbase`.

## Configuration des variables d'environnement

L'API a besoin d'un fichier `apps/api/.env`. Un modèle est fourni :

```bash
cp apps/api/.env.example apps/api/.env
```

Puis renseignez les vraies valeurs. **Ces secrets ne sont pas dans le dépôt** — demandez-les au responsable du projet :

| Variable | Description |
|----------|-------------|
| `MAIL_SMTP_*` | Identifiants SMTP (envoi d'e-mails, Hostinger) |
| `POCKETBASE_URL` | URL de PocketBase (`http://localhost:8090` en local) |
| `FLUENTCRM_API_URL` / `FLUENTCRM_API_KEY` | Intégration CRM (FluentCRM) |
| `API_SECRET_KEY` | Clé secrète interne de l'API |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` | Clés Web Push (notifications navigateur) |

PocketBase utilise également une clé de chiffrement passée par la variable d'environnement **`PB_ENCRYPTION_KEY`** (voir les scripts de `apps/pocketbase/package.json`).

## Base de données (PocketBase)

La base de production (`pb_data/`) **n'est volontairement pas versionnée** (elle contient des données clients réelles). En local, la base est reconstruite à partir des **migrations** présentes dans `apps/pocketbase/pb_migrations/` (schéma des collections + données de seed) au premier démarrage de PocketBase.

## Démarrage en développement

Depuis la racine, une seule commande lance les trois applications en parallèle :

```bash
npm run dev
```

- Front : http://localhost:3000
- API : http://localhost:3001
- PocketBase (admin UI) : http://localhost:8090/_/

Pour lancer une app isolément :

```bash
npm run dev --prefix apps/web
npm run dev --prefix apps/api
npm run dev --prefix apps/pocketbase
```

## Build & lint

```bash
npm run build     # build du front (sortie : dist/apps/web) + prerender
npm run lint      # lint web + api
```

## Déploiement

Le déploiement se fait sur un VPS (nginx + pm2). Voir les documents à la racine :

- [`DEPLOYMENT.md`](./DEPLOYMENT.md) et [`DEPLOYMENT_CHECKLIST.md`](./DEPLOYMENT_CHECKLIST.md)
- [`SMTP_CONFIG.md`](./SMTP_CONFIG.md) — configuration e-mail
- [`PERFORMANCE.md`](./PERFORMANCE.md)
- Scripts : `deploy.sh`, `deploy.py`, `deploy_fast.py`

> **Note migrations PocketBase** : `deploy.sh` déploie uniquement le front-end. Les migrations PocketBase se déploient séparément (copie vers le dossier `pb_migrations/` du serveur puis redémarrage du service).

## Structure du dépôt

```
.
├── apps/
│   ├── web/          # React + Vite (front)
│   ├── api/          # Express (API)
│   └── pocketbase/   # PocketBase (migrations, hooks, binaire)
├── docs/
├── DEPLOYMENT*.md    # docs de déploiement
├── deploy.sh         # scripts de déploiement
└── package.json      # monorepo (workspaces)
```
