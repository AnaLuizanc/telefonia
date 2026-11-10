import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Label, Pill } from "@/components/sistel/ui";
import { getEquipe } from "@/server/queries";
import { criarUsuario, editarUsuario } from "@/server/mutations";
import { useAuth, MODULOS_OPERADOR, PERMISSOES_PADRAO_OPERADOR } from "@/lib/auth";
import { Lock, RotateCcw, UserX, UserCheck } from "lucide-react";
import { useSave } from "@/lib/use-save";
import Swal from "sweetalert2";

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

function Equipe() {
  const { rows, funcionarios } = Route.useLoaderData();
  const { usuario, getPermissoesOperador, setPermissoesOperador } = useAuth();
  const isAdmin = usuario.perfil === "Administrador";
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
        await editarUsuario({ data: { id: r.id, perfilAcesso: r.perfil, status: r.ativo ? "Inativo" : "Ativo" } as any });
      },
      r.ativo ? "Usuário desabilitado." : "Usuário reabilitado.",
    );
  };
  const operadores = rows.filter((r) => r.perfil === "Operador");

  return (
    <InventoryPage
      title="Gestão da Equipe"
      subtitle={
        isAdmin
          ? "Usuários do sistema e perfis de acesso (você configura os gestores)"
          : "Configure seus operadores e o que cada um pode acessar. O perfil de gestor só é configurado pelo administrador."
      }
      newLabel="Novo Usuário"
      rowActions={(r) =>
        (isAdmin || r.perfil === "Operador") && r.matricula !== usuario.matricula ? (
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
        ) : null
      }
      canEditRow={(r) => isAdmin || r.perfil === "Operador"}
      modalTitle="Cadastro de Usuário"
      searchPlaceholder="Buscar por nome ou e-mail..."
      rows={rows}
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
        { name: "funcionarioNome", label: "Funcionário Vinculado", required: true, full: true, options: funcionarios, disabledOnEdit: true, editHint: "O servidor vinculado a este usuário não pode ser alterado." },
        { name: "senha", label: "Senha", required: true, type: "password", placeholder: "••••••••", hint: "Armazenada como hash (senhaHash).", optionalOnEdit: true, editHint: "Deixe em branco para manter a senha atual." },
        ...(isAdmin
          ? [{ name: "perfilAcesso", label: "Perfil de Acesso", required: true, options: ["Operador", "Gestor", "Administrador"] }]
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
        if (row.perfil !== "Operador") {
          return (
            <div className="col-span-full rounded-md border bg-muted/30 p-3 text-xs text-muted-foreground">
              As permissões do perfil {row.perfil} são fixas e definidas pelo perfil.
            </div>
          );
        }
        const atuais: string[] = formData.permissoes ?? PERMISSOES_PADRAO_OPERADOR;
        return (
          <div className="col-span-full">
            <Label>Permissões de acesso</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {MODULOS_OPERADOR.map((m) => {
                const marcado = atuais.includes(m.key);
                return (
                  <label key={m.key} className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/30 px-3 py-2 text-sm hover:bg-muted">
                    <input
                      type="checkbox"
                      className="h-4 w-4"
                      checked={marcado}
                      onChange={() => setField("permissoes", marcado ? atuais.filter((x) => x !== m.key) : [...atuais, m.key])}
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
      }
      onSave={(formData, isEdit, orig) => {
        const data = isAdmin ? formData : { ...formData, perfilAcesso: "Operador" };
        if (isEdit && orig) {
          if (orig.perfil === "Operador" && Array.isArray(formData.permissoes)) {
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
