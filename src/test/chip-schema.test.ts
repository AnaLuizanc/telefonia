import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { getTableColumns } from "drizzle-orm";
import { describe, expect, it } from "vitest";

import { chipOperadora, marca, anexo, grupoPermissao, auditoriaRevisao } from "../../drizzle/schema";
import { calcularSituacaoChip, calcularSituacaoContrato } from "@/lib/domain";
import { masks, normalizeCnpj, formatCnpj } from "@/lib/masks";
import { routeTree } from "@/routeTree.gen";

describe("Schema, Masks e Domínio alinhados ao Telefonar", () => {
  it("define colunas e constraints esperadas em chip_operadora", () => {
    const cols = getTableColumns(chipOperadora);

    expect(cols.id.primary).toBe(true);
    expect(cols.fornecedorId.notNull).toBe(true);
    expect(cols.contratoTelefoniaId.notNull).toBe(false);
    expect(cols.numero.notNull).toBe(true);
    expect(cols.numero.isUnique).toBe(true);
    expect(cols.iccid.notNull).toBe(true);
    expect(cols.iccid.isUnique).toBe(true);
    expect(cols.imsi.notNull).toBe(true);
    expect(cols.imsi.isUnique).toBe(true);
    expect(cols.ativo.notNull).toBe(true);
    expect(cols.version.notNull).toBe(true);
    expect(cols.createdBy).toBeDefined();
    expect(cols.createdAt).toBeDefined();
    expect(cols.updatedAt).toBeDefined();
  });

  it("expõe novas tabelas normalizadas (marca, anexo, grupo_permissao, auditoria_revisao)", () => {
    expect(getTableColumns(marca).tipo.notNull).toBe(true);
    expect(getTableColumns(anexo).caminhoAnexo.notNull).toBe(true);
    expect(getTableColumns(grupoPermissao).nome.isUnique).toBe(true);
    expect(getTableColumns(auditoriaRevisao).entidade.notNull).toBe(true);
  });

  it("valida e formata CNPJ numérico e alfanumérico (padrão RFB)", () => {
    expect(normalizeCnpj("12.ab5.678/0001-90")).toBe("12AB5678000190");
    expect(formatCnpj("12AB5678000190")).toBe("12.AB5.678/0001-90");
    expect(masks.cnpj.format("12ab5678000190")).toBe("12.AB5.678/0001-90");
    expect(masks.cnpj.format("02558157000162")).toBe("02.558.157/0001-62");
  });

  it("valida máscaras de IMSI, ICCID (até 22 dígitos) e Matrícula alfanumérica", () => {
    expect(masks.imsi.format("724061010230001999")).toBe("724061010230001");
    expect(masks.imsi.maxLength).toBe(15);

    expect(masks.iccid.format("8955061020260001000199999").replace(/\s/g, "")).toHaveLength(22);
    expect(masks.matricula.format("PMMC-2026A!@#")).toBe("PMMC-2026A");
    expect(masks.matricula.format("pmmc-2026a!@#")).toBe("pmmc-2026a");
  });

  it("deriva corretamente a situação de contratos e chips", () => {
    expect(calcularSituacaoContrato(false, "2026-01-01", "2027-01-01", "2026-06-01").label).toBe("Inativo");
    expect(calcularSituacaoContrato(true, "2026-07-01", "2027-01-01", "2026-06-01").label).toBe("Agendado");
    expect(calcularSituacaoContrato(true, "2025-01-01", "2026-05-01", "2026-06-01").label).toBe("Vencido");
    expect(calcularSituacaoContrato(true, "2026-01-01", "2026-06-30", "2026-06-01").label).toContain("A vencer");
    expect(calcularSituacaoContrato(true, "2026-01-01", "2027-06-01", "2026-06-01").label).toBe("Vigente");

    expect(calcularSituacaoChip(false, false).label).toBe("Inativo");
    expect(calcularSituacaoChip(true, true).label).toBe("Em Uso");
    expect(calcularSituacaoChip(true, false).label).toBe("Disponível");
  });

  it("resolve a rota /chips corretamente", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/chips");
    expect(matches.at(-1)?.routeId).toBe("/chips");
  });
});
