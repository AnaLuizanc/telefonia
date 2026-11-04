# SISTEL — Sistema de Gestão de Telefonia

Sistema completo para gestão de inventário de telefonia, ramais SIP, celulares, chips, fornecedores, contratos, empréstimos e catálogo público.

---

## 🐳 Como rodar com Docker (Recomendado para qualquer computador)

Tudo o que você precisa em qualquer máquina é ter o **Docker** e o **Docker Compose** instalados (ex: Docker Desktop no Windows/Mac ou Docker Engine no Linux).

### 1. Clonar o repositório
```sh
git clone <url-do-repositorio>
cd telefonia
```

### 2. Configurar as variáveis de ambiente (opcional)
Copie o arquivo de exemplo caso queira customizar algo:
```sh
cp .env.example .env
```
*(Se não criar o `.env`, o `docker-compose.yml` já possui os padrões configurados e prontos para funcionar).*

### 3. Subir os contêineres
Execute:
```sh
docker compose up --build
```
ou em segundo plano (detached):
```sh
docker compose up -d --build
```

O contêiner irá automaticamente:
1. Subir o PostgreSQL na porta 5433 (ou 5432 interna na rede Docker).
2. Aguardar o banco estar pronto e saudável (`healthcheck`).
3. Executar as **migrações** (`drizzle-kit migrate`).
4. Executar o **seed** inicial com dados de exemplo (`db:seed`).
5. Iniciar a aplicação web TanStack Start / Nitro.

### 4. Acessar a aplicação
- **Aplicação Web:** [http://localhost:8080](http://localhost:8080)
- **Catálogo Público de Ramais:** [http://localhost:8080/consulta](http://localhost:8080/consulta)
- **Postgres (acesso externo host):** `localhost:5433` (Usuário: `telefonia`, Senha: `telefonia`, Banco: `telefonia`)

### 5. Parar a aplicação
```sh
docker compose down
```
Para apagar também os dados persistidos no volume do banco:
```sh
docker compose down -v
```

---

## 🔥 Desenvolvimento com hot reload (sem rebuild)

```sh
docker compose --profile dev up dev
```

Acesse [http://localhost:8081](http://localhost:8081). O código é montado no contêiner, então salvar um arquivo atualiza a página sem `--build`. Na primeira vez, popule o banco com `docker compose exec dev npm run db:seed`. Use `docker compose up --build` apenas para validar a versão de produção (porta 8080).

## 💻 Desenvolvimento Local (Sem Docker para a aplicação)

Caso queira rodar apenas o banco no Docker e o Node.js na sua máquina:

1. Suba apenas o banco:
   ```sh
   docker compose up -d db
   ```
2. Instale as dependências:
   ```sh
   npm install
   ```
3. Execute migrações e seed:
   ```sh
   npm run db:migrate
   npm run db:seed
   ```
4. Inicie o servidor em modo dev:
   ```sh
   npm run dev
   ```
