import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { getFuncionarios } from "@/server/queries";
import { criarFuncionario, editarFuncionario } from "@/server/mutations";

export const Route = createFileRoute("/funcionarios")({
  head: () => ({
    meta: [
      { title: "Funcionários — SISTEL" },
      { name: "description", content: "Cadastro de funcionários responsáveis por aparelhos e linhas." },
      { property: "og:title", content: "Funcionários — SISTEL" },
      { property: "og:description", content: "Cadastro de funcionários responsáveis por aparelhos e linhas." },
    ],
  }),
  loader: () => getFuncionarios(),
  component: Funcionarios,
});

function Funcionarios() {
  const { rows, setores } = Route.useLoaderData();
  return (
    <InventoryPage
      title="Funcionários"
      subtitle="Servidores responsáveis por aparelhos, chips e ramais"
      newLabel="Novo Funcionário"
      modalTitle="Cadastro de Funcionário"
      searchPlaceholder="Buscar por nome, matrícula ou setor..."
      rows={rows}
      rowKey={(r) => r.matricula}
      searchText={(r) => `${r.nome} ${r.matricula} ${r.setor} ${r.email}`}
      columns={[
        { header: "Matrícula", className: "font-mono font-semibold text-navy", render: (r) => r.matricula },
        { header: "Nome", render: (r) => <span className="font-medium">{r.nome}</span> },
        { header: "Setor", render: (r) => r.setor },
        { header: "E-mail", className: "text-muted-foreground", render: (r) => r.email },
        { header: "Status", render: (r) => <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Inativo"}</Pill> },
      ]}
      fields={[
        { name: "nomeCompleto", label: "Nome Completo", required: true, full: true },
        { name: "matricula", label: "Matrícula", required: true, mono: true, mask: "matricula", placeholder: "Ex: 12345", hint: "Sincronizado do 1DOCGOV" },
        { name: "cpf", label: "CPF", required: true, mono: true, mask: "cpf", placeholder: "000.000.000-00" },
        { name: "email", label: "E-mail", required: true, type: "email", mask: "email", placeholder: "nome@prefeitura.gov.br" },
        { name: "ramalContato", label: "Ramal de Contato", mono: true, placeholder: "Ex: 4310" },
        { name: "setorNome", label: "Setor", required: true, options: setores },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Inativo"] },
      ]}
      mapRowToForm={(r) => ({
        nomeCompleto: r.nome,
        matricula: r.matricula,
        setorNome: r.setor,
        email: r.email === "—" ? "" : r.email,
        status: r.ativo ? "Ativo" : "Inativo",
      })}
      onSave={(data, isEdit, orig) => {
        if (isEdit && orig) {
          return editarFuncionario({
            data: {
              ...data,
              matriculaOriginal: orig.matricula,
              cpf: data.cpf || "000.000.000-00",
            } as any,
          });
        }
        return criarFuncionario({ data: data as any });
      }}
    />
  );
}
