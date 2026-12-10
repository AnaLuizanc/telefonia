import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

const EXPECTED_ROUTES = [
  "/",
  "/fornecedores",
  "/contratos",
  "/marcas",
  "/aparelhos",
  "/celulares",
  "/chips",
  "/ramais",
  "/setores",
  "/funcionarios",
  "/dotacoes",
  "/emprestimos",
  "/equipe",
  "/grupos-permissao",
  "/logs",
  "/consulta",
  "/relatorios/inatividade",
  "/relatorios/inventario",
];

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches all Telefonar routes instead of falling back to root/not-found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    for (const path of EXPECTED_ROUTES) {
      const matches = router.matchRoutes(path);
      expect(matches.at(-1)?.routeId, `rota ${path}`).not.toBe(rootRouteId);
      expect(matches.at(-1)?.routeId, `rota ${path}`).toBe(path);
    }
  });
});
