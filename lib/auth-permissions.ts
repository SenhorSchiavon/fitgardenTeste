export type AuthUser = {
  id: number;
  nome: string | null;
  login: string;
  role: string;
  isAdmin?: boolean;
  montagemRotaId?: number | null;
  permissions?: string[];
};

export type ScreenDefinition = {
  key: string;
  label: string;
  path: string;
};

export const SCREEN_DEFINITIONS: ScreenDefinition[] = [
  { key: "dashboard", label: "Dashboard", path: "/" },
  { key: "categorias-ingredientes", label: "Categorias", path: "/categorias-ingredientes" },
  { key: "ingredientes", label: "Ingredientes", path: "/ingredientes" },
  { key: "medidas", label: "Medidas", path: "/medidas" },
  { key: "preparos", label: "Preparos", path: "/preparos" },
  { key: "opcoes", label: "Opções", path: "/opcoes" },
  { key: "cardapios", label: "Cardápios", path: "/cardapios" },
  { key: "salgados", label: "Salgados", path: "/salgados" },
  { key: "montadores", label: "Montadores", path: "/montadores" },
  { key: "tamanhos-valores", label: "Tamanhos e Valores", path: "/tamanhos-valores" },
  { key: "regras-personalizada", label: "Regra Personalizada", path: "/regras-personalizada" },
  { key: "relacoes-perdas", label: "Relações de Perdas", path: "/relacoes-perdas" },
  { key: "feriados-operacionais", label: "Feriados Operacionais", path: "/feriados-operacionais" },
  { key: "planos", label: "Planos", path: "/planos" },
  { key: "clientes", label: "Clientes", path: "/clientes" },
  { key: "agendamentos", label: "Agendamentos", path: "/agendamentos" },
  { key: "pix-sicredi", label: "Pix Sicredi", path: "/pix-sicredi" },
  { key: "mercadopago", label: "Mercado Pago", path: "/mercadopago" },
  { key: "pedidos-clientes", label: "Pedidos de Clientes", path: "/pedidos-clientes" },
  { key: "pedidos-aberto", label: "Pedidos em Aberto", path: "/pedidos-aberto" },
  { key: "historico-pedidos", label: "Histórico de Pedidos", path: "/historico-pedidos" },
  { key: "pedido-sem-agendamento", label: "Sem Agendamento", path: "/pedido-sem-agendamento" },
  { key: "congeladas", label: "Congeladas", path: "/congeladas" },
  { key: "mensagens", label: "Mensagens", path: "/mensagens" },
  { key: "mais-vendidos", label: "Relatórios", path: "/mais-vendidos" },
  { key: "vouchers", label: "Vouchers", path: "/vouchers" },
  { key: "vouchers", label: "Cupons", path: "/cupons" },
  { key: "usuarios", label: "Usuários", path: "/usuarios" },
  { key: "integracao-levacerto", label: "Integração LevaCerto", path: "/integracoes/levacerto" },
  { key: "auditoria", label: "Auditoria", path: "/auditoria" },
];

export function getStoredUser(): AuthUser | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = localStorage.getItem("user");
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function canAccess(user: AuthUser | null, screenKey: string) {
  if (!user) return false;
  if (user.isAdmin || user.role === "ADMIN") return true;
  return Boolean(user.permissions?.includes(screenKey));
}

export function screenForPath(pathname: string) {
  return SCREEN_DEFINITIONS.find((screen) => screen.path === pathname);
}

export function firstAllowedPath(user: AuthUser | null) {
  if (!user) return "/login";
  return SCREEN_DEFINITIONS.find((screen) => canAccess(user, screen.key))?.path || "/sem-acesso";
}
