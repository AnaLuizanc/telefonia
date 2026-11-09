import { Link, useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import {
  Activity, Building2, Users, Phone, Smartphone, CreditCard, Hash, ArrowLeftRight,
  FileText, FileWarning, ClipboardList, ShieldCheck, ScrollText, Menu, X, Radio, Globe, ChevronDown, Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";

type Item = { label: string; icon: typeof Activity; to?: "/" | "/ramais" | "/emprestimos" | "/relatorios/inatividade" | "/fornecedores" | "/funcionarios" | "/aparelhos" | "/celulares" | "/chips" | "/contratos" | "/dotacoes" | "/relatorios/inventario" | "/equipe" | "/logs" };
const nav: { group: string; items: Item[] }[] = [
  { group: "Monitoramento", items: [{ label: "Painel de Monitoramento", icon: Activity, to: "/" }] },
  {
    group: "Inventário",
    items: [
      { label: "Fornecedores", icon: Building2, to: "/fornecedores" },
      { label: "Funcionários", icon: Users, to: "/funcionarios" },
      { label: "Aparelhos Fixos", icon: Phone, to: "/aparelhos" },
      { label: "Celulares", icon: Smartphone, to: "/celulares" },
      { label: "Chips", icon: CreditCard, to: "/chips" },
      { label: "Ramais", icon: Hash, to: "/ramais" },
      { label: "Dotações", icon: Wallet, to: "/dotacoes" },
    ],
  },
  { group: "Logística", items: [{ label: "Empréstimos e Devoluções", icon: ArrowLeftRight, to: "/emprestimos" }] },
  {
    group: "Governança",
    items: [
      { label: "Contratos", icon: FileText, to: "/contratos" },
      { label: "Relatórios de Inatividade", icon: FileWarning, to: "/relatorios/inatividade" },
      { label: "Relatórios de Inventário", icon: ClipboardList, to: "/relatorios/inventario" },
    ],
  },
  {
    group: "Administração",
    items: [
      { label: "Equipe e Permissões", icon: ShieldCheck, to: "/equipe" },
      { label: "Logs", icon: ScrollText, to: "/logs" },
    ],
  },
];

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-5">
        <div className="grid h-9 w-9 place-items-center rounded-md bg-sidebar-primary text-sidebar-primary-foreground">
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
            <div className="mb-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-sidebar-muted">{g.group}</div>
            {g.items.map((it) => {
              const active = it.to && path === it.to;
              const cls = cn(
                "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                active ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium" : "hover:bg-sidebar-accent",
                !it.to && "opacity-60 cursor-not-allowed hover:bg-transparent",
              );
              return it.to ? (
                <Link key={it.label} to={it.to} className={cls} onClick={onNavigate}>
                  <it.icon className="h-4 w-4 shrink-0" /> {it.label}
                </Link>
              ) : (
                <span key={it.label} className={cls} title="Em breve">
                  <it.icon className="h-4 w-4 shrink-0" /> {it.label}
                </span>
              );
            })}
          </div>
        ))}
      </nav>
      <Link to="/consulta" className="m-3 flex items-center gap-2 rounded-md border border-sidebar-border px-3 py-2 text-xs text-sidebar-muted hover:bg-sidebar-accent">
        <Globe className="h-4 w-4" /> Portal de Consulta Pública
      </Link>
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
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
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-card px-4 lg:px-8">
          <button className="rounded-md p-2 hover:bg-muted lg:hidden" onClick={() => setOpen(!open)} aria-label="Abrir menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="hidden text-sm font-medium text-navy md:block">
            Sistema Integrado de Monitoramento de Rede Telefônica e Gestão de Ativos
          </div>
          <div className="ml-auto flex items-center gap-4">
            {/* <div className="flex items-center gap-2 rounded-full border border-success/30 bg-success/10 px-3 py-1 text-xs font-medium text-success">
              <span className="pulse-dot h-2 w-2 rounded-full bg-success" />
              <span className="hidden sm:inline">Varredura SIP UDP Ativa</span>
              <span className="sm:hidden">SIP Ativo</span>
            </div> */}
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-full bg-navy text-xs font-semibold text-primary-foreground">MS</div>
              <div className="hidden leading-tight sm:block">
                <div className="text-sm font-medium">Marina Souza</div>
                <div className="text-xs text-muted-foreground">Gestor</div>
              </div>
              <ChevronDown className="hidden h-4 w-4 text-muted-foreground sm:block" />
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
