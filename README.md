# Telefonar — Protótipo de Gestão de Telefonia Municipal

Protótipo funcional interativo (**TanStack Start + React 19 + Drizzle ORM + PostgreSQL**) desenvolvido para a **Prefeitura Municipal de Montes Claros**, alinhado às decisões arquiteturais, modelagem de banco e regras de negócio do backend oficial **Telefonar** (Spring Boot).

---

## 🎯 Principais Recursos e Alinhamentos com o Backend Oficial

- **RBAC Dinâmico (`GrupoPermissao` × `Modulo` × `Acao`)**:
  - Matriz de permissões persistida em banco (`VISUALIZAR`, `GERENCIAR`, `EXCLUIR`) sobre os módulos do sistema, com menu lateral e ações filtrados em tempo real.
  - Personificação de usuários no menu superior para testar instantaneamente os perfis **Administrador**, **Gestor** e **Operador** (além de grupos customizados criados em `/grupos-permissao`).
- **Autenticação Híbrida (AD/LDAP e Local)**:
  - Contas vinculadas 1:1 a servidores (`/equipe`) com `login` único, `autenticacaoAd`, `credencialExpirada`, `tempoLimiteSessao` e ativação/inativação sem perda de histórico.
- **Inventário Normalizado e Regras de Domínio**:
  - **Marcas (`/marcas`)**: cadastro próprio tipado por `CELULAR` ou `APARELHO_FIXO` com unicidade `(nome, tipo)`.
  - **Fornecedores (`/fornecedores`)**: suporte a **CNPJ numérico e alfanumérico** (novo padrão RFB `[0-9A-Z]{12}[0-9]{2}`), telefone de suporte (8 dígitos `4003`, `0800`, 10–11 dígitos) e `ativo` booleano.
  - **Contratos (`/contratos`)**: cota obrigatória de aparelhos fixos (`>= 0`), situação derivada da vigência (`Vigente`, `A vencer`, `Vencido`, `Agendado`, `Inativo`) e **múltiplos anexos PDF (1:N)** na tabela centralizada `anexo` (limite de 10 MB por arquivo).
  - **Aparelhos Fixos (`/aparelhos`) e Celulares Móveis (`/celulares`)**: vínculo a `Marca`, contrato opcional em fixos, tecnologias (`A`, `APP`, `DIGITAL`, `HFA`, `R`, `SIP`, `V`), IP opcional em fixos, conservação em 5 níveis (`OTIMO`, `BOM`, `REGULAR`, `RUIM`, `PESSIMO`) e status operacional (`DISPONIVEL`, `EM_USO`, `EM_MANUTENCAO`, `COM_DEFEITO`).
  - **Chips de Operadora (`/chips`)**: ICCID (18–22 dígitos), IMSI (14–15 dígitos), BAN, `ativo` booleano e disponibilidade (`Disponível` / `Em Uso` / `Inativo`) derivada automaticamente de empréstimos em aberto.
  - **Ramais (`/ramais`) e Painel de Monitoramento (`/`)**: separação entre status cadastral (`ativo`) e status de rede SIP (`ONLINE`, `OFFLINE`, `NAO_VERIFICADO`) + `ultimaVerificacao`, credencial `senhaSip` sigilosa (`@NotAudited`) e filtros completos no painel.
  - **Setores (`/setores`)**: gerenciamento de setores e secretarias com sinalização de registro `editadoLocalmente` (proteção contra sobrescrita por sincronização externa).
  - **Empréstimos (`/emprestimos`)**: cessão parcial ou completa de celular e/ou chip, termo de responsabilidade via tabela `anexo` (1:1, máx. 10 MB) e pré-visualização oficial do termo em PDF.
  - **Dotações (`/dotacoes`)**, **Funcionários (`/funcionarios`)**, **Relatórios (`/relatorios/inventario` e `/relatorios/inatividade` com exportação CSV)** e **Catálogo Público de Ramais (`/consulta`)**.
- **Auditoria no Padrão Hibernate Envers (`/logs`)**:
  - Todas as tabelas principais carregam `version`, `created_by`, `created_at`, `updated_by` e `updated_at`, além da trilha `auditoria_revisao` com snapshots JSON que omitem automaticamente campos sigilosos (`senhaHash`, `senha`, `senhaSip`).

---

## 🐳 Como rodar com Docker (Recomendado)

Basta ter **Docker** e **Docker Compose** instalados.

### 1. Clonar o repositório
```sh
git clone <url-do-repositorio>
cd telefonia
```

### 2. Configurar variáveis de ambiente (opcional)
```sh
cp .env.example .env
```
*(Sem `.env`, o `docker-compose.yml` usa os valores padrão prontos para execução).*

### 3. Subir os contêineres
> **Importante ao atualizar de versões anteriores do protótipo:** execute `docker compose down -v` antes de subir novamente para recriar o volume do PostgreSQL com o novo schema alinhado ao Telefonar.

```sh
docker compose up --build
```
ou em segundo plano:
```sh
docker compose up -d --build
```

O contêiner executará automaticamente:
1. PostgreSQL na porta `5433` no host (`5432` na rede Docker).
2. Aguardo do `healthcheck` do banco.
3. Migrações Drizzle (`npm run db:migrate`).
4. Carga inicial idempotente (`npm run db:seed`) com grupos de permissão, usuários (AD e Local), fornecedores, contratos com múltiplos anexos, marcas, setores, equipamentos, ramais, empréstimos e revisões de auditoria.
5. Servidor web TanStack Start / Nitro.

### 4. Acessar a aplicação
- **Aplicação Web:** [http://localhost:8080](http://localhost:8080)
- **Catálogo Público de Ramais:** [http://localhost:8080/consulta](http://localhost:8080/consulta)
- **PostgreSQL (host):** `localhost:5433` (Usuário: `telefonia`, Senha: `telefonia`, Banco: `telefonia`)

### 5. Parar a aplicação
```sh
docker compose down
```
Para apagar também os dados persistidos no volume do banco:
```sh
docker compose down -v
```

---

## 🔥 Desenvolvimento com hot reload (Docker profile `dev`)

```sh
docker compose --profile dev up dev
```

Acesse [http://localhost:8081](http://localhost:8081). Na primeira execução, aplique as migrações e popule o banco com:
```sh
docker compose exec dev npm run db:migrate
docker compose exec dev npm run db:seed
```

---

## 💻 Desenvolvimento Local (Node.js no host + Postgres no Docker)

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
4. Inicie o servidor em modo de desenvolvimento:
   ```sh
   npm run dev
   ```

### Scripts úteis
- `npm test` — executa a suíte de testes unitários e de roteamento (Vitest).
- `npm run build` — regenera `src/routeTree.gen.ts` e compila o bundle de produção.
- `npm run db:studio` — abre o Drizzle Studio para inspecionar o PostgreSQL.
