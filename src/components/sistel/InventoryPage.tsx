import { useState, type ReactNode } from "react";
import { Plus, Pencil, Search, X } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Td, Th } from "@/components/sistel/ui";
import { masks, type MaskName } from "@/lib/masks";

export type Field = {
  name: string;
  label: string;
  required?: boolean;
  mono?: boolean;
  placeholder?: string;
  options?: string[];
  full?: boolean;
  /** Input kind. "permissions" renders a visualizar/gerenciar matrix for each module in `options`. */
  type?: "text" | "textarea" | "date" | "datetime-local" | "number" | "password" | "email" | "url" | "tel" | "file" | "checkbox" | "permissions";
  hint?: string;
  /** Aplica máscara e limite de tamanho ao campo de texto. */
  mask?: MaskName;
};

function MaskedInput({ f, cls }: { f: Field; cls: string }) {
  const m = f.mask ? masks[f.mask] : undefined;
  const [value, setValue] = useState("");
  return (
    <input
      type={f.mask === "email" ? "email" : (f.type ?? "text")}
      className={cls}
      placeholder={f.placeholder}
      value={value}
      onChange={(e) => setValue(m ? m.format(e.target.value) : e.target.value)}
      {...(m
        ? { maxLength: m.maxLength, inputMode: m.inputMode, title: m.title, ...(m.pattern ? { pattern: m.pattern } : {}) }
        : {})}
    />
  );
}

function FieldInput({ f }: { f: Field }) {
  const cls = f.mono ? "field font-mono" : "field";
  if (f.options && f.type !== "permissions") {
    return (
      <select className="field">
        <option>Selecione...</option>
        {f.options.map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  }
  switch (f.type) {
    case "textarea":
      return <textarea className="field min-h-20" rows={3} placeholder={f.placeholder} />;
    case "checkbox":
      return (
        <label className="flex items-center gap-2 rounded-md border bg-muted/40 p-3 text-sm">
          <input type="checkbox" className="h-4 w-4" /> {f.placeholder ?? "Sim"}
        </label>
      );
    case "file":
      return <input type="file" accept="application/pdf" className="field file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm" />;
    case "permissions":
      return (
        <table className="w-full text-sm">
          <thead><tr><Th>Módulo</Th><Th className="text-center">Visualizar</Th><Th className="text-center">Gerenciar</Th></tr></thead>
          <tbody className="divide-y">
            {(f.options ?? []).map((m) => (
              <tr key={m}>
                <Td>{m}</Td>
                <Td className="text-center"><input type="checkbox" aria-label={`Visualizar ${m}`} /></Td>
                <Td className="text-center"><input type="checkbox" aria-label={`Gerenciar ${m}`} /></Td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    default:
      return <MaskedInput f={f} cls={cls} />;
  }
}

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
          <div className="card-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">{modalTitle}</h2>
              <button onClick={() => setOpen(false)} className="rounded p-1 hover:bg-muted" aria-label="Fechar"><X className="h-5 w-5" /></button>
            </div>
            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              {fields.map((f) => (
                <div key={f.name} className={f.full ? "col-span-full" : undefined}>
                  <Label required={f.required}>{f.label}</Label>
                  <FieldInput f={f} />
                  {f.hint && <p className="mt-1 text-xs text-muted-foreground">{f.hint}</p>}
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
