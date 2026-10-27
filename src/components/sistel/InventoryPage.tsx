import { useState, type ReactNode } from "react";
import { Plus, Pencil, Search, X } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Td, Th } from "@/components/sistel/ui";

export type Field = {
  name: string;
  label: string;
  required?: boolean;
  mono?: boolean;
  placeholder?: string;
  options?: string[];
  full?: boolean;
};

export type Column<T> = { header: string; className?: string; render: (row: T) => ReactNode };

type Props<T> = {
  title: string;
  subtitle: string;
  /** Omit for read-only pages (no create button, no edit column). */
  newLabel?: string;
  modalTitle?: string;
  searchPlaceholder: string;
  rows: T[];
  rowKey: (row: T) => string;
  searchText: (row: T) => string;
  columns: Column<T>[];
  fields?: Field[];
};

export function InventoryPage<T>({
  title, subtitle, newLabel, modalTitle, searchPlaceholder, rows, rowKey, searchText, columns, fields = [],
}: Props<T>) {
  const editable = !!newLabel;
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const filtered = rows.filter((r) => searchText(r).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <AppShell>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={editable ? <Btn onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> {newLabel}</Btn> : undefined}
      />
      <div className="card-surface overflow-hidden">
        <div className="border-b p-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input className="field pl-9" placeholder={searchPlaceholder} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                {columns.map((c) => <Th key={c.header} className={c.className ?? ""}>{c.header}</Th>)}
                {editable && <Th className="text-right">Ações</Th>}
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={rowKey(r)} className="hover:bg-muted/40">
                  {columns.map((c) => <Td key={c.header} className={c.className ?? ""}>{c.render(r)}</Td>)}
                  {editable && (
                    <Td className="text-right">
                      <button className="rounded p-1.5 text-muted-foreground hover:bg-muted" aria-label="Editar"><Pencil className="h-4 w-4" /></button>
                    </Td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><Td className="py-8 text-center text-muted-foreground" >Nenhum registro encontrado.</Td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editable && open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setOpen(false)} />
          <div className="card-surface relative w-full max-w-lg">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">{modalTitle}</h2>
              <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-muted" aria-label="Fechar"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 p-6 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.name} className={f.full ? "col-span-full" : undefined}>
                  <Label required={f.required ?? false}>{f.label}</Label>
                  {f.options ? (
                    <select className="field">
                      <option>Selecione...</option>
                      {f.options.map((o) => <option key={o}>{o}</option>)}
                    </select>
                  ) : (
                    <input className={f.mono ? "field font-mono" : "field"} placeholder={f.placeholder} />
                  )}
                </div>
              ))}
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
