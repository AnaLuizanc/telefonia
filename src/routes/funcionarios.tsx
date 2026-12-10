import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import { getFuncionarios } from "@/server/queries";
import { criarFuncionario, editarFuncionario, excluirFuncionario } from "@/server/mutations";

export const Route = createFileRoute("/funcionarios")({
  head: () => ({
    meta: [
      { title: "Funcionários" },
      { name: "description", content: "Cadastro de servidores municipais vinculados a setores e empréstimos." },
      { property: "og:title", content: "Funcionários" },
      { property: "og:description", content: "Cadastro de servidores municipais vinculados a setores e empréstimos." },
    ],
  }),
  loader: () => getFuncionarios(),
  component: Funcionarios,
});

function Funcionarios() {
  const { rows, setores } = Route.useLoaderData();
  const { usuario } = useAuth();

  return (
    <InventoryPage
      modulo="FUNCIONARIOS"
      title="Funcionários"
      subtitle="Servidores municipais habilitados para receber equipamentos e acessar o sistema"
      newLabel="Novo Funcionário"
      modalTitle="Cadastro de Funcionário"
      searchPlaceholder="Buscar por nome, matrícula, CPF, e-mail ou setor..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.nome} ${r.matricula} ${r.cpf} ${r.cpfRaw} ${r.email} ${r.setor}`}
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `${r.nome} (Mat. ${r.matricula})`}
      defaultFormData={{ ativo: "true" }}
      mapRowToForm={(r) => ({
        matricula: r.matricula,
        nomeCompleto: r.nome,
        cpf: r.cpf,
        setorNome: r.setor,
        email: r.email,
        ramalContato: r.ramalContato,
        ativo: r.ativo ? "true" : "false",
      })}
      onSave={async (d, isEdit, row) => {
        const payload = {
          matricula: String(d.matricula ?? ""),
          nomeCompleto: String(d.nomeCompleto ?? ""),
          cpf: String(d.cpf ?? ""),
          setorNome: String(d.setorNome ?? ""),
          email: d.email ? String(d.email) : undefined,
          ramalContato: d.ramalContato ? String(d.ramalContato) : undefined,
          ativo: String(d.ativo ?? "true") === "true",
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarFuncionario({ data: { id: row.id, ...payload } });
        }
        return criarFuncionario({ data: payload });
      }}
      onDelete={(r) => excluirFuncionario({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        { header: "Matrícula", className: "font-mono text-xs font-semibold text-navy whitespace-nowrap", render: (r) => r.matricula },
        { header: "Nome Completo", render: (r) => <span className="font-medium text-navy">{r.nome}</span> },
        { header: "CPF", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.cpf },
        { header: "Setor", className: "text-xs", render: (r) => r.setor },
        { header: "E-mail", className: "text-xs", render: (r) => r.emailFmt },
        { header: "Ramal", className: "font-mono text-xs", render: (r) => r.ramalContato || "—" },
        {
          header: "Status",
          render: (r) => <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Inativo"}</Pill>,
        },
      ]}
      fields={[
        {
          name: "matricula",
          label: "Matrícula (Alfanumérica até 20 caracteres)",
          required: true,
          mono: true,
          mask: "matricula",
          maxLength: 20,
          placeholder: "Ex: 20015 ou PMMC-2026A",
        },
        { name: "cpf", label: "CPF", required: true, mono: true, mask: "cpf", placeholder: "000.000.000-00" },
        { name: "nomeCompleto", label: "Nome Completo", required: true, full: true, maxLength: 150, placeholder: "Ex: Maria Aparecida Silva" },
        { name: "setorNome", label: "Setor de Lotação", required: true, options: setores },
        { name: "email", label: "E-mail Institucional (opcional)", mask: "email", maxLength: 100, placeholder: "servidor@montesclaros.mg.gov.br" },
        { name: "ramalContato", label: "Ramal de Contato (opcional)", mono: true, mask: "ramal", maxLength: 11, placeholder: "3102" },
        {
          name: "ativo",
          label: "Status Cadastral",
          required: true,
          options: [
            { value: "true", label: "Ativo" },
            { value: "false", label: "Inativo" },
          ],
        },
      ]}
    />
  );
}
