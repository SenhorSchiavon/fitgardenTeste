"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { apiFetch } from "./api";
export type RegiaoEntrega =
  | "CENTRO"
  | "ZONA_SUL"
  | "ZONA_NORTE"
  | "ZONA_LESTE"
  | "ZONA_OESTE"
  | "CAMBE"
  | "IBIPORA";

export type PedidoTipo = "NAO_DEFINIR" | "ENTREGA" | "RETIRADA" | "CONGELAR";
export type CongelarSubtipo = "ENTREGA" | "RETIRADA";

export type PedidoStatus = "ABERTO" | "PAGO" | "CANCELADO";
export type PedidoPendenteRow = {
  agendamentoId: number | null;
  pedidoId: number;

  id: string;
  numeroPedido: string;

  cliente: string;
  clienteId?: number;
  telefone: string;

  tipoEntrega: "NAO_DEFINIR" | "ENTREGA" | "RETIRADA" | "CONGELAR";
  congelarSubtipo?: CongelarSubtipo | null;
  faixaHorario: string;

  endereco: string;
  zona: RegiaoEntrega | null;

  quantidade: number;
  formaPagamento: FormaPagamento | string;
  formaPagamentoTaxaVoucher?: string | null;
  formaPagamentoRestanteVoucher?: string | null;
  voucherCodigo?: string | null;
  pagamentoId?: number | null;
  statusPagamento?: string | null;
  pagoEm?: string | null;
  conciliado?: boolean;
  conciliadoEm?: string | null;
  retiradoEm?: string | null;

  entregador?: string | null;
  observacoes?: string | null;
  valorTotal: number;
  valorTotalFinal?: number;
  pagamentos?: Array<{
    id: number;
    valor: number | string;
    status: string;
    forma: string;
    voucherId?: number | null;
    voucherCodigo?: string | null;
    grupoPedido?: string | null;
    incluirRateioEntrega?: boolean;
    voucher?: { id: number; codigo: string } | null;
    planoClienteId?: number | null;
    consumoUnidades?: number | null;
    consumoEntregas?: number | null;
    consumoAdicionais?: number | null;
    planoCliente?: any;
  }>;
  itens: { nome: string; tamanho: string; quantidade: number }[];
  data: string;
};

export type PedidosPendentesQuery = {
  date?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};
export type EstimarTaxaResponse = {
  success: boolean;
  distanciaKm: number | null;
  taxaFixaCidade?: boolean;
  valorTaxa: number;
};
export type FinalizarPagamentoInput = {
  formaPagamento: Exclude<FormaPagamento, "PLANO" | "A_DEFINIR">;
  senhaAutorizacao?: string;
  planoClienteIds?: number[];
};
export type FormaPagamento =
  | "A_DEFINIR"
  | "DINHEIRO"
  | "CREDITO"
  | "DEBITO"
  | "VALE_ALIMENTACAO"
  | "VALE_REFEICAO"
  | "PIX"
  | "LINK"
  | "VOUCHER"
  | "VOUCHER_TAXA_DINHEIRO"
  | "VOUCHER_TAXA_CARTAO"
  | "VOUCHER_TAXA_PIX"
  | "PLANO"
  | "TROCA"
  | "BONIFICACAO";

export type AgendamentoItemInput = {
  tipoItem: "PADRAO" | "PERSONALIZADA" | "SALGADO" | "CONGELADA";
  tamanhoId?: number | string | null;
  salgadoId?: number | string | null;
  congeladaId?: number | string | null;
  quantidade: number;

  destinatarioNome?: string;
  grupoPedido?: string;
  incluirRateioEntrega?: boolean;
  observacaoItem?: string;

  opcaoId?: number | null;

  carboId?: number | null;
  proteinaId?: number | null;
  legumeId?: number | null;
  feijaoId?: number | null;
  complementoId?: number | null;

  trocaCarboId?: number | null;
  trocaProteinaId?: number | null;
  trocaLegumeId?: number | null;

  zerarLegume?: boolean;
  adicionarFeijao?: boolean;
  adicionarPure?: boolean;
  adicionarLegumes?: boolean;
  adicionarArroz?: boolean;
  carboGramas?: number | null;
  proteinaGramas?: number | null;
  legumeGramas?: number | null;
  feijaoGramas?: number | null;
  complementoGramas?: number | null;

  precoUnit?: number | null;
  usarPlano?: boolean;
  voucher?: boolean;
};

type AjusteTaxasPlano = { planoClienteId: number; quantidadeAnterior: number; quantidade: number; valorUnitario: number };

export type CreateAgendamentoInput = {
  clienteId: number;
  pedidosPublicosIds?: number[];
  planosCompradosIds?: number[];
  ajustesTaxasPlano?: AjusteTaxasPlano[];
  tipo: PedidoTipo;
  data: Date | string;
  dataEntregaCongelada?: Date | string | null;
  congelarSubtipo?: CongelarSubtipo | null;
  faixaHorario: string;
  endereco?: string;
  entregaLatitude?: number | null;
  entregaLongitude?: number | null;
  regiao?: RegiaoEntrega;
  observacoes?: string;
  precisaTroco?: boolean;
  trocoPara?: number | null;
  formaPagamento: FormaPagamento;
  senhaAutorizacao?: string;
  voucherCodigo?: string;
  cupomId?: number | null;
  formaPagamentoTaxaVoucher?: FormaPagamento;
  formaPagamentoRestanteVoucher?: FormaPagamento;
  voucherGruposPedido?: string[];
  pagamentoJaRealizado?: boolean;
  usarCredito?: boolean;
  valorDescontoManual?: number;
  motivoDescontoManual?: string;
  cobrarTaxaEntrega?: boolean;
  abaterTaxaEntregaPlano?: boolean;
  itens: AgendamentoItemInput[];
};

export type UpdateAgendamentoInput = Partial<{
  enderecoOriginal: string;
  pedidosPublicosIds?: number[];
  planosCompradosIds: number[];
  ajustesTaxasPlano: AjusteTaxasPlano[];
  tipo: PedidoTipo;
  data: Date | string;
  dataEntregaCongelada: Date | string | null;
  congelarSubtipo: CongelarSubtipo | null;
  faixaHorario: string;
  endereco: string;
  entregaLatitude: number | null;
  entregaLongitude: number | null;
  regiao: RegiaoEntrega | null;
  observacoes: string | null;
  precisaTroco: boolean;
  trocoPara: number | null;
  formaPagamento: FormaPagamento;
  voucherCodigo: string;
  cupomId: number | null;
  formaPagamentoTaxaVoucher: FormaPagamento;
  formaPagamentoRestanteVoucher: FormaPagamento;
  voucherGruposPedido: string[];
  pagamentoJaRealizado: boolean;
  usarCredito: boolean;
  valorDescontoManual: number;
  motivoDescontoManual: string | null;
  cobrarTaxaEntrega: boolean;
  senhaAutorizacao: string;
  abaterTaxaEntregaPlano: boolean;
  itens: AgendamentoItemInput[];
}>;

export type AgendamentosListQuery = {
  date?: string; // YYYY-MM-DD
  clienteId?: number;
  tipo?: PedidoTipo;
  status?: PedidoStatus;
  q?: string;
  page?: number;
  pageSize?: number;
};

export type AgendamentosListResponse<T = any> = {
  page: number;
  pageSize: number;
  total: number;
  rows: T[];
};

function toISODateOnly(d: Date) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function buildQueryString(params: Record<string, any>) {
  const sp = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === "") return;
    sp.set(k, String(v));
  });
  const qs = sp.toString();
  return qs ? `?${qs}` : "";
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await apiFetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });

  let data: any = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const msg =
      data?.message ||
      data?.error ||
      `Erro HTTP ${res.status} (${res.statusText})`;
    console.log("fetchJson error details:", {
      url,
      init,
      status: res.status,
      responseText: text,
      parsedData: data,
    });
    throw new Error(msg);
  }

  return data as T;
}
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

export function useAgendamentos(options?: { baseUrl?: string }) {
  const baseUrl = API_URL + "/agendamentos";
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  const clearError = useCallback(() => setError(""), []);

  const showError = useCallback((msg: string) => {
    toast.error(msg);
  }, []);

  const getAgendamentos = useCallback(
    async <T = any>(query: AgendamentosListQuery = {}) => {
      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ ...query });
        return await fetchJson<AgendamentosListResponse<T>>(`${baseUrl}${qs}`, {
          method: "GET",
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao listar agendamentos";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  const getAgendamentoById = useCallback(
    async <T = any>(id: number) => {
      setLoading(true);
      setError("");
      try {
        return await fetchJson<T>(`${baseUrl}/${id}`, { method: "GET" });
      } catch (e: any) {
        const msg = e?.message || "Erro ao buscar agendamento";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const getPedidosPendentes = useCallback(
    async (query: PedidosPendentesQuery = {}) => {
      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ ...query });
        return await fetchJson<AgendamentosListResponse<PedidoPendenteRow>>(
          `${baseUrl}/pendentes${qs}`,
          { method: "GET" },
        );
      } catch (e: any) {
        const msg = e?.message || "Erro ao listar pedidos pendentes";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  const getUltimoAgendamentoCliente = useCallback(
    async <T = any>(clienteId: number, modalidade?: { tipo: string; congelarSubtipo?: string }) => {
      setLoading(true);
      setError("");
      try {
        const params = new URLSearchParams();
        if (modalidade) params.set("tipo", modalidade.tipo);
        if (modalidade?.congelarSubtipo) params.set("congelarSubtipo", modalidade.congelarSubtipo);
        const query = modalidade ? `?${params}` : "";
        return await fetchJson<T | null>(`${baseUrl}/clientes/${clienteId}/ultimo${query}`, {
          method: "GET",
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao buscar último agendamento do cliente";
        setError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl],
  );
  const getPagamentosParaConciliar = useCallback(
    async (query: PedidosPendentesQuery = {}) => {
      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ ...query });
        return await fetchJson<AgendamentosListResponse<PedidoPendenteRow>>(
          `${baseUrl}/conciliacao${qs}`,
          { method: "GET" },
        );
      } catch (e: any) {
        const msg = e?.message || "Erro ao listar pagamentos para conciliação";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const baixarXlsxImportEntregasDoDia = useCallback(
    async (date?: string) => {
      const dateISO = date && date.trim() ? date : toISODateOnly(new Date());

      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ date: dateISO, pendentes: 1 });

        const res = await apiFetch(
          `${baseUrl}/exports/import-entregas.xlsx${qs}`,
          { method: "GET" },
        );

        if (!res.ok) {
          const text = await res.text();
          let data: any = null;
          try {
            data = text ? JSON.parse(text) : null;
          } catch {
            data = { raw: text };
          }
          const msg =
            data?.message ||
            data?.error ||
            `Erro HTTP ${res.status} (${res.statusText})`;
          throw new Error(msg);
        }

        const blob = await res.blob();

        // tenta pegar filename do header
        const cd = res.headers.get("content-disposition") || "";
        const match = cd.match(/filename="([^"]+)"/i);
        const filename = (
          match?.[1] || `import-entregas-${dateISO}.xlsx`
        ).trim();

        // baixa no navegador
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);

        toast.success("Planilha gerada e baixada!");
        return { success: true, filename };
      } catch (e: any) {
        const msg = e?.message || "Erro ao baixar planilha";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  const finalizarPagamento = useCallback(
    async (agendamentoId: number, payload: FinalizarPagamentoInput) => {
      setLoading(true);
      setError("");
      try {
        return await fetchJson<{
          success: boolean;
          pedidoId: number;
          agendamentoId: number;
        }>(`${baseUrl}/${agendamentoId}/finalizar-pagamento`, {
          method: "POST",
          body: JSON.stringify({
            formaPagamento: payload.formaPagamento,
            senhaAutorizacao: payload.senhaAutorizacao,
            planoClienteIds: payload.planoClienteIds,
          }),
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao finalizar pagamento";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const conciliarPagamento = useCallback(
    async (pagamentoId: number, conciliado: boolean = true, valorConferido?: number) => {
      setLoading(true);
      setError("");
      try {
        return await fetchJson<{
          success: boolean;
          pagamentoId: number;
          pedidoId: number;
          agendamentoId: number | null;
          conciliado: boolean;
        }>(`${baseUrl}/pagamentos/${pagamentoId}/conciliar`, {
          method: "POST",
          body: JSON.stringify({ conciliado, valorConferido }),
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao conciliar pagamento";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const marcarPagamentoNaoPago = useCallback(
    async (pagamentoId: number) => {
      setLoading(true);
      setError("");
      try {
        return await fetchJson<{
          success: boolean;
          pagamentoId: number;
          pedidoId: number;
          agendamentoId: number | null;
        }>(`${baseUrl}/pagamentos/${pagamentoId}/nao-pago`, {
          method: "POST",
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao marcar pagamento como não pago";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const integrarEntrega = useCallback(async (id: number) => {
    return fetchJson<{ ok: boolean; skipped: boolean; entregaIdExterno?: string; reason?: string }>(`${baseUrl}/${id}/integrar-entrega`, { method: "POST" });
  }, [baseUrl]);

  const integrarEntregasDoDia = useCallback(
    async (date?: string) => {
      const dateISO = date && date.trim() ? date : toISODateOnly(new Date());

      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ date: dateISO });

        return await fetchJson<{
          success: boolean;
          date: string;
          totalEncontrados: number;
          ok: number;
          ignorados: number;
          fail: number;
          errors: { agendamentoId: number; error: string }[];
        }>(`${baseUrl}/integrar-entregas-do-dia${qs}`, {
          method: "POST",
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao integrar entregas do dia";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  const createAgendamento = useCallback(
    async (payload: CreateAgendamentoInput) => {
      setLoading(true);
      setError("");
      try {
        const body = {
          clienteId: Number(payload.clienteId),
          pedidosPublicosIds: (payload.pedidosPublicosIds || []).map(Number).filter((id) => Number.isFinite(id) && id > 0),
          planosCompradosIds: (payload.planosCompradosIds || []).map(Number).filter((id) => Number.isFinite(id) && id > 0),
          ajustesTaxasPlano: payload.ajustesTaxasPlano,
          tipo: payload.tipo,
          data:
            payload.data instanceof Date
              ? payload.data.toISOString()
              : payload.data,
          dataEntregaCongelada:
            payload.dataEntregaCongelada instanceof Date
              ? payload.dataEntregaCongelada.toISOString()
              : payload.dataEntregaCongelada || undefined,
          congelarSubtipo: payload.tipo === "CONGELAR" ? payload.congelarSubtipo || undefined : undefined,
          faixaHorario: payload.faixaHorario,
          endereco: payload.endereco,
          entregaLatitude: payload.entregaLatitude,
          entregaLongitude: payload.entregaLongitude,
          regiao: payload.regiao,
          observacoes: payload.observacoes,
          formaPagamento: payload.formaPagamento,
          senhaAutorizacao: payload.senhaAutorizacao,
          voucherCodigo: payload.voucherCodigo?.trim() || undefined,
          cupomId: payload.cupomId ? Number(payload.cupomId) : undefined,
          formaPagamentoTaxaVoucher: payload.formaPagamentoTaxaVoucher,
          formaPagamentoRestanteVoucher: payload.formaPagamentoRestanteVoucher,
          voucherGruposPedido: Array.from(new Set([
            ...(payload.voucherGruposPedido || []).map(String).map((item) => item.trim()),
            ...(payload.itens || [])
              .filter((item) => !!item.voucher)
              .map((item) => String(item.grupoPedido || "").trim()),
          ].filter(Boolean))),
          pagamentoJaRealizado: !!payload.pagamentoJaRealizado,
          usarCredito: payload.usarCredito === true,
          valorDescontoManual: Number(payload.valorDescontoManual || 0),
          motivoDescontoManual: payload.motivoDescontoManual?.trim() || undefined,
          cobrarTaxaEntrega: payload.cobrarTaxaEntrega,
          abaterTaxaEntregaPlano: payload.abaterTaxaEntregaPlano,
          itens: (payload.itens || []).map((it) => ({
            tipoItem: it.tipoItem === "PERSONALIZADA" ? "PERSONALIZADA" : it.tipoItem === "SALGADO" ? "SALGADO" : it.tipoItem === "CONGELADA" ? "CONGELADA" : "PADRAO",
            tamanhoId: it.tamanhoId != null && it.tamanhoId !== "" ? Number(it.tamanhoId) : null,
            salgadoId: it.salgadoId != null && it.salgadoId !== "" ? Number(it.salgadoId) : null,
            congeladaId: it.congeladaId != null && it.congeladaId !== "" ? Number(it.congeladaId) : null,
            quantidade: Number(it.quantidade),

            destinatarioNome: it.destinatarioNome?.trim() || undefined,
            grupoPedido: it.grupoPedido?.trim() || undefined,
            incluirRateioEntrega: it.incluirRateioEntrega !== false,
            observacaoItem: it.observacaoItem?.trim() || undefined,

            opcaoId: it.opcaoId != null ? Number(it.opcaoId) : null,

            carboId: it.carboId != null ? Number(it.carboId) : null,
            proteinaId: it.proteinaId != null ? Number(it.proteinaId) : null,
            legumeId: it.legumeId != null ? Number(it.legumeId) : null,
            feijaoId: it.feijaoId != null ? Number(it.feijaoId) : null,
            complementoId: it.complementoId != null ? Number(it.complementoId) : null,

            trocaCarboId: it.trocaCarboId != null ? Number(it.trocaCarboId) : null,
            trocaProteinaId: it.trocaProteinaId != null ? Number(it.trocaProteinaId) : null,
            trocaLegumeId: it.trocaLegumeId != null ? Number(it.trocaLegumeId) : null,

            zerarLegume: !!it.zerarLegume,
            adicionarFeijao: !!it.adicionarFeijao,
            adicionarPure: !!it.adicionarPure,
            adicionarLegumes: !!it.adicionarLegumes,
            adicionarArroz: !!it.adicionarArroz,

            carboGramas: Number(it.carboGramas || 0),
            proteinaGramas: Number(it.proteinaGramas || 0),
            legumeGramas: Number(it.legumeGramas || 0),
            feijaoGramas: Number(it.feijaoGramas || 0),
            complementoGramas: Number(it.complementoGramas || 0),

            precoUnit: it.precoUnit != null ? Number(it.precoUnit) : null,
            usarPlano: !!it.usarPlano,
            voucher: !!it.voucher,
          })),
        };

        return await fetchJson<{ pedidoId: number; agendamentoId: number;
          entregaIntegracao?: { status: "PAUSADA" | "NAO_CONFIGURADA" | "IGNORADA" | "SINCRONIZADA" | "PENDENTE"; message?: string } | null }>(
          baseUrl,
          { method: "POST", body: JSON.stringify(body) },
        );
      } catch (e: any) {
        const msg = e?.message || "Erro ao criar agendamento";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const estimarTaxaEntrega = useCallback(
    async (params: { clienteId: number; latitude?: number; longitude?: number }) => {
      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({
          clienteId: Number(params.clienteId),
          latitude: params.latitude != null ? Number(params.latitude) : undefined,
          longitude: params.longitude != null ? Number(params.longitude) : undefined,
        });

        return await fetchJson<EstimarTaxaResponse>(
          `${baseUrl}/estimar-taxa${qs}`,
          { method: "GET" },
        );
      } catch (e: any) {
        const msg = e?.message || "Erro ao estimar taxa de entrega";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );
  const updateAgendamento = useCallback(
    async (id: number, payload: UpdateAgendamentoInput) => {
      setLoading(true);
      setError("");
      try {
        const body: any = { ...payload };
        if (body.data instanceof Date) body.data = body.data.toISOString();
        if (body.dataEntregaCongelada instanceof Date) {
          body.dataEntregaCongelada = body.dataEntregaCongelada.toISOString();
        }

        if (Array.isArray(body.itens)) {
          body.itens = body.itens.map((it: any) => ({
            tipoItem: it.tipoItem === "PERSONALIZADA" ? "PERSONALIZADA" : it.tipoItem === "SALGADO" ? "SALGADO" : it.tipoItem === "CONGELADA" ? "CONGELADA" : "PADRAO",
            tamanhoId: it.tamanhoId != null && it.tamanhoId !== "" ? Number(it.tamanhoId) : null,
            salgadoId: it.salgadoId != null && it.salgadoId !== "" ? Number(it.salgadoId) : null,
            congeladaId: it.congeladaId != null && it.congeladaId !== "" ? Number(it.congeladaId) : null,
            quantidade: Number(it.quantidade),

            destinatarioNome: it.destinatarioNome?.trim() || undefined,
            grupoPedido: it.grupoPedido?.trim() || undefined,
            incluirRateioEntrega: it.incluirRateioEntrega !== false,
            observacaoItem: it.observacaoItem?.trim() || undefined,

            opcaoId: it.opcaoId != null && it.opcaoId !== "" ? Number(it.opcaoId) : null,

            carboId: it.carboId != null && it.carboId !== "" ? Number(it.carboId) : null,
            proteinaId: it.proteinaId != null && it.proteinaId !== "" ? Number(it.proteinaId) : null,
            legumeId: it.legumeId != null && it.legumeId !== "" ? Number(it.legumeId) : null,
            feijaoId: it.feijaoId != null && it.feijaoId !== "" ? Number(it.feijaoId) : null,
            complementoId: it.complementoId != null && it.complementoId !== "" ? Number(it.complementoId) : null,

            trocaCarboId: it.trocaCarboId != null && it.trocaCarboId !== "" ? Number(it.trocaCarboId) : null,
            trocaProteinaId: it.trocaProteinaId != null && it.trocaProteinaId !== "" ? Number(it.trocaProteinaId) : null,
            trocaLegumeId: it.trocaLegumeId != null && it.trocaLegumeId !== "" ? Number(it.trocaLegumeId) : null,

            zerarLegume: !!it.zerarLegume,
            adicionarFeijao: !!it.adicionarFeijao,
            adicionarPure: !!it.adicionarPure,
            adicionarLegumes: !!it.adicionarLegumes,
            adicionarArroz: !!it.adicionarArroz,

            carboGramas: Number(it.carboGramas || 0),
            proteinaGramas: Number(it.proteinaGramas || 0),
            legumeGramas: Number(it.legumeGramas || 0),
            feijaoGramas: Number(it.feijaoGramas || 0),
            complementoGramas: Number(it.complementoGramas || 0),

            precoUnit: it.precoUnit != null && it.precoUnit !== "" ? Number(it.precoUnit) : null,
            usarPlano: !!it.usarPlano,
            voucher: !!it.voucher,
          }));
        }
        if (Array.isArray(body.voucherGruposPedido) || Array.isArray(body.itens)) {
          body.voucherGruposPedido = Array.from(new Set([
            ...(body.voucherGruposPedido || []).map(String).map((item: string) => item.trim()),
            ...(body.itens || [])
              .filter((item: any) => !!item.voucher)
              .map((item: any) => String(item.grupoPedido || "").trim()),
          ].filter(Boolean)));
        }

        return await fetchJson<any>(`${baseUrl}/${id}`, {
          method: "PUT",
          body: JSON.stringify(body),
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao atualizar agendamento";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  const deleteAgendamento = useCallback(
    async (id: number, senhaExclusao: string) => {
      setLoading(true);
      setError("");
      try {
        return await fetchJson<{ success: boolean }>(`${baseUrl}/${id}`, {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ senhaExclusao }),
        });
      } catch (e: any) {
        const msg = e?.message || "Erro ao remover agendamento";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  // ajudinhas
  const utils = useMemo(
    () => ({
      toISODateOnly,
    }),
    [],
  );
  const getPendentes = useCallback(
    async <T = any>(
      query: {
        date?: string;
        q?: string;
        page?: number;
        pageSize?: number;
      } = {},
    ) => {
      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ ...query });
        return await fetchJson<AgendamentosListResponse<T>>(
          `${baseUrl}/pendentes${qs}`,
          {
            method: "GET",
          },
        );
      } catch (e: any) {
        const msg = e?.message || "Erro ao listar pendentes";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  const getHistorico = useCallback(
    async <T = any>(
      query: {
        date?: string;
        q?: string;
        page?: number;
        pageSize?: number;
      } = {},
    ) => {
      setLoading(true);
      setError("");
      try {
        const qs = buildQueryString({ ...query });
        return await fetchJson<AgendamentosListResponse<T>>(
          `${baseUrl}/historico${qs}`,
          {
            method: "GET",
          },
        );
      } catch (e: any) {
        const msg = e?.message || "Erro ao listar histórico";
        setError(msg);
        showError(msg);
        throw e;
      } finally {
        setLoading(false);
      }
    },
    [baseUrl, showError],
  );

  return {
    loading,
    error,
    clearError,

    finalizarPagamento,
    conciliarPagamento,
    marcarPagamentoNaoPago,
    getPedidosPendentes,
    getPagamentosParaConciliar,
    getHistorico,
    baixarXlsxImportEntregasDoDia,
    getAgendamentos,
    getAgendamentoById,
    getUltimoAgendamentoCliente,
    createAgendamento,
    updateAgendamento,
    deleteAgendamento,
    estimarTaxaEntrega,
    integrarEntregasDoDia,
    integrarEntrega,
    utils,
  };
}
