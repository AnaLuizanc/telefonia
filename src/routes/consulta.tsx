import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Search,
  Phone,
  Building2,
  Landmark,
  Copy,
  Check,
  X,
  PhoneCall,
  LayoutGrid,
  List,
  Sparkles,
  Info,
  ShieldAlert,
  MessageCircle,
  ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getConsulta } from "@/server/queries";
import { toast } from "sonner";

export const Route = createFileRoute("/consulta")({
  head: () => ({
    meta: [
      { title: "Catálogo Público de Telefones e Ramais — Prefeitura Municipal de Montes Claros" },
      {
        name: "description",
        content:
          "Encontre telefones e ramais diretos das secretarias, departamentos e serviços da Prefeitura Municipal de Montes Claros.",
      },
      { property: "og:title", content: "Catálogo Público de Telefones e Ramais — Montes Claros" },
      {
        property: "og:description",
        content:
          "Encontre telefones e ramais diretos das secretarias, departamentos e serviços da Prefeitura Municipal de Montes Claros.",
      },
    ],
  }),
  loader: () => getConsulta(),
  component: Consulta,
});

const EMERGENCIAS = [
  { nome: "SAMU", numero: "192", descricao: "Emergências Médicas", cor: "border-red-500/20 bg-red-500/5 text-red-600 hover:bg-red-500/10" },
  { nome: "Bombeiros", numero: "193", descricao: "Resgate e Incêndio", cor: "border-amber-500/20 bg-amber-500/5 text-amber-600 hover:bg-amber-500/10" },
  { nome: "Guarda Municipal", numero: "153", descricao: "Segurança e Apoio", cor: "border-blue-500/20 bg-blue-500/5 text-blue-600 hover:bg-blue-500/10" },
  { nome: "Defesa Civil", numero: "199", descricao: "Prevenção e Alertas", cor: "border-emerald-500/20 bg-emerald-500/5 text-emerald-600 hover:bg-emerald-500/10" },
  { nome: "PABX Prefeitura", numero: "(38) 2211-3000", descricao: "Atendimento Geral", cor: "border-primary/20 bg-primary/5 text-primary hover:bg-primary/10" },
];

// ATENÇÃO: números de exemplo (DDI 55 + DDD + número). Substituir pelos WhatsApp oficiais de cada setor.
const WHATSAPPS = [
  { nome: "Ouvidoria", numero: "5538999990001", exibicao: "(38) 99999-0001", descricao: "Denúncias e Reclamações" },
  { nome: "Saúde", numero: "5538999990002", exibicao: "(38) 99999-0002", descricao: "Agendamentos e Informações" },
  { nome: "Educação", numero: "5538999990003", exibicao: "(38) 99999-0003", descricao: "Matrículas e Escolas" },
  { nome: "Tributos / IPTU", numero: "5538999990004", exibicao: "(38) 99999-0004", descricao: "Fazenda e Tributos" },
  { nome: "Procon", numero: "5538999990005", exibicao: "(38) 99999-0005", descricao: "Defesa do Consumidor" },
];

function Consulta() {
  const contatos = Route.useLoaderData();
  const [q, setQ] = useState("");
  const [sec, setSec] = useState("Todas");
  const [visualizacao, setVisualizacao] = useState<"cards" | "tabela">("cards");
  const [copiadoId, setCopiadoId] = useState<string | null>(null);

  const secretarias = useMemo(
    () => ["Todas", ...Array.from(new Set(contatos.map((c) => c.sec))).sort()],
    [contatos],
  );

  const totalRamais = useMemo(
    () => contatos.reduce((acc, c) => acc + c.ramais.length, 0),
    [contatos],
  );

  const list = useMemo(() => {
    const termo = q.trim().toLowerCase();
    return contatos.filter((c) => {
      const matchSec = sec === "Todas" || c.sec === sec;
      const matchTexto =
        !termo ||
        `${c.setor} ${c.sec} ${c.ramais.join(" ")}`.toLowerCase().includes(termo);
      return matchSec && matchTexto;
    });
  }, [q, sec, contatos]);

  const copiarRamal = (ramal: string, id: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(ramal);
      setCopiadoId(id);
      toast.success(`Ramal ${ramal} copiado para a área de transferência!`);
      setTimeout(() => setCopiadoId(null), 2000);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background font-sans text-foreground antialiased">
      {/* Top Bar Institucional com o Logo Oficial Escuro Horizontal */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-white/95 backdrop-blur-md shadow-xs dark:bg-card/95">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-2.5 sm:px-6 sm:py-3">
          <div className="flex items-center gap-4">
            <Link to="/consulta" className="inline-flex items-center transition-opacity hover:opacity-90">
              <img
                src="/logo_escuro_horizontal.png"
                alt="Prefeitura Municipal de Montes Claros"
                className="h-9 w-auto max-w-[200px] object-contain sm:h-11 sm:max-w-[260px]"
              />
            </Link>
            <div className="hidden h-7 w-px bg-border/80 md:block" />
            <div className="hidden leading-tight md:block">
              <span className="text-xs font-bold uppercase tracking-wider text-navy">
                Catálogo Telefônico Oficial
              </span>
              <span className="block text-[11px] text-muted-foreground">
                Telefonar · Guia de Ramais Municipais
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <a
              href="tel:3822113000"
              className="hidden items-center gap-1.5 rounded-full border border-border/80 bg-muted/40 px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted sm:inline-flex"
              title="Central Geral Telefônica"
            >
              <PhoneCall className="h-3.5 w-3.5 text-primary" />
              <span>(38) 2211-3000</span>
            </a>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 rounded-md border border-primary/25 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-all hover:bg-primary hover:text-white"
            >
              <span>Acesso Restrito</span>
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Banner Elegante */}
      <section className="relative overflow-hidden bg-gradient-to-br from-navy via-slate-900 to-navy px-4 py-12 text-white sm:px-6 sm:py-16">
        <div className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-primary/25 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 bottom-0 h-60 w-60 rounded-full bg-teal-500/15 blur-3xl" />

        <div className="relative mx-auto max-w-4xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-medium text-white/90 shadow-xs backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Atendimento Rápido e Transparência Pública
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Catálogo de Telefones e Ramais
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
            Consulte instantaneamente os ramais e contatos diretos de secretarias, diretorias,
            coordenações e serviços públicos da Prefeitura Municipal de Montes Claros.
          </p>

          {/* Métricas do Guia */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5 text-xs sm:gap-4 sm:text-sm">
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 backdrop-blur-sm">
              <Building2 className="h-4 w-4 text-primary" />
              <span>
                <strong className="font-bold text-white">{secretarias.length - 1}</strong> Secretarias
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 backdrop-blur-sm">
              <Landmark className="h-4 w-4 text-primary" />
              <span>
                <strong className="font-bold text-white">{contatos.length}</strong> Setores Ativos
              </span>
            </div>
            <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-white/5 px-3.5 py-2 backdrop-blur-sm">
              <Phone className="h-4 w-4 text-primary" />
              <span>
                <strong className="font-bold text-white">{totalRamais}</strong> Ramais Disponíveis
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Conteúdo Principal */}
      <main className="relative z-10 mx-auto -mt-6 w-full max-w-6xl flex-1 px-4 pb-20 sm:px-6">
        {/* Painel de Busca e Filtros */}
        <div className="card-surface p-5 shadow-lg sm:p-6">
          <label htmlFor="busca" className="sr-only">
            Buscar setor ou ramal
          </label>
          <div className="relative">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input
              id="busca"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="field h-14 pl-12 pr-10 text-base shadow-inner sm:text-lg"
              placeholder="Digite o setor, secretaria ou número do ramal (ex: Saúde, Procon, Fazenda, 2210)..."
              autoComplete="off"
            />
            {q && (
              <button
                type="button"
                onClick={() => setQ("")}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                title="Limpar pesquisa"
                aria-label="Limpar pesquisa"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Filtros de Secretaria com Contadores */}
          <div className="mt-5">
            <div className="mb-2.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>Filtrar por Secretaria</span>
              <span>
                {list.length} {list.length === 1 ? "contato" : "contatos"}
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por secretaria">
              {secretarias.map((s) => {
                const ativo = sec === s;
                const totalSec =
                  s === "Todas" ? contatos.length : contatos.filter((c) => c.sec === s).length;
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSec(s)}
                    aria-pressed={ativo}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-all shadow-2xs",
                      ativo
                        ? "border-primary bg-primary text-primary-foreground shadow-sm font-semibold"
                        : "border-border bg-card text-foreground hover:border-primary/40 hover:bg-muted/70",
                    )}
                  >
                    <span>{s}</span>
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
                        ativo ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {totalSec}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Barra de Emergências e Telefones Úteis */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <ShieldAlert className="h-3.5 w-3.5 text-destructive" />
            Telefones de Emergência e Atendimento Rápido
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {EMERGENCIAS.map((e) => (
              <a
                key={e.nome}
                href={`tel:${e.numero.replace(/\D/g, "")}`}
                className={cn(
                  "group flex flex-col justify-between rounded-lg border p-3 transition-all shadow-2xs hover:shadow-xs",
                  e.cor,
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{e.nome}</span>
                  <Phone className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:scale-110" />
                </div>
                <div className="mt-1.5 font-mono text-base font-extrabold sm:text-lg">{e.numero}</div>
                <div className="mt-0.5 text-[11px] opacity-80">{e.descricao}</div>
              </a>
            ))}
          </div>
        </div>

        {/* WhatsApp dos Setores */}
        <div className="mt-6">
          <div className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground">
            <MessageCircle className="h-3.5 w-3.5 text-emerald-600" />
            WhatsApp dos Setores
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
            {WHATSAPPS.map((w) => (
              <a
                key={w.nome}
                href={`https://wa.me/${w.numero}`}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col justify-between rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-emerald-700 shadow-2xs transition-all hover:bg-emerald-500/10 hover:shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold">{w.nome}</span>
                  <MessageCircle className="h-3.5 w-3.5 opacity-60 transition-transform group-hover:scale-110" />
                </div>
                <div className="mt-1.5 font-mono text-base font-extrabold sm:text-lg">{w.exibicao}</div>
                <div className="mt-0.5 text-[11px] opacity-80">{w.descricao}</div>
              </a>
            ))}
          </div>
        </div>

        {/* Cabeçalho da Lista de Contatos com Alternador de Visualização */}
        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-navy">
              {sec === "Todas" ? "Todos os Setores e Ramais" : sec}
            </h2>
            <p className="text-xs text-muted-foreground">
              Mostrando {list.length} de {contatos.length} setores municipais disponíveis
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border bg-muted/40 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setVisualizacao("cards")}
                className={cn(
                  "flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors",
                  visualizacao === "cards"
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" /> Cards
              </button>
              <button
                type="button"
                onClick={() => setVisualizacao("tabela")}
                className={cn(
                  "flex items-center gap-1.5 rounded px-2.5 py-1 font-medium transition-colors",
                  visualizacao === "tabela"
                    ? "bg-card text-foreground shadow-xs font-semibold"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <List className="h-3.5 w-3.5" /> Tabela
              </button>
            </div>
          </div>
        </div>

        {/* Visualização em Cards */}
        {visualizacao === "cards" ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list.map((c) => (
              <article
                key={c.setor}
                className="card-surface group flex flex-col justify-between p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                <div>
                  <div className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">
                    {c.sec}
                  </div>
                  <h3 className="mt-2 text-base font-bold text-navy transition-colors group-hover:text-primary">
                    {c.setor}
                  </h3>
                </div>

                <div className="mt-5 border-t border-border/60 pt-3.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Ramais Disponíveis
                  </span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {c.ramais.map((ramal, idx) => {
                      const idChave = `${c.setor}-${ramal}-${idx}`;
                      const copiado = copiadoId === idChave;
                      return (
                        <div
                          key={idChave}
                          className="inline-flex items-center rounded-md border border-primary/20 bg-muted/40 font-mono text-sm transition-colors hover:border-primary hover:bg-primary/5"
                        >
                          <a
                            href={`tel:${ramal}`}
                            className="flex items-center gap-1 px-2.5 py-1 font-bold text-navy hover:text-primary"
                            title={`Ligar diretamente para o ramal ${ramal}`}
                          >
                            <Phone className="h-3.5 w-3.5 text-primary" />
                            <span>{ramal}</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => copiarRamal(ramal, idChave)}
                            className="border-l border-primary/20 px-1.5 py-1 text-muted-foreground hover:text-primary"
                            title="Copiar ramal"
                            aria-label={`Copiar ramal ${ramal}`}
                          >
                            {copiado ? (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </article>
            ))}

            {list.length === 0 && (
              <div className="card-surface col-span-full flex flex-col items-center justify-center gap-3 p-12 text-center">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                  <Search className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-semibold text-navy">Nenhum contato encontrado</h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Não encontramos resultados para o termo "{q}" no filtro selecionado.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setQ("");
                    setSec("Todas");
                  }}
                  className="mt-2 rounded-md bg-primary px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-primary/90"
                >
                  Limpar filtros de busca
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Visualização em Tabela */
          <div className="card-surface mt-4 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-muted/60 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="p-3.5">Setor / Órgão</th>
                    <th className="p-3.5">Secretaria</th>
                    <th className="p-3.5">Ramais</th>
                    <th className="p-3.5 text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y text-sm">
                  {list.map((c) => (
                    <tr key={c.setor} className="hover:bg-muted/50">
                      <td className="p-3.5 font-semibold text-navy">{c.setor}</td>
                      <td className="p-3.5 text-xs text-muted-foreground">{c.sec}</td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap gap-1 font-mono text-xs">
                          {c.ramais.map((r) => (
                            <span
                              key={r}
                              className="rounded bg-primary/10 px-2 py-0.5 font-semibold text-primary"
                            >
                              {r}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => copiarRamal(c.ramais.join(", "), c.setor)}
                          className="inline-flex items-center gap-1 rounded border border-border px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted"
                          title="Copiar ramais do setor"
                        >
                          <Copy className="h-3 w-3" /> Copiar
                        </button>
                      </td>
                    </tr>
                  ))}
                  {list.length === 0 && (
                    <tr>
                      <td colSpan={4} className="p-8 text-center text-sm text-muted-foreground">
                        Nenhum contato encontrado para a pesquisa.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Caixa de Ajuda / Instruções de Discagem */}
        <div className="card-surface mt-8 flex flex-col gap-4 border-l-4 border-l-primary p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
              <Info className="h-5 w-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-navy">Como discar para a Prefeitura?</h4>
              <p className="mt-0.5 text-xs text-muted-foreground">
                <strong>Ligação externa:</strong> Disque <strong>(38) 2211-3000</strong> e digite o ramal
                quando solicitado pelo menu eletrônico. <br className="hidden sm:inline" />
                <strong>Ramal interno:</strong> Disque diretamente os <strong>4 dígitos</strong> do ramal de qualquer telefone da rede municipal.
              </p>
            </div>
          </div>
          <a
            href="https://montesclaros.mg.gov.br"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center rounded-md border border-border bg-card px-4 py-2 text-xs font-semibold text-foreground transition-colors hover:bg-muted"
          >
            Portal da Prefeitura
          </a>
        </div>
      </main>

      {/* Rodapé Oficial da Prefeitura de Montes Claros */}
      <footer className="border-t border-border/60 bg-white/80 py-8 text-muted-foreground dark:bg-card/80">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 sm:flex-row sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo_escuro_horizontal.png"
              alt="Prefeitura Municipal de Montes Claros"
              className="h-8 w-auto object-contain opacity-90"
            />
            <div className="text-left text-xs">
              <div className="font-semibold text-foreground">
                Prefeitura Municipal de Montes Claros
              </div>
              <div className="text-[11px] text-muted-foreground">
                Av. Cula Mangabeira, 211 · Centro · CEP 39401-001 · Montes Claros - MG
              </div>
            </div>
          </div>

          <div className="text-center text-xs sm:text-right">
            <div>Telefonar — Gestão Integrada de Telefonia Municipal</div>
            <div className="mt-0.5 text-[11px] text-muted-foreground">
              Transparência Pública e Acesso à Informação
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
