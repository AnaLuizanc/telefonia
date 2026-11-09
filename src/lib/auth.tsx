import { createContext, useContext, useState, useEffect, type ReactNode } from "react";
import { toast } from "sonner";

export type PerfilAcesso = "Administrador" | "Gestor" | "Operador";

export type UsuarioPersonificado = {
  id: number;
  nome: string;
  email: string;
  matricula: string;
  setor: string;
  perfil: PerfilAcesso;
  iniciais: string;
  descricao: string;
  corBadge: string;
  permissoes: {
    canGerenciarEquipe: boolean;
    canGerenciarContratos: boolean;
    canVisualizarLogs: boolean;
    canCriarEditarInventario: boolean;
    canGerenciarEmprestimos: boolean;
    canVisualizarRelatorios: boolean;
  };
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
    descricao: "Acesso total irrestrito (gestão da equipe, permissões, logs e todos os módulos).",
    corBadge: "bg-destructive/10 text-destructive border-destructive/25",
    permissoes: {
      canGerenciarEquipe: true,
      canGerenciarContratos: true,
      canVisualizarLogs: true,
      canCriarEditarInventario: true,
      canGerenciarEmprestimos: true,
      canVisualizarRelatorios: true,
    },
  },
  {
    id: 1,
    nome: "Marina Souza",
    email: "marina.souza@montesclaros.mg.gov.br",
    matricula: "20001",
    setor: "Administração · TI",
    perfil: "Gestor",
    iniciais: "MS",
    descricao: "Gestão operacional, supervisão de contratos, relatórios e controle de inventário.",
    corBadge: "bg-primary/10 text-primary border-primary/25",
    permissoes: {
      canGerenciarEquipe: false,
      canGerenciarContratos: true,
      canVisualizarLogs: true,
      canCriarEditarInventario: true,
      canGerenciarEmprestimos: true,
      canVisualizarRelatorios: true,
    },
  },
  {
    id: 3,
    nome: "Ana Costa",
    email: "ana.costa@montesclaros.mg.gov.br",
    matricula: "20003",
    setor: "Administração · TI",
    perfil: "Operador",
    iniciais: "AC",
    descricao: "Rotina operacional (registro de empréstimos, devoluções e consultas de ramais).",
    corBadge: "bg-success/12 text-success border-success/25",
    permissoes: {
      canGerenciarEquipe: false,
      canGerenciarContratos: false,
      canVisualizarLogs: false,
      canCriarEditarInventario: false,
      canGerenciarEmprestimos: true,
      canVisualizarRelatorios: false,
    },
  },
];

const STORAGE_KEY = "sistel_personificacao_perfil";

type AuthContextType = {
  usuario: UsuarioPersonificado;
  personificar: (perfil: PerfilAcesso) => void;
  usuariosDisponiveis: UsuarioPersonificado[];
};

const AuthContext = createContext<AuthContextType>({
  usuario: USUARIOS_TESTE[1],
  personificar: () => {},
  usuariosDisponiveis: USUARIOS_TESTE,
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [perfilAtivo, setPerfilAtivo] = useState<PerfilAcesso>("Gestor");

  useEffect(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY) as PerfilAcesso | null;
      if (salvo && ["Administrador", "Gestor", "Operador"].includes(salvo)) {
        setPerfilAtivo(salvo);
      }
    } catch {
      // Ignora erro de acesso a localStorage
    }
  }, []);

  const usuario =
    USUARIOS_TESTE.find((u) => u.perfil === perfilAtivo) ?? USUARIOS_TESTE[1];

  const personificar = (novoPerfil: PerfilAcesso) => {
    setPerfilAtivo(novoPerfil);
    try {
      localStorage.setItem(STORAGE_KEY, novoPerfil);
    } catch {
      // Ignora erro de acesso a localStorage
    }
    const novoUsuario = USUARIOS_TESTE.find((u) => u.perfil === novoPerfil);
    if (novoUsuario) {
      toast.info(`Personificando: ${novoUsuario.nome}`, {
        description: `Perfil: ${novoUsuario.perfil} · ${novoUsuario.descricao}`,
      });
    }
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        personificar,
        usuariosDisponiveis: USUARIOS_TESTE,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
