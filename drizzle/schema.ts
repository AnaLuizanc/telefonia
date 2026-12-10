import { sql } from "drizzle-orm";
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

// Column names are camelCase in TS and snake_case in the database (casing: "snake_case").
const id = () => bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity();
const fk = () => bigint({ mode: "number" });

const auditCols = () => ({
  version: integer().notNull().default(0),
  createdBy: varchar({ length: 60 }),
  createdAt: timestamp().defaultNow(),
  updatedBy: varchar({ length: 60 }),
  updatedAt: timestamp().defaultNow(),
});

export const fornecedor = pgTable("fornecedor", {
  id: id(),
  razaoSocial: varchar({ length: 150 }).notNull(),
  cnpj: varchar({ length: 14 }).notNull().unique(),
  email: varchar({ length: 100 }).notNull(),
  telefone: varchar({ length: 11 }),
  urlSite: varchar({ length: 150 }),
  emailSuporte: varchar({ length: 100 }),
  telefoneSuporte: varchar({ length: 11 }),
  urlSiteSuporte: varchar({ length: 150 }),
  ativo: boolean().notNull().default(true),
  observacoes: text(),
  ...auditCols(),
});

export const contratoTelefonia = pgTable("contrato_telefonia", {
  id: id(),
  fornecedorId: fk()
    .notNull()
    .references(() => fornecedor.id),
  objetoContrato: varchar({ length: 200 }).notNull(),
  valorMensal: numeric({ precision: 12, scale: 2 }).notNull(),
  quantidadeAparelhosFixos: integer().notNull().default(0),
  dataInicioVigencia: date().notNull(),
  dataFimVigencia: date().notNull(),
  metricasSla: text(),
  ativo: boolean().notNull().default(true),
  ...auditCols(),
});

export const marca = pgTable(
  "marca",
  {
    id: id(),
    nome: varchar({ length: 60 }).notNull(),
    tipo: varchar({ length: 30 }).notNull(), // CELULAR | APARELHO_FIXO
    ...auditCols(),
  },
  (t) => [unique("uk_marcas_nome_tipo").on(t.nome, t.tipo)],
);

export const aparelhoFixo = pgTable("aparelho_fixo", {
  id: id(),
  fornecedorId: fk()
    .notNull()
    .references(() => fornecedor.id),
  contratoTelefoniaId: fk().references(() => contratoTelefonia.id),
  marcaId: fk()
    .notNull()
    .references(() => marca.id),
  modelo: varchar({ length: 60 }).notNull(),
  tecnologia: varchar({ length: 10 }).notNull(), // A | APP | DIGITAL | HFA | R | SIP | V
  enderecoIp: varchar({ length: 45 }).unique(),
  localizacao: varchar({ length: 150 }).notNull(),
  statusConservacao: varchar({ length: 15 }).notNull(), // OTIMO | BOM | REGULAR | RUIM | PESSIMO
  statusOperacional: varchar({ length: 30 }).notNull(), // DISPONIVEL | EM_USO | EM_MANUTENCAO | COM_DEFEITO
  observacoes: text(),
  ...auditCols(),
});

export const dotacao = pgTable("dotacao", {
  id: id(),
  nome: varchar({ length: 100 }).notNull().unique(),
  finalidade: varchar({ length: 200 }),
  secretariaResponsavel: varchar({ length: 100 }).notNull(),
  ...auditCols(),
});

export const setor = pgTable("setor", {
  id: id(),
  nome: varchar({ length: 100 }).notNull(),
  secretaria: varchar({ length: 100 }).notNull(),
  editadoLocalmente: boolean().notNull().default(false),
  ...auditCols(),
});

export const ramal = pgTable("ramal", {
  id: id(),
  aparelhoFixoId: fk()
    .unique()
    .references(() => aparelhoFixo.id),
  dotacaoId: fk()
    .notNull()
    .references(() => dotacao.id),
  setorId: fk()
    .notNull()
    .references(() => setor.id),
  numero: varchar({ length: 11 }).notNull().unique(),
  senhaSip: varchar({ length: 100 }),
  ehVirtual: boolean().notNull(),
  ativo: boolean().notNull().default(true),
  falhasConsecutivas: integer().notNull().default(0),
  statusMonitoramento: varchar({ length: 20 }).notNull().default("NAO_VERIFICADO"), // ONLINE | OFFLINE | NAO_VERIFICADO
  ultimaVerificacao: timestamp(),
  observacoes: text(),
  ...auditCols(),
});

export const registroInatividade = pgTable(
  "registro_inatividade",
  {
    id: id(),
    ramalId: fk()
      .notNull()
      .references(() => ramal.id),
    dataHoraInicio: timestamp().notNull(),
    dataHoraFim: timestamp(), // NULL enquanto o incidente estiver aberto
    observacoes: text(),
  },
  (t) => [index("registro_inatividade_ramal_idx").on(t.ramalId)],
);

export const funcionario = pgTable("funcionario", {
  id: id(),
  setorId: fk()
    .notNull()
    .references(() => setor.id),
  matricula: varchar({ length: 20 }).notNull().unique(),
  nomeCompleto: varchar({ length: 150 }).notNull(),
  cpf: varchar({ length: 11 }).notNull().unique(),
  email: varchar({ length: 100 }),
  ramalContato: varchar({ length: 20 }),
  ativo: boolean().notNull().default(true),
  ...auditCols(),
});

export const celularMovel = pgTable("celular_movel", {
  id: id(),
  imei: varchar({ length: 15 }).notNull().unique(),
  marcaId: fk()
    .notNull()
    .references(() => marca.id),
  modelo: varchar({ length: 60 }).notNull(),
  dataAquisicao: date(),
  statusConservacao: varchar({ length: 15 }).notNull(), // OTIMO | BOM | REGULAR | RUIM | PESSIMO
  statusOperacional: varchar({ length: 30 }).notNull(), // DISPONIVEL | EM_USO | EM_MANUTENCAO | COM_DEFEITO
  observacoes: text(),
  ...auditCols(),
});

export const chipOperadora = pgTable("chip_operadora", {
  id: id(),
  fornecedorId: fk()
    .notNull()
    .references(() => fornecedor.id),
  contratoTelefoniaId: fk().references(() => contratoTelefonia.id),
  numero: varchar({ length: 11 }).notNull().unique(),
  iccid: varchar({ length: 22 }).notNull().unique(),
  imsi: varchar({ length: 15 }).notNull().unique(),
  ban: varchar({ length: 30 }),
  dataAtivacao: date(),
  planoDados: varchar({ length: 100 }),
  franquiaVoz: varchar({ length: 100 }),
  cicloFaturamentoInicio: date(),
  cicloFaturamentoFim: date(),
  ativo: boolean().notNull().default(true),
  observacoes: text(),
  ...auditCols(),
});

export const grupoPermissao = pgTable("grupo_permissao", {
  id: id(),
  nome: varchar({ length: 60 }).notNull().unique(),
  ...auditCols(),
});

export const grupoPermissaoPermissao = pgTable(
  "grupo_permissao_permissao",
  {
    grupoPermissaoId: fk()
      .notNull()
      .references(() => grupoPermissao.id, { onDelete: "cascade" }),
    modulo: varchar({ length: 30 }).notNull(),
    acao: varchar({ length: 20 }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.grupoPermissaoId, t.modulo, t.acao] })],
);

export const usuario = pgTable("usuario", {
  id: id(),
  funcionarioId: fk()
    .notNull()
    .unique()
    .references(() => funcionario.id),
  grupoPermissaoId: fk()
    .notNull()
    .references(() => grupoPermissao.id),
  login: varchar({ length: 60 }).notNull().unique(),
  senhaHash: varchar({ length: 255 }), // Nulo para usuários autenticados via AD
  autenticacaoAd: boolean().notNull().default(false),
  ativo: boolean().notNull().default(true),
  credencialExpirada: date().notNull(),
  tempoLimiteSessao: bigint({ mode: "number" }).notNull().default(1800),
  ...auditCols(),
});

export const emprestimo = pgTable(
  "emprestimo",
  {
    id: id(),
    funcionarioId: fk()
      .notNull()
      .references(() => funcionario.id),
    usuarioId: fk()
      .notNull()
      .references(() => usuario.id),
    celularMovelId: fk().references(() => celularMovel.id),
    chipOperadoraId: fk().references(() => chipOperadora.id),
    dataEntrega: date().notNull(),
    dataDevolucaoPrevista: date(),
    dataDevolucaoCelular: date(),
    dataDevolucaoChip: date(),
    conservacaoEntrega: varchar({ length: 15 }),
    conservacaoDevolucao: varchar({ length: 15 }),
    observacoes: text(),
    ...auditCols(),
  },
  (t) => [
    check(
      "ck_emprestimos_celular_ou_chip",
      sql`${t.celularMovelId} IS NOT NULL OR ${t.chipOperadoraId} IS NOT NULL`,
    ),
    uniqueIndex("uk_emprestimos_celular_ativo")
      .on(t.celularMovelId)
      .where(sql`${t.celularMovelId} IS NOT NULL AND ${t.dataDevolucaoCelular} IS NULL`),
    uniqueIndex("uk_emprestimos_chip_ativo")
      .on(t.chipOperadoraId)
      .where(sql`${t.chipOperadoraId} IS NOT NULL AND ${t.dataDevolucaoChip} IS NULL`),
  ],
);

export const anexo = pgTable(
  "anexo",
  {
    id: id(),
    contratoTelefoniaId: fk().references(() => contratoTelefonia.id, { onDelete: "cascade" }),
    emprestimoId: fk()
      .unique()
      .references(() => emprestimo.id, { onDelete: "cascade" }),
    nome: varchar({ length: 255 }),
    caminhoAnexo: varchar({ length: 255 }).notNull(),
    tamanho: bigint({ mode: "number" }).notNull().default(0),
    tipoAnexo: varchar({ length: 30 }).notNull(), // CONTRATO | TERMO_RESPONSABILIDADE
    ...auditCols(),
  },
  (t) => [
    check(
      "ck_anexos_vinculo_unico",
      sql`num_nonnulls(${t.contratoTelefoniaId}, ${t.emprestimoId}) = 1`,
    ),
  ],
);

/**
 * Trilha de revisões no padrão Hibernate Envers (revinfo + *_aud) para o protótipo.
 * Campos sensíveis (@NotAudited no telefonar: senhaHash, senhaSip) nunca entram no snapshot.
 */
export const auditoriaRevisao = pgTable(
  "auditoria_revisao",
  {
    id: id(),
    entidade: varchar({ length: 60 }).notNull(),
    entidadeId: bigint({ mode: "number" }).notNull(),
    operacao: varchar({ length: 20 }).notNull(), // CRIACAO | ALTERACAO | EXCLUSAO
    usuarioLogin: varchar({ length: 60 }).notNull(),
    usuarioNome: varchar({ length: 150 }),
    dataHora: timestamp().notNull().defaultNow(),
    resumo: text(),
    dadosJson: text(),
  },
  (t) => [index("auditoria_revisao_data_hora_idx").on(t.dataHora)],
);
