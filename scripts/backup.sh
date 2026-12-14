#!/usr/bin/env bash
# Kunlik zaxira nusxa: PostgreSQL bazasi va yuklangan rasmlar (media).
# 14 kundan eski nusxalar o'chiriladi. Cron orqali har kuni ishga tushiriladi (docs/DEPLOY.md, 9-bo'lim).
set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/Modiq}"
BACKUP_DIR="${BACKUP_DIR:-$HOME/backups}"
KEEP_DAYS="${KEEP_DAYS:-14}"
STAMP="$(date +%F-%H%M)"
dc() { docker compose -f "$APP_DIR/docker-compose.prod.yml" --env-file "$APP_DIR/.env.prod" "$@"; }

mkdir -p "$BACKUP_DIR"
dc exec -T db pg_dump -U modiq modiq | gzip > "$BACKUP_DIR/modiq-$STAMP.sql.gz.tmp"
mv "$BACKUP_DIR/modiq-$STAMP.sql.gz.tmp" "$BACKUP_DIR/modiq-$STAMP.sql.gz"
dc exec -T backend tar -czf - -C /app media > "$BACKUP_DIR/media-$STAMP.tar.gz"

find "$BACKUP_DIR" -name 'modiq-*.sql.gz' -mtime +"$KEEP_DAYS" -delete
find "$BACKUP_DIR" -name 'media-*.tar.gz' -mtime +"$KEEP_DAYS" -delete
echo "$(date '+%F %T') zaxira tayyor: $BACKUP_DIR/modiq-$STAMP.sql.gz"
