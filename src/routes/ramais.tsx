import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Plus, Search, Pencil, X, Eye, Trash2, Lock, History } from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "sonner";
import { AppShell } from "@/components/sistel/AppShell";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { cn } from "@/lib/utils";
import { useSave } from "@/lib/use-save";
import { useAuth } from "@/lib/auth";
import { labelStatusMonitoramento, toneStatusMonitoramento } from "@/lib/domain";
import { masks } from "@/lib/masks";
import { getRamais } from "@/server/queries";
import { criarRamal, editarRamal, excluirRamal } from "@/server/mutations";

export const Route = createFileRoute("/ramais")({
  head: () => ({
    meta: [
      { title: "Ramais" },
      { name: "description", content: "Cadastro e vinculação de ramais físicos e virtuais com monitoramento SIP." },
      { property: "og:title", content: "Ramais" },
      { property: "og:description", content: "Cadastro e vinculação de ramais físicos e virtuais com monitoramento SIP." },
    ],
  }),
  loader: () => getRamais(),
  component: Ramais,
});

function Ramais() {
  const { rows, setores, dotacoes, aparelhosLivres } = Route.useLoaderData();
  const { usuario, pode } = useAuth();
  const router = useRouter();
  const { saving, run } = useSave();

  const canManage = pode("RAMAIS", "GERENCIAR");
  const canDelete = pode("RAMAIS", "EXCLUIR");

  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<(typeof rows)[number] | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingRamal, setViewingRamal] = useState<(typeof rows)[number] | null>(null);

  const [virtual, setVirtual] = useState(false);
  const [form, setForm] = useState({
    numero: "",
    setorNome: "",
    dotacaoNome: "",
    aparelhoFixoId: "",
    senhaSip: "",
    ativo: true,
    observacoes: "",
  });

  const isEdit = editingRow !== null;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      `${r.n} ${r.setor} ${r.secretaria} ${r.dot} ${r.aparelho} ${r.statusMonitoramento}`.toLowerCase().includes(term),
    );
  }, [q, rows]);

  const opcoesAparelho = useMemo(() => {
    const base = [...aparelhosLivres];
    if (editingRow?.aparelhoFixoId) {
      const idStr = String(editingRow.aparelhoFixoId);
      if (!base.some((a) => a.value === idStr)) {
        base.unshift({
          value: idStr,
          label: `${editingRow.aparelho} (atualmente vinculado)`,
        });
      }
    }
    return base;
  }, [aparelhosLivres, editingRow]);

  const handleOpenNew = () => {
    setEditingRow(null);
    setVirtual(false);
    setForm({
      numero: "",
      setorNome: "",
      dotacaoNome: "",
      aparelhoFixoId: "",
      senhaSip: "",
      ativo: true,
      observacoes: "",
    });
    setOpen(true);
  };

  const handleEdit = (r: (typeof rows)[number]) => {
    setEditingRow(r);
    setVirtual(r.virtual);
    setForm({
      numero: r.n,
      setorNome: r.setor,
      dotacaoNome: r.dot,
      aparelhoFixoId: r.aparelhoFixoId ? String(r.aparelhoFixoId) : "",
      senhaSip: "",
      ativo: r.ativo,
      observacoes: r.observacoes,
    });
    setOpen(true);
  };

  const handleDelete = async (r: (typeof rows)[number]) => {
    const res = await Swal.fire({
      icon: "warning",
      title: "Excluir ramal?",
      text: `Deseja excluir o ramal ${r.n} (${r.setor})? O aparelho vinculado voltará a ficar disponível.`,
      showCancelButton: true,
      confirmButtonText: "Excluir",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
    });
    if (!res.isConfirmed) return;
    try {
      await excluirRamal({ data: { id: r.id, atorLogin: usuario.login } });
      toast.success(`Ramal ${r.n} excluído`);
      await router.invalidate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao excluir ramal");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      numero: form.numero.trim(),
      setorNome: form.setorNome,
      dotacaoNome: form.dotacaoNome,
      ehVirtual: virtual,
      aparelhoFixoId: !virtual && form.aparelhoFixoId ? Number(form.aparelhoFixoId) : null,
      senhaSip: form.senhaSip.trim() || undefined,
      ativo: form.ativo,
      observacoes: form.observacoes.trim() || undefined,
      atorLogin: usuario.login,
    };
    const ok = await run(
      () => (isEdit && editingRow ? editarRamal({ data: { id: editingRow.id, ...payload } }) : criarRamal({ data: payload })),
      isEdit ? "Ramal atualizado" : "Ramal cadastrado",
    );
    if (ok) setOpen(false);
  };

  return (
    <AppShell>
      <LoadingOverlay show={saving} />
      <PageHeader
        title="Ramais"
        subtitle="Cadastro de ramais físicos e virtuais com separação entre status cadastral e monitoramento de rede SIP"
        actions={
          canManage ? (
            <Btn onClick={handleOpenNew}>
              <Plus className="h-4 w-4" /> Novo Ramal
            </Btn>
          ) : undefined
        }
      />

      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field pl-9"
              placeholder="Buscar por número, setor, dotação ou aparelho..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {filtered.length} de {rows.length} ramais
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                <Th>Ramal</Th>
                <Th>Setor</Th>
                <Th>Dotação</Th>
                <Th>Tipo / Aparelho</Th>
                <Th>Cadastro</Th>
                <Th>Rede (SIP)</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={r.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td className="font-mono text-sm font-semibold text-navy">{r.n}</Td>
                  <Td>
                    <div className="font-medium text-navy">{r.setor}</div>
                    <div className="text-[11px] text-muted-foreground">{r.secretaria}</div>
                  </Td>
                  <Td className="font-mono text-xs">{r.dot}</Td>
                  <Td>
                    <div className="flex items-center gap-1.5">
                      <Pill tone={r.virtual ? "info" : "neutral"}>{r.virtual ? "Virtual" : "Físico"}</Pill>
                    </div>
                    <div className="mt-0.5 text-xs text-muted-foreground">{r.aparelho}</div>
                  </Td>
                  <Td>
                    <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Inativo"}</Pill>
                  </Td>
                  <Td>
                    <div className="flex flex-col gap-0.5">
                      <Pill tone={toneStatusMonitoramento(r.statusMonitoramento)}>
                        {labelStatusMonitoramento(r.statusMonitoramento)}
                        {r.statusMonitoramento === "OFFLINE" && r.falhasConsecutivas > 0 ? ` (${r.falhasConsecutivas}x)` : ""}
                      </Pill>
                      <span className="text-[11px] text-muted-foreground">{r.ultimaVerificacao}</span>
                    </div>
                  </Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setViewingRamal(r);
                          setViewOpen(true);
                        }}
                        className="rounded-md border border-border bg-background p-2 text-muted-foreground shadow-sm hover:bg-muted hover:text-navy"
                        aria-label="Visualizar"
                        title="Visualizar ramal"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => handleEdit(r)}
                          className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-white"
                          aria-label="Editar"
                          title="Editar ramal"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-destructive shadow-sm hover:bg-destructive hover:text-white"
                          aria-label="Excluir"
                          title="Excluir ramal"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <Td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Nenhum ramal encontrado.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {canManage && open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => !saving && setOpen(false)} />
          <form onSubmit={handleSubmit} className="card-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">
                {isEdit ? `Editar Ramal ${editingRow.n}` : "Cadastro de Ramal"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              <div>
                <Label required>Número do Ramal (3–11 dígitos)</Label>
                <input
                  required
                  className="field font-mono"
                  placeholder="3102"
                  maxLength={11}
                  pattern={masks.ramal.pattern}
                  title={masks.ramal.title}
                  value={form.numero}
                  onChange={(e) => setForm({ ...form, numero: masks.ramal.format(e.target.value) })}
                />
              </div>
              <div>
                <Label required>Status Cadastral</Label>
                <select
                  required
                  className="field"
                  value={form.ativo ? "true" : "false"}
                  onChange={(e) => setForm({ ...form, ativo: e.target.value === "true" })}
                >
                  <option value="true">Ativo (monitorável)</option>
                  <option value="false">Inativo (desativado administrativamente)</option>
                </select>
              </div>
              <div>
                <Label required>Setor</Label>
                <select
                  required
                  className="field"
                  value={form.setorNome}
                  onChange={(e) => setForm({ ...form, setorNome: e.target.value })}
                >
                  <option value="">Selecione...</option>
                  {setores.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label>Senha SIP (sigilosa · opcional)</Label>
                <input
                  type="password"
                  className="field font-mono"
                  maxLength={100}
                  placeholder={isEdit ? "Deixe em branco para manter a atual" : "Credencial SIP do ramal"}
                  value={form.senhaSip}
                  onChange={(e) => setForm({ ...form, senhaSip: e.target.value })}
                />
                <p className="mt-1 text-xs text-muted-foreground">
                  Campo @NotAudited: nunca é exposto na auditoria nem na visualização.
                </p>
              </div>
              <div className="col-span-full">
                <Label required>Dotação Orçamentária</Label>
                <select
                  required
                  className="field"
                  value={form.dotacaoNome}
                  onChange={(e) => setForm({ ...form, dotacaoNome: e.target.value })}
                >
                  <option value="">Selecione...</option>
                  {dotacoes.map((d) => (
                    <option key={d.value} value={d.value}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={() => setVirtual(!virtual)}
                className={cn(
                  "col-span-full flex items-center justify-between rounded-md border p-4 text-left transition-colors",
                  virtual ? "border-primary bg-accent" : "bg-muted/40",
                )}
              >
                <div>
                  <div className="text-sm font-semibold">É Ramal Virtual (Softphone / App)?</div>
                  <div className="text-xs text-muted-foreground">
                    Ramais virtuais não exigem aparelho fixo vinculado (constraint exclusiva).
                  </div>
                </div>
                <span className={cn("relative h-6 w-11 rounded-full transition-colors", virtual ? "bg-primary" : "bg-input")}>
                  <span
                    className={cn(
                      "absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all",
                      virtual ? "left-5" : "left-0.5",
                    )}
                  />
                </span>
              </button>

              {!virtual && (
                <div className="col-span-full">
                  <Label required>Aparelho Fixo Vinculado</Label>
                  <select
                    required={!virtual}
                    className="field"
                    value={form.aparelhoFixoId}
                    onChange={(e) => setForm({ ...form, aparelhoFixoId: e.target.value })}
                  >
                    <option value="">Selecione um aparelho disponível...</option>
                    {opcoesAparelho.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="col-span-full">
                <Label>Observações</Label>
                <textarea
                  className="field min-h-20"
                  rows={3}
                  value={form.observacoes}
                  onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Btn type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>
                Cancelar
              </Btn>
              <Btn type="submit" disabled={saving}>
                {isEdit ? "Atualizar" : "Salvar"}
              </Btn>
            </div>
          </form>
        </div>
      )}

      {viewOpen && viewingRamal && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setViewOpen(false)} />
          <div className="card-surface relative flex max-h-[90vh] w-full max-w-xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-navy">Visualizar Ramal {viewingRamal.n}</h2>
                <p className="text-xs text-muted-foreground">Dados cadastrais e estado de monitoramento de rede.</p>
              </div>
              <button
                type="button"
                onClick={() => setViewOpen(false)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Número do Ramal
                </span>
                <div className="mt-1 font-mono text-base font-semibold text-navy">{viewingRamal.n}</div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Status Cadastral / Rede
                </span>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <Pill tone={viewingRamal.ativo ? "success" : "neutral"}>
                    {viewingRamal.ativo ? "Ativo" : "Inativo"}
                  </Pill>
                  <Pill tone={toneStatusMonitoramento(viewingRamal.statusMonitoramento)}>
                    {labelStatusMonitoramento(viewingRamal.statusMonitoramento)}
                  </Pill>
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Setor</span>
                <div className="mt-1 text-sm font-medium text-foreground">{viewingRamal.setor}</div>
                <div className="text-xs text-muted-foreground">{viewingRamal.secretaria}</div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Dotação Orçamentária
                </span>
                <div className="mt-1 font-mono text-xs font-medium text-foreground">{viewingRamal.dot}</div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tipo / Aparelho Vinculado
                </span>
                <div className="mt-1 flex items-center gap-2">
                  <Pill tone={viewingRamal.virtual ? "info" : "neutral"}>
                    {viewingRamal.virtual ? "Virtual (Softphone)" : "Físico"}
                  </Pill>
                </div>
                <div className="mt-1 text-xs text-muted-foreground">{viewingRamal.aparelho}</div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Credencial SIP
                </span>
                <div className="mt-1 flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                  {viewingRamal.temSenhaSip ? "Configurada (sigilosa)" : "Não definida"}
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Última Verificação SIP
                </span>
                <div className="mt-1 text-xs font-medium text-foreground">{viewingRamal.ultimaVerificacao}</div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Falhas Consecutivas
                </span>
                <div className="mt-1 font-mono text-sm font-semibold text-navy">{viewingRamal.falhasConsecutivas}</div>
              </div>
              {viewingRamal.observacoes && (
                <div className="col-span-full rounded-md border bg-muted/20 p-3">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Observações
                  </span>
                  <div className="mt-1 text-sm text-foreground">{viewingRamal.observacoes}</div>
                </div>
              )}
              <div className="col-span-full rounded-md border border-dashed bg-muted/20 p-3 text-xs text-muted-foreground">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-navy">
                  <History className="h-3.5 w-3.5" /> Auditoria (Envers · v{viewingRamal.audit.version})
                </div>
                <div className="grid gap-1 sm:grid-cols-2">
                  <div>
                    Criado por <span className="font-mono text-foreground">{viewingRamal.audit.createdBy}</span> em{" "}
                    {viewingRamal.audit.createdAt}
                  </div>
                  <div>
                    Alterado por <span className="font-mono text-foreground">{viewingRamal.audit.updatedBy}</span> em{" "}
                    {viewingRamal.audit.updatedAt}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between border-t px-6 py-4">
              {canManage && (
                <Btn
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const r = viewingRamal;
                    setViewOpen(false);
                    handleEdit(r);
                  }}
                >
                  <Pencil className="h-4 w-4" /> Editar Ramal
                </Btn>
              )}
              <div className="ml-auto">
                <Btn type="button" onClick={() => setViewOpen(false)}>
                  Fechar
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
