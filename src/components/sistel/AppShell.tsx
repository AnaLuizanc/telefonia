import { Link, useRouterState } from "@tanstack/react-router";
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
  KeyRound,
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
  Tag,
  Network,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/lib/auth";
import type { Modulo } from "@/lib/domain";
import { toast } from "sonner";

type AppRoute =
  | "/"
  | "/fornecedores"
  | "/marcas"
  | "/aparelhos"
  | "/celulares"
  | "/chips"
  | "/ramais"
  | "/setores"
  | "/funcionarios"
  | "/dotacoes"
  | "/emprestimos"
  | "/contratos"
  | "/relatorios/inatividade"
  | "/relatorios/inventario"
  | "/equipe"
  | "/grupos-permissao"
  | "/logs";

type Item = {
  label: string;
  icon: typeof Activity;
  to: AppRoute;
  modulo: Modulo;
};

const nav: { group: string; items: Item[] }[] = [
  {
    group: "Monitoramento",
    items: [{ label: "Painel de Monitoramento", icon: Activity, to: "/", modulo: "MONITORAMENTO" }],
  },
  {
    group: "Inventário",
    items: [
      { label: "Fornecedores", icon: Building2, to: "/fornecedores", modulo: "FORNECEDORES" },
      { label: "Marcas", icon: Tag, to: "/marcas", modulo: "MARCAS" },
      { label: "Aparelhos Fixos", icon: Phone, to: "/aparelhos", modulo: "APARELHOS_FIXOS" },
      { label: "Celulares", icon: Smartphone, to: "/celulares", modulo: "CELULARES" },
      { label: "Chips", icon: CreditCard, to: "/chips", modulo: "CHIPS" },
      { label: "Ramais", icon: Hash, to: "/ramais", modulo: "RAMAIS" },
    ],
  },
  {
    group: "Organização",
    items: [
      { label: "Setores", icon: Network, to: "/setores", modulo: "SETORES" },
      { label: "Funcionários", icon: Users, to: "/funcionarios", modulo: "FUNCIONARIOS" },
      { label: "Dotações", icon: Wallet, to: "/dotacoes", modulo: "DOTACOES" },
    ],
  },
  {
    group: "Operação & Governança",
    items: [
      { label: "Empréstimos e Devoluções", icon: ArrowLeftRight, to: "/emprestimos", modulo: "EMPRESTIMOS" },
      { label: "Contratos", icon: FileText, to: "/contratos", modulo: "CONTRATOS" },
      { label: "Relatórios de Inatividade", icon: FileWarning, to: "/relatorios/inatividade", modulo: "RELATORIOS" },
      { label: "Relatórios de Inventário", icon: ClipboardList, to: "/relatorios/inventario", modulo: "RELATORIOS" },
    ],
  },
  {
    group: "Administração",
    items: [
      { label: "Usuários", icon: ShieldCheck, to: "/equipe", modulo: "USUARIOS" },
      { label: "Grupos de Permissão", icon: KeyRound, to: "/grupos-permissao", modulo: "GRUPOS_PERMISSAO" },
      { label: "Auditoria do Sistema", icon: ScrollText, to: "/logs", modulo: "AUDITORIA" },
    ],
  },
];

function corGrupo(grupo: string) {
  const g = grupo.toLowerCase();
  if (g.includes("admin")) return { ponto: "bg-rose-500", badge: "border-rose-500/30 bg-rose-500/10 text-rose-600" };
  if (g.includes("gest")) return { ponto: "bg-blue-500", badge: "border-blue-500/30 bg-blue-500/10 text-blue-600" };
  return { ponto: "bg-emerald-500", badge: "border-emerald-500/30 bg-emerald-500/10 text-emerald-600" };
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { usuario, pode } = useAuth();

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground shadow-xs">
          <Radio className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <div className="text-base font-bold tracking-wide">TELEFONAR</div>
          <div className="text-[11px] text-sidebar-muted">Prefeitura de Montes Claros</div>
        </div>
      </div>

      <nav className="scrollbar-none flex-1 overflow-y-auto px-3 py-2.5">
        {nav.map((g) => (
          <div key={g.group} className="mb-3 last:mb-0">
            <div className="mb-1 px-2.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
              {g.group}
            </div>
            {g.items.map((it) => {
              const active = path === it.to;
              const temAcesso = pode(it.modulo, "VISUALIZAR");

              if (!temAcesso) {
                return (
                  <button
                    key={it.to}
                    type="button"
                    onClick={() => {
                      toast.warning(`Acesso Restrito: ${it.label}`, {
                        description: `O grupo "${usuario.grupoNome}" não possui permissão VISUALIZAR em ${it.modulo}.`,
                      });
                    }}
                    className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] text-sidebar-muted opacity-60 transition-colors hover:bg-sidebar-accent/50 hover:opacity-90"
                    title={`Sem permissão ${it.modulo}_VISUALIZAR`}
                  >
                    <div className="flex items-center gap-2.5">
                      <it.icon className="h-4 w-4 shrink-0" />
                      <span>{it.label}</span>
                    </div>
                    <Lock className="h-3.5 w-3.5 text-sidebar-muted" />
                  </button>
                );
              }

              return (
                <Link
                  key={it.to}
                  to={it.to}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-md px-2.5 py-1.5 text-[13px] transition-colors",
                    active
                      ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium shadow-xs"
                      : "hover:bg-sidebar-accent",
                  )}
                  onClick={onNavigate}
                >
                  <it.icon className="h-4 w-4 shrink-0" />
                  <span>{it.label}</span>
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      <Link
        to="/consulta"
        className="mx-3 mb-2.5 mt-1 flex shrink-0 items-center gap-2 rounded-md border border-sidebar-border px-3 py-1.5 text-xs text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground transition-colors"
      >
        <Globe className="h-4 w-4" /> Portal de Consulta Pública
      </Link>
    </div>
  );
}

const ROTA_MODULO = nav.flatMap((g) => g.items);

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [menuAberto, setMenuAberto] = useState(false);
  const { usuario, personificar, usuariosDisponiveis, pode } = useAuth();
  const pathAtual = useRouterState({ select: (s) => s.location.pathname });
  const itemAtual = ROTA_MODULO.find((i) => i.to === pathAtual);
  const bloqueado = !!itemAtual && !pode(itemAtual.modulo, "VISUALIZAR");
  const cores = corGrupo(usuario.grupoNome);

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
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-card px-4 lg:px-8">
          <button
            type="button"
            onClick={() => setOpen(!open)}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted lg:hidden"
            aria-label="Abrir menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>

          <div className="hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
            <span className="font-semibold text-navy">Telefonar</span>
            <span>·</span>
            <span>Gestão de Telefonia Municipal</span>
          </div>

          <div className="ml-auto flex items-center gap-3">
            {/* Seletor discreto de personificação (Grupos Dinâmicos do Banco) */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuAberto(!menuAberto)}
                className={cn(
                  "flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-muted/60",
                  cores.badge,
                )}
                title="Personificar outro usuário para testar a matriz de permissões"
              >
                <UserCog className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{usuario.grupoNome}</span>
                <span className="hidden rounded bg-background/70 px-1.5 py-0.5 font-mono text-[10px] text-foreground md:inline">
                  {usuario.autenticacaoAd ? "AD" : "Local"}
                </span>
                <ChevronDown className="h-3.5 w-3.5 opacity-70" />
              </button>

              {menuAberto && (
                <>
                  <div className="fixed inset-0 z-30" onClick={() => setMenuAberto(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-80 rounded-xl border bg-card p-2 shadow-xl">
                    <div className="border-b px-3 py-2">
                      <div className="text-xs font-semibold text-navy">Personificar Usuário (Teste RBAC)</div>
                      <div className="text-[11px] text-muted-foreground">
                        Permissões carregadas da matriz dinâmica de grupos.
                      </div>
                    </div>
                    <div className="mt-1 space-y-1">
                      {usuariosDisponiveis.map((u) => {
                        const ativo = u.login === usuario.login;
                        const c = corGrupo(u.grupoNome);
                        return (
                          <button
                            key={u.login}
                            type="button"
                            onClick={() => {
                              personificar(u.login);
                              setMenuAberto(false);
                            }}
                            className={cn(
                              "flex w-full items-start gap-2.5 rounded-lg p-2.5 text-left transition-colors",
                              ativo ? "bg-primary/10" : "hover:bg-muted",
                            )}
                          >
                            <div className="relative mt-0.5">
                              <div className="grid h-8 w-8 place-items-center rounded-full bg-navy text-xs font-bold text-primary-foreground">
                                {u.iniciais}
                              </div>
                              <span
                                className={cn(
                                  "absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-card",
                                  c.ponto,
                                )}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <span className="truncate text-xs font-semibold text-navy">{u.nome}</span>
                                {ativo && <Check className="h-3.5 w-3.5 shrink-0 text-primary" />}
                              </div>
                              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                <span className="font-mono">{u.login}</span>
                                <span>·</span>
                                <span className="font-medium text-foreground">{u.grupoNome}</span>
                                <span className="rounded border px-1 text-[10px]">
                                  {u.autenticacaoAd ? "AD/LDAP" : "Local"}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[10px] text-muted-foreground">
                                {u.permissoes.length} permissões ativas
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div
              onClick={() => setMenuAberto(!menuAberto)}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg p-1 transition-colors hover:bg-muted/60"
              title="Clique para trocar usuário"
            >
              <div className="relative">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-navy text-xs font-bold text-primary-foreground shadow-2xs">
                  {usuario.iniciais}
                </div>
                <span
                  className={cn(
                    "absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-card",
                    cores.ponto,
                  )}
                />
              </div>
              <div className="hidden leading-tight sm:block">
                <div className="text-sm font-semibold text-navy">{usuario.nome}</div>
                <div className="text-xs font-medium text-muted-foreground">
                  {usuario.grupoNome} · <span className="font-mono">{usuario.login}</span>
                </div>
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
                O módulo <strong>{itemAtual?.label}</strong> exige a permissão{" "}
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">
                  {itemAtual?.modulo}_VISUALIZAR
                </code>
                , que não está atribuída ao grupo <strong>{usuario.grupoNome}</strong>.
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
