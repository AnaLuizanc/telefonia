import { createFileRoute } from "@tanstack/react-router";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import {
  STATUS_CONSERVACAO_OPCOES,
  STATUS_OPERACIONAL_OPCOES,
  TECNOLOGIAS_APARELHO_FIXO,
  labelStatusConservacao,
  labelStatusOperacional,
  labelTecnologia,
  toneStatusOperacional,
} from "@/lib/domain";
import { getAparelhos } from "@/server/queries";
import { criarAparelho, editarAparelho, excluirAparelho } from "@/server/mutations";

export const Route = createFileRoute("/aparelhos")({
  head: () => ({
    meta: [
      { title: "Aparelhos Fixos" },
      { name: "description", content: "Inventário de telefones fixos (SIP, Analógicos, Digitais, HFA e Softphones)." },
      { property: "og:title", content: "Aparelhos Fixos" },
      { property: "og:description", content: "Inventário de telefones fixos (SIP, Analógicos, Digitais, HFA e Softphones)." },
    ],
  }),
  loader: () => getAparelhos(),
  component: Aparelhos,
});

function Aparelhos() {
  const { rows, fornecedores, contratos, marcas } = Route.useLoaderData();
  const { usuario } = useAuth();

  return (
    <InventoryPage
      modulo="APARELHOS_FIXOS"
      title="Aparelhos Fixos"
      subtitle="Inventário de aparelhos telefônicos fixos vinculados a marcas, fornecedores e contratos"
      newLabel="Novo Aparelho"
      modalTitle="Cadastro de Aparelho Fixo"
      searchPlaceholder="Buscar por marca, modelo, IP, localização ou fornecedor..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) =>
        `${r.marca} ${r.modelo} ${r.fornecedor} ${r.ip} ${r.local} ${r.tecnologia} ${r.contratoLabel}`
      }
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `${r.modeloCompleto} (${r.local})`}
      defaultFormData={{
        tecnologia: "SIP",
        statusConservacao: "BOM",
        statusOperacional: "DISPONIVEL",
      }}
      mapRowToForm={(r) => ({
        fornecedorNome: r.fornecedor,
        contratoObjeto: r.contratoOption,
        marcaNome: r.marca,
        modelo: r.modelo,
        tecnologia: r.tecnologia,
        enderecoIp: r.ipRaw,
        localizacao: r.local,
        statusConservacao: r.statusConservacao,
        statusOperacional: r.statusOperacional,
        observacoes: r.observacoes,
      })}
      onSave={async (d, isEdit, row) => {
        const payload = {
          fornecedorNome: String(d.fornecedorNome ?? ""),
          contratoObjeto: d.contratoObjeto ? String(d.contratoObjeto) : undefined,
          marcaNome: String(d.marcaNome ?? ""),
          modelo: String(d.modelo ?? ""),
          tecnologia: String(d.tecnologia ?? "SIP") as "A" | "APP" | "DIGITAL" | "HFA" | "R" | "SIP" | "V",
          enderecoIp: d.enderecoIp ? String(d.enderecoIp) : undefined,
          localizacao: String(d.localizacao ?? ""),
          statusConservacao: String(d.statusConservacao ?? "BOM") as "OTIMO" | "BOM" | "REGULAR" | "RUIM" | "PESSIMO",
          statusOperacional: String(d.statusOperacional ?? "DISPONIVEL") as
            | "DISPONIVEL"
            | "EM_USO"
            | "EM_MANUTENCAO"
            | "COM_DEFEITO",
          observacoes: d.observacoes ? String(d.observacoes) : undefined,
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarAparelho({ data: { id: row.id, ...payload } });
        }
        return criarAparelho({ data: payload });
      }}
      onDelete={(r) => excluirAparelho({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        {
          header: "Marca / Modelo",
          render: (r) => (
            <div>
              <div className="font-medium text-navy">{r.modeloCompleto}</div>
              <div className="text-xs text-muted-foreground">{r.fornecedor}</div>
            </div>
          ),
        },
        {
          header: "Tecnologia",
          render: (r) => <Pill tone="info">{labelTecnologia(r.tecnologia)}</Pill>,
        },
        { header: "Endereço IP", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.ip },
        { header: "Localização", className: "text-xs", render: (r) => r.local },
        { header: "Contrato", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.contratoLabel },
        { header: "Conservação", className: "text-xs", render: (r) => labelStatusConservacao(r.statusConservacao) },
        {
          header: "Operacional",
          render: (r) => (
            <Pill tone={toneStatusOperacional(r.statusOperacional)}>
              {labelStatusOperacional(r.statusOperacional)}
            </Pill>
          ),
        },
      ]}
      fields={[
        { name: "fornecedorNome", label: "Fornecedor", required: true, options: fornecedores },
        {
          name: "contratoObjeto",
          label: "Contrato Vinculado (opcional)",
          options: contratos,
          hint: "Opcional para aparelhos próprios da prefeitura.",
        },
        {
          name: "marcaNome",
          label: "Marca (Aparelho Fixo)",
          required: true,
          options: marcas,
          hint: "Gerencie marcas em Cadastros → Marcas.",
        },
        { name: "modelo", label: "Modelo", required: true, maxLength: 60, placeholder: "Ex: TIP 125i, T21P E2" },
        { name: "tecnologia", label: "Tecnologia", required: true, options: TECNOLOGIAS_APARELHO_FIXO },
        {
          name: "enderecoIp",
          label: "Endereço IP (opcional)",
          mono: true,
          maxLength: 45,
          placeholder: "10.10.2.15",
          hint: "Opcional para aparelhos analógicos (A) ou digitais sem interface IP.",
        },
        {
          name: "localizacao",
          label: "Localização Física",
          required: true,
          full: true,
          maxLength: 150,
          placeholder: "Ex: Prédio Sede · 2º andar · Sala 204",
        },
        { name: "statusConservacao", label: "Estado de Conservação", required: true, options: STATUS_CONSERVACAO_OPCOES },
        { name: "statusOperacional", label: "Status Operacional", required: true, options: STATUS_OPERACIONAL_OPCOES },
        { name: "observacoes", label: "Observações", type: "textarea", full: true },
      ]}
    />
  );
}
