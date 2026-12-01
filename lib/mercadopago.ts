import { apiFetch } from "@/hooks/api";

export type MpCobranca = {
  id: number; pedidoId: number; pagamentoId: number; orderId: string | null; cliente?: string;
  checkoutUrl: string | null; status: string; statusDetail: string | null;
  valorPedido: string; valorPago: string; valorEstornado: string; parcelasMax: number;
  parcelas: number | null; bandeira: string | null; aprovadoEm: string | null;
  expiracao: string | null; alerta: string | null; erro: string | null;
  baixaAplicada: boolean; contestacao: string | null; ativo: boolean;
  createdAt: string; consultadoEm: string | null;
};
export type MpPagamento = { id: number; pedidoId: number; valor: string; pedido: { cliente: { nome: string } } };
export const moedaMp = (value: string | number) => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function statusMp(c: MpCobranca) {
  if (c.contestacao === "settled") return "Contestação perdida";
  if (c.contestacao === "reimbursed") return "Contestação resolvida";
  if (c.contestacao) return "Em contestação";
  if (c.baixaAplicada) return c.statusDetail === "partially_refunded" ? "Estorno parcial" : "Pago";
  return ({ CRIANDO: "Criando cobrança", ERRO_CRIACAO: "Falha na criação", created: "Aguardando cliente", processing: "Em análise", action_required: "Aguardando captura", failed: "Recusado", canceled: "Cancelado / expirado", refunded: "Estornado", processed: "Recebido — conferir" } as Record<string, string>)[c.status] || c.status;
}
export async function mpRequest<T>(path: string, body?: unknown, signal?: AbortSignal): Promise<T> {
  const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api").replace(/\/+$/, "");
  const response = await apiFetch(`${base.endsWith("/api") ? base : `${base}/api`}/mercadopago${path}`, {
    signal, ...(body !== undefined ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Não foi possível concluir a operação Mercado Pago");
  return result;
}
export function mensagemMp(c: MpCobranca) {
  return `FitGarden — pedido #${c.pedidoId}\nPagamento com cartão: ${moedaMp(c.valorPedido)}\n${c.parcelasMax === 1 ? "Em 1x" : `Em até ${c.parcelasMax}x; confira as condições no checkout`}\n${c.checkoutUrl}`;
}
