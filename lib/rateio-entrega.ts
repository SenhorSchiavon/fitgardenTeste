/** Divide em centavos, preservando o total mesmo quando há resto. */
export function ratearEntrega(valor: number, grupos: string[]): Map<string, number> {
  const ids = [...new Set(grupos)];
  const centavos = Math.max(0, Math.round(Number(valor || 0) * 100));
  const base = ids.length ? Math.floor(centavos / ids.length) : 0;
  const resto = ids.length ? centavos % ids.length : 0;
  return new Map(ids.map((id, indice) => [id, (base + (indice < resto ? 1 : 0)) / 100]));
}

/** Mantém a regra do voucher: outros pedidos assumem a entrega quando existem. */
export function ratearEntregaPorPedido(valor: number, grupos: { id: string; incluirRateioEntrega?: boolean; voucher?: boolean }[]): Map<string, number> {
  const semVoucher = grupos.filter((grupo) => !grupo.voucher);
  const candidatos = semVoucher.length > 0 ? semVoucher : grupos;
  return ratearEntrega(valor, candidatos.filter((grupo) => grupo.incluirRateioEntrega !== false).map((grupo) => grupo.id));
}
