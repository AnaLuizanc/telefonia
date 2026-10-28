import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";

export const Route = createFileRoute("/funcionarios")({
  head: () => ({
    meta: [
      { title: "Funcionários — SISTEL" },
      { name: "description", content: "Cadastro de funcionários responsáveis por aparelhos e linhas." },
      { property: "og:title", content: "Funcionários — SISTEL" },
      { property: "og:description", content: "Cadastro de funcionários responsáveis por aparelhos e linhas." },
    ],
  }),
  component: Funcionarios,
});

const rows = [
  { matricula: "10234", nome: "Carlos Henrique Lima", setor: "Gabinete do Prefeito", cargo: "Chefe de Gabinete", ativo: true },
  { matricula: "10871", nome: "Fernanda Alves", setor: "Fazenda · Tributação", cargo: "Analista Tributário", ativo: true },
  { matricula: "11450", nome: "João Pedro Santos", setor: "Saúde · UBS Centro", cargo: "Coordenador", ativo: true },
  { matricula: "09982", nome: "Patrícia Moreira", setor: "Educação · EMEF Jardim", cargo: "Diretora", ativo: false },
  { matricula: "12005", nome: "Ricardo Teixeira", setor: "Administração · Compras", cargo: "Assistente Administrativo", ativo: true },
];

function Funcionarios() {
  return (
    <InventoryPage
      title="Funcionários"
      subtitle="Servidores responsáveis por aparelhos, chips e ramais"
      newLabel="Novo Funcionário"
      modalTitle="Cadastro de Funcionário"
      searchPlaceholder="Buscar por nome, matrícula ou setor..."
      rows={rows}
      rowKey={(r) => r.matricula}
      searchText={(r) => `${r.nome} ${r.matricula} ${r.setor} ${r.cargo}`}
      columns={[
        { header: "Matrícula", className: "font-mono font-semibold text-navy", render: (r) => r.matricula },
        { header: "Nome", render: (r) => <span className="font-medium">{r.nome}</span> },
        { header: "Setor", render: (r) => r.setor },
        { header: "Cargo", className: "text-muted-foreground", render: (r) => r.cargo },
        { header: "Status", render: (r) => <Pill tone={r.ativo ? "success" : "neutral"}>{r.ativo ? "Ativo" : "Desligado"}</Pill> },
      ]}
      fields={[
        { name: "nomeCompleto", label: "Nome Completo", required: true, full: true },
        { name: "matricula", label: "Matrícula", required: true, mono: true, placeholder: "Ex: 12345", hint: "Sincronizado do 1DOCGOV" },
        { name: "cpf", label: "CPF", required: true, mono: true, placeholder: "000.000.000-00" },
        { name: "email", label: "E-mail", required: true, type: "email", placeholder: "nome@prefeitura.gov.br" },
        { name: "ramalContato", label: "Ramal de Contato", mono: true, placeholder: "Ex: 4310" },
        { name: "setor", label: "Setor", required: true, options: ["Gabinete do Prefeito", "Fazenda · Tributação", "Saúde · UBS Centro", "Educação · EMEF Jardim", "Administração · Compras"] },
        { name: "status", label: "Status", required: true, options: ["Ativo", "Desligado"] },
      ]}
    />
  );
}
