import { useState, type ReactNode } from "react";
import { Plus, Pencil, Search, X, Eye } from "lucide-react";
import { AppShell } from "@/components/sistel/AppShell";
import { Btn, Label, PageHeader, Td, Th } from "@/components/sistel/ui";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { useSave } from "@/lib/use-save";
import { masks, type MaskName } from "@/lib/masks";
import { cn } from "@/lib/utils";

const centered = (h: string) => /^(estado|status|perfil|ação|exportar|total de ativos)$/i.test(h);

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
  /** Na edição o campo deixa de ser obrigatório (ex.: senha). */
  optionalOnEdit?: boolean;
  /** Dica exibida no lugar de hint durante a edição. */
  editHint?: string;
  disabledOnEdit?: boolean;
  disabled?: boolean;
  hideOnCreate?: boolean;
};

function MaskedInput({
  f,
  cls,
  value = "",
  onChange,
}: {
  f: Field;
  cls: string;
  value?: string;
  onChange?: (v: string) => void;
}) {
  const m = f.mask ? masks[f.mask] : undefined;
  return (
    <input
      name={f.name}
      required={f.required}
      type={f.mask === "email" ? "email" : (f.type ?? "text")}
      className={cls}
      placeholder={f.placeholder}
      value={value}
      onChange={(e) => {
        const val = m ? m.format(e.target.value) : e.target.value;
        onChange?.(val);
      }}
      {...(m
        ? { maxLength: m.maxLength, inputMode: m.inputMode, title: m.title, ...(m.pattern ? { pattern: m.pattern } : {}) }
        : {})}
    />
  );
}

function FieldInput({
  f,
  value,
  onChange,
}: {
  f: Field;
  value: any;
  onChange: (v: any) => void;
}) {
  const cls = f.mono ? "field font-mono" : "field";
  if (f.options && f.type !== "permissions") {
    return (
      <select
        name={f.name}
        required={f.required}
        disabled={f.disabled}
        className={cn("field", f.disabled && "cursor-not-allowed bg-muted opacity-70")}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      >
        <option value="">Selecione...</option>
        {(value && !f.options.includes(value) ? [value, ...f.options] : f.options).map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    );
  }
  switch (f.type) {
    case "textarea":
      return (
        <textarea
          name={f.name}
          required={f.required}
          className="field min-h-20"
          rows={3}
          placeholder={f.placeholder}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "checkbox":
      return (
        <label className="flex items-center gap-2 rounded-md border bg-muted/40 p-3 text-sm">
          <input
            name={f.name}
            type="checkbox"
            className="h-4 w-4"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />{" "}
          {f.placeholder ?? "Sim"}
        </label>
      );
    case "file":
      return (
        <input
          name={f.name}
          type="file"
          accept="application/pdf"
          className="field file:mr-3 file:rounded file:border-0 file:bg-muted file:px-3 file:py-1 file:text-sm"
        />
      );
    case "permissions":
      return (
        <table className="w-full text-sm">
          <thead>
            <tr>
              <Th>Módulo</Th>
              <Th className="text-center">Visualizar</Th>
              <Th className="text-center">Gerenciar</Th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {(f.options ?? []).map((m) => (
              <tr key={m}>
                <Td>{m}</Td>
                <Td className="text-center">
                  <input type="checkbox" aria-label={`Visualizar ${m}`} />
                </Td>
                <Td className="text-center">
                  <input type="checkbox" aria-label={`Gerenciar ${m}`} />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      );
    default:
      return <MaskedInput f={f} cls={cls} value={value ?? ""} onChange={onChange} />;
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
  onSave?: (data: Record<string, any>, isEdit?: boolean, originalRow?: T) => Promise<unknown>;
  mapRowToForm?: (row: T) => Record<string, any>;
  /** Define por linha se o botão Editar aparece (padrão: sempre). */
  canEditRow?: (row: T) => boolean;
  /** Conteúdo extra renderizado abaixo da tabela. */
  footer?: ReactNode;
  /** Botões extras na coluna de ações de cada linha. */
  rowActions?: (row: T) => ReactNode;
  /** Conteúdo extra dentro do modal de cadastro/edição. */
  formExtra?: (ctx: {
    isEdit: boolean;
    row: T | null;
    formData: Record<string, any>;
    setField: (name: string, value: any) => void;
  }) => ReactNode;
  /** Conteúdo renderizado entre o PageHeader e a tabela (ex.: abas de navegação). */
  headerExtra?: ReactNode;
};

export function InventoryPage<T>({
  title,
  subtitle,
  newLabel,
  modalTitle,
  searchPlaceholder,
  rows,
  rowKey,
  searchText,
  columns,
  fields = [],
  onSave,
  mapRowToForm,
  canEditRow,
  footer,
  rowActions,
  formExtra,
  headerExtra,
}: Props<T>) {
  const editable = !!newLabel;
  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingRow, setViewingRow] = useState<T | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editingRow, setEditingRow] = useState<T | null>(null);
  const [q, setQ] = useState("");
  const [formData, setFormData] = useState<Record<string, any>>({});
  const { saving, run } = useSave();

  const filtered = rows.filter((r) => searchText(r).toLowerCase().includes(q.trim().toLowerCase()));

  const handleView = (row: T) => {
    setViewingRow(row);
    if (mapRowToForm) {
      setFormData(mapRowToForm(row));
    } else {
      const initial: Record<string, any> = {};
      fields.forEach((f) => {
        initial[f.name] = (row as any)[f.name] ?? "";
      });
      setFormData(initial);
    }
    setViewOpen(true);
  };

  const handleCreate = () => {
    setIsEdit(false);
    setEditingRow(null);
    const initial: Record<string, any> = {};
    fields.forEach((f) => {
      if (f.type === "checkbox") initial[f.name] = false;
      else initial[f.name] = "";
    });
    setFormData(initial);
    setOpen(true);
  };

  const handleEdit = (row: T) => {
    setIsEdit(true);
    setEditingRow(row);
    if (mapRowToForm) {
      setFormData(mapRowToForm(row));
    } else {
      const initial: Record<string, any> = {};
      fields.forEach((f) => {
        initial[f.name] = (row as any)[f.name] ?? "";
      });
      setFormData(initial);
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onSave) {
      setOpen(false);
      return;
    }

    const success = await run(async () => {
      await onSave(formData, isEdit, editingRow ?? undefined);
    }, isEdit ? "Registro atualizado com sucesso!" : "Registro salvo com sucesso!");

    if (success) {
      setOpen(false);
    }
  };

  return (
    <AppShell>
      <LoadingOverlay show={saving} label={isEdit ? "Atualizando registro..." : "Salvando registro..."} />
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={editable ? <Btn onClick={handleCreate}><Plus className="h-4 w-4" /> {newLabel}</Btn> : undefined}
      />
      {headerExtra}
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
                {columns.map((c) => <Th key={c.header} className={cn(c.className ?? "", centered(c.header) && "text-center")}>{c.header}</Th>)}
                <Th className="text-center">Ações</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={rowKey(r)} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  {columns.map((c) => <Td key={c.header} className={cn(c.className ?? "", centered(c.header) && "text-center")}>{c.render(r)}</Td>)}
                  <Td className="text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => handleView(r)}
                        className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                        aria-label="Visualizar"
                        title="Visualizar detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {rowActions?.(r)}
                      {editable && (!canEditRow || canEditRow(r)) && (
                        <button
                          onClick={() => handleEdit(r)}
                          className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                          aria-label="Editar"
                          title="Editar registro"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><Td className="py-8 text-center text-muted-foreground">Nenhum registro encontrado.</Td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      {footer}

      {editable && open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => !saving && setOpen(false)} />
          <form onSubmit={handleSubmit} className="card-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">
                {isEdit ? `Editar ${modalTitle?.replace(/^Cadastro de\s+/i, "") || "Registro"}` : modalTitle}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-muted disabled:opacity-50"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              {fields
                .filter((fo) => isEdit || !fo.hideOnCreate)
                .map((fo) => {
                  const f = isEdit
                    ? {
                        ...fo,
                        required: fo.optionalOnEdit ? false : fo.required,
                        disabled: fo.disabledOnEdit ? true : fo.disabled,
                        hint: fo.disabledOnEdit || fo.optionalOnEdit ? (fo.editHint ?? fo.hint) : fo.hint,
                      }
                    : fo;
                  return (
                    <div key={f.name} className={f.full ? "col-span-full" : undefined}>
                      <Label required={f.required}>{f.label}</Label>
                      <FieldInput
                        f={f}
                        value={formData[f.name]}
                        onChange={(val) => setFormData((prev) => ({ ...prev, [f.name]: val }))}
                      />
                      {f.hint && <p className="mt-1 text-xs text-muted-foreground">{f.hint}</p>}
                    </div>
                  );
                })}
              {formExtra?.({ isEdit, row: editingRow, formData, setField: (name, value) => setFormData((prev) => ({ ...prev, [name]: value })) })}
            </div>
            <div className="flex justify-end gap-2 border-t px-6 py-4">
              <Btn type="button" variant="outline" disabled={saving} onClick={() => setOpen(false)}>
                Cancelar
              </Btn>
              <Btn type="submit" disabled={saving}>
                {isEdit ? "Atualizar" : "Salvar"}
              </Btn>
            </div>
          </form>
        </div>
      )}

      {viewOpen && viewingRow && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setViewOpen(false)} />
          <div className="card-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-navy">
                  Visualizar {modalTitle?.replace(/^Cadastro de\s+/i, "") || "Registro"}
                </h2>
                <p className="text-xs text-muted-foreground">Detalhes completos do registro cadastrado.</p>
              </div>
              <button
                type="button"
                onClick={() => setViewOpen(false)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              {fields.length > 0 ? (
                fields.map((f) => {
                  const val = formData[f.name];
                  let displayVal: ReactNode = "—";
                  if (val !== undefined && val !== null && val !== "") {
                    if (f.type === "checkbox") {
                      displayVal = val ? "Sim" : "Não";
                    } else if (f.type === "permissions") {
                      displayVal = (
                        <span className="text-xs text-muted-foreground italic">Permissões padrão configuradas</span>
                      );
                    } else {
                      displayVal = String(val);
                    }
                  }
                  return (
                    <div
                      key={f.name}
                      className={f.full || f.type === "textarea" ? "col-span-full rounded-md border bg-muted/20 p-3" : "rounded-md border bg-muted/20 p-3"}
                    >
                      <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {f.label}
                      </span>
                      <div className={`mt-1 text-sm font-medium text-foreground ${f.mono ? "font-mono" : ""}`}>
                        {displayVal}
                      </div>
                    </div>
                  );
                })
              ) : (
                columns.map((c) => (
                  <div key={c.header} className="rounded-md border bg-muted/20 p-3">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      {c.header}
                    </span>
                    <div className="mt-1 text-sm font-medium text-foreground">
                      {c.render(viewingRow)}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="flex justify-between items-center border-t px-6 py-4">
              {editable && (
                <Btn
                  type="button"
                  variant="outline"
                  onClick={() => {
                    const row = viewingRow;
                    setViewOpen(false);
                    if (row) handleEdit(row);
                  }}
                >
                  <Pencil className="h-4 w-4" /> Editar Registro
                </Btn>
              )}
              <div className="ml-auto">
                <Btn type="button" onClick={() => setViewOpen(false)}>
                  Fechar
                </Btn>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}