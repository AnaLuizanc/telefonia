#!/bin/sh
set -e

echo "==> Aguardando PostgreSQL ficar pronto..."
until nc -z -v -w30 db 5432; do
  echo "Aguardando banco de dados..."
  sleep 2
done

echo "==> Rodando migrations no banco..."
npm run db:migrate || true

echo "==> Verificando/populando dados iniciais (seed)..."
npm run db:seed || true

echo "==> Iniciando aplicação TanStack Start..."
exec node .output/server/index.mjs
