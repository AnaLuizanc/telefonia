import { useState, type ReactNode } from "react";
import { Plus, Search, Pencil, X, Eye, Trash2, History } from "lucide-react";
import Swal from "sweetalert2";
import { AppShell } from "./AppShell";
import { LoadingOverlay } from "./LoadingOverlay";
import { Btn, Label, PageHeader, Td, Th } from "./ui";
import { cn } from "@/lib/utils";
import { masks, type MaskName } from "@/lib/masks";
import { useSave } from "@/lib/use-save";
import { useAuth } from "@/lib/auth";
import type { Modulo } from "@/lib/domain";
import type { AuditMeta } from "@/server/queries";

export type SelectOption = string | { value: string; label: string };

export type Field = {
  name: string;
  label: string;
  required?: boolean | undefined;
  type?: string;
  placeholder?: string;
  options?: SelectOption[];
  full?: boolean;
  mono?: boolean;
  hint?: string | undefined;
  mask?: MaskName;
  disabled?: boolean | undefined;
  disabledOnEdit?: boolean;
  optionalOnEdit?: boolean;
  hideOnCreate?: boolean;
  editHint?: string;
  min?: number | string;
  max?: number | string;
  step?: number | string;
  maxLength?: number;
};

function MaskedInput({
  f,
  cls,
  value,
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
      disabled={f.disabled}
      type={f.mask === "email" ? "email" : (f.type ?? "text")}
      className={cn(cls, f.disabled && "cursor-not-allowed bg-muted opacity-70")}
      placeholder={f.placeholder}
      value={value}
      min={f.min}
      max={f.max}
      step={f.step}
      maxLength={f.maxLength ?? m?.maxLength}
      onChange={(e) => {
        const val = m ? m.format(e.target.value) : e.target.value;
        onChange?.(val);
      }}
      {...(m
        ? {
            inputMode: m.inputMode,
            title: m.title,
            ...(m.pattern ? { pattern: m.pattern } : {}),
          }
        : {})}
    />
  );
}

function normalizeOptions(options: SelectOption[]): { value: string; label: string }[] {
  return options.map((o) => (typeof o === "string" ? { value: o, label: o } : o));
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
  if (f.options) {
    const opts = normalizeOptions(f.options);
    const hasCurrent = value && !opts.some((o) => o.value === String(value));
    const list = hasCurrent ? [{ value: String(value), label: String(value) }, ...opts] : opts;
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
        {list.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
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
          disabled={f.disabled}
          className="field min-h-20"
          rows={3}
          placeholder={f.placeholder}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
        />
      );
    case "checkbox":
      return (
        <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/40 p-3 text-sm">
          <input
            name={f.name}
            type="checkbox"
            disabled={f.disabled}
            className="h-4 w-4"
            checked={!!value}
            onChange={(e) => onChange(e.target.checked)}
          />
          <span>{f.placeholder ?? "Sim"}</span>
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
    default:
      return <MaskedInput f={f} cls={cls} value={value ?? ""} onChange={onChange} />;
  }
}

export type Column<T> = { header: string; className?: string; render: (row: T) => ReactNode };

type Props<T> = {
  modulo?: Modulo;
  title: string;
  subtitle: string;
  newLabel?: string;
  modalTitle?: string;
  searchPlaceholder: string;
  rows: T[];
  rowKey: (row: T) => string;
  searchText: (row: T) => string;
  columns: Column<T>[];
  fields?: Field[];
  defaultFormData?: Record<string, any>;
  onSave?: (data: any, isEdit?: boolean, originalRow?: T) => Promise<unknown>;
  onDelete?: (row: T) => Promise<unknown>;
  deleteConfirmLabel?: (row: T) => string;
  mapRowToForm?: (row: T) => Record<string, any>;
  getAudit?: (row: T) => AuditMeta | undefined;
  canEditRow?: (row: T) => boolean;
  canDeleteRow?: (row: T) => boolean;
  footer?: ReactNode;
  rowActions?: (row: T) => ReactNode;
  formExtra?: (ctx: {
    isEdit: boolean;
    row: T | null;
    formData: any;
    setField: (name: string, value: any) => void;
  }) => ReactNode;
  viewExtra?: (row: T) => ReactNode;
  headerExtra?: ReactNode;
  toolbarExtra?: ReactNode;
};

export function InventoryPage<T>({
  modulo,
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
  defaultFormData,
  onSave,
  onDelete,
  deleteConfirmLabel,
  mapRowToForm,
  getAudit,
  canEditRow,
  canDeleteRow,
  footer,
  rowActions,
  formExtra,
  viewExtra,
  headerExtra,
  toolbarExtra,
}: Props<T>) {
  const { pode } = useAuth();
  const canManage = !!newLabel && (!modulo || pode(modulo, "GERENCIAR"));
  const canDelete = !!onDelete && (!modulo || pode(modulo, "EXCLUIR"));

  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [viewingRow, setViewingRow] = useState<T | null>(null);
  const [isEdit, setIsEdit] = useState(false);
  const [editingRow, setEditingRow] = useState<T | null>(null);
  const [q, setQ] = useState("");
  const [formData, setFormData] = useState<Record<string, any>>({});
  const { saving, run } = useSave();

  const filtered = rows.filter((r) => searchText(r).toLowerCase().includes(q.toLowerCase()));

  const handleCreate = () => {
    setIsEdit(false);
    setEditingRow(null);
    setFormData(defaultFormData ? { ...defaultFormData } : {});
    setOpen(true);
  };

  const handleEdit = (row: T) => {
    setIsEdit(true);
    setEditingRow(row);
    setFormData(mapRowToForm ? mapRowToForm(row) : {});
    setOpen(true);
  };

  const handleView = (row: T) => {
    setViewingRow(row);
    setFormData(mapRowToForm ? mapRowToForm(row) : {});
    setViewOpen(true);
  };

  const handleDelete = async (row: T) => {
    if (!onDelete) return;
    const alvo = deleteConfirmLabel ? deleteConfirmLabel(row) : "este registro";
    const { isConfirmed } = await Swal.fire({
      title: "Confirmar exclusão?",
      text: `Deseja realmente excluir ${alvo}? Esta ação será registrada na auditoria.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Excluir",
      cancelButtonText: "Cancelar",
      confirmButtonColor: "#dc2626",
      reverseButtons: true,
    });
    if (!isConfirmed) return;
    await run(() => onDelete(row), "Registro excluído com sucesso!");
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!onSave) {
      setOpen(false);
      return;
    }
    const ok = await run(
      () => onSave(formData, isEdit, editingRow ?? undefined),
      isEdit ? "Registro atualizado com sucesso!" : "Registro salvo com sucesso!",
    );
    if (ok) setOpen(false);
  };

  const formatViewValue = (f: Field, val: any): ReactNode => {
    if (val === undefined || val === null || val === "") return "—";
    if (f.type === "checkbox") return val ? "Sim" : "Não";
    if (f.type === "password") return "•••••••• (sigiloso)";
    if (f.options) {
      const found = normalizeOptions(f.options).find((o) => o.value === String(val));
      if (found) return found.label;
    }
    return String(val);
  };

  const auditMeta = viewingRow ? getAudit?.(viewingRow) : undefined;

  return (
    <AppShell>
      <LoadingOverlay show={saving} label="Processando..." />
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          canManage ? (
            <Btn onClick={handleCreate}>
              <Plus className="h-4 w-4" /> {newLabel}
            </Btn>
          ) : undefined
        }
      />

      {headerExtra}

      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="relative max-w-sm flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field pl-9"
              placeholder={searchPlaceholder}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          {toolbarExtra}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                {columns.map((c) => (
                  <Th key={c.header} className={c.className}>
                    {c.header}
                  </Th>
                ))}
                <Th className="text-center">Ações</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={rowKey(r)} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  {columns.map((c) => (
                    <Td key={c.header} className={c.className}>
                      {c.render(r)}
                    </Td>
                  ))}
                  <Td className="text-center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleView(r)}
                        className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                        aria-label="Visualizar"
                        title="Visualizar detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {rowActions?.(r)}
                      {canManage && (!canEditRow || canEditRow(r)) && (
                        <button
                          type="button"
                          onClick={() => handleEdit(r)}
                          className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-primary-foreground"
                          aria-label="Editar"
                          title="Editar registro"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      {canDelete && (!canDeleteRow || canDeleteRow(r)) && (
                        <button
                          type="button"
                          onClick={() => handleDelete(r)}
                          className="rounded-md border border-destructive/40 bg-destructive/10 p-2 text-destructive shadow-sm hover:bg-destructive hover:text-white"
                          aria-label="Excluir"
                          title="Excluir registro"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <Td className="py-8 text-center text-muted-foreground" colSpan={columns.length + 1}>
                    Nenhum registro encontrado.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {footer}

      {canManage && open && (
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
              {formExtra?.({
                isEdit,
                row: editingRow,
                formData,
                setField: (name, value) => setFormData((prev) => ({ ...prev, [name]: value })),
              })}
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
              {fields.length > 0
                ? fields
                    .filter((f) => f.type !== "file" && f.type !== "password")
                    .map((f) => (
                      <div
                        key={f.name}
                        className={
                          f.full || f.type === "textarea"
                            ? "col-span-full rounded-md border bg-muted/20 p-3"
                            : "rounded-md border bg-muted/20 p-3"
                        }
                      >
                        <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                          {f.label}
                        </span>
                        <div className={cn("mt-1 text-sm font-medium text-foreground", f.mono && "font-mono")}>
                          {formatViewValue(f, formData[f.name])}
                        </div>
                      </div>
                    ))
                : columns.map((c) => (
                    <div key={c.header} className="rounded-md border bg-muted/20 p-3">
                      <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {c.header}
                      </span>
                      <div className="mt-1 text-sm font-medium text-foreground">{c.render(viewingRow)}</div>
                    </div>
                  ))}

              {viewExtra?.(viewingRow)}

              {auditMeta && (
                <div className="col-span-full rounded-md border border-dashed bg-muted/20 p-3 text-xs text-muted-foreground">
                  <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-navy">
                    <History className="h-3.5 w-3.5" /> Metadados de Auditoria (Envers · v{auditMeta.version})
                  </div>
                  <div className="grid gap-1 sm:grid-cols-2">
                    <div>
                      Criado por <span className="font-mono text-foreground">{auditMeta.createdBy}</span> em{" "}
                      {auditMeta.createdAt}
                    </div>
                    <div>
                      Última alteração por <span className="font-mono text-foreground">{auditMeta.updatedBy}</span> em{" "}
                      {auditMeta.updatedAt}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div className="flex items-center justify-between border-t px-6 py-4">
              {canManage && (!canEditRow || canEditRow(viewingRow)) && (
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
