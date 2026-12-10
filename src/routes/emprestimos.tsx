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
  Eye,
  Calendar,
  FileText,
  Printer,
} from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { useSave } from "@/lib/use-save";
import Swal from "sweetalert2";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import {
  MAX_ANEXO_BYTES,
  STATUS_CONSERVACAO_OPCOES,
  formatFileSize,
  labelStatusConservacao,
  type StatusConservacao,
} from "@/lib/domain";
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
  const { usuario, pode } = useAuth();
  const canManage = pode("EMPRESTIMOS", "GERENCIAR");
  const [open, setOpen] = useState(false);
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [visualizando, setVisualizando] = useState<(typeof emprestimos)[number] | null>(null);
  const [visualizandoPdf, setVisualizandoPdf] = useState<(typeof emprestimos)[number] | null>(null);
  const [devolvendo, setDevolvendo] = useState<(typeof emprestimos)[number] | null>(null);
  const [devForm, setDevForm] = useState<{ dataDevolucao: string; conservacaoDevolucao: StatusConservacao; celular: boolean; chip: boolean }>({ dataDevolucao: "", conservacaoDevolucao: "BOM", celular: false, chip: false });
  const [termoPesquisa, setTermoPesquisa] = useState("");
  const hoje = () => new Date().toISOString().split("T")[0] || "";
  const buscar = useServerFn(buscarServidor);
  const [q, setQ] = useState("");
  const [servidor, setServidor] = useState<(typeof servidores)[number] | null>(null);
  const [buscou, setBuscou] = useState(false);
  const [file, setFile] = useState<{ nome: string; tamanho: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const { saving, run } = useSave();

  const [form, setForm] = useState({
    celularImei: "",
    chipNumero: "",
    dataEntrega: new Date().toISOString().split("T")[0] || "",
    dataDevolucaoPrevista: "",
    conservacaoEntrega: "BOM" as StatusConservacao,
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
      conservacaoEntrega: "BOM",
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
      cpf: e.cpf ?? "—",
      email: e.email ?? "—",
      setor: e.setor ?? "—",
      pendencia: null,
    };
    // Na edição, não exibe alerta de pendência para os itens do próprio empréstimo
    setServidor({ ...serv, pendencia: null });
    setBuscou(true);
    setFile(e.termoAnexo ? { nome: e.termoAnexo.nome, tamanho: e.termoAnexo.tamanho } : null);
    setForm({
      celularImei: e.celularImei ?? "",
      chipNumero: e.chipNumero ?? "",
      dataEntrega: e.dataEntregaRaw ?? hoje(),
      dataDevolucaoPrevista: e.devolucaoPrevistaRaw ?? "",
      conservacaoEntrega: (e.conservacaoEntrega as StatusConservacao) || "BOM",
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
            termoNome: file?.nome,
            termoTamanho: file?.tamanho,
            observacoes: form.observacoes || undefined,
            atorLogin: usuario.login,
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
            termoNome: file?.nome,
            termoTamanho: file?.tamanho,
            observacoes: form.observacoes || undefined,
            atorLogin: usuario.login,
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
        conservacaoEntrega: "BOM",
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
          atorLogin: usuario.login,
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
        actions={canManage ? <Btn onClick={handleNovoEmprestimo}><Plus className="h-4 w-4" /> Novo Empréstimo</Btn> : undefined}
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
            <div className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
              <Smartphone className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-navy">Nenhum empréstimo registrado</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Comece registrando a cessão de um aparelho celular ou chip de operadora para um servidor municipal.
              </p>
            </div>
            {canManage && <Btn onClick={handleNovoEmprestimo}><Plus className="h-4 w-4" /> Novo Empréstimo</Btn>}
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
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setVisualizando(e)}
                          className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground shadow-sm hover:bg-muted"
                          title="Visualizar detalhes do empréstimo"
                        >
                          <Eye className="h-3.5 w-3.5 text-muted-foreground" /> Visualizar
                        </button>
                        {canManage && e.status !== "Devolvido" && (
                          <>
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
                                setDevForm({ dataDevolucao: hoje(), conservacaoDevolucao: "BOM", celular: !!e.celularPendente, chip: !!e.chipPendente });
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-primary/40 bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                              title="Registrar devolução"
                            >
                              <Undo2 className="h-3.5 w-3.5" /> Devolver
                            </button>
                          </>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de Detalhes / Visualização */}
      {visualizando && (
        <div className="fixed inset-0 z-50 overflow-y-auto p-4">
          <div className="fixed inset-0 bg-navy/50" onClick={() => setVisualizando(null)} />
          <div className="relative mx-auto my-6 w-full max-w-2xl rounded-lg bg-background p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b pb-4">
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-semibold text-navy">
                  Detalhes do Empréstimo #{visualizando.id}
                </h2>
                <Pill tone={visualizando.status === "Em uso" ? "warning" : "success"}>
                  {visualizando.status}
                </Pill>
              </div>
              <button
                type="button"
                onClick={() => setVisualizando(null)}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid gap-5 text-sm">
              {/* Servidor Responsável na Vertical */}
              <div className="rounded-lg border bg-muted/20 p-4">
                <div className="mb-3 flex items-center gap-2 font-semibold text-navy">
                  <User className="h-4 w-4 text-primary" /> Servidor Responsável
                </div>
                <div className="flex flex-col divide-y divide-border/60">
                  <div className="grid grid-cols-1 py-1.5 sm:grid-cols-3">
                    <span className="text-xs text-muted-foreground">Nome</span>
                    <span className="font-semibold text-navy sm:col-span-2">{visualizando.servidor}</span>
                  </div>
                  <div className="grid grid-cols-1 py-1.5 sm:grid-cols-3">
                    <span className="text-xs text-muted-foreground">Matrícula</span>
                    <span className="font-mono sm:col-span-2">{visualizando.matricula}</span>
                  </div>
                  <div className="grid grid-cols-1 py-1.5 sm:grid-cols-3">
                    <span className="text-xs text-muted-foreground">CPF</span>
                    <span className="font-mono sm:col-span-2">{visualizando.cpf}</span>
                  </div>
                  <div className="grid grid-cols-1 py-1.5 sm:grid-cols-3">
                    <span className="text-xs text-muted-foreground">Setor / Secretaria</span>
                    <span className="sm:col-span-2">{visualizando.setor}</span>
                  </div>
                  <div className="grid grid-cols-1 py-1.5 sm:grid-cols-3">
                    <span className="text-xs text-muted-foreground">E-mail Institucional</span>
                    <span className="font-mono text-xs sm:col-span-2">{visualizando.email}</span>
                  </div>
                </div>
              </div>

              {/* Equipamentos Cedidos */}
              <div className="rounded-lg border bg-muted/20 p-4">
                <div className="mb-3 font-semibold text-navy">Equipamentos Cedidos</div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-md border bg-background p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                      <Smartphone className="h-4 w-4 text-primary" /> Celular Móvel
                    </div>
                    {visualizando.celularImei ? (
                      <div className="mt-2 text-xs">
                        <div className="font-medium text-navy">{visualizando.celularMarca} {visualizando.celularModelo}</div>
                        <div className="font-mono text-muted-foreground">IMEI: {visualizando.celularImei}</div>
                        <div className="mt-2">
                          {visualizando.celularPendente ? (
                            <span className="inline-flex rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600">
                              Em posse do servidor
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600">
                              Devolvido {visualizando.devCelularFormatada ? `em ${visualizando.devCelularFormatada}` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-muted-foreground">Nenhum celular vinculado</div>
                    )}
                  </div>

                  <div className="rounded-md border bg-background p-3">
                    <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
                      <CreditCard className="h-4 w-4 text-primary" /> Chip de Operadora
                    </div>
                    {visualizando.chipNumero ? (
                      <div className="mt-2 text-xs">
                        <div className="font-medium text-navy">{visualizando.chipNumero}</div>
                        <div className="font-mono text-muted-foreground">ICCID: {visualizando.chipIccid || "—"}</div>
                        <div className="mt-2">
                          {visualizando.chipPendente ? (
                            <span className="inline-flex rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600">
                              Em posse do servidor
                            </span>
                          ) : (
                            <span className="inline-flex rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600">
                              Devolvido {visualizando.devChipFormatada ? `em ${visualizando.devChipFormatada}` : ""}
                            </span>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="mt-2 text-xs text-muted-foreground">Nenhum chip vinculado</div>
                    )}
                  </div>
                </div>
              </div>

              {/* Prazos e Conservação */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border bg-muted/20 p-4">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    <Calendar className="h-4 w-4" /> Prazos
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <div>
                      <span className="text-muted-foreground">Data de Entrega: </span>
                      <span className="font-medium text-navy">{visualizando.entrega}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Devolução Prevista: </span>
                      <span className="font-medium text-navy">{visualizando.previsto}</span>
                    </div>
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/20 p-4">
                  <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Estado de Conservação
                  </div>
                  <div className="flex flex-col gap-1.5 text-xs">
                    <div>
                      <span className="text-muted-foreground">Na Entrega: </span>
                      <span className="font-medium text-navy">{labelStatusConservacao(visualizando.conservacaoEntrega)}</span>
                    </div>
                    {visualizando.conservacaoDevolucao && (
                      <div>
                        <span className="text-muted-foreground">Na Devolução: </span>
                        <span className="font-medium text-navy">{labelStatusConservacao(visualizando.conservacaoDevolucao)}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Respaldo Jurídico com Link Clicável para abrir o PDF */}
              <div className="rounded-lg border bg-muted/20 p-4 text-xs">
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-semibold text-navy">
                    <FileText className="h-4 w-4 text-primary" /> Termo de Responsabilidade (PDF)
                  </div>
                  <span className="text-[11px] text-muted-foreground">Clique para abrir o documento</span>
                </div>

                <button
                  type="button"
                  onClick={() => setVisualizandoPdf(visualizando)}
                  className="group flex w-full items-center justify-between rounded-md border border-primary/20 bg-background p-3 text-left transition-colors hover:border-primary hover:bg-primary/5"
                  title="Clique para visualizar o documento PDF"
                >
                  <div className="flex items-center gap-3">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded bg-red-500/10 text-red-600 transition-colors group-hover:bg-red-500 group-hover:text-white">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="font-mono text-xs font-semibold text-foreground group-hover:text-primary">
                        {visualizando.termoAnexo ? `${visualizando.termoAnexo.nome} (${formatFileSize(visualizando.termoAnexo.tamanho)})` : `termo-responsabilidade-${visualizando.matricula}.pdf`}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Documento oficial formatado · Clique para visualizar
                      </div>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Eye className="h-3.5 w-3.5" /> Abrir PDF
                  </span>
                </button>

                {visualizando.observacoes && (
                  <div className="mt-3 border-t pt-2">
                    <span className="font-medium text-navy">Observações: </span>
                    <span className="text-muted-foreground">{visualizando.observacoes}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Rodapé do Modal com Ações */}
            <div className="mt-6 flex items-center justify-between border-t pt-4">
              <div className="flex items-center gap-2">
                {canManage && visualizando.status !== "Devolvido" && (
                  <>
                    <Btn
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const target = visualizando;
                        setVisualizando(null);
                        handleEditar(target);
                      }}
                    >
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar
                    </Btn>
                    <Btn
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const target = visualizando;
                        setVisualizando(null);
                        setDevolvendo(target);
                        setDevForm({
                          dataDevolucao: hoje(),
                          conservacaoDevolucao: "BOM",
                          celular: !!target.celularPendente,
                          chip: !!target.chipPendente,
                        });
                      }}
                    >
                      <Undo2 className="mr-1.5 h-3.5 w-3.5" /> Devolver
                    </Btn>
                  </>
                )}
              </div>
              <Btn type="button" variant="navy" onClick={() => setVisualizando(null)}>
                Fechar
              </Btn>
            </div>
          </div>
        </div>
      )}

      {/* Modal Visualizador do Documento PDF do Termo de Responsabilidade */}
      {visualizandoPdf && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/75 p-4 backdrop-blur-sm print:p-0 print:bg-white">
          <div className="fixed inset-0 bg-transparent print:hidden" onClick={() => setVisualizandoPdf(null)} />
          <div className="relative mx-auto my-4 w-full max-w-4xl rounded-lg bg-background shadow-2xl print:m-0 print:shadow-none print:w-full print:max-w-none">
            {/* Barra Superior do Leitor de PDF */}
            <div className="flex items-center justify-between border-b bg-muted/70 px-6 py-3.5 print:hidden">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 items-center justify-center rounded bg-red-600 text-[10px] font-bold text-white shadow-sm">
                  PDF
                </span>
                <div>
                  <div className="font-mono text-xs font-semibold text-foreground">
                    {visualizandoPdf.termoAnexo ? visualizandoPdf.termoAnexo.nome : `termo-responsabilidade-${visualizandoPdf.matricula}.pdf`}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    Termo de Cessão e Responsabilidade Oficial · Telefonar
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Btn
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => window.print()}
                  className="gap-1.5 text-xs shadow-sm"
                  title="Imprimir ou Salvar como PDF"
                >
                  <Printer className="h-3.5 w-3.5" /> Imprimir / Salvar PDF
                </Btn>
                <button
                  type="button"
                  onClick={() => setVisualizandoPdf(null)}
                  className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label="Fechar visualizador"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Folha A4 do Documento Oficial Timbrado */}
            <div className="overflow-x-auto bg-neutral-200/50 p-6 dark:bg-neutral-900/50 print:p-0 print:bg-white">
              <div className="mx-auto max-w-[760px] rounded border border-neutral-300 bg-white p-10 text-neutral-900 shadow-lg print:border-0 print:p-0 print:shadow-none">
                {/* Cabeçalho Oficial */}
                <div className="border-b-2 border-neutral-900 pb-5 text-center">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-neutral-600">
                    República Federativa do Brasil · Estado de Minas Gerais
                  </div>
                  <div className="mt-1 text-base font-extrabold uppercase tracking-wide text-neutral-900">
                    Prefeitura Municipal
                  </div>
                  <div className="text-xs font-semibold uppercase text-neutral-700">
                    Secretaria Municipal de Administração e Recursos Humanos
                  </div>
                  <div className="text-[11px] font-medium text-neutral-500">
                    Telefonar — Sistema de Gestão de Telefonia Municipal
                  </div>
                </div>

                <div className="mt-6 text-center">
                  <h1 className="text-sm font-bold uppercase tracking-wider text-neutral-900">
                    Termo de Cessão de Uso e Responsabilidade de Equipamento de Telefonia
                  </h1>
                  <p className="mt-1 font-mono text-xs text-neutral-500">
                    Processo Administrativo de Controle nº {String(visualizandoPdf.id).padStart(5, "0")}/{visualizandoPdf.dataEntregaRaw ? visualizandoPdf.dataEntregaRaw.split("-")[0] : new Date().getFullYear()}
                  </p>
                </div>

                {/* 1. Identificação */}
                <div className="mt-6">
                  <div className="border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wide text-neutral-800">
                    1. Identificação do Servidor Cessionário
                  </div>
                  <div className="mt-2.5 grid grid-cols-2 gap-x-6 gap-y-2 text-xs">
                    <div>
                      <span className="font-semibold text-neutral-700">Nome: </span>
                      <span className="text-neutral-900">{visualizandoPdf.servidor}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-700">Matrícula Funcional: </span>
                      <span className="font-mono text-neutral-900">{visualizandoPdf.matricula}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-700">CPF: </span>
                      <span className="font-mono text-neutral-900">{visualizandoPdf.cpf}</span>
                    </div>
                    <div>
                      <span className="font-semibold text-neutral-700">Lotação / Setor: </span>
                      <span className="text-neutral-900">{visualizandoPdf.setor}</span>
                    </div>
                    <div className="col-span-2">
                      <span className="font-semibold text-neutral-700">E-mail Institucional: </span>
                      <span className="font-mono text-neutral-900">{visualizandoPdf.email}</span>
                    </div>
                  </div>
                </div>

                {/* 2. Especificação dos Bens */}
                <div className="mt-6">
                  <div className="border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wide text-neutral-800">
                    2. Especificação dos Bens e Serviços Cedidos
                  </div>
                  <div className="mt-2.5 overflow-hidden rounded border border-neutral-300 text-xs">
                    <table className="w-full text-left">
                      <thead className="bg-neutral-100 text-[11px] font-semibold uppercase text-neutral-700">
                        <tr>
                          <th className="border-b p-2">Item</th>
                          <th className="border-b p-2">Identificação / Modelo</th>
                          <th className="border-b p-2">IMEI / Número / ICCID</th>
                          <th className="border-b p-2 text-center">Conservação</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-200">
                        {visualizandoPdf.celularImei && (
                          <tr>
                            <td className="p-2 font-medium">Aparelho Celular</td>
                            <td className="p-2">{visualizandoPdf.celularMarca} {visualizandoPdf.celularModelo}</td>
                            <td className="p-2 font-mono">IMEI: {visualizandoPdf.celularImei}</td>
                            <td className="p-2 text-center">{labelStatusConservacao(visualizandoPdf.conservacaoEntrega)}</td>
                          </tr>
                        )}
                        {visualizandoPdf.chipNumero && (
                          <tr>
                            <td className="p-2 font-medium">Linha Telefônica Móvel</td>
                            <td className="p-2">Chip Operadora Municipal</td>
                            <td className="p-2 font-mono">
                              Linha: {visualizandoPdf.chipNumero}
                              {visualizandoPdf.chipIccid ? ` (ICCID: ${visualizandoPdf.chipIccid})` : ""}
                            </td>
                            <td className="p-2 text-center">{labelStatusConservacao(visualizandoPdf.conservacaoEntrega)}</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 3. Cláusulas e Obrigações */}
                <div className="mt-6">
                  <div className="border-b border-neutral-300 pb-1 text-xs font-bold uppercase tracking-wide text-neutral-800">
                    3. Termos e Cláusulas de Responsabilidade
                  </div>
                  <div className="mt-2 space-y-2 text-[11px] leading-relaxed text-neutral-700 text-justify">
                    <p>
                      <strong>Cláusula 1ª:</strong> Pelo presente instrumento, o servidor acima qualificado declara haver recebido da Administração Pública Municipal, a título de cessão funcional provisória de uso, o(s) equipamento(s) e/ou linha(s) discriminados neste termo, em perfeito estado de conservação e pleno funcionamento.
                    </p>
                    <p>
                      <strong>Cláusula 2ª:</strong> O servidor compromete-se a utilizar o(s) bem(ns) exclusivamente no estrito desempenho das suas atribuições públicas, zelando pela sua integridade física, guarda e correta manutenção, sendo expressamente vedada a cessão, transferência ou empréstimo a terceiros não autorizados.
                    </p>
                    <p>
                      <strong>Cláusula 3ª:</strong> Em caso de furto, roubo, perda ou avaria do equipamento, o servidor compromete-se a lavrar o competente Boletim de Ocorrência (quando couber) e comunicar imediatamente ao setor responsável pelo gerenciamento de telefonia (Telefonar) para o bloqueio do IMEI/linha e adoção das providências cabíveis.
                    </p>
                    <p>
                      <strong>Cláusula 4ª:</strong> O servidor obriga-se a devolver o(s) equipamento(s) nas mesmas condições de conservação em que foram entregues (ressalvado o desgaste natural pelo uso regular) em qualquer hipótese de desvinculação do cargo, exoneração, licença prolongada, cessação do motivo do empréstimo ou mediante convocação da administração.
                    </p>
                  </div>
                </div>

                {/* 4. Vigência */}
                <div className="mt-6 grid grid-cols-2 gap-4 rounded border border-neutral-200 bg-neutral-50 p-3 text-xs text-neutral-800">
                  <div>
                    <span className="font-semibold">Data da Entrega: </span>
                    <span>{visualizandoPdf.entrega}</span>
                  </div>
                  <div>
                    <span className="font-semibold">Previsão para Devolução: </span>
                    <span>{visualizandoPdf.previsto}</span>
                  </div>
                  {visualizandoPdf.observacoes && (
                    <div className="col-span-2 border-t border-neutral-200 pt-1">
                      <span className="font-semibold">Observações Complementares: </span>
                      <span>{visualizandoPdf.observacoes}</span>
                    </div>
                  )}
                </div>

                {/* 5. Assinaturas */}
                <div className="mt-10 pt-4">
                  <div className="text-center text-xs text-neutral-600">
                    Município, {visualizandoPdf.entrega}
                  </div>
                  <div className="mt-12 grid grid-cols-2 gap-10 text-center text-xs">
                    <div>
                      <div className="mx-auto w-4/5 border-t border-neutral-900 pt-1.5 font-bold text-neutral-900">
                        {visualizandoPdf.servidor}
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Servidor Cessionário (Matrícula: {visualizandoPdf.matricula})
                      </div>
                    </div>
                    <div>
                      <div className="mx-auto w-4/5 border-t border-neutral-900 pt-1.5 font-bold text-neutral-900">
                        Gestão de Telefonia Municipal
                      </div>
                      <div className="text-[11px] text-neutral-500">
                        Telefonar — Prefeitura Municipal
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 border-t border-dashed border-neutral-300 pt-2 text-center font-mono text-[10px] text-neutral-400">
                    Certificação Digital Telefonar: SHA256:{visualizandoPdf.id}{visualizandoPdf.matricula}{visualizandoPdf.dataEntregaRaw?.replace(/-/g, "")} · Registro no Banco de Dados Municipal
                  </div>
                </div>
              </div>
            </div>

            {/* Rodapé do Modal */}
            <div className="flex justify-end border-t bg-muted/40 px-6 py-3 print:hidden">
              <Btn type="button" variant="outline" onClick={() => setVisualizandoPdf(null)}>
                Fechar Visualização
              </Btn>
            </div>
          </div>
        </div>
      )}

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
                  onChange={(ev) => setDevForm({ ...devForm, conservacaoDevolucao: ev.target.value as StatusConservacao })}
                >
                  {STATUS_CONSERVACAO_OPCOES.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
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

                    {/* Alerta de Pendência (exibido apenas no cadastro de novo empréstimo) */}
                    {!editandoId && (
                      servidor.pendencia ? (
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
                      )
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
                      onChange={(e) => setForm({ ...form, conservacaoEntrega: e.target.value as StatusConservacao })}
                    >
                      {STATUS_CONSERVACAO_OPCOES.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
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
                    const f = e.dataTransfer.files[0];
                    if (f) {
                      if (f.size > MAX_ANEXO_BYTES) {
                        toast.error(`Arquivo excede o limite de ${formatFileSize(MAX_ANEXO_BYTES)}.`);
                      } else {
                        setFile({ nome: f.name, tamanho: f.size });
                      }
                    }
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
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      if (f.size > MAX_ANEXO_BYTES) {
                        toast.error(`Arquivo excede o limite de ${formatFileSize(MAX_ANEXO_BYTES)}.`);
                        e.target.value = "";
                        return;
                      }
                      setFile({ nome: f.name, tamanho: f.size });
                    }}
                  />
                  {file ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileCheck2 className="h-10 w-10 text-success" />
                      <div className="font-medium text-navy">{file.nome} ({formatFileSize(file.tamanho)})</div>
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
