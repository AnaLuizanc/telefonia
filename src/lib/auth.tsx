import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { toast } from "sonner";

export type PerfilAcesso = "Administrador" | "Gestor" | "Operador";

export type ModuloKey =
  | "monitoramento"
  | "fornecedores"
  | "funcionarios"
  | "aparelhos"
  | "celulares"
  | "chips"
  | "ramais"
  | "dotacoes"
  | "emprestimos"
  | "contratos"
  | "relatorios"
  | "equipe"
  | "logs";

/** Módulos que o gestor pode liberar/bloquear para cada operador. */
export const MODULOS_OPERADOR: { key: ModuloKey; label: string }[] = [
  { key: "fornecedores", label: "Fornecedores" },
  { key: "funcionarios", label: "Funcionários" },
  { key: "aparelhos", label: "Aparelhos Fixos" },
  { key: "celulares", label: "Celulares" },
  { key: "chips", label: "Chips" },
  { key: "ramais", label: "Ramais" },
  { key: "dotacoes", label: "Dotações" },
  { key: "emprestimos", label: "Empréstimos e Devoluções" },
];

/** Permissões pré-definidas do perfil Operador. */
export const PERMISSOES_PADRAO_OPERADOR: ModuloKey[] = MODULOS_OPERADOR.map((m) => m.key);

/** Módulos exclusivos do Gestor (além dos de operador, pois o gestor também é operador). */
export const MODULOS_GESTOR: ModuloKey[] = ["monitoramento", "relatorios", "contratos", "equipe"];

const TODOS_MODULOS: ModuloKey[] = [
  ...PERMISSOES_PADRAO_OPERADOR,
  ...MODULOS_GESTOR,
  "logs",
];

export type UsuarioPersonificado = {
  id: number;
  nome: string;
  email: string;
  matricula: string;
  setor: string;
  perfil: PerfilAcesso;
  iniciais: string;
  descricao: string;
};

export const USUARIOS_TESTE: UsuarioPersonificado[] = [
  {
    id: 2,
    nome: "Paulo Ribeiro",
    email: "paulo.ribeiro@montesclaros.mg.gov.br",
    matricula: "20002",
    setor: "Administração · TI",
    perfil: "Administrador",
    iniciais: "PR",
    descricao: "Acesso total. Único que configura o perfil dos gestores.",
  },
  {
    id: 1,
    nome: "Marina Souza",
    email: "marina.souza@montesclaros.mg.gov.br",
    matricula: "20001",
    setor: "Administração · TI",
    perfil: "Gestor",
    iniciais: "MS",
    descricao: "Monitoramento, relatórios, contratos e equipe (configura os operadores). Também é operador.",
  },
  {
    id: 3,
    nome: "Ana Costa",
    email: "ana.costa@montesclaros.mg.gov.br",
    matricula: "20003",
    setor: "Administração · TI",
    perfil: "Operador",
    iniciais: "AC",
    descricao: "Fornecedores, funcionários, aparelhos fixos, celulares, chips, ramais, dotações e empréstimos (conforme liberado pelo gestor).",
  },
];

const STORAGE_PERFIL = "sistel_personificacao_perfil";
const STORAGE_PERMS = "sistel_permissoes_operadores";

type PermsMap = Record<string, ModuloKey[]>;

type AuthContextType = {
  usuario: UsuarioPersonificado;
  personificar: (perfil: PerfilAcesso) => void;
  usuariosDisponiveis: UsuarioPersonificado[];
  /** Módulos acessíveis ao usuário personificado. */
  modulosPermitidos: ModuloKey[];
  podeAcessar: (modulo: ModuloKey) => boolean;
  /** Permissões configuradas de um operador (por matrícula). */
  getPermissoesOperador: (matricula: string) => ModuloKey[];
  setPermissoesOperador: (matricula: string, modulos: ModuloKey[]) => void;
};

const AuthContext = createContext<AuthContextType>({
  usuario: USUARIOS_TESTE[1],
  personificar: () => {},
  usuariosDisponiveis: USUARIOS_TESTE,
  modulosPermitidos: TODOS_MODULOS,
  podeAcessar: () => true,
  getPermissoesOperador: () => PERMISSOES_PADRAO_OPERADOR,
  setPermissoesOperador: () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [perfilAtivo, setPerfilAtivo] = useState<PerfilAcesso>("Gestor");
  const [perms, setPerms] = useState<PermsMap>({});

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_PERFIL) as PerfilAcesso | null;
      if (salvo && ["Administrador", "Gestor", "Operador"].includes(salvo)) setPerfilAtivo(salvo);
      const p = localStorage.getItem(STORAGE_PERMS);
      if (p) setPerms(JSON.parse(p));
    } catch {
      // localStorage indisponível
    }
  }, []);

  const usuario = USUARIOS_TESTE.find((u) => u.perfil === perfilAtivo) ?? USUARIOS_TESTE[1];

  const getPermissoesOperador = (matricula: string): ModuloKey[] =>
    perms[matricula] ?? PERMISSOES_PADRAO_OPERADOR;

  const setPermissoesOperador = (matricula: string, modulos: ModuloKey[]) => {
    const next = { ...perms, [matricula]: modulos };
    setPerms(next);
    try {
      localStorage.setItem(STORAGE_PERMS, JSON.stringify(next));
    } catch {
      // ignora
    }
  };

  const modulosPermitidos: ModuloKey[] =
    usuario.perfil === "Administrador"
      ? TODOS_MODULOS
      : usuario.perfil === "Gestor"
        ? [...PERMISSOES_PADRAO_OPERADOR, ...MODULOS_GESTOR]
        : getPermissoesOperador(usuario.matricula);

  const personificar = (novoPerfil: PerfilAcesso) => {
    setPerfilAtivo(novoPerfil);
    try {
      localStorage.setItem(STORAGE_PERFIL, novoPerfil);
    } catch {
      // ignora
    }
    const u = USUARIOS_TESTE.find((x) => x.perfil === novoPerfil);
    if (u) toast.info(`Personificando: ${u.nome}`, { description: `Perfil: ${u.perfil} · ${u.descricao}` });
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        personificar,
        usuariosDisponiveis: USUARIOS_TESTE,
        modulosPermitidos,
        podeAcessar: (m) => modulosPermitidos.includes(m),
        getPermissoesOperador,
        setPermissoesOperador,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
