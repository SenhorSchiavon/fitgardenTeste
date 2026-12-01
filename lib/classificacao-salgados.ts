// Espelha a classificação do cadastro legado no backend: adicionais não são salgados.
export function isAdicionalAvulso(nome?: string | null) {
  const normalizado = String(nome || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  return /^ADICIONA(?:L|IS)\b/i.test(normalizado);
}
