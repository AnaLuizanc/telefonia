import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { formatCnpj, formatCpf, formatIccid, formatPhone, stripDigits } from "@/lib/masks";
import type { Acao, Modulo } from "@/lib/domain";

// Tudo que toca o banco é importado dinamicamente dentro dos handlers,
// para que o cliente nunca carregue o driver do Postgres.
const ctx = async () => {
  const [{ db }, schema, orm] = await Promise.all([
    import("./db"),
    import("../../drizzle/schema"),
    import("drizzle-orm"),
  ]);
  return { db, s: { ...schema, ...orm } };
};

const pad = (n: number) => String(n).padStart(2, "0");
export const fmtDate = (d: string | null | undefined) =>
  d ? d.split("-").reverse().join("/") : "";

export const fmtDateTime = (d: Date | null | undefined, seconds = false) =>
  d
    ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${seconds ? `:${pad(d.getUTCSeconds())}` : ""}`
    : "";

const brl = (v: string | number) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const fmtDuration = (ms: number) => {
  const min = Math.max(0, Math.floor(ms / 60000));
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ${min % 60}min`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
};

const mapAudit = (r: {
  version: number;
  createdBy: string | null;
  createdAt: Date | null;
  updatedBy: string | null;
  updatedAt: Date | null;
}) => ({
  version: r.version,
  createdBy: r.createdBy ?? "sistema",
  createdAt: fmtDateTime(r.createdAt, true) || "—",
  updatedBy: r.updatedBy ?? "sistema",
  updatedAt: fmtDateTime(r.updatedAt, true) || "—",
});

export type AuditMeta = ReturnType<typeof mapAudit>;

// ==================== AUTH / PERSONIFICAÇÃO (RBAC DINÂMICO) ====================

export const getContextoAuth = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [usuariosRows, gruposRows, permsRows] = await Promise.all([
    db
      .select({
        u: s.usuario,
        f: s.funcionario,
        setor: s.setor.nome,
        grupoNome: s.grupoPermissao.nome,
      })
      .from(s.usuario)
      .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.usuario.funcionarioId))
      .innerJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .innerJoin(s.grupoPermissao, s.eq(s.grupoPermissao.id, s.usuario.grupoPermissaoId))
      .where(s.eq(s.usuario.ativo, true))
      .orderBy(s.usuario.id),
    db.select().from(s.grupoPermissao).orderBy(s.grupoPermissao.id),
    db.select().from(s.grupoPermissaoPermissao),
  ]);

  const permsPorGrupo = new Map<number, { modulo: Modulo; acao: Acao }[]>();
  for (const p of permsRows) {
    const list = permsPorGrupo.get(p.grupoPermissaoId) ?? [];
    list.push({ modulo: p.modulo as Modulo, acao: p.acao as Acao });
    permsPorGrupo.set(p.grupoPermissaoId, list);
  }

  return {
    grupos: gruposRows.map((g) => ({
      id: g.id,
      nome: g.nome,
      permissoes: permsPorGrupo.get(g.id) ?? [],
    })),
    usuarios: usuariosRows.map(({ u, f, setor, grupoNome }) => {
      const partes = f.nomeCompleto.trim().split(/\s+/);
      const iniciais =
        partes.length >= 2
          ? `${partes[0]?.[0] ?? ""}${partes[partes.length - 1]?.[0] ?? ""}`.toUpperCase()
          : f.nomeCompleto.slice(0, 2).toUpperCase();
      return {
        id: u.id,
        login: u.login,
        nome: f.nomeCompleto,
        email: f.email ?? "—",
        matricula: f.matricula,
        setor,
        grupoPermissaoId: u.grupoPermissaoId,
        grupoNome,
        autenticacaoAd: u.autenticacaoAd,
        iniciais,
        permissoes: permsPorGrupo.get(u.grupoPermissaoId) ?? [],
      };
    }),
  };
});

// ==================== FORNECEDORES ====================

export const getFornecedores = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db.select().from(s.fornecedor).orderBy(s.fornecedor.id);
  return rows.map((r) => ({
    id: r.id,
    razaoSocial: r.razaoSocial,
    cnpjRaw: r.cnpj,
    cnpj: formatCnpj(r.cnpj),
    email: r.email,
    telefoneRaw: r.telefone ?? "",
    telefone: r.telefone ? formatPhone(r.telefone) : "—",
    urlSite: r.urlSite ?? "",
    emailSuporte: r.emailSuporte ?? "",
    telefoneSuporteRaw: r.telefoneSuporte ?? "",
    telefoneSuporte: r.telefoneSuporte ? formatPhone(r.telefoneSuporte, true) : "—",
    urlSiteSuporte: r.urlSiteSuporte ?? "",
    ativo: r.ativo,
    observacoes: r.observacoes ?? "",
    audit: mapAudit(r),
  }));
});

// ==================== MARCAS ====================

export const getMarcas = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, fixosCount, celCount] = await Promise.all([
    db.select().from(s.marca).orderBy(s.marca.tipo, s.marca.nome),
    db
      .select({ marcaId: s.aparelhoFixo.marcaId, total: s.sql<number>`count(*)::int` })
      .from(s.aparelhoFixo)
      .groupBy(s.aparelhoFixo.marcaId),
    db
      .select({ marcaId: s.celularMovel.marcaId, total: s.sql<number>`count(*)::int` })
      .from(s.celularMovel)
      .groupBy(s.celularMovel.marcaId),
  ]);

  const mapFixos = new Map(fixosCount.map((x) => [x.marcaId, Number(x.total)]));
  const mapCel = new Map(celCount.map((x) => [x.marcaId, Number(x.total)]));

  return rows.map((m) => ({
    id: m.id,
    nome: m.nome,
    tipo: m.tipo as "CELULAR" | "APARELHO_FIXO",
    vinculos: (mapFixos.get(m.id) ?? 0) + (mapCel.get(m.id) ?? 0),
    audit: mapAudit(m),
  }));
});

// ==================== SETORES ====================

export const getSetores = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, funcCounts, ramalCounts] = await Promise.all([
    db.select().from(s.setor).orderBy(s.setor.secretaria, s.setor.nome),
    db
      .select({ setorId: s.funcionario.setorId, total: s.sql<number>`count(*)::int` })
      .from(s.funcionario)
      .groupBy(s.funcionario.setorId),
    db
      .select({ setorId: s.ramal.setorId, total: s.sql<number>`count(*)::int` })
      .from(s.ramal)
      .groupBy(s.ramal.setorId),
  ]);

  const mapFunc = new Map(funcCounts.map((x) => [x.setorId, Number(x.total)]));
  const mapRamal = new Map(ramalCounts.map((x) => [x.setorId, Number(x.total)]));

  return rows.map((st) => ({
    id: st.id,
    nome: st.nome,
    secretaria: st.secretaria,
    editadoLocalmente: st.editadoLocalmente,
    funcionarios: mapFunc.get(st.id) ?? 0,
    ramais: mapRamal.get(st.id) ?? 0,
    audit: mapAudit(st),
  }));
});

// ==================== GRUPOS DE PERMISSÃO ====================

export const getGruposPermissao = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [grupos, perms, userCounts] = await Promise.all([
    db.select().from(s.grupoPermissao).orderBy(s.grupoPermissao.id),
    db.select().from(s.grupoPermissaoPermissao),
    db
      .select({ grupoId: s.usuario.grupoPermissaoId, total: s.sql<number>`count(*)::int` })
      .from(s.usuario)
      .groupBy(s.usuario.grupoPermissaoId),
  ]);

  const mapUsers = new Map(userCounts.map((x) => [x.grupoId, Number(x.total)]));
  const mapPerms = new Map<number, { modulo: Modulo; acao: Acao }[]>();
  for (const p of perms) {
    const list = mapPerms.get(p.grupoPermissaoId) ?? [];
    list.push({ modulo: p.modulo as Modulo, acao: p.acao as Acao });
    mapPerms.set(p.grupoPermissaoId, list);
  }

  return grupos.map((g) => ({
    id: g.id,
    nome: g.nome,
    usuarios: mapUsers.get(g.id) ?? 0,
    permissoes: mapPerms.get(g.id) ?? [],
    audit: mapAudit(g),
  }));
});

// ==================== CONTRATOS ====================

export const getContratos = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, fornecedores, anexos] = await Promise.all([
    db
      .select({ c: s.contratoTelefonia, fornecedor: s.fornecedor.razaoSocial })
      .from(s.contratoTelefonia)
      .innerJoin(s.fornecedor, s.eq(s.fornecedor.id, s.contratoTelefonia.fornecedorId))
      .orderBy(s.contratoTelefonia.id),
    db.select({ id: s.fornecedor.id, nome: s.fornecedor.razaoSocial }).from(s.fornecedor).orderBy(s.fornecedor.razaoSocial),
    db
      .select()
      .from(s.anexo)
      .where(s.isNotNull(s.anexo.contratoTelefoniaId))
      .orderBy(s.anexo.id),
  ]);

  const anexosPorContrato = new Map<
    number,
    { id: number; nome: string; caminhoAnexo: string; tamanho: number; criadoEm: string }[]
  >();
  for (const a of anexos) {
    if (!a.contratoTelefoniaId) continue;
    const list = anexosPorContrato.get(a.contratoTelefoniaId) ?? [];
    list.push({
      id: a.id,
      nome: a.nome ?? a.caminhoAnexo.split("/").pop() ?? "documento.pdf",
      caminhoAnexo: a.caminhoAnexo,
      tamanho: a.tamanho,
      criadoEm: fmtDateTime(a.createdAt),
    });
    anexosPorContrato.set(a.contratoTelefoniaId, list);
  }

  return {
    fornecedores: fornecedores.map((f) => f.nome),
    rows: rows.map(({ c, fornecedor }) => ({
      id: c.id,
      codigo: `CT-${String(c.id).padStart(4, "0")}`,
      fornecedor,
      objeto: c.objetoContrato,
      valorMensalRaw: String(c.valorMensal),
      valor: brl(c.valorMensal),
      quantidadeAparelhosFixos: c.quantidadeAparelhosFixos,
      dataInicioVigencia: c.dataInicioVigencia,
      inicioFmt: fmtDate(c.dataInicioVigencia),
      dataFimVigencia: c.dataFimVigencia,
      fimFmt: fmtDate(c.dataFimVigencia),
      metricasSla: c.metricasSla ?? "",
      ativo: c.ativo,
      anexos: anexosPorContrato.get(c.id) ?? [],
      audit: mapAudit(c),
    })),
  };
});

// ==================== FUNCIONÁRIOS ====================

export const getFuncionarios = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, setores] = await Promise.all([
    db
      .select({ f: s.funcionario, setor: s.setor.nome })
      .from(s.funcionario)
      .innerJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .orderBy(s.funcionario.id),
    db.select({ nome: s.setor.nome }).from(s.setor).orderBy(s.setor.nome),
  ]);

  return {
    setores: setores.map((x) => x.nome),
    rows: rows.map(({ f, setor }) => ({
      id: f.id,
      matricula: f.matricula,
      nome: f.nomeCompleto,
      cpfRaw: f.cpf,
      cpf: formatCpf(f.cpf),
      setor,
      email: f.email ?? "",
      emailFmt: f.email ?? "—",
      ramalContato: f.ramalContato ?? "",
      ativo: f.ativo,
      audit: mapAudit(f),
    })),
  };
});

// ==================== USUÁRIOS / EQUIPE ====================

export const getEquipe = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, todosFuncionarios, grupos, perms] = await Promise.all([
    db
      .select({
        u: s.usuario,
        f: s.funcionario,
        grupoNome: s.grupoPermissao.nome,
      })
      .from(s.usuario)
      .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.usuario.funcionarioId))
      .innerJoin(s.grupoPermissao, s.eq(s.grupoPermissao.id, s.usuario.grupoPermissaoId))
      .orderBy(s.usuario.id),
    db
      .select({ id: s.funcionario.id, nome: s.funcionario.nomeCompleto, matricula: s.funcionario.matricula })
      .from(s.funcionario)
      .where(s.eq(s.funcionario.ativo, true))
      .orderBy(s.funcionario.nomeCompleto),
    db.select().from(s.grupoPermissao).orderBy(s.grupoPermissao.id),
    db.select().from(s.grupoPermissaoPermissao),
  ]);

  const idsJaCadastrados = new Set(rows.map(({ u }) => u.funcionarioId));
  const funcionariosDisponiveis = todosFuncionarios
    .filter((f) => !idsJaCadastrados.has(f.id))
    .map((x) => x.nome);

  const permsPorGrupo = new Map<number, { modulo: Modulo; acao: Acao }[]>();
  for (const p of perms) {
    const list = permsPorGrupo.get(p.grupoPermissaoId) ?? [];
    list.push({ modulo: p.modulo as Modulo, acao: p.acao as Acao });
    permsPorGrupo.set(p.grupoPermissaoId, list);
  }

  return {
    funcionarios: funcionariosDisponiveis,
    grupos: grupos.map((g) => ({
      id: g.id,
      nome: g.nome,
      permissoes: permsPorGrupo.get(g.id) ?? [],
    })),
    rows: rows.map(({ u, f, grupoNome }) => ({
      id: u.id,
      funcionarioId: u.funcionarioId,
      nome: f.nomeCompleto,
      email: f.email ?? "—",
      matricula: f.matricula,
      login: u.login,
      grupoPermissaoId: u.grupoPermissaoId,
      grupoNome,
      autenticacaoAd: u.autenticacaoAd,
      ativo: u.ativo,
      credencialExpirada: u.credencialExpirada,
      credencialExpiradaFmt: fmtDate(u.credencialExpirada),
      tempoLimiteSessao: u.tempoLimiteSessao,
      tempoLimiteMinutos: Math.round(u.tempoLimiteSessao / 60),
      audit: mapAudit(u),
    })),
  };
});

// ==================== APARELHOS FIXOS ====================

export const getAparelhos = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, fornecedores, contratos, marcas] = await Promise.all([
    db
      .select({
        a: s.aparelhoFixo,
        fornecedor: s.fornecedor.razaoSocial,
        marca: s.marca.nome,
        contratoObj: s.contratoTelefonia.objetoContrato,
      })
      .from(s.aparelhoFixo)
      .innerJoin(s.fornecedor, s.eq(s.fornecedor.id, s.aparelhoFixo.fornecedorId))
      .innerJoin(s.marca, s.eq(s.marca.id, s.aparelhoFixo.marcaId))
      .leftJoin(s.contratoTelefonia, s.eq(s.contratoTelefonia.id, s.aparelhoFixo.contratoTelefoniaId))
      .orderBy(s.aparelhoFixo.id),
    db.select({ nome: s.fornecedor.razaoSocial }).from(s.fornecedor).orderBy(s.fornecedor.razaoSocial),
    db
      .select({ id: s.contratoTelefonia.id, objeto: s.contratoTelefonia.objetoContrato })
      .from(s.contratoTelefonia)
      .orderBy(s.contratoTelefonia.id),
    db
      .select({ id: s.marca.id, nome: s.marca.nome })
      .from(s.marca)
      .where(s.eq(s.marca.tipo, "APARELHO_FIXO"))
      .orderBy(s.marca.nome),
  ]);

  return {
    fornecedores: fornecedores.map((f) => f.nome),
    contratos: contratos.map((c) => `CT-${String(c.id).padStart(4, "0")} · ${c.objeto}`),
    marcas: marcas.map((m) => m.nome),
    rows: rows.map(({ a, fornecedor, marca, contratoObj }) => ({
      id: a.id,
      fornecedor,
      contratoOption:
        a.contratoTelefoniaId && contratoObj
          ? `CT-${String(a.contratoTelefoniaId).padStart(4, "0")} · ${contratoObj}`
          : "",
      contratoLabel:
        a.contratoTelefoniaId && contratoObj
          ? `CT-${String(a.contratoTelefoniaId).padStart(4, "0")}`
          : "—",
      marca,
      modelo: a.modelo,
      modeloCompleto: `${marca} ${a.modelo}`,
      tecnologia: a.tecnologia,
      ip: a.enderecoIp ?? "—",
      ipRaw: a.enderecoIp ?? "",
      local: a.localizacao,
      statusConservacao: a.statusConservacao,
      statusOperacional: a.statusOperacional,
      observacoes: a.observacoes ?? "",
      audit: mapAudit(a),
    })),
  };
});

// ==================== CELULARES MÓVEIS ====================

export const getCelulares = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, marcas] = await Promise.all([
    db
      .select({
        c: s.celularMovel,
        marca: s.marca.nome,
        resp: s.funcionario.nomeCompleto,
        setor: s.setor.nome,
      })
      .from(s.celularMovel)
      .innerJoin(s.marca, s.eq(s.marca.id, s.celularMovel.marcaId))
      .leftJoin(
        s.emprestimo,
        s.and(
          s.eq(s.emprestimo.celularMovelId, s.celularMovel.id),
          s.isNull(s.emprestimo.dataDevolucaoCelular),
        ),
      )
      .leftJoin(s.funcionario, s.eq(s.funcionario.id, s.emprestimo.funcionarioId))
      .leftJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .orderBy(s.celularMovel.id),
    db
      .select({ id: s.marca.id, nome: s.marca.nome })
      .from(s.marca)
      .where(s.eq(s.marca.tipo, "CELULAR"))
      .orderBy(s.marca.nome),
  ]);

  return {
    marcas: marcas.map((m) => m.nome),
    rows: rows.map(({ c, marca, resp, setor }) => ({
      id: c.id,
      imei: c.imei,
      marca,
      modelo: c.modelo,
      modeloCompleto: `${marca} ${c.modelo}`,
      dataAquisicao: c.dataAquisicao ?? "",
      dataAquisicaoFmt: c.dataAquisicao ? fmtDate(c.dataAquisicao) : "—",
      statusConservacao: c.statusConservacao,
      statusOperacional: c.statusOperacional,
      observacoes: c.observacoes ?? "",
      resp: resp ?? "—",
      setor: setor ?? "Almoxarifado de TI",
      audit: mapAudit(c),
    })),
  };
});

// ==================== CHIPS DE OPERADORA ====================

export const getChips = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, fornecedores, contratos] = await Promise.all([
    db
      .select({
        c: s.chipOperadora,
        operadora: s.fornecedor.razaoSocial,
        contratoObjeto: s.contratoTelefonia.objetoContrato,
        empId: s.emprestimo.id,
        responsavel: s.funcionario.nomeCompleto,
      })
      .from(s.chipOperadora)
      .innerJoin(s.fornecedor, s.eq(s.fornecedor.id, s.chipOperadora.fornecedorId))
      .leftJoin(
        s.contratoTelefonia,
        s.eq(s.contratoTelefonia.id, s.chipOperadora.contratoTelefoniaId),
      )
      .leftJoin(
        s.emprestimo,
        s.and(
          s.eq(s.emprestimo.chipOperadoraId, s.chipOperadora.id),
          s.isNull(s.emprestimo.dataDevolucaoChip),
        ),
      )
      .leftJoin(s.funcionario, s.eq(s.funcionario.id, s.emprestimo.funcionarioId))
      .orderBy(s.chipOperadora.id),
    db.select({ nome: s.fornecedor.razaoSocial }).from(s.fornecedor).orderBy(s.fornecedor.razaoSocial),
    db
      .select({ id: s.contratoTelefonia.id, objeto: s.contratoTelefonia.objetoContrato })
      .from(s.contratoTelefonia)
      .orderBy(s.contratoTelefonia.id),
  ]);

  return {
    fornecedores: fornecedores.map((f) => f.nome),
    contratos: contratos.map((c) => `CT-${String(c.id).padStart(4, "0")} · ${c.objeto}`),
    rows: rows.map(({ c, operadora, contratoObjeto, empId, responsavel }) => ({
      id: c.id,
      numeroRaw: c.numero,
      linha: formatPhone(c.numero),
      iccidRaw: c.iccid,
      iccid: formatIccid(c.iccid),
      imsi: c.imsi,
      ban: c.ban ?? "—",
      banRaw: c.ban ?? "",
      dataAtivacao: c.dataAtivacao ?? "",
      dataAtivacaoFmt: c.dataAtivacao ? fmtDate(c.dataAtivacao) : "—",
      operadora,
      contratoTelefoniaId: c.contratoTelefoniaId,
      contrato:
        c.contratoTelefoniaId && contratoObjeto
          ? `CT-${String(c.contratoTelefoniaId).padStart(4, "0")} · ${contratoObjeto}`
          : "—",
      contratoOption:
        c.contratoTelefoniaId && contratoObjeto
          ? `CT-${String(c.contratoTelefoniaId).padStart(4, "0")} · ${contratoObjeto}`
          : "",
      plano: c.planoDados ?? "—",
      planoDados: c.planoDados ?? "",
      franquiaVoz: c.franquiaVoz ?? "",
      franquiaVozFmt: c.franquiaVoz ?? "—",
      cicloFaturamentoInicio: c.cicloFaturamentoInicio ?? "",
      cicloFaturamentoFim: c.cicloFaturamentoFim ?? "",
      cicloFmt:
        c.cicloFaturamentoInicio || c.cicloFaturamentoFim
          ? `${c.cicloFaturamentoInicio ? fmtDate(c.cicloFaturamentoInicio) : "—"} a ${c.cicloFaturamentoFim ? fmtDate(c.cicloFaturamentoFim) : "—"}`
          : "—",
      ativo: c.ativo,
      emUso: empId !== null,
      responsavel: responsavel ?? "—",
      observacoes: c.observacoes ?? "",
      audit: mapAudit(c),
    })),
  };
});

// ==================== AUDITORIA (PADRÃO ENVERS) ====================

export const getAuditoria = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select()
    .from(s.auditoriaRevisao)
    .orderBy(s.desc(s.auditoriaRevisao.dataHora), s.desc(s.auditoriaRevisao.id));

  return rows.map((r) => ({
    id: r.id,
    revisao: `#${String(r.id).padStart(4, "0")}`,
    entidade: r.entidade,
    entidadeId: r.entidadeId,
    operacao: r.operacao as "CRIACAO" | "ALTERACAO" | "EXCLUSAO",
    usuarioLogin: r.usuarioLogin,
    usuarioNome: r.usuarioNome ?? r.usuarioLogin,
    dataHora: fmtDateTime(r.dataHora, true),
    resumo: r.resumo ?? "—",
    dadosJson: r.dadosJson ?? "{}",
  }));
});

// ==================== RAMAIS ====================

export const getRamais = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, setores, dotacoes, livres] = await Promise.all([
    db
      .select({
        r: s.ramal,
        setor: s.setor.nome,
        secretaria: s.setor.secretaria,
        dot: s.dotacao,
        ap: s.aparelhoFixo,
        apMarca: s.marca.nome,
      })
      .from(s.ramal)
      .innerJoin(s.setor, s.eq(s.setor.id, s.ramal.setorId))
      .innerJoin(s.dotacao, s.eq(s.dotacao.id, s.ramal.dotacaoId))
      .leftJoin(s.aparelhoFixo, s.eq(s.aparelhoFixo.id, s.ramal.aparelhoFixoId))
      .leftJoin(s.marca, s.eq(s.marca.id, s.aparelhoFixo.marcaId))
      .orderBy(s.ramal.numero),
    db.select({ nome: s.setor.nome }).from(s.setor).orderBy(s.setor.nome),
    db.select().from(s.dotacao).orderBy(s.dotacao.nome),
    db
      .select({ ap: s.aparelhoFixo, marca: s.marca.nome })
      .from(s.aparelhoFixo)
      .innerJoin(s.marca, s.eq(s.marca.id, s.aparelhoFixo.marcaId))
      .leftJoin(s.ramal, s.eq(s.ramal.aparelhoFixoId, s.aparelhoFixo.id))
      .where(s.isNull(s.ramal.id))
      .orderBy(s.aparelhoFixo.id),
  ]);

  return {
    setores: setores.map((x) => x.nome),
    dotacoes: dotacoes.map((d) => ({
      value: d.nome,
      label: `${d.nome} · ${d.finalidade ?? ""} — ${d.secretariaResponsavel}`,
    })),
    aparelhosLivres: livres.map(({ ap, marca }) => ({
      value: String(ap.id),
      label: `${marca} ${ap.modelo} · ${ap.enderecoIp ?? "sem IP"} · ${ap.localizacao}`,
    })),
    rows: rows.map(({ r, setor, secretaria, dot, ap, apMarca }) => ({
      id: r.id,
      n: r.numero,
      setor,
      secretaria,
      dot: dot.nome,
      virtual: r.ehVirtual,
      aparelhoFixoId: r.aparelhoFixoId,
      aparelho: ap
        ? `${apMarca ?? ""} ${ap.modelo}${ap.enderecoIp ? ` · ${ap.enderecoIp}` : ""}`.trim()
        : "—",
      ativo: r.ativo,
      statusMonitoramento: r.statusMonitoramento as "ONLINE" | "OFFLINE" | "NAO_VERIFICADO",
      falhasConsecutivas: r.falhasConsecutivas,
      ultimaVerificacao: r.ultimaVerificacao ? fmtDateTime(r.ultimaVerificacao, true) : "Nunca verificado",
      temSenhaSip: !!r.senhaSip,
      observacoes: r.observacoes ?? "",
      audit: mapAudit(r),
    })),
  };
});

// ==================== PAINEL DE MONITORAMENTO (DASHBOARD) ====================

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [todos, abertos] = await Promise.all([
    db
      .select({
        r: s.ramal,
        setor: s.setor.nome,
        secretaria: s.setor.secretaria,
        ip: s.aparelhoFixo.enderecoIp,
      })
      .from(s.ramal)
      .innerJoin(s.setor, s.eq(s.setor.id, s.ramal.setorId))
      .leftJoin(s.aparelhoFixo, s.eq(s.aparelhoFixo.id, s.ramal.aparelhoFixoId))
      .where(s.eq(s.ramal.ativo, true))
      .orderBy(s.ramal.numero),
    db
      .select({
        i: s.registroInatividade,
        ramalId: s.registroInatividade.ramalId,
      })
      .from(s.registroInatividade)
      .where(s.isNull(s.registroInatividade.dataHoraFim)),
  ]);

  const incidentePorRamal = new Map(abertos.map((a) => [a.ramalId, a.i]));
  const now = Date.now();

  let maxVerif: Date | null = null;
  for (const t of todos) {
    if (t.r.ultimaVerificacao && (!maxVerif || t.r.ultimaVerificacao > maxVerif)) {
      maxVerif = t.r.ultimaVerificacao;
    }
  }

  const secretarias = Array.from(new Set(todos.map((t) => t.secretaria))).sort();
  const offlineSetores = new Set(
    todos.filter((t) => t.r.statusMonitoramento === "OFFLINE").map((t) => t.setor),
  );

  return {
    total: todos.length,
    online: todos.filter((t) => t.r.statusMonitoramento === "ONLINE").length,
    offlineCount: todos.filter((t) => t.r.statusMonitoramento === "OFFLINE").length,
    naoVerificados: todos.filter((t) => t.r.statusMonitoramento === "NAO_VERIFICADO").length,
    setoresCriticos: offlineSetores.size,
    ultimaVarredura: maxVerif ? fmtDateTime(maxVerif, true) : "Sem varredura registrada",
    secretarias,
    ramais: todos.map(({ r, setor, secretaria, ip }) => {
      const inc = incidentePorRamal.get(r.id);
      return {
        ramal: r.numero,
        setor,
        secretaria,
        tipo: r.ehVirtual ? "Virtual" : "Físico IP",
        ip: r.ehVirtual ? `sip:${r.numero}@pbx.montesclaros.mg.gov.br` : (ip ?? "Sem IP"),
        statusMonitoramento: r.statusMonitoramento as "ONLINE" | "OFFLINE" | "NAO_VERIFICADO",
        falhas: r.falhasConsecutivas,
        ultimaVerificacao: r.ultimaVerificacao ? fmtDateTime(r.ultimaVerificacao, true) : "—",
        inicio: inc ? fmtDateTime(inc.dataHoraInicio) : "—",
        tempo: inc ? fmtDuration(now - inc.dataHoraInicio.getTime()) : "—",
      };
    }),
  };
});

// ==================== RELATÓRIOS ====================

export const getInatividade = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [rows, fornecedores] = await Promise.all([
    db
      .select({
        i: s.registroInatividade,
        r: s.ramal,
        setor: s.setor.nome,
        ap: s.aparelhoFixo,
        apMarca: s.marca.nome,
        fornecedor: s.fornecedor.razaoSocial,
      })
      .from(s.registroInatividade)
      .innerJoin(s.ramal, s.eq(s.ramal.id, s.registroInatividade.ramalId))
      .innerJoin(s.setor, s.eq(s.setor.id, s.ramal.setorId))
      .leftJoin(s.aparelhoFixo, s.eq(s.aparelhoFixo.id, s.ramal.aparelhoFixoId))
      .leftJoin(s.marca, s.eq(s.marca.id, s.aparelhoFixo.marcaId))
      .leftJoin(s.fornecedor, s.eq(s.fornecedor.id, s.aparelhoFixo.fornecedorId)),
    db.select({ nome: s.fornecedor.razaoSocial }).from(s.fornecedor).orderBy(s.fornecedor.razaoSocial),
  ]);

  const now = Date.now();
  const items = rows
    .map(({ i, r, setor, ap, apMarca, fornecedor }) => {
      const fimMs = (i.dataHoraFim ?? new Date(now)).getTime();
      const ms = Math.max(0, fimMs - i.dataHoraInicio.getTime());
      const horas = Math.floor(ms / 3_600_000);
      return {
        id: i.id,
        r: r.numero,
        ap: ap ? `${apMarca ?? ""} ${ap.modelo}${fornecedor ? ` · ${fornecedor}` : ""}`.trim() : "Softphone (Virtual)",
        fornecedor: fornecedor ?? "Softphone",
        setor,
        quedaIso: i.dataHoraInicio.toISOString().slice(0, 10),
        queda: fmtDateTime(i.dataHoraInicio),
        ret: i.dataHoraFim ? fmtDateTime(i.dataHoraFim) : null,
        horas,
        dias: ms / 86_400_000,
        ms,
      };
    })
    .sort((a, b) => b.ms - a.ms);

  return {
    fornecedores: fornecedores.map((f) => f.nome),
    totalHoras: items.reduce((acc, x) => acc + x.horas, 0),
    rows: items.map(({ ms, ...x }) => ({ ...x, total: `${fmtDuration(ms)} (${x.horas}h)` })),
  };
});

export const getInventario = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();

  const [aparelhosFixos, celularesMoveis, chipsOperadora, setores, ramais, emp] = await Promise.all([
    db.select().from(s.aparelhoFixo),
    db.select().from(s.celularMovel),
    db.select().from(s.chipOperadora),
    db.select().from(s.setor).orderBy(s.setor.id),
    db.select({ setorId: s.ramal.setorId, aparelho: s.ramal.aparelhoFixoId }).from(s.ramal),
    db
      .select({
        setorId: s.funcionario.setorId,
        celular: s.emprestimo.celularMovelId,
        chip: s.emprestimo.chipOperadoraId,
        devCel: s.emprestimo.dataDevolucaoCelular,
        devChip: s.emprestimo.dataDevolucaoChip,
      })
      .from(s.emprestimo)
      .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.emprestimo.funcionarioId)),
  ]);

  const chipsEmUsoIds = new Set(
    emp.filter((e) => e.chip !== null && e.devChip === null).map((e) => e.chip!),
  );

  const totalFixos = aparelhosFixos.length;
  const fixosEmUso = aparelhosFixos.filter((a) => a.statusOperacional === "EM_USO").length;
  const fixosDisponiveis = aparelhosFixos.filter((a) => a.statusOperacional === "DISPONIVEL").length;
  const fixosOutros = totalFixos - fixosEmUso - fixosDisponiveis;

  const totalCelulares = celularesMoveis.length;
  const celularesEmUso = celularesMoveis.filter((c) => c.statusOperacional === "EM_USO").length;
  const celularesDisponiveis = celularesMoveis.filter((c) => c.statusOperacional === "DISPONIVEL").length;
  const celularesOutros = totalCelulares - celularesEmUso - celularesDisponiveis;

  const totalChips = chipsOperadora.length;
  const chipsEmUso = chipsOperadora.filter((c) => c.ativo && chipsEmUsoIds.has(c.id)).length;
  const chipsDisponiveis = chipsOperadora.filter((c) => c.ativo && !chipsEmUsoIds.has(c.id)).length;
  const chipsInativos = totalChips - chipsEmUso - chipsDisponiveis;

  const rows = setores
    .map((st) => ({
      setor: st.nome,
      fixos: ramais.filter((r) => r.setorId === st.id && r.aparelho !== null).length,
      moveis: emp.filter((e) => e.setorId === st.id && e.celular !== null && e.devCel === null).length,
      chips: emp.filter((e) => e.setorId === st.id && e.chip !== null && e.devChip === null).length,
      ramais: ramais.filter((r) => r.setorId === st.id).length,
    }))
    .filter((r) => r.fixos + r.moveis + r.chips + r.ramais > 0);

  return {
    cards: {
      fixos: { total: totalFixos, emUso: fixosEmUso, disponiveis: fixosDisponiveis, outros: fixosOutros },
      celulares: { total: totalCelulares, emUso: celularesEmUso, disponiveis: celularesDisponiveis, outros: celularesOutros },
      chips: { total: totalChips, emUso: chipsEmUso, disponiveis: chipsDisponiveis, inativos: chipsInativos },
      totalGeral: totalFixos + totalCelulares + totalChips,
    },
    rows,
  };
});

// ==================== CONSULTA PÚBLICA ====================

export const getConsulta = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const [setores, ramais] = await Promise.all([
    db.select().from(s.setor).orderBy(s.setor.nome),
    db
      .select({ numero: s.ramal.numero, setorId: s.ramal.setorId })
      .from(s.ramal)
      .where(s.eq(s.ramal.ativo, true))
      .orderBy(s.ramal.numero),
  ]);

  return setores
    .map((st) => ({
      setor: st.nome,
      sec: st.secretaria,
      ramais: ramais.filter((r) => r.setorId === st.id).map((r) => r.numero),
    }))
    .filter((c) => c.ramais.length > 0);
});

// ==================== EMPRÉSTIMOS ====================

export const getEmprestimoOpcoes = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();

  const [celulares, todosChipsAtivos, funcionariosRows, lista, termos] = await Promise.all([
    db
      .select({ c: s.celularMovel, marca: s.marca.nome })
      .from(s.celularMovel)
      .innerJoin(s.marca, s.eq(s.marca.id, s.celularMovel.marcaId))
      .where(s.eq(s.celularMovel.statusOperacional, "DISPONIVEL"))
      .orderBy(s.celularMovel.id),
    db
      .select()
      .from(s.chipOperadora)
      .where(s.eq(s.chipOperadora.ativo, true))
      .orderBy(s.chipOperadora.id),
    db
      .select({
        id: s.funcionario.id,
        nome: s.funcionario.nomeCompleto,
        matricula: s.funcionario.matricula,
        cpf: s.funcionario.cpf,
        email: s.funcionario.email,
        setor: s.setor.nome,
      })
      .from(s.funcionario)
      .leftJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .where(s.eq(s.funcionario.ativo, true))
      .orderBy(s.funcionario.nomeCompleto),
    db
      .select({
        e: s.emprestimo,
        funcionarioId: s.funcionario.id,
        servidor: s.funcionario.nomeCompleto,
        matricula: s.funcionario.matricula,
        cpf: s.funcionario.cpf,
        email: s.funcionario.email,
        setor: s.setor.nome,
        imei: s.celularMovel.imei,
        marca: s.marca.nome,
        modelo: s.celularMovel.modelo,
        chip: s.chipOperadora.numero,
        iccid: s.chipOperadora.iccid,
      })
      .from(s.emprestimo)
      .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.emprestimo.funcionarioId))
      .leftJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .leftJoin(s.celularMovel, s.eq(s.celularMovel.id, s.emprestimo.celularMovelId))
      .leftJoin(s.marca, s.eq(s.marca.id, s.celularMovel.marcaId))
      .leftJoin(s.chipOperadora, s.eq(s.chipOperadora.id, s.emprestimo.chipOperadoraId))
      .orderBy(s.desc(s.emprestimo.id)),
    db
      .select()
      .from(s.anexo)
      .where(s.isNotNull(s.anexo.emprestimoId)),
  ]);

  const termoPorEmp = new Map(termos.map((t) => [t.emprestimoId!, t]));
  const chipsEmUso = new Set(
    lista.filter((x) => x.e.chipOperadoraId !== null && x.e.dataDevolucaoChip === null).map((x) => x.e.chipOperadoraId!),
  );
  const chipsDisponiveis = todosChipsAtivos.filter((c) => !chipsEmUso.has(c.id));

  const pendenciasMap = new Map<number, string[]>();
  for (const row of lista) {
    const p = pendenciasMap.get(row.funcionarioId) ?? [];
    if (row.imei && !row.e.dataDevolucaoCelular) p.push(`Celular IMEI ${row.imei}`);
    if (row.chip && !row.e.dataDevolucaoChip) p.push(`Chip ${formatPhone(row.chip)}`);
    if (p.length > 0) pendenciasMap.set(row.funcionarioId, p);
  }

  const servidores = funcionariosRows.map((f) => {
    const pend = pendenciasMap.get(f.id) ?? [];
    return {
      id: f.id,
      nome: f.nome,
      matricula: f.matricula,
      cpf: formatCpf(f.cpf),
      email: f.email ?? "—",
      setor: f.setor ?? "—",
      pendencia: pend.length ? pend.join(", ") : null,
    };
  });

  return {
    servidores,
    emprestimos: lista.map(({ e, ...row }) => {
      const pendente =
        (row.imei !== null && e.dataDevolucaoCelular === null) ||
        (row.chip !== null && e.dataDevolucaoChip === null);
      const termo = termoPorEmp.get(e.id);
      const chipFmt = row.chip ? formatPhone(row.chip) : null;
      return {
        id: e.id,
        funcionarioId: row.funcionarioId,
        servidor: row.servidor,
        matricula: row.matricula,
        cpf: formatCpf(row.cpf),
        email: row.email ?? "—",
        setor: row.setor ?? "—",
        celularImei: row.imei,
        celularMarca: row.marca,
        celularModelo: row.modelo,
        celularLabel: row.imei ? `${row.marca ?? ""} ${row.modelo ?? ""} · IMEI ${row.imei}`.trim() : null,
        chipNumero: row.chip,
        chipNumeroFmt: chipFmt,
        chipIccid: row.iccid ? formatIccid(row.iccid) : null,
        chipLabel: chipFmt ? `${chipFmt} · ICCID ${row.iccid ? formatIccid(row.iccid) : ""}`.trim() : null,
        dataEntregaRaw: e.dataEntrega,
        devolucaoPrevistaRaw: e.dataDevolucaoPrevista ?? "",
        conservacaoEntrega: e.conservacaoEntrega ?? "BOM",
        conservacaoDevolucao: e.conservacaoDevolucao ?? "",
        observacoes: e.observacoes ?? "",
        termoAnexo: termo
          ? {
              id: termo.id,
              nome: termo.nome ?? termo.caminhoAnexo.split("/").pop() ?? "termo.pdf",
              caminhoAnexo: termo.caminhoAnexo,
              tamanho: termo.tamanho,
            }
          : null,
        itens:
          [row.imei ? `Celular ${row.imei}` : null, chipFmt ? `Chip ${chipFmt}` : null]
            .filter(Boolean)
            .join(" + ") || "—",
        celularPendente: row.imei !== null && e.dataDevolucaoCelular === null ? row.imei : null,
        chipPendente: row.chip !== null && e.dataDevolucaoChip === null ? chipFmt : null,
        entrega: fmtDate(e.dataEntrega),
        previsto: e.dataDevolucaoPrevista ? fmtDate(e.dataDevolucaoPrevista) : "—",
        devCelularFormatada: e.dataDevolucaoCelular ? fmtDate(e.dataDevolucaoCelular) : null,
        devChipFormatada: e.dataDevolucaoChip ? fmtDate(e.dataDevolucaoChip) : null,
        status: pendente
          ? e.dataDevolucaoCelular !== null || e.dataDevolucaoChip !== null
            ? "Devolução parcial"
            : "Em uso"
          : "Devolvido",
        audit: mapAudit(e),
      };
    }),
    celulares: celulares.map(({ c, marca }) => ({
      value: c.imei,
      label: `${marca} ${c.modelo} · IMEI ${c.imei}`,
    })),
    chips: chipsDisponiveis.map((c) => ({
      value: c.numero,
      label: `${formatPhone(c.numero)} · ICCID ${formatIccid(c.iccid)}`,
    })),
  };
});

export const buscarServidor = createServerFn({ method: "POST" })
  .validator(z.object({ q: z.string() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const q = data.q.trim();
    if (!q) return null;
    const dig = stripDigits(q);
    const found = await db
      .select({ f: s.funcionario, setor: s.setor.nome })
      .from(s.funcionario)
      .innerJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .where(
        s.or(
          s.ilike(s.funcionario.nomeCompleto, `%${q}%`),
          s.ilike(s.funcionario.matricula, `%${q}%`),
          dig.length === 11 ? s.eq(s.funcionario.cpf, dig) : s.eq(s.funcionario.cpf, q),
          s.eq(s.funcionario.matricula, q),
        ),
      )
      .limit(1);
    const hit = found[0];
    if (!hit) return null;

    const pend = await db
      .select({ imei: s.celularMovel.imei, numero: s.chipOperadora.numero })
      .from(s.emprestimo)
      .leftJoin(s.celularMovel, s.eq(s.celularMovel.id, s.emprestimo.celularMovelId))
      .leftJoin(s.chipOperadora, s.eq(s.chipOperadora.id, s.emprestimo.chipOperadoraId))
      .where(
        s.and(
          s.eq(s.emprestimo.funcionarioId, hit.f.id),
          s.or(
            s.and(
              s.isNotNull(s.emprestimo.celularMovelId),
              s.isNull(s.emprestimo.dataDevolucaoCelular),
            ),
            s.and(
              s.isNotNull(s.emprestimo.chipOperadoraId),
              s.isNull(s.emprestimo.dataDevolucaoChip),
            ),
          ),
        ),
      );
    const itens = pend
      .flatMap((p) => [
        p.imei ? `Celular IMEI ${p.imei}` : null,
        p.numero ? `Chip ${formatPhone(p.numero)}` : null,
      ])
      .filter((x): x is string => x !== null);

    return {
      id: hit.f.id,
      nome: hit.f.nomeCompleto,
      matricula: hit.f.matricula,
      cpf: formatCpf(hit.f.cpf),
      email: hit.f.email ?? "—",
      setor: hit.setor,
      pendencia: itens.length ? itens.join(", ") : null,
    };
  });

// ==================== DOTAÇÕES ====================

export const getDotacoes = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({
      d: s.dotacao,
      ramais: s.sql<number>`count(${s.ramal.id})::int`,
    })
    .from(s.dotacao)
    .leftJoin(s.ramal, s.eq(s.ramal.dotacaoId, s.dotacao.id))
    .groupBy(s.dotacao.id)
    .orderBy(s.dotacao.nome);
  return rows.map(({ d, ramais }) => ({
    id: d.id,
    nome: d.nome,
    finalidade: d.finalidade ?? "—",
    finalidadeRaw: d.finalidade ?? "",
    secretaria: d.secretariaResponsavel,
    ramais: Number(ramais),
    audit: mapAudit(d),
  }));
});
