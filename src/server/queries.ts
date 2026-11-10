import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// Tudo que toca o banco é importado dinamicamente dentro dos handlers,
// para que o cliente nunca carregue o driver do Postgres.
export const ctx = async () => {
  const [{ db }, schema, orm] = await Promise.all([
    import("./db"),
    import("../../drizzle/schema"),
    import("drizzle-orm"),
  ]);
  // `s` reúne as tabelas e os operadores (eq, and, isNull...) do drizzle-orm.
  return { db, s: { ...schema, ...orm } };
};

const pad = (n: number) => String(n).padStart(2, "0");
const fmtDate = (d: string | null) => (d ? d.split("-").reverse().join("/") : "");
// Timestamps são gravados em UTC (sem fuso) e exibidos como gravados.
const fmtDateTime = (d: Date | null, seconds = false) =>
  d
    ? `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}${seconds ? `:${pad(d.getUTCSeconds())}` : ""}`
    : "";
const brl = (v: string) =>
  Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const fmtDuration = (ms: number) => {
  const min = Math.max(0, Math.floor(ms / 60000));
  if (min < 60) return `${min}min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}h ${min % 60}min`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
};

export const getFornecedores = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db.select().from(s.fornecedor).orderBy(s.fornecedor.id);
  return rows.map((r) => ({
    cnpj: r.cnpj,
    nome: r.razaoSocial,
    telefone: r.telefone ?? "—",
    email: r.email ?? "—",
    ativo: r.status === "Ativo",
  }));
});

export const getContratos = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({ c: s.contratoTelefonia, fornecedor: s.fornecedor.razaoSocial })
    .from(s.contratoTelefonia)
    .innerJoin(s.fornecedor, s.eq(s.fornecedor.id, s.contratoTelefonia.fornecedorId))
    .orderBy(s.contratoTelefonia.id);
  const fornecedores = await db
    .select({ nome: s.fornecedor.razaoSocial })
    .from(s.fornecedor)
    .orderBy(s.fornecedor.id);
  return {
    fornecedores: fornecedores.map((f) => f.nome),
    rows: rows.map(({ c, fornecedor }) => ({
      id: c.id,
      // O número do contrato vem do nome do PDF (contratos/012-2023.pdf → 012/2023).
      numero: (c.contratoPdf.split("/").pop() ?? "").replace(/\.pdf$/i, "").replace("-", "/"),
      fornecedor,
      objeto: c.objetoContrato,
      fim: fmtDate(c.dataFimVigencia),
      valor: brl(c.valorMensal),
      status: c.status,
    })),
  };
});

export const getFuncionarios = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({ f: s.funcionario, setor: s.setor.nome })
    .from(s.funcionario)
    .innerJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
    .orderBy(s.funcionario.id);
  const setores = await db.select({ nome: s.setor.nome }).from(s.setor).orderBy(s.setor.id);
  return {
    setores: setores.map((x) => x.nome),
    rows: rows.map(({ f, setor }) => ({
      matricula: f.matricula,
      nome: f.nomeCompleto,
      setor,
      email: f.email ?? "—",
      ativo: f.status === "Ativo",
    })),
  };
});

export const getEquipe = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({ u: s.usuario, f: s.funcionario })
    .from(s.usuario)
    .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.usuario.funcionarioId))
    .orderBy(s.usuario.id);

  const usuariosExistentes = await db
    .select({ funcionarioId: s.usuario.funcionarioId })
    .from(s.usuario);
  const idsJaCadastrados = new Set(usuariosExistentes.map((u) => u.funcionarioId));

  const todosFuncionarios = await db
    .select({ id: s.funcionario.id, nome: s.funcionario.nomeCompleto })
    .from(s.funcionario)
    .where(s.eq(s.funcionario.status, "Ativo"))
    .orderBy(s.funcionario.nomeCompleto);

  const funcionariosDisponiveis = todosFuncionarios
    .filter((f) => !idsJaCadastrados.has(f.id))
    .map((x) => x.nome);

  return {
    funcionarios: funcionariosDisponiveis,
    todosFuncionarios: todosFuncionarios.map((x) => x.nome),
    rows: rows.map(({ u, f }) => ({
      id: u.id,
      nome: f.nomeCompleto,
      email: f.email ?? "—",
      perfil: u.perfilAcesso,
      matricula: f.matricula,
      ativo: u.status === "Ativo",
    })),
  };
});

export const getAparelhos = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db.select().from(s.aparelhoFixo).orderBy(s.aparelhoFixo.id);
  const fornecedores = await db
    .select({ nome: s.fornecedor.razaoSocial })
    .from(s.fornecedor)
    .orderBy(s.fornecedor.id);
  return {
    fornecedores: fornecedores.map((f) => f.nome),
    rows: rows.map((r) => ({
      id: r.id,
      modelo: `${r.marca} ${r.modelo}`,
      ip: r.enderecoIp ?? "—",
      local: r.localizacao ?? "—",
      estado: r.statusOperacional,
    })),
  };
});

export const getCelulares = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({ c: s.celularMovel, resp: s.funcionario.nomeCompleto, setor: s.setor.nome })
    .from(s.celularMovel)
    .leftJoin(
      s.emprestimo,
      s.and(
        s.eq(s.emprestimo.celularMovelId, s.celularMovel.id),
        s.isNull(s.emprestimo.dataDevolucaoCelular),
      ),
    )
    .leftJoin(s.funcionario, s.eq(s.funcionario.id, s.emprestimo.funcionarioId))
    .leftJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
    .orderBy(s.celularMovel.id);
  return rows.map(({ c, resp, setor }) => ({
    imei: c.imei,
    modelo: `${c.marca} ${c.modelo}`,
    resp: resp ?? "—",
    setor: setor ?? "Almoxarifado de TI",
    estado: c.statusOperacional,
  }));
});

export const getChips = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({
      c: s.chipOperadora,
      operadora: s.fornecedor.razaoSocial,
      contratoObjeto: s.contratoTelefonia.objetoContrato,
    })
    .from(s.chipOperadora)
    .innerJoin(s.fornecedor, s.eq(s.fornecedor.id, s.chipOperadora.fornecedorId))
    .leftJoin(
      s.contratoTelefonia,
      s.eq(s.contratoTelefonia.id, s.chipOperadora.contratoTelefoniaId),
    )
    .orderBy(s.chipOperadora.id);

  const fornecedores = await db
    .select({ nome: s.fornecedor.razaoSocial })
    .from(s.fornecedor)
    .orderBy(s.fornecedor.id);
  const contratos = await db
    .select({ id: s.contratoTelefonia.id, objeto: s.contratoTelefonia.objetoContrato })
    .from(s.contratoTelefonia)
    .orderBy(s.contratoTelefonia.id);

  return {
    fornecedores: fornecedores.map((f) => f.nome),
    contratos: contratos.map((c) => `CT-${String(c.id).padStart(4, "0")} · ${c.objeto}`),
    rows: rows.map(({ c, operadora, contratoObjeto }) => ({
      id: c.id,
      linha: c.numero,
      numero: c.numero,
      iccid: c.iccid,
      imsi: c.imsi,
      ban: c.ban ?? "—",
      banRaw: c.ban ?? "",
      dataAtivacao: c.dataAtivacao ?? "",
      dataAtivacaoFmt: c.dataAtivacao ? fmtDate(c.dataAtivacao) : "—",
      operadora,
      fornecedorNome: operadora,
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
      status: c.status,
      observacoes: c.observacoes ?? "",
    })),
  };
});

export const getLogs = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({ l: s.logSistema, usuario: s.funcionario.nomeCompleto })
    .from(s.logSistema)
    .leftJoin(s.usuario, s.eq(s.usuario.id, s.logSistema.usuarioId))
    .leftJoin(s.funcionario, s.eq(s.funcionario.id, s.usuario.funcionarioId))
    .orderBy(s.desc(s.logSistema.dataHora));
  return rows.map(({ l, usuario }) => ({
    id: String(l.id),
    data: fmtDateTime(l.dataHora, true),
    usuario: usuario ?? "Sistema",
    acao: l.acaoRealizada,
    alvo: l.detalhes ?? l.moduloAfetado,
  }));
});

export const getRamais = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({ r: s.ramal, setor: s.setor.nome, dot: s.dotacao, ap: s.aparelhoFixo })
    .from(s.ramal)
    .innerJoin(s.setor, s.eq(s.setor.id, s.ramal.setorId))
    .innerJoin(s.dotacao, s.eq(s.dotacao.id, s.ramal.dotacaoId))
    .leftJoin(s.aparelhoFixo, s.eq(s.aparelhoFixo.id, s.ramal.aparelhoFixoId))
    .orderBy(s.ramal.numero);
  const setores = await db.select({ nome: s.setor.nome }).from(s.setor).orderBy(s.setor.id);
  const dotacoes = await db.select().from(s.dotacao).orderBy(s.dotacao.nome);
  const livres = await db
    .select({ ap: s.aparelhoFixo })
    .from(s.aparelhoFixo)
    .leftJoin(s.ramal, s.eq(s.ramal.aparelhoFixoId, s.aparelhoFixo.id))
    .where(s.isNull(s.ramal.id))
    .orderBy(s.aparelhoFixo.id);
  return {
    setores: setores.map((x) => x.nome),
    dotacoes: dotacoes.map((d) => ({
      value: d.nome,
      label: `${d.nome} · ${d.finalidade ?? ""} — ${d.secretariaResponsavel}`,
    })),
    aparelhosLivres: livres.map(({ ap }) => ({
      value: ap.enderecoIp ?? "",
      label: `${ap.enderecoIp ?? "sem IP"} · ${ap.localizacao ?? ""}`,
    })),
    rows: rows.map(({ r, setor, dot, ap }) => ({
      n: r.numero,
      setor,
      dot: dot.nome,
      virtual: r.ehVirtual,
      aparelho: ap ? `${ap.marca} ${ap.modelo} · ${ap.enderecoIp ?? ""}` : "—",
      ok: r.status === "Ativo",
    })),
  };
});

export const getDashboard = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const todos = await db.select({ status: s.ramal.status }).from(s.ramal);
  const abertos = await db
    .select({
      i: s.registroInatividade,
      r: s.ramal,
      setor: s.setor.nome,
      ip: s.aparelhoFixo.enderecoIp,
    })
    .from(s.registroInatividade)
    .innerJoin(s.ramal, s.eq(s.ramal.id, s.registroInatividade.ramalId))
    .innerJoin(s.setor, s.eq(s.setor.id, s.ramal.setorId))
    .leftJoin(s.aparelhoFixo, s.eq(s.aparelhoFixo.id, s.ramal.aparelhoFixoId))
    .where(s.isNull(s.registroInatividade.dataHoraFim))
    .orderBy(s.registroInatividade.dataHoraInicio);
  const now = Date.now();
  return {
    total: todos.length,
    ativos: todos.filter((t) => t.status === "Ativo").length,
    inativos: todos.filter((t) => t.status !== "Ativo").length,
    setoresCriticos: new Set(abertos.map((a) => a.setor)).size,
    offline: abertos.map(({ i, r, setor, ip }) => ({
      ramal: r.numero,
      setor,
      tipo: r.ehVirtual ? "Virtual" : "Físico IP",
      ip: r.ehVirtual ? `sip:${r.numero}@pbx.pm.gov.br` : (ip ?? "—"),
      falhas: r.falhasConsecutivas,
      inicio: fmtDateTime(i.dataHoraInicio),
      tempo: fmtDuration(now - i.dataHoraInicio.getTime()),
    })),
  };
});

export const getInatividade = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const rows = await db
    .select({
      i: s.registroInatividade,
      r: s.ramal,
      setor: s.setor.nome,
      ap: s.aparelhoFixo,
      fornecedor: s.fornecedor.razaoSocial,
    })
    .from(s.registroInatividade)
    .innerJoin(s.ramal, s.eq(s.ramal.id, s.registroInatividade.ramalId))
    .innerJoin(s.setor, s.eq(s.setor.id, s.ramal.setorId))
    .leftJoin(s.aparelhoFixo, s.eq(s.aparelhoFixo.id, s.ramal.aparelhoFixoId))
    .leftJoin(s.fornecedor, s.eq(s.fornecedor.id, s.aparelhoFixo.fornecedorId));
  const now = Date.now();
  const items = rows
    .map(({ i, r, setor, ap, fornecedor }) => {
      const ms = (i.dataHoraFim ?? new Date(now)).getTime() - i.dataHoraInicio.getTime();
      return {
        id: i.id,
        r: r.numero,
        ap: ap ? `${ap.marca} ${ap.modelo} · ${fornecedor ?? ""}` : "Softphone",
        setor,
        queda: fmtDateTime(i.dataHoraInicio),
        ret: i.dataHoraFim ? fmtDateTime(i.dataHoraFim) : null,
        horas: Math.floor(ms / 3_600_000),
        ms,
      };
    })
    .sort((a, b) => b.ms - a.ms);
  return {
    totalHoras: items.reduce((acc, x) => acc + x.horas, 0),
    rows: items.map(({ ms, horas, ...x }) => ({ ...x, total: `${fmtDuration(ms)} (${horas}h)` })),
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

  const totalFixos = aparelhosFixos.length;
  const fixosEmUso = aparelhosFixos.filter((a) => a.statusOperacional === "Em Uso").length;
  const fixosDisponiveis = aparelhosFixos.filter((a) => a.statusOperacional === "Disponível").length;
  const fixosOutros = totalFixos - fixosEmUso - fixosDisponiveis;

  const totalCelulares = celularesMoveis.length;
  const celularesEmprestados = celularesMoveis.filter((c) => c.statusOperacional === "Emprestado").length;
  const celularesDisponiveis = celularesMoveis.filter((c) => c.statusOperacional === "Disponível").length;
  const celularesOutros = totalCelulares - celularesEmprestados - celularesDisponiveis;

  const totalChips = chipsOperadora.length;
  const chipsAtivos = chipsOperadora.filter((c) => c.status === "Ativo").length;
  const chipsDisponiveis = chipsOperadora.filter((c) => c.status === "Disponível").length;
  const chipsOutros = totalChips - chipsAtivos - chipsDisponiveis;

  const totalGeral = totalFixos + totalCelulares + totalChips;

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
      fixos: {
        total: totalFixos,
        emUso: fixosEmUso,
        disponiveis: fixosDisponiveis,
        outros: fixosOutros,
      },
      celulares: {
        total: totalCelulares,
        emprestados: celularesEmprestados,
        disponiveis: celularesDisponiveis,
        outros: celularesOutros,
      },
      chips: {
        total: totalChips,
        ativos: chipsAtivos,
        disponiveis: chipsDisponiveis,
        outros: chipsOutros,
      },
      totalGeral,
    },
    rows,
  };
});

export const getConsulta = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const setores = await db.select().from(s.setor).orderBy(s.setor.nome);
  const ramais = await db
    .select({ numero: s.ramal.numero, setorId: s.ramal.setorId })
    .from(s.ramal)
    .where(s.eq(s.ramal.status, "Ativo"))
    .orderBy(s.ramal.numero);
  return setores
    .map((st) => ({
      setor: st.nome,
      sec: st.secretaria,
      ramais: ramais.filter((r) => r.setorId === st.id).map((r) => r.numero),
    }))
    .filter((c) => c.ramais.length > 0);
});

export const getEmprestimoOpcoes = createServerFn({ method: "GET" }).handler(async () => {
  const { db, s } = await ctx();
  const celulares = await db
    .select()
    .from(s.celularMovel)
    .where(s.eq(s.celularMovel.statusOperacional, "Disponível"));
  const chips = await db
    .select()
    .from(s.chipOperadora)
    .where(s.eq(s.chipOperadora.status, "Disponível"));

  const funcionariosRows = await db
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
    .where(s.eq(s.funcionario.status, "Ativo"))
    .orderBy(s.funcionario.nomeCompleto);

  const emprestimosEmAberto = await db
    .select({
      funcionarioId: s.emprestimo.funcionarioId,
      imei: s.celularMovel.imei,
      numero: s.chipOperadora.numero,
      devCelular: s.emprestimo.dataDevolucaoCelular,
      devChip: s.emprestimo.dataDevolucaoChip,
    })
    .from(s.emprestimo)
    .leftJoin(s.celularMovel, s.eq(s.celularMovel.id, s.emprestimo.celularMovelId))
    .leftJoin(s.chipOperadora, s.eq(s.chipOperadora.id, s.emprestimo.chipOperadoraId));

  const pendenciasMap = new Map<number, string[]>();
  for (const emp of emprestimosEmAberto) {
    const list = pendenciasMap.get(emp.funcionarioId) ?? [];
    if (emp.imei && !emp.devCelular) list.push(`Celular IMEI ${emp.imei}`);
    if (emp.numero && !emp.devChip) list.push(`Chip ${emp.numero}`);
    if (list.length > 0) pendenciasMap.set(emp.funcionarioId, list);
  }

  const servidores = funcionariosRows.map((f) => {
    const pend = pendenciasMap.get(f.id) ?? [];
    return {
      id: f.id,
      nome: f.nome,
      matricula: f.matricula,
      cpf: f.cpf,
      email: f.email ?? "—",
      setor: f.setor ?? "—",
      pendencia: pend.length ? pend.join(", ") : null,
    };
  });

  const lista = await db
    .select({
      id: s.emprestimo.id,
      funcionarioId: s.funcionario.id,
      servidor: s.funcionario.nomeCompleto,
      matricula: s.funcionario.matricula,
      cpf: s.funcionario.cpf,
      email: s.funcionario.email,
      setor: s.setor.nome,
      imei: s.celularMovel.imei,
      marca: s.celularMovel.marca,
      modelo: s.celularMovel.modelo,
      chip: s.chipOperadora.numero,
      iccid: s.chipOperadora.iccid,
      dataEntrega: s.emprestimo.dataEntrega,
      devolucaoPrevista: s.emprestimo.dataDevolucaoPrevista,
      conservacaoEntrega: s.emprestimo.conservacaoEntrega,
      conservacaoDevolucao: s.emprestimo.conservacaoDevolucao,
      observacoes: s.emprestimo.observacoes,
      termoResponsabilidadePdf: s.emprestimo.termoResponsabilidadePdf,
      devCelular: s.emprestimo.dataDevolucaoCelular,
      devChip: s.emprestimo.dataDevolucaoChip,
    })
    .from(s.emprestimo)
    .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.emprestimo.funcionarioId))
    .leftJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
    .leftJoin(s.celularMovel, s.eq(s.celularMovel.id, s.emprestimo.celularMovelId))
    .leftJoin(s.chipOperadora, s.eq(s.chipOperadora.id, s.emprestimo.chipOperadoraId))
    .orderBy(s.emprestimo.id);

  return {
    servidores,
    emprestimos: lista.map((e) => {
      const pendente =
        (e.imei !== null && e.devCelular === null) || (e.chip !== null && e.devChip === null);
      return {
        id: e.id,
        funcionarioId: e.funcionarioId,
        servidor: e.servidor,
        matricula: e.matricula,
        cpf: e.cpf,
        email: e.email ?? "—",
        setor: e.setor ?? "—",
        celularImei: e.imei,
        celularMarca: e.marca,
        celularModelo: e.modelo,
        celularLabel: e.imei ? `${e.marca ?? ""} ${e.modelo ?? ""} · IMEI ${e.imei}`.trim() : null,
        chipNumero: e.chip,
        chipIccid: e.iccid,
        chipLabel: e.chip ? `${e.chip} · ICCID ${e.iccid ?? ""}`.trim() : null,
        dataEntregaRaw: e.dataEntrega,
        devolucaoPrevistaRaw: e.devolucaoPrevista ?? "",
        conservacaoEntrega: e.conservacaoEntrega ?? "Bom",
        conservacaoDevolucao: e.conservacaoDevolucao ?? "—",
        observacoes: e.observacoes ?? "",
        termoPdf: e.termoResponsabilidadePdf,
        itens:
          [e.imei ? `Celular ${e.imei}` : null, e.chip ? `Chip ${e.chip}` : null]
            .filter(Boolean)
            .join(" + ") || "—",
        celularPendente: e.imei !== null && e.devCelular === null ? e.imei : null,
        chipPendente: e.chip !== null && e.devChip === null ? e.chip : null,
        entrega: fmtDate(e.dataEntrega),
        previsto: e.devolucaoPrevista ? fmtDate(e.devolucaoPrevista) : "—",
        devCelularFormatada: e.devCelular ? fmtDate(e.devCelular) : null,
        devChipFormatada: e.devChip ? fmtDate(e.devChip) : null,
        status: pendente
          ? e.devCelular !== null || e.devChip !== null
            ? "Devolução parcial"
            : "Em uso"
          : "Devolvido",
      };
    }),
    celulares: celulares.map((c) => ({
      value: c.imei,
      label: `${c.marca} ${c.modelo} · IMEI ${c.imei}`,
    })),
    chips: chips.map((c) => ({ value: c.numero, label: `${c.numero} · ICCID ${c.iccid}` })),
  };
});

export const buscarServidor = createServerFn({ method: "POST" })
  .validator(z.object({ q: z.string() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const q = data.q.trim();
    if (!q) return null;
    // CPF é gravado com máscara; aceita também a digitação só com números.
    const dig = q.replace(/\D/g, "");
    const cpfMasked =
      dig.length === 11 ? `${dig.slice(0, 3)}.${dig.slice(3, 6)}.${dig.slice(6, 9)}-${dig.slice(9)}` : q;
    const found = await db
      .select({ f: s.funcionario, setor: s.setor.nome })
      .from(s.funcionario)
      .innerJoin(s.setor, s.eq(s.setor.id, s.funcionario.setorId))
      .where(
        s.or(
          s.ilike(s.funcionario.nomeCompleto, `%${q}%`),
          s.ilike(s.funcionario.matricula, `%${q}%`),
          s.eq(s.funcionario.cpf, q),
          s.eq(s.funcionario.cpf, cpfMasked),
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
        p.numero ? `Chip ${p.numero}` : null,
      ])
      .filter((x): x is string => x !== null);
    return {
      id: hit.f.id,
      nome: hit.f.nomeCompleto,
      matricula: hit.f.matricula,
      cpf: hit.f.cpf,
      email: hit.f.email ?? "—",
      setor: hit.setor,
      pendencia: itens.length ? itens.join(", ") : null,
    };
  });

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
    secretaria: d.secretariaResponsavel,
    ramais: Number(ramais),
  }));
});
