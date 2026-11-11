import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Activity,
  Building2,
  Users,
  Phone,
  Smartphone,
  CreditCard,
  Hash,
  ArrowLeftRight,
  FileText,
  FileWarning,
  ClipboardList,
  ShieldCheck,
  ScrollText,
  Menu,
  X,
  Radio,
  Globe,
  ChevronDown,
  Wallet,
  UserCog,
  Check,
  Lock,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth, type PerfilAcesso, type ModuloKey } from "@/lib/auth";
import { toast } from "sonner";

type Item = {
  label: string;
  icon: typeof Activity;
  to?:
    | "/"
    | "/ramais"
    | "/emprestimos"
    | "/relatorios/inatividade"
    | "/fornecedores"
    | "/funcionarios"
    | "/aparelhos"
    | "/celulares"
    | "/chips"
    | "/contratos"
    | "/dotacoes"
    | "/relatorios/inventario"
    | "/equipe"
    | "/logs";
  modulo?: ModuloKey;
};

const nav: { group: string; items: Item[] }[] = [
  { group: "Monitoramento", items: [{ label: "Painel de Monitoramento", icon: Activity, to: "/", modulo: "monitoramento" }] },
  {
    group: "Inventário",
    items: [
      { label: "Fornecedores", icon: Building2, to: "/fornecedores", modulo: "fornecedores" },
      { label: "Funcionários", icon: Users, to: "/funcionarios", modulo: "funcionarios" },
      { label: "Aparelhos Fixos", icon: Phone, to: "/aparelhos", modulo: "aparelhos" },
      { label: "Celulares", icon: Smartphone, to: "/celulares", modulo: "celulares" },
      { label: "Chips", icon: CreditCard, to: "/chips", modulo: "chips" },
      { label: "Ramais", icon: Hash, to: "/ramais", modulo: "ramais" },
      { label: "Dotações", icon: Wallet, to: "/dotacoes", modulo: "dotacoes" },
    ],
  },
  { group: "Logística", items: [{ label: "Empréstimos e Devoluções", icon: ArrowLeftRight, to: "/emprestimos", modulo: "emprestimos" }] },
  {
    group: "Governança",
    items: [
      { label: "Contratos", icon: FileText, to: "/contratos", modulo: "contratos" },
      { label: "Relatórios de Inatividade", icon: FileWarning, to: "/relatorios/inatividade", modulo: "relatorios" },
      { label: "Relatórios de Inventário", icon: ClipboardList, to: "/relatorios/inventario", modulo: "relatorios" },
    ],
  },
  {
    group: "Administração",
    items: [
      { label: "Gestão da Equipe", icon: ShieldCheck, to: "/equipe", modulo: "equipe" },
      { label: "Logs do Sistema", icon: ScrollText, to: "/logs", modulo: "logs" },
    ],
  },
];

const COR_PONTO: Record<PerfilAcesso, string> = {
  Administrador: "bg-rose-500",
  Gestor: "bg-blue-500",
  Operador: "bg-emerald-500",
};

const COR_BADGE: Record<PerfilAcesso, string> = {
  Administrador: "border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400",
  Gestor: "border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400",
  Operador: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
};

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { usuario } = useAuth();
  const { podeAcessar } = useAuth();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground shadow-xs">
          <Radio className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <div className="text-base font-bold tracking-wide">SISTEL</div>
          <div className="text-[11px] text-sidebar-muted">Prefeitura Municipal</div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {nav.map((g) => (
          <div key={g.group} className="mb-5">
            <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">
              {g.group}
            </div>
            {g.items.map((it) => {
              const active = it.to && path === it.to;
              const temAcesso = !it.modulo || podeAcessar(it.modulo);

              if (!temAcesso && it.to) {
                return (
                  <button
                    key={it.label}
                    type="button"
                    onClick={() => {
                      toast.warning(`Acesso Restrito: ${it.label}`, {
                        description: `Seu perfil não tem este módulo liberado. Você está personificando ${usuario.nome} (${usuario.perfil}).`,
                      });
                    }}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-sm text-sidebar-muted opacity-60 transition-colors hover:bg-sidebar-accent/50 hover:opacity-90"
                    title={`Módulo não liberado para o perfil ${usuario.perfil}`}
                  >
                    <div className="flex items-center gap-3">
                      <it.icon className="h-4 w-4 shrink-0" />
                      <span>{it.label}</span>
                    </div>
                    <Lock className="h-3.5 w-3.5 text-sidebar-muted" />
                  </button>
                );
              }

              const cls = cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium shadow-xs"
                  : "hover:bg-sidebar-accent",
                !it.to && "opacity-60 cursor-not-allowed hover:bg-transparent",
              );

              return it.to ? (
                <Link key={it.label} to={it.to} className={cls} onClick={onNavigate}>
                  <it.icon className="h-4 w-4 shrink-0" />
                  <span>{it.label}</span>
                </Link>
              ) : (
                <span key={it.label} className={cls} title="Em breve">
                  <it.icon className="h-4 w-4 shrink-0" />
                  <span>{it.label}</span>
                </span>
              );
            })}
          </div>
        ))}
      </nav>

      <Link
        to="/consulta"
        className="m-3 flex items-center gap-2 rounded-md border border-sidebar-border px-3 py-2 text-xs text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
      >
        <Globe className="h-4 w-4" /> Portal de Consulta Pública
      </Link>
    </div>
  );
}

const ROTA_MODULO = nav.flatMap((g) => g.items).filter((i) => i.to && i.modulo);

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [menuPersonificacaoAberto, setMenuPersonificacaoAberto] = useState(false);
  const { usuario, personificar, usuariosDisponiveis, podeAcessar } = useAuth();
  const pathAtual = useRouterState({ select: (s) => s.location.pathname });
  const itemAtual = ROTA_MODULO.find((i) => i.to === pathAtual);
  const bloqueado = !!itemAtual?.modulo && !podeAcessar(itemAtual.modulo);

  return (
    <div className="flex min-h-screen w-full">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        <Sidebar />
      </aside>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64">
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Menu Bar Superior */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-card px-4 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              className="rounded-md p-2 hover:bg-muted lg:hidden"
              onClick={() => setOpen(!open)}
              aria-label="Abrir menu"
            >
              {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
            <div className="hidden text-sm font-medium text-navy md:block">
              Sistema Integrado de Monitoramento de Rede Telefônica e Gestão de Ativos
            </div>
          </div>

          {/* Lado Direito do Menu Bar com as Opções Discretas de Personificação */}
          <div className="flex items-center gap-3">
            {/* Seletor Discreto de Personificação */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuPersonificacaoAberto(!menuPersonificacaoAberto)}
                className={cn(
                  "flex items-center gap-2 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-all shadow-2xs hover:border-primary/40 focus:outline-none",
                  menuPersonificacaoAberto
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/80 bg-muted/40 text-foreground hover:bg-muted",
                )}
                title="Personificar perfil de usuário para teste"
                aria-label="Alternar perfil de usuário para teste"
              >
                <UserCog className="h-3.5 w-3.5 text-primary shrink-0" />
                <span className="hidden sm:inline text-muted-foreground text-[11px]">Perfil:</span>
                <span className="flex items-center gap-1.5 font-semibold text-navy">
                  <span className={cn("h-2 w-2 rounded-full", COR_PONTO[usuario.perfil])} />
                  {usuario.perfil}
                </span>
                <ChevronDown
                  className={cn(
                    "h-3 w-3 text-muted-foreground transition-transform duration-200",
                    menuPersonificacaoAberto && "rotate-180",
                  )}
                />
              </button>

              {/* Dropdown Popover de Personificação */}
              {menuPersonificacaoAberto && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setMenuPersonificacaoAberto(false)}
                  />
                  <div className="absolute right-0 top-full z-50 mt-2 w-80 sm:w-96 rounded-lg border border-border/80 bg-card p-2 shadow-2xl animate-in fade-in zoom-in-95">
                    <div className="border-b border-border/60 px-3 pb-2.5 pt-1.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-navy">
                          <UserCog className="h-4 w-4 text-primary" />
                          <span>Personificar Usuário</span>
                        </div>
                        <span className="rounded bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase text-primary">
                          Modo Teste
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-tight text-muted-foreground">
                        Simule a experiência de uso, permissões e restrições reais de cada perfil de acesso do SISTEL.
                      </p>
                    </div>

                    <div className="mt-2 space-y-1">
                      {usuariosDisponiveis.map((u) => {
                        const ativo = usuario.perfil === u.perfil;
                        return (
                          <button
                            key={u.perfil}
                            type="button"
                            onClick={() => {
                              personificar(u.perfil);
                              setMenuPersonificacaoAberto(false);
                            }}
                            className={cn(
                              "group flex w-full items-start gap-3 rounded-lg p-2.5 text-left transition-all",
                              ativo
                                ? "bg-primary/10 border border-primary/30 shadow-2xs"
                                : "hover:bg-muted/70 border border-transparent",
                            )}
                          >
                            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-navy text-xs font-bold text-white shadow-xs">
                              {u.iniciais}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-1">
                                <span className="text-xs font-bold text-navy truncate">
                                  {u.nome}
                                </span>
                                <span
                                  className={cn(
                                    "rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0",
                                    COR_BADGE[u.perfil],
                                  )}
                                >
                                  {u.perfil}
                                </span>
                              </div>
                              <div className="font-mono text-[10px] text-muted-foreground">
                                Matrícula: {u.matricula}
                              </div>
                              <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                                {u.descricao}
                              </p>
                            </div>
                            {ativo && (
                              <div className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-white shadow-2xs self-center">
                                <Check className="h-3 w-3 stroke-[3]" />
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2.5 border-t border-border/60 pt-2 px-3 text-center text-[10px] text-muted-foreground">
                      A escolha permanece salva no navegador durante a sua sessão de testes.
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Avatar do Usuário Conectado (também clicável para abrir o seletor) */}
            <div
              onClick={() => setMenuPersonificacaoAberto(!menuPersonificacaoAberto)}
              className="flex items-center gap-2.5 cursor-pointer rounded-lg p-1 transition-colors hover:bg-muted/60"
              title="Clique para personificar outro usuário"
            >
              <div className="relative">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-navy text-xs font-bold text-primary-foreground shadow-2xs">
                  {usuario.iniciais}
                </div>
                <span
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card",
                    COR_PONTO[usuario.perfil],
                  )}
                  title={`Status: Perfil ${usuario.perfil} ativo`}
                />
              </div>
              <div className="hidden leading-tight sm:block">
                <div className="text-sm font-semibold text-navy">{usuario.nome}</div>
                <div className="text-xs text-muted-foreground font-medium">{usuario.perfil}</div>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-8">
          {bloqueado ? (
            <div className="card-surface mx-auto mt-10 flex max-w-md flex-col items-center gap-3 p-10 text-center">
              <div className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                <Lock className="h-6 w-6" />
              </div>
              <h2 className="text-lg font-semibold text-navy">Acesso não liberado</h2>
              <p className="text-sm text-muted-foreground">
                O módulo "{itemAtual?.label}" não está liberado para o perfil {usuario.perfil}
                {usuario.perfil === "Operador" ? ". Solicite ao seu gestor." : "."}
              </p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
