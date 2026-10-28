import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Plus, Pencil, Search, X } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ramais")({
  head: () => ({
    meta: [
      { title: "Gestão de Ramais — SISTEL" },
      { name: "description", content: "Cadastro e vínculo de ramais SIP a aparelhos físicos e setores." },
      { property: "og:title", content: "Gestão de Ramais — SISTEL" },
      { property: "og:description", content: "Cadastro e vínculo de ramais SIP a aparelhos físicos e setores." },
    ],
  }),
  component: Ramais,
});

const data = [
  { n: "1001", setor: "Gabinete do Prefeito", dot: "02.01.04.122", virtual: false, aparelho: "Yealink T31P · 10.10.0.1", ok: true },
  { n: "1502", setor: "Fazenda · Tributação", dot: "05.01.04.123", virtual: false, aparelho: "Grandstream GXP1610 · 10.10.2.102", ok: false },
  { n: "2041", setor: "Saúde · UBS Centro", dot: "10.01.10.301", virtual: false, aparelho: "Yealink T31P · 10.12.4.41", ok: false },
  { n: "3110", setor: "Educação · EMEF Jardim", dot: "12.01.12.361", virtual: true, aparelho: "—", ok: false },
  { n: "4200", setor: "Administração · RH", dot: "04.01.04.122", virtual: true, aparelho: "—", ok: true },
  { n: "4305", setor: "Administração · Compras", dot: "04.02.04.122", virtual: false, aparelho: "Intelbras TIP 125 · 10.14.3.5", ok: true },
];

function Ramais() {
  const [open, setOpen] = useState(false);
  const [virtual, setVirtual] = useState(false);
  return (
    <AppShell>
      <PageHeader
        title="Gestão de Ramais"
        subtitle="Vínculo entre ramais lógicos (SIP) e aparelhos físicos do inventário"
        actions={<Btn onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Novo Ramal</Btn>}
      />
      <div className="card-surface overflow-hidden">
        <div className="border-b p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input className="field pl-9" placeholder="Buscar ramal ou setor..." />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60"><tr><Th>Ramal</Th><Th>Setor</Th><Th>Dotação</Th><Th>Tipo</Th><Th>Aparelho Vinculado</Th><Th>Status</Th><Th className="text-right">Ações</Th></tr></thead>
            <tbody className="divide-y">
              {data.map((r) => (
                <tr key={r.n} className="hover:bg-muted/40">
                  <Td className="font-mono font-semibold text-navy">{r.n}</Td>
                  <Td>{r.setor}</Td>
                  <Td className="font-mono text-xs">{r.dot}</Td>
                  <Td><Pill tone={r.virtual ? "info" : "neutral"}>{r.virtual ? "Virtual" : "Físico IP"}</Pill></Td>
                  <Td className="text-muted-foreground">{r.aparelho}</Td>
                  <Td><Pill tone={r.ok ? "success" : "danger"}>{r.ok ? "Ativo · 200 OK" : "Inativo"}</Pill></Td>
                  <Td className="text-right"><button className="rounded p-1.5 text-muted-foreground hover:bg-muted" aria-label="Editar"><Pencil className="h-4 w-4" /></button></Td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <div className="card-surface relative w-full max-w-lg">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">Cadastro de Ramal</h2>
              <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-muted" aria-label="Fechar"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2">
              <div><Label required>Número do Ramal</Label><input className="field font-mono" placeholder="Ex: 4310" /></div>
              <div><Label required>Senha SIP</Label><input type="password" className="field" placeholder="••••••••" /></div>
              <div><Label required>Setor</Label><select className="field"><option>Selecione...</option><option>Saúde · UBS Centro</option><option>Fazenda · Tributação</option></select></div>
              <div><Label required>Dotação Orçamentária</Label><select className="field"><option>Selecione...</option><option>04.01.04.122 · Administração Geral — Sec. de Administração</option><option>10.01.10.301 · Atenção Básica — Sec. de Saúde</option></select><p className="mt-1 text-xs text-muted-foreground">Define a finalidade e a secretaria responsável pelo custeio.</p></div>
              <div><Label required>Status</Label><select className="field"><option>Ativo</option><option>Inativo</option></select></div>
              <div><Label>Falhas Consecutivas</Label><input type="number" min={0} defaultValue={0} readOnly className="field bg-muted/40" /><p className="mt-1 text-xs text-muted-foreground">Atualizado pelo Motor de Rede.</p></div>
              <div className="col-span-full"><Label>Observações</Label><textarea className="field min-h-20" rows={3} /></div>
              <button
                type="button"
                onClick={() => setVirtual(!virtual)}
                className={cn("col-span-full flex items-center justify-between rounded-md border p-4 text-left transition-colors", virtual ? "border-primary bg-accent" : "bg-muted/40")}
              >
                <div>
                  <div className="text-sm font-semibold">É Ramal Virtual (Softphone/ZoiPer)?</div>
                  <div className="text-xs text-muted-foreground">Ramais virtuais não exigem aparelho físico vinculado</div>
                </div>
                <span className={cn("relative h-6 w-11 rounded-full transition-colors", virtual ? "bg-primary" : "bg-input")}>
                  <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-card shadow transition-all", virtual ? "left-5" : "left-0.5")} />
                </span>
              </button>
              {!virtual && (
                <div className="col-span-full">
                  <Label required>Aparelho Fixo Vinculado</Label>
                  <select className="field">
                    <option>Selecione por IP/MAC e Localização...</option>
                    <option>10.14.3.8 · 80:5E:C0:1A:22:F1 · Compras, Sala 3</option>
                    <option>10.12.4.60 · 00:0B:82:9C:11:A0 · UBS Centro, Recepção</option>
                  </select>
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Btn variant="outline" onClick={() => setOpen(false)}>Cancelar</Btn>
              <Btn onClick={() => setOpen(false)}>Salvar</Btn>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
