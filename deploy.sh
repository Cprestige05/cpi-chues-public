#!/bin/bash
# deploy.sh — Build + déploie le frontend CPI sur le VPS
# Usage: bash deploy.sh
set -e

VPS="root@72.61.198.237"
SSH_KEY="$HOME/.ssh/cpi_vps"
# Répertoire racine du repo, résolu une fois pour toutes avant tout `cd` du script.
ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
# ⚠️  Racine nginx réelle — /var/www/cpi/frontend (cf. root dans /etc/nginx/sites-enabled/cpi-chues)
# NE PAS déployer dans /var/www/cpi/ directement : ce n'est pas la racine servie par nginx,
# et un rsync --delete à cet endroit supprime le dossier frontend/ (incident du 2026-06-30).
DIST_ROOT="${ROOT_DIR}/dist/apps/web"
EMAILS_DIR="${ROOT_DIR}/apps/api/src/emails"
REMOTE="/var/www/cpi/frontend"

echo "🧹 Nettoyage du dist précédent..."
rm -rf "${ROOT_DIR}/dist"

echo "🔨 Build Vite..."
cd "${ROOT_DIR}/apps/web"
npm run build

echo ""
echo "🚀 Déploiement rsync → ${VPS}:${REMOTE}"
rsync -az --delete \
  -e "ssh -i ${SSH_KEY} -o StrictHostKeyChecking=no" \
  "${DIST_ROOT}/" \
  "${VPS}:${REMOTE}/"

echo ""
echo "📧 Synchronisation des templates email → ${VPS}:/opt/cpi-api/src/emails/"
rsync -az \
  -e "ssh -i ${SSH_KEY} -o StrictHostKeyChecking=no" \
  "${EMAILS_DIR}/" \
  "${VPS}:/opt/cpi-api/src/emails/"

echo ""
echo "🔄 Rechargement nginx…"
ssh -i "${SSH_KEY}" -o StrictHostKeyChecking=no "${VPS}" "systemctl reload nginx" || true

echo ""
echo "✅ Déploiement terminé — https://cpi-chues.com/"
