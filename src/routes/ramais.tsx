import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Pencil, Search, X, Eye } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { useSave } from "@/lib/use-save";
import { cn } from "@/lib/utils";
import { getRamais } from "@/server/queries";
import { criarRamal, editarRamal } from "@/server/mutations";

export const Route = createFileRoute("/ramais")({
  head: () => ({
    meta: [
      { title: "Ramais — SISTEL" },
      { name: "description", content: "Cadastro e vínculo de ramais SIP a aparelhos físicos e setores." },
      { property: "og:title", content: "Ramais — SISTEL" },
      { property: "og:description", content: "Cadastro e vínculo de ramais SIP a aparelhos físicos e setores." },
    ],
  }),
  loader: () => getRamais(),
  component: Ramais,
});

function Ramais() {
  const { rows: data, setores, dotacoes, aparelhosLivres } = Route.useLoaderData();
  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingRamal, setViewingRamal] = useState<(typeof data)[0] | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editingRamal, setEditingRamal] = useState<string | null>(null);
  const [virtual, setVirtual] = useState(false);
  const [q, setQ] = useState("");
  const { saving, run } = useSave();

  const [form, setForm] = useState({
    numero: "",
    senhaSip: "",
    setorNome: "",
    dotacaoNome: "",
    status: "Ativo",
    aparelhoIp: "",
    observacoes: "",
  });

  const handleOpen = () => {
    setIsEdit(false);
    setEditingRamal(null);
    setForm({
      numero: "",
      senhaSip: "",
      setorNome: "",
      dotacaoNome: "",
      status: "Ativo",
      aparelhoIp: "",
      observacoes: "",
    });
    setVirtual(false);
    setOpen(true);
  };

  const handleEdit = (r: (typeof data)[0]) => {
    setIsEdit(true);
    setEditingRamal(r.n);
    const ip = r.aparelho !== "—" ? r.aparelho.split("·")[1]?.trim() || "" : "";
    setForm({
      numero: r.n,
      senhaSip: "",
      setorNome: r.setor,
      dotacaoNome: r.dot,
      status: r.ok ? "Ativo" : "Inativo",
      aparelhoIp: ip,
      observacoes: "",
    });
    setVirtual(r.virtual);
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await run(async () => {
      if (isEdit && editingRamal) {
        await editarRamal({
          data: {
            ...form,
            numeroOriginal: editingRamal,
            ehVirtual: virtual,
          },
        });
      } else {
        await criarRamal({
          data: {
            ...form,
            ehVirtual: virtual,
          },
        });
      }
    }, isEdit ? "Ramal atualizado com sucesso!" : "Ramal cadastrado com sucesso!");

    if (success) {
      setOpen(false);
    }
  };

  const filtered = data.filter(
    (r) =>
      r.n.toLowerCase().includes(q.toLowerCase()) ||
      r.setor.toLowerCase().includes(q.toLowerCase()) ||
      r.dot.toLowerCase().includes(q.toLowerCase())
  );

  return (
    <AppShell>
      <LoadingOverlay show={saving} label="Salvando ramal..." />
      <PageHeader
        title="Ramais"
        subtitle="Vínculo entre ramais lógicos (SIP) e aparelhos físicos do inventário"
        actions={<Btn onClick={handleOpen}><Plus className="h-4 w-4" /> Novo Ramal</Btn>}
      />
      <div className="card-surface overflow-hidden">
        <div className="border-b p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field pl-9"
              placeholder="Buscar ramal ou setor..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                <Th>Ramal</Th>
                <Th>Setor</Th>
                <Th>Dotação</Th>
                <Th>Tipo</Th>
                <Th>Aparelho Vinculado</Th>
                <Th className="text-center">Status</Th>
                <Th className="text-center">Ações</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={r.n} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td className="font-mono font-semibold text-navy">{r.n}</Td>
                  <Td>{r.setor}</Td>
                  <Td className="font-mono text-xs">{r.dot}</Td>
                  <Td><Pill tone={r.virtual ? "info" : "neutral"}>{r.virtual ? "Virtual" : "Físico IP"}</Pill></Td>
                  <Td className="text-muted-foreground">{r.aparelho}</Td>
                  <Td className="text-center"><Pill tone={r.ok ? "success" : "danger"}>{r.ok ? "Ativo · 200 OK" : "Inativo"}</Pill></Td>
                  <Td className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => {
                          setViewingRamal(r);
                          setViewOpen(true);
                        }}
                        className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                        aria-label="Visualizar"
                        title="Visualizar detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleEdit(r)}
                        className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                        aria-label="Editar"
                        title="Editar ramal"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>
                  </Td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <Td className="py-8 text-center text-muted-foreground">Nenhum ramal encontrado.</Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => !saving && setOpen(false)} />
          <form onSubmit={handleSubmit} className="card-surface relative w-full max-w-lg">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">
                {isEdit ? "Editar Ramal" : "Cadastro de Ramal"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-muted disabled:opacity-50"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2">
              <div>
                <Label required>Número do Ramal</Label>
                <input
                  required
                  className="field font-mono"
                  placeholder="Ex: 4310"
                  value={form.numero}
                  onChange={(e) => setForm({ ...form, numero: e.target.value })}
                />
              </div>
              <div>
                <Label>Senha SIP</Label>
                <input
                  type="password"
                  className="field"
                  placeholder="••••••••"
                  value={form.senhaSip}
                  onChange={(e) => setForm({ ...form, senhaSip: e.target.value })}
                />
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
                  {setores.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <Label required>Dotação Orçamentária</Label>
                <select
                  required
                  className="field"
                  value={form.dotacaoNome}
                  onChange={(e) => setForm({ ...form, dotacaoNome: e.target.value })}
                >
                  <option value="">Selecione...</option>
                  {dotacoes.map((d) => (
                    <option key={typeof d === 'string' ? d : d.value} value={typeof d === 'string' ? d : d.value}>
                      {typeof d === 'string' ? d : d.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-xs text-muted-foreground">Define a finalidade e a secretaria responsável pelo custeio.</p>
              </div>
              <div>
                <Label required>Status</Label>
                <select
                  required
                  className="field"
                  value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}
                >
                  <option value="Ativo">Ativo</option>
                  <option value="Inativo">Inativo</option>
                </select>
              </div>
              <div>
                <Label>Falhas Consecutivas</Label>
                <input type="number" min={0} defaultValue={0} readOnly className="field bg-muted/40" />
                <p className="mt-1 text-xs text-muted-foreground">Atualizado pelo Motor de Rede.</p>
              </div>
              <div className="col-span-full">
                <Label>Observações</Label>
                <textarea
                  className="field min-h-20"
                  rows={3}
                  value={form.observacoes}
                  onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
                />
              </div>
              <button
                type="button"
                onClick={() => setVirtual(!virtual)}
                className={cn(
                  "col-span-full flex items-center justify-between rounded-md border p-4 text-left transition-colors",
                  virtual ? "border-primary bg-accent" : "bg-muted/40"
                )}
              >
                <div>
                  <div className="text-sm font-semibold">É Ramal Virtual (Softphone/ZoiPer)?</div>
                  <div className="text-xs text-muted-foreground">Ramais virtuais não exigem aparelho físico vinculado</div>
                </div>
                <span className={cn("relative h-6 w-11 rounded-full transition-colors", virtual ? "bg-primary" : "bg-input")}>
                  <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all", virtual ? "left-5" : "left-0.5")} />
                </span>
              </button>
              {!virtual && (
                <div className="col-span-full">
                  <Label required>Aparelho Fixo Vinculado</Label>
                  <select
                    required={!virtual}
                    className="field"
                    value={form.aparelhoIp}
                    onChange={(e) => setForm({ ...form, aparelhoIp: e.target.value })}
                  >
                    <option value="">Selecione por IP/MAC e Localização...</option>
                    {aparelhosLivres.map((a) => (
                      <option key={typeof a === 'string' ? a : a.value} value={typeof a === 'string' ? a : a.value}>
                        {typeof a === 'string' ? a : a.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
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
                <h2 className="text-lg font-semibold text-navy">
                  Visualizar Ramal {viewingRamal.n}
                </h2>
                <p className="text-xs text-muted-foreground">Detalhes completos do ramal SIP.</p>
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
                <div className="mt-1 font-mono text-base font-semibold text-navy">
                  {viewingRamal.n}
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Status
                </span>
                <div className="mt-1">
                  <Pill tone={viewingRamal.ok ? "success" : "danger"}>
                    {viewingRamal.ok ? "Ativo · 200 OK" : "Inativo"}
                  </Pill>
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Setor
                </span>
                <div className="mt-1 text-sm font-medium text-foreground">
                  {viewingRamal.setor}
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Dotação Orçamentária
                </span>
                <div className="mt-1 font-mono text-xs font-medium text-foreground">
                  {viewingRamal.dot}
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tipo de Ramal
                </span>
                <div className="mt-1">
                  <Pill tone={viewingRamal.virtual ? "info" : "neutral"}>
                    {viewingRamal.virtual ? "Virtual (Softphone)" : "Físico IP"}
                  </Pill>
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Aparelho Fixo Vinculado
                </span>
                <div className="mt-1 text-sm font-medium text-foreground">
                  {viewingRamal.aparelho}
                </div>
              </div>
            </div>
            <div className="flex justify-between items-center border-t px-6 py-4">
              <Btn
                type="button"
                variant="outline"
                onClick={() => {
                  const r = viewingRamal;
                  setViewOpen(false);
                  if (r) handleEdit(r);
                }}
              >
                <Pencil className="h-4 w-4" /> Editar Ramal
              </Btn>
              <Btn type="button" onClick={() => setViewOpen(false)}>
                Fechar
              </Btn>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
