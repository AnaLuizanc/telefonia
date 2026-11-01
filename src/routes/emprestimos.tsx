import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertTriangle, Search, Smartphone, CreditCard, UploadCloud, FileCheck2, User } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader } from "@/components/sistel/ui";
import { cn } from "@/lib/utils";
import { buscarServidor, getEmprestimoOpcoes } from "@/server/queries";

export const Route = createFileRoute("/emprestimos")({
  head: () => ({
    meta: [
      { title: "Empréstimos e Devoluções — SISTEL" },
      { name: "description", content: "Registro de empréstimos de celulares e chips com termo de responsabilidade." },
      { property: "og:title", content: "Empréstimos e Devoluções — SISTEL" },
      { property: "og:description", content: "Registro de empréstimos de celulares e chips com termo de responsabilidade." },
    ],
  }),
  loader: () => getEmprestimoOpcoes(),
  component: Emprestimos,
});

function Section({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="card-surface p-6">
      <div className="mb-4 flex items-center gap-3">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-navy text-xs font-semibold text-primary-foreground">{n}</span>
        <h2 className="font-semibold text-navy">{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Emprestimos() {
  const { celulares, chips } = Route.useLoaderData();
  const buscar = useServerFn(buscarServidor);
  const [q, setQ] = useState("");
  const [servidor, setServidor] = useState<Awaited<ReturnType<typeof buscarServidor>>>(null);
  const [buscou, setBuscou] = useState(false);
  const [file, setFile] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  return (
    <AppShell>
      <PageHeader title="Registro de Empréstimo" subtitle="Cessão de celular móvel e/ou chip a servidor municipal" />
      <div className="grid gap-6">
        <Section n={1} title="Busca de Servidor">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input className="field pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="CPF ou Matrícula" />
            </div>
            <Btn variant="navy" onClick={async () => { setServidor(await buscar({ data: { q } })); setBuscou(true); }}>Buscar servidor</Btn>
          </div>
          {buscou && !servidor && <p className="mt-4 text-sm text-muted-foreground">Nenhum servidor encontrado para este CPF/matrícula.</p>}
          {servidor && (
            <>
              <div className="mt-4 flex items-center gap-4 rounded-md border bg-muted/40 p-4">
                <div className="grid h-12 w-12 place-items-center rounded-full bg-accent text-accent-foreground"><User className="h-6 w-6" /></div>
                <div className="grid flex-1 gap-1 text-sm sm:grid-cols-3">
                  <div><div className="text-xs text-muted-foreground">Nome</div><div className="font-medium">{servidor.nome}</div></div>
                  <div><div className="text-xs text-muted-foreground">E-mail</div><div className="font-medium">{servidor.email}</div></div>
                  <div><div className="text-xs text-muted-foreground">Setor</div><div className="font-medium">{servidor.setor}</div></div>
                </div>
              </div>
              {servidor.pendencia && (
                <div className="mt-4 flex gap-3 rounded-md border border-l-4 border-warning border-l-destructive bg-warning/15 p-4">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-destructive" />
                  <div className="text-sm">
                    <div className="font-semibold text-destructive">Bloqueio Automático</div>
                    <p className="mt-0.5 text-warning-foreground">
                      <strong>Atenção:</strong> Este servidor possui pendência de devolução ativa ({servidor.pendencia}). Regularize a devolução antes de registrar novo empréstimo.
                    </p>
                  </div>
                </div>
              )}
            </>
          )}
        </Section>

        <Section n={2} title="Seleção do Kit">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Celular Móvel Disponível</Label>
              <div className="relative">
                <Smartphone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select className="field pl-9"><option>Buscar por IMEI ou Modelo...</option>{celulares.map((o) => <option key={o}>{o}</option>)}</select>
              </div>
            </div>
            <div>
              <Label>Chip de Operadora Disponível</Label>
              <div className="relative">
                <CreditCard className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <select className="field pl-9"><option>Buscar por Número ou ICCID...</option>{chips.map((o) => <option key={o}>{o}</option>)}</select>
              </div>
            </div>
          </div>
        </Section>

        <Section n={3} title="Prazos e Conservação">
          <div className="grid gap-4 md:grid-cols-2">
            <div><Label required>Data de Entrega</Label><input type="date" className="field" /></div>
            <div><Label required>Devolução Prevista</Label><input type="date" className="field" /></div>
            <div><Label>Devolução do Celular</Label><input type="date" className="field" /><p className="mt-1 text-xs text-muted-foreground">Preencher no momento da devolução.</p></div>
            <div><Label>Devolução do Chip</Label><input type="date" className="field" /><p className="mt-1 text-xs text-muted-foreground">Permite devolução parcial.</p></div>
            <div><Label required>Conservação na Entrega</Label><select className="field"><option>Selecione...</option><option>Novo</option><option>Bom</option><option>Regular</option><option>Ruim</option></select></div>
            <div><Label>Conservação na Devolução</Label><select className="field"><option>Selecione...</option><option>Novo</option><option>Bom</option><option>Regular</option><option>Ruim</option></select></div>
            <div className="md:col-span-2"><Label>Observações</Label><textarea className="field min-h-20" rows={3} /></div>
          </div>
        </Section>

        <Section n={4} title="Respaldo Jurídico">
          <Label required>Termo de Responsabilidade Assinado (Memorando PDF)</Label>
          <label
            onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
            onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); setFile(e.dataTransfer.files[0]?.name ?? null); }}
            className={cn("flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed p-10 text-center transition-colors", drag ? "border-primary bg-accent" : "border-input bg-muted/30 hover:bg-muted/60")}
          >
            <input type="file" accept="application/pdf" className="hidden" onChange={(e) => setFile(e.target.files?.[0]?.name ?? null)} />
            {file ? (
              <><FileCheck2 className="h-10 w-10 text-success" /><div className="mt-2 font-medium">{file}</div><div className="text-xs text-muted-foreground">Clique para substituir</div></>
            ) : (
              <><UploadCloud className="h-10 w-10 text-primary" /><div className="mt-2 font-medium">Arraste o PDF aqui ou clique para selecionar</div><div className="text-xs text-muted-foreground">Somente PDF · máx. 10 MB</div></>
            )}
          </label>
        </Section>

        <div className="flex justify-end gap-2">
          <Btn variant="outline">Cancelar</Btn>
          <Btn disabled={!servidor || !!servidor.pendencia} {...(servidor?.pendencia ? { title: "Bloqueado por pendência de devolução" } : {})}>Registrar Empréstimo</Btn>
        </div>
      </div>
    </AppShell>
  );
}
