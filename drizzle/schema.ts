import {
  bigint,
  boolean,
  date,
  index,
  integer,
  numeric,
  pgTable,
  primaryKey,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

// Column names are camelCase in TS and snake_case in the database (casing: "snake_case").
const id = () => bigint({ mode: "number" }).primaryKey().generatedAlwaysAsIdentity();
const fk = () => bigint({ mode: "number" });

export const fornecedor = pgTable("fornecedor", {
  id: id(),
  razaoSocial: varchar({ length: 255 }).notNull(),
  cnpj: varchar({ length: 18 }).notNull().unique(),
  email: varchar({ length: 255 }),
  telefone: varchar({ length: 30 }),
  urlSite: varchar({ length: 500 }),
  emailSuporte: varchar({ length: 255 }),
  telefoneSuporte: varchar({ length: 30 }),
  urlSiteSuporte: varchar({ length: 500 }),
  status: varchar({ length: 20 }).notNull().default("Ativo"), // Ativo | Inativo
  observacoes: text(),
});

export const contratoTelefonia = pgTable("contrato_telefonia", {
  id: id(),
  fornecedorId: fk()
    .notNull()
    .references(() => fornecedor.id),
  objetoContrato: varchar({ length: 500 }).notNull(),
  valorMensal: numeric({ precision: 12, scale: 2 }).notNull(),
  quantidadeAparelhosFixos: integer(),
  dataInicioVigencia: date().notNull(),
  dataFimVigencia: date().notNull(),
  metricasSla: text(),
  contratoPdf: varchar({ length: 500 }).notNull(),
  status: varchar({ length: 20 }).notNull(),
});

export const aparelhoFixo = pgTable("aparelho_fixo", {
  id: id(),
  fornecedorId: fk()
    .notNull()
    .references(() => fornecedor.id),
  contratoTelefoniaId: fk().references(() => contratoTelefonia.id),
  marca: varchar({ length: 100 }).notNull(),
  modelo: varchar({ length: 100 }).notNull(),
  tecnologia: varchar({ length: 100 }).notNull(),
  enderecoIp: varchar({ length: 45 }).unique(),
  localizacao: varchar({ length: 255 }),
  statusConservacao: varchar({ length: 30 }).notNull(),
  statusOperacional: varchar({ length: 30 }).notNull(), // Disponível | Em Uso | Em Manutenção | Inativo
  observacoes: text(),
});

export const dotacao = pgTable("dotacao", {
  id: id(),
  nome: varchar({ length: 255 }).notNull().unique(),
  finalidade: varchar({ length: 500 }),
  secretariaResponsavel: varchar({ length: 255 }).notNull(),
});

export const setor = pgTable("setor", {
  id: id(),
  nome: varchar({ length: 255 }).notNull(),
  secretaria: varchar({ length: 255 }).notNull(),
  editadoLocalmente: boolean().notNull().default(false),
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
  numero: varchar({ length: 30 }).notNull().unique(),
  senhaSip: varchar({ length: 255 }),
  ehVirtual: boolean().notNull(),
  falhasConsecutivas: integer().notNull().default(0),
  status: varchar({ length: 20 }).notNull(), // Ativo | Inativo
  observacoes: text(),
});

export const registroInatividade = pgTable(
  "registro_inatividade",
  {
    id: id(),
    ramalId: fk()
      .notNull()
      .references(() => ramal.id),
    dataHoraInicio: timestamp().notNull(),
    dataHoraFim: timestamp(), // NULL while the incident is open
    observacoes: text(),
  },
  (t) => [index("registro_inatividade_ramal_idx").on(t.ramalId)],
);

export const funcionario = pgTable("funcionario", {
  id: id(),
  setorId: fk()
    .notNull()
    .references(() => setor.id),
  matricula: varchar({ length: 30 }).notNull().unique(),
  nomeCompleto: varchar({ length: 255 }).notNull(),
  cpf: varchar({ length: 14 }).notNull().unique(),
  email: varchar({ length: 255 }),
  ramalContato: varchar({ length: 30 }),
  status: varchar({ length: 20 }).notNull(), // Ativo | Inativo
});

export const celularMovel = pgTable("celular_movel", {
  id: id(),
  imei: varchar({ length: 20 }).notNull().unique(),
  marca: varchar({ length: 100 }).notNull(),
  modelo: varchar({ length: 100 }).notNull(),
  dataAquisicao: date(),
  statusConservacao: varchar({ length: 30 }).notNull(),
  statusOperacional: varchar({ length: 30 }).notNull(), // Disponível | Emprestado | Em Manutenção | Inativo
  observacoes: text(),
});

export const chipOperadora = pgTable("chip_operadora", {
  id: id(),
  fornecedorId: fk()
    .notNull()
    .references(() => fornecedor.id),
  contratoTelefoniaId: fk().references(() => contratoTelefonia.id),
  numero: varchar({ length: 30 }).notNull().unique(),
  iccid: varchar({ length: 25 }).notNull().unique(),
  imsi: varchar({ length: 30 }).notNull().unique(),
  ban: varchar({ length: 50 }),
  dataAtivacao: date(),
  planoDados: varchar({ length: 255 }),
  franquiaVoz: varchar({ length: 255 }),
  cicloFaturamentoInicio: date(),
  cicloFaturamentoFim: date(),
  status: varchar({ length: 20 }).notNull(), // Ativo | Disponível | Bloqueado | Cancelado
  observacoes: text(),
});

export const usuario = pgTable("usuario", {
  id: id(),
  funcionarioId: fk()
    .notNull()
    .unique()
    .references(() => funcionario.id),
  senhaHash: varchar({ length: 255 }).notNull(),
  perfilAcesso: varchar({ length: 20 }).notNull(), // Administrador | Gestor | Operador
  status: varchar({ length: 20 }).notNull(), // Ativo | Inativo
});

export const emprestimo = pgTable("emprestimo", {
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
  conservacaoEntrega: varchar({ length: 30 }),
  conservacaoDevolucao: varchar({ length: 30 }),
  termoResponsabilidadePdf: varchar({ length: 500 }).notNull(),
  observacoes: text(),
});

export const permissaoModulo = pgTable("permissao_modulo", {
  id: id(),
  nomeModulo: varchar({ length: 100 }).notNull(),
  visualizar: boolean().notNull(),
  gerenciar: boolean().notNull(),
});

export const usuarioPermissao = pgTable(
  "usuario_permissao",
  {
    usuarioId: fk()
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    permissaoModuloId: fk()
      .notNull()
      .references(() => permissaoModulo.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.usuarioId, t.permissaoModuloId] })],
);

export const logSistema = pgTable(
  "log_sistema",
  {
    id: id(),
    usuarioId: fk().references(() => usuario.id), // NULL for network engine / CRON
    dataHora: timestamp().notNull().defaultNow(),
    origem: varchar({ length: 50 }).notNull(), // Web | Motor de Rede | Sincronização API
    acaoRealizada: varchar({ length: 100 }).notNull(),
    moduloAfetado: varchar({ length: 100 }).notNull(),
    detalhes: text(),
  },
  (t) => [index("log_sistema_data_hora_idx").on(t.dataHora)],
);
