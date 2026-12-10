import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { normalizeCnpj, stripDigits } from "@/lib/masks";
import { MAX_ANEXO_BYTES } from "@/lib/domain";

const ctx = async () => {
  const [{ db }, schema, orm] = await Promise.all([
    import("./db"),
    import("../../drizzle/schema"),
    import("drizzle-orm"),
  ]);
  return { db, s: { ...schema, ...orm } };
};

async function hashPassword(password: string) {
  const { randomBytes, scryptSync } = await import("node:crypto");
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}

async function registrarRevisao(
  db: Awaited<ReturnType<typeof ctx>>["db"],
  s: Awaited<ReturnType<typeof ctx>>["s"],
  params: {
    entidade: string;
    entidadeId: number;
    operacao: "CRIACAO" | "ALTERACAO" | "EXCLUSAO";
    atorLogin?: string | undefined;
    resumo: string;
    dados?: Record<string, unknown>;
  },
) {
  const login = params.atorLogin?.trim() || "sistema";
  // Nunca registra campos sensíveis (@NotAudited no telefonar)
  const sanitized: Record<string, unknown> = {};
  if (params.dados) {
    for (const [k, v] of Object.entries(params.dados)) {
      if (k === "senhaHash" || k === "senha" || k === "senhaSip") continue;
      sanitized[k] = v;
    }
  }
  let usuarioNome = login;
  if (login !== "sistema") {
    const found = await db
      .select({ nome: s.funcionario.nomeCompleto })
      .from(s.usuario)
      .innerJoin(s.funcionario, s.eq(s.funcionario.id, s.usuario.funcionarioId))
      .where(s.eq(s.usuario.login, login))
      .limit(1);
    if (found[0]) usuarioNome = found[0].nome;
  }
  await db.insert(s.auditoriaRevisao).values({
    entidade: params.entidade,
    entidadeId: params.entidadeId,
    operacao: params.operacao,
    usuarioLogin: login,
    usuarioNome,
    dataHora: new Date(),
    resumo: params.resumo,
    dadosJson: JSON.stringify(sanitized),
  });
}

function parseBool(v: unknown, fallback = true): boolean {
  if (typeof v === "boolean") return v;
  if (v === "Ativo" || v === "true" || v === "Sim") return true;
  if (v === "Inativo" || v === "false" || v === "Não") return false;
  return fallback;
}

const ipv4OrIpv6 =
  /^(?:(?:25[0-5]|2[0-4]\d|1?\d{1,2})(?:\.(?!$)|$)){4}$|^((([0-9A-Fa-f]{1,4}:){1,6}:)|(([0-9A-Fa-f]{1,4}:){7}))([0-9A-Fa-f]{1,4})$/;

// ==================== FORNECEDORES ====================

const fornecedorInput = z.object({
  id: z.number().optional(),
  razaoSocial: z.string().trim().min(1, "Razão social é obrigatória").max(150),
  cnpj: z.string().trim().min(1, "CNPJ é obrigatório"),
  email: z.string().trim().email("E-mail inválido").max(100),
  telefone: z.string().optional(),
  urlSite: z.string().optional(),
  emailSuporte: z.string().optional(),
  telefoneSuporte: z.string().optional(),
  urlSiteSuporte: z.string().optional(),
  ativo: z.union([z.boolean(), z.string()]).optional(),
  observacoes: z.string().optional(),
  atorLogin: z.string().optional(),
});

function validarFornecedorDados(data: z.infer<typeof fornecedorInput>) {
  const cnpjLimpo = normalizeCnpj(data.cnpj);
  if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpjLimpo)) {
    throw new Error("CNPJ inválido. Informe 14 caracteres alfanuméricos (12 letras/dígitos + 2 dígitos verificadores).");
  }
  const tel = data.telefone ? stripDigits(data.telefone) : "";
  if (tel && !/^\d{10,11}$/.test(tel)) {
    throw new Error("Telefone deve conter 10 ou 11 dígitos numéricos (com DDD).");
  }
  const telSup = data.telefoneSuporte ? stripDigits(data.telefoneSuporte) : "";
  if (telSup && !/^(?:\d{8}|\d{10,11})$/.test(telSup)) {
    throw new Error("Telefone de suporte deve conter 8 dígitos (ex.: 4003-0000) ou 10-11 dígitos.");
  }
  return { cnpjLimpo, tel: tel || null, telSup: telSup || null };
}

export const criarFornecedor = createServerFn({ method: "POST" })
  .validator(fornecedorInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const { cnpjLimpo, tel, telSup } = validarFornecedorDados(data);
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [inserted] = await db
      .insert(s.fornecedor)
      .values({
        razaoSocial: data.razaoSocial,
        cnpj: cnpjLimpo,
        email: data.email,
        telefone: tel,
        urlSite: data.urlSite?.trim() || null,
        emailSuporte: data.emailSuporte?.trim() || null,
        telefoneSuporte: telSup,
        urlSiteSuporte: data.urlSiteSuporte?.trim() || null,
        ativo,
        observacoes: data.observacoes?.trim() || null,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    await registrarRevisao(db, s, {
      entidade: "Fornecedor",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Fornecedor '${inserted.razaoSocial}' (CNPJ ${inserted.cnpj}) cadastrado.`,
      dados: { razaoSocial: inserted.razaoSocial, cnpj: inserted.cnpj, ativo: inserted.ativo },
    });
    return inserted;
  });

export const editarFornecedor = createServerFn({ method: "POST" })
  .validator(fornecedorInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const { cnpjLimpo, tel, telSup } = validarFornecedorDados(data);
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [updated] = await db
      .update(s.fornecedor)
      .set({
        razaoSocial: data.razaoSocial,
        cnpj: cnpjLimpo,
        email: data.email,
        telefone: tel,
        urlSite: data.urlSite?.trim() || null,
        emailSuporte: data.emailSuporte?.trim() || null,
        telefoneSuporte: telSup,
        urlSiteSuporte: data.urlSiteSuporte?.trim() || null,
        ativo,
        observacoes: data.observacoes?.trim() || null,
        version: s.sql`${s.fornecedor.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.fornecedor.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "Fornecedor",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Fornecedor '${updated.razaoSocial}' atualizado.`,
      dados: { razaoSocial: updated.razaoSocial, cnpj: updated.cnpj, ativo: updated.ativo },
    });
    return updated;
  });

export const excluirFornecedor = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [ct, ap, ch] = await Promise.all([
      db.select({ id: s.contratoTelefonia.id }).from(s.contratoTelefonia).where(s.eq(s.contratoTelefonia.fornecedorId, data.id)).limit(1),
      db.select({ id: s.aparelhoFixo.id }).from(s.aparelhoFixo).where(s.eq(s.aparelhoFixo.fornecedorId, data.id)).limit(1),
      db.select({ id: s.chipOperadora.id }).from(s.chipOperadora).where(s.eq(s.chipOperadora.fornecedorId, data.id)).limit(1),
    ]);
    if (ct.length || ap.length || ch.length) {
      throw new Error("Não é possível excluir este fornecedor pois existem contratos, aparelhos ou chips vinculados. Inative-o no cadastro.");
    }
    const [deleted] = await db.delete(s.fornecedor).where(s.eq(s.fornecedor.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Fornecedor",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Fornecedor '${deleted.razaoSocial}' excluído.`,
        dados: { razaoSocial: deleted.razaoSocial, cnpj: deleted.cnpj },
      });
    }
    return deleted;
  });

// ==================== MARCAS ====================

const marcaInput = z.object({
  id: z.number().optional(),
  nome: z.string().trim().min(1, "Nome da marca é obrigatório").max(60),
  tipo: z.enum(["CELULAR", "APARELHO_FIXO"]),
  atorLogin: z.string().optional(),
});

export const criarMarca = createServerFn({ method: "POST" })
  .validator(marcaInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const dup = await db
      .select({ id: s.marca.id })
      .from(s.marca)
      .where(s.and(s.ilike(s.marca.nome, data.nome), s.eq(s.marca.tipo, data.tipo)))
      .limit(1);
    if (dup.length) throw new Error("Já existe uma marca com este nome para o tipo selecionado.");
    const ator = data.atorLogin || "sistema";
    const [inserted] = await db
      .insert(s.marca)
      .values({ nome: data.nome, tipo: data.tipo, createdBy: ator, updatedBy: ator })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");
    await registrarRevisao(db, s, {
      entidade: "Marca",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Marca '${inserted.nome}' (${inserted.tipo}) cadastrada.`,
      dados: { nome: inserted.nome, tipo: inserted.tipo },
    });
    return inserted;
  });

export const editarMarca = createServerFn({ method: "POST" })
  .validator(marcaInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const dup = await db
      .select({ id: s.marca.id })
      .from(s.marca)
      .where(
        s.and(
          s.ilike(s.marca.nome, data.nome),
          s.eq(s.marca.tipo, data.tipo),
          s.ne(s.marca.id, data.id),
        ),
      )
      .limit(1);
    if (dup.length) throw new Error("Já existe outra marca com este nome e tipo.");
    const ator = data.atorLogin || "sistema";
    const [updated] = await db
      .update(s.marca)
      .set({
        nome: data.nome,
        tipo: data.tipo,
        version: s.sql`${s.marca.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.marca.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");
    await registrarRevisao(db, s, {
      entidade: "Marca",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Marca '${updated.nome}' (${updated.tipo}) atualizada.`,
      dados: { nome: updated.nome, tipo: updated.tipo },
    });
    return updated;
  });

export const excluirMarca = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [ap, cel] = await Promise.all([
      db.select({ id: s.aparelhoFixo.id }).from(s.aparelhoFixo).where(s.eq(s.aparelhoFixo.marcaId, data.id)).limit(1),
      db.select({ id: s.celularMovel.id }).from(s.celularMovel).where(s.eq(s.celularMovel.marcaId, data.id)).limit(1),
    ]);
    if (ap.length || cel.length) {
      throw new Error("Não é possível excluir esta marca pois existem aparelhos ou celulares vinculados.");
    }
    const [deleted] = await db.delete(s.marca).where(s.eq(s.marca.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Marca",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Marca '${deleted.nome}' (${deleted.tipo}) excluída.`,
        dados: { nome: deleted.nome, tipo: deleted.tipo },
      });
    }
    return deleted;
  });

// ==================== SETORES ====================

const setorInput = z.object({
  id: z.number().optional(),
  nome: z.string().trim().min(1, "Nome do setor é obrigatório").max(100),
  secretaria: z.string().trim().min(1, "Secretaria é obrigatória").max(100),
  editadoLocalmente: z.boolean().optional(),
  atorLogin: z.string().optional(),
});

export const criarSetor = createServerFn({ method: "POST" })
  .validator(setorInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const ator = data.atorLogin || "sistema";
    const [inserted] = await db
      .insert(s.setor)
      .values({
        nome: data.nome,
        secretaria: data.secretaria,
        editadoLocalmente: data.editadoLocalmente ?? true,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");
    await registrarRevisao(db, s, {
      entidade: "Setor",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Setor '${inserted.nome}' (${inserted.secretaria}) cadastrado.`,
      dados: { nome: inserted.nome, secretaria: inserted.secretaria, editadoLocalmente: inserted.editadoLocalmente },
    });
    return inserted;
  });

export const editarSetor = createServerFn({ method: "POST" })
  .validator(setorInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const ator = data.atorLogin || "sistema";
    const [updated] = await db
      .update(s.setor)
      .set({
        nome: data.nome,
        secretaria: data.secretaria,
        editadoLocalmente: data.editadoLocalmente ?? true,
        version: s.sql`${s.setor.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.setor.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");
    await registrarRevisao(db, s, {
      entidade: "Setor",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Setor '${updated.nome}' atualizado (editadoLocalmente=${updated.editadoLocalmente}).`,
      dados: { nome: updated.nome, secretaria: updated.secretaria, editadoLocalmente: updated.editadoLocalmente },
    });
    return updated;
  });

export const excluirSetor = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [fn, rm] = await Promise.all([
      db.select({ id: s.funcionario.id }).from(s.funcionario).where(s.eq(s.funcionario.setorId, data.id)).limit(1),
      db.select({ id: s.ramal.id }).from(s.ramal).where(s.eq(s.ramal.setorId, data.id)).limit(1),
    ]);
    if (fn.length || rm.length) {
      throw new Error("Não é possível excluir este setor pois existem funcionários ou ramais vinculados.");
    }
    const [deleted] = await db.delete(s.setor).where(s.eq(s.setor.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Setor",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Setor '${deleted.nome}' excluído.`,
        dados: { nome: deleted.nome, secretaria: deleted.secretaria },
      });
    }
    return deleted;
  });

// ==================== GRUPOS DE PERMISSÃO ====================

const grupoPermissaoInput = z.object({
  id: z.number().optional(),
  nome: z.string().trim().min(1, "Nome do grupo é obrigatório").max(60),
  permissoes: z.array(z.object({ modulo: z.string(), acao: z.string() })),
  atorLogin: z.string().optional(),
});

export const criarGrupoPermissao = createServerFn({ method: "POST" })
  .validator(grupoPermissaoInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const dup = await db.select({ id: s.grupoPermissao.id }).from(s.grupoPermissao).where(s.ilike(s.grupoPermissao.nome, data.nome)).limit(1);
    if (dup.length) throw new Error("Já existe um grupo de permissão com este nome.");
    const ator = data.atorLogin || "sistema";
    const [inserted] = await db
      .insert(s.grupoPermissao)
      .values({ nome: data.nome, createdBy: ator, updatedBy: ator })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    if (data.permissoes.length > 0) {
      await db.insert(s.grupoPermissaoPermissao).values(
        data.permissoes.map((p) => ({
          grupoPermissaoId: inserted.id,
          modulo: p.modulo,
          acao: p.acao,
        })),
      );
    }

    await registrarRevisao(db, s, {
      entidade: "GrupoPermissao",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Grupo '${inserted.nome}' criado com ${data.permissoes.length} permissões.`,
      dados: { nome: inserted.nome, totalPermissoes: data.permissoes.length },
    });
    return inserted;
  });

export const editarGrupoPermissao = createServerFn({ method: "POST" })
  .validator(grupoPermissaoInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const dup = await db
      .select({ id: s.grupoPermissao.id })
      .from(s.grupoPermissao)
      .where(s.and(s.ilike(s.grupoPermissao.nome, data.nome), s.ne(s.grupoPermissao.id, data.id)))
      .limit(1);
    if (dup.length) throw new Error("Já existe outro grupo de permissão com este nome.");
    const ator = data.atorLogin || "sistema";

    const [updated] = await db
      .update(s.grupoPermissao)
      .set({
        nome: data.nome,
        version: s.sql`${s.grupoPermissao.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.grupoPermissao.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await db
      .delete(s.grupoPermissaoPermissao)
      .where(s.eq(s.grupoPermissaoPermissao.grupoPermissaoId, data.id));

    if (data.permissoes.length > 0) {
      await db.insert(s.grupoPermissaoPermissao).values(
        data.permissoes.map((p) => ({
          grupoPermissaoId: data.id,
          modulo: p.modulo,
          acao: p.acao,
        })),
      );
    }

    await registrarRevisao(db, s, {
      entidade: "GrupoPermissao",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Matriz do grupo '${updated.nome}' atualizada (${data.permissoes.length} permissões).`,
      dados: { nome: updated.nome, totalPermissoes: data.permissoes.length },
    });
    return updated;
  });

export const excluirGrupoPermissao = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const u = await db.select({ id: s.usuario.id }).from(s.usuario).where(s.eq(s.usuario.grupoPermissaoId, data.id)).limit(1);
    if (u.length) {
      throw new Error("Não é possível excluir um grupo que possui usuários vinculados.");
    }
    const [deleted] = await db.delete(s.grupoPermissao).where(s.eq(s.grupoPermissao.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "GrupoPermissao",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Grupo de permissão '${deleted.nome}' excluído.`,
        dados: { nome: deleted.nome },
      });
    }
    return deleted;
  });

// ==================== CONTRATOS E ANEXOS (1:N) ====================

const contratoInput = z.object({
  id: z.number().optional(),
  fornecedorNome: z.string().min(1, "Fornecedor é obrigatório"),
  objetoContrato: z.string().trim().min(1, "Objeto do contrato é obrigatório").max(200),
  valorMensal: z.union([z.string(), z.number()]),
  quantidadeAparelhosFixos: z.union([z.string(), z.number()]),
  dataInicioVigencia: z.string().min(1, "Início da vigência é obrigatório"),
  dataFimVigencia: z.string().min(1, "Fim da vigência é obrigatório"),
  metricasSla: z.string().optional(),
  ativo: z.union([z.boolean(), z.string()]).optional(),
  novosAnexos: z
    .array(z.object({ nome: z.string(), tamanho: z.number().nonnegative() }))
    .optional(),
  atorLogin: z.string().optional(),
});

function parseContratoValores(data: z.infer<typeof contratoInput>) {
  const valor = Number(String(data.valorMensal).replace(",", "."));
  if (Number.isNaN(valor) || valor < 0) throw new Error("Valor mensal inválido.");
  const qtd = Number(data.quantidadeAparelhosFixos);
  if (Number.isNaN(qtd) || qtd < 0) throw new Error("Quantidade de aparelhos fixos deve ser >= 0.");
  if (data.dataFimVigencia < data.dataInicioVigencia) {
    throw new Error("A data de fim da vigência não pode ser anterior ao início.");
  }
  for (const a of data.novosAnexos ?? []) {
    if (a.tamanho > MAX_ANEXO_BYTES) {
      throw new Error(`O arquivo '${a.nome}' excede o limite de 10 MB.`);
    }
  }
  return { valor: valor.toFixed(2), qtd: Math.floor(qtd) };
}

export const criarContrato = createServerFn({ method: "POST" })
  .validator(contratoInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const forn = await db.query.fornecedor.findFirst({
      where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
    });
    if (!forn) throw new Error("Fornecedor não encontrado.");
    const { valor, qtd } = parseContratoValores(data);
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [inserted] = await db
      .insert(s.contratoTelefonia)
      .values({
        fornecedorId: forn.id,
        objetoContrato: data.objetoContrato,
        valorMensal: valor,
        quantidadeAparelhosFixos: qtd,
        dataInicioVigencia: data.dataInicioVigencia,
        dataFimVigencia: data.dataFimVigencia,
        metricasSla: data.metricasSla?.trim() || null,
        ativo,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    if (data.novosAnexos?.length) {
      await db.insert(s.anexo).values(
        data.novosAnexos.map((a) => ({
          contratoTelefoniaId: inserted.id,
          nome: a.nome,
          caminhoAnexo: `anexos/contratos/${inserted.id}-${a.nome.replace(/[^A-Za-z0-9._-]/g, "_")}`,
          tamanho: a.tamanho,
          tipoAnexo: "CONTRATO",
          createdBy: ator,
          updatedBy: ator,
        })),
      );
    }

    await registrarRevisao(db, s, {
      entidade: "ContratoTelefonia",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Contrato CT-${String(inserted.id).padStart(4, "0")} (${forn.razaoSocial}) criado.`,
      dados: { fornecedor: forn.razaoSocial, objeto: inserted.objetoContrato, valorMensal: valor, ativo },
    });
    return inserted;
  });

export const editarContrato = createServerFn({ method: "POST" })
  .validator(contratoInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const forn = await db.query.fornecedor.findFirst({
      where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
    });
    if (!forn) throw new Error("Fornecedor não encontrado.");
    const { valor, qtd } = parseContratoValores(data);
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [updated] = await db
      .update(s.contratoTelefonia)
      .set({
        fornecedorId: forn.id,
        objetoContrato: data.objetoContrato,
        valorMensal: valor,
        quantidadeAparelhosFixos: qtd,
        dataInicioVigencia: data.dataInicioVigencia,
        dataFimVigencia: data.dataFimVigencia,
        metricasSla: data.metricasSla?.trim() || null,
        ativo,
        version: s.sql`${s.contratoTelefonia.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.contratoTelefonia.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    if (data.novosAnexos?.length) {
      await db.insert(s.anexo).values(
        data.novosAnexos.map((a) => ({
          contratoTelefoniaId: updated.id,
          nome: a.nome,
          caminhoAnexo: `anexos/contratos/${updated.id}-${Date.now()}-${a.nome.replace(/[^A-Za-z0-9._-]/g, "_")}`,
          tamanho: a.tamanho,
          tipoAnexo: "CONTRATO",
          createdBy: ator,
          updatedBy: ator,
        })),
      );
    }

    await registrarRevisao(db, s, {
      entidade: "ContratoTelefonia",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Contrato CT-${String(updated.id).padStart(4, "0")} atualizado.`,
      dados: { fornecedor: forn.razaoSocial, objeto: updated.objetoContrato, valorMensal: valor, ativo },
    });
    return updated;
  });

export const removerAnexo = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [deleted] = await db.delete(s.anexo).where(s.eq(s.anexo.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Anexo",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Anexo '${deleted.nome ?? deleted.caminhoAnexo}' removido.`,
        dados: { nome: deleted.nome, tipoAnexo: deleted.tipoAnexo },
      });
    }
    return deleted;
  });

export const excluirContrato = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [ap, ch] = await Promise.all([
      db.select({ id: s.aparelhoFixo.id }).from(s.aparelhoFixo).where(s.eq(s.aparelhoFixo.contratoTelefoniaId, data.id)).limit(1),
      db.select({ id: s.chipOperadora.id }).from(s.chipOperadora).where(s.eq(s.chipOperadora.contratoTelefoniaId, data.id)).limit(1),
    ]);
    if (ap.length || ch.length) {
      throw new Error("Não é possível excluir este contrato pois há aparelhos ou chips vinculados. Marque-o como Inativo.");
    }
    const [deleted] = await db.delete(s.contratoTelefonia).where(s.eq(s.contratoTelefonia.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "ContratoTelefonia",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Contrato CT-${String(deleted.id).padStart(4, "0")} excluído.`,
        dados: { objeto: deleted.objetoContrato },
      });
    }
    return deleted;
  });

// ==================== FUNCIONÁRIOS ====================

const funcionarioInput = z.object({
  id: z.number().optional(),
  setorNome: z.string().min(1, "Setor é obrigatório"),
  matricula: z.string().trim().min(1, "Matrícula é obrigatória").max(20),
  nomeCompleto: z.string().trim().min(1, "Nome completo é obrigatório").max(150),
  cpf: z.string().trim().min(1, "CPF é obrigatório"),
  email: z.string().optional(),
  ramalContato: z.string().optional(),
  ativo: z.union([z.boolean(), z.string()]).optional(),
  atorLogin: z.string().optional(),
});

export const criarFuncionario = createServerFn({ method: "POST" })
  .validator(funcionarioInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const st = await db.query.setor.findFirst({ where: s.eq(s.setor.nome, data.setorNome) });
    if (!st) throw new Error("Setor não encontrado.");
    const cpfLimpo = stripDigits(data.cpf);
    if (!/^\d{11}$/.test(cpfLimpo)) throw new Error("CPF deve conter exatamente 11 dígitos.");
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [inserted] = await db
      .insert(s.funcionario)
      .values({
        setorId: st.id,
        matricula: data.matricula,
        nomeCompleto: data.nomeCompleto,
        cpf: cpfLimpo,
        email: data.email?.trim() || null,
        ramalContato: data.ramalContato?.trim() || null,
        ativo,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    await registrarRevisao(db, s, {
      entidade: "Funcionario",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Funcionário '${inserted.nomeCompleto}' (Mat. ${inserted.matricula}) cadastrado.`,
      dados: { matricula: inserted.matricula, nomeCompleto: inserted.nomeCompleto, setor: st.nome, ativo },
    });
    return inserted;
  });

export const editarFuncionario = createServerFn({ method: "POST" })
  .validator(funcionarioInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const st = await db.query.setor.findFirst({ where: s.eq(s.setor.nome, data.setorNome) });
    if (!st) throw new Error("Setor não encontrado.");
    const cpfLimpo = stripDigits(data.cpf);
    if (!/^\d{11}$/.test(cpfLimpo)) throw new Error("CPF deve conter exatamente 11 dígitos.");
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [updated] = await db
      .update(s.funcionario)
      .set({
        setorId: st.id,
        matricula: data.matricula,
        nomeCompleto: data.nomeCompleto,
        cpf: cpfLimpo,
        email: data.email?.trim() || null,
        ramalContato: data.ramalContato?.trim() || null,
        ativo,
        version: s.sql`${s.funcionario.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.funcionario.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "Funcionario",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Funcionário '${updated.nomeCompleto}' atualizado.`,
      dados: { matricula: updated.matricula, nomeCompleto: updated.nomeCompleto, setor: st.nome, ativo },
    });
    return updated;
  });

export const excluirFuncionario = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [u, emp] = await Promise.all([
      db.select({ id: s.usuario.id }).from(s.usuario).where(s.eq(s.usuario.funcionarioId, data.id)).limit(1),
      db.select({ id: s.emprestimo.id }).from(s.emprestimo).where(s.eq(s.emprestimo.funcionarioId, data.id)).limit(1),
    ]);
    if (u.length || emp.length) {
      throw new Error("Não é possível excluir este funcionário pois ele possui usuário do sistema ou histórico de empréstimos.");
    }
    const [deleted] = await db.delete(s.funcionario).where(s.eq(s.funcionario.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Funcionario",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Funcionário '${deleted.nomeCompleto}' excluído.`,
        dados: { matricula: deleted.matricula, nomeCompleto: deleted.nomeCompleto },
      });
    }
    return deleted;
  });

// ==================== APARELHOS FIXOS ====================

const aparelhoInput = z.object({
  id: z.number().optional(),
  fornecedorNome: z.string().min(1, "Fornecedor é obrigatório"),
  contratoObjeto: z.string().optional(),
  marcaNome: z.string().min(1, "Marca é obrigatória"),
  modelo: z.string().trim().min(1, "Modelo é obrigatório").max(60),
  tecnologia: z.enum(["A", "APP", "DIGITAL", "HFA", "R", "SIP", "V"]),
  enderecoIp: z.string().optional(),
  localizacao: z.string().trim().min(1, "Localização é obrigatória").max(150),
  statusConservacao: z.enum(["OTIMO", "BOM", "REGULAR", "RUIM", "PESSIMO"]),
  statusOperacional: z.enum(["DISPONIVEL", "EM_USO", "EM_MANUTENCAO", "COM_DEFEITO"]),
  observacoes: z.string().optional(),
  atorLogin: z.string().optional(),
});

function parseContratoId(contratoObjeto?: string): number | null {
  if (!contratoObjeto || contratoObjeto === "(Nenhum)") return null;
  const m = contratoObjeto.match(/^CT-(\d+)/);
  return m ? Number(m[1]) : null;
}

export const criarAparelho = createServerFn({ method: "POST" })
  .validator(aparelhoInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const ip = data.enderecoIp?.trim() || null;
    if (ip && !ipv4OrIpv6.test(ip)) throw new Error("Endereço IP inválido (use IPv4 ou IPv6).");
    const [forn, marcaRow] = await Promise.all([
      db.query.fornecedor.findFirst({ where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome) }),
      db.query.marca.findFirst({
        where: s.and(s.eq(s.marca.nome, data.marcaNome), s.eq(s.marca.tipo, "APARELHO_FIXO")),
      }),
    ]);
    if (!forn) throw new Error("Fornecedor não encontrado.");
    if (!marcaRow) throw new Error("Marca de aparelho fixo não encontrada.");
    const ator = data.atorLogin || "sistema";

    const [inserted] = await db
      .insert(s.aparelhoFixo)
      .values({
        fornecedorId: forn.id,
        contratoTelefoniaId: parseContratoId(data.contratoObjeto),
        marcaId: marcaRow.id,
        modelo: data.modelo,
        tecnologia: data.tecnologia,
        enderecoIp: ip,
        localizacao: data.localizacao,
        statusConservacao: data.statusConservacao,
        statusOperacional: data.statusOperacional,
        observacoes: data.observacoes?.trim() || null,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    await registrarRevisao(db, s, {
      entidade: "AparelhoFixo",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Aparelho fixo ${marcaRow.nome} ${inserted.modelo} (${ip ?? "sem IP"}) cadastrado.`,
      dados: { marca: marcaRow.nome, modelo: inserted.modelo, tecnologia: inserted.tecnologia, enderecoIp: ip, statusOperacional: inserted.statusOperacional },
    });
    return inserted;
  });

export const editarAparelho = createServerFn({ method: "POST" })
  .validator(aparelhoInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const ip = data.enderecoIp?.trim() || null;
    if (ip && !ipv4OrIpv6.test(ip)) throw new Error("Endereço IP inválido (use IPv4 ou IPv6).");
    const [forn, marcaRow] = await Promise.all([
      db.query.fornecedor.findFirst({ where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome) }),
      db.query.marca.findFirst({
        where: s.and(s.eq(s.marca.nome, data.marcaNome), s.eq(s.marca.tipo, "APARELHO_FIXO")),
      }),
    ]);
    if (!forn) throw new Error("Fornecedor não encontrado.");
    if (!marcaRow) throw new Error("Marca de aparelho fixo não encontrada.");
    const ator = data.atorLogin || "sistema";

    const [updated] = await db
      .update(s.aparelhoFixo)
      .set({
        fornecedorId: forn.id,
        contratoTelefoniaId: parseContratoId(data.contratoObjeto),
        marcaId: marcaRow.id,
        modelo: data.modelo,
        tecnologia: data.tecnologia,
        enderecoIp: ip,
        localizacao: data.localizacao,
        statusConservacao: data.statusConservacao,
        statusOperacional: data.statusOperacional,
        observacoes: data.observacoes?.trim() || null,
        version: s.sql`${s.aparelhoFixo.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.aparelhoFixo.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "AparelhoFixo",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Aparelho fixo ${marcaRow.nome} ${updated.modelo} atualizado.`,
      dados: { marca: marcaRow.nome, modelo: updated.modelo, tecnologia: updated.tecnologia, statusOperacional: updated.statusOperacional },
    });
    return updated;
  });

export const excluirAparelho = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const rm = await db.select({ id: s.ramal.id }).from(s.ramal).where(s.eq(s.ramal.aparelhoFixoId, data.id)).limit(1);
    if (rm.length) {
      throw new Error("Não é possível excluir este aparelho pois ele está vinculado a um ramal.");
    }
    const [deleted] = await db.delete(s.aparelhoFixo).where(s.eq(s.aparelhoFixo.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "AparelhoFixo",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Aparelho fixo '${deleted.modelo}' (${deleted.enderecoIp ?? "sem IP"}) excluído.`,
        dados: { modelo: deleted.modelo, enderecoIp: deleted.enderecoIp },
      });
    }
    return deleted;
  });

// ==================== CELULARES MÓVEIS ====================

const celularInput = z.object({
  id: z.number().optional(),
  imei: z.string().trim().regex(/^\d{15}$/, "IMEI deve conter exatamente 15 dígitos numéricos"),
  marcaNome: z.string().min(1, "Marca é obrigatória"),
  modelo: z.string().trim().min(1, "Modelo é obrigatório").max(60),
  dataAquisicao: z.string().optional(),
  statusConservacao: z.enum(["OTIMO", "BOM", "REGULAR", "RUIM", "PESSIMO"]),
  statusOperacional: z.enum(["DISPONIVEL", "EM_USO", "EM_MANUTENCAO", "COM_DEFEITO"]),
  observacoes: z.string().optional(),
  atorLogin: z.string().optional(),
});

export const criarCelular = createServerFn({ method: "POST" })
  .validator(celularInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const hoje = new Date().toISOString().slice(0, 10);
    if (data.dataAquisicao && data.dataAquisicao > hoje) {
      throw new Error("A data de aquisição não pode ser futura.");
    }
    const marcaRow = await db.query.marca.findFirst({
      where: s.and(s.eq(s.marca.nome, data.marcaNome), s.eq(s.marca.tipo, "CELULAR")),
    });
    if (!marcaRow) throw new Error("Marca de celular não encontrada.");
    const ator = data.atorLogin || "sistema";

    const [inserted] = await db
      .insert(s.celularMovel)
      .values({
        imei: data.imei,
        marcaId: marcaRow.id,
        modelo: data.modelo,
        dataAquisicao: data.dataAquisicao || null,
        statusConservacao: data.statusConservacao,
        statusOperacional: data.statusOperacional,
        observacoes: data.observacoes?.trim() || null,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    await registrarRevisao(db, s, {
      entidade: "CelularMovel",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Celular ${marcaRow.nome} ${inserted.modelo} (IMEI ${inserted.imei}) cadastrado.`,
      dados: { imei: inserted.imei, marca: marcaRow.nome, modelo: inserted.modelo, statusOperacional: inserted.statusOperacional },
    });
    return inserted;
  });

export const editarCelular = createServerFn({ method: "POST" })
  .validator(celularInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const hoje = new Date().toISOString().slice(0, 10);
    if (data.dataAquisicao && data.dataAquisicao > hoje) {
      throw new Error("A data de aquisição não pode ser futura.");
    }
    const marcaRow = await db.query.marca.findFirst({
      where: s.and(s.eq(s.marca.nome, data.marcaNome), s.eq(s.marca.tipo, "CELULAR")),
    });
    if (!marcaRow) throw new Error("Marca de celular não encontrada.");
    const ator = data.atorLogin || "sistema";

    const [updated] = await db
      .update(s.celularMovel)
      .set({
        imei: data.imei,
        marcaId: marcaRow.id,
        modelo: data.modelo,
        dataAquisicao: data.dataAquisicao || null,
        statusConservacao: data.statusConservacao,
        statusOperacional: data.statusOperacional,
        observacoes: data.observacoes?.trim() || null,
        version: s.sql`${s.celularMovel.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.celularMovel.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "CelularMovel",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Celular ${marcaRow.nome} ${updated.modelo} (IMEI ${updated.imei}) atualizado.`,
      dados: { imei: updated.imei, marca: marcaRow.nome, modelo: updated.modelo, statusOperacional: updated.statusOperacional },
    });
    return updated;
  });

export const excluirCelular = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const emp = await db.select({ id: s.emprestimo.id }).from(s.emprestimo).where(s.eq(s.emprestimo.celularMovelId, data.id)).limit(1);
    if (emp.length) {
      throw new Error("Não é possível excluir este celular pois há histórico de empréstimos vinculados.");
    }
    const [deleted] = await db.delete(s.celularMovel).where(s.eq(s.celularMovel.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "CelularMovel",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Celular IMEI ${deleted.imei} excluído.`,
        dados: { imei: deleted.imei, modelo: deleted.modelo },
      });
    }
    return deleted;
  });

// ==================== CHIPS DE OPERADORA ====================

const chipInput = z.object({
  id: z.number().optional(),
  fornecedorNome: z.string().min(1, "Operadora/Fornecedor é obrigatório"),
  contratoObjeto: z.string().optional(),
  numero: z.string().min(1, "Número da linha é obrigatório"),
  iccid: z.string().min(1, "ICCID é obrigatório"),
  imsi: z.string().min(1, "IMSI é obrigatório"),
  ban: z.string().optional(),
  dataAtivacao: z.string().optional(),
  planoDados: z.string().optional(),
  franquiaVoz: z.string().optional(),
  cicloFaturamentoInicio: z.string().optional(),
  cicloFaturamentoFim: z.string().optional(),
  ativo: z.union([z.boolean(), z.string()]).optional(),
  observacoes: z.string().optional(),
  atorLogin: z.string().optional(),
});

function validarChipDados(data: z.infer<typeof chipInput>) {
  const numero = stripDigits(data.numero);
  if (!/^\d{10,11}$/.test(numero)) throw new Error("O número do chip deve conter 10 ou 11 dígitos numéricos (com DDD).");
  const iccid = stripDigits(data.iccid);
  if (!/^\d{18,22}$/.test(iccid)) throw new Error("O ICCID deve conter entre 18 e 22 dígitos numéricos.");
  const imsi = stripDigits(data.imsi);
  if (!/^\d{14,15}$/.test(imsi)) throw new Error("O IMSI deve conter 14 ou 15 dígitos numéricos.");
  const ban = data.ban?.trim() || null;
  if (ban && !/^[A-Za-z0-9./-]+$/.test(ban)) throw new Error("O BAN contém caracteres inválidos.");
  return { numero, iccid, imsi, ban };
}

export const criarChip = createServerFn({ method: "POST" })
  .validator(chipInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const { numero, iccid, imsi, ban } = validarChipDados(data);
    const forn = await db.query.fornecedor.findFirst({ where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome) });
    if (!forn) throw new Error("Fornecedor não encontrado.");
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [inserted] = await db
      .insert(s.chipOperadora)
      .values({
        fornecedorId: forn.id,
        contratoTelefoniaId: parseContratoId(data.contratoObjeto),
        numero,
        iccid,
        imsi,
        ban,
        dataAtivacao: data.dataAtivacao || null,
        planoDados: data.planoDados?.trim() || null,
        franquiaVoz: data.franquiaVoz?.trim() || null,
        cicloFaturamentoInicio: data.cicloFaturamentoInicio || null,
        cicloFaturamentoFim: data.cicloFaturamentoFim || null,
        ativo,
        observacoes: data.observacoes?.trim() || null,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    await registrarRevisao(db, s, {
      entidade: "ChipOperadora",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Chip ${inserted.numero} (ICCID ${inserted.iccid}) cadastrado.`,
      dados: { numero: inserted.numero, iccid: inserted.iccid, ativo },
    });
    return inserted;
  });

export const editarChip = createServerFn({ method: "POST" })
  .validator(chipInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const { numero, iccid, imsi, ban } = validarChipDados(data);
    const forn = await db.query.fornecedor.findFirst({ where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome) });
    if (!forn) throw new Error("Fornecedor não encontrado.");
    const ator = data.atorLogin || "sistema";
    const ativo = parseBool(data.ativo, true);

    const [updated] = await db
      .update(s.chipOperadora)
      .set({
        fornecedorId: forn.id,
        contratoTelefoniaId: parseContratoId(data.contratoObjeto),
        numero,
        iccid,
        imsi,
        ban,
        dataAtivacao: data.dataAtivacao || null,
        planoDados: data.planoDados?.trim() || null,
        franquiaVoz: data.franquiaVoz?.trim() || null,
        cicloFaturamentoInicio: data.cicloFaturamentoInicio || null,
        cicloFaturamentoFim: data.cicloFaturamentoFim || null,
        ativo,
        observacoes: data.observacoes?.trim() || null,
        version: s.sql`${s.chipOperadora.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.chipOperadora.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "ChipOperadora",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Chip ${updated.numero} atualizado.`,
      dados: { numero: updated.numero, iccid: updated.iccid, ativo },
    });
    return updated;
  });

export const excluirChip = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const emp = await db.select({ id: s.emprestimo.id }).from(s.emprestimo).where(s.eq(s.emprestimo.chipOperadoraId, data.id)).limit(1);
    if (emp.length) {
      throw new Error("Não é possível excluir este chip pois há histórico de empréstimos vinculados. Inative-o no cadastro.");
    }
    const [deleted] = await db.delete(s.chipOperadora).where(s.eq(s.chipOperadora.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "ChipOperadora",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Chip ${deleted.numero} excluído.`,
        dados: { numero: deleted.numero, iccid: deleted.iccid },
      });
    }
    return deleted;
  });

// ==================== RAMAIS ====================

const ramalInput = z.object({
  id: z.number().optional(),
  numero: z.string().trim().regex(/^\d{3,11}$/, "Número do ramal deve conter entre 3 e 11 dígitos"),
  setorNome: z.string().min(1, "Setor é obrigatório"),
  dotacaoNome: z.string().min(1, "Dotação é obrigatória"),
  ehVirtual: z.boolean(),
  aparelhoFixoId: z.number().nullable().optional(),
  senhaSip: z.string().optional(),
  ativo: z.boolean().default(true),
  observacoes: z.string().optional(),
  atorLogin: z.string().optional(),
});

export const criarRamal = createServerFn({ method: "POST" })
  .validator(ramalInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [st, dt] = await Promise.all([
      db.query.setor.findFirst({ where: s.eq(s.setor.nome, data.setorNome) }),
      db.query.dotacao.findFirst({ where: s.eq(s.dotacao.nome, data.dotacaoNome) }),
    ]);
    if (!st) throw new Error("Setor não encontrado.");
    if (!dt) throw new Error("Dotação não encontrada.");
    const apId = data.ehVirtual ? null : (data.aparelhoFixoId ?? null);
    if (!data.ehVirtual && !apId) {
      throw new Error("Ramais físicos exigem um aparelho fixo vinculado.");
    }
    const ator = data.atorLogin || "sistema";

    const [inserted] = await db
      .insert(s.ramal)
      .values({
        numero: data.numero,
        setorId: st.id,
        dotacaoId: dt.id,
        ehVirtual: data.ehVirtual,
        aparelhoFixoId: apId,
        senhaSip: data.senhaSip?.trim() || null,
        ativo: data.ativo,
        statusMonitoramento: "NAO_VERIFICADO",
        observacoes: data.observacoes?.trim() || null,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    if (apId) {
      await db
        .update(s.aparelhoFixo)
        .set({ statusOperacional: "EM_USO", updatedBy: ator, updatedAt: new Date() })
        .where(s.eq(s.aparelhoFixo.id, apId));
    }

    await registrarRevisao(db, s, {
      entidade: "Ramal",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Ramal ${inserted.numero} (${inserted.ehVirtual ? "Virtual" : "Físico"}) cadastrado em ${st.nome}.`,
      dados: { numero: inserted.numero, setor: st.nome, dotacao: dt.nome, ehVirtual: inserted.ehVirtual, ativo: inserted.ativo },
    });
    return inserted;
  });

export const editarRamal = createServerFn({ method: "POST" })
  .validator(ramalInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const atual = await db.query.ramal.findFirst({ where: s.eq(s.ramal.id, data.id) });
    if (!atual) throw new Error("Ramal não encontrado.");
    const [st, dt] = await Promise.all([
      db.query.setor.findFirst({ where: s.eq(s.setor.nome, data.setorNome) }),
      db.query.dotacao.findFirst({ where: s.eq(s.dotacao.nome, data.dotacaoNome) }),
    ]);
    if (!st) throw new Error("Setor não encontrado.");
    if (!dt) throw new Error("Dotação não encontrada.");
    const novoApId = data.ehVirtual ? null : (data.aparelhoFixoId ?? null);
    if (!data.ehVirtual && !novoApId) {
      throw new Error("Ramais físicos exigem um aparelho fixo vinculado.");
    }
    const ator = data.atorLogin || "sistema";

    const updateSet: Record<string, unknown> = {
      numero: data.numero,
      setorId: st.id,
      dotacaoId: dt.id,
      ehVirtual: data.ehVirtual,
      aparelhoFixoId: novoApId,
      ativo: data.ativo,
      observacoes: data.observacoes?.trim() || null,
      version: s.sql`${s.ramal.version} + 1`,
      updatedBy: ator,
      updatedAt: new Date(),
    };
    if (data.senhaSip && data.senhaSip.trim().length > 0) {
      updateSet["senhaSip"] = data.senhaSip.trim();
    }

    const [updated] = await db
      .update(s.ramal)
      .set(updateSet)
      .where(s.eq(s.ramal.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    if (atual.aparelhoFixoId && atual.aparelhoFixoId !== novoApId) {
      await db
        .update(s.aparelhoFixo)
        .set({ statusOperacional: "DISPONIVEL", updatedBy: ator, updatedAt: new Date() })
        .where(s.eq(s.aparelhoFixo.id, atual.aparelhoFixoId));
    }
    if (novoApId && novoApId !== atual.aparelhoFixoId) {
      await db
        .update(s.aparelhoFixo)
        .set({ statusOperacional: "EM_USO", updatedBy: ator, updatedAt: new Date() })
        .where(s.eq(s.aparelhoFixo.id, novoApId));
    }

    await registrarRevisao(db, s, {
      entidade: "Ramal",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Ramal ${updated.numero} atualizado.`,
      dados: { numero: updated.numero, setor: st.nome, ehVirtual: updated.ehVirtual, ativo: updated.ativo },
    });
    return updated;
  });

export const excluirRamal = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const inc = await db.select({ id: s.registroInatividade.id }).from(s.registroInatividade).where(s.eq(s.registroInatividade.ramalId, data.id)).limit(1);
    if (inc.length) {
      throw new Error("Não é possível excluir este ramal pois existem registros de inatividade vinculados. Inative-o no cadastro.");
    }
    const [deleted] = await db.delete(s.ramal).where(s.eq(s.ramal.id, data.id)).returning();
    if (deleted?.aparelhoFixoId) {
      await db
        .update(s.aparelhoFixo)
        .set({ statusOperacional: "DISPONIVEL", updatedAt: new Date() })
        .where(s.eq(s.aparelhoFixo.id, deleted.aparelhoFixoId));
    }
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Ramal",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Ramal ${deleted.numero} excluído.`,
        dados: { numero: deleted.numero },
      });
    }
    return deleted;
  });

// ==================== USUÁRIOS ====================

const usuarioInput = z.object({
  id: z.number().optional(),
  funcionarioNome: z.string().optional(),
  grupoPermissaoId: z.number({ required_error: "Grupo de permissão é obrigatório" }),
  login: z
    .string()
    .trim()
    .min(3, "Login deve ter entre 3 e 60 caracteres")
    .max(60)
    .regex(/^[A-Za-z0-9._@-]+$/, "Login deve conter apenas letras, números e '.', '_', '-' ou '@'"),
  senha: z.string().optional(),
  autenticacaoAd: z.boolean().default(false),
  ativo: z.boolean().default(true),
  credencialExpirada: z.string().min(1, "Data de expiração da credencial é obrigatória"),
  tempoLimiteMinutos: z.number().positive("Tempo limite deve ser positivo").default(30),
  atorLogin: z.string().optional(),
});

export const criarUsuario = createServerFn({ method: "POST" })
  .validator(usuarioInput.extend({ funcionarioNome: z.string().min(1, "Funcionário é obrigatório") }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const func = await db.query.funcionario.findFirst({
      where: s.eq(s.funcionario.nomeCompleto, data.funcionarioNome),
    });
    if (!func) throw new Error("Funcionário não encontrado.");
    if (!data.autenticacaoAd && (!data.senha || data.senha.trim().length < 4)) {
      throw new Error("Para usuários locais (sem AD), informe uma senha com ao menos 4 caracteres.");
    }
    const ator = data.atorLogin || "sistema";

    const [inserted] = await db
      .insert(s.usuario)
      .values({
        funcionarioId: func.id,
        grupoPermissaoId: data.grupoPermissaoId,
        login: data.login,
        senhaHash: data.autenticacaoAd ? null : await hashPassword(data.senha!),
        autenticacaoAd: data.autenticacaoAd,
        ativo: data.ativo,
        credencialExpirada: data.credencialExpirada,
        tempoLimiteSessao: Math.round(data.tempoLimiteMinutos * 60),
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    await registrarRevisao(db, s, {
      entidade: "Usuario",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Usuário '${inserted.login}' (${func.nomeCompleto}) criado (${inserted.autenticacaoAd ? "AD/LDAP" : "Local"}).`,
      dados: { login: inserted.login, grupoPermissaoId: inserted.grupoPermissaoId, autenticacaoAd: inserted.autenticacaoAd, ativo: inserted.ativo },
    });
    return inserted;
  });

export const editarUsuario = createServerFn({ method: "POST" })
  .validator(usuarioInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const ator = data.atorLogin || "sistema";
    const updateSet: Record<string, unknown> = {
      grupoPermissaoId: data.grupoPermissaoId,
      login: data.login,
      autenticacaoAd: data.autenticacaoAd,
      ativo: data.ativo,
      credencialExpirada: data.credencialExpirada,
      tempoLimiteSessao: Math.round(data.tempoLimiteMinutos * 60),
      version: s.sql`${s.usuario.version} + 1`,
      updatedBy: ator,
      updatedAt: new Date(),
    };
    if (data.autenticacaoAd) {
      updateSet["senhaHash"] = null;
    } else if (data.senha && data.senha.trim().length > 0) {
      updateSet["senhaHash"] = await hashPassword(data.senha);
    }

    const [updated] = await db
      .update(s.usuario)
      .set(updateSet)
      .where(s.eq(s.usuario.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "Usuario",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Usuário '${updated.login}' atualizado.`,
      dados: { login: updated.login, grupoPermissaoId: updated.grupoPermissaoId, autenticacaoAd: updated.autenticacaoAd, ativo: updated.ativo },
    });
    return updated;
  });

export const alternarStatusUsuario = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), ativo: z.boolean(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const ator = data.atorLogin || "sistema";
    const [updated] = await db
      .update(s.usuario)
      .set({
        ativo: data.ativo,
        version: s.sql`${s.usuario.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.usuario.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    await registrarRevisao(db, s, {
      entidade: "Usuario",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Usuário '${updated.login}' ${data.ativo ? "reabilitado" : "desabilitado"}.`,
      dados: { login: updated.login, ativo: data.ativo },
    });
    return updated;
  });

// ==================== EMPRÉSTIMOS E DEVOLUÇÕES ====================

export const criarEmprestimo = createServerFn({ method: "POST" })
  .validator(
    z.object({
      funcionarioId: z.number({ required_error: "Funcionário é obrigatório" }),
      celularImei: z.string().optional(),
      chipNumero: z.string().optional(),
      dataEntrega: z.string().min(1, "Data de entrega é obrigatória"),
      dataDevolucaoPrevista: z.string().optional(),
      conservacaoEntrega: z.enum(["OTIMO", "BOM", "REGULAR", "RUIM", "PESSIMO"]).default("BOM"),
      termoNome: z.string().optional(),
      termoTamanho: z.number().nonnegative().optional(),
      observacoes: z.string().optional(),
      atorLogin: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    if (!data.celularImei && !data.chipNumero) {
      throw new Error("Selecione ao menos um celular ou chip para o empréstimo.");
    }
    if (data.termoTamanho && data.termoTamanho > MAX_ANEXO_BYTES) {
      throw new Error("O Termo de Responsabilidade excede o limite de 10 MB.");
    }

    const func = await db.query.funcionario.findFirst({ where: s.eq(s.funcionario.id, data.funcionarioId) });
    if (!func) throw new Error("Servidor não encontrado.");

    const atorLogin = data.atorLogin || "ana.costa";
    let responsavelUsuario = await db.query.usuario.findFirst({ where: s.eq(s.usuario.login, atorLogin) });
    if (!responsavelUsuario) responsavelUsuario = await db.query.usuario.findFirst();
    if (!responsavelUsuario) throw new Error("Nenhum usuário registrado no sistema.");

    let celId: number | null = null;
    if (data.celularImei) {
      const cel = await db.query.celularMovel.findFirst({ where: s.eq(s.celularMovel.imei, data.celularImei) });
      if (!cel) throw new Error("Celular não encontrado.");
      if (cel.statusOperacional !== "DISPONIVEL") throw new Error("O celular selecionado não está disponível.");
      celId = cel.id;
    }

    let chipId: number | null = null;
    if (data.chipNumero) {
      const chipNum = stripDigits(data.chipNumero);
      const chip = await db.query.chipOperadora.findFirst({ where: s.eq(s.chipOperadora.numero, chipNum) });
      if (!chip) throw new Error("Chip não encontrado.");
      if (!chip.ativo) throw new Error("O chip selecionado está inativo.");
      const emAberto = await db
        .select({ id: s.emprestimo.id })
        .from(s.emprestimo)
        .where(s.and(s.eq(s.emprestimo.chipOperadoraId, chip.id), s.isNull(s.emprestimo.dataDevolucaoChip)))
        .limit(1);
      if (emAberto.length) throw new Error("O chip selecionado já está em um empréstimo em aberto.");
      chipId = chip.id;
    }

    const [inserted] = await db
      .insert(s.emprestimo)
      .values({
        funcionarioId: func.id,
        usuarioId: responsavelUsuario.id,
        celularMovelId: celId,
        chipOperadoraId: chipId,
        dataEntrega: data.dataEntrega,
        dataDevolucaoPrevista: data.dataDevolucaoPrevista || null,
        conservacaoEntrega: data.conservacaoEntrega,
        observacoes: data.observacoes?.trim() || null,
        createdBy: atorLogin,
        updatedBy: atorLogin,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");

    if (celId !== null) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "EM_USO", updatedBy: atorLogin, updatedAt: new Date() })
        .where(s.eq(s.celularMovel.id, celId));
    }

    const nomeArquivo = data.termoNome?.trim() || `Termo_${func.matricula}_${data.dataEntrega}.pdf`;
    await db.insert(s.anexo).values({
      emprestimoId: inserted.id,
      nome: nomeArquivo,
      caminhoAnexo: `anexos/termos/${inserted.id}-${nomeArquivo.replace(/[^A-Za-z0-9._-]/g, "_")}`,
      tamanho: data.termoTamanho ?? 245_760,
      tipoAnexo: "TERMO_RESPONSABILIDADE",
      createdBy: atorLogin,
      updatedBy: atorLogin,
    });

    await registrarRevisao(db, s, {
      entidade: "Emprestimo",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin,
      resumo: `Empréstimo #${inserted.id} concedido a ${func.nomeCompleto}.`,
      dados: { funcionario: func.nomeCompleto, celularImei: data.celularImei ?? null, chipNumero: data.chipNumero ?? null, conservacaoEntrega: data.conservacaoEntrega },
    });
    return inserted;
  });

export const editarEmprestimo = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number(),
      funcionarioId: z.number(),
      celularImei: z.string().optional(),
      chipNumero: z.string().optional(),
      dataEntrega: z.string().min(1),
      dataDevolucaoPrevista: z.string().optional(),
      conservacaoEntrega: z.enum(["OTIMO", "BOM", "REGULAR", "RUIM", "PESSIMO"]).default("BOM"),
      termoNome: z.string().optional(),
      termoTamanho: z.number().nonnegative().optional(),
      observacoes: z.string().optional(),
      atorLogin: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    if (!data.celularImei && !data.chipNumero) {
      throw new Error("Selecione ao menos um celular ou chip para o empréstimo.");
    }
    const emp = await db.query.emprestimo.findFirst({ where: s.eq(s.emprestimo.id, data.id) });
    if (!emp) throw new Error("Empréstimo não encontrado.");

    const totalmenteDevolvido =
      (emp.celularMovelId === null || emp.dataDevolucaoCelular !== null) &&
      (emp.chipOperadoraId === null || emp.dataDevolucaoChip !== null);
    if (totalmenteDevolvido) {
      throw new Error("Não é permitido editar um empréstimo já totalmente devolvido.");
    }

    const func = await db.query.funcionario.findFirst({ where: s.eq(s.funcionario.id, data.funcionarioId) });
    if (!func) throw new Error("Servidor não encontrado.");
    const atorLogin = data.atorLogin || "sistema";

    let novoCelId: number | null = null;
    if (data.celularImei) {
      const cel = await db.query.celularMovel.findFirst({ where: s.eq(s.celularMovel.imei, data.celularImei) });
      if (!cel) throw new Error("Celular não encontrado.");
      if (cel.id !== emp.celularMovelId && cel.statusOperacional !== "DISPONIVEL") {
        throw new Error("O celular selecionado não está disponível.");
      }
      novoCelId = cel.id;
    }

    let novoChipId: number | null = null;
    if (data.chipNumero) {
      const chipNum = stripDigits(data.chipNumero);
      const chip = await db.query.chipOperadora.findFirst({ where: s.eq(s.chipOperadora.numero, chipNum) });
      if (!chip) throw new Error("Chip não encontrado.");
      if (chip.id !== emp.chipOperadoraId) {
        if (!chip.ativo) throw new Error("O chip selecionado está inativo.");
        const emAberto = await db
          .select({ id: s.emprestimo.id })
          .from(s.emprestimo)
          .where(s.and(s.eq(s.emprestimo.chipOperadoraId, chip.id), s.isNull(s.emprestimo.dataDevolucaoChip)))
          .limit(1);
        if (emAberto.length) throw new Error("O chip selecionado já está em uso.");
      }
      novoChipId = chip.id;
    }

    if (emp.celularMovelId && emp.celularMovelId !== novoCelId && emp.dataDevolucaoCelular === null) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "DISPONIVEL", updatedBy: atorLogin, updatedAt: new Date() })
        .where(s.eq(s.celularMovel.id, emp.celularMovelId));
    }
    if (novoCelId && novoCelId !== emp.celularMovelId) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "EM_USO", updatedBy: atorLogin, updatedAt: new Date() })
        .where(s.eq(s.celularMovel.id, novoCelId));
    }

    const [updated] = await db
      .update(s.emprestimo)
      .set({
        funcionarioId: func.id,
        celularMovelId: novoCelId,
        chipOperadoraId: novoChipId,
        dataEntrega: data.dataEntrega,
        dataDevolucaoPrevista: data.dataDevolucaoPrevista || null,
        conservacaoEntrega: data.conservacaoEntrega,
        observacoes: data.observacoes?.trim() || null,
        version: s.sql`${s.emprestimo.version} + 1`,
        updatedBy: atorLogin,
        updatedAt: new Date(),
      })
      .where(s.eq(s.emprestimo.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    if (data.termoNome) {
      const termoExist = await db.query.anexo.findFirst({ where: s.eq(s.anexo.emprestimoId, emp.id) });
      if (termoExist) {
        await db
          .update(s.anexo)
          .set({
            nome: data.termoNome,
            caminhoAnexo: `anexos/termos/${emp.id}-${data.termoNome.replace(/[^A-Za-z0-9._-]/g, "_")}`,
            tamanho: data.termoTamanho ?? termoExist.tamanho,
            updatedBy: atorLogin,
            updatedAt: new Date(),
          })
          .where(s.eq(s.anexo.id, termoExist.id));
      } else {
        await db.insert(s.anexo).values({
          emprestimoId: emp.id,
          nome: data.termoNome,
          caminhoAnexo: `anexos/termos/${emp.id}-${data.termoNome.replace(/[^A-Za-z0-9._-]/g, "_")}`,
          tamanho: data.termoTamanho ?? 245_760,
          tipoAnexo: "TERMO_RESPONSABILIDADE",
          createdBy: atorLogin,
          updatedBy: atorLogin,
        });
      }
    }

    await registrarRevisao(db, s, {
      entidade: "Emprestimo",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin,
      resumo: `Empréstimo #${updated.id} (${func.nomeCompleto}) atualizado.`,
      dados: { funcionario: func.nomeCompleto, celularMovelId: novoCelId, chipOperadoraId: novoChipId },
    });
    return updated;
  });

export const devolverEmprestimo = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number(),
      dataDevolucao: z.string().min(1),
      conservacaoDevolucao: z.enum(["OTIMO", "BOM", "REGULAR", "RUIM", "PESSIMO"]).default("BOM"),
      devolverCelular: z.boolean().default(true),
      devolverChip: z.boolean().default(true),
      atorLogin: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const emp = await db.query.emprestimo.findFirst({ where: s.eq(s.emprestimo.id, data.id) });
    if (!emp) throw new Error("Empréstimo não encontrado.");

    const devolverCelular =
      data.devolverCelular && emp.celularMovelId !== null && emp.dataDevolucaoCelular === null;
    const devolverChip =
      data.devolverChip && emp.chipOperadoraId !== null && emp.dataDevolucaoChip === null;
    if (!devolverCelular && !devolverChip) {
      throw new Error("Selecione ao menos um item pendente para devolver.");
    }
    const atorLogin = data.atorLogin || "sistema";

    const [updated] = await db
      .update(s.emprestimo)
      .set({
        ...(devolverCelular ? { dataDevolucaoCelular: data.dataDevolucao } : {}),
        ...(devolverChip ? { dataDevolucaoChip: data.dataDevolucao } : {}),
        conservacaoDevolucao: data.conservacaoDevolucao,
        version: s.sql`${s.emprestimo.version} + 1`,
        updatedBy: atorLogin,
        updatedAt: new Date(),
      })
      .where(s.eq(s.emprestimo.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");

    if (devolverCelular && emp.celularMovelId !== null) {
      await db
        .update(s.celularMovel)
        .set({
          statusOperacional: "DISPONIVEL",
          statusConservacao: data.conservacaoDevolucao,
          updatedBy: atorLogin,
          updatedAt: new Date(),
        })
        .where(s.eq(s.celularMovel.id, emp.celularMovelId));
    }

    await registrarRevisao(db, s, {
      entidade: "Emprestimo",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin,
      resumo: `Devolução registrada no empréstimo #${updated.id} (${[devolverCelular ? "Celular" : null, devolverChip ? "Chip" : null].filter(Boolean).join(" + ")}).`,
      dados: { devolverCelular, devolverChip, conservacaoDevolucao: data.conservacaoDevolucao },
    });
    return updated;
  });

// ==================== DOTAÇÕES ====================

const dotacaoInput = z.object({
  id: z.number().optional(),
  nome: z.string().trim().min(1, "Código da dotação é obrigatório").max(100),
  finalidade: z.string().trim().max(200).optional(),
  secretariaResponsavel: z.string().trim().min(1, "Secretaria responsável é obrigatória").max(100),
  atorLogin: z.string().optional(),
});

export const criarDotacao = createServerFn({ method: "POST" })
  .validator(dotacaoInput)
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const existente = await db.query.dotacao.findFirst({ where: s.eq(s.dotacao.nome, data.nome) });
    if (existente) throw new Error("Já existe uma dotação com este código.");
    const ator = data.atorLogin || "sistema";
    const [inserted] = await db
      .insert(s.dotacao)
      .values({
        nome: data.nome,
        finalidade: data.finalidade || null,
        secretariaResponsavel: data.secretariaResponsavel,
        createdBy: ator,
        updatedBy: ator,
      })
      .returning();
    if (!inserted) throw new Error("Falha ao inserir registro.");
    await registrarRevisao(db, s, {
      entidade: "Dotacao",
      entidadeId: inserted.id,
      operacao: "CRIACAO",
      atorLogin: ator,
      resumo: `Dotação '${inserted.nome}' cadastrada.`,
      dados: { nome: inserted.nome, secretariaResponsavel: inserted.secretariaResponsavel },
    });
    return inserted;
  });

export const editarDotacao = createServerFn({ method: "POST" })
  .validator(dotacaoInput.extend({ id: z.number() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const duplicada = await db.query.dotacao.findFirst({
      where: s.and(s.eq(s.dotacao.nome, data.nome), s.ne(s.dotacao.id, data.id)),
    });
    if (duplicada) throw new Error("Já existe outra dotação com este código.");
    const ator = data.atorLogin || "sistema";
    const [updated] = await db
      .update(s.dotacao)
      .set({
        nome: data.nome,
        finalidade: data.finalidade || null,
        secretariaResponsavel: data.secretariaResponsavel,
        version: s.sql`${s.dotacao.version} + 1`,
        updatedBy: ator,
        updatedAt: new Date(),
      })
      .where(s.eq(s.dotacao.id, data.id))
      .returning();
    if (!updated) throw new Error("Registro não encontrado.");
    await registrarRevisao(db, s, {
      entidade: "Dotacao",
      entidadeId: updated.id,
      operacao: "ALTERACAO",
      atorLogin: ator,
      resumo: `Dotação '${updated.nome}' atualizada.`,
      dados: { nome: updated.nome, secretariaResponsavel: updated.secretariaResponsavel },
    });
    return updated;
  });

export const excluirDotacao = createServerFn({ method: "POST" })
  .validator(z.object({ id: z.number(), atorLogin: z.string().optional() }))
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const rm = await db.select({ id: s.ramal.id }).from(s.ramal).where(s.eq(s.ramal.dotacaoId, data.id)).limit(1);
    if (rm.length) {
      throw new Error("Não é possível excluir esta dotação pois existem ramais vinculados.");
    }
    const [deleted] = await db.delete(s.dotacao).where(s.eq(s.dotacao.id, data.id)).returning();
    if (deleted) {
      await registrarRevisao(db, s, {
        entidade: "Dotacao",
        entidadeId: deleted.id,
        operacao: "EXCLUSAO",
        atorLogin: data.atorLogin,
        resumo: `Dotação '${deleted.nome}' excluída.`,
        dados: { nome: deleted.nome },
      });
    }
    return deleted;
  });
