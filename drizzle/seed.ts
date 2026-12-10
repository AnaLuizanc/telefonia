// Popula o banco com os dados de demonstração alinhados ao domínio do projeto Telefonar.
// Uso: npm run db:seed   (idempotente: limpa as tabelas antes de inserir)
import { randomBytes, scryptSync } from "node:crypto";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";
import * as s from "./schema.ts";

const url =
  process.env["DATABASE_URL"] ?? "postgres://telefonia:telefonia@localhost:5433/telefonia";
const client = postgres(url, { max: 1 });
const db = drizzle(client, { schema: s, casing: "snake_case" });

const now = Date.now();
const ago = (min: number) => new Date(now - min * 60_000);
const at = (iso: string) => new Date(`${iso}Z`);

function hash(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}

await db.execute(sql`TRUNCATE TABLE
  auditoria_revisao, anexo, emprestimo, usuario, grupo_permissao_permissao, grupo_permissao,
  chip_operadora, celular_movel, funcionario, registro_inatividade, ramal, setor, dotacao,
  aparelho_fixo, marca, contrato_telefonia, fornecedor
  RESTART IDENTITY CASCADE`);

const auditAdmin = {
  version: 0,
  createdBy: "paulo.ribeiro",
  updatedBy: "paulo.ribeiro",
};

// ---------- Grupos de Permissão e Matriz (Módulo × Ação) ----------
const TODOS_MODULOS = [
  "MONITORAMENTO",
  "FORNECEDORES",
  "MARCAS",
  "APARELHOS_FIXOS",
  "CELULARES",
  "CHIPS",
  "RAMAIS",
  "SETORES",
  "FUNCIONARIOS",
  "DOTACOES",
  "EMPRESTIMOS",
  "CONTRATOS",
  "RELATORIOS",
  "USUARIOS",
  "GRUPOS_PERMISSAO",
  "AUDITORIA",
] as const;

const TODAS_ACOES = ["VISUALIZAR", "GERENCIAR", "EXCLUIR"] as const;

const MODULOS_OPERADOR = [
  "FORNECEDORES",
  "MARCAS",
  "APARELHOS_FIXOS",
  "CELULARES",
  "CHIPS",
  "RAMAIS",
  "SETORES",
  "FUNCIONARIOS",
  "DOTACOES",
  "EMPRESTIMOS",
] as const;

const [grpAdmin, grpGestor, grpOperador] = await db
  .insert(s.grupoPermissao)
  .values([
    { nome: "Administrador", ...auditAdmin },
    { nome: "Gestor", ...auditAdmin },
    { nome: "Operador", ...auditAdmin },
  ])
  .returning();

const permsToInsert: { grupoPermissaoId: number; modulo: string; acao: string }[] = [];

// Administrador: acesso total a todos os módulos e ações
for (const modulo of TODOS_MODULOS) {
  for (const acao of TODAS_ACOES) {
    permsToInsert.push({ grupoPermissaoId: grpAdmin.id, modulo, acao });
  }
}

// Gestor: gestão operacional, contratos, monitoramento, relatórios, usuários (sem alterar grupos nem excluir usuários)
for (const modulo of TODOS_MODULOS) {
  if (modulo === "AUDITORIA") {
    permsToInsert.push({ grupoPermissaoId: grpGestor.id, modulo, acao: "VISUALIZAR" });
  } else if (modulo === "GRUPOS_PERMISSAO") {
    permsToInsert.push({ grupoPermissaoId: grpGestor.id, modulo, acao: "VISUALIZAR" });
  } else if (modulo === "USUARIOS") {
    permsToInsert.push({ grupoPermissaoId: grpGestor.id, modulo, acao: "VISUALIZAR" });
    permsToInsert.push({ grupoPermissaoId: grpGestor.id, modulo, acao: "GERENCIAR" });
  } else {
    for (const acao of TODAS_ACOES) {
      permsToInsert.push({ grupoPermissaoId: grpGestor.id, modulo, acao });
    }
  }
}

// Operador: visualização e gerenciamento nos módulos de inventário e logística
for (const modulo of MODULOS_OPERADOR) {
  permsToInsert.push({ grupoPermissaoId: grpOperador.id, modulo, acao: "VISUALIZAR" });
  permsToInsert.push({ grupoPermissaoId: grpOperador.id, modulo, acao: "GERENCIAR" });
}

await db.insert(s.grupoPermissaoPermissao).values(permsToInsert);

// ---------- Fornecedores (CNPJ sem pontuação, suporte a alfanumérico) ----------
const [vivo, claro, oi, intelbras, tecnovoz] = await db
  .insert(s.fornecedor)
  .values([
    {
      razaoSocial: "Telefônica Brasil S.A. (Vivo)",
      cnpj: "02558157000162",
      email: "contato@vivo.com.br",
      telefone: "1130000001",
      urlSite: "https://www.vivo.com.br/empresas",
      emailSuporte: "suporte.gov@vivo.com.br",
      telefoneSuporte: "08007709800",
      urlSiteSuporte: "https://meu.vivo.com.br",
      ativo: true,
      observacoes: "Operadora principal de linhas móveis corporativas.",
      ...auditAdmin,
    },
    {
      razaoSocial: "Claro S.A.",
      cnpj: "40432544000147",
      email: "empresas@claro.com.br",
      telefone: "1130000002",
      urlSite: "https://www.claro.com.br/empresas",
      emailSuporte: "atendimento.governo@claro.com.br",
      telefoneSuporte: "08007210027",
      ativo: true,
      observacoes: "Operadora secundária de dados e voz móvel.",
      ...auditAdmin,
    },
    {
      razaoSocial: "Oi S.A.",
      cnpj: "33000118000179",
      email: "governo@oi.com.br",
      telefone: "2130000003",
      ativo: false,
      observacoes: "Contrato legado encerrado.",
      ...auditAdmin,
    },
    {
      razaoSocial: "Intelbras S.A.",
      cnpj: "82901000000127",
      email: "vendas@intelbras.com.br",
      telefone: "4830000004",
      urlSite: "https://www.intelbras.com",
      emailSuporte: "suporte@intelbras.com.br",
      telefoneSuporte: "40030004",
      ativo: true,
      ...auditAdmin,
    },
    {
      razaoSocial: "TecnoVoz Comércio de Telefonia Ltda",
      cnpj: "12AB5678000190",
      email: "comercial@tecnovoz.com.br",
      telefone: "3830000005",
      emailSuporte: "noc@tecnovoz.com.br",
      telefoneSuporte: "3832110005",
      ativo: true,
      observacoes: "Fornecedor de telefones IP e locação PABX (exemplo com CNPJ alfanumérico).",
      ...auditAdmin,
    },
  ])
  .returning();

// ---------- Contratos de Telefonia ----------
const [ctVivo, ctClaro, ctOi, ctIntelbras] = await db
  .insert(s.contratoTelefonia)
  .values([
    {
      fornecedorId: vivo.id,
      objetoContrato: "Telefonia móvel corporativa (voz e dados 4G/5G)",
      valorMensal: "184000.00",
      quantidadeAparelhosFixos: 0,
      dataInicioVigencia: "2023-01-01",
      dataFimVigencia: "2027-06-30",
      metricasSla: "Disponibilidade mínima de 99,5% e reposição de SIM card em até 48h úteis.",
      ativo: true,
      ...auditAdmin,
    },
    {
      fornecedorId: claro.id,
      objetoContrato: "Fornecimento de linhas móveis e pacotes de dados",
      valorMensal: "96500.00",
      quantidadeAparelhosFixos: 0,
      dataInicioVigencia: "2023-01-15",
      dataFimVigencia: "2027-01-15",
      metricasSla: "Atendimento prioritário de incidentes em até 4 horas.",
      ativo: true,
      ...auditAdmin,
    },
    {
      fornecedorId: oi.id,
      objetoContrato: "Telefonia fixa comutada (STFC) — contrato encerrado",
      valorMensal: "72000.00",
      quantidadeAparelhosFixos: 40,
      dataInicioVigencia: "2021-01-01",
      dataFimVigencia: "2024-12-31",
      metricasSla: "Reparo de tronco E1 em até 8 horas.",
      ativo: false,
      ...auditAdmin,
    },
    {
      fornecedorId: intelbras.id,
      objetoContrato: "Locação e manutenção de aparelhos telefônicos IP",
      valorMensal: "58300.00",
      quantidadeAparelhosFixos: 120,
      dataInicioVigencia: "2024-08-16",
      dataFimVigencia: "2027-08-15",
      metricasSla: "Glosa proporcional para ramais offline por mais de 10 dias acumulados no mês.",
      ativo: true,
      ...auditAdmin,
    },
  ])
  .returning();

// ---------- Anexos de Contratos (1:N) ----------
await db.insert(s.anexo).values([
  {
    contratoTelefoniaId: ctVivo.id,
    nome: "Contrato_012_2023_Vivo.pdf",
    caminhoAnexo: "anexos/contratos/012-2023-vivo.pdf",
    tamanho: 1_842_120,
    tipoAnexo: "CONTRATO",
    ...auditAdmin,
  },
  {
    contratoTelefoniaId: ctVivo.id,
    nome: "1o_Termo_Aditivo_012_2023_Prorrogacao.pdf",
    caminhoAnexo: "anexos/contratos/012-2023-aditivo-01.pdf",
    tamanho: 524_800,
    tipoAnexo: "CONTRATO",
    ...auditAdmin,
  },
  {
    contratoTelefoniaId: ctClaro.id,
    nome: "Contrato_045_2022_Claro.pdf",
    caminhoAnexo: "anexos/contratos/045-2022-claro.pdf",
    tamanho: 1_120_400,
    tipoAnexo: "CONTRATO",
    ...auditAdmin,
  },
  {
    contratoTelefoniaId: ctOi.id,
    nome: "Contrato_003_2021_Oi_Encerrado.pdf",
    caminhoAnexo: "anexos/contratos/003-2021-oi.pdf",
    tamanho: 980_000,
    tipoAnexo: "CONTRATO",
    ...auditAdmin,
  },
  {
    contratoTelefoniaId: ctIntelbras.id,
    nome: "Contrato_028_2024_Intelbras.pdf",
    caminhoAnexo: "anexos/contratos/028-2024-intelbras.pdf",
    tamanho: 2_315_900,
    tipoAnexo: "CONTRATO",
    ...auditAdmin,
  },
]);

// ---------- Marcas (normalizadas por TipoMarca) ----------
const marcasRows = await db
  .insert(s.marca)
  .values([
    { nome: "Yealink", tipo: "APARELHO_FIXO", ...auditAdmin },
    { nome: "Grandstream", tipo: "APARELHO_FIXO", ...auditAdmin },
    { nome: "Intelbras", tipo: "APARELHO_FIXO", ...auditAdmin },
    { nome: "Cisco", tipo: "APARELHO_FIXO", ...auditAdmin },
    { nome: "Samsung", tipo: "CELULAR", ...auditAdmin },
    { nome: "Motorola", tipo: "CELULAR", ...auditAdmin },
    { nome: "Xiaomi", tipo: "CELULAR", ...auditAdmin },
    { nome: "Apple", tipo: "CELULAR", ...auditAdmin },
  ])
  .returning();

const marcaFixo = Object.fromEntries(
  marcasRows.filter((m) => m.tipo === "APARELHO_FIXO").map((m) => [m.nome, m.id]),
) as Record<string, number>;

const marcaCel = Object.fromEntries(
  marcasRows.filter((m) => m.tipo === "CELULAR").map((m) => [m.nome, m.id]),
) as Record<string, number>;

// ---------- Setores e Dotações ----------
const setorRows = await db
  .insert(s.setor)
  .values([
    { nome: "Gabinete do Prefeito", secretaria: "Gabinete", editadoLocalmente: true, ...auditAdmin },
    { nome: "Fazenda · Tributação", secretaria: "Fazenda", editadoLocalmente: false, ...auditAdmin },
    { nome: "Saúde · UBS Centro", secretaria: "Saúde", editadoLocalmente: true, ...auditAdmin },
    { nome: "Educação · EMEF Jardim", secretaria: "Educação", editadoLocalmente: false, ...auditAdmin },
    { nome: "Administração · Compras", secretaria: "Administração", editadoLocalmente: false, ...auditAdmin },
    { nome: "Administração · RH", secretaria: "Administração", editadoLocalmente: false, ...auditAdmin },
    { nome: "Administração · Protocolo", secretaria: "Administração", editadoLocalmente: false, ...auditAdmin },
    { nome: "Saúde · Vigilância", secretaria: "Saúde", editadoLocalmente: false, ...auditAdmin },
    { nome: "Obras · Almoxarifado", secretaria: "Obras", editadoLocalmente: false, ...auditAdmin },
    { nome: "Educação · Secretaria", secretaria: "Educação", editadoLocalmente: false, ...auditAdmin },
    { nome: "Administração · TI", secretaria: "Administração", editadoLocalmente: true, ...auditAdmin },
  ])
  .returning();
const setor = Object.fromEntries(setorRows.map((r) => [r.nome, r.id])) as Record<string, number>;

const dotRows = await db
  .insert(s.dotacao)
  .values([
    { nome: "02.01.04.122", finalidade: "Administração Geral", secretariaResponsavel: "Gabinete do Prefeito", ...auditAdmin },
    { nome: "05.01.04.123", finalidade: "Administração Financeira", secretariaResponsavel: "Secretaria de Fazenda", ...auditAdmin },
    { nome: "10.01.10.301", finalidade: "Atenção Básica", secretariaResponsavel: "Secretaria de Saúde", ...auditAdmin },
    { nome: "12.01.12.361", finalidade: "Ensino Fundamental", secretariaResponsavel: "Secretaria de Educação", ...auditAdmin },
    { nome: "04.01.04.122", finalidade: "Administração Geral", secretariaResponsavel: "Secretaria de Administração", ...auditAdmin },
    { nome: "04.02.04.122", finalidade: "Compras e Licitações", secretariaResponsavel: "Secretaria de Administração", ...auditAdmin },
    { nome: "15.01.15.451", finalidade: "Infraestrutura Urbana", secretariaResponsavel: "Secretaria de Obras", ...auditAdmin },
  ])
  .returning();
const dot = Object.fromEntries(dotRows.map((r) => [r.nome, r.id])) as Record<string, number>;

// ---------- Aparelhos Fixos ----------
const ap = (
  marcaNome: string,
  modelo: string,
  ip: string | null,
  local: string,
  op: "DISPONIVEL" | "EM_USO" | "EM_MANUTENCAO" | "COM_DEFEITO",
  forn: number,
  ct?: number,
  tec: "A" | "APP" | "DIGITAL" | "HFA" | "R" | "SIP" | "V" = "SIP",
  cons: "OTIMO" | "BOM" | "REGULAR" | "RUIM" | "PESSIMO" = "BOM",
) => ({
  fornecedorId: forn,
  contratoTelefoniaId: ct ?? null,
  marcaId: marcaFixo[marcaNome],
  modelo,
  tecnologia: tec,
  enderecoIp: ip,
  localizacao: local,
  statusConservacao: cons,
  statusOperacional: op,
  ...auditAdmin,
});

const aparelhos = await db
  .insert(s.aparelhoFixo)
  .values([
    ap("Yealink", "T31P", "10.10.0.1", "Gabinete, Recepção", "EM_USO", tecnovoz.id, undefined, "SIP", "OTIMO"),
    ap("Grandstream", "GXP1610", "10.10.2.102", "Fazenda, Tributação", "EM_USO", tecnovoz.id, undefined, "SIP", "BOM"),
    ap("Yealink", "T31P", "10.12.4.41", "UBS Centro, Triagem", "EM_USO", tecnovoz.id, undefined, "SIP", "BOM"),
    ap("Intelbras", "TIP 125", "10.14.3.5", "Compras, Sala 1", "EM_USO", intelbras.id, ctIntelbras.id, "SIP", "OTIMO"),
    ap("Intelbras", "TIP 125", "10.14.3.8", "Compras, Sala 3", "DISPONIVEL", intelbras.id, ctIntelbras.id, "SIP", "OTIMO"),
    ap("Grandstream", "GXP1610", "10.12.4.60", "UBS Centro, Recepção", "EM_MANUTENCAO", tecnovoz.id, undefined, "SIP", "REGULAR"),
    ap("Yealink", "T31P", "10.12.4.45", "UBS Centro, Enfermaria", "EM_USO", tecnovoz.id, undefined, "SIP", "BOM"),
    ap("Grandstream", "GXP1610", "10.10.2.107", "Fazenda, Fiscalização", "EM_USO", tecnovoz.id, undefined, "SIP", "BOM"),
    ap("Yealink", "T31P", "10.12.8.10", "Vigilância, Sala 1", "EM_USO", tecnovoz.id, undefined, "SIP", "BOM"),
    ap("Yealink", "T31P", "10.15.1.3", "Obras, Almoxarifado", "EM_USO", tecnovoz.id, undefined, "SIP", "REGULAR"),
    ap("Intelbras", "TIP 125", "10.13.1.20", "Educação, Secretaria", "EM_USO", intelbras.id, ctIntelbras.id, "HFA", "BOM"),
    ap("Yealink", "T31P", "10.12.8.7", "Vigilância, Sala 2", "EM_USO", tecnovoz.id, undefined, "SIP", "BOM"),
    ap("Intelbras", "Pleno Analógico", null, "Administração, Guarita", "DISPONIVEL", intelbras.id, ctIntelbras.id, "A", "REGULAR"),
    ap("Cisco", "SPA303", "10.14.9.99", "TI, Bancada de Triagem", "COM_DEFEITO", tecnovoz.id, undefined, "DIGITAL", "RUIM"),
  ])
  .returning();

const apId = Object.fromEntries(
  aparelhos.filter((a) => a.enderecoIp).map((a) => [a.enderecoIp!, a.id]),
) as Record<string, number>;

// ---------- Ramais (ativo separado de statusMonitoramento) ----------
type R = {
  n: string;
  setor: string;
  dot: string;
  ip?: string;
  ativo: boolean;
  mon: "ONLINE" | "OFFLINE" | "NAO_VERIFICADO";
  falhas: number;
  verifMinAtras?: number;
};

const ramaisDef: R[] = [
  { n: "1001", setor: "Gabinete do Prefeito", dot: "02.01.04.122", ip: "10.10.0.1", ativo: true, mon: "ONLINE", falhas: 0, verifMinAtras: 1 },
  { n: "1502", setor: "Fazenda · Tributação", dot: "05.01.04.123", ip: "10.10.2.102", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "1507", setor: "Fazenda · Tributação", dot: "05.01.04.123", ip: "10.10.2.107", ativo: true, mon: "OFFLINE", falhas: 2, verifMinAtras: 1 },
  { n: "2041", setor: "Saúde · UBS Centro", dot: "10.01.10.301", ip: "10.12.4.41", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "2045", setor: "Saúde · UBS Centro", dot: "10.01.10.301", ip: "10.12.4.45", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "2207", setor: "Saúde · Vigilância", dot: "10.01.10.301", ip: "10.12.8.7", ativo: true, mon: "ONLINE", falhas: 0, verifMinAtras: 1 },
  { n: "2210", setor: "Saúde · Vigilância", dot: "10.01.10.301", ip: "10.12.8.10", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "3020", setor: "Educação · Secretaria", dot: "12.01.12.361", ip: "10.13.1.20", ativo: true, mon: "ONLINE", falhas: 0, verifMinAtras: 1 },
  { n: "3110", setor: "Educação · EMEF Jardim", dot: "12.01.12.361", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "4200", setor: "Administração · RH", dot: "04.01.04.122", ativo: true, mon: "ONLINE", falhas: 0, verifMinAtras: 1 },
  { n: "4201", setor: "Administração · Protocolo", dot: "04.01.04.122", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "4305", setor: "Administração · Compras", dot: "04.02.04.122", ip: "10.14.3.5", ativo: true, mon: "ONLINE", falhas: 0, verifMinAtras: 1 },
  { n: "4399", setor: "Administração · TI", dot: "04.01.04.122", ativo: true, mon: "NAO_VERIFICADO", falhas: 0 },
  { n: "5003", setor: "Obras · Almoxarifado", dot: "15.01.15.451", ip: "10.15.1.3", ativo: true, mon: "OFFLINE", falhas: 3, verifMinAtras: 1 },
  { n: "5090", setor: "Obras · Almoxarifado", dot: "15.01.15.451", ativo: false, mon: "NAO_VERIFICADO", falhas: 0 },
];

const ramais = await db
  .insert(s.ramal)
  .values(
    ramaisDef.map((r) => ({
      aparelhoFixoId: r.ip ? apId[r.ip] : null,
      dotacaoId: dot[r.dot],
      setorId: setor[r.setor],
      numero: r.n,
      senhaSip: r.ip ? null : `Sip@Mmc#${r.n}`,
      ehVirtual: !r.ip,
      ativo: r.ativo,
      falhasConsecutivas: r.falhas,
      statusMonitoramento: r.mon,
      ultimaVerificacao: r.verifMinAtras !== undefined ? ago(r.verifMinAtras) : null,
      ...auditAdmin,
    })),
  )
  .returning();
const ramalId = Object.fromEntries(ramais.map((r) => [r.numero, r.id])) as Record<string, number>;

// ---------- Registros de inatividade ----------
const min = (d: number, h: number, m: number) => d * 1440 + h * 60 + m;
await db.insert(s.registroInatividade).values([
  { ramalId: ramalId["2041"], dataHoraInicio: ago(min(0, 2, 15)) },
  { ramalId: ramalId["2045"], dataHoraInicio: ago(min(0, 2, 15)) },
  { ramalId: ramalId["3110"], dataHoraInicio: ago(min(0, 14, 47)) },
  { ramalId: ramalId["1502"], dataHoraInicio: ago(min(3, 23, 0)) },
  { ramalId: ramalId["1507"], dataHoraInicio: ago(7) },
  { ramalId: ramalId["4201"], dataHoraInicio: ago(min(11, 20, 0)) },
  { ramalId: ramalId["2210"], dataHoraInicio: ago(min(2, 18, 0)) },
  { ramalId: ramalId["5003"], dataHoraInicio: ago(min(5, 0, 0)) },
  {
    ramalId: ramalId["3020"],
    dataHoraInicio: ago(min(30, 0, 0)),
    dataHoraFim: ago(min(30, 0, 0) - min(12, 2, 0)),
  },
  {
    ramalId: ramalId["2207"],
    dataHoraInicio: ago(min(27, 0, 0)),
    dataHoraFim: ago(min(27, 0, 0) - min(11, 19, 0)),
  },
]);

// ---------- Funcionários (CPF 11 dígitos limpos) ----------
const f = (
  matricula: string,
  nome: string,
  cpf: string,
  st: string,
  ativo = true,
  ramalContato?: string,
) => ({
  setorId: setor[st],
  matricula,
  nomeCompleto: nome,
  cpf,
  email: `${nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ /g, ".")}@montesclaros.mg.gov.br`,
  ramalContato: ramalContato ?? null,
  ativo,
  ...auditAdmin,
});

const funcs = await db
  .insert(s.funcionario)
  .values([
    f("10234", "Carlos Henrique Lima", "12345678900", "Gabinete do Prefeito", true, "1001"),
    f("10871", "Fernanda Alves", "23456789011", "Fazenda · Tributação", true, "1502"),
    f("11450", "João Pedro Santos", "34567890122", "Saúde · UBS Centro", true, "2041"),
    f("09982", "Patrícia Moreira", "45678901233", "Educação · EMEF Jardim", false),
    f("12005", "Ricardo Teixeira", "56789012344", "Administração · Compras", true, "4305"),
    f("20001", "Marina Souza", "67890123455", "Administração · TI", true, "4399"),
    f("20002", "Paulo Ribeiro", "78901234566", "Administração · TI", true, "4399"),
    f("20003", "Ana Costa", "89012345677", "Administração · TI", true, "4399"),
    f("20004", "Lucas Martins", "90123456788", "Administração · TI", false),
  ])
  .returning();
const fid = Object.fromEntries(funcs.map((x) => [x.matricula, x.id])) as Record<string, number>;

// ---------- Usuários (AD/LDAP + Local, vinculados a GrupoPermissao) ----------
const [marina, paulo, ana] = await db
  .insert(s.usuario)
  .values([
    {
      funcionarioId: fid["20001"],
      grupoPermissaoId: grpGestor.id,
      login: "marina.souza",
      senhaHash: null, // Autenticação via AD
      autenticacaoAd: true,
      ativo: true,
      credencialExpirada: "2027-12-31",
      tempoLimiteSessao: 1800,
      ...auditAdmin,
    },
    {
      funcionarioId: fid["20002"],
      grupoPermissaoId: grpAdmin.id,
      login: "paulo.ribeiro",
      senhaHash: null, // Autenticação via AD
      autenticacaoAd: true,
      ativo: true,
      credencialExpirada: "2027-12-31",
      tempoLimiteSessao: 3600,
      ...auditAdmin,
    },
    {
      funcionarioId: fid["20003"],
      grupoPermissaoId: grpOperador.id,
      login: "ana.costa",
      senhaHash: hash("ana123"),
      autenticacaoAd: false,
      ativo: true,
      credencialExpirada: "2027-06-30",
      tempoLimiteSessao: 1800,
      ...auditAdmin,
    },
    {
      funcionarioId: fid["20004"],
      grupoPermissaoId: grpOperador.id,
      login: "lucas.martins",
      senhaHash: hash("lucas123"),
      autenticacaoAd: false,
      ativo: false,
      credencialExpirada: "2026-06-30",
      tempoLimiteSessao: 1800,
      ...auditAdmin,
    },
  ])
  .returning();

// ---------- Celulares Móveis ----------
const cel = (
  imei: string,
  marcaNome: string,
  modelo: string,
  op: "DISPONIVEL" | "EM_USO" | "EM_MANUTENCAO" | "COM_DEFEITO",
  cons: "OTIMO" | "BOM" | "REGULAR" | "RUIM" | "PESSIMO" = "BOM",
  observacoes?: string,
) => ({
  imei,
  marcaId: marcaCel[marcaNome],
  modelo,
  dataAquisicao: "2025-03-10",
  statusConservacao: cons,
  statusOperacional: op,
  observacoes: observacoes ?? null,
  ...auditAdmin,
});

const celulares = await db
  .insert(s.celularMovel)
  .values([
    cel("356938035643809", "Samsung", "Galaxy A34", "EM_USO", "OTIMO"),
    cel("490154203237518", "Motorola", "Moto G54", "EM_USO", "BOM"),
    cel("352099001761481", "Samsung", "Galaxy A14", "DISPONIVEL", "BOM"),
    cel("867530902123456", "Xiaomi", "Redmi 12", "EM_USO", "BOM"),
    cel("359876543210987", "Motorola", "Moto E13", "COM_DEFEITO", "PESSIMO", "Tela trincada — aguardando laudo"),
    cel("359876050112233", "Motorola", "Moto G24", "DISPONIVEL", "OTIMO"),
  ])
  .returning();
const celId = Object.fromEntries(celulares.map((c) => [c.imei, c.id])) as Record<string, number>;

// ---------- Chips de Operadora (ativo boolean; números limpos) ----------
const chip = (
  fornecedorId: number,
  contratoTelefoniaId: number,
  numero: string,
  iccid: string,
  imsi: string,
  planoDados: string,
  ativo: boolean,
  ban = "BAN-9081234",
  dataAtivacao = "2025-01-15",
  franquiaVoz = "Ilimitado",
  cicloFaturamentoInicio = "2026-01-01",
  cicloFaturamentoFim = "2026-01-31",
) => ({
  fornecedorId,
  contratoTelefoniaId,
  numero,
  iccid,
  imsi,
  ban,
  dataAtivacao,
  planoDados,
  franquiaVoz,
  cicloFaturamentoInicio,
  cicloFaturamentoFim,
  ativo,
  observacoes: null,
  ...auditAdmin,
});

const chips = await db
  .insert(s.chipOperadora)
  .values([
    chip(vivo.id, ctVivo.id, "38991010001", "89551010230045678901", "724061010230001", "Corporativo 20GB", true),
    chip(claro.id, ctClaro.id, "38991020002", "89550310450012345678", "724050310450002", "Corporativo 10GB", true),
    chip(vivo.id, ctVivo.id, "38991030003", "89551010230099991122", "724061010230003", "Corporativo 20GB", true),
    chip(claro.id, ctClaro.id, "38991040004", "89550310450077773344", "724050310450004", "Corporativo 10GB", false),
    chip(claro.id, ctClaro.id, "38988771020", "89550101223344556677", "724050101223005", "Corporativo 10GB", true),
    chip(vivo.id, ctVivo.id, "38977663344", "89550101998877665544", "724060101998006", "Corporativo 20GB", true),
  ])
  .returning();
const chipId = Object.fromEntries(chips.map((c) => [c.numero, c.id])) as Record<string, number>;

// ---------- Empréstimos + Anexos de Termos de Responsabilidade ----------
const [emp1, emp2, emp3] = await db
  .insert(s.emprestimo)
  .values([
    {
      funcionarioId: fid["10234"],
      usuarioId: ana.id,
      celularMovelId: celId["356938035643809"],
      chipOperadoraId: chipId["38991010001"],
      dataEntrega: "2026-08-03",
      dataDevolucaoPrevista: "2026-12-20",
      conservacaoEntrega: "OTIMO",
      ...auditAdmin,
      createdBy: "ana.costa",
      updatedBy: "ana.costa",
    },
    {
      funcionarioId: fid["11450"],
      usuarioId: ana.id,
      celularMovelId: celId["490154203237518"],
      chipOperadoraId: chipId["38991020002"],
      dataEntrega: "2026-09-14",
      dataDevolucaoPrevista: "2026-12-30",
      conservacaoEntrega: "BOM",
      ...auditAdmin,
      createdBy: "ana.costa",
      updatedBy: "ana.costa",
    },
    {
      funcionarioId: fid["10871"],
      usuarioId: ana.id,
      celularMovelId: celId["867530902123456"],
      dataEntrega: "2026-10-05",
      dataDevolucaoPrevista: "2027-01-05",
      conservacaoEntrega: "BOM",
      ...auditAdmin,
      createdBy: "ana.costa",
      updatedBy: "ana.costa",
    },
  ])
  .returning();

await db.insert(s.anexo).values([
  {
    emprestimoId: emp1.id,
    nome: "Termo_10234_2026-08-03.pdf",
    caminhoAnexo: "anexos/termos/10234-2026-08-03.pdf",
    tamanho: 312_450,
    tipoAnexo: "TERMO_RESPONSABILIDADE",
    ...auditAdmin,
    createdBy: "ana.costa",
  },
  {
    emprestimoId: emp2.id,
    nome: "Termo_11450_2026-09-14.pdf",
    caminhoAnexo: "anexos/termos/11450-2026-09-14.pdf",
    tamanho: 289_100,
    tipoAnexo: "TERMO_RESPONSABILIDADE",
    ...auditAdmin,
    createdBy: "ana.costa",
  },
  {
    emprestimoId: emp3.id,
    nome: "Termo_10871_2026-10-05.pdf",
    caminhoAnexo: "anexos/termos/10871-2026-10-05.pdf",
    tamanho: 274_820,
    tipoAnexo: "TERMO_RESPONSABILIDADE",
    ...auditAdmin,
    createdBy: "ana.costa",
  },
]);

// ---------- Auditoria (Revisões no padrão Hibernate Envers) ----------
await db.insert(s.auditoriaRevisao).values([
  {
    entidade: "GrupoPermissao",
    entidadeId: grpAdmin.id,
    operacao: "CRIACAO",
    usuarioLogin: paulo.login,
    usuarioNome: "Paulo Ribeiro",
    dataHora: at("2026-12-08T09:10:00"),
    resumo: "Criação dos grupos de permissão iniciais (Administrador, Gestor e Operador).",
    dadosJson: JSON.stringify({ nome: "Administrador", totalPermissoes: TODOS_MODULOS.length * 3 }),
  },
  {
    entidade: "ContratoTelefonia",
    entidadeId: ctVivo.id,
    operacao: "ALTERACAO",
    usuarioLogin: marina.login,
    usuarioNome: "Marina Souza",
    dataHora: at("2026-12-09T11:32:14"),
    resumo: "Adicionado 1º Termo Aditivo ao contrato da Vivo.",
    dadosJson: JSON.stringify({ contratoId: ctVivo.id, anexo: "1o_Termo_Aditivo_012_2023_Prorrogacao.pdf", ativo: true }),
  },
  {
    entidade: "Emprestimo",
    entidadeId: emp1.id,
    operacao: "CRIACAO",
    usuarioLogin: ana.login,
    usuarioNome: "Ana Costa",
    dataHora: at("2026-12-09T14:20:05"),
    resumo: "Empréstimo #1 concedido a Carlos Henrique Lima (IMEI 356938035643809 + Chip 38991010001).",
    dadosJson: JSON.stringify({ funcionario: "Carlos Henrique Lima", imei: "356938035643809", chip: "38991010001", conservacaoEntrega: "OTIMO" }),
  },
  {
    entidade: "Setor",
    entidadeId: setor["Saúde · UBS Centro"],
    operacao: "ALTERACAO",
    usuarioLogin: marina.login,
    usuarioNome: "Marina Souza",
    dataHora: at("2026-12-10T08:45:30"),
    resumo: "Setor 'Saúde · UBS Centro' marcado como editado localmente (protegido contra API RH).",
    dadosJson: JSON.stringify({ nome: "Saúde · UBS Centro", secretaria: "Saúde", editadoLocalmente: true }),
  },
  {
    entidade: "Ramal",
    entidadeId: ramalId["4399"],
    operacao: "CRIACAO",
    usuarioLogin: paulo.login,
    usuarioNome: "Paulo Ribeiro",
    dataHora: at("2026-12-10T10:15:42"),
    resumo: "Ramal virtual 4399 cadastrado (aguardando primeira verificação do motor de rede).",
    dadosJson: JSON.stringify({ numero: "4399", ehVirtual: true, ativo: true }),
  },
]);

console.log("Seed do Telefonar concluído com sucesso.");
await client.end();
