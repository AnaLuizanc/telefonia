#!/bin/sh
set -e

echo "==> Aguardando PostgreSQL ficar pronto..."
until nc -z -w 2 db 5432; do
  echo "Aguardando banco de dados (db:5432)..."
  sleep 2
done
echo "==> PostgreSQL está pronto!"

echo "==> Rodando migrações no banco..."
npm run db:migrate

echo "==> Populando dados iniciais (seed)..."
npm run db:seed

echo "==> Iniciando aplicação TanStack Start..."
exec node .output/server/index.mjs
