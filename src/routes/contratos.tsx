import { createFileRoute, useRouter } from "@tanstack/react-router";
import { FileText, Paperclip, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import Swal from "sweetalert2";
import { InventoryPage } from "@/components/sistel/InventoryPage";
import { Pill } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import {
  MAX_ANEXO_BYTES,
  calcularSituacaoContrato,
  formatFileSize,
} from "@/lib/domain";
import { getContratos } from "@/server/queries";
import {
  criarContrato,
  editarContrato,
  excluirContrato,
  removerAnexo,
} from "@/server/mutations";

export const Route = createFileRoute("/contratos")({
  head: () => ({
    meta: [
      { title: "Contratos de Telefonia" },
      { name: "description", content: "Gestão de contratos de telefonia fixa, móvel, vigências e anexos." },
      { property: "og:title", content: "Contratos de Telefonia" },
      { property: "og:description", content: "Gestão de contratos de telefonia fixa, móvel, vigências e anexos." },
    ],
  }),
  loader: () => getContratos(),
  component: Contratos,
});

function Contratos() {
  const { rows, fornecedores } = Route.useLoaderData();
  const { usuario, pode } = useAuth();
  const router = useRouter();
  const canManage = pode("CONTRATOS", "GERENCIAR");

  const handleRemoverAnexo = async (anexoId: number, nome: string) => {
    const res = await Swal.fire({
      icon: "warning",
      title: "Remover anexo?",
      text: `O documento "${nome}" será desvinculado do contrato.`,
      showCancelButton: true,
      confirmButtonText: "Remover",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
    });
    if (!res.isConfirmed) return;
    try {
      await removerAnexo({ data: { id: anexoId, atorLogin: usuario.login } });
      toast.success("Anexo removido");
      await router.invalidate();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao remover anexo");
    }
  };

  return (
    <InventoryPage
      modulo="CONTRATOS"
      title="Contratos de Telefonia"
      subtitle="Gestão de vigências, SLA, cota de aparelhos fixos e documentos anexados (1:N)"
      newLabel="Novo Contrato"
      modalTitle="Cadastro de Contrato"
      searchPlaceholder="Buscar por código, fornecedor ou objeto..."
      rows={rows}
      rowKey={(r) => String(r.id)}
      searchText={(r) => `${r.codigo} ${r.fornecedor} ${r.objeto} ${r.metricasSla}`}
      getAudit={(r) => r.audit}
      deleteConfirmLabel={(r) => `${r.codigo} (${r.objeto})`}
      defaultFormData={{ ativo: "true", quantidadeAparelhosFixos: "0", novosAnexos: [] }}
      mapRowToForm={(r) => ({
        fornecedorNome: r.fornecedor,
        objetoContrato: r.objeto,
        valorMensal: r.valorMensalRaw,
        quantidadeAparelhosFixos: String(r.quantidadeAparelhosFixos),
        dataInicioVigencia: r.dataInicioVigencia,
        dataFimVigencia: r.dataFimVigencia,
        metricasSla: r.metricasSla,
        ativo: r.ativo ? "true" : "false",
        novosAnexos: [],
      })}
      onSave={async (d, isEdit, row) => {
        const novosAnexos = Array.isArray(d.novosAnexos)
          ? (d.novosAnexos as { nome: string; tamanho: number }[])
          : [];
        const payload = {
          fornecedorNome: String(d.fornecedorNome ?? ""),
          objetoContrato: String(d.objetoContrato ?? ""),
          valorMensal: String(d.valorMensal ?? "0"),
          quantidadeAparelhosFixos: Number(d.quantidadeAparelhosFixos ?? 0),
          dataInicioVigencia: String(d.dataInicioVigencia ?? ""),
          dataFimVigencia: String(d.dataFimVigencia ?? ""),
          metricasSla: d.metricasSla ? String(d.metricasSla) : undefined,
          ativo: String(d.ativo ?? "true") === "true",
          novosAnexos: novosAnexos.length > 0 ? novosAnexos : undefined,
          atorLogin: usuario.login,
        };
        if (isEdit && row) {
          return editarContrato({ data: { id: row.id, ...payload } });
        }
        return criarContrato({ data: payload });
      }}
      onDelete={(r) => excluirContrato({ data: { id: r.id, atorLogin: usuario.login } })}
      columns={[
        { header: "Código", className: "font-mono text-xs font-semibold text-navy whitespace-nowrap", render: (r) => r.codigo },
        { header: "Fornecedor", render: (r) => <span className="font-medium text-navy">{r.fornecedor}</span> },
        { header: "Objeto", render: (r) => <span className="line-clamp-2 max-w-xs text-xs">{r.objeto}</span> },
        { header: "Valor Mensal", className: "font-mono text-xs whitespace-nowrap", render: (r) => r.valor },
        { header: "Cota Fixos", className: "text-center font-mono text-xs", render: (r) => r.quantidadeAparelhosFixos },
        {
          header: "Vigência",
          className: "text-xs whitespace-nowrap",
          render: (r) => `${r.inicioFmt} a ${r.fimFmt}`,
        },
        {
          header: "Anexos",
          className: "text-center",
          render: (r) => (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-navy">
              <Paperclip className="h-3 w-3" /> {r.anexos.length}
            </span>
          ),
        },
        {
          header: "Situação",
          render: (r) => {
            const sit = calcularSituacaoContrato(r.ativo, r.dataInicioVigencia, r.dataFimVigencia);
            return <Pill tone={sit.tone}>{sit.label}</Pill>;
          },
        },
      ]}
      fields={[
        { name: "fornecedorNome", label: "Fornecedor", required: true, options: fornecedores },
        {
          name: "ativo",
          label: "Status Cadastral",
          required: true,
          options: [
            { value: "true", label: "Ativo" },
            { value: "false", label: "Inativo" },
          ],
        },
        { name: "objetoContrato", label: "Objeto do Contrato", required: true, full: true, maxLength: 200, placeholder: "Ex: Locação de 120 aparelhos IP e tronco SIP" },
        { name: "valorMensal", label: "Valor Mensal (R$)", required: true, type: "number", step: "0.01", min: 0.01, placeholder: "12500.00" },
        {
          name: "quantidadeAparelhosFixos",
          label: "Qtd. Aparelhos Fixos Contratados",
          required: true,
          type: "number",
          min: 0,
          step: 1,
          placeholder: "0",
          hint: "Informe 0 se o contrato for exclusivo de telefonia móvel/chips.",
        },
        { name: "dataInicioVigencia", label: "Início da Vigência", required: true, type: "date" },
        { name: "dataFimVigencia", label: "Fim da Vigência", required: true, type: "date" },
        {
          name: "metricasSla",
          label: "Métricas de SLA / Cláusulas de Glosa",
          type: "textarea",
          full: true,
          placeholder: "Ex: Disponibilidade 99,5% · Glosa proporcional após 24h indisponível.",
        },
      ]}
      formExtra={({ isEdit, row, formData, setField }) => {
        const pendentes = (Array.isArray(formData.novosAnexos) ? formData.novosAnexos : []) as {
          nome: string;
          tamanho: number;
        }[];
        const existentes = isEdit && row ? row.anexos : [];

        return (
          <div className="col-span-full space-y-3 rounded-md border bg-muted/20 p-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-navy">Anexos do Contrato (1:N · PDF)</h3>
                <p className="text-xs text-muted-foreground">
                  Anexe o contrato principal, termos aditivos e apostilamentos (máx. {formatFileSize(MAX_ANEXO_BYTES)} por arquivo).
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-primary bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary hover:text-white">
                <UploadCloud className="h-3.5 w-3.5" /> Adicionar PDF
                <input
                  type="file"
                  accept="application/pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const files = Array.from(e.target.files ?? []);
                    if (!files.length) return;
                    const validos: { nome: string; tamanho: number }[] = [];
                    for (const f of files) {
                      if (f.size > MAX_ANEXO_BYTES) {
                        toast.error(`"${f.name}" excede o limite de ${formatFileSize(MAX_ANEXO_BYTES)}.`);
                        continue;
                      }
                      validos.push({ nome: f.name, tamanho: f.size });
                    }
                    if (validos.length) {
                      setField("novosAnexos", [...pendentes, ...validos]);
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {existentes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Documentos já salvos ({existentes.length})
                </div>
                {existentes.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between rounded border bg-card px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-primary" />
                      <div>
                        <div className="font-medium text-navy">{a.nome}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {formatFileSize(a.tamanho)} · Enviado em {a.criadoEm}
                        </div>
                      </div>
                    </div>
                    {canManage && (
                      <button
                        type="button"
                        onClick={() => handleRemoverAnexo(a.id, a.nome)}
                        className="rounded p-1 text-destructive hover:bg-destructive/10"
                        title="Remover anexo"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {pendentes.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                  Novos anexos a enviar ao salvar ({pendentes.length})
                </div>
                {pendentes.map((p, idx) => (
                  <div
                    key={`${p.nome}-${idx}`}
                    className="flex items-center justify-between rounded border border-primary/30 bg-primary/5 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <Paperclip className="h-3.5 w-3.5 text-primary" />
                      <span className="font-medium text-navy">{p.nome}</span>
                      <span className="text-muted-foreground">({formatFileSize(p.tamanho)})</span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          "novosAnexos",
                          pendentes.filter((_, i) => i !== idx),
                        )
                      }
                      className="rounded p-1 text-destructive hover:bg-destructive/10"
                      title="Cancelar anexo"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {existentes.length === 0 && pendentes.length === 0 && (
              <div className="rounded border border-dashed py-3 text-center text-xs text-muted-foreground">
                Nenhum documento anexado até o momento.
              </div>
            )}
          </div>
        );
      }}
      viewExtra={(r) => (
        <div className="col-span-full rounded-md border bg-muted/20 p-3">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Anexos do Contrato ({r.anexos.length})
            </span>
            <Pill tone={calcularSituacaoContrato(r.ativo, r.dataInicioVigencia, r.dataFimVigencia).tone}>
              {calcularSituacaoContrato(r.ativo, r.dataInicioVigencia, r.dataFimVigencia).label}
            </Pill>
          </div>
          {r.anexos.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nenhum anexo registrado para este contrato.</p>
          ) : (
            <div className="space-y-1.5">
              {r.anexos.map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded border bg-card px-3 py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    <div>
                      <div className="font-medium text-navy">{a.nome}</div>
                      <div className="font-mono text-[11px] text-muted-foreground">{a.caminhoAnexo}</div>
                    </div>
                  </div>
                  <div className="text-right text-[11px] text-muted-foreground">
                    <div>{formatFileSize(a.tamanho)}</div>
                    <div>{a.criadoEm}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    />
  );
}
