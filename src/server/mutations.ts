import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { randomBytes, scryptSync } from "node:crypto";
import { ctx } from "./queries";

function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  return `scrypt$${salt}$${scryptSync(password, salt, 64).toString("hex")}`;
}

export const criarFornecedor = createServerFn({ method: "POST" })
  .validator(
    z.object({
      razaoSocial: z.string().min(1, "Razão Social é obrigatória"),
      cnpj: z.string().min(1, "CNPJ é obrigatório"),
      status: z.string().default("Ativo"),
      email: z.string().optional(),
      telefone: z.string().optional(),
      urlSite: z.string().optional(),
      emailSuporte: z.string().optional(),
      telefoneSuporte: z.string().optional(),
      urlSiteSuporte: z.string().optional(),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [inserted] = await db
      .insert(s.fornecedor)
      .values({
        razaoSocial: data.razaoSocial,
        cnpj: data.cnpj,
        status: data.status,
        email: data.email || null,
        telefone: data.telefone || null,
        urlSite: data.urlSite || null,
        emailSuporte: data.emailSuporte || null,
        telefoneSuporte: data.telefoneSuporte || null,
        urlSiteSuporte: data.urlSiteSuporte || null,
        observacoes: data.observacoes || null,
      })
      .returning();
    return inserted;
  });

export const editarFornecedor = createServerFn({ method: "POST" })
  .validator(
    z.object({
      cnpjOriginal: z.string(),
      razaoSocial: z.string().min(1, "Razão Social é obrigatória"),
      cnpj: z.string().min(1, "CNPJ é obrigatório"),
      status: z.string().default("Ativo"),
      email: z.string().optional(),
      telefone: z.string().optional(),
      urlSite: z.string().optional(),
      emailSuporte: z.string().optional(),
      telefoneSuporte: z.string().optional(),
      urlSiteSuporte: z.string().optional(),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [updated] = await db
      .update(s.fornecedor)
      .set({
        razaoSocial: data.razaoSocial,
        cnpj: data.cnpj,
        status: data.status,
        email: data.email || null,
        telefone: data.telefone || null,
        urlSite: data.urlSite || null,
        emailSuporte: data.emailSuporte || null,
        telefoneSuporte: data.telefoneSuporte || null,
        urlSiteSuporte: data.urlSiteSuporte || null,
        observacoes: data.observacoes || null,
      })
      .where(s.eq(s.fornecedor.cnpj, data.cnpjOriginal))
      .returning();
    return updated;
  });

export const criarContrato = createServerFn({ method: "POST" })
  .validator(
    z.object({
      fornecedorNome: z.string().min(1, "Selecione o Fornecedor"),
      objetoContrato: z.string().min(1, "Objeto do Contrato é obrigatório"),
      valorMensal: z.string().min(1, "Valor mensal é obrigatório"),
      quantidadeAparelhosFixos: z.string().optional(),
      dataInicioVigencia: z.string().min(1, "Data de Início é obrigatória"),
      dataFimVigencia: z.string().min(1, "Data de Fim é obrigatória"),
      metricasSla: z.string().optional(),
      status: z.string().default("Vigente"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const forn = await db.query.fornecedor.findFirst({
      where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
    });
    if (!forn) throw new Error("Fornecedor não encontrado");

    const [inserted] = await db
      .insert(s.contratoTelefonia)
      .values({
        fornecedorId: forn.id,
        objetoContrato: data.objetoContrato,
        valorMensal: data.valorMensal.replace(/[^\d.,]/g, "").replace(",", "."),
        quantidadeAparelhosFixos: data.quantidadeAparelhosFixos
          ? Number(data.quantidadeAparelhosFixos)
          : null,
        dataInicioVigencia: data.dataInicioVigencia,
        dataFimVigencia: data.dataFimVigencia,
        metricasSla: data.metricasSla || null,
        contratoPdf: `contratos/${Date.now()}.pdf`,
        status: data.status,
      })
      .returning();
    return inserted;
  });

export const editarContrato = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number(),
      fornecedorNome: z.string().min(1, "Selecione o Fornecedor"),
      objetoContrato: z.string().min(1, "Objeto do Contrato é obrigatório"),
      valorMensal: z.string().min(1, "Valor mensal é obrigatório"),
      quantidadeAparelhosFixos: z.string().optional(),
      dataInicioVigencia: z.string().optional(),
      dataFimVigencia: z.string().min(1, "Data de Fim é obrigatória"),
      metricasSla: z.string().optional(),
      status: z.string().default("Vigente"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const forn = await db.query.fornecedor.findFirst({
      where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
    });
    if (!forn) throw new Error("Fornecedor não encontrado");

    const updateFields: any = {
      fornecedorId: forn.id,
      objetoContrato: data.objetoContrato,
      valorMensal: data.valorMensal.replace(/[^\d.,]/g, "").replace(",", "."),
      quantidadeAparelhosFixos: data.quantidadeAparelhosFixos
        ? Number(data.quantidadeAparelhosFixos)
        : null,
      dataFimVigencia: data.dataFimVigencia,
      metricasSla: data.metricasSla || null,
      status: data.status,
    };
    if (data.dataInicioVigencia) {
      updateFields.dataInicioVigencia = data.dataInicioVigencia;
    }

    const [updated] = await db
      .update(s.contratoTelefonia)
      .set(updateFields)
      .where(s.eq(s.contratoTelefonia.id, data.id))
      .returning();
    return updated;
  });

export const criarFuncionario = createServerFn({ method: "POST" })
  .validator(
    z.object({
      nomeCompleto: z.string().min(1, "Nome completo é obrigatório"),
      matricula: z.string().min(1, "Matrícula é obrigatória"),
      cpf: z.string().min(1, "CPF é obrigatório"),
      email: z.string().min(1, "E-mail é obrigatório"),
      ramalContato: z.string().optional(),
      setorNome: z.string().min(1, "Setor é obrigatório"),
      status: z.string().default("Ativo"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const st = await db.query.setor.findFirst({
      where: s.eq(s.setor.nome, data.setorNome),
    });
    if (!st) throw new Error("Setor não encontrado");

    const [inserted] = await db
      .insert(s.funcionario)
      .values({
        setorId: st.id,
        nomeCompleto: data.nomeCompleto,
        matricula: data.matricula,
        cpf: data.cpf,
        email: data.email,
        ramalContato: data.ramalContato || null,
        status: data.status,
      })
      .returning();
    return inserted;
  });

export const editarFuncionario = createServerFn({ method: "POST" })
  .validator(
    z.object({
      matriculaOriginal: z.string(),
      nomeCompleto: z.string().min(1, "Nome completo é obrigatório"),
      matricula: z.string().min(1, "Matrícula é obrigatória"),
      cpf: z.string().min(1, "CPF é obrigatório"),
      email: z.string().min(1, "E-mail é obrigatório"),
      ramalContato: z.string().optional(),
      setorNome: z.string().min(1, "Setor é obrigatório"),
      status: z.string().default("Ativo"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const st = await db.query.setor.findFirst({
      where: s.eq(s.setor.nome, data.setorNome),
    });
    if (!st) throw new Error("Setor não encontrado");

    const [updated] = await db
      .update(s.funcionario)
      .set({
        setorId: st.id,
        nomeCompleto: data.nomeCompleto,
        matricula: data.matricula,
        cpf: data.cpf,
        email: data.email,
        ramalContato: data.ramalContato || null,
        status: data.status,
      })
      .where(s.eq(s.funcionario.matricula, data.matriculaOriginal))
      .returning();
    return updated;
  });

export const criarAparelho = createServerFn({ method: "POST" })
  .validator(
    z.object({
      fornecedorNome: z.string().min(1, "Fornecedor é obrigatório"),
      marca: z.string().min(1, "Marca é obrigatória"),
      modelo: z.string().min(1, "Modelo é obrigatório"),
      tecnologia: z.string().min(1, "Tecnologia é obrigatória"),
      enderecoIp: z.string().optional(),
      localizacao: z.string().optional(),
      statusConservacao: z.string().min(1, "Estado de Conservação é obrigatório"),
      statusOperacional: z.string().min(1, "Status Operacional é obrigatório"),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const forn = await db.query.fornecedor.findFirst({
      where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
    });
    if (!forn) throw new Error("Fornecedor não encontrado");

    const [inserted] = await db
      .insert(s.aparelhoFixo)
      .values({
        fornecedorId: forn.id,
        marca: data.marca,
        modelo: data.modelo,
        tecnologia: data.tecnologia,
        enderecoIp: data.enderecoIp || null,
        localizacao: data.localizacao || null,
        statusConservacao: data.statusConservacao,
        statusOperacional: data.statusOperacional,
        observacoes: data.observacoes || null,
      })
      .returning();
    return inserted;
  });

export const editarAparelho = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number(),
      fornecedorNome: z.string().optional(),
      marca: z.string().optional(),
      modelo: z.string().min(1, "Modelo é obrigatório"),
      tecnologia: z.string().optional(),
      enderecoIp: z.string().optional(),
      localizacao: z.string().optional(),
      statusConservacao: z.string().optional(),
      statusOperacional: z.string().min(1, "Status Operacional é obrigatório"),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const updateFields: any = {
      modelo: data.modelo,
      statusOperacional: data.statusOperacional,
    };
    if (data.enderecoIp !== undefined) updateFields.enderecoIp = data.enderecoIp || null;
    if (data.localizacao !== undefined) updateFields.localizacao = data.localizacao || null;
    if (data.marca) updateFields.marca = data.marca;
    if (data.tecnologia) updateFields.tecnologia = data.tecnologia;
    if (data.statusConservacao) updateFields.statusConservacao = data.statusConservacao;
    if (data.observacoes !== undefined) updateFields.observacoes = data.observacoes || null;

    if (data.fornecedorNome) {
      const forn = await db.query.fornecedor.findFirst({
        where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
      });
      if (forn) updateFields.fornecedorId = forn.id;
    }

    const [updated] = await db
      .update(s.aparelhoFixo)
      .set(updateFields)
      .where(s.eq(s.aparelhoFixo.id, data.id))
      .returning();
    return updated;
  });

export const criarCelular = createServerFn({ method: "POST" })
  .validator(
    z.object({
      imei: z.string().min(1, "IMEI é obrigatório"),
      marca: z.string().min(1, "Marca é obrigatória"),
      modelo: z.string().min(1, "Modelo é obrigatório"),
      dataAquisicao: z.string().optional(),
      statusConservacao: z.string().min(1, "Conservação é obrigatória"),
      statusOperacional: z.string().min(1, "Status operacional é obrigatório"),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const [inserted] = await db
      .insert(s.celularMovel)
      .values({
        imei: data.imei,
        marca: data.marca,
        modelo: data.modelo,
        dataAquisicao: data.dataAquisicao || null,
        statusConservacao: data.statusConservacao,
        statusOperacional: data.statusOperacional,
        observacoes: data.observacoes || null,
      })
      .returning();
    return inserted;
  });

export const editarCelular = createServerFn({ method: "POST" })
  .validator(
    z.object({
      imeiOriginal: z.string(),
      imei: z.string().min(1, "IMEI é obrigatório"),
      marca: z.string().optional(),
      modelo: z.string().min(1, "Modelo é obrigatório"),
      dataAquisicao: z.string().optional(),
      statusConservacao: z.string().optional(),
      statusOperacional: z.string().min(1, "Status operacional é obrigatório"),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const updateFields: any = {
      imei: data.imei,
      modelo: data.modelo,
      statusOperacional: data.statusOperacional,
    };
    if (data.marca) updateFields.marca = data.marca;
    if (data.dataAquisicao) updateFields.dataAquisicao = data.dataAquisicao;
    if (data.statusConservacao) updateFields.statusConservacao = data.statusConservacao;
    if (data.observacoes !== undefined) updateFields.observacoes = data.observacoes || null;

    const [updated] = await db
      .update(s.celularMovel)
      .set(updateFields)
      .where(s.eq(s.celularMovel.imei, data.imeiOriginal))
      .returning();
    return updated;
  });

export const criarChip = createServerFn({ method: "POST" })
  .validator(
    z.object({
      fornecedorNome: z.string().min(1, "Fornecedor é obrigatório"),
      contratoObjeto: z.string().optional(),
      contratoTelefoniaId: z.number().nullable().optional(),
      numero: z.string().min(1, "Número é obrigatório"),
      iccid: z.string().min(1, "ICCID é obrigatório"),
      imsi: z.string().min(1, "IMSI é obrigatório"),
      ban: z.string().optional(),
      dataAtivacao: z.string().optional(),
      planoDados: z.string().optional(),
      franquiaVoz: z.string().optional(),
      cicloFaturamentoInicio: z.string().optional(),
      cicloFaturamentoFim: z.string().optional(),
      status: z.string().default("Ativo"),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const forn = await db.query.fornecedor.findFirst({
      where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
    });
    if (!forn) throw new Error("Fornecedor não encontrado");

    let contratoId: number | null = data.contratoTelefoniaId ?? null;
    if (!contratoId && data.contratoObjeto && data.contratoObjeto !== "(Nenhum)") {
      const match = data.contratoObjeto.match(/^CT-(\d+)/);
      if (match) {
        contratoId = Number(match[1]);
      } else {
        const ct = await db.query.contratoTelefonia.findFirst({
          where: s.eq(s.contratoTelefonia.objetoContrato, data.contratoObjeto),
        });
        if (ct) contratoId = ct.id;
      }
    }

    const [inserted] = await db
      .insert(s.chipOperadora)
      .values({
        fornecedorId: forn.id,
        contratoTelefoniaId: contratoId,
        numero: data.numero,
        iccid: data.iccid,
        imsi: data.imsi,
        ban: data.ban || null,
        dataAtivacao: data.dataAtivacao || null,
        planoDados: data.planoDados || null,
        franquiaVoz: data.franquiaVoz || null,
        cicloFaturamentoInicio: data.cicloFaturamentoInicio || null,
        cicloFaturamentoFim: data.cicloFaturamentoFim || null,
        status: data.status,
        observacoes: data.observacoes || null,
      })
      .returning();
    return inserted;
  });

export const editarChip = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number().optional(),
      iccidOriginal: z.string().optional(),
      fornecedorNome: z.string().optional(),
      contratoObjeto: z.string().optional(),
      contratoTelefoniaId: z.number().nullable().optional(),
      numero: z.string().min(1, "Número é obrigatório"),
      iccid: z.string().min(1, "ICCID é obrigatório"),
      imsi: z.string().min(1, "IMSI é obrigatório"),
      ban: z.string().optional(),
      dataAtivacao: z.string().optional(),
      planoDados: z.string().optional(),
      franquiaVoz: z.string().optional(),
      cicloFaturamentoInicio: z.string().optional(),
      cicloFaturamentoFim: z.string().optional(),
      status: z.string().default("Ativo"),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const updateFields: any = {
      numero: data.numero,
      iccid: data.iccid,
      imsi: data.imsi,
      ban: data.ban || null,
      dataAtivacao: data.dataAtivacao || null,
      status: data.status,
      planoDados: data.planoDados || null,
      franquiaVoz: data.franquiaVoz || null,
      cicloFaturamentoInicio: data.cicloFaturamentoInicio || null,
      cicloFaturamentoFim: data.cicloFaturamentoFim || null,
    };
    if (data.observacoes !== undefined) updateFields.observacoes = data.observacoes || null;

    if (data.fornecedorNome) {
      const forn = await db.query.fornecedor.findFirst({
        where: s.eq(s.fornecedor.razaoSocial, data.fornecedorNome),
      });
      if (forn) updateFields.fornecedorId = forn.id;
    }

    if (data.contratoTelefoniaId !== undefined) {
      updateFields.contratoTelefoniaId = data.contratoTelefoniaId;
    } else if (data.contratoObjeto !== undefined) {
      if (!data.contratoObjeto || data.contratoObjeto === "(Nenhum)") {
        updateFields.contratoTelefoniaId = null;
      } else {
        const match = data.contratoObjeto.match(/^CT-(\d+)/);
        if (match) {
          updateFields.contratoTelefoniaId = Number(match[1]);
        } else {
          const ct = await db.query.contratoTelefonia.findFirst({
            where: s.eq(s.contratoTelefonia.objetoContrato, data.contratoObjeto),
          });
          if (ct) updateFields.contratoTelefoniaId = ct.id;
        }
      }
    }

    let whereClause;
    if (data.id) {
      whereClause = s.eq(s.chipOperadora.id, data.id);
    } else if (data.iccidOriginal) {
      whereClause = s.eq(s.chipOperadora.iccid, data.iccidOriginal);
    } else {
      whereClause = s.eq(s.chipOperadora.iccid, data.iccid);
    }

    const [updated] = await db
      .update(s.chipOperadora)
      .set(updateFields)
      .where(whereClause)
      .returning();
    return updated;
  });

export const criarUsuario = createServerFn({ method: "POST" })
  .validator(
    z.object({
      funcionarioNome: z.string().min(1, "Funcionário é obrigatório"),
      senha: z.string().min(6, "Senha deve ter no mínimo 6 caracteres"),
      perfilAcesso: z.string().min(1, "Perfil de acesso é obrigatório"),
      status: z.string().default("Ativo"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const f = await db.query.funcionario.findFirst({
      where: s.eq(s.funcionario.nomeCompleto, data.funcionarioNome),
    });
    if (!f) throw new Error("Funcionário não encontrado");

    const usuarioExistente = await db.query.usuario.findFirst({
      where: s.eq(s.usuario.funcionarioId, f.id),
    });
    if (usuarioExistente) {
      throw new Error(
        `O servidor "${f.nomeCompleto}" já possui um usuário cadastrado no sistema (Perfil: ${usuarioExistente.perfilAcesso}). Selecione outro servidor.`
      );
    }

    try {
      await db.execute(
        s.sql`SELECT setval(pg_get_serial_sequence('usuario', 'id'), COALESCE((SELECT MAX(id) FROM usuario), 1));`
      );
    } catch {
      // Ignora caso não suporte setval
    }

    const [inserted] = await db
      .insert(s.usuario)
      .values({
        funcionarioId: f.id,
        senhaHash: hashPassword(data.senha),
        perfilAcesso: data.perfilAcesso,
        status: data.status,
      })
      .returning();
    return inserted;
  });

export const editarUsuario = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number(),
      funcionarioNome: z.string().optional(),
      senha: z.string().optional(),
      perfilAcesso: z.string().min(1, "Perfil de acesso é obrigatório"),
      status: z.string().default("Ativo"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const updateFields: any = {
      perfilAcesso: data.perfilAcesso,
      status: data.status,
    };
    if (data.senha && data.senha.trim().length >= 6) {
      updateFields.senhaHash = hashPassword(data.senha);
    }

    if (data.funcionarioNome) {
      const f = await db.query.funcionario.findFirst({
        where: s.eq(s.funcionario.nomeCompleto, data.funcionarioNome),
      });
      if (f) updateFields.funcionarioId = f.id;
    }

    const [updated] = await db
      .update(s.usuario)
      .set(updateFields)
      .where(s.eq(s.usuario.id, data.id))
      .returning();
    return updated;
  });

export const criarRamal = createServerFn({ method: "POST" })
  .validator(
    z.object({
      numero: z.string().min(1, "Número do ramal é obrigatório"),
      senhaSip: z.string().optional(),
      setorNome: z.string().min(1, "Setor é obrigatório"),
      dotacaoNome: z.string().min(1, "Dotação é obrigatória"),
      status: z.string().default("Ativo"),
      ehVirtual: z.boolean().default(false),
      aparelhoIp: z.string().optional(),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const st = await db.query.setor.findFirst({
      where: s.eq(s.setor.nome, data.setorNome),
    });
    if (!st) throw new Error("Setor não encontrado");

    const dotNomeLimpo = data.dotacaoNome.split("·")[0]?.trim() || data.dotacaoNome;
    const dot = await db.query.dotacao.findFirst({
      where: s.eq(s.dotacao.nome, dotNomeLimpo),
    });
    if (!dot) throw new Error("Dotação não encontrada");

    let apId: number | null = null;
    if (!data.ehVirtual && data.aparelhoIp) {
      const ip = data.aparelhoIp.split("·")[0]?.trim() || data.aparelhoIp;
      const ap = await db.query.aparelhoFixo.findFirst({
        where: s.eq(s.aparelhoFixo.enderecoIp, ip),
      });
      if (ap) apId = ap.id;
    }

    const [inserted] = await db
      .insert(s.ramal)
      .values({
        numero: data.numero,
        senhaSip: data.senhaSip ? hashPassword(data.senhaSip) : null,
        setorId: st.id,
        dotacaoId: dot.id,
        status: data.status,
        ehVirtual: data.ehVirtual,
        aparelhoFixoId: apId,
        observacoes: data.observacoes || null,
      })
      .returning();
    return inserted;
  });

export const editarRamal = createServerFn({ method: "POST" })
  .validator(
    z.object({
      numeroOriginal: z.string(),
      numero: z.string().min(1, "Número do ramal é obrigatório"),
      senhaSip: z.string().optional(),
      setorNome: z.string().min(1, "Setor é obrigatório"),
      dotacaoNome: z.string().min(1, "Dotação é obrigatória"),
      status: z.string().default("Ativo"),
      ehVirtual: z.boolean().default(false),
      aparelhoIp: z.string().optional(),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const st = await db.query.setor.findFirst({
      where: s.eq(s.setor.nome, data.setorNome),
    });
    if (!st) throw new Error("Setor não encontrado");

    const dotNomeLimpo = data.dotacaoNome.split("·")[0]?.trim() || data.dotacaoNome;
    const dot = await db.query.dotacao.findFirst({
      where: s.eq(s.dotacao.nome, dotNomeLimpo),
    });
    if (!dot) throw new Error("Dotação não encontrada");

    let apId: number | null = null;
    if (!data.ehVirtual && data.aparelhoIp) {
      const ip = data.aparelhoIp.split("·")[0]?.trim() || data.aparelhoIp;
      const ap = await db.query.aparelhoFixo.findFirst({
        where: s.eq(s.aparelhoFixo.enderecoIp, ip),
      });
      if (ap) apId = ap.id;
    }

    const updateFields: any = {
      numero: data.numero,
      setorId: st.id,
      dotacaoId: dot.id,
      status: data.status,
      ehVirtual: data.ehVirtual,
      aparelhoFixoId: data.ehVirtual ? null : apId,
      observacoes: data.observacoes || null,
    };
    if (data.senhaSip && data.senhaSip.trim()) {
      updateFields.senhaSip = hashPassword(data.senhaSip);
    }

    const [updated] = await db
      .update(s.ramal)
      .set(updateFields)
      .where(s.eq(s.ramal.numero, data.numeroOriginal))
      .returning();
    return updated;
  });

export const criarEmprestimo = createServerFn({ method: "POST" })
  .validator(
    z.object({
      funcionarioId: z.number({ required_error: "Funcionário é obrigatório" }),
      celularImei: z.string().optional(),
      chipNumero: z.string().optional(),
      dataEntrega: z.string().min(1, "Data de entrega é obrigatória"),
      dataDevolucaoPrevista: z.string().optional(),
      conservacaoEntrega: z.string().optional(),
      termoResponsabilidadePdf: z.string().optional(),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();

    if (!data.celularImei && !data.chipNumero)
      throw new Error("Selecione ao menos um celular ou chip para o empréstimo.");

    const adminUser = await db.query.usuario.findFirst();
    if (!adminUser) throw new Error("Nenhum usuário gestor cadastrado no sistema.");

    const func = await db.query.funcionario.findFirst({
      where: s.eq(s.funcionario.id, data.funcionarioId),
    });
    if (!func) throw new Error("Servidor não encontrado.");

    // Valida os itens antes de gravar qualquer coisa.
    let celId: number | null = null;
    if (data.celularImei) {
      const cel = await db.query.celularMovel.findFirst({
        where: s.eq(s.celularMovel.imei, data.celularImei),
      });
      if (!cel) throw new Error("Celular não encontrado.");
      if (cel.statusOperacional !== "Disponível") throw new Error("O celular selecionado não está disponível.");
      celId = cel.id;
    }

    let chipId: number | null = null;
    if (data.chipNumero) {
      const chip = await db.query.chipOperadora.findFirst({
        where: s.eq(s.chipOperadora.numero, data.chipNumero),
      });
      if (!chip) throw new Error("Chip não encontrado.");
      if (chip.status !== "Disponível") throw new Error("O chip selecionado não está disponível.");
      chipId = chip.id;
    }

    if (celId !== null) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "Emprestado" })
        .where(s.eq(s.celularMovel.id, celId));
    }
    if (chipId !== null) {
      await db
        .update(s.chipOperadora)
        .set({ status: "Ativo" })
        .where(s.eq(s.chipOperadora.id, chipId));
    }

    const pdfNome =
      data.termoResponsabilidadePdf ||
      `termos/${func.matricula || data.funcionarioId}-${data.dataEntrega}.pdf`;

    const [inserted] = await db
      .insert(s.emprestimo)
      .values({
        funcionarioId: data.funcionarioId,
        usuarioId: adminUser.id,
        celularMovelId: celId,
        chipOperadoraId: chipId,
        dataEntrega: data.dataEntrega,
        dataDevolucaoPrevista: data.dataDevolucaoPrevista || null,
        conservacaoEntrega: data.conservacaoEntrega || "Bom",
        termoResponsabilidadePdf: pdfNome,
        observacoes: data.observacoes || null,
      })
      .returning();

    await db.insert(s.logSistema).values({
      usuarioId: adminUser.id,
      dataHora: new Date(),
      origem: "Web",
      acaoRealizada: "Criação",
      moduloAfetado: "Empréstimos",
      detalhes: `Empréstimo #${inserted.id} concedido a ${func.nomeCompleto}`,
    });

    return inserted;
  });

export const editarEmprestimo = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number({ required_error: "ID do empréstimo é obrigatório" }),
      funcionarioId: z.number({ required_error: "Funcionário é obrigatório" }),
      celularImei: z.string().optional(),
      chipNumero: z.string().optional(),
      dataEntrega: z.string().min(1, "Data de entrega é obrigatória"),
      dataDevolucaoPrevista: z.string().optional(),
      conservacaoEntrega: z.string().optional(),
      termoResponsabilidadePdf: z.string().optional(),
      observacoes: z.string().optional(),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();

    if (!data.celularImei && !data.chipNumero)
      throw new Error("Selecione ao menos um celular ou chip para o empréstimo.");

    const emp = await db.query.emprestimo.findFirst({
      where: s.eq(s.emprestimo.id, data.id),
    });
    if (!emp) throw new Error("Empréstimo não encontrado.");

    const totalmenteDevolvido =
      (emp.celularMovelId === null || emp.dataDevolucaoCelular !== null) &&
      (emp.chipOperadoraId === null || emp.dataDevolucaoChip !== null);
    if (totalmenteDevolvido) {
      throw new Error("Não é permitido editar um empréstimo que já foi totalmente devolvido.");
    }

    const func = await db.query.funcionario.findFirst({
      where: s.eq(s.funcionario.id, data.funcionarioId),
    });
    if (!func) throw new Error("Servidor não encontrado.");

    let novoCelId: number | null = null;
    if (data.celularImei) {
      const cel = await db.query.celularMovel.findFirst({
        where: s.eq(s.celularMovel.imei, data.celularImei),
      });
      if (!cel) throw new Error("Celular não encontrado.");
      if (cel.id !== emp.celularMovelId && cel.statusOperacional !== "Disponível") {
        throw new Error("O celular selecionado não está disponível.");
      }
      novoCelId = cel.id;
    }

    let novoChipId: number | null = null;
    if (data.chipNumero) {
      const chip = await db.query.chipOperadora.findFirst({
        where: s.eq(s.chipOperadora.numero, data.chipNumero),
      });
      if (!chip) throw new Error("Chip não encontrado.");
      if (chip.id !== emp.chipOperadoraId && chip.status !== "Disponível") {
        throw new Error("O chip selecionado não está disponível.");
      }
      novoChipId = chip.id;
    }

    if (emp.celularMovelId && emp.celularMovelId !== novoCelId && emp.dataDevolucaoCelular === null) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "Disponível" })
        .where(s.eq(s.celularMovel.id, emp.celularMovelId));
    }
    if (novoCelId && novoCelId !== emp.celularMovelId) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "Emprestado" })
        .where(s.eq(s.celularMovel.id, novoCelId));
    }

    if (emp.chipOperadoraId && emp.chipOperadoraId !== novoChipId && emp.dataDevolucaoChip === null) {
      await db
        .update(s.chipOperadora)
        .set({ status: "Disponível" })
        .where(s.eq(s.chipOperadora.id, emp.chipOperadoraId));
    }
    if (novoChipId && novoChipId !== emp.chipOperadoraId) {
      await db
        .update(s.chipOperadora)
        .set({ status: "Ativo" })
        .where(s.eq(s.chipOperadora.id, novoChipId));
    }

    const pdfNome =
      data.termoResponsabilidadePdf ||
      emp.termoResponsabilidadePdf ||
      `termos/${func.matricula || data.funcionarioId}-${data.dataEntrega}.pdf`;

    const [updated] = await db
      .update(s.emprestimo)
      .set({
        funcionarioId: data.funcionarioId,
        celularMovelId: novoCelId,
        chipOperadoraId: novoChipId,
        dataEntrega: data.dataEntrega,
        dataDevolucaoPrevista: data.dataDevolucaoPrevista || null,
        conservacaoEntrega: data.conservacaoEntrega || "Bom",
        termoResponsabilidadePdf: pdfNome,
        observacoes: data.observacoes || null,
      })
      .where(s.eq(s.emprestimo.id, data.id))
      .returning();

    const adminUser = await db.query.usuario.findFirst();
    if (adminUser) {
      await db.insert(s.logSistema).values({
        usuarioId: adminUser.id,
        dataHora: new Date(),
        origem: "Web",
        acaoRealizada: "Edição",
        moduloAfetado: "Empréstimos",
        detalhes: `Empréstimo #${data.id} atualizado para ${func.nomeCompleto}`,
      });
    }

    return updated;
  });

export const devolverEmprestimo = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number({ required_error: "Empréstimo é obrigatório" }),
      dataDevolucao: z.string().min(1, "Data de devolução é obrigatória"),
      conservacaoDevolucao: z.string().optional(),
      devolverCelular: z.boolean().default(true),
      devolverChip: z.boolean().default(true),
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
    if (!devolverCelular && !devolverChip)
      throw new Error("Selecione ao menos um item pendente para devolver.");

    const [updated] = await db
      .update(s.emprestimo)
      .set({
        ...(devolverCelular ? { dataDevolucaoCelular: data.dataDevolucao } : {}),
        ...(devolverChip ? { dataDevolucaoChip: data.dataDevolucao } : {}),
        conservacaoDevolucao: data.conservacaoDevolucao || "Bom",
      })
      .where(s.eq(s.emprestimo.id, data.id))
      .returning();

    if (devolverCelular && emp.celularMovelId !== null) {
      await db
        .update(s.celularMovel)
        .set({ statusOperacional: "Disponível" })
        .where(s.eq(s.celularMovel.id, emp.celularMovelId));
    }
    if (devolverChip && emp.chipOperadoraId !== null) {
      await db
        .update(s.chipOperadora)
        .set({ status: "Disponível" })
        .where(s.eq(s.chipOperadora.id, emp.chipOperadoraId));
    }

    return updated;
  });

export const criarDotacao = createServerFn({ method: "POST" })
  .validator(
    z.object({
      nome: z.string().trim().min(1, "Código da dotação é obrigatório"),
      finalidade: z.string().optional(),
      secretariaResponsavel: z.string().trim().min(1, "Secretaria responsável é obrigatória"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const existente = await db.query.dotacao.findFirst({ where: s.eq(s.dotacao.nome, data.nome) });
    if (existente) throw new Error("Já existe uma dotação com este código");
    const [inserted] = await db
      .insert(s.dotacao)
      .values({
        nome: data.nome,
        finalidade: data.finalidade || null,
        secretariaResponsavel: data.secretariaResponsavel,
      })
      .returning();
    return inserted;
  });

export const editarDotacao = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.number(),
      nome: z.string().trim().min(1, "Código da dotação é obrigatório"),
      finalidade: z.string().optional(),
      secretariaResponsavel: z.string().trim().min(1, "Secretaria responsável é obrigatória"),
    }),
  )
  .handler(async ({ data }) => {
    const { db, s } = await ctx();
    const duplicada = await db.query.dotacao.findFirst({
      where: s.and(s.eq(s.dotacao.nome, data.nome), s.ne(s.dotacao.id, data.id)),
    });
    if (duplicada) throw new Error("Já existe uma dotação com este código");
    const [updated] = await db
      .update(s.dotacao)
      .set({
        nome: data.nome,
        finalidade: data.finalidade || null,
        secretariaResponsavel: data.secretariaResponsavel,
      })
      .where(s.eq(s.dotacao.id, data.id))
      .returning();
    return updated;
  });
