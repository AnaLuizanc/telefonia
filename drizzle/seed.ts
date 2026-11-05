// Popula o banco com os dados de demonstração que antes estavam fixos no código.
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
  usuario_permissao, permissao_modulo, log_sistema, emprestimo, usuario, chip_operadora, celular_movel,
  funcionario, registro_inatividade, ramal, setor, dotacao, aparelho_fixo, contrato_telefonia, fornecedor
  RESTART IDENTITY CASCADE`);

// ---------- Fornecedores ----------
const [vivo, claro, oi, intelbras, tecnovoz] = await db
  .insert(s.fornecedor)
  .values([
    {
      razaoSocial: "Telefônica Brasil S.A. (Vivo)",
      cnpj: "02.558.157/0001-62",
      email: "contato@vivo.com.br",
      telefone: "(11) 3000-0001",
      status: "Ativo",
    },
    {
      razaoSocial: "Claro S.A.",
      cnpj: "40.432.544/0001-47",
      email: "empresas@claro.com.br",
      telefone: "(11) 3000-0002",
      status: "Ativo",
    },
    {
      razaoSocial: "Oi S.A.",
      cnpj: "33.000.118/0001-79",
      email: "governo@oi.com.br",
      telefone: "(21) 3000-0003",
      status: "Inativo",
    },
    {
      razaoSocial: "Intelbras S.A.",
      cnpj: "82.901.000/0001-27",
      email: "vendas@intelbras.com.br",
      telefone: "(48) 3000-0004",
      status: "Ativo",
    },
    {
      razaoSocial: "TecnoVoz Comércio de Telefonia",
      cnpj: "12.345.678/0001-90",
      email: "comercial@tecnovoz.com.br",
      telefone: "(38) 3000-0005",
      status: "Ativo",
    },
  ])
  .returning();

// ---------- Contratos ----------
// O número do contrato (ex.: 012/2023) vem do nome do PDF: contratos/012-2023.pdf
const [ctVivo, ctClaro, , ctIntelbras] = await db
  .insert(s.contratoTelefonia)
  .values([
    {
      fornecedorId: vivo.id,
      objetoContrato: "Telefonia móvel corporativa",
      valorMensal: "184000.00",
      dataInicioVigencia: "2023-01-01",
      dataFimVigencia: "2026-12-31",
      contratoPdf: "contratos/012-2023.pdf",
      status: "Vigente",
    },
    {
      fornecedorId: claro.id,
      objetoContrato: "Linhas móveis e dados",
      valorMensal: "96500.00",
      dataInicioVigencia: "2022-12-01",
      dataFimVigencia: "2026-11-30",
      contratoPdf: "contratos/045-2022.pdf",
      status: "A vencer",
    },
    {
      fornecedorId: oi.id,
      objetoContrato: "Telefonia fixa (STFC)",
      valorMensal: "72000.00",
      dataInicioVigencia: "2021-01-01",
      dataFimVigencia: "2024-12-31",
      contratoPdf: "contratos/003-2021.pdf",
      status: "Encerrado",
    },
    {
      fornecedorId: intelbras.id,
      objetoContrato: "Aquisição de telefones IP",
      valorMensal: "58300.00",
      quantidadeAparelhosFixos: 12,
      dataInicioVigencia: "2024-08-16",
      dataFimVigencia: "2027-08-15",
      contratoPdf: "contratos/028-2024.pdf",
      status: "Vigente",
    },
  ])
  .returning();

// ---------- Setores e dotações ----------
const setorRows = await db
  .insert(s.setor)
  .values([
    { nome: "Gabinete do Prefeito", secretaria: "Gabinete" },
    { nome: "Fazenda · Tributação", secretaria: "Fazenda" },
    { nome: "Saúde · UBS Centro", secretaria: "Saúde" },
    { nome: "Educação · EMEF Jardim", secretaria: "Educação" },
    { nome: "Administração · Compras", secretaria: "Administração" },
    { nome: "Administração · RH", secretaria: "Administração" },
    { nome: "Administração · Protocolo", secretaria: "Administração" },
    { nome: "Saúde · Vigilância", secretaria: "Saúde" },
    { nome: "Obras · Almoxarifado", secretaria: "Obras" },
    { nome: "Educação · Secretaria", secretaria: "Educação" },
    { nome: "Administração · TI", secretaria: "Administração" },
  ])
  .returning();
const setor = Object.fromEntries(setorRows.map((r) => [r.nome, r.id])) as Record<string, number>;

const dotRows = await db
  .insert(s.dotacao)
  .values([
    {
      nome: "02.01.04.122",
      finalidade: "Administração Geral",
      secretariaResponsavel: "Gabinete do Prefeito",
    },
    {
      nome: "05.01.04.123",
      finalidade: "Administração Financeira",
      secretariaResponsavel: "Secretaria de Fazenda",
    },
    {
      nome: "10.01.10.301",
      finalidade: "Atenção Básica",
      secretariaResponsavel: "Secretaria de Saúde",
    },
    {
      nome: "12.01.12.361",
      finalidade: "Ensino Fundamental",
      secretariaResponsavel: "Secretaria de Educação",
    },
    {
      nome: "04.01.04.122",
      finalidade: "Administração Geral",
      secretariaResponsavel: "Secretaria de Administração",
    },
    {
      nome: "04.02.04.122",
      finalidade: "Compras e Licitações",
      secretariaResponsavel: "Secretaria de Administração",
    },
    {
      nome: "15.01.15.451",
      finalidade: "Infraestrutura Urbana",
      secretariaResponsavel: "Secretaria de Obras",
    },
  ])
  .returning();
const dot = Object.fromEntries(dotRows.map((r) => [r.nome, r.id])) as Record<string, number>;

// ---------- Aparelhos fixos ----------
const ap = (
  marca: string,
  modelo: string,
  ip: string,
  local: string,
  op: string,
  forn: number,
  ct?: number,
) => ({
  fornecedorId: forn,
  contratoTelefoniaId: ct ?? null,
  marca,
  modelo,
  tecnologia: "SIP / VoIP",
  enderecoIp: ip,
  localizacao: local,
  statusConservacao: "Bom",
  statusOperacional: op,
});
const aparelhos = await db
  .insert(s.aparelhoFixo)
  .values([
    ap("Yealink", "T31P", "10.10.0.1", "Gabinete, Recepção", "Em Uso", tecnovoz.id),
    ap("Grandstream", "GXP1610", "10.10.2.102", "Fazenda, Tributação", "Em Uso", tecnovoz.id),
    ap("Yealink", "T31P", "10.12.4.41", "UBS Centro, Triagem", "Em Uso", tecnovoz.id),
    ap(
      "Intelbras",
      "TIP 125",
      "10.14.3.5",
      "Compras, Sala 1",
      "Em Uso",
      intelbras.id,
      ctIntelbras.id,
    ),
    ap(
      "Intelbras",
      "TIP 125",
      "10.14.3.8",
      "Compras, Sala 3",
      "Disponível",
      intelbras.id,
      ctIntelbras.id,
    ),
    ap(
      "Grandstream",
      "GXP1610",
      "10.12.4.60",
      "UBS Centro, Recepção",
      "Em Manutenção",
      tecnovoz.id,
    ),
    ap("Yealink", "T31P", "10.12.4.45", "UBS Centro, Enfermaria", "Em Uso", tecnovoz.id),
    ap("Grandstream", "GXP1610", "10.10.2.107", "Fazenda, Fiscalização", "Em Uso", tecnovoz.id),
    ap("Yealink", "T31P", "10.12.8.10", "Vigilância, Sala 1", "Em Uso", tecnovoz.id),
    ap("Yealink", "T31P", "10.15.1.3", "Obras, Almoxarifado", "Em Uso", tecnovoz.id),
    ap(
      "Intelbras",
      "TIP 125",
      "10.13.1.20",
      "Educação, Secretaria",
      "Em Uso",
      intelbras.id,
      ctIntelbras.id,
    ),
    ap("Yealink", "T31P", "10.12.8.7", "Vigilância, Sala 2", "Em Uso", tecnovoz.id),
  ])
  .returning();
const apId = Object.fromEntries(aparelhos.map((a) => [a.enderecoIp, a.id])) as Record<
  string,
  number
>;

// ---------- Ramais ----------
type R = { n: string; setor: string; dot: string; ip?: string; ok: boolean; falhas: number };
const ramaisDef: R[] = [
  {
    n: "1001",
    setor: "Gabinete do Prefeito",
    dot: "02.01.04.122",
    ip: "10.10.0.1",
    ok: true,
    falhas: 0,
  },
  {
    n: "1502",
    setor: "Fazenda · Tributação",
    dot: "05.01.04.123",
    ip: "10.10.2.102",
    ok: false,
    falhas: 3,
  },
  {
    n: "1507",
    setor: "Fazenda · Tributação",
    dot: "05.01.04.123",
    ip: "10.10.2.107",
    ok: false,
    falhas: 2,
  },
  {
    n: "2041",
    setor: "Saúde · UBS Centro",
    dot: "10.01.10.301",
    ip: "10.12.4.41",
    ok: false,
    falhas: 3,
  },
  {
    n: "2045",
    setor: "Saúde · UBS Centro",
    dot: "10.01.10.301",
    ip: "10.12.4.45",
    ok: false,
    falhas: 3,
  },
  {
    n: "2207",
    setor: "Saúde · Vigilância",
    dot: "10.01.10.301",
    ip: "10.12.8.7",
    ok: true,
    falhas: 0,
  },
  {
    n: "2210",
    setor: "Saúde · Vigilância",
    dot: "10.01.10.301",
    ip: "10.12.8.10",
    ok: false,
    falhas: 3,
  },
  {
    n: "3020",
    setor: "Educação · Secretaria",
    dot: "12.01.12.361",
    ip: "10.13.1.20",
    ok: true,
    falhas: 0,
  },
  { n: "3110", setor: "Educação · EMEF Jardim", dot: "12.01.12.361", ok: false, falhas: 3 },
  { n: "4200", setor: "Administração · RH", dot: "04.01.04.122", ok: true, falhas: 0 },
  { n: "4201", setor: "Administração · Protocolo", dot: "04.01.04.122", ok: false, falhas: 3 },
  {
    n: "4305",
    setor: "Administração · Compras",
    dot: "04.02.04.122",
    ip: "10.14.3.5",
    ok: true,
    falhas: 0,
  },
  {
    n: "5003",
    setor: "Obras · Almoxarifado",
    dot: "15.01.15.451",
    ip: "10.15.1.3",
    ok: false,
    falhas: 3,
  },
];
const ramais = await db
  .insert(s.ramal)
  .values(
    ramaisDef.map((r) => ({
      aparelhoFixoId: r.ip ? apId[r.ip] : null,
      dotacaoId: dot[r.dot],
      setorId: setor[r.setor],
      numero: r.n,
      senhaSip: r.ip ? null : hash(`sip-${r.n}`),
      ehVirtual: !r.ip,
      falhasConsecutivas: r.falhas,
      status: r.ok ? "Ativo" : "Inativo",
    })),
  )
  .returning();
const ramalId = Object.fromEntries(ramais.map((r) => [r.numero, r.id])) as Record<string, number>;

// ---------- Registros de inatividade (relativos ao momento do seed) ----------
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

// ---------- Funcionários e usuários ----------
const f = (matricula: string, nome: string, cpf: string, st: string, status = "Ativo") => ({
  setorId: setor[st],
  matricula,
  nomeCompleto: nome,
  cpf,
  email: `${nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ /g, ".")}@prefeitura.gov.br`,
  status,
});
const funcs = await db
  .insert(s.funcionario)
  .values([
    f("10234", "Carlos Henrique Lima", "123.456.789-00", "Gabinete do Prefeito"),
    f("10871", "Fernanda Alves", "234.567.890-11", "Fazenda · Tributação"),
    f("11450", "João Pedro Santos", "345.678.901-22", "Saúde · UBS Centro"),
    f("09982", "Patrícia Moreira", "456.789.012-33", "Educação · EMEF Jardim", "Inativo"),
    f("12005", "Ricardo Teixeira", "567.890.123-44", "Administração · Compras"),
    f("20001", "Marina Souza", "678.901.234-55", "Administração · TI"),
    f("20002", "Paulo Ribeiro", "789.012.345-66", "Administração · TI"),
    f("20003", "Ana Costa", "890.123.456-77", "Administração · TI"),
    f("20004", "Lucas Martins", "901.234.567-88", "Administração · TI", "Inativo"),
  ])
  .returning();
const fid = Object.fromEntries(funcs.map((x) => [x.matricula, x.id])) as Record<string, number>;

const [marina, paulo, ana, lucas] = await db
  .insert(s.usuario)
  .values([
    {
      funcionarioId: fid["20001"],
      senhaHash: hash("marina123"),
      perfilAcesso: "Gestor",
      status: "Ativo",
    },
    {
      funcionarioId: fid["20002"],
      senhaHash: hash("paulo123"),
      perfilAcesso: "Administrador",
      status: "Ativo",
    },
    {
      funcionarioId: fid["20003"],
      senhaHash: hash("ana123"),
      perfilAcesso: "Operador",
      status: "Ativo",
    },
    {
      funcionarioId: fid["20004"],
      senhaHash: hash("lucas123"),
      perfilAcesso: "Operador",
      status: "Inativo",
    },
  ])
  .returning();

const mods = [
  "Inventário",
  "Ramais",
  "Empréstimos e Devoluções",
  "Contratos",
  "Relatórios",
  "Logs",
];
const perms = await db
  .insert(s.permissaoModulo)
  .values(
    mods.flatMap((m) => [
      { nomeModulo: m, visualizar: true, gerenciar: false },
      { nomeModulo: m, visualizar: true, gerenciar: true },
    ]),
  )
  .returning();
const perm = (m: string, gerenciar: boolean) =>
  perms.find((p) => p.nomeModulo === m && p.gerenciar === gerenciar)!.id;
await db.insert(s.usuarioPermissao).values([
  { usuarioId: ana.id, permissaoModuloId: perm("Inventário", true) },
  { usuarioId: ana.id, permissaoModuloId: perm("Ramais", true) },
  { usuarioId: ana.id, permissaoModuloId: perm("Empréstimos e Devoluções", true) },
  { usuarioId: ana.id, permissaoModuloId: perm("Relatórios", false) },
  { usuarioId: lucas.id, permissaoModuloId: perm("Inventário", false) },
]);

// ---------- Celulares e chips ----------
const cel = (imei: string, marca: string, modelo: string, op: string, observacoes?: string) => ({
  imei,
  marca,
  modelo,
  dataAquisicao: "2025-03-10",
  statusConservacao: "Bom",
  statusOperacional: op,
  observacoes: observacoes ?? null,
});
const celulares = await db
  .insert(s.celularMovel)
  .values([
    cel("356938035643809", "Samsung", "Galaxy A34", "Emprestado"),
    cel("490154203237518", "Motorola", "Moto G54", "Emprestado"),
    cel("352099001761481", "Samsung", "Galaxy A14", "Disponível"),
    cel("867530902123456", "Xiaomi", "Redmi 12", "Emprestado"),
    cel("359876543210987", "Motorola", "Moto E13", "Inativo", "Perdido/Roubado"),
    cel("359876050112233", "Motorola", "Moto G24", "Disponível"),
  ])
  .returning();
const celId = Object.fromEntries(celulares.map((c) => [c.imei, c.id])) as Record<string, number>;

const chip = (
  fornecedorId: number,
  contratoTelefoniaId: number,
  numero: string,
  iccid: string,
  imsi: string,
  planoDados: string,
  status: string,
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
  status,
  observacoes: null,
});
const chips = await db
  .insert(s.chipOperadora)
  .values([
    chip(
      vivo.id,
      ctVivo.id,
      "(38) 99101-0001",
      "8955 1010 2300 4567 8901",
      "724061010230001",
      "Corporativo 20GB",
      "Ativo",
    ),
    chip(
      claro.id,
      ctClaro.id,
      "(38) 99102-0002",
      "8955 0310 4500 1234 5678",
      "724050310450002",
      "Corporativo 10GB",
      "Ativo",
    ),
    chip(
      vivo.id,
      ctVivo.id,
      "(38) 99103-0003",
      "8955 1010 2300 9999 1122",
      "724061010230003",
      "Corporativo 20GB",
      "Disponível",
    ),
    chip(
      claro.id,
      ctClaro.id,
      "(38) 99104-0004",
      "8955 0310 4500 7777 3344",
      "724050310450004",
      "Corporativo 10GB",
      "Bloqueado",
    ),
    chip(
      claro.id,
      ctClaro.id,
      "(11) 98877-1020",
      "8955 0101 2233 4455",
      "724050101223005",
      "Corporativo 10GB",
      "Disponível",
    ),
    chip(
      vivo.id,
      ctVivo.id,
      "(11) 97766-3344",
      "8955 0101 9988 7766",
      "724060101998006",
      "Corporativo 20GB",
      "Disponível",
    ),
  ])
  .returning();
const chipId = Object.fromEntries(chips.map((c) => [c.numero, c.id])) as Record<string, number>;

// ---------- Empréstimos (pendentes: sem data de devolução) ----------
await db.insert(s.emprestimo).values([
  {
    funcionarioId: fid["10234"],
    usuarioId: ana.id,
    celularMovelId: celId["356938035643809"],
    chipOperadoraId: chipId["(38) 99101-0001"],
    dataEntrega: "2026-08-03",
    dataDevolucaoPrevista: "2026-12-03",
    conservacaoEntrega: "Novo",
    termoResponsabilidadePdf: "termos/10234-2026-08-03.pdf",
  },
  {
    funcionarioId: fid["11450"],
    usuarioId: ana.id,
    celularMovelId: celId["490154203237518"],
    chipOperadoraId: chipId["(38) 99102-0002"],
    dataEntrega: "2026-09-14",
    dataDevolucaoPrevista: "2026-12-14",
    conservacaoEntrega: "Bom",
    termoResponsabilidadePdf: "termos/11450-2026-09-14.pdf",
  },
  {
    funcionarioId: fid["10871"],
    usuarioId: ana.id,
    celularMovelId: celId["867530902123456"],
    dataEntrega: "2026-10-05",
    dataDevolucaoPrevista: "2027-01-05",
    conservacaoEntrega: "Bom",
    termoResponsabilidadePdf: "termos/10871-2026-10-05.pdf",
  },
]);

// ---------- Logs ----------
await db.insert(s.logSistema).values([
  {
    usuarioId: paulo.id,
    dataHora: at("2026-10-27T10:42:18"),
    origem: "Web",
    acaoRealizada: "Criação",
    moduloAfetado: "Ramais",
    detalhes: "Ramal 4310",
  },
  {
    usuarioId: ana.id,
    dataHora: at("2026-10-27T10:15:03"),
    origem: "Web",
    acaoRealizada: "Empréstimo",
    moduloAfetado: "Celulares",
    detalhes: "Celular IMEI 356938035643809",
  },
  {
    usuarioId: marina.id,
    dataHora: at("2026-10-27T09:50:47"),
    origem: "Web",
    acaoRealizada: "Edição",
    moduloAfetado: "Contratos",
    detalhes: "Contrato 045/2022",
  },
  {
    usuarioId: paulo.id,
    dataHora: at("2026-10-26T17:22:30"),
    origem: "Web",
    acaoRealizada: "Exclusão",
    moduloAfetado: "Chips",
    detalhes: "Chip (38) 99104-0004",
  },
  {
    usuarioId: null,
    dataHora: at("2026-10-26T08:03:11"),
    origem: "Motor de Rede",
    acaoRealizada: "Varredura SIP",
    moduloAfetado: "Ramais",
    detalhes: "6 ramais inativos detectados",
  },
]);

console.log("Seed concluído.");
await client.end();
