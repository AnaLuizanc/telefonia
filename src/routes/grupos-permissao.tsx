import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Pencil, Trash2, Eye, X, KeyRound, CheckSquare, Square, Users } from "lucide-react";
import Swal from "sweetalert2";
import { AppShell } from "@/components/sistel/AppShell";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { getGruposPermissao } from "@/server/queries";
import {
  criarGrupoPermissao,
  editarGrupoPermissao,
  excluirGrupoPermissao,
} from "@/server/mutations";
import { ACOES, MODULOS, type Acao, type Modulo } from "@/lib/domain";
import { useSave } from "@/lib/use-save";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/grupos-permissao")({
  head: () => ({
    meta: [
      { title: "Grupos de Permissão — Telefonar" },
      { name: "description", content: "Matriz dinâmica de permissões (Módulo × Ação) por grupo." },
    ],
  }),
  loader: () => getGruposPermissao(),
  component: GruposPermissao,
});

type GrupoRow = Awaited<ReturnType<typeof getGruposPermissao>>[number];

function permKey(m: Modulo, a: Acao) {
  return `${m}::${a}`;
}

function GruposPermissao() {
  const grupos = Route.useLoaderData();
  const { usuario, pode, recarregarAuth } = useAuth();
  const canManage = pode("GRUPOS_PERMISSAO", "GERENCIAR");
  const canDelete = pode("GRUPOS_PERMISSAO", "EXCLUIR");
  const { saving, run } = useSave();

  const [open, setOpen] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [nome, setNome] = useState("");
  const [selecionadas, setSelecionadas] = useState<Set<string>>(new Set());

  const abrirNovo = () => {
    setEditingId(null);
    setReadOnly(false);
    setNome("");
    setSelecionadas(new Set());
    setOpen(true);
  };

  const abrirGrupo = (g: GrupoRow, somenteLeitura: boolean) => {
    setEditingId(g.id);
    setReadOnly(somenteLeitura);
    setNome(g.nome);
    setSelecionadas(new Set(g.permissoes.map((p) => permKey(p.modulo, p.acao))));
    setOpen(true);
  };

  const togglePerm = (modulo: Modulo, acao: Acao) => {
    if (readOnly) return;
    setSelecionadas((prev) => {
      const next = new Set(prev);
      const k = permKey(modulo, acao);
      if (next.has(k)) {
        next.delete(k);
        // Ao remover VISUALIZAR, remove também GERENCIAR e EXCLUIR da mesma linha
        if (acao === "VISUALIZAR") {
          next.delete(permKey(modulo, "GERENCIAR"));
          next.delete(permKey(modulo, "EXCLUIR"));
        }
      } else {
        next.add(k);
        // Ao conceder GERENCIAR ou EXCLUIR, garante VISUALIZAR automaticamente
        if (acao !== "VISUALIZAR") {
          next.add(permKey(modulo, "VISUALIZAR"));
        }
      }
      return next;
    });
  };

  const marcarTudo = () => {
    if (readOnly) return;
    const all = new Set<string>();
    for (const m of MODULOS) {
      for (const a of ACOES) all.add(permKey(m.key, a.key));
    }
    setSelecionadas(all);
  };

  const marcarSomenteLeitura = () => {
    if (readOnly) return;
    setSelecionadas(new Set(MODULOS.map((m) => permKey(m.key, "VISUALIZAR"))));
  };

  const limparTudo = () => {
    if (readOnly) return;
    setSelecionadas(new Set());
  };

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly) {
      setOpen(false);
      return;
    }
    const permissoes = Array.from(selecionadas).map((k) => {
      const [modulo = "", acao = ""] = k.split("::");
      return { modulo, acao };
    });
    const ok = await run(async () => {
      if (editingId) {
        await editarGrupoPermissao({
          data: { id: editingId, nome, permissoes, atorLogin: usuario.login },
        });
      } else {
        await criarGrupoPermissao({
          data: { nome, permissoes, atorLogin: usuario.login },
        });
      }
      await recarregarAuth();
    }, editingId ? "Grupo de permissão atualizado!" : "Grupo de permissão criado!");
    if (ok) setOpen(false);
  };

  const excluir = async (g: GrupoRow) => {
    const { isConfirmed } = await Swal.fire({
      title: `Excluir grupo "${g.nome}"?`,
      text: "Só é possível excluir grupos sem usuários vinculados.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Excluir",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
      reverseButtons: true,
    });
    if (!isConfirmed) return;
    await run(async () => {
      await excluirGrupoPermissao({ data: { id: g.id, atorLogin: usuario.login } });
      await recarregarAuth();
    }, "Grupo excluído com sucesso!");
  };

  const totalCelulas = MODULOS.length * ACOES.length;

  return (
    <AppShell>
      <LoadingOverlay show={saving} label="Salvando grupo de permissão..." />
      <PageHeader
        title="Grupos de Permissão"
        subtitle="Matriz dinâmica de autoridades (Módulo × Ação) sem herança implícita entre grupos"
        actions={
          canManage ? (
            <Btn onClick={abrirNovo}>
              <Plus className="h-4 w-4" /> Novo Grupo
            </Btn>
          ) : undefined
        }
      />

      <div className="grid gap-4 md:grid-cols-3">
        {grupos.map((g) => {
          const pct = Math.round((g.permissoes.length / totalCelulas) * 100);
          return (
            <div key={g.id} className="card-surface flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="grid h-9 w-9 place-items-center rounded-lg bg-primary/10 text-primary">
                      <KeyRound className="h-4 w-4" />
                    </div>
                    <div>
                      <h2 className="font-semibold text-navy">{g.nome}</h2>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Users className="h-3 w-3" /> {g.usuarios} usuário(s)
                      </div>
                    </div>
                  </div>
                  <Pill tone={pct === 100 ? "success" : pct >= 50 ? "info" : "neutral"}>
                    {g.permissoes.length}/{totalCelulas}
                  </Pill>
                </div>

                <div className="mt-4">
                  <div className="mb-1 flex justify-between text-[11px] text-muted-foreground">
                    <span>Cobertura da matriz</span>
                    <span className="font-mono font-medium">{pct}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full bg-primary transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-1.5 border-t pt-3">
                <button
                  type="button"
                  onClick={() => abrirGrupo(g, true)}
                  className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1.5 text-xs font-medium hover:bg-muted"
                >
                  <Eye className="h-3.5 w-3.5" /> Matriz
                </button>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => abrirGrupo(g, false)}
                    className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary hover:bg-primary hover:text-primary-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" /> Editar
                  </button>
                )}
                {canDelete && (
                  <button
                    type="button"
                    onClick={() => excluir(g)}
                    className="inline-flex items-center gap-1 rounded-md border border-destructive/40 bg-destructive/10 p-1.5 text-destructive hover:bg-destructive hover:text-white"
                    title="Excluir grupo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => !saving && setOpen(false)} />
          <form onSubmit={salvar} className="card-surface relative flex max-h-[92vh] w-full max-w-3xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-navy">
                  {readOnly
                    ? `Matriz de Permissões — ${nome}`
                    : editingId
                      ? `Editar Grupo: ${nome}`
                      : "Novo Grupo de Permissão"}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Cada célula corresponde a uma authority <code className="font-mono">MODULO_ACAO</code> (ex.:{" "}
                  <code className="font-mono">CONTRATOS_GERENCIAR</code>).
                </p>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-muted"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-6">
              <div>
                <Label required>Nome do Grupo</Label>
                <input
                  required
                  disabled={readOnly}
                  maxLength={60}
                  className="field"
                  placeholder="Ex.: Auditoria, Operador Nível 2"
                  value={nome}
                  onChange={(e) => setNome(e.target.value)}
                />
              </div>

              {!readOnly && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-medium text-muted-foreground">Atalhos:</span>
                  <button
                    type="button"
                    onClick={marcarTudo}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 hover:bg-muted"
                  >
                    <CheckSquare className="h-3.5 w-3.5 text-primary" /> Marcar tudo
                  </button>
                  <button
                    type="button"
                    onClick={marcarSomenteLeitura}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 hover:bg-muted"
                  >
                    <Eye className="h-3.5 w-3.5 text-primary" /> Somente visualização
                  </button>
                  <button
                    type="button"
                    onClick={limparTudo}
                    className="inline-flex items-center gap-1 rounded border px-2.5 py-1 hover:bg-muted"
                  >
                    <Square className="h-3.5 w-3.5 text-muted-foreground" /> Limpar
                  </button>
                  <span className="ml-auto font-mono text-muted-foreground">
                    {selecionadas.size}/{totalCelulas} marcadas
                  </span>
                </div>
              )}

              <div className="overflow-hidden rounded-lg border">
                <table className="w-full text-sm">
                  <thead>
                    <tr>
                      <Th>Módulo</Th>
                      <Th>Escopo</Th>
                      {ACOES.map((a) => (
                        <Th key={a.key} className="text-center">
                          {a.label}
                        </Th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {MODULOS.map((m) => (
                      <tr key={m.key} className="odd:bg-card even:bg-muted/40">
                        <Td>
                          <div className="font-medium text-navy">{m.label}</div>
                          <div className="font-mono text-[10px] text-muted-foreground">{m.key}</div>
                        </Td>
                        <Td>
                          <Pill tone={m.origem === "telefonar" ? "info" : "neutral"}>
                            {m.origem === "telefonar" ? "Domínio" : "Operação"}
                          </Pill>
                        </Td>
                        {ACOES.map((a) => {
                          const checked = selecionadas.has(permKey(m.key, a.key));
                          return (
                            <Td key={a.key} className="text-center">
                              <input
                                type="checkbox"
                                disabled={readOnly}
                                checked={checked}
                                onChange={() => togglePerm(m.key, a.key)}
                                aria-label={`${m.label} - ${a.label}`}
                                className="h-4 w-4 cursor-pointer accent-primary disabled:cursor-default"
                              />
                            </Td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Btn type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>
                {readOnly ? "Fechar" : "Cancelar"}
              </Btn>
              {!readOnly && (
                <Btn type="submit" disabled={saving}>
                  {editingId ? "Salvar Matriz" : "Criar Grupo"}
                </Btn>
              )}
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
