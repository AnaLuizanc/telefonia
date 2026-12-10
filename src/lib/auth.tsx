import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { toast } from "sonner";
import { MODULOS, type Acao, type Modulo } from "@/lib/domain";
import { getContextoAuth } from "@/server/queries";

export type PermissaoCell = { modulo: Modulo; acao: Acao };

export type UsuarioAuth = {
  id: number;
  login: string;
  nome: string;
  email: string;
  matricula: string;
  setor: string;
  grupoPermissaoId: number;
  grupoNome: string;
  autenticacaoAd: boolean;
  iniciais: string;
  permissoes: PermissaoCell[];
};

const TODAS_PERMS: PermissaoCell[] = MODULOS.flatMap((m) => [
  { modulo: m.key, acao: "VISUALIZAR" as const },
  { modulo: m.key, acao: "GERENCIAR" as const },
  { modulo: m.key, acao: "EXCLUIR" as const },
]);

const MODS_OP: Modulo[] = [
  "FORNECEDORES",
  "MARCAS",
  "APARELHOS_FIXOS",
  "CELULARES",
  "CHIPS",
  "RAMAIS",
  "SETORES",
  "FUNCIONARIOS",
  "DOTACOES",
  "EMPRESTIMOS",
];

const FALLBACK_USUARIOS: UsuarioAuth[] = [
  {
    id: 2,
    login: "paulo.ribeiro",
    nome: "Paulo Ribeiro",
    email: "paulo.ribeiro@montesclaros.mg.gov.br",
    matricula: "20002",
    setor: "Administração · TI",
    grupoPermissaoId: 1,
    grupoNome: "Administrador",
    autenticacaoAd: true,
    iniciais: "PR",
    permissoes: TODAS_PERMS,
  },
  {
    id: 1,
    login: "marina.souza",
    nome: "Marina Souza",
    email: "marina.souza@montesclaros.mg.gov.br",
    matricula: "20001",
    setor: "Administração · TI",
    grupoPermissaoId: 2,
    grupoNome: "Gestor",
    autenticacaoAd: true,
    iniciais: "MS",
    permissoes: TODAS_PERMS.filter(
      (p) =>
        !(p.modulo === "GRUPOS_PERMISSAO" && p.acao !== "VISUALIZAR") &&
        !(p.modulo === "AUDITORIA" && p.acao !== "VISUALIZAR") &&
        !(p.modulo === "USUARIOS" && p.acao === "EXCLUIR"),
    ),
  },
  {
    id: 3,
    login: "ana.costa",
    nome: "Ana Costa",
    email: "ana.costa@montesclaros.mg.gov.br",
    matricula: "20003",
    setor: "Administração · TI",
    grupoPermissaoId: 3,
    grupoNome: "Operador",
    autenticacaoAd: false,
    iniciais: "AC",
    permissoes: MODS_OP.flatMap((m) => [
      { modulo: m, acao: "VISUALIZAR" as const },
      { modulo: m, acao: "GERENCIAR" as const },
    ]),
  },
];

const STORAGE_LOGIN = "telefonar_personificacao_login";

type AuthContextType = {
  usuario: UsuarioAuth;
  usuariosDisponiveis: UsuarioAuth[];
  personificar: (login: string) => void;
  pode: (modulo: Modulo, acao?: Acao) => boolean;
  recarregarAuth: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  usuario: FALLBACK_USUARIOS[0]!,
  usuariosDisponiveis: FALLBACK_USUARIOS,
  personificar: () => {},
  pode: () => true,
  recarregarAuth: async () => {},
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuarios, setUsuarios] = useState<UsuarioAuth[]>(FALLBACK_USUARIOS);
  const [loginAtivo, setLoginAtivo] = useState<string>("paulo.ribeiro");

  const recarregarAuth = useCallback(async () => {
    try {
      const ctx = await getContextoAuth();
      if (ctx?.usuarios?.length) {
        setUsuarios(ctx.usuarios);
      }
    } catch {
      // Mantém fallback durante testes/SSR sem banco
    }
  }, []);

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_LOGIN);
      if (salvo) setLoginAtivo(salvo);
    } catch {
      // ignora
    }
    void recarregarAuth();
  }, [recarregarAuth]);

  const usuario = useMemo(() => {
    return usuarios.find((u) => u.login === loginAtivo) ?? usuarios[0] ?? FALLBACK_USUARIOS[0]!;
  }, [usuarios, loginAtivo]);

  const permSet = useMemo(
    () => new Set(usuario.permissoes.map((p) => `${p.modulo}_${p.acao}`)),
    [usuario],
  );

  const pode = useCallback(
    (modulo: Modulo, acao: Acao = "VISUALIZAR") => permSet.has(`${modulo}_${acao}`),
    [permSet],
  );

  const personificar = useCallback(
    (novoLogin: string) => {
      setLoginAtivo(novoLogin);
      try {
        localStorage.setItem(STORAGE_LOGIN, novoLogin);
      } catch {
        // ignora
      }
      const u = usuarios.find((x) => x.login === novoLogin);
      if (u) {
        toast.info(`Personificando: ${u.nome}`, {
          description: `Login: ${u.login} · Grupo: ${u.grupoNome} (${u.autenticacaoAd ? "AD/LDAP" : "Local"})`,
        });
      }
    },
    [usuarios],
  );

  return (
    <AuthContext.Provider
      value={{
        usuario,
        usuariosDisponiveis: usuarios,
        personificar,
        pode,
        recarregarAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
