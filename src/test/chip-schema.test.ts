import { describe, expect, it } from "vitest";
import { getTableColumns } from "drizzle-orm";
import { chipOperadora } from "../../drizzle/schema";
import { masks } from "@/lib/masks";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "@/routeTree.gen";
import { QueryClient } from "@tanstack/react-query";

describe("Chip Schema and Model", () => {
  it("defines all columns required by the new CHIP_OPERADORA schema", () => {
    const cols = getTableColumns(chipOperadora);

    // Verify all columns exist
    expect(cols.id).toBeDefined();
    expect(cols.fornecedorId).toBeDefined();
    expect(cols.contratoTelefoniaId).toBeDefined();
    expect(cols.numero).toBeDefined();
    expect(cols.iccid).toBeDefined();
    expect(cols.imsi).toBeDefined();
    expect(cols.ban).toBeDefined();
    expect(cols.dataAtivacao).toBeDefined();
    expect(cols.planoDados).toBeDefined();
    expect(cols.franquiaVoz).toBeDefined();
    expect(cols.cicloFaturamentoInicio).toBeDefined();
    expect(cols.cicloFaturamentoFim).toBeDefined();
    expect(cols.status).toBeDefined();
    expect(cols.observacoes).toBeDefined();

    // Verify constraints & properties
    expect(cols.id.primary).toBe(true);
    expect(cols.fornecedorId.notNull).toBe(true);
    expect(cols.contratoTelefoniaId.notNull).toBe(false);
    expect(cols.numero.notNull).toBe(true);
    expect(cols.numero.isUnique).toBe(true);
    expect(cols.iccid.notNull).toBe(true);
    expect(cols.iccid.isUnique).toBe(true);
    expect(cols.imsi.notNull).toBe(true);
    expect(cols.imsi.isUnique).toBe(true);
    expect(cols.status.notNull).toBe(true);
  });

  it("formats and validates IMSI using masks.imsi", () => {
    expect(masks.imsi).toBeDefined();
    expect(masks.imsi.format("724061010230001999")).toBe("724061010230001");
    expect(masks.imsi.maxLength).toBe(15);
  });

  it("routes /chips correctly", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });
    const matches = router.matchRoutes("/chips");
    expect(matches.at(-1)?.routeId).toBe("/chips");
  });
});
