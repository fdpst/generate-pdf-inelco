#!/bin/sh
set -e

cd "$(dirname "$0")"

echo "==> Actualizando código..."
git pull origin main

echo "==> Reconstruyendo contenedor (sin caché)..."
docker compose down
docker compose build --no-cache
docker compose up -d

echo "==> Esperando arranque..."
sleep 3

echo "==> Health check:"
curl -s http://localhost:3000/api/v1/health || true
echo ""

echo "==> Últimos logs:"
docker compose logs --tail=15 pdf-service
