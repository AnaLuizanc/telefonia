export type Acao = "VISUALIZAR" | "GERENCIAR" | "EXCLUIR";

export const ACOES: { key: Acao; label: string }[] = [
  { key: "VISUALIZAR", label: "Visualizar" },
  { key: "GERENCIAR", label: "Gerenciar" },
  { key: "EXCLUIR", label: "Excluir" },
];

export type Modulo =
  | "FORNECEDORES"
  | "CONTRATOS"
  | "APARELHOS_FIXOS"
  | "CELULARES"
  | "CHIPS"
  | "RAMAIS"
  | "DOTACOES"
  | "SETORES"
  | "FUNCIONARIOS"
  | "EMPRESTIMOS"
  | "MARCAS"
  | "USUARIOS"
  | "GRUPOS_PERMISSAO"
  | "MONITORAMENTO"
  | "RELATORIOS"
  | "AUDITORIA";

export const MODULOS: {
  key: Modulo;
  label: string;
  categoria: "Inventário & Cadastros" | "Logística & Governança" | "Administração & Operação";
  origem: "telefonar" | "operacional";
}[] = [
  { key: "MONITORAMENTO", label: "Painel de Monitoramento", categoria: "Administração & Operação", origem: "operacional" },
  { key: "FORNECEDORES", label: "Fornecedores", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "MARCAS", label: "Marcas", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "APARELHOS_FIXOS", label: "Aparelhos Fixos", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "CELULARES", label: "Celulares", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "CHIPS", label: "Chips", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "RAMAIS", label: "Ramais", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "SETORES", label: "Setores", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "FUNCIONARIOS", label: "Funcionários", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "DOTACOES", label: "Dotações", categoria: "Inventário & Cadastros", origem: "telefonar" },
  { key: "EMPRESTIMOS", label: "Empréstimos e Devoluções", categoria: "Logística & Governança", origem: "telefonar" },
  { key: "CONTRATOS", label: "Contratos", categoria: "Logística & Governança", origem: "telefonar" },
  { key: "RELATORIOS", label: "Relatórios", categoria: "Logística & Governança", origem: "operacional" },
  { key: "USUARIOS", label: "Usuários", categoria: "Administração & Operação", origem: "telefonar" },
  { key: "GRUPOS_PERMISSAO", label: "Grupos de Permissão", categoria: "Administração & Operação", origem: "telefonar" },
  { key: "AUDITORIA", label: "Auditoria do Sistema", categoria: "Administração & Operação", origem: "operacional" },
];

export type StatusConservacao = "OTIMO" | "BOM" | "REGULAR" | "RUIM" | "PESSIMO";

export const STATUS_CONSERVACAO_OPCOES: { value: StatusConservacao; label: string }[] = [
  { value: "OTIMO", label: "Ótimo" },
  { value: "BOM", label: "Bom" },
  { value: "REGULAR", label: "Regular" },
  { value: "RUIM", label: "Ruim" },
  { value: "PESSIMO", label: "Péssimo" },
];

export const STATUS_CONSERVACAO_LABEL: Record<StatusConservacao, string> = {
  OTIMO: "Ótimo",
  BOM: "Bom",
  REGULAR: "Regular",
  RUIM: "Ruim",
  PESSIMO: "Péssimo",
};

export type StatusOperacional = "DISPONIVEL" | "EM_USO" | "EM_MANUTENCAO" | "COM_DEFEITO";

export const STATUS_OPERACIONAL_OPCOES: { value: StatusOperacional; label: string }[] = [
  { value: "DISPONIVEL", label: "Disponível" },
  { value: "EM_USO", label: "Em Uso" },
  { value: "EM_MANUTENCAO", label: "Em Manutenção" },
  { value: "COM_DEFEITO", label: "Com Defeito" },
];

export const STATUS_OPERACIONAL_LABEL: Record<StatusOperacional, string> = {
  DISPONIVEL: "Disponível",
  EM_USO: "Em Uso",
  EM_MANUTENCAO: "Em Manutenção",
  COM_DEFEITO: "Com Defeito",
};

export type StatusMonitoramento = "ONLINE" | "OFFLINE" | "NAO_VERIFICADO";

export const STATUS_MONITORAMENTO_OPCOES: { value: StatusMonitoramento; label: string }[] = [
  { value: "ONLINE", label: "Online" },
  { value: "OFFLINE", label: "Offline" },
  { value: "NAO_VERIFICADO", label: "Não Verificado" },
];

export const STATUS_MONITORAMENTO_LABEL: Record<StatusMonitoramento, string> = {
  ONLINE: "Online",
  OFFLINE: "Offline",
  NAO_VERIFICADO: "Não Verificado",
};

export type TecnologiaAparelhoFixo = "A" | "APP" | "DIGITAL" | "HFA" | "R" | "SIP" | "V";

export const TECNOLOGIAS_APARELHO_FIXO: { value: TecnologiaAparelhoFixo; label: string }[] = [
  { value: "A", label: "A" },
  { value: "APP", label: "App" },
  { value: "DIGITAL", label: "Digital" },
  { value: "HFA", label: "HFA" },
  { value: "R", label: "R" },
  { value: "SIP", label: "Sip" },
  { value: "V", label: "V" },
];

export const TECNOLOGIA_LABEL: Record<TecnologiaAparelhoFixo, string> = {
  A: "A",
  APP: "App",
  DIGITAL: "Digital",
  HFA: "HFA",
  R: "R",
  SIP: "Sip",
  V: "V",
};

export type TipoMarca = "CELULAR" | "APARELHO_FIXO";

export const TIPOS_MARCA: { value: TipoMarca; label: string }[] = [
  { value: "APARELHO_FIXO", label: "Aparelho Fixo" },
  { value: "CELULAR", label: "Celular" },
];

export const TIPO_MARCA_LABEL: Record<TipoMarca, string> = {
  APARELHO_FIXO: "Aparelho Fixo",
  CELULAR: "Celular",
};

export type TipoAnexo = "CONTRATO" | "TERMO_RESPONSABILIDADE";

export const MAX_ANEXO_BYTES = 10 * 1024 * 1024; // 10 MB (application.yaml do telefonar)

export type Tone = "success" | "danger" | "warning" | "info" | "neutral";

export function labelStatusConservacao(v?: string | null): string {
  if (!v) return "—";
  return STATUS_CONSERVACAO_LABEL[v as StatusConservacao] ?? v;
}

export function labelStatusOperacional(v?: string | null): string {
  if (!v) return "—";
  return STATUS_OPERACIONAL_LABEL[v as StatusOperacional] ?? v;
}

export function toneStatusOperacional(v?: string | null): Tone {
  switch (v) {
    case "EM_USO":
      return "success";
    case "DISPONIVEL":
      return "info";
    case "EM_MANUTENCAO":
      return "warning";
    case "COM_DEFEITO":
      return "danger";
    default:
      return "neutral";
  }
}

export function labelStatusMonitoramento(v?: string | null): string {
  if (!v) return "Não Verificado";
  return STATUS_MONITORAMENTO_LABEL[v as StatusMonitoramento] ?? v;
}

export function toneStatusMonitoramento(v?: string | null): Tone {
  switch (v) {
    case "ONLINE":
      return "success";
    case "OFFLINE":
      return "danger";
    default:
      return "neutral";
  }
}

export function labelTecnologia(v?: string | null): string {
  if (!v) return "—";
  return TECNOLOGIA_LABEL[v as TecnologiaAparelhoFixo] ?? v;
}

export function labelTipoMarca(v?: string | null): string {
  if (!v) return "—";
  return TIPO_MARCA_LABEL[v as TipoMarca] ?? v;
}

export function formatFileSize(bytes?: number | null): string {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function calcularSituacaoContrato(
  ativo: boolean,
  dataInicio: string,
  dataFim: string,
  hojeIso = new Date().toISOString().slice(0, 10),
): { label: string; tone: Tone; diasRestantes?: number } {
  if (!ativo) return { label: "Inativo", tone: "neutral" };
  if (dataInicio && hojeIso < dataInicio) return { label: "Agendado", tone: "info" };
  if (dataFim && hojeIso > dataFim) return { label: "Vencido", tone: "danger" };
  if (dataFim) {
    const fim = new Date(`${dataFim}T00:00:00Z`).getTime();
    const hoje = new Date(`${hojeIso}T00:00:00Z`).getTime();
    const dias = Math.ceil((fim - hoje) / 86_400_000);
    if (dias <= 60) {
      return { label: `A vencer (${dias}d)`, tone: "warning", diasRestantes: dias };
    }
    return { label: "Vigente", tone: "success", diasRestantes: dias };
  }
  return { label: "Vigente", tone: "success" };
}

export function calcularSituacaoChip(
  ativo: boolean,
  emUso: boolean,
): { label: "Inativo" | "Em Uso" | "Disponível"; tone: Tone } {
  if (!ativo) return { label: "Inativo", tone: "neutral" };
  if (emUso) return { label: "Em Uso", tone: "success" };
  return { label: "Disponível", tone: "info" };
}

export function labelAcao(v?: string | null): string {
  const found = ACOES.find((a) => a.key === v);
  return found ? found.label : (v ?? "—");
}
