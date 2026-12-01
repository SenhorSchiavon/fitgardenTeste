type PagamentoPlano = {
  status?: string;
  valor?: number | string;
  consumoUnidades?: number | null;
  consumoEntregas?: number | null;
  consumoAdicionais?: number | null;
  pedido?: { agendamento?: { data?: string | Date | null } | null } | null;
};

// Lista e calendário usam a mesma compra pendente e a mesma data de referência.
export function referenciaPlanoPendente<T extends { createdAt?: string | Date; pagamentos?: PagamentoPlano[] }>(plano: T) {
  const pagamentoCompra = plano.pagamentos?.find((pagamento) =>
    pagamento.status === "PENDENTE" && Number(pagamento.valor || 0) > 0 &&
    Number(pagamento.consumoUnidades || 0) === 0 &&
    Number(pagamento.consumoEntregas || 0) === 0 &&
    Number(pagamento.consumoAdicionais || 0) === 0,
  );
  const dataEntrega = pagamentoCompra?.pedido?.agendamento?.data || null;
  return { ...plano, pagamentoCompra, dataEntrega, dataReferencia: dataEntrega || plano.createdAt, dataEhEntrega: !!dataEntrega };
}
