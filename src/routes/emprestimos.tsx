import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import {
  AlertTriangle,
  Search,
  Smartphone,
  CreditCard,
  UploadCloud,
  FileCheck2,
  User,
  Plus,
  X,
  Undo2,
  CheckCircle2,
  RefreshCw,
  Pencil,
} from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { useSave } from "@/lib/use-save";
import Swal from "sweetalert2";
import { cn } from "@/lib/utils";
import { buscarServidor, getEmprestimoOpcoes } from "@/server/queries";
import { criarEmprestimo, devolverEmprestimo, editarEmprestimo } from "@/server/mutations";

export const Route = createFileRoute("/emprestimos")({
  head: () => ({
    meta: [
      { title: "Empréstimos e Devoluções" },
      { name: "description", content: "Registro de empréstimos de celulares e chips com termo de responsabilidade." },
      { property: "og:title", content: "Empréstimos e Devoluções" },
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
  const { celulares, chips, emprestimos, servidores } = Route.useLoaderData();
  const [open, setOpen] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [devolvendo, setDevolvendo] = useState<(typeof emprestimos)[number] | null>(null);
  const [devForm, setDevForm] = useState({ dataDevolucao: "", conservacaoDevolucao: "Bom", celular: false, chip: false });
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const hoje = () => new Date().toISOString().split("T")[0] || "";
  const buscar = useServerFn(buscarServidor);
  const [q, setQ] = useState("");
  const [servidor, setServidor] = useState<(typeof servidores)[number] | null>(null);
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

  const emprestimosFiltrados = emprestimos.filter((e) => {
    if (!termoPesquisa.trim()) return true;
    const termo = termoPesquisa.trim().toLowerCase();
    return (
      e.servidor.toLowerCase().includes(termo) ||
      e.matricula.toLowerCase().includes(termo)
    );
  });

  const handleNovoEmprestimo = () => {
    setEditandoId(null);
    setServidor(null);
    setBuscou(false);
    setQ("");
    setFile(null);
    setForm({
      celularImei: "",
      chipNumero: "",
      dataEntrega: hoje(),
      dataDevolucaoPrevista: "",
      conservacaoEntrega: "Bom",
      observacoes: "",
    });
    setOpen(true);
  };

  const handleEditar = (e: (typeof emprestimos)[number]) => {
    if (e.status === "Devolvido") {
      void Swal.fire({
        icon: "info",
        title: "Empréstimo finalizado",
        text: "Este empréstimo já foi totalmente devolvido e não pode ser editado.",
        timer: 3500,
        showConfirmButton: false,
      });
      return;
    }
    setEditandoId(e.id);
    const serv = servidores.find((s) => s.id === e.funcionarioId) || {
      id: e.funcionarioId,
      nome: e.servidor,
      matricula: e.matricula,
      cpf: "—",
      email: "—",
      setor: "—",
      pendencia: null,
    };
    setServidor(serv);
    setBuscou(true);
    setFile(e.termoPdf ? e.termoPdf.split("/").pop() || e.termoPdf : null);
    setForm({
      celularImei: e.celularImei ?? "",
      chipNumero: e.chipNumero ?? "",
      dataEntrega: e.dataEntregaRaw ?? hoje(),
      dataDevolucaoPrevista: e.devolucaoPrevistaRaw ?? "",
      conservacaoEntrega: e.conservacaoEntrega ?? "Bom",
      observacoes: e.observacoes ?? "",
    });
    setOpen(true);
  };

  const handleBuscar = async () => {
    const termo = q.trim();
    if (!termo) return;
    const termoLower = termo.toLowerCase();
    const termoDig = termo.replace(/\D/g, "");

    // Busca rápida nos servidores já carregados
    const local = servidores.find(
      (s) =>
        s.nome.toLowerCase().includes(termoLower) ||
        s.matricula.toLowerCase().includes(termoLower) ||
        (termoDig.length >= 3 && s.cpf.replace(/\D/g, "").includes(termoDig)),
    );

    if (local) {
      setServidor(local);
      setBuscou(true);
      return;
    }

    const res = await buscar({ data: { q: termo } });
    setServidor(res);
    setBuscou(true);
  };

  const handleSelectServidor = (idStr: string) => {
    if (!idStr) {
      setServidor(null);
      setBuscou(false);
      return;
    }
    const found = servidores.find((s) => String(s.id) === idStr) || null;
    setServidor(found);
    setBuscou(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!servidor) {
      void Swal.fire({
        icon: "warning",
        title: "Selecione o servidor",
        text: "Escolha o servidor municipal do empréstimo.",
        timer: 3500,
        showConfirmButton: false,
      });
      return;
    }

    if (!form.celularImei && !form.chipNumero) {
      void Swal.fire({
        icon: "warning",
        title: "Selecione ao menos um item",
        text: "Escolha ao menos um celular móvel ou um chip de operadora para o empréstimo.",
        timer: 3500,
        showConfirmButton: false,
      });
      return;
    }

    const success = await run(async () => {
      if (editandoId) {
        await editarEmprestimo({
          data: {
            id: editandoId,
            funcionarioId: servidor.id,
            celularImei: form.celularImei || undefined,
            chipNumero: form.chipNumero || undefined,
            dataEntrega: form.dataEntrega,
            dataDevolucaoPrevista: form.dataDevolucaoPrevista || undefined,
            conservacaoEntrega: form.conservacaoEntrega,
            termoResponsabilidadePdf: file || undefined,
            observacoes: form.observacoes || undefined,
          },
        });
      } else {
        await criarEmprestimo({
          data: {
            funcionarioId: servidor.id,
            celularImei: form.celularImei || undefined,
            chipNumero: form.chipNumero || undefined,
            dataEntrega: form.dataEntrega,
            dataDevolucaoPrevista: form.dataDevolucaoPrevista || undefined,
            conservacaoEntrega: form.conservacaoEntrega,
            termoResponsabilidadePdf: file || undefined,
            observacoes: form.observacoes || undefined,
          },
        });
      }
    }, editandoId ? "Empréstimo atualizado com sucesso!" : "Empréstimo registrado com sucesso!");

    if (success) {
      setOpen(false);
      setEditandoId(null);
      setServidor(null);
      setBuscou(false);
      setQ("");
      setFile(null);
      setForm({
        celularImei: "",
        chipNumero: "",
        dataEntrega: hoje(),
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

  // Garante que o celular atual do empréstimo em edição apareça nas opções
  const celularesOpcoes = [...celulares];
  if (
    editandoId &&
    form.celularImei &&
    !celularesOpcoes.some((c) => (typeof c === "string" ? c : c.value) === form.celularImei)
  ) {
    const empAtual = emprestimos.find((e) => e.id === editandoId);
    celularesOpcoes.unshift({
      value: form.celularImei,
      label: empAtual?.celularLabel || `Celular atual · IMEI ${form.celularImei}`,
    });
  }

  // Garante que o chip atual do empréstimo em edição apareça nas opções
  const chipsOpcoes = [...chips];
  if (
    editandoId &&
    form.chipNumero &&
    !chipsOpcoes.some((c) => (typeof c === "string" ? c : c.value) === form.chipNumero)
  ) {
    const empAtual = emprestimos.find((e) => e.id === editandoId);
    chipsOpcoes.unshift({
      value: form.chipNumero,
      label: empAtual?.chipLabel || `Chip atual · ${form.chipNumero}`,
    });
  }

  return (
    <AppShell>
      <LoadingOverlay
        show={saving}
        label={
          devolvendo
            ? "Registrando devolução..."
            : editandoId
              ? "Salvando alterações..."
              : "Registrando empréstimo..."
        }
      />
      <PageHeader
        title="Empréstimos e Devoluções"
        subtitle="Cessão de celular móvel e/ou chip a servidor municipal"
        actions={emprestimos.length > 0 ? <Btn onClick={handleNovoEmprestimo}><Plus className="h-4 w-4" /> Novo Empréstimo</Btn> : undefined}
      />

      <div className="card-surface overflow-hidden">
        {emprestimos.length > 0 && (
          <div className="border-b p-4">
            <div className="relative max-w-sm">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="field pl-9"
                placeholder="Buscar por servidor ou matrícula..."
                value={termoPesquisa}
                onChange={(e) => setTermoPesquisa(e.target.value)}
              />
            </div>
          </div>
        )}

        {emprestimos.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
            <p className="text-sm text-muted-foreground">Nenhum empréstimo registrado.</p>
            <Btn onClick={handleNovoEmprestimo}><Plus className="h-4 w-4" /> Novo Empréstimo</Btn>
          </div>
        ) : emprestimosFiltrados.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
            <p className="text-sm font-medium text-navy">Nenhum empréstimo encontrado</p>
            <p className="text-xs text-muted-foreground">
              Não encontramos nenhum registro para o termo "{termoPesquisa}".
            </p>
            <button
              type="button"
              onClick={() => setTermoPesquisa("")}
              className="mt-2 text-xs text-primary underline hover:text-primary/80"
            >
              Limpar pesquisa
            </button>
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
                {emprestimosFiltrados.map((e) => (
                  <tr key={e.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                    <Td className="font-medium">{e.servidor}</Td>
                    <Td className="font-mono text-xs">{e.matricula}</Td>
                    <Td>{e.itens}</Td>
                    <Td>{e.entrega}</Td>
                    <Td>{e.previsto}</Td>
                    <Td className="text-center"><Pill tone={e.status === "Em uso" ? "warning" : "success"}>{e.status}</Pill></Td>
                    <Td className="text-center">
                      {e.status === "Devolvido" ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEditar(e)}
                            className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground shadow-sm hover:bg-muted"
                            title="Editar empréstimo"
                          >
                            <Pencil className="h-3.5 w-3.5 text-muted-foreground" /> Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDevolvendo(e);
                              setDevForm({ dataDevolucao: hoje(), conservacaoDevolucao: "Bom", celular: !!e.celularPendente, chip: !!e.chipPendente });
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                            title="Registrar devolução"
                          >
                            <Undo2 className="h-3.5 w-3.5" /> Devolver
                          </button>
                        </div>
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
              <h2 className="text-lg font-semibold text-navy">
                {editandoId ? "Editar Registro de Empréstimo" : "Registro de Empréstimo"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setOpen(false);
                  setEditandoId(null);
                }}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="grid gap-6">
              <Section n={1} title="Servidor Municipal">
                {!servidor ? (
                  <div className="grid gap-4">
                    <div>
                      <Label required>Selecionar da lista de servidores</Label>
                      <select
                        className="field"
                        value=""
                        onChange={(e) => handleSelectServidor(e.target.value)}
                      >
                        <option value="">Selecione um servidor municipal cadastrado...</option>
                        {servidores.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.nome} · Matrícula {s.matricula} ({s.setor})
                            {s.pendencia ? ` — [Alerta: pendência de ${s.pendencia}]` : " — [Sem pendências]"}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="relative flex items-center py-1">
                      <div className="flex-grow border-t border-muted" />
                      <span className="mx-3 flex-shrink text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        ou busque por nome, CPF ou matrícula
                      </span>
                      <div className="flex-grow border-t border-muted" />
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <input
                          className="field pl-9"
                          value={q}
                          onChange={(e) => setQ(e.target.value)}
                          placeholder="Digite nome, CPF ou matrícula..."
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
                      <p className="text-sm text-destructive">
                        Nenhum servidor encontrado para este termo de busca.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="grid gap-4">
                    {/* Dados do Servidor dispostos na VERTICAL */}
                    <div className="rounded-lg border bg-muted/30 p-5">
                      <div className="mb-4 flex items-center justify-between border-b pb-3">
                        <div className="flex items-center gap-3">
                          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-accent text-accent-foreground">
                            <User className="h-5 w-5" />
                          </div>
                          <div>
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                              Servidor Selecionado
                            </span>
                            <div className="text-base font-bold text-navy">{servidor.nome}</div>
                          </div>
                        </div>
                        <Btn
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setServidor(null);
                            setBuscou(false);
                            setQ("");
                          }}
                          title="Trocar de servidor"
                        >
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Trocar servidor
                        </Btn>
                      </div>

                      <div className="flex flex-col divide-y divide-border/60 text-sm">
                        <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                          <span className="text-xs font-medium text-muted-foreground">Nome Completo</span>
                          <span className="font-semibold text-navy sm:col-span-2">{servidor.nome}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                          <span className="text-xs font-medium text-muted-foreground">Matrícula</span>
                          <span className="font-mono font-medium sm:col-span-2">{servidor.matricula}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                          <span className="text-xs font-medium text-muted-foreground">CPF</span>
                          <span className="font-mono sm:col-span-2">{servidor.cpf}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                          <span className="text-xs font-medium text-muted-foreground">Setor / Secretaria</span>
                          <span className="font-medium sm:col-span-2">{servidor.setor}</span>
                        </div>
                        <div className="grid grid-cols-1 gap-1 py-2 sm:grid-cols-3">
                          <span className="text-xs font-medium text-muted-foreground">E-mail Institucional</span>
                          <span className="font-mono text-xs text-muted-foreground sm:col-span-2">{servidor.email}</span>
                        </div>
                      </div>
                    </div>

                    {/* Alerta de Pendência (não bloqueante) */}
                    {servidor.pendencia ? (
                      <div className="flex gap-3 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
                        <div className="text-sm">
                          <div className="font-semibold text-amber-800 dark:text-amber-300">
                            Aviso: Servidor com Pendência Ativa de Devolução
                          </div>
                          <p className="mt-0.5 text-xs text-amber-700 dark:text-amber-300/90">
                            Este servidor possui itens pendentes ({servidor.pendencia}).
                            O empréstimo pode ser salvo normalmente, mas lembre-se de orientar o servidor sobre a regularização dos itens em aberto.
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-md border border-success/30 bg-success/10 px-3 py-2 text-xs font-medium text-success">
                        <CheckCircle2 className="h-4 w-4" /> Servidor sem pendências ativas (apto).
                      </div>
                    )}
                  </div>
                )}
              </Section>

              <Section n={2} title="Seleção do Kit">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label>Celular Móvel</Label>
                    <div className="relative">
                      <Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <select
                        className="field pl-9"
                        value={form.celularImei}
                        onChange={(e) => setForm({ ...form, celularImei: e.target.value })}
                      >
                        <option value="">(Nenhum celular selecionado)</option>
                        {celularesOpcoes.map((o) => (
                          <option key={typeof o === "string" ? o : o.value} value={typeof o === "string" ? o : o.value}>
                            {typeof o === "string" ? o : o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {celularesOpcoes.length === 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">Nenhum celular disponível no momento.</p>
                    )}
                  </div>
                  <div>
                    <Label>Chip de Operadora</Label>
                    <div className="relative">
                      <CreditCard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <select
                        className="field pl-9"
                        value={form.chipNumero}
                        onChange={(e) => setForm({ ...form, chipNumero: e.target.value })}
                      >
                        <option value="">(Nenhum chip selecionado)</option>
                        {chipsOpcoes.map((o) => (
                          <option key={typeof o === "string" ? o : o.value} value={typeof o === "string" ? o : o.value}>
                            {typeof o === "string" ? o : o.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    {chipsOpcoes.length === 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">Nenhum chip disponível no momento.</p>
                    )}
                  </div>
                </div>
                {!form.celularImei && !form.chipNumero && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    * Selecione ao menos um item (celular e/ou chip) para conceder o empréstimo.
                  </p>
                )}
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
                <div className="mb-2 flex items-center justify-between">
                  <Label>Termo de Responsabilidade (PDF)</Label>
                  <span className="text-xs text-muted-foreground">Opcional caso utilize o termo digital do sistema</span>
                </div>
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
                    "flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-8 text-center transition-colors",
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
                    <div className="flex flex-col items-center gap-2">
                      <FileCheck2 className="h-10 w-10 text-success" />
                      <div className="font-medium text-navy">{file}</div>
                      <div className="text-xs text-muted-foreground">Arquivo pronto · Clique para substituir</div>
                      <button
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setFile(null);
                        }}
                        className="mt-1 text-xs text-destructive hover:underline"
                      >
                        Remover arquivo anexado
                      </button>
                    </div>
                  ) : (
                    <>
                      <UploadCloud className="h-9 w-9 text-primary" />
                      <div className="mt-2 text-sm font-medium">Arraste o PDF assinado aqui ou clique para selecionar</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        Se não anexar um arquivo físico, o sistema gerará e vinculará o termo digital padronizado automaticamente.
                      </div>
                    </>
                  )}
                </label>
              </Section>

              <div className="flex justify-end gap-2 border-t pt-4">
                <Btn
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    setOpen(false);
                    setEditandoId(null);
                  }}
                >
                  Cancelar
                </Btn>
                <Btn
                  type="submit"
                  disabled={saving || !servidor || (!form.celularImei && !form.chipNumero)}
                >
                  {editandoId ? "Salvar Alterações" : "Registrar Empréstimo"}
                </Btn>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
