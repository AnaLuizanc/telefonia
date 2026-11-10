import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getEquipe } from "@/server/queries";
import { criarUsuario, editarUsuario } from "@/server/mutations";
import { useAuth, MODULOS_OPERADOR, PERMISSOES_PADRAO_OPERADOR } from "@/lib/auth";
import { Lock, RotateCcw } from "lucide-react";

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
        { name: "funcionarioNome", label: "Funcionário Vinculado", required: true, full: true, options: funcionarios },
        { name: "senha", label: "Senha", required: true, type: "password", placeholder: "••••••••", hint: "Armazenada como hash (senhaHash)." },
        { name: "perfilAcesso", label: "Perfil de Acesso", required: true, options: isAdmin ? ["Operador", "Gestor", "Administrador"] : ["Operador"] },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
      ]}
      mapRowToForm={(r) => ({
        funcionarioNome: r.nome,
        perfilAcesso: r.perfil,
        status: r.ativo ? "Ativo" : "Inativo",
        senha: "",
      })}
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
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarUsuario({ data: { ...data, id: orig.id } as any });
        }
        return criarUsuario({ data: data as any });
      }}
    />
  );
}
