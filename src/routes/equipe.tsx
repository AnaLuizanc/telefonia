import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getEquipe } from "@/server/queries";
import { criarUsuario, editarUsuario } from "@/server/mutations";
import { useAuth } from "@/lib/auth";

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
  const { usuario } = useAuth();
  const isAdmin = usuario.perfil === "Administrador";

  return (
    <InventoryPage
      title="Gestão da Equipe"
      subtitle={
        isAdmin
          ? "Usuários do sistema e perfis de acesso"
          : `Usuários do sistema (Somente leitura · Perfil ${usuario.perfil})`
      }
      newLabel={isAdmin ? "Novo Usuário" : undefined}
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
        { name: "perfilAcesso", label: "Perfil de Acesso", required: true, options: ["Operador", "Gestor", "Administrador"] },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
        {
          name: "permissoes", label: "Permissões por Módulo (Operador)", full: true, type: "permissions",
          options: ["Inventário", "Ramais", "Empréstimos e Devoluções", "Contratos", "Relatórios", "Logs"],
          hint: "Aplicável apenas ao perfil Operador, definido pelo Gestor.",
        },
      ]}
      mapRowToForm={(r) => ({
        funcionarioNome: r.nome,
        perfilAcesso: r.perfil,
        status: r.ativo ? "Ativo" : "Inativo",
        senha: "",
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarUsuario({ data: { ...data, id: orig.id } as any });
        }
        return criarUsuario({ data: data as any });
      }}
    />
  );
}
