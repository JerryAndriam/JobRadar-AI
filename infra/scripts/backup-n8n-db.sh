#!/usr/bin/env bash
# Sauvegarde logique de la base interne n8n (les données métier restent dans Supabase Cloud).
# Usage : depuis la racine du dépôt, avec infra/compose/.env ou .env à la racine :
#   bash infra/scripts/backup-n8n-db.sh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
BACKUP_DIR="${BACKUP_DIR:-$ROOT_DIR/backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP_DIR"

cd "$ROOT_DIR"
docker compose --env-file .env \
  -f infra/compose/compose.yml \
  -f infra/compose/compose.prod.yml \
  exec -T n8n-db pg_dump -U n8n -d n8n \
  > "$BACKUP_DIR/n8n-$STAMP.sql"

echo "Sauvegarde écrite : $BACKUP_DIR/n8n-$STAMP.sql"
