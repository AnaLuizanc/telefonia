# Stage 1: Build
FROM node:22-alpine AS builder

WORKDIR /app

# Copia arquivos de definição de pacotes
COPY package.json package-lock.json* ./

# Instala todas as dependências necessárias para a compilação
RUN npm ci

# Copia o código-fonte da aplicação
COPY . .

# Compila o projeto com TanStack Start / Vite / Nitro
RUN npm run build

# Stage 2: Runtime
FROM node:22-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=8080

RUN apk add --no-cache curl

# Copia arquivos para permitir instalação enxuta de produção e scripts de banco
COPY package.json package-lock.json* ./
COPY drizzle ./drizzle
COPY drizzle.config.ts ./
COPY docker-entrypoint.sh ./

# Normaliza line endings para que o shebang seja interpretado corretamente no Linux
RUN sed -i 's/\r$//' docker-entrypoint.sh \
    && chmod +x docker-entrypoint.sh

# Reaproveita node_modules do build (drizzle-orm e postgres, usados por migrate/seed, estão em devDependencies)
COPY --from=builder /app/node_modules ./node_modules

# Copia artefato compilado pelo Nitro (.output)
COPY --from=builder /app/.output /app/.output

EXPOSE 8080

ENTRYPOINT ["./docker-entrypoint.sh"]
