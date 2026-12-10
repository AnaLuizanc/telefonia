import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  History,
  KeyRound,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { toast } from "sonner";
import { AppShell } from "@/components/sistel/AppShell";
import { LoadingOverlay } from "@/components/sistel/LoadingOverlay";
import { Btn, Label, PageHeader, Pill, Td, Th } from "@/components/sistel/ui";
import { useAuth } from "@/lib/auth";
import { useSave } from "@/lib/use-save";
import { MODULOS, labelAcao } from "@/lib/domain";
import { getEquipe } from "@/server/queries";
import { alternarStatusUsuario, criarUsuario, editarUsuario } from "@/server/mutations";

export const Route = createFileRoute("/equipe")({
  head: () => ({
    meta: [
      { title: "Usuários do Sistema" },
      { name: "description", content: "Gestão de contas de acesso, grupos de permissão e autenticação AD/Local." },
      { property: "og:title", content: "Usuários do Sistema" },
      { property: "og:description", content: "Gestão de contas de acesso, grupos de permissão e autenticação AD/Local." },
    ],
  }),
  loader: () => getEquipe(),
  component: Equipe,
});

function defaultExpiracao(): string {
  const d = new Date();
  d.setFullYear(d.getFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

function Equipe() {
  const { rows, funcionarios, grupos } = Route.useLoaderData();
  const { usuario, pode, recarregarAuth } = useAuth();
  const router = useRouter();
  const { saving, run } = useSave();

  const canManage = pode("USUARIOS", "GERENCIAR");
  const canViewGrupos = pode("GRUPOS_PERMISSAO", "VISUALIZAR");

  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<(typeof rows)[number] | null>(null);
  const [viewingRow, setViewingRow] = useState<(typeof rows)[number] | null>(null);

  const [form, setForm] = useState({
    funcionarioNome: "",
    login: "",
    grupoPermissaoId: grupos[0]?.id ? String(grupos[0].id) : "",
    autenticacaoAd: true,
    senha: "",
    credencialExpirada: defaultExpiracao(),
    tempoLimiteMinutos: "30",
    ativo: true,
  });

  const isEdit = editingRow !== null;

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((r) =>
      `${r.nome} ${r.login} ${r.matricula} ${r.email} ${r.grupoNome}`.toLowerCase().includes(term),
    );
  }, [q, rows]);

  const grupoSelecionado = useMemo(
    () => grupos.find((g) => String(g.id) === form.grupoPermissaoId) ?? null,
    [grupos, form.grupoPermissaoId],
  );

  const handleOpenNew = () => {
    setEditingRow(null);
    setForm({
      funcionarioNome: "",
      login: "",
      grupoPermissaoId: grupos[0]?.id ? String(grupos[0].id) : "",
      autenticacaoAd: true,
      senha: "",
      credencialExpirada: defaultExpiracao(),
      tempoLimiteMinutos: "30",
      ativo: true,
    });
    setOpen(true);
  };

  const handleEdit = (r: (typeof rows)[number]) => {
    setEditingRow(r);
    setForm({
      funcionarioNome: r.nome,
      login: r.login,
      grupoPermissaoId: String(r.grupoPermissaoId),
      autenticacaoAd: r.autenticacaoAd,
      senha: "",
      credencialExpirada: r.credencialExpirada,
      tempoLimiteMinutos: String(r.tempoLimiteMinutos),
      ativo: r.ativo,
    });
    setOpen(true);
  };

  const handleToggleAtivo = async (r: (typeof rows)[number]) => {
    const proximo = !r.ativo;
    const res = await Swal.fire({
      icon: "question",
      title: proximo ? "Reativar usuário?" : "Inativar usuário?",
      text: proximo
        ? `O acesso de ${r.nome} (${r.login}) será reabilitado.`
        : `O usuário ${r.nome} (${r.login}) perderá acesso ao sistema.`,
      showCancelButton: true,
      confirmButtonText: proximo ? "Reativar" : "Inativar",
      cancelButtonText: "Cancelar",
    });
    if (!res.isConfirmed) return;
    try {
      await alternarStatusUsuario({ data: { id: r.id, ativo: proximo, atorLogin: usuario.login } });
      await recarregarAuth();
      await router.invalidate();
      toast.success(proximo ? "Usuário reativado" : "Usuário inativado");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao alterar status");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      login: form.login.trim(),
      grupoPermissaoId: Number(form.grupoPermissaoId),
      autenticacaoAd: form.autenticacaoAd,
      senha: form.autenticacaoAd ? undefined : form.senha.trim() || undefined,
      credencialExpirada: form.credencialExpirada,
      tempoLimiteMinutos: Number(form.tempoLimiteMinutos) || 30,
      ativo: form.ativo,
      atorLogin: usuario.login,
    };

    const ok = await run(
      async () => {
        if (isEdit && editingRow) {
          await editarUsuario({ data: { id: editingRow.id, ...payload } });
        } else {
          await criarUsuario({ data: { funcionarioNome: form.funcionarioNome, ...payload } });
        }
        await recarregarAuth();
      },
      isEdit ? "Usuário atualizado" : "Usuário cadastrado",
    );
    if (ok) setOpen(false);
  };

  return (
    <AppShell>
      <LoadingOverlay show={saving} />
      <PageHeader
        title="Usuários do Sistema"
        subtitle="Contas de acesso vinculadas a funcionários, grupos de permissão dinâmicos e autenticação híbrida (AD/LDAP ou Local)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {canViewGrupos && (
              <Link
                to="/grupos-permissao"
                className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3.5 py-2 text-sm font-medium text-navy hover:bg-muted"
              >
                <ShieldCheck className="h-4 w-4 text-primary" /> Grupos de Permissão
              </Link>
            )}
            {canManage && (
              <Btn onClick={handleOpenNew} disabled={funcionarios.length === 0}>
                <Plus className="h-4 w-4" /> Novo Usuário
              </Btn>
            )}
          </div>
        }
      />

      <div className="card-surface overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              className="field pl-9"
              placeholder="Buscar por nome, login, matrícula ou grupo..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <span className="text-xs text-muted-foreground">
            {filtered.length} de {rows.length} usuários
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-muted/60">
              <tr>
                <Th>Funcionário</Th>
                <Th>Login</Th>
                <Th>Grupo de Permissão</Th>
                <Th>Autenticação</Th>
                <Th>Expira em</Th>
                <Th>Status</Th>
                <Th className="text-right">Ações</Th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {filtered.map((r) => (
                <tr key={r.id} className="odd:bg-card even:bg-muted/60 hover:bg-muted">
                  <Td>
                    <div className="font-medium text-navy">{r.nome}</div>
                    <div className="text-xs text-muted-foreground">
                      Mat. {r.matricula} · {r.email}
                    </div>
                  </Td>
                  <Td className="font-mono text-xs font-semibold text-navy">{r.login}</Td>
                  <Td>
                    <Pill tone="info">{r.grupoNome}</Pill>
                  </Td>
                  <Td>
                    <Pill tone={r.autenticacaoAd ? "neutral" : "warning"}>
                      {r.autenticacaoAd ? "AD / LDAP" : "Local"}
                    </Pill>
                  </Td>
                  <Td className="whitespace-nowrap text-xs">
                    <div>{r.credencialExpiradaFmt}</div>
                    <div className="text-[11px] text-muted-foreground">Sessão: {r.tempoLimiteMinutos} min</div>
                  </Td>
                  <Td>
                    <Pill tone={r.ativo ? "success" : "danger"}>{r.ativo ? "Ativo" : "Inativo"}</Pill>
                  </Td>
                  <Td className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setViewingRow(r)}
                        className="rounded-md border border-border bg-background p-2 text-muted-foreground shadow-sm hover:bg-muted hover:text-navy"
                        title="Visualizar detalhes"
                      >
                        <Eye className="h-4 w-4" />
                      </button>
                      {canManage && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleEdit(r)}
                            className="rounded-md border border-primary/40 bg-primary/10 p-2 text-primary shadow-sm hover:bg-primary hover:text-white"
                            title="Editar usuário"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleAtivo(r)}
                            className={`rounded-md border p-2 shadow-sm ${
                              r.ativo
                                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-600 hover:text-white"
                                : "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-600 hover:text-white"
                            }`}
                            title={r.ativo ? "Inativar usuário" : "Reativar usuário"}
                          >
                            {r.ativo ? <UserX className="h-4 w-4" /> : <UserCheck className="h-4 w-4" />}
                          </button>
                        </>
                      )}
                    </div>
                  </Td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <Td colSpan={7} className="py-8 text-center text-muted-foreground">
                    Nenhum usuário encontrado.
                  </Td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {canManage && open && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => !saving && setOpen(false)} />
          <form onSubmit={handleSubmit} className="card-surface relative flex max-h-[90vh] w-full max-w-2xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <h2 className="text-lg font-semibold text-navy">
                {isEdit ? `Editar Usuário (${editingRow.login})` : "Novo Usuário do Sistema"}
              </h2>
              <button
                type="button"
                disabled={saving}
                onClick={() => setOpen(false)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-4 overflow-y-auto p-6 sm:grid-cols-2">
              <div className="col-span-full">
                <Label required>Funcionário Vinculado (1:1)</Label>
                {isEdit ? (
                  <input disabled className="field cursor-not-allowed bg-muted opacity-80" value={form.funcionarioNome} />
                ) : (
                  <select
                    required
                    className="field"
                    value={form.funcionarioNome}
                    onChange={(e) => setForm({ ...form, funcionarioNome: e.target.value })}
                  >
                    <option value="">Selecione um servidor ativo sem conta...</option>
                    {funcionarios.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <Label required>Login de Acesso</Label>
                <input
                  required
                  className="field font-mono"
                  minLength={3}
                  maxLength={60}
                  placeholder="nome.sobrenome"
                  value={form.login}
                  onChange={(e) => setForm({ ...form, login: e.target.value })}
                />
                <p className="mt-1 text-xs text-muted-foreground">3 a 60 caracteres (letras, números, . _ - @).</p>
              </div>

              <div>
                <Label required>Grupo de Permissão</Label>
                <select
                  required
                  className="field"
                  value={form.grupoPermissaoId}
                  onChange={(e) => setForm({ ...form, grupoPermissaoId: e.target.value })}
                >
                  <option value="">Selecione...</option>
                  {grupos.map((g) => (
                    <option key={g.id} value={String(g.id)}>
                      {g.nome} ({g.permissoes.length} permissões)
                    </option>
                  ))}
                </select>
              </div>

              <label className="col-span-full flex cursor-pointer items-start gap-3 rounded-md border bg-muted/30 p-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4"
                  checked={form.autenticacaoAd}
                  onChange={(e) => setForm({ ...form, autenticacaoAd: e.target.checked, senha: "" })}
                />
                <div>
                  <div className="font-semibold text-navy">Autenticação via Active Directory / LDAP</div>
                  <div className="text-xs text-muted-foreground">
                    Quando marcado, a senha é validada no AD da Prefeitura (campo senha local fica desabilitado).
                  </div>
                </div>
              </label>

              {!form.autenticacaoAd && (
                <div className="col-span-full">
                  <Label required={!isEdit}>Senha Local</Label>
                  <input
                    type="password"
                    required={!isEdit}
                    minLength={6}
                    className="field"
                    placeholder={isEdit ? "Deixe em branco para manter a senha atual" : "Mínimo 6 caracteres"}
                    value={form.senha}
                    onChange={(e) => setForm({ ...form, senha: e.target.value })}
                  />
                </div>
              )}

              <div>
                <Label required>Expiração da Credencial</Label>
                <input
                  type="date"
                  required
                  className="field"
                  value={form.credencialExpirada}
                  onChange={(e) => setForm({ ...form, credencialExpirada: e.target.value })}
                />
              </div>

              <div>
                <Label required>Tempo Limite da Sessão (minutos)</Label>
                <input
                  type="number"
                  required
                  min={5}
                  max={480}
                  className="field"
                  value={form.tempoLimiteMinutos}
                  onChange={(e) => setForm({ ...form, tempoLimiteMinutos: e.target.value })}
                />
              </div>

              <div className="col-span-full">
                <Label required>Status da Conta</Label>
                <select
                  className="field"
                  value={form.ativo ? "true" : "false"}
                  onChange={(e) => setForm({ ...form, ativo: e.target.value === "true" })}
                >
                  <option value="true">Ativo</option>
                  <option value="false">Inativo</option>
                </select>
              </div>

              {grupoSelecionado && (
                <div className="col-span-full rounded-md border bg-muted/20 p-3">
                  <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-navy">
                    <KeyRound className="h-3.5 w-3.5 text-primary" />
                    Prévia das Permissões do Grupo "{grupoSelecionado.nome}" ({grupoSelecionado.permissoes.length})
                  </div>
                  <div className="grid max-h-40 gap-1.5 overflow-y-auto text-xs sm:grid-cols-2">
                    {MODULOS.map((m) => {
                      const acoes = grupoSelecionado.permissoes
                        .filter((p) => p.modulo === m.key)
                        .map((p) => labelAcao(p.acao));
                      if (!acoes.length) return null;
                      return (
                        <div key={m.key} className="flex items-center justify-between rounded bg-card px-2 py-1">
                          <span className="font-medium text-navy">{m.label}</span>
                          <span className="text-[11px] text-muted-foreground">{acoes.join(", ")}</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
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

      {viewingRow && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4">
          <div className="absolute inset-0 bg-navy/50" onClick={() => setViewingRow(null)} />
          <div className="card-surface relative flex max-h-[90vh] w-full max-w-xl flex-col">
            <div className="flex items-center justify-between border-b px-6 py-4">
              <div>
                <h2 className="text-lg font-semibold text-navy">{viewingRow.nome}</h2>
                <p className="font-mono text-xs text-muted-foreground">{viewingRow.login}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingRow(null)}
                className="rounded p-1 hover:bg-muted"
                aria-label="Fechar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 overflow-y-auto p-6 sm:grid-cols-2">
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">Grupo</span>
                <div className="mt-1">
                  <Pill tone="info">{viewingRow.grupoNome}</Pill>
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Autenticação / Status
                </span>
                <div className="mt-1 flex gap-1.5">
                  <Pill tone={viewingRow.autenticacaoAd ? "neutral" : "warning"}>
                    {viewingRow.autenticacaoAd ? "AD / LDAP" : "Local"}
                  </Pill>
                  <Pill tone={viewingRow.ativo ? "success" : "danger"}>
                    {viewingRow.ativo ? "Ativo" : "Inativo"}
                  </Pill>
                </div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Expiração da Credencial
                </span>
                <div className="mt-1 text-sm font-medium">{viewingRow.credencialExpiradaFmt}</div>
              </div>
              <div className="rounded-md border bg-muted/20 p-3">
                <span className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Tempo Limite da Sessão
                </span>
                <div className="mt-1 text-sm font-medium">
                  {viewingRow.tempoLimiteMinutos} min ({viewingRow.tempoLimiteSessao}s)
                </div>
              </div>
              <div className="col-span-full rounded-md border bg-muted/20 p-3 text-xs">
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-navy">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Permissões herdadas do grupo
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(grupos.find((g) => g.id === viewingRow.grupoPermissaoId)?.permissoes ?? []).map((p) => (
                    <span
                      key={`${p.modulo}-${p.acao}`}
                      className="rounded bg-card px-2 py-0.5 font-mono text-[11px] text-navy border"
                    >
                      {p.modulo}:{p.acao}
                    </span>
                  ))}
                </div>
              </div>
              <div className="col-span-full rounded-md border border-dashed bg-muted/20 p-3 text-xs text-muted-foreground">
                <div className="mb-1 flex items-center gap-1.5 font-semibold text-navy">
                  <History className="h-3.5 w-3.5" /> Auditoria (Envers · v{viewingRow.audit.version})
                </div>
                <div className="grid gap-1 sm:grid-cols-2">
                  <div>
                    Criado por <span className="font-mono text-foreground">{viewingRow.audit.createdBy}</span> em{" "}
                    {viewingRow.audit.createdAt}
                  </div>
                  <div>
                    Alterado por <span className="font-mono text-foreground">{viewingRow.audit.updatedBy}</span> em{" "}
                    {viewingRow.audit.updatedAt}
                  </div>
                </div>
              </div>
            </div>
            <div className="flex justify-end border-t px-6 py-4">
              <Btn type="button" onClick={() => setViewingRow(null)}>
                Fechar
              </Btn>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
