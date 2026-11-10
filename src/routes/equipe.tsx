import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Label, Pill } from "@/components/sistel/ui";
import { getEquipe } from "@/server/queries";
import { criarUsuario, editarUsuario } from "@/server/mutations";
import { useAuth, MODULOS_OPERADOR, PERMISSOES_PADRAO_OPERADOR } from "@/lib/auth";
import {
  Lock,
  RotateCcw,
  UserX,
  UserCheck,
  Users,
  ShieldCheck,
  UserCog,
  ArrowLeftRight,
} from "lucide-react";
import { useSave } from "@/lib/use-save";
import Swal from "sweetalert2";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/equipe")({
  head: () => ({
    meta: [
      { title: "Gestão da Equipe" },
      { name: "description", content: "Gestão de usuários do sistema e seus perfis de acesso." },
      { property: "og:title", content: "Gestão da Equipe" },
      { property: "og:description", content: "Gestão de usuários do sistema e seus perfis de acesso." },
    ],
  }),
  loader: () => getEquipe(),
  component: Equipe,
});

const tone = { Administrador: "danger", Gestor: "info", Operador: "success" } as const;

type AbaEquipe = "operadores" | "gestores" | "todos";

function Equipe() {
  const { rows, funcionarios } = Route.useLoaderData();
  const { usuario, getPermissoesOperador, setPermissoesOperador } = useAuth();
  const isAdmin = usuario.perfil === "Administrador";
  const [abaAtiva, setAbaAtiva] = useState<AbaEquipe>("operadores");
  const { run } = useSave();

  const alternarStatus = async (r: (typeof rows)[number]) => {
    const { isConfirmed } = await Swal.fire({
      icon: "warning",
      title: r.ativo ? "Desabilitar usuário?" : "Reabilitar usuário?",
      text: r.ativo
        ? `${r.nome} será marcado como Inativo.`
        : `${r.nome} voltará a ficar Ativo.`,
      showCancelButton: true,
      confirmButtonText: r.ativo ? "Sim, desabilitar" : "Sim, reabilitar",
      cancelButtonText: "Cancelar",
      confirmButtonColor: r.ativo ? "#dc2626" : "#16a34a",
      reverseButtons: true,
    });
    if (!isConfirmed) return;
    await run(
      async () => {
        await editarUsuario({
          data: { id: r.id, perfilAcesso: r.perfil, status: r.ativo ? "Inativo" : "Ativo" } as any,
        });
      },
      r.ativo ? "Usuário desabilitado." : "Usuário reabilitado.",
    );
  };

  const alternarPerfil = async (r: (typeof rows)[number]) => {
    if (r.perfil !== "Gestor" && r.perfil !== "Operador") return;
    const novoPerfil = r.perfil === "Gestor" ? "Operador" : "Gestor";
    const { isConfirmed } = await Swal.fire({
      icon: "question",
      title: `Mudar perfil para ${novoPerfil}?`,
      text: `Deseja alterar o perfil de acesso de ${r.nome} de ${r.perfil} para ${novoPerfil}?`,
      showCancelButton: true,
      confirmButtonText: `Sim, mudar para ${novoPerfil}`,
      cancelButtonText: "Cancelar",
      confirmButtonColor: novoPerfil === "Gestor" ? "#2563eb" : "#16a34a",
      reverseButtons: true,
    });
    if (!isConfirmed) return;
    await run(
      async () => {
        await editarUsuario({
          data: {
            id: r.id,
            perfilAcesso: novoPerfil,
            status: r.ativo ? "Ativo" : "Inativo",
          } as any,
        });
      },
      `Perfil de ${r.nome} alterado para ${novoPerfil} com sucesso.`,
    );
  };

  const operadores = rows.filter((r) => r.perfil === "Operador");
  const gestores = rows.filter((r) => r.perfil === "Gestor");

  // Define quais linhas serão exibidas com base na aba ativa e perfil do usuário logado
  const displayedRows = !isAdmin
    ? rows.filter((r) => r.perfil !== "Administrador")
    : abaAtiva === "operadores"
      ? operadores
      : abaAtiva === "gestores"
        ? gestores
        : rows;

  // Botão e títulos dinâmicos por aba
  const newLabel = !isAdmin
    ? "Novo Operador"
    : abaAtiva === "gestores"
      ? "Novo Usuário Gestor"
      : abaAtiva === "operadores"
        ? "Novo Operador"
        : "Novo Usuário";

  const modalTitle = !isAdmin
    ? "Cadastro de Operador"
    : abaAtiva === "gestores"
      ? "Cadastro de Usuário Gestor"
      : abaAtiva === "operadores"
        ? "Cadastro de Operador"
        : "Cadastro de Usuário";

  const subtitle = !isAdmin
    ? "Configure seus operadores e o que cada um pode acessar. O perfil de gestor só é configurado pelo administrador."
    : abaAtiva === "gestores"
      ? "Cadastro e gestão de usuários com perfil Gestor (exclusivo do perfil Administrador)"
      : abaAtiva === "operadores"
        ? "Gestão de operadores e configuração de permissões por módulo"
        : "Visão consolidada de todos os usuários do sistema e perfis de acesso";

  const tabsBar = isAdmin ? (
    <div className="mb-4 flex flex-wrap items-center gap-2 border-b border-border/60 pb-3">
      <button
        type="button"
        onClick={() => setAbaAtiva("operadores")}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all shadow-2xs cursor-pointer",
          abaAtiva === "operadores"
            ? "border border-primary bg-primary text-primary-foreground shadow-sm"
            : "border border-border/80 bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground",
        )}
      >
        <Users className="h-3.5 w-3.5" />
        <span>Gestão de Operadores</span>
        <span
          className={cn(
            "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
            abaAtiva === "operadores" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
          )}
        >
          {operadores.length}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setAbaAtiva("gestores")}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all shadow-2xs cursor-pointer",
          abaAtiva === "gestores"
            ? "border border-primary bg-primary text-primary-foreground shadow-sm"
            : "border border-border/80 bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground",
        )}
      >
        <ShieldCheck className="h-3.5 w-3.5" />
        <span>Gestão de Usuários Gestores</span>
        <span
          className={cn(
            "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
            abaAtiva === "gestores" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
          )}
        >
          {gestores.length}
        </span>
      </button>

      <button
        type="button"
        onClick={() => setAbaAtiva("todos")}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all shadow-2xs cursor-pointer",
          abaAtiva === "todos"
            ? "border border-primary bg-primary text-primary-foreground shadow-sm"
            : "border border-border/80 bg-card text-muted-foreground hover:bg-muted/70 hover:text-foreground",
        )}
      >
        <UserCog className="h-3.5 w-3.5" />
        <span>Todos os Usuários</span>
        <span
          className={cn(
            "rounded-full px-1.5 py-0.2 text-[10px] font-mono",
            abaAtiva === "todos" ? "bg-white/20 text-white" : "bg-muted text-muted-foreground",
          )}
        >
          {rows.length}
        </span>
      </button>
    </div>
  ) : null;

  return (
    <InventoryPage
      title="Gestão da Equipe"
      subtitle={subtitle}
      headerExtra={tabsBar}
      newLabel={newLabel}
      rowActions={(r) => (
        <>
          {isAdmin && (r.perfil === "Gestor" || r.perfil === "Operador") && r.matricula !== usuario.matricula && (
            <button
              type="button"
              onClick={() => alternarPerfil(r)}
              className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-white"
              aria-label={r.perfil === "Gestor" ? "Mudar perfil para Operador" : "Mudar perfil para Gestor"}
              title={r.perfil === "Gestor" ? "Mudar perfil para Operador" : "Mudar perfil para Gestor"}
            >
              <ArrowLeftRight className="h-4 w-4" />
            </button>
          )}
          {(isAdmin || r.perfil === "Operador") && r.matricula !== usuario.matricula && (
            <button
              type="button"
              onClick={() => alternarStatus(r)}
              className={`rounded-md border p-2 shadow-sm ${
                r.ativo
                  ? "border-destructive/40 bg-destructive/10 text-destructive hover:bg-destructive hover:text-white"
                  : "border-success/40 bg-success/10 text-success hover:bg-success hover:text-white"
              }`}
              aria-label={r.ativo ? "Desabilitar usuário" : "Reabilitar usuário"}
              title={r.ativo ? "Desabilitar usuário" : "Reabilitar usuário"}
            >
              {r.ativo ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
            </button>
          )}
        </>
      )}
      canEditRow={(r) => isAdmin || r.perfil === "Operador"}
      modalTitle={modalTitle}
      searchPlaceholder="Buscar por nome ou e-mail..."
      rows={displayedRows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.nome} ${r.email} ${r.perfil}`}
      columns={[
        { header: "Nome", render: (r) => <span className="font-medium">{r.nome}</span> },
        { header: "E-mail", render: (r) => r.email },
        { header: "Perfil", render: (r) => <Pill tone={tone[r.perfil as keyof typeof tone]}>{r.perfil}</Pill> },
        { header: "Matrícula", className: "font-mono text-xs", render: (r) => r.matricula },
        { header: "Status", render: (r) => <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Inativo"}</Pill> },
      ]}
      fields={[
        {
          name: "funcionarioNome",
          label: "Funcionário Vinculado",
          required: true,
          full: true,
          options: funcionarios,
          disabledOnEdit: true,
          editHint: "O servidor vinculado a este usuário não pode ser alterado.",
        },
        {
          name: "senha",
          label: "Senha",
          required: true,
          type: "password",
          placeholder: "••••••••",
          hint: "Armazenada como hash seguro (senhaHash).",
          optionalOnEdit: true,
          editHint: "Deixe em branco para manter a senha atual.",
        },
        ...(isAdmin
          ? [
              {
                name: "perfilAcesso",
                label: "Perfil de Acesso",
                required: true,
                options: ["Operador", "Gestor", "Administrador"],
                hideOnCreate: abaAtiva !== "todos",
              },
            ]
          : []),
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
      ]}
      mapRowToForm={(r) => ({
        funcionarioNome: r.nome,
        perfilAcesso: r.perfil,
        status: r.ativo ? "Ativo" : "Inativo",
        senha: "",
        permissoes: getPermissoesOperador(r.matricula),
      })}
      formExtra={({ isEdit, row, formData, setField }) => {
        if (!isEdit || !row) return null;
        const perfilEfetivo = isAdmin && formData.perfilAcesso ? formData.perfilAcesso : row.perfil;
        if (perfilEfetivo !== "Operador") {
          return (
            <div className="col-span-full rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
              As permissões do perfil {perfilEfetivo} são pré-definidas pelo sistema.
            </div>
          );
        }
        const atuais: string[] = formData.permissoes ?? PERMISSOES_PADRAO_OPERADOR;
        return (
          <div className="col-span-full">
            <Label>Permissões de acesso aos módulos</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {MODULOS_OPERADOR.map((m) => {
                const marcado = atuais.includes(m.key);
                return (
                  <label
                    key={m.key}
                    className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-sm hover:bg-muted"
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={marcado}
                      onChange={() =>
                        setField(
                          "permissoes",
                          marcado ? atuais.filter((x) => x !== m.key) : [...atuais, m.key],
                        )
                      }
                    />
                    {m.label}
                  </label>
                );
              })}
            </div>
          </div>
        );
      }}
      footer={
        isAdmin && abaAtiva === "gestores" ? (
          <div className="card-surface mt-6 overflow-hidden">
            <div className="border-b px-5 py-4">
              <div className="flex items-center gap-2 font-semibold text-navy">
                <ShieldCheck className="h-4 w-4 text-primary" />
                <span>Atribuições e Prerrogativas do Perfil Gestor</span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Usuários gestores possuem ampla autonomia operacional na gestão da telefonia municipal.
              </p>
            </div>
            <div className="grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3 text-xs">
              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="font-bold text-navy">Monitoramento e SIP</span>
                <p className="mt-1 text-muted-foreground">
                  Acompanhamento de ramais em tempo real, incidentes e disponibilidade da rede.
                </p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="font-bold text-navy">Inventário e Logística</span>
                <p className="mt-1 text-muted-foreground">
                  Aparelhos fixos, celulares móveis, chips, ramais, dotações e empréstimos/devoluções.
                </p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <span className="font-bold text-navy">Governança e Contratos</span>
                <p className="mt-1 text-muted-foreground">
                  Acesso a contratos, relatórios de inventário e relatórios de inatividade.
                </p>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3 sm:col-span-2 lg:col-span-3">
                <span className="font-bold text-navy">Gestão da Equipe de Operadores</span>
                <p className="mt-1 text-muted-foreground">
                  O gestor configura os seus operadores e define exatamente quais módulos cada um tem permissão de acessar.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="card-surface mt-6 overflow-hidden">
            <div className="border-b px-5 py-4">
              <h2 className="font-semibold text-navy">Permissões dos Operadores</h2>
              <p className="text-xs text-muted-foreground">
                Defina quais módulos cada operador pode acessar. O padrão libera todos os módulos de operação.
              </p>
            </div>
            {operadores.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">Nenhum operador cadastrado.</p>
            ) : (
              <div className="divide-y">
                {operadores.map((op) => {
                  const atuais = getPermissoesOperador(op.matricula);
                  return (
                    <div key={op.id} className="p-5">
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-medium text-navy">{op.nome}</span>
                          <span className="ml-2 font-mono text-xs text-muted-foreground">Mat. {op.matricula}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPermissoesOperador(op.matricula, PERMISSOES_PADRAO_OPERADOR)}
                          className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                        >
                          <RotateCcw className="h-3 w-3" /> Restaurar padrão
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                        {MODULOS_OPERADOR.map((m) => {
                          const marcado = atuais.includes(m.key);
                          return (
                            <label
                              key={m.key}
                              className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-sm hover:bg-muted"
                            >
                              <input
                                type="checkbox"
                                className="h-4 w-4"
                                checked={marcado}
                                onChange={() =>
                                  setPermissoesOperador(
                                    op.matricula,
                                    marcado ? atuais.filter((x) => x !== m.key) : [...atuais, m.key],
                                  )
                                }
                              />
                              {m.label}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {!isAdmin && (
              <div className="flex items-center gap-2 border-t bg-muted/40 px-5 py-3 text-xs text-muted-foreground">
                <Lock className="h-3.5 w-3.5" /> Gestores (inclusive o seu perfil) são configurados apenas pelo administrador.
              </div>
            )}
          </div>
        )
      }
      onSave={(formData, isEdit, orig) => {
        let perfilFinal = "Operador";
        if (isAdmin) {
          if (isEdit && formData.perfilAcesso) {
            perfilFinal = formData.perfilAcesso;
          } else if (abaAtiva === "gestores") {
            perfilFinal = "Gestor";
          } else if (abaAtiva === "operadores") {
            perfilFinal = "Operador";
          } else {
            perfilFinal = formData.perfilAcesso || "Operador";
          }
        } else {
          perfilFinal = "Operador";
        }
        const data = { ...formData, perfilAcesso: perfilFinal };
        if (isEdit && orig) {
          if (perfilFinal === "Operador" && Array.isArray(formData.permissoes)) {
            setPermissoesOperador(orig.matricula, formData.permissoes);
          }
          const { permissoes: _p, ...resto } = data as any;
          return editarUsuario({ data: { ...resto, id: orig.id } as any });
        }
        const { permissoes: _c, ...novo } = data as any;
        return criarUsuario({ data: novo as any });
      }}
    />
  );
}
