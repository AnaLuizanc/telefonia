import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Search, Smartphone, CreditCard, UploadCloud, FileCheck2, User, Plus, X, Undo2 } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { useSave } from "@/lib/use-save";
import { cn } from "@/lib/utils";
import { buscarServidor, getEmprestimoOpcoes } from "@/server/queries";
import { criarEmprestimo, devolverEmprestimo } from "@/server/mutations";

export const Route = createFileRoute("/emprestimos")({
  head: () => ({
    meta: [
      { title: "Empréstimos e Devoluções — SISTEL" },
      { name: "description", content: "Registro de empréstimos de celulares e chips com termo de responsabilidade." },
      { property: "og:title", content: "Empréstimos e Devoluções — SISTEL" },
      { property: "og:description", content: "Registro de empréstimos de celulares e chips com termo de responsabilidade." },
    ],
  }),
  loader: () => getEmprestimoOpcoes(),
  component: Emprestimos,
});

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card-surface p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-navy text-xs font-semibold text-primary-foreground">{n}</span>
        <h2 className="font-semibold text-navy">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Emprestimos() {
  const { celulares, chips, emprestimos } = Route.useLoaderData();
  const [open, setOpen] = useState(false);
  const [devolvendo, setDevolvendo] = useState<(typeof emprestimos)[number] | null>(null);
  const [devForm, setDevForm] = useState({ dataDevolucao: "", conservacaoDevolucao: "Bom", celular: false, chip: false });
  const hoje = () => new Date().toISOString().split("T")[0] || "";
  const buscar = useServerFn(buscarServidor);
  const [q, setQ] = useState("");
  const [servidor, setServidor] = useState<Awaited<ReturnType<typeof buscarServidor>>>(null);
  const [buscou, setBuscou] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const { saving, run } = useSave();

  const [form, setForm] = useState({
    celularImei: "",
    chipNumero: "",
    dataEntrega: new Date().toISOString().split("T")[0] || "",
    dataDevolucaoPrevista: "",
    conservacaoEntrega: "Bom",
    observacoes: "",
  });

  const handleBuscar = async () => {
    if (!q.trim()) return;
    const res = await buscar({ data: { q } });
    setServidor(res);
    setBuscou(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servidor || servidor.pendencia) return;

    const success = await run(async () => {
      await criarEmprestimo({
        data: {
          funcionarioId: servidor.id,
          celularImei: form.celularImei || undefined,
          chipNumero: form.chipNumero || undefined,
          dataEntrega: form.dataEntrega,
          dataDevolucaoPrevista: form.dataDevolucaoPrevista || undefined,
          conservacaoEntrega: form.conservacaoEntrega,
          observacoes: form.observacoes || undefined,
        },
      });
    }, "Empréstimo registrado com sucesso!");

    if (success) {
      setOpen(false);
      setServidor(null);
      setBuscou(false);
      setQ("");
      setFile(null);
      setForm({
        celularImei: "",
        chipNumero: "",
        dataEntrega: new Date().toISOString().split("T")[0] || "",
        dataDevolucaoPrevista: "",
        conservacaoEntrega: "Bom",
        observacoes: "",
      });
    }
  };

  const handleDevolver = async (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!devolvendo) return;
    const success = await run(async () => {
      await devolverEmprestimo({
        data: {
          id: devolvendo.id,
          dataDevolucao: devForm.dataDevolucao,
          conservacaoDevolucao: devForm.conservacaoDevolucao,
          devolverCelular: devForm.celular,
          devolverChip: devForm.chip,
        },
      });
    }, "Devolução registrada com sucesso!");
    if (success) setDevolvendo(null);
  };

  return (
    <AppShell>
      <LoadingOverlay show={saving} label={devolvendo ? "Registrando devolução..." : "Registrando empréstimo..."} />
      <PageHeader
        title="Empréstimos e Devoluções"
        subtitle="Cessão de celular móvel e/ou chip a servidor municipal"
        actions={emprestimos.length > 0 ? <Btn onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Novo Empréstimo</Btn> : undefined}
      />

      <div className="card-surface overflow-hidden">
        {emprestimos.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <p className="text-sm text-muted-foreground">Nenhum empréstimo registrado.</p>
            <Btn onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Novo Empréstimo</Btn>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-muted/60">
                <tr>
                  <Th>Servidor</Th>
                  <Th>Matrícula</Th>
                  <Th>Itens</Th>
                  <Th>Entrega</Th>
                  <Th>Devolução prevista</Th>
                  <Th className="text-center">Status</Th>
                  <Th className="text-center">Ações</Th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {emprestimos.map((e) => (
                  <tr key={e.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                    <Td className="font-medium">{e.servidor}</Td>
                    <Td className="font-mono text-xs">{e.matricula}</Td>
                    <Td>{e.itens}</Td>
                    <Td>{e.entrega}</Td>
                    <Td>{e.previsto}</Td>
                    <Td className="text-center"><Pill tone={e.status === "Em uso" ? "warning" : "success"}>{e.status}</Pill></Td>
                    <Td className="text-center">
                      {e.status !== "Devolvido" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setDevolvendo(e);
                            setDevForm({ dataDevolucao: hoje(), conservacaoDevolucao: "Bom", celular: !!e.celularPendente, chip: !!e.chipPendente });
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                          title="Registrar devolução"
                        >
                          <Undo2 className="h-4 w-4" /> Devolver
                        </button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {devolvendo && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => !saving && setDevolvendo(null)} />
          <form onSubmit={handleDevolver} className="card-surface relative w-full max-w-md">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">Registrar Devolução</h2>
              <button type="button" disabled={saving} onClick={() => setDevolvendo(null)} className="rounded p-1 hover:bg-muted" aria-label="Fechar">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 p-6">
              <div className="rounded-md border bg-muted/20 p-3 text-sm">
                <div className="font-medium">{devolvendo.servidor}</div>
                <div className="mb-2 text-muted-foreground">Selecione o que está sendo devolvido:</div>
                <div className="grid gap-2">
                  {devolvendo.celularPendente && (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="h-4 w-4" checked={devForm.celular} onChange={(ev) => setDevForm({ ...devForm, celular: ev.target.checked })} />
                      Celular · IMEI {devolvendo.celularPendente}
                    </label>
                  )}
                  {devolvendo.chipPendente && (
                    <label className="flex items-center gap-2">
                      <input type="checkbox" className="h-4 w-4" checked={devForm.chip} onChange={(ev) => setDevForm({ ...devForm, chip: ev.target.checked })} />
                      Chip · {devolvendo.chipPendente}
                    </label>
                  )}
                </div>
              </div>
              <div>
                <Label required>Data de Devolução</Label>
                <input
                  required
                  type="date"
                  className="field"
                  value={devForm.dataDevolucao}
                  onChange={(ev) => setDevForm({ ...devForm, dataDevolucao: ev.target.value })}
                />
              </div>
              <div>
                <Label required>Conservação na Devolução</Label>
                <select
                  required
                  className="field"
                  value={devForm.conservacaoDevolucao}
                  onChange={(ev) => setDevForm({ ...devForm, conservacaoDevolucao: ev.target.value })}
                >
                  <option value="Novo">Novo</option>
                  <option value="Bom">Bom</option>
                  <option value="Regular">Regular</option>
                  <option value="Ruim">Ruim</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Btn type="button" variant="outline" disabled={saving} onClick={() => setDevolvendo(null)}>Cancelar</Btn>
              <Btn type="submit" disabled={saving || (!devForm.celular && !devForm.chip)}>Confirmar Devolução</Btn>
            </div>
          </form>
        </div>
      )}

      {open && (
      <div className="fixed inset-0 z-50 overflow-y-auto p-4">
        <div className="fixed inset-0 bg-navy/50" onClick={() => !saving && setOpen(false)} />
        <div className="relative mx-auto my-4 w-full max-w-3xl rounded-lg bg-background p-6 shadow-xl">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy">Registro de Empréstimo</h2>
            <button type="button" disabled={saving} onClick={() => setOpen(false)} className="rounded p-1 hover:bg-muted" aria-label="Fechar">
              <X className="h-5 w-5" />
            </button>
          </div>
      <form onSubmit={handleSubmit} className="grid gap-6">
        <Section n={1} title="Busca de Servidor">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="field pl-9"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="CPF ou Matrícula"
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleBuscar();
                  }
                }}
              />
            </div>
            <Btn type="button" variant="navy" onClick={handleBuscar}>
              Buscar servidor
            </Btn>
          </div>
          {buscou && !servidor && (
            <p className="mt-4 text-sm text-muted-foreground">Nenhum servidor encontrado para este CPF/matrícula.</p>
          )}
          {servidor && (
            <>
              <div className="mt-4 flex items-center gap-4 rounded-md border bg-muted/40 p-4">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground">
                  <User className="h-6 w-6" />
                </div>
                <div className="grid flex-1 gap-1 text-sm sm:grid-cols-3">
                  <div>
                    <div className="text-xs text-muted-foreground">Nome</div>
                    <div className="font-medium">{servidor.nome}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">E-mail</div>
                    <div className="font-medium">{servidor.email}</div>
                  </div>
                  <div>
                    <div className="text-xs text-muted-foreground">Setor</div>
                    <div className="font-medium">{servidor.setor}</div>
                  </div>
                </div>
              </div>
              {servidor.pendencia && (
                <div className="mt-4 flex gap-3 rounded-md border border-l-4 border-warning border-l-destructive bg-warning/15 p-4">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
                  <div className="text-sm">
                    <div className="font-semibold text-destructive">Bloqueio Automático</div>
                    <p className="mt-0.5 text-warning-foreground">
                      <strong>Atenção:</strong> Este servidor possui pendência de devolução ativa ({servidor.pendencia}).
                      Regularize a devolução antes de registrar novo empréstimo.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </Section>

        <Section n={2} title="Seleção do Kit">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Celular Móvel Disponível</Label>
              <div className="relative">
                <Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  className="field pl-9"
                  value={form.celularImei}
                  onChange={(e) => setForm({ ...form, celularImei: e.target.value })}
                >
                  <option value="">Buscar por IMEI ou Modelo...</option>
                  {celulares.map((o) => (
                    <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
                      {typeof o === 'string' ? o : o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <Label>Chip de Operadora Disponível</Label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select
                  className="field pl-9"
                  value={form.chipNumero}
                  onChange={(e) => setForm({ ...form, chipNumero: e.target.value })}
                >
                  <option value="">Buscar por Número ou ICCID...</option>
                  {chips.map((o) => (
                    <option key={typeof o === 'string' ? o : o.value} value={typeof o === 'string' ? o : o.value}>
                      {typeof o === 'string' ? o : o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </Section>

        <Section n={3} title="Prazos e Conservação">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label required>Data de Entrega</Label>
              <input
                required
                type="date"
                className="field"
                value={form.dataEntrega}
                onChange={(e) => setForm({ ...form, dataEntrega: e.target.value })}
              />
            </div>
            <div>
              <Label>Devolução Prevista</Label>
              <input
                type="date"
                className="field"
                value={form.dataDevolucaoPrevista}
                onChange={(e) => setForm({ ...form, dataDevolucaoPrevista: e.target.value })}
              />
            </div>
            <div>
              <Label required>Conservação na Entrega</Label>
              <select
                required
                className="field"
                value={form.conservacaoEntrega}
                onChange={(e) => setForm({ ...form, conservacaoEntrega: e.target.value })}
              >
                <option value="Novo">Novo</option>
                <option value="Bom">Bom</option>
                <option value="Regular">Regular</option>
                <option value="Ruim">Ruim</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <Label>Observações</Label>
              <textarea
                className="field min-h-20"
                rows={3}
                value={form.observacoes}
                onChange={(e) => setForm({ ...form, observacoes: e.target.value })}
              />
            </div>
          </div>
        </Section>

        <Section n={4} title="Respaldo Jurídico">
          <Label required>Termo de Responsabilidade Assinado (Memorando PDF)</Label>
          <label
            onDragOver={(e) => {
              e.preventDefault();
              setDrag(true);
            }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDrag(false);
              setFile(e.dataTransfer.files[0]?.name ?? null);
            }}
            className={cn(
              "flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-10 text-center transition-colors",
              drag ? "border-primary bg-accent" : "border-input bg-muted/30 hover:bg-muted/60"
            )}
          >
            <input
              type="file"
              accept="application/pdf"
              className="hidden"
              onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)}
            />
            {file ? (
              <>
                <FileCheck2 className="h-10 w-10 text-success" />
                <div className="mt-2 font-medium">{file}</div>
                <div className="text-xs text-muted-foreground">Clique para substituir</div>
              </>
            ) : (
              <>
                <UploadCloud className="h-10 w-10 text-primary" />
                <div className="mt-2 font-medium">Arraste o PDF aqui ou clique para selecionar</div>
                <div className="text-xs text-muted-foreground">Somente PDF · máx. 10 MB</div>
              </>
            )}
          </label>
        </Section>

        <div className="flex justify-end gap-2">
          <Btn type="button" variant="outline" disabled={saving} onClick={() => setServidor(null)}>
            Limpar
          </Btn>
          <Btn
            type="submit"
            disabled={saving || !servidor || !!servidor.pendencia}
            {...(servidor?.pendencia ? { title: "Bloqueado por pendência de devolução" } : {})}
          >
            Registrar Empréstimo
          </Btn>
        </div>
      </form>
        </div>
      </div>
      )}
    </AppShell>
  );
}
