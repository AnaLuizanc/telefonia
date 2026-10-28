import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/equipe")({
  head: () => ({
    meta: [
      { title: "Equipe e Permissões — SISTEL" },
      { name: "description", content: "Gestão de usuários do sistema e seus perfis de acesso." },
      { property: "og:title", content: "Equipe e Permissões — SISTEL" },
      { property: "og:description", content: "Gestão de usuários do sistema e seus perfis de acesso." },
    ],
  }),
  component: Equipe,
});

const rows = [
  { email: "marina.souza@prefeitura.gov.br", nome: "Marina Souza", perfil: "Gestor", acesso: "22/10/2026 08:41", ativo: true },
  { email: "paulo.ribeiro@prefeitura.gov.br", nome: "Paulo Ribeiro", perfil: "Administrador", acesso: "27/10/2026 09:12", ativo: true },
  { email: "ana.costa@prefeitura.gov.br", nome: "Ana Costa", perfil: "Operador", acesso: "26/10/2026 16:05", ativo: true },
  { email: "lucas.martins@prefeitura.gov.br", nome: "Lucas Martins", perfil: "Consulta", acesso: "01/09/2026 10:30", ativo: false },
];

const tone = { Administrador: "danger", Gestor: "info", Operador: "success", Consulta: "neutral" } as const;

function Equipe() {
  return (
    <InventoryPage
      title="Equipe e Permissões"
      subtitle="Usuários do sistema e perfis de acesso"
      newLabel="Novo Usuário"
      modalTitle="Cadastro de Usuário"
      searchPlaceholder="Buscar por nome ou e-mail..."
      rows={rows}
      rowKey={(r) => r.email}
      searchText={(r) => `${r.nome} ${r.email} ${r.perfil}`}
      columns={[
        { header: "Nome", render: (r) => <span className="font-medium">{r.nome}</span> },
        { header: "E-mail", className: "text-muted-foreground", render: (r) => r.email },
        { header: "Perfil", render: (r) => <Pill tone={tone[r.perfil as keyof typeof tone]}>{r.perfil}</Pill> },
        { header: "Último acesso", className: "text-xs", render: (r) => r.acesso },
        { header: "Status", render: (r) => <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Inativo"}</Pill> },
      ]}
      fields={[
        { name: "funcionario", label: "Funcionário Vinculado", required: true, full: true, options: ["Marina Souza", "Paulo Ribeiro", "Ana Costa", "Lucas Martins"] },
        { name: "senha", label: "Senha", required: true, type: "password", placeholder: "••••••••", hint: "Armazenada como hash (senhaHash)." },
        { name: "perfilAcesso", label: "Perfil de Acesso", required: true, options: ["Operador", "Gestor", "Administrador"] },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
        {
          name: "permissoes", label: "Permissões por Módulo (Operador)", full: true, type: "permissions",
          options: ["Inventário", "Ramais", "Empréstimos e Devoluções", "Contratos", "Relatórios", "Logs"],
          hint: "Aplicável apenas ao perfil Operador, definido pelo Gestor.",
        },
      ]}
    />
  );
}
