"use client";

import { ratearEntregaPorPedido } from "@/lib/rateio-entrega";

import { useEffect, useMemo, useRef, useState } from "react";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  CalendarIcon,
  FileText,
  MapPin,
  Phone,
  Trash,
  TruckIcon,
  User,
  CreditCard,
  ChevronDown,
  FileDown,
  LayoutDashboard,
  Clock,
  Package,
  Wallet,
  CheckCircle2,
  Send,
  Check,
  MessageCircle,
  Copy,
  Printer,
  Search,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Header } from "@/components/header";
import { NovoAgendamentoNovoLayout } from "./agendamento-cadastro";
import { useOpcoesDoCardapio } from "@/hooks/useOpcoesDoCardapio";
import { useClientes } from "@/hooks/useClientes";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { useCardapios } from "@/hooks/useCardapios";
import { toast as sonnerToast } from "sonner";
import { useRelatorioPreparosDia } from "@/hooks/useRelatorioPreparosDia";
import { useRelatorioPedidosDia } from "@/hooks/useRelatorioPedidosDia";
import { useRelatorioMontadoresRotas } from "@/hooks/useRelatorioMontadoresRotas";
import { RelatorioMensalTipo, useRelatorioMensalMarmitas } from "@/hooks/useRelatorioMensalMarmitas";
import { usePreparosSelecionaveis } from "@/hooks/usePreparosSelecionaveis";
import { useSalgados } from "@/hooks/useSalgados";
import { apiFetch } from "@/hooks/api";
import { useCongeladas } from "@/hooks/useCongeladas";
import { usePlanosCliente } from "@/hooks/usePlanosCliente";
import { useRegrasPersonalizadas } from "@/hooks/useRegrasPersonalizadas";
import { cn } from "@/lib/utils";
import dynamic from "next/dynamic";
import { RetiradaAgendamento } from "@/components/retirada-agendamento";
import { HistoricoRetiradas } from "@/components/historico-retiradas";
const MapaAgendamentos = dynamic(() => import("@/components/mapa-agendamentos"), { ssr: false, loading: () => <p>Preparando mapa…</p> });
import { MercadoPagoPedido } from "@/components/mercadopago-pedido";
import { PixAgendamento } from "@/components/pix-agendamento";
import { gerarPixAgendamento, mensagemPixAgendamento } from "@/lib/pix-agendamento";
type Agendamento = {
  id: string;
  pedidoId?: number | string;
  numeroPedido: string;
  cliente: string;
  tipoEntrega: "NAO_DEFINIR" | "ENTREGA" | "RETIRADA" | "CONGELAR";
  congelarSubtipo?: "ENTREGA" | "RETIRADA" | null;
  data?: string;
  dataEntregaCongelada?: string | null;
  faixaHorario: string;
  endereco: string;
  zona:
  | "CENTRO"
  | "ZONA SUL"
  | "ZONA NORTE"
  | "ZONA OESTE"
  | "ZONA LESTE"
  | "CAMBÉ"
  | "IBIPORÃ";
  telefone: string;
  quantidade: number;
  quantidadeLabel?: string;
  formaPagamento: string;
  formaPagamentoTaxaVoucher?: string | null;
  formaPagamentoRestanteVoucher?: string | null;
  agendamentoId?: number;
  pagamentos?: any[];
  taxaVoucherPaga?: boolean;
  voucherCodigo?: string;
  entregador: string;
  observacoes?: string;
  precisaTroco?: boolean;
  trocoPara?: number | null;

  valorPedido?: number;
  valorPedidoProporcional?: number;
  valorTaxa?: number;
  cobrarTaxaEntrega?: boolean;
  valorTotal?: number;
  valorDescontos?: number;
  valorDescontoPlanoItens?: number;
  valorDescontoVoucher?: number;
  valorCreditoAplicado?: number;
  valorDescontoManual?: number;
  motivoDescontoManual?: string | null;
  cupomId?: number | null;
  cupomNome?: string | null;
  cupomPercentual?: number | null;
  valorDescontoCupom?: number;
  valorTotalFinal?: number;
  valorPlanosComprados?: number;
  valorPlanosCompradosPendente?: number;
  planosComprados?: { id?: number; nome: string; valor: number; valorPlano: number; valorTaxas: number; taxasEntregaCompradas: number; pago: boolean; createdAt?: string | Date }[];
  taxaEntregaAbatidaPlano?: boolean;
  usouPlano?: boolean;
  saldoMarmitasAposPedido?: number | null;
  planosAtivos?: { tamanho: string; saldo: number }[];
  saldoTaxasEntrega?: number;
  adicionaisConsumidosPlano?: number;
  saldoAdicionaisPlano?: number;

  itens: {
    id?: string;
    groupId?: string;
    incluirRateioEntrega?: boolean;
    tipoItem?: string;
    salgadoId?: string;
    nome: string;
    tamanho: string;
    quantidade: number;
    valor?: number;
    usarPlano: boolean;
    destinatarioNome?: string;
    observacaoItem?: string;
    carbo?: string;
    carboGramas?: number;
    proteina?: string;
    proteinaGramas?: number;
    legume?: string;
    legumeGramas?: number;
    feijao?: string;
    feijaoGramas?: number;
    complemento?: string;
    complementoGramas?: number;
    adicionarFeijao?: boolean;
    adicionarPure?: boolean;
    adicionarLegumes?: boolean;
    adicionarArroz?: boolean;
    trocaCarbo?: string;
    trocaProteina?: string;
    trocaLegume?: string;
    zerarLegume?: boolean;
    trocas?: string;
  }[];
  _raw?: any;
};

function temPixPendente(ag?: Agendamento | null) {
  if (!ag) return false;
  const pagamentos = ag._raw?.pedido?.pagamentos || ag.pagamentos || ag._raw?.pagamentos || [];
  return pagamentos.some((p: any) => p.forma === "PIX" && p.status === "PENDENTE" && Number(p.valor) > 0);
}

function temLinkPendente(ag?: Agendamento | null) {
  const pagamentos = ag?._raw?.pedido?.pagamentos || ag?.pagamentos || ag?._raw?.pagamentos || [];
  return pagamentos.some((p: any) => p.forma === "LINK" && p.status === "PENDENTE" && Number(p.valor) > 0);
}
function pedidoIdMercadoPago(ag: Agendamento) {
  return Number(ag._raw?.pedidoId ?? ag.pedidoId ?? ag._raw?.pedido?.id);
}

const ROTAS_ENTREGA = [
  { id: 1, label: "ROTA 1", intervalo: "13:00-15:00", start: 13 * 60, end: 15 * 60, color: "#ef4444" },
  { id: 2, label: "ROTA 2", intervalo: "15:00-17:00", start: 15 * 60, end: 17 * 60, color: "#f97316" },
  { id: 3, label: "ROTA 3", intervalo: "17:00-18:00", start: 17 * 60, end: 18 * 60, color: "#22c55e" },
  { id: 4, label: "ROTA 4", intervalo: "18:00-20:30", start: 18 * 60, end: 20 * 60 + 30, color: "#3b82f6" },
  { id: 5, label: "ROTA 5", intervalo: "19:00-19:30", start: 19 * 60, end: 19 * 60 + 30, color: "#8b5cf6" },
];

function horarioInicioEmMinutos(faixaHorario: string) {
  const inicio = String(faixaHorario || "").split("-")[0] || "";
  const [h, m] = inicio.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

function horarioFimEmMinutos(faixaHorario: string) {
  const fim = String(faixaHorario || "").split("-")[1] || "";
  const [h, m] = fim.split(":").map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return Number.MAX_SAFE_INTEGER;
  return h * 60 + m;
}

function getRotaAgendamento(agendamento: Agendamento) {
  if (agendamento.tipoEntrega === "ENTREGA" && agendamento.faixaHorario?.trim() === "19:00-19:30") {
    return ROTAS_ENTREGA[4];
  }
  if (agendamento.tipoEntrega === "CONGELAR") {
    return ROTAS_ENTREGA[3];
  }
  const inicio = horarioInicioEmMinutos(agendamento.faixaHorario);
  if (inicio == null) return null;
  const rota = ROTAS_ENTREGA.find((item) => inicio >= item.start && inicio < item.end);
  if (rota) return rota;
  if (agendamento.tipoEntrega === "RETIRADA") {
    if (inicio < ROTAS_ENTREGA[0].start) return ROTAS_ENTREGA[0];
    return ROTAS_ENTREGA[3];
  }
  return null;
}

function getWhatsappUrl(telefone: string, mensagem: string) {
  const digits = String(telefone || "").replace(/\D/g, "");
  if (!digits) return null;
  const phone = digits.startsWith("55") ? digits : `55${digits}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(mensagem)}`;
}

function calcularTotalExibidoAgendamento(agendamento: Partial<Agendamento>) {
  const valorPlanosComprados = Number(agendamento.valorPlanosComprados || 0);
  if (valorPlanosComprados > 0) {
    const subtotalItens = Math.max(
      Number(agendamento.valorPedido || 0),
      Number(agendamento.valorDescontoPlanoItens || 0),
    );
    const valorItensForaPlano = Math.max(0, subtotalItens - Number(agendamento.valorDescontoPlanoItens || 0));
    const valorAdicionaisPlano = Number(agendamento.adicionaisConsumidosPlano || 0) * 2;
    const valorEntrega = agendamento.taxaEntregaAbatidaPlano ? 0 : Number(agendamento.valorTaxa || 0);

    return Math.max(
      0,
      valorItensForaPlano -
        valorAdicionaisPlano +
        valorEntrega +
        valorPlanosComprados -
        Number(agendamento.valorDescontoManual || 0) -
        Number(agendamento.valorDescontoCupom || 0) -
        Number(agendamento.valorDescontoVoucher || 0) -
        Number(agendamento.valorCreditoAplicado || 0),
    );
  }

  return Number(agendamento.valorTotalFinal ?? agendamento.valorTotal ?? 0);
}

function getFormaTaxaVoucher(agendamento?: any, forma?: string | null) {
  const pagamentos = agendamento?._raw?.pedido?.pagamentos ?? agendamento?._raw?.pagamentos ?? agendamento?.pagamentos ?? [];
  const formaDireta = agendamento?.formaPagamentoTaxaVoucher ?? agendamento?._raw?.pedido?.formaPagamentoTaxaVoucher ?? agendamento?._raw?.formaPagamentoTaxaVoucher;

  if (formaDireta) return String(formaDireta);
  if (forma === "VOUCHER_TAXA_PIX") return "PIX";
  if (forma === "VOUCHER_TAXA_DINHEIRO") return "DINHEIRO";
  if (forma === "VOUCHER_TAXA_CARTAO") {
    const pagamentoCartao = pagamentos.find((pagamento: any) =>
      (pagamento.forma === "DEBITO" || pagamento.forma === "CREDITO") &&
      Number(pagamento.valor || 0) > 0 &&
      !pagamento.voucherId,
    );
    return pagamentoCartao?.forma || "CREDITO";
  }

  const pagamentoTaxa = pagamentos.find((pagamento: any) =>
    pagamento.forma !== "VOUCHER" &&
    pagamento.forma !== "PLANO" &&
    pagamento.forma !== "A_DEFINIR" &&
    Number(pagamento.valor || 0) > 0 &&
    !pagamento.voucherId,
  );
  return pagamentoTaxa?.forma ? String(pagamentoTaxa.forma) : null;
}

function getLabelPagamento(forma: string, agendamento?: any): string {
  if (String(forma || "").includes(" + ")) {
    return String(forma)
      .split(" + ")
      .map((parte) => getLabelPagamento(parte.trim()))
      .join(" + ");
  }
  const isVoucher = forma === "VOUCHER" || forma?.startsWith("VOUCHER_") || agendamento?.formaPagamento === "VOUCHER";

  if (isVoucher) {
    const taxaForma = agendamento?.formaPagamentoTaxaVoucher || (forma === "VOUCHER_TAXA_PIX" ? "PIX" : forma === "VOUCHER_TAXA_DINHEIRO" ? "DINHEIRO" : forma === "VOUCHER_TAXA_CARTAO" ? "CREDITO" : null);
    const sufixoTaxa = taxaForma && taxaForma !== "A_DEFINIR" ? ` + ${taxaForma === "CREDITO" ? "Cartão" : taxaForma}` : "";
    return `VOUCHER${sufixoTaxa}`;
  }

  const labels: Record<string, string> = {
    A_DEFINIR: "Não definido",
    DINHEIRO: "Dinheiro",
    CREDITO: "Cartão de crédito",
    DEBITO: "Cartão de débito",
    VALE_ALIMENTACAO: "Vale Alimentação",
    VALE_REFEICAO: "Vale Refeição",
    PIX: "PIX",
    LINK: "Link de pagamento",
    VOUCHER: "Voucher",
    PLANO: "Plano",
    TROCA: "Troca",
    BONIFICACAO: "Bonificação",
    VOUCHER_TAXA_DINHEIRO: "Voucher + Dinheiro",
    VOUCHER_TAXA_CARTAO: "Voucher + Cartão",
    VOUCHER_TAXA_PIX: "Voucher + PIX",
  };
  return labels[forma] || forma || "-";
}

function normalizarBusca(texto: string) {
  return String(texto || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getLabelTipoEntrega(tipo: string) {
  const labels: Record<string, string> = {
    NAO_DEFINIR: "A definir",
    ENTREGA: "Entrega",
    RETIRADA: "Retirada",
    CONGELAR: "Congelar",
  };
  return labels[tipo] || tipo || "-";
}

function moneyBr(value?: number | null) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getLabelPagamentoConfirmacao(agendamento: Agendamento) {
  if (agendamento.formaPagamento !== "VOUCHER" && !Number(agendamento.valorDescontoVoucher || 0)) {
    return getLabelPagamento(agendamento.formaPagamento);
  }
  const taxa = getFormaTaxaVoucher(agendamento, agendamento.formaPagamento) || "A_DEFINIR";
  const valorTaxa = Number(agendamento.valorTotalFinal ?? agendamento.valorTaxa ?? 0);
  const sufixoTaxa = valorTaxa > 0 && taxa !== "A_DEFINIR"
    ? ` - ${moneyBr(valorTaxa)} ${taxa}`
    : "";
  return `VOUCHER${sufixoTaxa}`;
}


function ordenarAgendamentosRota(rows: Agendamento[]) {
  return [...rows].sort((a, b) => {
    const prioridadeTipo = (agendamento: Agendamento) => agendamento.tipoEntrega === "RETIRADA" ? 0 : 1;
    const diffTipo = prioridadeTipo(a) - prioridadeTipo(b);
    if (diffTipo !== 0) return diffTipo;
    return horarioFimEmMinutos(a.faixaHorario) - horarioFimEmMinutos(b.faixaHorario);
  });
}

function montarDadosEdicaoAgendamento(agendamento: Agendamento) {
  const raw = agendamento._raw || {};
  const pedido = raw.pedido || {};
  const pagamentos = pedido.pagamentos ?? raw.pagamentos ?? [];
  const voucherCodigo =
    String(agendamento.voucherCodigo || "").trim() ||
    String(pagamentos.find((pagamento: any) => String(pagamento.voucherCodigo || "").trim())?.voucherCodigo || "").trim();
  const formaPagamentoBruta = String(
    agendamento.formaPagamento || pedido.formaPagamento || raw.formaPagamento || "A_DEFINIR"
  );
  const formaPagamento = formaPagamentoBruta.startsWith("VOUCHER") ? "VOUCHER" : formaPagamentoBruta;
  const formaPagamentoTaxaVoucher =
    pedido.formaPagamentoTaxaVoucher ??
    raw.formaPagamentoTaxaVoucher ??
    (formaPagamentoBruta.includes("PIX")
      ? "PIX"
      : formaPagamentoBruta.includes("DINHEIRO")
        ? "DINHEIRO"
        : formaPagamentoBruta.includes("CREDITO") || formaPagamentoBruta.includes("CARTAO")
          ? "CREDITO"
          : null);
  const formaPagamentoRestanteVoucher =
    pedido.formaPagamentoRestanteVoucher ??
    raw.formaPagamentoRestanteVoucher ??
    formaPagamentoTaxaVoucher ??
    null;
  const formaCobranca = formaPagamento === "VOUCHER" ? formaPagamentoTaxaVoucher : formaPagamento;
  const pagamentoJaRealizado = (formaCobranca === "PIX" || formaCobranca === "LINK") &&
    pagamentos.some((pagamento: any) => pagamento.forma === formaCobranca && pagamento.status === "CONFIRMADO");
  return {
    ...raw,
    clienteId: pedido.clienteId ?? raw.clienteId,
    planosCompradosExibidos: agendamento.planosComprados,
    pedido: {
      ...pedido,
      clienteId: pedido.clienteId ?? raw.clienteId,
      cupomId: agendamento.cupomId ?? pedido.cupomId ?? raw.cupomId ?? null,
      cupomNome: agendamento.cupomNome ?? pedido.cupomNome ?? raw.cupomNome ?? null,
      cupomPercentual: agendamento.cupomPercentual ?? pedido.cupomPercentual ?? raw.cupomPercentual ?? null,
      itens: pedido.itens ?? raw.itens ?? [],
    },
    tipoEntrega: agendamento.tipoEntrega,
    tipo: agendamento.tipoEntrega,
    data: raw.data ?? agendamento.data,
    dataEntregaCongelada: raw.dataEntregaCongelada ?? agendamento.dataEntregaCongelada ?? null,
    congelarSubtipo: raw.congelarSubtipo ?? agendamento.congelarSubtipo ?? null,
    faixaHorario: agendamento.faixaHorario,
    endereco: raw.endereco ?? agendamento.endereco,
    regiao: raw.regiao ?? agendamento.zona ?? null,
    observacoes: pedido.observacoes ?? agendamento.observacoes ?? "",
    precisaTroco: pedido.precisaTroco ?? agendamento.precisaTroco ?? false,
    trocoPara: pedido.trocoPara ?? agendamento.trocoPara ?? null,
    formaPagamento,
    formaPagamentoTaxaVoucher,
    formaPagamentoRestanteVoucher,
    voucherCodigo,
    valorDescontoVoucher: agendamento.valorDescontoVoucher ?? raw.valorDescontoVoucher ?? 0,
  };
}

function toast({
  title,
  description,
  variant,
}: {
  title: string;
  description?: string;
  variant?: "destructive";
}) {
  if (variant === "destructive") {
    return sonnerToast.error(title, { description });
  }
  return sonnerToast.success(title, { description });
}

function escaparHtml(value: unknown) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

export default function Agendamentos() {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [sincronizandoEntregas, setSincronizandoEntregas] = useState(false);
  const sincronizacaoEmAndamento = useRef(false);
  const [resultadoSincronizacao, setResultadoSincronizacao] = useState<{
    date: string; totalEncontrados: number; ok: number; ignorados: number; fail: number;
    errors: { agendamentoId: number; error: string }[];
  } | null>(null);
  const [cadastroOpen, setCadastroOpen] = useState(false);
  const {
    clientes,
    filteredClientes,
    loading: loadingClientes,
    saving: savingClientes,
    refresh: refreshClientes,
    createCliente,
    updateCliente,
  } = useClientes();
  useEffect(() => {
    if (cadastroOpen) void refreshClientes();
  }, [cadastroOpen, refreshClientes]);
  const { cardapios, loading: loadingCardapios } = useCardapios();
  const cardapioAtivo = cardapios.find((c) => c.ativo) ?? null;
  const {
    data: relatorioPreparos,
    loading: loadingRelatorioPreparos,
    downloading: downloadingPreparos,
    error: errorRelatorioPreparos,
    getRelatorio,
    downloadDocx: downloadPreparosDocx,
  } = useRelatorioPreparosDia();

  const {
    downloadDocx: downloadPedidosDocx,
    downloadCozinhaDocx: downloadPedidosCozinhaDocx,
    downloadClientesMarmitasDocx,
    downloading: downloadingPedidos,
    error: errorPedidosDocx,
  } = useRelatorioPedidosDia();
  const {
    abrirCupomElgin,
    downloading: downloadingMontadoresRotas,
    error: errorMontadoresRotas,
  } = useRelatorioMontadoresRotas();
  const {
    data: relatorioMensal,
    loading: loadingRelatorioMensal,
    error: errorRelatorioMensal,
    getRelatorioMensal,
  } = useRelatorioMensalMarmitas();
  const { opcoes, loading: loadingOpcoes } = useOpcoesDoCardapio(
    cardapioAtivo?.id,
  );
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [buscaAgendamento, setBuscaAgendamento] = useState("");
  const {
    createAgendamento,
    updateAgendamento,
    getAgendamentos,
    getAgendamentoById,
    deleteAgendamento,
    integrarEntregasDoDia,
    integrarEntrega,
    baixarXlsxImportEntregasDoDia,
    loading,
    error,
    utils,
  } = useAgendamentos();
  const {
    listPlanosNaoPagos,
    marcarPlanoComoPago,
    saving: savingPlanoCliente,
  } = usePlanosCliente();
  const [planosNaoPagos, setPlanosNaoPagos] = useState<any[]>([]);
  const [loadingPlanosNaoPagos, setLoadingPlanosNaoPagos] = useState(false);
  const [agendamentoSelecionado, setAgendamentoSelecionado] =
    useState<Agendamento | null>(null);
  const [detalhesDialogOpen, setDetalhesDialogOpen] = useState(false);
  const [producaoSheetOpen, setProducaoSheetOpen] = useState(false);
  const [modoEdicao, setModoEdicao] = useState(false);
  const [agendamentoEditandoId, setAgendamentoEditandoId] = useState<
    number | null
  >(null);
  const [dadosEdicao, setDadosEdicao] = useState<any>(null);
  const [modoOrcamento, setModoOrcamento] = useState(false);

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("orcamento") !== "1") return;
    setModoOrcamento(true);
    setModoEdicao(false);
    setAgendamentoEditandoId(null);
    setDadosEdicao(null);
    setCadastroOpen(true);
  }, []);

  useEffect(() => {
    const raw = sessionStorage.getItem("fitgarden:pedido-publico-agendamento");
    if (!raw) return;
    try {
      const pedidoRecebido = JSON.parse(raw);
      setModoEdicao(false);
      setAgendamentoEditandoId(null);
      setDadosEdicao(pedidoRecebido);
      setCadastroOpen(true);
    } finally {
      sessionStorage.removeItem("fitgarden:pedido-publico-agendamento");
    }
  }, []);

  const { preparos, loading: loadingPreparos } = usePreparosSelecionaveis();
  const { salgados } = useSalgados();
  const { congeladas } = useCongeladas();
  const { regras } = useRegrasPersonalizadas();
  const [preparoSheetOpen, setPreparoSheetOpen] = useState(false);
  const [relatorioMensalSheetOpen, setRelatorioMensalSheetOpen] = useState(false);
  const [relatorioMensalInicio, setRelatorioMensalInicio] = useState(() => {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-01`;
  });
  const [relatorioMensalFim, setRelatorioMensalFim] = useState(() => utils.toISODateOnly(new Date()));
  const [relatorioMensalTipo, setRelatorioMensalTipo] = useState<RelatorioMensalTipo>("todos");
  const loadPlanosNaoPagos = async () => {
    setLoadingPlanosNaoPagos(true);
    try {
      const data = await listPlanosNaoPagos();
      setPlanosNaoPagos(data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingPlanosNaoPagos(false);
    }
  };

  const planosNaoPagosDoDia = useMemo(() => {
    const selected = utils.toISODateOnly(selectedDate);
    return planosNaoPagos.filter((plano) => {
      if (!plano.createdAt) return false;
      return utils.toISODateOnly(new Date(plano.createdAt)) === selected;
    });
  }, [planosNaoPagos, selectedDate, utils]);

  const agendamentosFiltrados = useMemo(() => {
    const termos = normalizarBusca(buscaAgendamento).split(/\s+/).filter(Boolean);
    if (!termos.length) return agendamentos;
    return agendamentos.filter((agendamento) => {
      const texto = normalizarBusca([
        agendamento.cliente,
        agendamento.telefone,
        agendamento.numeroPedido,
        agendamento.endereco,
      ].join(" "));
      return termos.every((termo) => texto.includes(termo));
    });
  }, [agendamentos, buscaAgendamento]);

  const agendamentosPorRota = useMemo(() => {
    const contarMarmitas = (lista: Agendamento[]) => lista.reduce((total, agendamento) => (
      total + agendamento.itens
        .filter((item) => item.tipoItem !== "SALGADO")
        .reduce((subtotal, item) => subtotal + Number(item.quantidade || 0), 0)
    ), 0);
    const grupos = ROTAS_ENTREGA.map((rota) => {
      const agendamentosRota = ordenarAgendamentosRota(
        agendamentosFiltrados.filter((agendamento) => getRotaAgendamento(agendamento)?.id === rota.id),
      );
      return {
        ...rota,
        agendamentos: agendamentosRota,
        totalMarmitas: contarMarmitas(agendamentosRota),
      };
    }).filter((grupo) => grupo.agendamentos.length > 0);
    const semRota = ordenarAgendamentosRota(
      agendamentosFiltrados.filter((agendamento) => !getRotaAgendamento(agendamento)),
    );
    if (semRota.length > 0) {
      grupos.push({
        id: 0,
        label: "SEM ROTA",
        intervalo: "Fora das janelas",
        start: 0,
        end: 0,
        color: "#94a3b8",
        agendamentos: semRota,
        totalMarmitas: contarMarmitas(semRota),
      });
    }
    return grupos;
  }, [agendamentosFiltrados]);

  const totalMarmitasAgendadas = useMemo(() => {
    return agendamentos.reduce((total, agendamento) => {
      return total + agendamento.itens
        .filter((item) => item.tipoItem !== "SALGADO")
        .reduce((subtotal, item) => subtotal + Number(item.quantidade || 0), 0);
    }, 0);
  }, [agendamentos]);

  const handleShowDetalhes = (agendamento: Agendamento) => {
    setAgendamentoSelecionado(agendamento);
    setDetalhesDialogOpen(true);
  };

  const formatIngrediente = (nome?: string, gramas?: number | null, isPersonalizada?: boolean) => {
    if (!nome) return "";
    const qtd = Number(gramas || 0);
    return qtd > 0 ? `${nome} ${qtd}g` : nome;
  };

  const formatarDataAgendamento = (valor?: string | null) => {
    const partes = String(valor || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!partes) return "A DEFINIR";

    const [, ano, mes, dia] = partes;
    const dataLocal = new Date(Number(ano), Number(mes) - 1, Number(dia));
    const diaDaSemana = new Intl.DateTimeFormat("pt-BR", { weekday: "long" })
      .format(dataLocal)
      .toUpperCase();

    return `${diaDaSemana} - ${dia}/${mes}/${ano.slice(-2)}`;
  };

  const montarMensagemConfirmacao = (agendamento: Agendamento) => {
    const primeiraFormaPagamentoDefinida = (...formas: Array<string | null | undefined>) =>
      formas.find((forma) => {
        const valor = String(forma || "").trim();
        return valor && valor !== "A_DEFINIR" && valor !== "NAO_DEFINIDO";
      });

    const faixaHorario = String(agendamento.faixaHorario || "").trim();
    const horarioFormatado = faixaHorario.includes("-")
      ? faixaHorario.split("-").map((parte) => parte.trim()).filter(Boolean).join(" às ")
      : faixaHorario;
    const grupos = new Map<string, { titulo: string; grupoPedido: string; linhas: string[]; totalMarmitas: number; subtotal: number; basePersonalizadas: number; incluirRateioEntrega: boolean }>();
    agendamento.itens.forEach((item) => {
      const personalizada = item.tipoItem === "PERSONALIZADA";
      const detalhes = personalizada
        ? [
            [item.carbo, item.carboGramas],
            [item.proteina, item.proteinaGramas],
            [item.legume, item.legumeGramas],
            [item.feijao, item.feijaoGramas],
            [item.complemento, item.complementoGramas],
          ].filter(([nome, gramas]) => !!nome && Number(gramas || 0) > 0).map(([nome]) => nome)
        : [
            item.carbo,
            item.proteina,
            item.legume,
            item.complemento,
          ].filter(Boolean);
      const descricaoBase = detalhes.length ? detalhes.join(" + ") : item.nome;
      const descricao = descricaoBase;
      const descricaoComArroz = item.adicionarArroz && item.tipoItem !== "PERSONALIZADA"
        ? `${descricao} + ARROZ ADICIONAL`
        : descricao;
      const substituicoes = personalizada
        ? []
        : [
            item.trocaCarbo ? `TROCA DE CARBOIDRATO: ${item.trocaCarbo}` : null,
            item.trocaProteina ? `TROCA DE PROTEÍNA: ${item.trocaProteina}` : null,
            item.zerarLegume
              ? "RETIRAR LEGUMES"
              : item.trocaLegume
                ? `TROCA DE LEGUMES/PURÊ: ${item.trocaLegume}`
                : null,
          ].filter((linha): linha is string => !!linha);
      const pesagens = personalizada
        ? [
            [item.carbo, item.carboGramas],
            [item.proteina, item.proteinaGramas],
            [item.legume, item.legumeGramas],
            [item.feijao, item.feijaoGramas],
            [item.complemento, item.complementoGramas],
          ]
            .filter(([nome, gramas]) => !!nome && Number(gramas || 0) > 0)
            .map(([, gramas]) => Number(gramas))
            .join("/")
        : "";
      const tituloTamanho = personalizada
        ? `PERSONALIZADO${pesagens ? ` ${pesagens}` : ""}`
        : item.tipoItem === "CONGELADA"
        ? `CONGELADAS ${item.tamanho || ""}`.trim()
        : item.tamanho || "Itens";
      const grupo = [tituloTamanho, item.destinatarioNome]
        .filter(Boolean)
        .join(" - ");
      const chaveGrupo = item.groupId || item.id || grupo;
      const dadosGrupo = grupos.get(chaveGrupo) || { titulo: grupo, grupoPedido: String(chaveGrupo), linhas: [], totalMarmitas: 0, subtotal: 0, basePersonalizadas: 0, incluirRateioEntrega: true };
      dadosGrupo.incluirRateioEntrega = dadosGrupo.incluirRateioEntrega && item.incluirRateioEntrega !== false;
      dadosGrupo.linhas.push(`    ${item.quantidade}x ${descricaoComArroz}`.toUpperCase());
      substituicoes.forEach((substituicao) => dadosGrupo.linhas.push(`      ↳ ${substituicao}`.toUpperCase()));
      dadosGrupo.subtotal += Number(item.valor || 0);
      if (item.tipoItem === "PERSONALIZADA") {
        dadosGrupo.basePersonalizadas += Math.max(0, Number(item.valor || 0) - (item.adicionarArroz ? 2 : 0) * Math.max(1, Number(item.quantidade || 1)));
      }
      if (item.tipoItem !== "SALGADO") {
        dadosGrupo.totalMarmitas += Number(item.quantidade || 0);
      }
      grupos.set(chaveGrupo, dadosGrupo);
    });
    const pagamentosMensagem = agendamento._raw?.pedido?.pagamentos ?? agendamento._raw?.pagamentos ?? agendamento.pagamentos ?? [];
    const voucherPorGrupo = new Set(
      pagamentosMensagem
        .filter((pagamento: any) =>
          (pagamento.forma === "VOUCHER" || pagamento.voucherId) &&
          String(pagamento.grupoPedido || "").trim(),
        )
        .map((pagamento: any) => String(pagamento.grupoPedido).trim()),
    );
    const temVoucherParcialPorPedido = voucherPorGrupo.size > 0;
    const pagamentoCobrancaParcial = pagamentosMensagem.find((pagamento: any) =>
      pagamento.status !== "CANCELADO" &&
      pagamento.status !== "ESTORNADO" &&
      pagamento.forma !== "PLANO" &&
      pagamento.forma !== "VOUCHER" &&
      !pagamento.voucherId &&
      Number(pagamento.valor || 0) > 0,
    );
    const formaCobrancaParcial = getLabelPagamento(
      String(primeiraFormaPagamentoDefinida(
        agendamento.formaPagamentoRestanteVoucher,
        pagamentoCobrancaParcial?.forma,
        agendamento.formaPagamentoTaxaVoucher,
        agendamento.formaPagamento,
      ) || "A_DEFINIR"),
    );
    const gruposMensagem = Array.from(grupos.entries());
    const totalMarmitasMensagem = gruposMensagem.reduce((total, [, dados]) => total + Number(dados.totalMarmitas || 0), 0);
    const totalBasePersonalizadasMensagem = gruposMensagem.reduce((total, [, dados]) => total + Number(dados.basePersonalizadas || 0), 0);
    const regraVolumeMensagem = regras
      .filter((regra) => regra.tipo === "VOLUME_TOTAL" && totalMarmitasMensagem >= Number(regra.limite))
      .sort((a, b) => Number(b.limite) - Number(a.limite))[0];
    const descontoVolumeMensagem = regraVolumeMensagem
      ? totalBasePersonalizadasMensagem * (Number(regraVolumeMensagem.preco) / 100)
      : 0;
    const descontosVolumePorGrupo = new Map<string, number>();
    let descontoVolumeAcumulado = 0;
    gruposMensagem.forEach(([chave, dados], indice) => {
      const descontoGrupo = totalBasePersonalizadasMensagem > 0
        ? indice === gruposMensagem.length - 1
          ? Math.max(0, descontoVolumeMensagem - descontoVolumeAcumulado)
          : Math.round((descontoVolumeMensagem * Number(dados.basePersonalizadas || 0) / totalBasePersonalizadasMensagem + 1e-9) * 100) / 100
        : 0;
      descontoVolumeAcumulado += descontoGrupo;
      descontosVolumePorGrupo.set(chave, descontoGrupo);
    });
    const totalTaxaMensagemCentavos = Math.round(Number(agendamento.valorTaxa || 0) * 100);
    const taxasMensagem = ratearEntregaPorPedido(totalTaxaMensagemCentavos / 100, gruposMensagem.map(([id, grupo]) => ({
      id, incluirRateioEntrega: grupo.incluirRateioEntrega, voucher: voucherPorGrupo.has(grupo.grupoPedido),
    })));
    const taxasMensagemPorGrupo = gruposMensagem.map(([id]) => taxasMensagem.get(id) || 0);
    const itens = gruposMensagem
      .flatMap(([chave, dados], indice) => {
        const subtotalComDesconto = Math.max(0, Number(dados.subtotal || 0) - Number(descontosVolumePorGrupo.get(chave) || 0));
        return [
        grupos.size > 1 ? `*PEDIDO ${indice + 1} - ${dados.titulo}*` : `*${dados.titulo}*`,
        dados.totalMarmitas > 0 ? `*Total de marmitas:* ${dados.totalMarmitas}` : null,
        `*Subtotal do pedido:* ${moneyBr(subtotalComDesconto)}`,
        grupos.size > 1 && taxasMensagemPorGrupo[indice] > 0
          ? `*Taxa de entrega do pedido:* ${moneyBr(taxasMensagemPorGrupo[indice])}`
          : null,
        grupos.size > 1 && taxasMensagemPorGrupo[indice] > 0
          ? `*Total do pedido:* ${moneyBr(subtotalComDesconto + taxasMensagemPorGrupo[indice])}`
          : null,
        temVoucherParcialPorPedido
          ? `*Forma de Pagamento do Pedido:* ${voucherPorGrupo.has(dados.grupoPedido) ? "VOUCHER" : formaCobrancaParcial}`
          : null,
        ...dados.linhas,
      ].filter((linha): linha is string => !!linha);
      })
      .join("\n");
    const planos = agendamento.planosAtivos || [];
    const saldoTaxasEntrega = Number(agendamento.saldoTaxasEntrega || 0);
    const valorBasePlanosComprados = (agendamento.planosComprados || [])
      .reduce((total, plano) => total + Number(plano.valorPlano || 0), 0);
    const valorTaxasPlanosComprados = (agendamento.planosComprados || [])
      .reduce((total, plano) => total + Number(plano.valorTaxas || 0), 0);
    const taxasEntregaCompradas = (agendamento.planosComprados || [])
      .reduce((total, plano) => total + plano.taxasEntregaCompradas, 0);
    let feijaoPotinhosMensagem = 0;
    let legumesPotinhosMensagem = 0;
    let purePotinhosMensagem = 0;
    agendamento.itens.forEach((it) => {
      if (it.tipoItem !== "PERSONALIZADA") {
        const qtd = Number(it.quantidade || 0);
        if (it.adicionarFeijao) feijaoPotinhosMensagem += qtd;
        if (it.adicionarPure) purePotinhosMensagem += qtd;
        if (it.adicionarLegumes) legumesPotinhosMensagem += qtd;
      }
    });
    const partesAdicionaisMensagem = [];
    if (feijaoPotinhosMensagem > 0) partesAdicionaisMensagem.push(`${feijaoPotinhosMensagem}x Feijão`);
    if (legumesPotinhosMensagem > 0) partesAdicionaisMensagem.push(`${legumesPotinhosMensagem}x Legumes`);
    if (purePotinhosMensagem > 0) partesAdicionaisMensagem.push(`${purePotinhosMensagem}x Purê`);
    const textoAdicionaisMensagem = partesAdicionaisMensagem.length > 0
      ? `*Adicionais (potinhos separados):* ${partesAdicionaisMensagem.join(" | ")}`
      : null;
    const valorTotalAdicionais = agendamento.itens
      .filter((item) => item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA")
      .reduce((total, item) => {
        const quantidade = Math.max(1, Number(item.quantidade || 1));
        const quantidadeTrocas = [
          item.trocaCarbo,
          item.trocaProteina,
          !item.zerarLegume ? item.trocaLegume : null,
        ].filter(Boolean).length;
        const adicionaisUnitarios =
          quantidadeTrocas * 2 +
          (item.adicionarFeijao ? 2 : 0) +
          (item.adicionarPure ? 2 : 0) +
          (item.adicionarLegumes ? 2 : 0) +
          (item.adicionarArroz ? 2 : 0);
        return total + adicionaisUnitarios * quantidade;
      }, 0);
    const valorAdicionaisForaDoPlano = Math.max(
      0,
      valorTotalAdicionais - Number(agendamento.adicionaisConsumidosPlano || 0) * 2,
    );
    const tipoConfirmacao = agendamento.tipoEntrega === "CONGELAR"
      ? [
          "CONGELAR",
          (agendamento.congelarSubtipo || "A DEFINIR").toUpperCase(),
          formatarDataAgendamento(agendamento.dataEntregaCongelada),
        ].join(" - ")
      : getLabelTipoEntrega(agendamento.tipoEntrega).toUpperCase();
    const linhas = [
      `🔔 *Pedido Confirmado ${agendamento.numeroPedido}*`,
      `*Agendado para:* ${formatarDataAgendamento(agendamento.data)}`,
      "",
      `*Cliente:* ${agendamento.cliente.toUpperCase()}`,
      `*Telefone:* ${agendamento.telefone}`,
      `*Tipo:* ${tipoConfirmacao}`,
      `*Horário:* ${horarioFormatado || "A DEFINIR"}`,
      agendamento.tipoEntrega === "ENTREGA" ? `*Endereço:* ${agendamento.endereco.toUpperCase()}` : null,
      "",
      "*Itens:*",
      itens,
      textoAdicionaisMensagem,
      "",
      agendamento.valorPlanosComprados && agendamento.valorPlanosComprados > 0
        ? `*Valor do plano adquirido:* ${moneyBr(valorBasePlanosComprados)}`
        : `*Subtotal:* ${moneyBr(Math.max(Number(agendamento.valorPedido || 0), Number(agendamento.valorDescontoPlanoItens || 0)))}`,
      taxasEntregaCompradas > 0
        ? `*Taxas de entrega compradas:* ${taxasEntregaCompradas} · ${moneyBr(valorTaxasPlanosComprados)}`
        : agendamento.valorPlanosComprados && agendamento.valorPlanosComprados > 0
          ? valorTaxasPlanosComprados > 0 ? `*Entrega incluída no plano:* ${moneyBr(valorTaxasPlanosComprados)}` : null
          : `*Taxa de Entrega:* ${moneyBr(agendamento.valorTaxa || 0)}`,
      agendamento.valorDescontoVoucher && agendamento.valorDescontoVoucher > 0
        ? `*Desconto Voucher:* - ${moneyBr(agendamento.valorDescontoVoucher)}`
        : null,
      agendamento.valorDescontoManual && agendamento.valorDescontoManual > 0
        ? `*Desconto${agendamento.motivoDescontoManual ? ` (${agendamento.motivoDescontoManual})` : ""}:* - ${moneyBr(agendamento.valorDescontoManual)}`
        : null,
      agendamento.valorDescontoCupom && agendamento.valorDescontoCupom > 0
        ? `*Desconto Cupom${agendamento.cupomNome ? ` (${agendamento.cupomNome})` : ""}:* - ${moneyBr(agendamento.valorDescontoCupom)}`
        : null,
      (!agendamento.valorPlanosComprados || agendamento.valorPlanosComprados <= 0) &&
      agendamento.valorDescontoPlanoItens && agendamento.valorDescontoPlanoItens > 0
        ? `*Desconto do Plano:* - ${moneyBr(agendamento.valorDescontoPlanoItens)}`
        : null,
      valorAdicionaisForaDoPlano > 0 && Number(agendamento.valorPlanosComprados || 0) > 0
        ? `*Adicionais fora do plano:* ${moneyBr(valorAdicionaisForaDoPlano)}`
        : null,
      Number(agendamento.adicionaisConsumidosPlano || 0) > 0
        ? `*Adicionais usados do plano:* ${agendamento.adicionaisConsumidosPlano}`
        : null,
      Number(agendamento.valorCreditoAplicado || 0) > 0
        ? `*Crédito utilizado:* - ${moneyBr(agendamento.valorCreditoAplicado || 0)}`
        : null,
      `*Total:* ${moneyBr(calcularTotalExibidoAgendamento(agendamento))}`,
      "",
      temVoucherParcialPorPedido ? null : `*Forma de Pagamento:* ${getLabelPagamentoConfirmacao(agendamento)}`,
      agendamento.formaPagamento === "DINHEIRO"
        ? agendamento.precisaTroco && Number(agendamento.trocoPara || 0) > 0
          ? `*Troco para:* ${moneyBr(Number(agendamento.trocoPara))}`
          : "*Troco:* Não precisa"
        : null,
      ...(planos.length || saldoTaxasEntrega > 0 || taxasEntregaCompradas > 0
        ? [
            "",
            "*Planos ativos — saldo restante:*",
            ...planos.map((plano) => `${plano.saldo} unidades - ${plano.tamanho}`),
            `${saldoTaxasEntrega} taxa${saldoTaxasEntrega === 1 ? " de entrega restante" : "s de entrega restantes"}`,
          ]
        : []),
    ];

    return linhas.filter((linha) => linha !== null && linha !== undefined).join("\n");
  };

  const copiarResumoPedido = async (agendamento: Agendamento) => {
    let resumo = montarMensagemConfirmacao(agendamento);
    try {
      const id = Number(agendamento._raw?.agendamentoId ?? agendamento.agendamentoId ?? agendamento._raw?.id ?? agendamento.id);
      const pix = await gerarPixAgendamento(id);
      if (pix.length) resumo += `\n\n${mensagemPixAgendamento(pix)}`;
    } catch (error) {
      toast({ title: "Não foi possível preparar o Pix", description: error instanceof Error ? error.message : "Tente copiar a mensagem novamente.", variant: "destructive" });
      return;
    }
    try {
      await navigator.clipboard.writeText(resumo);
      toast({ title: "Resumo copiado", description: "O resumo do pedido está pronto para enviar ao cliente." });
    } catch {
      const area = document.createElement("textarea");
      area.value = resumo;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const copiou = document.execCommand("copy");
      area.remove();
      toast({
        title: copiou ? "Resumo copiado" : "Não foi possível copiar o resumo",
        description: copiou ? "O resumo do pedido está pronto para enviar ao cliente." : "Use o botão do WhatsApp para enviar.",
        variant: copiou ? undefined : "destructive",
      });
    }
  };

  const abrirImpressaoPedidos = (pedidos: Agendamento[]) => {
    const janela = window.open("", "_blank");
    if (!janela) {
      toast({ title: "Pop-up bloqueado", description: "Permita pop-ups para imprimir os cupons.", variant: "destructive" });
      return;
    }
    const cupons = pedidos.map((pedido) => {
      const rota = getRotaAgendamento(pedido)?.label || "SEM ROTA";
      const gruposItens = new Map<string, { destinatario: string; tamanho: string; itens: Agendamento["itens"] }>();
      pedido.itens.forEach((item) => {
        const destinatario = item.destinatarioNome?.trim() || pedido.cliente;
        const tamanho = item.tipoItem === "CONGELADA" ? `CONGELADAS ${item.tamanho || ""}`.trim() : item.tamanho || "ITENS";
        const chave = item.groupId || item.id || `${destinatario.toUpperCase()}|${tamanho.toUpperCase()}`;
        const grupo = gruposItens.get(chave) || { destinatario, tamanho, itens: [] };
        grupo.itens.push(item);
        gruposItens.set(chave, grupo);
      });
      const itens = Array.from(gruposItens.values()).map((grupo, indice) => {
        const titulo = gruposItens.size > 1
          ? `PEDIDO ${indice + 1} - ${grupo.tamanho} - ${grupo.destinatario}`
          : `${grupo.tamanho} - ${grupo.destinatario}`;
        const linhas = grupo.itens.map((item) => {
        const descricao = [
          item.carbo,
          item.proteina,
          item.legume,
          item.complemento,
        ].filter(Boolean).join(" + ") || item.nome;
          return `<div class="item">${escaparHtml(`${item.quantidade}x ${descricao}`.toUpperCase())}</div>`;
        }).join("");
        return `<div class="subpedido"><div class="subpedido-titulo">${escaparHtml(titulo.toUpperCase())}</div>${linhas}</div>`;
      }).join("");
      const observacoesItens = pedido.itens.map((item) => item.observacaoItem).filter(Boolean).join(" / ");
      const observacao = [pedido.observacoes, observacoesItens].filter(Boolean).join(" / ");
      const tamanhos = Array.from(new Set(pedido.itens.map((item) => item.tamanho).filter(Boolean))).join(" / ");
      const temPlanoAdquirido = Number(pedido.valorPlanosComprados || 0) > 0;
      let feijaoTotalCupom = 0;
      let legumesTotalCupom = 0;
      let pureTotalCupom = 0;
      pedido.itens.forEach((it) => {
        if (it.tipoItem !== "PERSONALIZADA") {
          const qtd = Number(it.quantidade || 0);
          if (it.adicionarFeijao) feijaoTotalCupom += qtd;
          if (it.adicionarPure) pureTotalCupom += qtd;
          if (it.adicionarLegumes) legumesTotalCupom += qtd;
        }
      });
      const partesAdicionaisCupom = [];
      if (feijaoTotalCupom > 0) partesAdicionaisCupom.push(`${feijaoTotalCupom}x Feijão`);
      if (legumesTotalCupom > 0) partesAdicionaisCupom.push(`${legumesTotalCupom}x Legumes`);
      if (pureTotalCupom > 0) partesAdicionaisCupom.push(`${pureTotalCupom}x Purê`);
      const linhaAdicionaisCupom = partesAdicionaisCupom.length > 0
        ? `<div class="adicionais-resumo" style="margin: 6px 0; padding: 4px; border: 1px dashed #000; font-weight: bold; background: #e6ffe6;">ADICIONAIS: ${escaparHtml(partesAdicionaisCupom.join(" | "))}</div>`
        : "";

      const subtotalPedido = Math.max(Number(pedido.valorPedido || 0), Number(pedido.valorDescontoPlanoItens || 0));
      const valorBasePlanosComprados = (pedido.planosComprados || [])
        .reduce((total, plano) => total + Number(plano.valorPlano || 0), 0);
      const valorTaxasPlanosComprados = (pedido.planosComprados || [])
        .reduce((total, plano) => total + Number(plano.valorTaxas || 0), 0);
      const totalCupom = calcularTotalExibidoAgendamento(pedido);
      const linhasFinanceiras = [
        temPlanoAdquirido ? ["PLANO ADQUIRIDO", valorBasePlanosComprados, false] : ["SUBTOTAL", subtotalPedido, false],
        temPlanoAdquirido && valorTaxasPlanosComprados > 0
          ? ["ENTREGA INCLUIDA NO PLANO", valorTaxasPlanosComprados, false]
          : !temPlanoAdquirido ? ["TAXA DE ENTREGA", Number(pedido.valorTaxa || 0), false] : null,
        Number(pedido.valorDescontoVoucher || 0) > 0 ? ["DESCONTO VOUCHER", Number(pedido.valorDescontoVoucher), true] : null,
        Number(pedido.valorDescontoManual || 0) > 0
          ? [`DESCONTO${pedido.motivoDescontoManual ? ` (${pedido.motivoDescontoManual})` : ""}`, Number(pedido.valorDescontoManual), true]
          : null,
        Number(pedido.valorDescontoCupom || 0) > 0
          ? [`DESCONTO CUPOM${pedido.cupomNome ? ` (${pedido.cupomNome})` : ""}`, Number(pedido.valorDescontoCupom), true]
          : null,
        !temPlanoAdquirido && Number(pedido.valorDescontoPlanoItens || 0) > 0
          ? ["DESCONTO DO PLANO", Number(pedido.valorDescontoPlanoItens), true]
          : null,
      ].filter(Boolean) as Array<[string, number, boolean]>;
      const resumoFinanceiro = `${linhasFinanceiras.map(([label, valor, desconto]) =>
        `<div class="valor-linha"><span>${escaparHtml(label)}:</span><b>${desconto ? "- " : ""}${escaparHtml(moneyBr(valor))}</b></div>`,
      ).join("")}<div class="valor-linha valor-total"><span>TOTAL:</span><b>${escaparHtml(moneyBr(totalCupom))}</b></div>`;
      return `<section class="cupom">
        <header><strong>FIT GARDEN COMIDAS SAUDÁVEIS</strong><br>AV URUGUAI, 1020 - LONDRINA/PR<br>CNPJ: 37.864.396/0001-25<br>TEL: (43) 3324-4706 - WHATS: (43) 99696-1573<br>AGRADECEMOS SUA PREFERÊNCIA!<br>DATA: ${escaparHtml(formatDate(selectedDate))}</header>
        <div class="rota">${escaparHtml(rota)}</div>
        <h1>CONFERÊNCIA DO PEDIDO ${escaparHtml(pedido.numeroPedido)}</h1>
        ${observacao ? `<p><b>OBSERVAÇÃO:</b> ${escaparHtml(observacao)}</p>` : ""}
        ${itens}
        ${linhaAdicionaisCupom}
        <h1>DADOS DO CLIENTE</h1>
        <p><b>CLIENTE:</b> ${escaparHtml(pedido.cliente.toUpperCase())}</p>
        <p><b>HORÁRIO ESTIMADO:</b> ${escaparHtml(`${getLabelTipoEntrega(pedido.tipoEntrega)} ${pedido.faixaHorario}`.toUpperCase())}</p>
        <p><b>${pedido.endereco ? "ENDEREÇO / TELEFONE" : "TELEFONE"}:</b> ${escaparHtml(pedido.endereco ? `${pedido.endereco} / ${pedido.telefone}` : pedido.telefone)}</p>
        <p><b>CONFERÊNCIA PAGAMENTO:</b> ${escaparHtml(getLabelPagamentoConfirmacao(pedido).toUpperCase())}</p>
        <div class="valores">${resumoFinanceiro}</div>
        <p><b>TAMANHO DAS MARMITAS (G):</b> ${escaparHtml(tamanhos)}</p>
      </section>`;
    }).join("");
    janela.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Cupons Fit Garden</title><style>
      @page { size: 80mm auto; margin: 3mm; } * { box-sizing: border-box; }
      body { margin: 0; color: #000; font-family: Arial, sans-serif; font-size: 13px; }
      .cupom { width: 74mm; padding: 1mm 0 4mm; break-inside: avoid-page; page-break-inside: avoid; break-after: page; page-break-after: always; }
      header { text-align: center; line-height: 1.45; margin-bottom: 4mm; }
      .rota { text-align: center; font-size: 14px; font-weight: 700; margin-bottom: 2mm; }
      .subpedido { margin: 3mm 0; }
      .subpedido-titulo { border-bottom: 1px dashed #000; padding-bottom: 1.5mm; margin-bottom: 2mm; font-size: 14px; font-weight: 700; }
      .valores { margin: 2mm 0; padding: 1.5mm 0; border-top: 1px dashed #000; border-bottom: 1px dashed #000; }
      .valor-linha { display: flex; justify-content: space-between; gap: 3mm; margin: 1mm 0; }
      .valor-total { margin-top: 1.5mm; padding-top: 1.5mm; border-top: 1px solid #000; font-size: 13px; }
      h1 { margin: 3mm 0 2mm; padding: 1mm 0; text-align: center; font-size: 15px; border-top: 1px solid #000; border-bottom: 1px solid #000; }
      p { margin: 1.5mm 0; line-height: 1.35; } .item { margin: 1.8mm 0; font-size: 14px; line-height: 1.25; }
    </style></head><body>${cupons}<script>window.addEventListener('load',()=>setTimeout(()=>window.print(),150));<\/script></body></html>`);
    janela.document.close();
  };

  const handleEnviarConfirmacao = async (agendamento: Agendamento) => {
    let agendamentoResumo = agendamento;
    const agendamentoId = Number(agendamento._raw?.agendamentoId ?? agendamento.agendamentoId ?? agendamento.id);
    if (Number.isFinite(agendamentoId) && agendamentoId > 0) {
      try {
        const agendamentoCompleto = await getAgendamentoById<any>(agendamentoId);
        agendamentoResumo = mapApiToUi(agendamentoCompleto);
        setAgendamentoSelecionado(agendamentoResumo);
      } catch {
        agendamentoResumo = agendamento;
      }
    }

    await copiarResumoPedido(agendamentoResumo);
  };

  function getPrecoUnitPorQuantidade(tamanho: any, quantidade: number) {
    const qtd = Math.max(1, Number(quantidade || 1));
    if (qtd >= 40 && tamanho?.valor40 != null) return Number(tamanho.valor40 || 0);
    if (qtd >= 20 && tamanho?.valor20 != null) return Number(tamanho.valor20 || 0);
    if (qtd >= 10 && tamanho?.valor10 != null) return Number(tamanho.valor10 || 0);
    return Number(tamanho?.valorUnitario || 0);
  }

  function contarTrocasItem(it: any) {
    return [
      it.trocaCarboId ?? it.trocaCarbo?.id ?? it.trocaCarboNome,
      it.trocaProteinaId ?? it.trocaProteina?.id ?? it.trocaProteinaNome,
      (it.trocaLegumeId ?? it.trocaLegume?.id ?? it.trocaLegumeNome) && !it.zerarLegume
        ? it.trocaLegumeId ?? it.trocaLegume?.id ?? it.trocaLegumeNome
        : null,
    ].filter(Boolean).length;
  }

  function calcularValorPedidoAtual(itens: any[]) {
    const totalMarmitas = itens
      .filter((it) => it.tipoItem !== "SALGADO")
      .reduce((acc, it) => acc + Math.max(1, Number(it.quantidade || 1)), 0);
    const totalSalgados = itens
      .filter((it) => it.tipoItem === "SALGADO")
      .reduce((acc, it) => acc + Math.max(1, Number(it.quantidade || 1)), 0);
    const regraSalgado = regras
      .filter((r) => r.tipo === "VOLUME_SALGADOS" && totalSalgados >= Number(r.limite))
      .sort((a, b) => Number(b.limite) - Number(a.limite))[0];
    const precoSalgadoVolume = regraSalgado ? Number(regraSalgado.preco) : null;

    const valores = itens.map((it) => {
      const qtd = Math.max(1, Number(it.quantidade || 1));
      const adicionalTrocas = it.tipoItem === "PADRAO" ? contarTrocasItem(it) * 2 + (it.adicionarFeijao ? 2 : 0) + (it.adicionarPure ? 2 : 0) + (it.adicionarLegumes ? 2 : 0) + (it.adicionarArroz ? 2 : 0) : 0;
      if (it.usarPlano) return { tipoItem: it.tipoItem, valor: adicionalTrocas * qtd };

      if (it.tipoItem === "PADRAO") {
        const unitBase = getPrecoUnitPorQuantidade(it.tamanho, totalMarmitas || 1) || Number(it.valor || 0) / qtd;
        return {
          tipoItem: it.tipoItem,
          valor: (unitBase + adicionalTrocas) * qtd,
        };
      }

      if (it.tipoItem === "SALGADO") {
        const precoCadastro = it.salgado?.preco ?? salgados.find((s) => Number(s.id) === Number(it.salgadoId))?.preco;
        const unit = precoSalgadoVolume != null ? precoSalgadoVolume : Number(precoCadastro ?? 0);
        return { tipoItem: it.tipoItem, valor: unit * qtd };
      }

      if (it.tipoItem === "PERSONALIZADA") {
        const totalGramas =
          Number(it.carboGramas || 0) +
          Number(it.proteinaGramas || 0) +
          Number(it.legumeGramas || 0) +
          Number(it.feijaoGramas || 0) +
          Number(it.complementoGramas || 0);
        const proteinaGramas = Number(it.proteinaGramas || 0);
        const regrasProteina = regras
          .filter((r) => r.tipo === "PROTEINA")
          .sort((a, b) => Number(a.limite) - Number(b.limite));
        const regrasPeso = regras
          .filter((r) => r.tipo === "PESO_TOTAL")
          .sort((a, b) => Number(a.limite) - Number(b.limite));
        const precoFaixa = (faixas: typeof regrasProteina, valor: number) => {
          if (!faixas.length) return 0;
          return Number((faixas.find((r) => valor <= Number(r.limite)) || faixas[faixas.length - 1]).preco);
        };
        const tiposCount = [
          Number(it.carboGramas || 0) > 0,
          Number(it.proteinaGramas || 0) > 0,
          Number(it.legumeGramas || 0) > 0,
          Number(it.feijaoGramas || 0) > 0,
          Number(it.complementoGramas || 0) > 0,
        ].filter(Boolean).length;
        const regraAjuste = regras.find(
          (r) => r.tipo === "QUANTIDADE_INGREDIENTES" && Number(r.limite) === tiposCount,
        );
        const unit = Math.max(
          precoFaixa(regrasProteina, proteinaGramas),
          precoFaixa(regrasPeso, totalGramas),
        ) + Number(regraAjuste?.preco || 0);
        return {
          tipoItem: it.tipoItem,
          valor: (unit > 0 ? unit : Number(it.valor || 0) / qtd) * qtd,
        };
      }

      return { tipoItem: it.tipoItem, valor: Number(it.valor || 0) };
    });

    const totalBrutoMarmitas = valores
      .filter((it) => it.tipoItem !== "SALGADO")
      .reduce((acc, it) => acc + it.valor, 0);
    const totalBrutoSalgados = valores
      .filter((it) => it.tipoItem === "SALGADO")
      .reduce((acc, it) => acc + it.valor, 0);
    const regraVolume = regras
      .filter((r) => r.tipo === "VOLUME_TOTAL" && totalMarmitas >= Number(r.limite))
      .sort((a, b) => Number(b.limite) - Number(a.limite))[0];
    const descontoVolume = regraVolume ? totalBrutoMarmitas * (Number(regraVolume.preco) / 100) : 0;

    return Math.max(0, totalBrutoMarmitas - descontoVolume + totalBrutoSalgados);
  }

  function mapApiToUi(row: any): Agendamento {
    const numeroPedido = `#${row.pedidoId ?? row.pedido?.id ?? row.id}`;

    const zonaMap: Record<string, any> = {
      CENTRO: "CENTRO",
      ZONA_SUL: "ZONA SUL",
      ZONA_NORTE: "ZONA NORTE",
      ZONA_LESTE: "ZONA LESTE",
      ZONA_OESTE: "ZONA OESTE",
      CAMBE: "CAMBÉ",
      IBIPORA: "IBIPORÃ",
    };

    const itensUi =
      (row.pedido?.itens ?? row.itens ?? []).map((it: any) => {
        const isSalgado = it.tipoItem === "SALGADO";
        const isCongelada = it.tipoItem === "CONGELADA";
        const isPersonalizada = it.tipoItem === "PERSONALIZADA";
        const trocas = [
          it.trocaCarbo?.nome ? `Troca Carbo: ${it.trocaCarbo.nome}` : null,
          it.trocaProteina?.nome ? `Troca Prot.: ${it.trocaProteina.nome}` : null,
          it.trocaLegume?.nome ? `Troca Leg.: ${it.trocaLegume.nome}` : null,
          it.zerarLegume ? "Sem Legumes" : null,
          it.adicionarFeijao ? "Com Feijão" : null,
          it.adicionarPure ? "Com Purê" : null,
          it.adicionarLegumes ? "Com legumes adicionais" : null,
        ].filter(Boolean).join(", ");

        return {
          id: String(it.id),
          groupId: String(it.grupoPedido || `item:${it.id}`),
          incluirRateioEntrega: it.incluirRateioEntrega !== false,
          tipoItem: it.tipoItem,
          salgadoId: it.salgadoId != null ? String(it.salgadoId) : undefined,
          congeladaId: it.congeladaId != null ? String(it.congeladaId) : undefined,
          nome:
            it.congelada?.nome ??
            it.congeladaNome ??
            it.salgado?.nome ??
            (it.salgadoId != null
              ? salgados.find((s) => String(s.id) === String(it.salgadoId))?.nome
              : undefined) ??
            it.opcao?.nome ??
            (isPersonalizada ? "Personalizada" : undefined) ??
            (isCongelada ? "Congelada" : undefined) ??
            it.nome ??
            "-",
          tamanho: isCongelada
            ? it.congelada?.tamanhoGramas
              ? `${it.congelada.tamanhoGramas}g`
              : "Congelada"
            : isSalgado
            ? "Salgado"
            : isPersonalizada
            ? "Personalizado"
            : it.tamanho?.pesagemGramas
            ? `${it.tamanho.pesagemGramas}g`
            : (it.tamanhoLabel ?? "-"),
          quantidade: Number(it.quantidade ?? 0),
          valor: Number(it.valor ?? 0),
          usarPlano: it.usarPlano,
          destinatarioNome: it.destinatarioNome || "",
          observacaoItem: it.observacaoItem || "",
          carbo: it.carbo?.nome || it.carboNome || "",
          carboGramas: Number(it.carboGramas || 0),
          proteina: it.proteina?.nome || it.proteinaNome || "",
          proteinaGramas: Number(it.proteinaGramas || 0),
          legume: it.legume?.nome || it.legumeNome || "",
          legumeGramas: Number(it.legumeGramas || 0),
          feijao: it.feijao?.nome || it.feijaoNome || "",
          feijaoGramas: Number(it.feijaoGramas || 0),
          complemento: it.complemento?.nome || it.complementoNome || "",
          complementoGramas: Number(it.complementoGramas || 0),
          adicionarFeijao: !!it.adicionarFeijao,
          adicionarPure: !!it.adicionarPure,
          adicionarLegumes: !!it.adicionarLegumes,
          adicionarArroz: !!it.adicionarArroz,
          trocaCarbo: it.trocaCarbo?.nome || it.trocaCarboNome || "",
          trocaProteina: it.trocaProteina?.nome || it.trocaProteinaNome || "",
          trocaLegume: it.trocaLegume?.nome || it.trocaLegumeNome || "",
          zerarLegume: !!it.zerarLegume,
          trocas: [
            it.trocaCarbo?.nome || it.trocaCarboNome,
            it.trocaProteina?.nome || it.trocaProteinaNome,
            it.trocaLegume?.nome || it.trocaLegumeNome
          ].filter(Boolean).join(" • "),
        };
      }) ?? [];

  const quantidade = itensUi.reduce(
      (acc: number, it: any) => acc + it.quantidade,
      0,
    );

    const qtdSalgados = itensUi
      .filter((it: any) => it.tipoItem === "SALGADO")
      .reduce((acc: number, it: any) => acc + it.quantidade, 0);
    const qtdMarmitas = quantidade - qtdSalgados;
    const quantidadeLabel =
      qtdSalgados > 0 && qtdMarmitas === 0
        ? `${qtdSalgados} salgado${qtdSalgados === 1 ? "" : "s"}`
        : qtdMarmitas > 0 && qtdSalgados === 0
          ? `${qtdMarmitas} marmita${qtdMarmitas === 1 ? "" : "s"}`
          : `${quantidade} itens`;

    // 1. Calcula desconto baseado nos itens marcados como plano
    const itens = row.pedido?.itens ?? row.itens ?? [];
    const valorPedidoCalculado = calcularValorPedidoAtual(itens);
    const valorPedido = Number(row.pedido?.valorPedido ?? row.valorPedido ?? valorPedidoCalculado);
    const valorTaxa = Number(row.pedido?.valorTaxa ?? row.valorTaxa ?? 0);
    const valorTotalOriginal = valorPedido + valorTaxa;
    const valorDescontoItens = itens
      .filter((it: any) => it.usarPlano)
      .reduce((acc: number, it: any) => {
        const valorItem = Number(it.valor || 0);
        if (it.tipoItem !== "PADRAO") return acc + valorItem;

        const quantidade = Math.max(1, Number(it.quantidade || 1));
        const quantidadeTrocas = [
          it.trocaCarboId || it.trocaCarbo?.id || it.trocaCarboNome,
          it.trocaProteinaId || it.trocaProteina?.id || it.trocaProteinaNome,
          !it.zerarLegume && (it.trocaLegumeId || it.trocaLegume?.id || it.trocaLegumeNome),
        ].filter(Boolean).length;
        const valorAdicionais = (quantidadeTrocas * 2 + (it.adicionarFeijao ? 2 : 0) + (it.adicionarPure ? 2 : 0) + (it.adicionarLegumes ? 2 : 0) + (it.adicionarArroz ? 2 : 0)) * quantidade;
        return acc + Math.max(0, valorItem - valorAdicionais);
      }, 0);

    // 2. Calcula desconto baseado em pagamentos registrados (backup/consistência)
    const pagamentos = row.pedido?.pagamentos ?? row.pagamentos ?? [];
    const formasSemCobranca = new Set(["TROCA", "BONIFICACAO"]);
    const isFormaSemCobranca = (forma: any) => formasSemCobranca.has(String(forma));
    const isPagamentoCobrancaReal = (p: any) =>
      p.forma !== "PLANO" &&
      p.forma !== "VOUCHER" &&
      !isFormaSemCobranca(p.forma) &&
      !p.voucherId &&
      Number(p.valor || 0) > 0;
    const isPagamentoNaoPlanoExibivel = (p: any) =>
      p.status !== "CANCELADO" &&
      p.planoCliente?.ativo !== false &&
      p.forma !== "PLANO" &&
      p.forma !== "VOUCHER" &&
      !p.voucherId &&
      (isFormaSemCobranca(p.forma) || Number(p.valor || 0) > 0);
    const valorPendentePagamentos = pagamentos
      .filter((p: any) => p.status === "PENDENTE" && isPagamentoCobrancaReal(p))
      .reduce((acc: number, p: any) => acc + Number(p.valor || 0), 0);
    const valorPlanoUnidadesRegistrado = pagamentos
      .filter(
        (p: any) =>
          p.forma === "PLANO" &&
          p.status === "CONFIRMADO" &&
          Number(p.consumoUnidades || 0) > 0,
      )
      .reduce((acc: number, p: any) => acc + Number(p.valor || 0), 0);
    const adicionaisConsumidosPlano = pagamentos
      .filter((pagamento: any) => pagamento.forma === "PLANO" && Number(pagamento.consumoAdicionais || 0) > 0)
      .reduce((total: number, pagamento: any) => total + Number(pagamento.consumoAdicionais || 0), 0);
    const valorPlanoAdicionaisRegistrado = adicionaisConsumidosPlano * 2;
    const pagamentosCompraPlanoAtuais = pagamentos.filter(
      (p: any) =>
        p.planoClienteId &&
        p.status !== "CANCELADO" &&
        p.planoCliente?.ativo !== false &&
        Number(p.consumoUnidades || 0) === 0 &&
        Number(p.consumoEntregas || 0) === 0 &&
        Number(p.consumoAdicionais || 0) === 0,
    );
    const pagamentosCompraPlano = pagamentosCompraPlanoAtuais;
    const valorPlanosComprados = pagamentosCompraPlano
      .reduce((acc: number, p: any) => acc + Number(p.valor || 0) + Number(p.descontoCompraPlano || 0) + Number(p.creditoAplicado || 0), 0);
    const planosComprados = pagamentosCompraPlano.map((p: any) => ({
      id: Number(p.planoClienteId),
      nome: String(p.planoCliente?.plano?.nome || `Plano #${p.planoClienteId}`),
      valor: Number(p.valor || 0),
      valorPlano: Number(p.planoCliente?.plano?.valor || p.valor || 0),
      taxasEntregaCompradas: Number(p.planoCliente?.taxasEntregaCompradas || 0),
      valorTaxas: p.planoCliente?.taxasEntregaCompradas != null
        ? Number(p.planoCliente.taxasEntregaCompradas) * Number(p.planoCliente.valorTaxaEntrega || 0)
        : Math.max(0, Number(p.valor || 0) - Number(p.planoCliente?.plano?.valor || p.valor || 0)),
      pago: p.status === "CONFIRMADO" || p.planoCliente?.pago === true,
      createdAt: p.planoCliente?.createdAt || p.createdAt,
    }));

    const planosClienteAtivos = row.pedido?.cliente?.planos ?? row.cliente?.planos ?? [];
    const planosCompradosNoPedido = pagamentosCompraPlano
      .map((pagamento: any) => pagamento.planoCliente)
      .filter(Boolean);
    const planosCliente = Array.from(
      new Map(
        [...planosClienteAtivos, ...planosCompradosNoPedido].map((plano: any) => [Number(plano.id), plano]),
      ).values(),
    );

    const valorPlanosCompradosPendente = pagamentosCompraPlano
      .filter((p: any) => p.status === "PENDENTE" || p.planoCliente?.pago === false)
      .reduce((acc: number, p: any) => acc + Number(p.valor || 0), 0);

    const valorPlanoProporcional = valorPlanoUnidadesRegistrado > 0
      ? valorPlanoUnidadesRegistrado
      : valorDescontoItens;
    const valorPedidoProporcional = Math.max(
      0,
      valorPedido - valorDescontoItens + valorPlanoProporcional,
    );
    const valorDescontoVoucher = pagamentos
      .filter((p: any) => p.forma === "VOUCHER" && p.status === "CONFIRMADO")
      .reduce((acc: number, p: any) => acc + Number(p.valor || 0), 0);
    const formaTaxaVoucherAtual = row.pedido?.formaPagamentoTaxaVoucher ?? row.formaPagamentoTaxaVoucher ?? null;
    const taxaVoucherPaga = !!formaTaxaVoucherAtual && pagamentos.some(
      (p: any) => p.forma === formaTaxaVoucherAtual && p.status === "CONFIRMADO" && !p.voucherId,
    );
    const valorCreditoAplicado = Number(row.pedido?.valorCreditoAplicado ?? row.valorCreditoAplicado ?? 0);
    const valorDescontoManual = Number(row.pedido?.valorDescontoManual ?? row.valorDescontoManual ?? 0);
    const motivoDescontoManual = row.pedido?.motivoDescontoManual ?? row.motivoDescontoManual ?? null;
    const cupomId = row.pedido?.cupomId ?? row.cupomId ?? row.pedido?.cupom?.id ?? row.cupom?.id ?? null;
    const cupomNome = row.pedido?.cupom?.nome ?? row.pedido?.cupomNome ?? row.cupom?.nome ?? row.cupomNome ?? null;
    const cupomPercentual = row.pedido?.cupom?.descontoPercentual ?? row.pedido?.cupomPercentual ?? row.cupom?.descontoPercentual ?? row.cupomPercentual ?? null;
    const valorDescontoCupom = Number(row.pedido?.valorDescontoCupom ?? row.valorDescontoCupom ?? 0);

    const taxaEntregaAbatidaPlano = pagamentos.some(
      (p: any) =>
        p.forma === "PLANO" &&
        p.status === "CONFIRMADO" &&
        Number(p.consumoEntregas || 0) > 0,
    );

    // O registro financeiro guarda o custo histórico da unidade do plano. Para o
    // total devido, porém, um item consumido cobre integralmente seu valor atual.
    const temItensMarcadosComoPlano = itens.some((it: any) => !!it.usarPlano);
    const valorItensCobertosPlano = temItensMarcadosComoPlano
      ? valorDescontoItens
      : valorPlanoUnidadesRegistrado;
    const valorEntregaCobertaPlano = taxaEntregaAbatidaPlano ? valorTaxa : 0;
    const valorDescontos = valorItensCobertosPlano + valorEntregaCobertaPlano + valorPlanoAdicionaisRegistrado;

    // O backend já reconcilia o pagamento pendente ao editar o pedido. Esse é o
    // valor efetivamente devido e precisa prevalecer, inclusive quando for zero.
    const valorTotalFinalApi = row.pedido?.valorTotalFinal ?? row.valorTotalFinal;
    const temValorTotalFinalApi =
      valorTotalFinalApi !== null &&
      valorTotalFinalApi !== undefined &&
      Number.isFinite(Number(valorTotalFinalApi));
    const temPagamentoPendente = pagamentos.some((p: any) => p.status === "PENDENTE" && isPagamentoCobrancaReal(p));
    const pagamentoNaoPlanoRelevante = pagamentos.find((p: any) => isPagamentoNaoPlanoExibivel(p));
    const pagamentoCobrancaReal = pagamentos.find((p: any) => isPagamentoCobrancaReal(p));
    const temCobrancaReal = temPagamentoPendente || !!pagamentoNaoPlanoRelevante;
    const valorTotalPelaCoberturaAtual = Math.max(
      0,
      valorTotalOriginal - valorDescontos - valorDescontoVoucher - valorDescontoManual - valorDescontoCupom - valorCreditoAplicado,
    );
    const usouPlano =
      itens.some((it: any) => !!it.usarPlano) ||
      pagamentos.some((p: any) => p.forma === "PLANO");
    const candidatosTotal = [
      ...(temValorTotalFinalApi && temCobrancaReal ? [Number(valorTotalFinalApi)] : []),
      ...(temPagamentoPendente ? [valorPendentePagamentos] : []),
      valorTotalPelaCoberturaAtual,
    ];
    const valorTotalFinalCalculado = usouPlano
      ? valorTotalPelaCoberturaAtual + valorPlanosCompradosPendente
      : Math.max(0, Math.min(...candidatosTotal) + valorPlanosCompradosPendente);
    const valorTotalFinal = calcularTotalExibidoAgendamento({
      valorPedido,
      valorTaxa,
      valorTotal: valorTotalOriginal,
      valorTotalFinal: valorTotalFinalCalculado,
      valorDescontoPlanoItens: valorItensCobertosPlano,
      valorDescontoVoucher,
      valorCreditoAplicado,
      valorDescontoManual,
      valorDescontoCupom,
      valorPlanosComprados,
      taxaEntregaAbatidaPlano,
      adicionaisConsumidosPlano,
    });
    const saldosPorTamanho = new Map<string, number>();
    const planosUsadosNoPedido = pagamentos
      .filter((pagamento: any) => pagamento.forma === "PLANO" && pagamento.planoCliente)
      .map((pagamento: any) => pagamento.planoCliente);
    const planosParaResumo = Array.from(
      new Map([...planosCliente, ...planosUsadosNoPedido].map((plano: any) => [Number(plano.id), plano])).values(),
    ).filter((plano: any) => plano.ativo !== false && (plano.pago !== false || planosUsadosNoPedido.some((pu: any) => Number(pu.id) === Number(plano.id))));
    const consumoPlanoRegistradoIds = new Set(
      pagamentos
        .filter((pagamento: any) => pagamento.forma === "PLANO" && Number(pagamento.consumoUnidades || 0) > 0)
        .map((pagamento: any) => Number(pagamento.planoClienteId)),
    );
    const consumoPlanoInferidoPorSaldo = new Map<number, number>();
    pagamentos
      .filter((pagamento: any) =>
        pagamento.forma === "PLANO" &&
        pagamento.planoClienteId &&
        pagamento.planoCliente &&
        !consumoPlanoRegistradoIds.has(Number(pagamento.planoClienteId)) &&
        Number(pagamento.consumoUnidades || 0) === 0 &&
        Number(pagamento.consumoEntregas || 0) === 0 &&
        Number(pagamento.consumoAdicionais || 0) === 0 &&
        Number(pagamento.valor || 0) > 0,
      )
      .forEach((pagamento: any) => {
        const planoId = Number(pagamento.planoClienteId);
        for (const item of itens.filter((it: any) => !!it.usarPlano)) {
          const saldoCompativel = (pagamento.planoCliente?.itens || []).find((saldo: any) =>
            Number(saldo.planoItem?.tamanho?.pesagemGramas || 0) === Number(String(item.tamanho || "").replace(/\D/g, "")),
          );
          if (!saldoCompativel) continue;
          const saldoId = Number(saldoCompativel.id);
          consumoPlanoInferidoPorSaldo.set(saldoId, (consumoPlanoInferidoPorSaldo.get(saldoId) || 0) + Number(item.quantidade || 0));
          break;
        }
      });
    planosParaResumo.forEach((plano: any) => {
      (plano.itens || []).forEach((saldo: any) => {
        const gramas = saldo.planoItem?.tamanho?.pesagemGramas ?? saldo.planoItem?.pesoPersonalizadoGramas;
        const planoFoiUsado = pagamentos.some((pagamento: any) =>
          pagamento.forma === "PLANO" &&
          Number(pagamento.planoClienteId) === Number(plano.id) &&
          Number(pagamento.consumoUnidades || 0) > 0,
        );
        const saldoAjustado = Math.max(0, Number(saldo.saldoUnidades || 0) - Number(consumoPlanoInferidoPorSaldo.get(Number(saldo.id)) || 0));
        if (!gramas || (saldoAjustado <= 0 && !planoFoiUsado)) return;
        const tamanho = `${gramas}g`;
        saldosPorTamanho.set(tamanho, (saldosPorTamanho.get(tamanho) || 0) + saldoAjustado);
      });
    });
    const planosAtivos = Array.from(saldosPorTamanho.entries())
      .map(([tamanho, saldo]) => ({ tamanho, saldo }))
      .sort((a, b) => Number(a.tamanho.replace(/\D/g, "")) - Number(b.tamanho.replace(/\D/g, "")));
    const planosClienteValidos = planosCliente.filter((plano: any) => plano.ativo !== false && plano.pago !== false);
    const idsPlanosComprados = new Set(planosCompradosNoPedido.map((plano: any) => Number(plano.id)));
    const saldoTaxasEntrega = planosCliente.filter((plano: any) =>
      plano.ativo !== false && (plano.pago !== false || idsPlanosComprados.has(Number(plano.id))),
    ).reduce(
      (total: number, plano: any) => total + Math.max(0, Number(plano.saldoEntregas || 0)),
      0,
    );
    const saldoAdicionaisPlano = planosClienteValidos.reduce(
      (total: number, plano: any) => total + Math.max(0, Number(plano.saldoAdicionais || 0)),
      0,
    );
    const saldoMarmitasAposPedido = usouPlano
      ? planosCliente.length > 0
        ? planosCliente.reduce((acc: number, plano: any) => {
            const consumoInferido = (plano.itens || []).reduce(
              (total: number, saldo: any) => total + Number(consumoPlanoInferidoPorSaldo.get(Number(saldo.id)) || 0),
              0,
            );
            return acc + Math.max(0, Number(plano.saldoUnidades || 0) - consumoInferido);
          }, 0)
        : pagamentos
          .filter((p: any) => p.forma === "PLANO" && p.planoCliente)
          .reduce((acc: number, p: any) => {
            const consumoInferido = (p.planoCliente?.itens || []).reduce(
              (total: number, saldo: any) => total + Number(consumoPlanoInferidoPorSaldo.get(Number(saldo.id)) || 0),
              0,
            );
            return acc + Math.max(0, Number(p.planoCliente.saldoUnidades || 0) - consumoInferido);
          }, 0)
      : null;
    const formaFallback = row.formaPagamento && row.formaPagamento !== "-" ? row.formaPagamento : "A_DEFINIR";
    const formaPagamentoExibida =
      valorDescontoVoucher > 0 && pagamentoCobrancaReal?.forma
        ? `VOUCHER + ${pagamentoCobrancaReal.forma}`
        : valorDescontoVoucher > 0
          ? "VOUCHER"
      : pagamentoNaoPlanoRelevante?.forma
        ? pagamentoNaoPlanoRelevante.forma
        : valorPlanosCompradosPendente > 0
        ? pagamentosCompraPlano.find((pagamento: any) => pagamento.status === "PENDENTE")?.forma || "PLANO"
        : usouPlano && valorTotalFinal <= 0
        ? "PLANO"
        : pagamentoCobrancaReal?.forma ??
          pagamentos.find((p: any) => p.forma === "PLANO")?.forma ??
          formaFallback;

    return {
      id: String(row.id),
      numeroPedido,
      pedidoId: row.pedido?.id ?? row.pedidoId ?? Number(String(numeroPedido).replace(/\D/g, "")),
      agendamentoId: row.agendamentoId ?? row.id,
      cliente: row.pedido?.cliente?.nome ?? row.cliente?.nome ?? "-",
      telefone: row.pedido?.cliente?.telefone ?? row.cliente?.telefone ?? "-",
      tipoEntrega: row.pedido?.tipo ?? row.tipo ?? "ENTREGA",
      data: row.data ?? null,
      dataEntregaCongelada: row.dataEntregaCongelada ?? null,
      congelarSubtipo: row.congelarSubtipo ?? null,
      faixaHorario: row.faixaHorario,
      endereco: row.endereco ?? "-",
      zona: zonaMap[row.regiao] ?? "CENTRO",
      quantidade,
      quantidadeLabel,
      formaPagamento: formaPagamentoExibida,
      formaPagamentoTaxaVoucher: row.pedido?.formaPagamentoTaxaVoucher ?? row.formaPagamentoTaxaVoucher ?? null,
      formaPagamentoRestanteVoucher: row.pedido?.formaPagamentoRestanteVoucher ?? row.formaPagamentoRestanteVoucher ?? null,
      taxaVoucherPaga,
      voucherCodigo:
        pagamentos.find((p: any) => String(p.voucherCodigo || "").trim())?.voucherCodigo ??
        row.voucherCodigo ??
        undefined,
      entregador: row.entregador ?? "-",
      valorPedido,
      valorPedidoProporcional,
      valorTaxa,
      cobrarTaxaEntrega: row.pedido?.cobrarTaxaEntrega ?? row.cobrarTaxaEntrega ?? valorTaxa > 0,
      valorTotal: valorTotalOriginal,
      valorDescontos,
      valorDescontoPlanoItens: valorItensCobertosPlano,
      valorDescontoVoucher,
      valorCreditoAplicado,
      valorDescontoManual,
      motivoDescontoManual,
      cupomId,
      cupomNome,
      cupomPercentual,
      valorDescontoCupom,
      valorTotalFinal,
      valorPlanosComprados,
      valorPlanosCompradosPendente,
      planosComprados,
      taxaEntregaAbatidaPlano,
      usouPlano,
      saldoMarmitasAposPedido,
      planosAtivos,
      saldoTaxasEntrega,
      adicionaisConsumidosPlano,
      saldoAdicionaisPlano,
      observacoes: row.pedido?.observacoes ?? row.observacoes ?? undefined,
      precisaTroco: !!(row.pedido?.precisaTroco ?? row.precisaTroco),
      trocoPara: row.pedido?.trocoPara != null ? Number(row.pedido.trocoPara) : row.trocoPara != null ? Number(row.trocoPara) : null,
      itens: itensUi,
      _raw: row,
    };
  }

  useEffect(() => {
    async function load() {
      const date = utils.toISODateOnly(selectedDate);
      const res = await getAgendamentos({ date, page: 1, pageSize: 200 });

      setAgendamentos((res.rows || []).map(mapApiToUi));
    }

    load();
    loadPlanosNaoPagos();
  }, [selectedDate, getAgendamentos, utils, regras, salgados]);

  function formatEndereco(e: {
    logradouro?: string | null;
    numero?: string | null;
    complemento?: string | null;
    bairro?: string | null;
    cidade?: string | null;
    uf?: string | null;
    cep?: string | null;
  }) {
    const linha1 = [e.logradouro, e.numero].filter(Boolean).join(", ");
    const linha1c = [linha1, e.complemento].filter(Boolean).join(" - ");
    const linha2 = [e.bairro, [e.cidade, e.uf].filter(Boolean).join("/")]
      .filter(Boolean)
      .join(" - ");
    const linha3 = e.cep ? `CEP ${e.cep}` : "";

    return [linha1c, linha2, linha3].filter(Boolean).join(" — ");
  }

  const handleDeleteAgendamento = async (id: string) => {
    const senhaExclusao = window.prompt("Informe a senha para excluir este pedido:") || "";
    if (!senhaExclusao.trim()) return;
    await deleteAgendamento(Number(id), senhaExclusao);

    const date = utils.toISODateOnly(selectedDate);
    const res = await getAgendamentos({ date, page: 1, pageSize: 200 });
    setAgendamentos((res.rows || []).map(mapApiToUi));

    setDetalhesDialogOpen(false);
  };

  const calcularProducaoDoDia = () => {
    const producao: Record<string, number> = {};

    agendamentos.forEach((agendamento) => {
      agendamento.itens.forEach((item) => {
        const key = `${item.nome} (${item.tamanho})`;
        if (!producao[key]) {
          producao[key] = 0;
        }
        producao[key] += item.quantidade;
      });
    });

    return producao;
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };
  const formatKg = (value: number) => Number(value).toLocaleString("pt-BR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
  const formatQuantidade = (value: number) => Number(value || 0).toLocaleString("pt-BR");
  const totalCategoriaRelatorioMensal = (row: any, categoria: "voucher" | "plano" | "normal") =>
    (relatorioMensal?.tamanhos || []).reduce((total, tamanho) => total + Number(row?.[categoria]?.[tamanho] || 0), 0);
  const abrirRelatorioMensal = async () => {
    setRelatorioMensalSheetOpen(true);
    await getRelatorioMensal({
      dataInicio: relatorioMensalInicio,
      dataFim: relatorioMensalFim,
      tipo: relatorioMensalTipo,
    });
  };


  const tamanhos = (opcoes ?? []).reduce((acc: any[], opcao: any) => {
    (opcao.tamanhos ?? []).forEach((t: any) => {
      const jaExiste = acc.some(
        (item) => String(item.id) === String(t.tamanhoId),
      );

      if (!jaExiste) {
        acc.push({
          id: String(t.tamanhoId),
          nome: t.tamanhoLabel,
          valorUnitario: Number(t.valorUnitario ?? 0),
          valor10: Number(t.valor10 ?? 0),
          valor20: Number(t.valor20 ?? 0),
          valor40: Number(t.valor40 ?? 0),
        });
      }
    });

    return acc;
  }, []);

  const normalizarCategoria = (categoria?: string | null) => {
    return (categoria ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toUpperCase();
  };
  const opcoesPadrao = (opcoes ?? []).map((o: any) => ({
    id: String(o.id),
    nome: o.nome,
    categoria: o.categoria ?? null,
    preparos: o.preparos ?? [],
  }));
  const carboidratos = preparos
    .filter((p) => p.tipo === "CARBOIDRATO")
    .map((p) => ({
      id: String(p.id),
      nome: p.nome,
      tipo: "CARBOIDRATO" as const,
    }));

  const proteinas = preparos
    .filter((p) => p.tipo === "PROTEINA")
    .map((p) => ({
      id: String(p.id),
      nome: p.nome,
      tipo: "PROTEINA" as const,
    }));

  const legumes = preparos
    .filter((p) => p.tipo === "LEGUMES")
    .map((p) => ({
      id: String(p.id),
      nome: p.nome,
      tipo: "LEGUME" as const,
    }));
  const feijoes = preparos.map((preparo) => ({ ...preparo, categoria: preparo.tipo }))
    .filter((o: any) => {
      const categoria = (o.categoria ?? "").toUpperCase();
      return categoria === "FEIJAO" || categoria === "FEIJÃO";
    })
    .map((o: any) => ({
      id: String(o.id),
      nome: o.nome,
      tipo: "FEIJAO" as const,
    }));
  const complementos = preparos
    .filter((p) => p.tipo === "COMPLEMENTO")
    .map((p) => ({
      id: String(p.id),
      nome: p.nome,
      tipo: "COMPLEMENTO" as const,
    }));
  console.log("=== DEBUG CARDAPIO ATIVO ===");
  console.log("cardapioAtivo:", cardapioAtivo);
  console.log("opcoes brutas:", opcoes);

  console.log(
    "categorias brutas:",
    (opcoes ?? []).map((o: any) => ({
      id: o.id,
      nome: o.nome,
      categoriaOriginal: o.categoria,
      categoriaNormalizada: normalizarCategoria(o.categoria),
    }))
  );

  async function sincronizarEntregasSelecionadas() {
    if (sincronizacaoEmAndamento.current) return;
    sincronizacaoEmAndamento.current = true;
    setSincronizandoEntregas(true);
    setResultadoSincronizacao(null);
    const date = utils.toISODateOnly(selectedDate);
    try {
      const resultado = await integrarEntregasDoDia(date);
      setResultadoSincronizacao(resultado);
      const descricao = `${resultado.ok} enviada(s), ${resultado.ignorados} já vinculada(s) ou ignorada(s), ${resultado.fail} falha(s).`;
      if (resultado.fail) sonnerToast.warning("Sincronização concluída com pendências", { description: descricao });
      else sonnerToast.success(resultado.totalEncontrados ? "Entregas do dia sincronizadas" : "Nenhuma entrega pendente para esse dia", { description: descricao });
    } catch (error: any) {
      sonnerToast.error("Não foi possível concluir a sincronização", { description: error?.message || "Tente novamente. Os vínculos já confirmados serão preservados." });
    } finally { sincronizacaoEmAndamento.current = false; setSincronizandoEntregas(false); }
  }

  console.log("tamanhos:", tamanhos);
  console.log("opcoesPadrao:", opcoesPadrao);
  console.log("carboidratos:", carboidratos);
  console.log("proteinas:", proteinas);
  console.log("legumes:", legumes);
  return (
    <div className="container mx-auto p-6">
      <Header
        title="Agendamentos"
        subtitle="Gerencie os agendamentos de pedidos"
        searchValue={buscaAgendamento}
        onSearchChange={setBuscaAgendamento}
      />

      <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8 bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-2">
          <div className="bg-emerald-50 p-2 rounded-lg">
            <CalendarIcon className="h-5 w-5 text-emerald-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-800 leading-tight">{formatDate(selectedDate)}</h2>
            <p className="text-xs text-slate-500 font-medium">{agendamentos.length} agendamentos programados</p>
            <p className="text-xs text-slate-500 font-medium">{totalMarmitasAgendadas} marmitas agendadas</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          <Button type="button" variant="outline" className="h-10 rounded-xl gap-2" disabled={sincronizandoEntregas}
            title={`Enviar ao LevaCerto as entregas pendentes de ${formatDate(selectedDate)}`}
            onClick={() => { void sincronizarEntregasSelecionadas(); }}>
            <RefreshCw className={`h-4 w-4 ${sincronizandoEntregas ? "animate-spin" : ""}`} />
            {sincronizandoEntregas ? "Sincronizando entregas…" : "Sincronizar entregas do dia"}
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="h-10 rounded-xl border-slate-200 hover:bg-slate-50 gap-2">
                <FileDown className="h-4 w-4 text-slate-500" />
                <span className="hidden sm:inline">Relatórios e Exportação</span>
                <span className="sm:hidden">Relatórios</span>
                <ChevronDown className="h-3 w-3 opacity-50" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 rounded-xl p-2">
              <DropdownMenuItem className="rounded-lg cursor-pointer gap-2 py-2.5" disabled={downloadingPedidos} onClick={() => { void downloadClientesMarmitasDocx({ data: utils.toISODateOnly(selectedDate) }); }}>
                <FileText className="h-4 w-4 text-blue-500" />
                <div className="flex flex-col"><span className="font-medium text-sm">Clientes e Marmitas do Dia</span><span className="text-[10px] text-slate-500">Nome, telefone, pesos e adicionais · DOCX</span></div>
              </DropdownMenuItem>
              <DropdownMenuItem 
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={() => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  downloadPedidosDocx({
                    data: dateISO,
                    valoresExibidos: Object.fromEntries(agendamentos.map((agendamento) => [
                      String(agendamento.pedidoId || agendamento.id),
                      {
                        valorTotalFinal: calcularTotalExibidoAgendamento(agendamento),
                        formaPagamento: String(agendamento.formaPagamento || "-"),
                      },
                    ])),
                  });
                }}
                disabled={downloadingPedidos}
              >
                <FileText className="h-4 w-4 text-blue-500" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Relatório de Pedidos</span>
                  <span className="text-[10px] text-slate-500">Documento DOCX</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={() => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  downloadPedidosCozinhaDocx({ data: dateISO });
                }}
                disabled={downloadingPedidos}
              >
                <FileText className="h-4 w-4 text-emerald-600" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Relatório da Cozinha</span>
                  <span className="text-[10px] text-slate-500">Versão compacta para montagem</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={async () => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  const ok = await abrirCupomElgin({ data: dateISO, formato: "a4" });
                  if (!ok) toast({ title: "Falha ao abrir cupom Elgin", variant: "destructive" });
                }}
                disabled={downloadingMontadoresRotas}
              >
                <FileDown className="h-4 w-4 text-emerald-600" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Rotas de Montagem — A4</span>
                  <span className="text-[10px] text-slate-500">Layout horizontal atual</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={async () => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  const ok = await abrirCupomElgin({ data: dateISO, formato: "bobina" });
                  if (!ok) toast({ title: "Falha ao abrir impressão em bobina", variant: "destructive" });
                }}
                disabled={downloadingMontadoresRotas}
              >
                <Printer className="h-4 w-4 text-emerald-600" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Rotas de Montagem — Bobina</span>
                  <span className="text-[10px] text-slate-500">Layout vertical para impressora Elgin</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem 
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={async () => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  await getRelatorio({ data: dateISO });
                  setPreparoSheetOpen(true);
                }}
                disabled={loadingRelatorioPreparos}
              >
                <LayoutDashboard className="h-4 w-4 text-amber-500" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Painel de Preparo</span>
                  <span className="text-[10px] text-slate-500">Visualizar insumos</span>
                </div>
              </DropdownMenuItem>

              <DropdownMenuItem
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={abrirRelatorioMensal}
                disabled={loadingRelatorioMensal}
              >
                <BarChart3 className="h-4 w-4 text-violet-500" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Relatório mensal</span>
                  <span className="text-[10px] text-slate-500">Marmitas por dia e tipo</span>
                </div>
              </DropdownMenuItem>

              <div className="h-px bg-slate-100 my-1 mx-1" />

              <DropdownMenuItem 
                className="rounded-lg cursor-pointer gap-2 py-2.5"
                onClick={async () => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  await baixarXlsxImportEntregasDoDia(dateISO);
                }}
              >
                <FileDown className="h-4 w-4 text-slate-600" />
                <div className="flex flex-col">
                  <span className="font-medium text-sm">Planilha Logística</span>
                  <span className="text-[10px] text-slate-500">Importar no Leva Certo</span>
                </div>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button 
            className="h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800 shadow-md shadow-emerald-100 border-none px-6 gap-2"
            onClick={() => setCadastroOpen(true)}
            disabled={loadingOpcoes}
          >
            <Plus className="h-4 w-4" />
            <span>Novo Agendamento</span>
          </Button>
        </div>
      </div>

      {resultadoSincronizacao && <div role="status" className={`mb-6 rounded-xl border p-4 text-sm ${resultadoSincronizacao.fail ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
        <p className="font-semibold">Sincronização LevaCerto — {resultadoSincronizacao.date.split("-").reverse().join("/")}</p>
        <p className="mt-1">{resultadoSincronizacao.ok} enviada(s) · {resultadoSincronizacao.ignorados} já vinculada(s) ou ignorada(s) · {resultadoSincronizacao.fail} falha(s)</p>
        {resultadoSincronizacao.totalEncontrados === 0 && <p className="mt-1">Não há entregas sem vínculo no LevaCerto para essa data.</p>}
        {resultadoSincronizacao.fail > 0 && <details className="mt-2"><summary className="cursor-pointer font-medium">Ver pedidos com falha</summary>
          <ul className="mt-2 space-y-1">{resultadoSincronizacao.errors.map(item => <li key={item.agendamentoId}>Agendamento #{item.agendamentoId}: {item.error}</li>)}</ul>
          <p className="mt-2">Corrija as pendências e sincronize o mesmo dia novamente. Os pedidos já vinculados não serão reenviados.</p>
        </details>}
      </div>}

      <div className="grid grid-cols-1 md:grid-cols-[auto_1fr] gap-6">
        <Card className="h-fit w-fit">
          <CardHeader>
            <CardTitle>Calendário</CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={(date) => date && setSelectedDate(date)}
              locale={ptBR}
              className="rounded-md border"
            />
          </CardContent>
        </Card>

        <Tabs defaultValue="agendamentos" className="min-w-0">
          <TabsList className="mb-4 flex h-auto w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="agendamentos">Agendamentos ({agendamentos.length})</TabsTrigger>
            <TabsTrigger value="mapa">Mapa de entregas</TabsTrigger>
            <TabsTrigger value="retiradas">Histórico de retiradas</TabsTrigger>
          </TabsList>

          <TabsContent value="mapa" className="mt-0"><MapaAgendamentos date={utils.toISODateOnly(selectedDate)} /></TabsContent>
          <TabsContent value="retiradas" className="mt-0"><HistoricoRetiradas date={utils.toISODateOnly(selectedDate)} /></TabsContent>
          <TabsContent value="agendamentos" className="mt-0">
            <Card className="shadow-sm border-slate-100 overflow-hidden">
              <CardHeader className="bg-slate-50/50 py-4 px-6 border-b border-slate-100 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-lg font-bold text-slate-700 flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5 text-primary" />
                  Agendamentos para {formatDate(selectedDate)}
                </CardTitle>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      value={buscaAgendamento}
                      onChange={(event) => setBuscaAgendamento(event.target.value)}
                      placeholder="Cliente, telefone, nº ou rua"
                      className="h-9 bg-white pl-9"
                    />
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={agendamentosPorRota.length === 0}
                      >
                        <Printer className="mr-2 h-4 w-4" />
                        Imprimir por rota
                        <ChevronDown className="ml-2 h-3 w-3 opacity-50" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56 rounded-xl p-2">
                      {agendamentosPorRota.map((grupo) => (
                        <DropdownMenuItem
                          key={grupo.id}
                          className="cursor-pointer rounded-lg py-2.5"
                          onClick={() => abrirImpressaoPedidos(grupo.agendamentos)}
                        >
                          <Printer className="mr-2 h-4 w-4 text-slate-500" />
                          <div className="flex flex-1 items-center justify-between gap-3">
                            <span className="font-medium">{grupo.label}</span>
                            <span className="text-xs text-slate-400">
                              {grupo.agendamentos.length} pedido{grupo.agendamentos.length === 1 ? "" : "s"}
                            </span>
                          </div>
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-[calc(100vh-320px)]">
                  <div className="p-6 space-y-8">
                    {loading ? (
                      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <p className="font-medium">Carregando agendamentos...</p>
                      </div>
                    ) : agendamentosPorRota.length === 0 ? (
                      <div className="flex flex-col items-center justify-center py-20 text-slate-400">
                        <Package className="h-12 w-12 mb-4 opacity-20" />
                        <p className="font-medium">Nenhum agendamento para este dia</p>
                        <p className="text-sm">Selecione outra data no calendário ou crie um novo agendamento.</p>
                      </div>
                    ) : (
                      agendamentosPorRota.map((grupo) => (
                        <section key={grupo.id} className="space-y-4">
                          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                            <div className="flex items-center gap-3">
                              <span
                                className="h-3 w-3 rounded-full"
                                style={{ backgroundColor: grupo.color }}
                              />
                              <h3 className="font-bold text-slate-700 tracking-tight flex items-center gap-2">
                                {grupo.label}
                                <span className="text-xs font-normal text-slate-400 font-mono">
                                  {grupo.intervalo}
                                </span>
                              </h3>
                            </div>
                            <div className="flex items-center gap-2">
                              <Badge variant="secondary" className="bg-slate-100 text-slate-600 font-bold">
                                {grupo.agendamentos.length} pedido{grupo.agendamentos.length === 1 ? "" : "s"}
                              </Badge>
                              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700 font-bold">
                                {grupo.totalMarmitas} marmita{grupo.totalMarmitas === 1 ? "" : "s"}
                              </Badge>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-3">
                            {grupo.agendamentos.map((agendamento) => (
                              <div
                                key={agendamento.id}
                                className="group relative bg-white rounded-2xl border border-slate-200/80 p-4 hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer overflow-hidden"
                                onClick={() => handleShowDetalhes(agendamento)}
                              >
                                <div
                                  className="absolute left-0 top-0 bottom-0 w-1.5"
                                  style={{ backgroundColor: grupo.color }}
                                />
                                {(agendamento.tipoEntrega === "RETIRADA" || (agendamento.tipoEntrega === "CONGELAR" && agendamento.congelarSubtipo === "RETIRADA")) && <div className="mb-3 pl-2"><RetiradaAgendamento id={Number(agendamento._raw?.agendamentoId ?? agendamento._raw?.id ?? agendamento.id)} retiradoEm={agendamento._raw?.retiradoEm} onSuccess={retiradoEm => {
                                  setAgendamentos(atuais => atuais.map(a => a.id === agendamento.id ? { ...a, _raw: { ...a._raw, retiradoEm } } : a));
                                  const id = Number(agendamento._raw?.agendamentoId ?? agendamento._raw?.id ?? agendamento.id);
                                  void getAgendamentoById(id).then(row => {
                                    const atualizado = mapApiToUi(row);
                                    setAgendamentos(atuais => atuais.map(a => a.id === agendamento.id ? atualizado : a));
                                  }).catch(() => sonnerToast.error("Retirada registrada. Atualize a lista para conferir o pagamento."));
                                }} /></div>}
                                <div className="pl-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                  <div className="space-y-1">
                                    <div className="flex items-center gap-2">
                                      <span className="text-xs font-bold font-mono text-slate-400">
                                        {agendamento.numeroPedido}
                                      </span>
                                      <h4 className="font-bold text-slate-800 group-hover:text-emerald-700 transition-colors">
                                        {agendamento.cliente}
                                      </h4>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                                      <span className="flex items-center gap-1 font-medium">
                                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                                        {agendamento.faixaHorario}
                                      </span>
                                      <span className="flex items-center gap-1 font-medium">
                                        <Package className="h-3.5 w-3.5 text-slate-400" />
                                        {agendamento.quantidadeLabel || `${agendamento.quantidade} marmita${agendamento.quantidade === 1 ? "" : "s"}`}
                                      </span>
                                      <span className="flex items-center gap-1 font-medium text-slate-600">
                                        <Phone className="h-3.5 w-3.5 text-slate-400" />
                                        {agendamento.telefone}
                                      </span>
                                      {agendamento.tipoEntrega === "ENTREGA" && (
                                        <span className="flex items-center gap-1 font-medium text-slate-600 truncate max-w-[250px]">
                                          <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                                          {agendamento.endereco}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                                    <div className="flex items-center gap-1.5">
                                      {temLinkPendente(agendamento) && <MercadoPagoPedido compacto pedidoId={pedidoIdMercadoPago(agendamento)} />}
                                      {temPixPendente(agendamento) && <PixAgendamento
                                        compacto
                                        agendamentoId={Number(agendamento._raw?.agendamentoId ?? agendamento.agendamentoId ?? agendamento._raw?.id ?? agendamento.id)}
                                      />}
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-9 w-9 border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                                        title="Copiar resumo para WhatsApp"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          handleEnviarConfirmacao(agendamento);
                                        }}
                                      >
                                        <MessageCircle className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="icon"
                                        className="h-9 w-9 border-slate-200 text-slate-700 hover:bg-slate-50"
                                        title="Imprimir cupom"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          abrirImpressaoPedidos([agendamento]);
                                        }}
                                      >
                                        <Printer className="h-4 w-4" />
                                      </Button>
                                      <Badge
                                        variant="outline"
                                        className="border-slate-200 bg-slate-50 text-slate-700 font-semibold"
                                      >
                                        {getLabelTipoEntrega(agendamento.tipoEntrega)}
                                      </Badge>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <div className="text-right">
                                        <span
                                          className={cn(
                                            "block text-[10px] font-bold uppercase tracking-wide",
                                            agendamento.formaPagamento === "A_DEFINIR"
                                              ? "text-red-600"
                                              : "text-slate-400",
                                          )}
                                        >
                                          {agendamento.formaPagamento === "A_DEFINIR" ? "A definir" : agendamento.formaPagamento}
                                        </span>
                                        <span className="text-sm font-black text-emerald-700">
                                          R$ {calcularTotalExibidoAgendamento(agendamento).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </section>
                      ))
                    )}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={detalhesDialogOpen} onOpenChange={setDetalhesDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 rounded-2xl">
          <DialogHeader className="p-6 bg-slate-50/50 border-b border-slate-100 flex flex-row items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-black text-slate-800 flex items-center gap-2">
                Detalhes do Agendamento {agendamentoSelecionado?.numeroPedido}
              </DialogTitle>
              <p className="text-xs text-slate-500 font-medium mt-1">
                Cadastrado em {formatDate(selectedDate)}
              </p>
            </div>
          </DialogHeader>

          <div className="p-6 overflow-y-auto flex-1 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Lado Esquerdo: Info Cliente & Pagamento */}
              <div className="md:col-span-5 space-y-4">
                <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center">
                    <User className="h-3 w-3 mr-1" /> Cliente & Entrega
                  </h3>
                  <div className="space-y-2 text-sm">
                    <div>
                      <p className="text-xs text-slate-400 font-medium">Nome</p>
                      <p className="font-bold text-slate-800">{agendamentoSelecionado?.cliente}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-medium">Telefone</p>
                      <p className="font-medium text-slate-700">{agendamentoSelecionado?.telefone}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-medium">Tipo</p>
                      <p className="font-medium text-slate-700">{agendamentoSelecionado ? getLabelTipoEntrega(agendamentoSelecionado.tipoEntrega) : "-"}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 font-medium">Janela de Horário</p>
                      <p className="font-medium text-slate-700">{agendamentoSelecionado?.faixaHorario}</p>
                    </div>
                    {agendamentoSelecionado?.tipoEntrega === "ENTREGA" && (
                      <div>
                        <p className="text-xs text-slate-400 font-medium">Endereço</p>
                        <p className="font-medium text-slate-700 leading-snug">{agendamentoSelecionado?.endereco}</p>
                      </div>
                    )}
                  </div>
                </section>

                <section className="bg-white p-4 rounded-xl shadow-sm border border-slate-100">
                  <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center">
                    <CreditCard className="h-3 w-3 mr-1" /> Pagamento
                  </h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center py-1">
                      <span className="text-sm text-slate-600">Forma</span>
                      <Badge
                        variant="outline"
                        className={
                          agendamentoSelecionado?.formaPagamento === "A_DEFINIR"
                            ? "border-red-300 bg-red-50 font-semibold text-red-700"
                            : "font-semibold text-slate-700"
                        }
                      >
                        {getLabelPagamento(agendamentoSelecionado?.formaPagamento || "", agendamentoSelecionado)}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center py-1">
                      <span className="text-sm text-slate-600">Subtotal</span>
                      <span className="text-sm font-medium">R$ {Math.max(Number(agendamentoSelecionado?.valorPedido || 0), Number(agendamentoSelecionado?.valorDescontoPlanoItens || 0)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                    </div>
                    <div className="flex justify-between items-center py-1 border-b border-dashed border-slate-100 pb-3">
                      <span className="text-sm text-slate-600">Entrega</span>
                      <span className="text-sm font-medium">
                         {agendamentoSelecionado?.tipoEntrega === "ENTREGA"
                          ? agendamentoSelecionado?.taxaEntregaAbatidaPlano
                            ? `R$ ${(agendamentoSelecionado?.valorTaxa ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (abatida pelo plano)`
                            : `R$ ${(agendamentoSelecionado?.valorTaxa ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
                          : "Grátis"}
                      </span>
                    </div>
                    {agendamentoSelecionado?.valorPlanosComprados && agendamentoSelecionado.valorPlanosComprados > 0 ? (
                      <div className="flex justify-between items-center py-1 border-b border-dashed border-slate-100 pb-3">
                        <span className="text-sm font-medium text-slate-700">Plano adquirido</span>
                        <span className="text-sm font-bold text-slate-900">
                          R$ {agendamentoSelecionado.valorPlanosComprados.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ) : null}
                    {agendamentoSelecionado?.valorDescontoPlanoItens && agendamentoSelecionado.valorDescontoPlanoItens > 0 ? (
                      <div className="flex justify-between items-center py-1 border-b border-dashed border-slate-100 pb-3">
                        <span className="text-sm text-emerald-600 font-medium">Desconto Plano (marmitas)</span>
                        <span className="text-sm font-bold text-emerald-600">- R$ {agendamentoSelecionado.valorDescontoPlanoItens.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</span>
                      </div>
                    ) : null}
                    {Number(agendamentoSelecionado?.adicionaisConsumidosPlano || 0) > 0 ? (
                      <div className="flex justify-between items-center py-1 border-b border-dashed border-blue-100 pb-3">
                        <span className="text-sm text-blue-700 font-medium">
                          Adicionais usados do plano ({agendamentoSelecionado?.adicionaisConsumidosPlano})
                        </span>
                        <span className="text-sm font-bold text-blue-700">
                          - R$ {(Number(agendamentoSelecionado?.adicionaisConsumidosPlano || 0) * 2).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ) : null}
                    {agendamentoSelecionado?.valorDescontoManual && agendamentoSelecionado.valorDescontoManual > 0 ? (
                      <div className="flex justify-between items-center gap-3 py-1 border-b border-dashed border-amber-100 pb-3">
                        <span className="text-sm text-amber-700 font-medium">
                          Desconto{agendamentoSelecionado.motivoDescontoManual ? ` (${agendamentoSelecionado.motivoDescontoManual})` : ""}
                        </span>
                        <span className="shrink-0 text-sm font-bold text-amber-700">
                          - R$ {agendamentoSelecionado.valorDescontoManual.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ) : null}
                    {agendamentoSelecionado?.valorDescontoCupom && agendamentoSelecionado.valorDescontoCupom > 0 ? (
                      <div className="flex justify-between items-center gap-3 py-1 border-b border-dashed border-emerald-100 pb-3">
                        <span className="text-sm text-emerald-700 font-medium">
                          Desconto Cupom{agendamentoSelecionado.cupomNome ? ` (${agendamentoSelecionado.cupomNome})` : ""}
                        </span>
                        <span className="shrink-0 text-sm font-bold text-emerald-700">
                          - R$ {agendamentoSelecionado.valorDescontoCupom.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    ) : null}
                    {agendamentoSelecionado?.usouPlano && agendamentoSelecionado.saldoMarmitasAposPedido != null ? (
                      <div className="flex justify-between items-center py-1 border-b border-dashed border-slate-100 pb-3">
                        <span className="text-sm text-slate-600">Marmitas após pedido</span>
                        <span className="text-sm font-bold text-slate-800">{agendamentoSelecionado.saldoMarmitasAposPedido}</span>
                      </div>
                    ) : null}
                    <div className="flex justify-between items-center pt-2">
                      <span className="text-base font-bold text-slate-800">Total a Pagar</span>
                      <span className="text-xl font-black text-emerald-700">
                        R$ {calcularTotalExibidoAgendamento(agendamentoSelecionado || {}).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                    {temLinkPendente(agendamentoSelecionado) && agendamentoSelecionado && <MercadoPagoPedido key={`mp-${agendamentoSelecionado.id}`} pedidoId={pedidoIdMercadoPago(agendamentoSelecionado)} />}
                    {temPixPendente(agendamentoSelecionado) && agendamentoSelecionado && <PixAgendamento key={agendamentoSelecionado.id} agendamentoId={Number(agendamentoSelecionado._raw?.agendamentoId ?? agendamentoSelecionado.agendamentoId ?? agendamentoSelecionado._raw?.id ?? agendamentoSelecionado.id)} />}
                    {agendamentoSelecionado?.formaPagamento === "DINHEIRO" && (
                      <div className="flex justify-between items-center border-t border-dashed border-slate-100 pt-3">
                        <span className="text-sm text-slate-600">Troco</span>
                        <span className="text-sm font-bold text-slate-800">
                          {agendamentoSelecionado.precisaTroco && Number(agendamentoSelecionado.trocoPara || 0) > 0
                            ? `Para ${moneyBr(Number(agendamentoSelecionado.trocoPara))}`
                            : "Não precisa"}
                        </span>
                      </div>
                    )}
                  </div>
                </section>

                {agendamentoSelecionado?.observacoes && (
                  <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                    <p className="text-xs font-bold text-amber-800 uppercase mb-1">Comentário interno</p>
                    <p className="text-sm text-amber-900 leading-relaxed italic">"{agendamentoSelecionado.observacoes}"</p>
                  </div>
                )}
              </div>

              {/* Lado Direito: Itens */}
              <div className="md:col-span-7 flex flex-col gap-4">
                <h3 className="text-sm font-bold text-slate-700 flex items-center sticky top-0 bg-slate-50/50 py-2">
                  Itens do Pedido 
                  <span className="ml-2 bg-slate-200 text-slate-600 text-[10px] px-2 py-0.5 rounded-full">{agendamentoSelecionado?.itens.length}</span>
                </h3>
                <div className="space-y-3">
                  {agendamentoSelecionado?.itens.map((item, idx) => (
                    <div key={idx} className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 hover:border-emerald-200 transition-all group overflow-hidden relative">
                      {item.usarPlano && (
                        <div className="absolute top-0 right-0">
                          <div className="bg-emerald-600 text-white text-[10px] font-black px-3 py-1 rounded-bl-lg uppercase tracking-tighter">
                            PLANO
                          </div>
                        </div>
                      )}
                      
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center">
                          <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600 font-bold mr-3">
                            {item.quantidade}x
                          </div>
                          <div>
                            <h4 className="font-bold text-slate-800 leading-tight">{item.nome}</h4>
                            {item.tipoItem === "SALGADO" ? (
                              <p className="text-[10px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded w-fit mt-1 uppercase tracking-tight">
                                Salgado
                              </p>
                            ) : (
                              <p className="text-[10px] text-slate-500 font-medium bg-slate-100 px-2 py-0.5 rounded w-fit mt-1 uppercase tracking-tight">
                                Tamanho: {item.tamanho}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Detalhes da Montagem/Destinatário */}
                      <div className="mt-3 grid grid-cols-1 gap-2 pt-3 border-t border-slate-50">
                        {item.destinatarioNome && (
                          <div className="flex items-center text-xs text-slate-600">
                            <User className="h-3 w-3 mr-2 text-slate-400" />
                            Para: <span className="font-bold text-slate-800 ml-1">{item.destinatarioNome}</span>
                          </div>
                        )}
                        
                        {((item.carbo && (item.tipoItem !== "PERSONALIZADA" || Number(item.carboGramas || 0) > 0)) ||
                          (item.proteina && (item.tipoItem !== "PERSONALIZADA" || Number(item.proteinaGramas || 0) > 0)) ||
                          (item.legume && (item.tipoItem !== "PERSONALIZADA" || Number(item.legumeGramas || 0) > 0)) ||
                          (item.feijao && (item.tipoItem === "PERSONALIZADA" ? Number(item.feijaoGramas || 0) > 0 : !!item.adicionarFeijao)) ||
                          item.complemento) && (
                          <div className="bg-slate-50 p-2 rounded-lg grid grid-cols-2 gap-x-4 gap-y-1 text-[11px]">
                            {item.carbo && (item.tipoItem !== "PERSONALIZADA" || Number(item.carboGramas || 0) > 0) && (
                              <div className="text-slate-500">• {formatIngrediente(item.carbo, item.carboGramas, item.tipoItem === "PERSONALIZADA")}</div>
                            )}
                            {item.proteina && (item.tipoItem !== "PERSONALIZADA" || Number(item.proteinaGramas || 0) > 0) && (
                              <div className="text-slate-500">• {formatIngrediente(item.proteina, item.proteinaGramas, item.tipoItem === "PERSONALIZADA")}</div>
                            )}
                            {item.legume && (item.tipoItem !== "PERSONALIZADA" || Number(item.legumeGramas || 0) > 0) && (
                              <div className="text-slate-500">• {formatIngrediente(item.legume, item.legumeGramas, item.tipoItem === "PERSONALIZADA")}</div>
                            )}
                            {item.feijao && (item.tipoItem === "PERSONALIZADA" ? Number(item.feijaoGramas || 0) > 0 : !!item.adicionarFeijao) && (
                              <div className="text-slate-500">• {formatIngrediente(item.feijao, item.feijaoGramas, item.tipoItem === "PERSONALIZADA")}</div>
                            )}
                            {item.complemento && (
                              <div className="text-slate-500">• {formatIngrediente(item.complemento, item.complementoGramas, item.tipoItem === "PERSONALIZADA")}</div>
                            )}
                          </div>
                        )}

                        {item.trocas && (
                          <div className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded-md font-medium">
                            Modificações: {item.trocas}
                          </div>
                        )}

                        {item.observacaoItem && (
                          <div className="text-[11px] text-slate-600 italic bg-amber-50/50 p-2 rounded border-l-2 border-amber-300">
                            "{item.observacaoItem}"
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between rounded-b-2xl">
             <Button
              variant="destructive"
              className="rounded-xl px-6"
              onClick={() => agendamentoSelecionado && handleDeleteAgendamento(agendamentoSelecionado.id)}
            >
              <Trash className="mr-2 h-4 w-4" /> Excluir
            </Button>

            <div className="flex gap-2">
              <Button
                variant="outline"
                className="rounded-xl px-4 border-amber-200 text-amber-700 hover:bg-amber-50"
                onClick={async () => {
                  if (!agendamentoSelecionado) return;
                  const comentario = window.prompt("Comentário interno do pedido:", agendamentoSelecionado.observacoes || "");
                  if (comentario === null) return;
                  try {
                    const agendamentoId = Number(agendamentoSelecionado._raw?.agendamentoId ?? agendamentoSelecionado.id);
                    await apiFetch(`/agendamentos/${agendamentoId}/comentario`, {
                      method: "PATCH",
                      body: JSON.stringify({ observacoes: comentario }),
                    });
                    const observacoes = comentario.trim() || undefined;
                    setAgendamentos((atuais) => atuais.map((item) => item.id === agendamentoSelecionado.id ? { ...item, observacoes } : item));
                    setAgendamentoSelecionado((atual) => atual ? { ...atual, observacoes } : atual);
                    toast({ title: "Comentário salvo" });
                  } catch (erro: any) {
                    toast({ title: "Não foi possível salvar", description: erro?.message, variant: "destructive" });
                  }
                }}
              >
                <MessageCircle className="mr-2 h-4 w-4" /> Comentário interno
              </Button>
              <Button variant="outline" className="rounded-xl px-6" onClick={() => setDetalhesDialogOpen(false)}>
                Fechar
              </Button>
              <Button
                className="bg-emerald-700 hover:bg-emerald-800 rounded-xl px-8 shadow-lg shadow-emerald-100"
                onClick={async () => {
                  if (!agendamentoSelecionado) return;
                  try {
                    const agendamentoId = Number(
                      agendamentoSelecionado._raw?.agendamentoId ?? agendamentoSelecionado.id,
                    );
                    const agendamentoCompleto = await getAgendamentoById<any>(agendamentoId);
                    setModoEdicao(true);
                    setAgendamentoEditandoId(agendamentoId);
                    setDadosEdicao(
                      montarDadosEdicaoAgendamento({
                        ...agendamentoSelecionado,
                        _raw: agendamentoCompleto || agendamentoSelecionado._raw,
                      }),
                    );
                    setDetalhesDialogOpen(false);
                    setCadastroOpen(true);
                  } catch (erro: any) {
                    toast({
                      title: "Não foi possível abrir a edição",
                      description: erro?.message || "Falha ao carregar os dados completos do pedido.",
                      variant: "destructive",
                    });
                  }
                }}
              >
                Editar Pedido
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Sheet open={preparoSheetOpen} onOpenChange={setPreparoSheetOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>Relatório de Preparo - {formatDate(selectedDate)}</SheetTitle>
          </SheetHeader>

          <div className="py-6">
            {errorRelatorioPreparos ? (
              <div className="text-sm text-destructive">{errorRelatorioPreparos}</div>
            ) : (
              <Tabs defaultValue="lista1" className="w-full">
                <TabsList className="w-full grid grid-cols-2 text-xs">
                  <TabsTrigger value="lista1">Total Preparado</TabsTrigger>
                  <TabsTrigger value="lista2">Ingredientes Crus</TabsTrigger>
                </TabsList>
                
                <TabsContent value="lista1" className="mt-4">
                  <ScrollArea className="h-[60vh]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Preparo</TableHead>
                          <TableHead className="text-right">Peso Pronto</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(relatorioPreparos?.prontos ?? []).length > 0 ? (
                          <>
                            {relatorioPreparos!.prontos.map((row) => (
                              <TableRow key={row.preparoId}>
                                <TableCell>{row.nome}</TableCell>
                                <TableCell className="text-right font-medium">
                                  {formatKg(Number(row.kgPronto ?? 0))} {row.unidade || "kg"}
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow>
                              <TableCell className="font-bold text-slate-800">TOTAL</TableCell>
                              <TableCell className="text-right font-black text-slate-800">
                                {formatKg(relatorioPreparos!.prontos.filter((r) => (r.unidade || "kg") === "kg").reduce((acc, r) => acc + Number(r.kgPronto ?? 0), 0))} kg
                              </TableCell>
                            </TableRow>
                          </>
                        ) : (
                          <TableRow>
                            <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">Nenhum dado encontrado</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="lista2" className="mt-4">
                  <ScrollArea className="h-[60vh]">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Ingrediente (Ref. Cru)</TableHead>
                          <TableHead className="text-right">Peso Cru</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {(relatorioPreparos?.crus ?? []).length > 0 ? (
                          <>
                            {relatorioPreparos!.crus.map((row) => (
                              <TableRow key={row.ingredienteId}>
                                <TableCell>{row.nome}</TableCell>
                                <TableCell className="text-right font-medium text-emerald-700">
                                  {formatKg(Number(row.kgCru ?? 0))} kg
                                </TableCell>
                              </TableRow>
                            ))}
                            <TableRow>
                              <TableCell className="font-bold text-slate-800">TOTAL</TableCell>
                              <TableCell className="text-right font-black text-slate-800">
                                {formatKg(relatorioPreparos!.crus.reduce((acc, r) => acc + Number(r.kgCru ?? 0), 0))} kg
                              </TableCell>
                            </TableRow>
                          </>
                        ) : (
                          <TableRow>
                            <TableCell colSpan={2} className="text-center py-8 text-muted-foreground">Nenhum dado encontrado</TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </TabsContent>
              </Tabs>
            )}
            <div className="flex justify-center mt-4">
              <Button
                variant="outline"
                disabled={downloadingPreparos}
                className="bg-green-800 text-white"
                onClick={async () => {
                  const dateISO = utils.toISODateOnly(selectedDate);
                  const ok = await downloadPreparosDocx({ data: dateISO });
                  if (!ok) toast({ title: "Falha ao baixar DOCX", variant: "destructive" });
                }}
              >
                Baixar DOCX
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
      <Sheet open={producaoSheetOpen} onOpenChange={setProducaoSheetOpen}>
        <SheetContent className="sm:max-w-md">
          <SheetHeader>
            <SheetTitle>
              Produção do Dia - {formatDate(selectedDate)}
            </SheetTitle>
          </SheetHeader>
          <div className="py-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Item</TableHead>
                  <TableHead className="text-right">Quantidade</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {Object.entries(calcularProducaoDoDia()).map(
                  ([item, quantidade]) => (
                    <TableRow key={item}>
                      <TableCell>{item}</TableCell>
                      <TableCell className="text-right">{quantidade}</TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>

          </div>
        </SheetContent>
      </Sheet>

      <Sheet open={relatorioMensalSheetOpen} onOpenChange={setRelatorioMensalSheetOpen}>
        <SheetContent className="w-[calc(100vw-24px)] sm:w-[calc(100vw-280px)] sm:max-w-none overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Relatório mensal de marmitas</SheetTitle>
          </SheetHeader>

          <div className="py-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_180px_auto] gap-3 items-end">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Data inicial</label>
                <Input
                  type="date"
                  value={relatorioMensalInicio}
                  onChange={(event) => setRelatorioMensalInicio(event.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Data final</label>
                <Input
                  type="date"
                  value={relatorioMensalFim}
                  onChange={(event) => setRelatorioMensalFim(event.target.value)}
                  className="h-10 rounded-xl"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-600">Tipo</label>
                <select
                  value={relatorioMensalTipo}
                  onChange={(event) => setRelatorioMensalTipo(event.target.value as RelatorioMensalTipo)}
                  className="h-10 w-full rounded-xl border border-input bg-background px-3 text-sm"
                >
                  <option value="todos">Todos</option>
                  <option value="voucher">Voucher</option>
                  <option value="plano">Plano</option>
                  <option value="normal">Normal</option>
                </select>
              </div>
              <Button
                className="h-10 rounded-xl bg-emerald-700 hover:bg-emerald-800"
                disabled={loadingRelatorioMensal}
                onClick={() => getRelatorioMensal({
                  dataInicio: relatorioMensalInicio,
                  dataFim: relatorioMensalFim,
                  tipo: relatorioMensalTipo,
                })}
              >
                {loadingRelatorioMensal ? "Carregando..." : "Filtrar"}
              </Button>
            </div>

            {errorRelatorioMensal ? (
              <div className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                {errorRelatorioMensal}
              </div>
            ) : null}

            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {(relatorioMensal?.tamanhos || ["200g", "300g", "400g", "500g", "Outros"]).map((tamanho) => (
                <div key={tamanho} className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="text-xs font-bold text-slate-500">{tamanho}</div>
                  <div className="text-xl font-black text-slate-800">
                    {formatQuantidade(
                      Number((relatorioMensal?.totais.voucher as any)?.[tamanho] || 0)
                      + Number((relatorioMensal?.totais.plano as any)?.[tamanho] || 0)
                      + Number((relatorioMensal?.totais.normal as any)?.[tamanho] || 0),
                    )}
                  </div>
                </div>
              ))}
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                <div className="text-xs font-bold text-emerald-700">Total</div>
                <div className="text-xl font-black text-emerald-900">
                  {formatQuantidade(relatorioMensal?.totais.total || 0)}
                </div>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <Table className="min-w-[1120px] text-sm">
                <TableHeader>
                  <TableRow className="bg-slate-50">
                    <TableHead className="w-[112px] px-3">Dia</TableHead>
                    {(relatorioMensal?.tamanhos || ["200g", "300g", "400g", "500g", "Outros"]).map((tamanho) => (
                      <TableHead key={tamanho} className="px-2 text-right whitespace-nowrap">Total {tamanho}</TableHead>
                    ))}
                    <TableHead className="px-2 text-right whitespace-nowrap">Voucher</TableHead>
                    {(relatorioMensal?.tamanhos || ["200g", "300g", "400g", "500g", "Outros"]).map((tamanho) => (
                      <TableHead key={`plano-${tamanho}`} className="px-2 text-right text-emerald-700 whitespace-nowrap">Plano {tamanho}</TableHead>
                    ))}
                    <TableHead className="px-2 text-right text-emerald-700 whitespace-nowrap">Plano total</TableHead>
                    <TableHead className="px-2 text-right whitespace-nowrap">Normal</TableHead>
                    <TableHead className="px-3 text-right whitespace-nowrap">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(relatorioMensal?.linhas || []).map((row) => (
                    <TableRow key={row.data}>
                      <TableCell className="px-3 font-medium whitespace-nowrap">{row.label}</TableCell>
                      {relatorioMensal!.tamanhos.map((tamanho) => (
                        <TableCell key={tamanho} className="px-2 text-right">
                          {formatQuantidade(
                            Number(row.voucher[tamanho] || 0)
                            + Number(row.plano[tamanho] || 0)
                            + Number(row.normal[tamanho] || 0),
                          )}
                        </TableCell>
                      ))}
                      <TableCell className="px-2 text-right text-blue-700">{formatQuantidade(totalCategoriaRelatorioMensal(row, "voucher"))}</TableCell>
                      {relatorioMensal!.tamanhos.map((tamanho) => (
                        <TableCell key={`plano-${row.data}-${tamanho}`} className="px-2 text-right text-emerald-700">
                          {formatQuantidade(Number(row.plano[tamanho] || 0))}
                        </TableCell>
                      ))}
                      <TableCell className="px-2 text-right font-bold text-emerald-700">{formatQuantidade(totalCategoriaRelatorioMensal(row, "plano"))}</TableCell>
                      <TableCell className="px-2 text-right text-slate-700">{formatQuantidade(totalCategoriaRelatorioMensal(row, "normal"))}</TableCell>
                      <TableCell className="px-3 text-right font-bold">{formatQuantidade(row.total)}</TableCell>
                    </TableRow>
                  ))}
                  {relatorioMensal && relatorioMensal.linhas.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={15} className="py-8 text-center text-sm text-slate-500">
                        Nenhuma marmita encontrada nesse período.
                      </TableCell>
                    </TableRow>
                  ) : null}
                </TableBody>
              </Table>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      <NovoAgendamentoNovoLayout
        modoOrcamento={modoOrcamento}
        open={cadastroOpen}
        onOpenChange={(open) => {
          setCadastroOpen(open);

          if (!open) {
            if (modoOrcamento) {
              setModoOrcamento(false);
              window.history.replaceState({}, "", "/agendamentos");
            }
            setModoEdicao(false);
            setAgendamentoEditandoId(null);
            setDadosEdicao(null);
          }
        }}
        clientes={clientes.map((c) => {
          const enderecoPrincipal =
            c.enderecos?.find((e) => e.principal) ?? c.enderecos?.[0];

          const enderecoTexto =
            enderecoPrincipal?.endereco ||
            (enderecoPrincipal ? formatEndereco(enderecoPrincipal) : "");

          return {
            id: String(c.id),
            nome: c.nome,
            telefone: c.telefone,
            valorTaxaEntregaManual: c.valorTaxaEntregaManual,
            enderecoPrincipal: enderecoTexto,
            enderecos: c.enderecos,
            tags: c.tags,
            planos: c.planos || [],
          };
        })}
        tamanhos={tamanhos.map((t) => ({
          id: String(t.id),
          nome: t.nome,
          valorUnitario: Number(t.valorUnitario ?? 0),
          valor10: Number(t.valor10 ?? 0),
          valor20: Number(t.valor20 ?? 0),
          valor40: Number(t.valor40 ?? 0),
        }))}
        opcoesPadrao={opcoesPadrao}
        carboidratos={carboidratos}
        proteinas={proteinas}
        legumes={legumes}
        feijoes={feijoes}
        complementos={complementos}
        salgados={salgados.map((s) => ({
          id: String(s.id),
          nome: s.nome,
          preco: Number(s.preco || 0),
        }))}
        congeladas={congeladas.map((c) => ({
          id: String(c.id),
          nome: c.nome,
          tamanhoGramas: c.tamanhoGramas,
          quantidade: Number(c.quantidade || 0),
        }))}
        initialData={dadosEdicao}
        savingCliente={savingClientes}
        onCreateCliente={createCliente}
        onUpdateCliente={updateCliente}
        onSubmit={async (payload) => {
          if (modoOrcamento) {
            const resumo = payload.orcamentoResumo || {};
            const dinheiro = (valor: number) => Number(valor || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
            const linhasItens = (resumo.itens || []).map((item: any) =>
              `• ${item.quantidade}x ${item.nome}${item.detalhe ? ` — ${item.detalhe}` : ""}: ${dinheiro(item.valor)}`,
            );
            const mensagem = [
              `Olá, ${String(resumo.clienteNome || "cliente").split(" ")[0]}! Segue o orçamento solicitado:`,
              "",
              ...linhasItens,
              "",
              `Subtotal: ${dinheiro(resumo.subtotal)}`,
              Number(resumo.taxaEntrega || 0) > 0 ? `Taxa de entrega: ${dinheiro(resumo.taxaEntrega)}` : null,
              Number(resumo.desconto || 0) > 0 ? `Desconto: - ${dinheiro(resumo.desconto)}` : null,
              resumo.cupom ? `Cupom utilizado: ${resumo.cupom}` : null,
              Number(resumo.descontoCupom || 0) > 0 ? `Desconto do cupom: - ${dinheiro(resumo.descontoCupom)}` : null,
              `*Total: ${dinheiro(resumo.total)}*`,
              "",
              "Este orçamento não reserva data nem estoque. Para confirmar, responda esta mensagem.",
            ].filter((linha): linha is string => linha !== null).join("\n");
            await navigator.clipboard.writeText(mensagem);
            toast({ title: "Orçamento copiado", description: "A mensagem está pronta para enviar ao cliente." });
            setModoOrcamento(false);
            window.history.replaceState({}, "", "/agendamentos");
            return;
          }
          let pedidoCriadoId: number | null = null;
          let agendamentoCriadoId: number | null = null;
          let agendamentoAtualizadoApi: any = null;
          if (modoEdicao && agendamentoEditandoId) {
            agendamentoAtualizadoApi = await updateAgendamento(agendamentoEditandoId, {
              enderecoOriginal: payload.enderecoOriginal,
              pedidosPublicosIds: payload.pedidosPublicosIds,
              planosCompradosIds: payload.planosCompradosIds,
              ajustesTaxasPlano: payload.ajustesTaxasPlano,
              tipo: payload.tipo,
              data: payload.data,
              dataEntregaCongelada: payload.dataEntregaCongelada,
              congelarSubtipo: payload.congelarSubtipo,
              faixaHorario: payload.faixaHorario,
              endereco: payload.endereco,
              entregaLatitude: payload.entregaLatitude,
              entregaLongitude: payload.entregaLongitude,
              observacoes: payload.observacoes ?? null,
              precisaTroco: payload.precisaTroco,
              trocoPara: payload.trocoPara,
              formaPagamento: payload.formaPagamento,
              voucherCodigo: payload.voucherCodigo,
              cupomId: payload.cupomId,
              formaPagamentoTaxaVoucher: payload.formaPagamentoTaxaVoucher,
              formaPagamentoRestanteVoucher: payload.formaPagamentoRestanteVoucher,
              voucherGruposPedido: Array.from(new Set([
                ...(Array.isArray(payload.voucherGruposPedido) ? payload.voucherGruposPedido : []),
                ...(Array.isArray(payload.itens)
                  ? payload.itens
                      .filter((it: any) => !!it.voucher)
                      .map((it: any) => String(it.grupoPedido || "").trim())
                  : []),
              ].filter(Boolean))),
              pagamentoJaRealizado: payload.pagamentoJaRealizado,
              usarCredito: payload.usarCredito,
              valorDescontoManual: payload.valorDescontoManual,
              motivoDescontoManual: payload.motivoDescontoManual,
              senhaAutorizacao: payload.senhaAutorizacao,
              cobrarTaxaEntrega: payload.cobrarTaxaEntrega,
              abaterTaxaEntregaPlano: payload.abaterTaxaEntregaPlano,
              itens: payload.itens.map((it: any) => ({
                tipoItem: it.tipoItem,
                destinatarioNome: it.destinatarioNome,
                grupoPedido: it.grupoPedido,
                incluirRateioEntrega: it.incluirRateioEntrega !== false,
                tamanhoId: it.tamanhoId ? Number(it.tamanhoId) : null,
                salgadoId: it.salgadoId ? Number(it.salgadoId) : null,
                congeladaId: it.congeladaId ? Number(it.congeladaId) : null,
                quantidade: Number(it.quantidade),

                opcaoId: it.opcaoId ? Number(it.opcaoId) : null,
                carboId: it.carboId ? Number(it.carboId) : null,
                proteinaId: it.proteinaId ? Number(it.proteinaId) : null,
                legumeId: it.legumeId ? Number(it.legumeId) : null,
                feijaoId: it.feijaoId ? Number(it.feijaoId) : null,
                complementoId: it.complementoId ? Number(it.complementoId) : null,
                trocaCarboId: it.trocaCarboId ? Number(it.trocaCarboId) : null,
                trocaProteinaId: it.trocaProteinaId ? Number(it.trocaProteinaId) : null,
                trocaLegumeId: it.trocaLegumeId ? Number(it.trocaLegumeId) : null,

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
                observacaoItem: it.observacaoItem ?? "",
                precoUnit: Number(it.precoUnit ?? 0),
                usarPlano: !!it.usarPlano,
                voucher: !!it.voucher,
              })),
            });
            if (agendamentoAtualizadoApi) {
              const atualizadoUi = mapApiToUi(agendamentoAtualizadoApi);
              const dataSelecionadaAtual = utils.toISODateOnly(selectedDate);
              const dataAtualizada = String(atualizadoUi.data || "").slice(0, 10);
              setAgendamentos((atuais) => {
                const semAntigo = atuais.filter((item) => item.id !== atualizadoUi.id);
                return dataAtualizada === dataSelecionadaAtual ? [...semAntigo, atualizadoUi] : semAntigo;
              });
              setAgendamentoSelecionado((atual) => atual?.id === atualizadoUi.id ? atualizadoUi : atual);
            }
            const pedidosPublicosImportadosIds = Array.from(new Set([
              ...(Array.isArray(payload.pedidosPublicosIds) ? payload.pedidosPublicosIds : []),
              ...(Array.isArray(dadosEdicao?.pedidosPublicosIds) ? dadosEdicao.pedidosPublicosIds : []),
              ...(dadosEdicao?.pedidoPublicoId ? [dadosEdicao.pedidoPublicoId] : []),
            ].map(Number).filter(Boolean)));
            await Promise.all(pedidosPublicosImportadosIds.map((pedidoPublicoImportadoId) =>
              apiFetch(`${String(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api").replace(/\/+$/, "")}/pedidos-publicos/${pedidoPublicoImportadoId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  clienteId: Number(payload.clienteId),
                  status: "AGENDADO",
                  agendamentoId: agendamentoEditandoId,
                }),
              })
            ));
          } else {
            const criado = await createAgendamento({
              clienteId: Number(payload.clienteId),
              pedidosPublicosIds: Array.from(new Set([
                ...(Array.isArray(payload.pedidosPublicosIds) ? payload.pedidosPublicosIds : []),
                ...(Array.isArray(dadosEdicao?.pedidosPublicosIds) ? dadosEdicao.pedidosPublicosIds : []),
                ...(dadosEdicao?.pedidoPublicoId ? [dadosEdicao.pedidoPublicoId] : []),
              ].map(Number).filter(Boolean))),
              planosCompradosIds: payload.planosCompradosIds,
              ajustesTaxasPlano: payload.ajustesTaxasPlano,
              tipo: payload.tipo,
              data: payload.data,
              dataEntregaCongelada: payload.dataEntregaCongelada,
              congelarSubtipo: payload.congelarSubtipo,
              faixaHorario: payload.faixaHorario,
              endereco: payload.endereco,
              entregaLatitude: payload.entregaLatitude,
              entregaLongitude: payload.entregaLongitude,
              observacoes: payload.observacoes ?? null,
              precisaTroco: payload.precisaTroco,
              trocoPara: payload.trocoPara,
              formaPagamento: payload.formaPagamento,
              senhaAutorizacao: payload.senhaAutorizacao,
              voucherCodigo: payload.voucherCodigo,
              cupomId: payload.cupomId,
              formaPagamentoTaxaVoucher: payload.formaPagamentoTaxaVoucher,
              formaPagamentoRestanteVoucher: payload.formaPagamentoRestanteVoucher,
              voucherGruposPedido: Array.from(new Set([
                ...(Array.isArray(payload.voucherGruposPedido) ? payload.voucherGruposPedido : []),
                ...(Array.isArray(payload.itens)
                  ? payload.itens
                      .filter((it: any) => !!it.voucher)
                      .map((it: any) => String(it.grupoPedido || "").trim())
                  : []),
              ].filter(Boolean))),
              pagamentoJaRealizado: payload.pagamentoJaRealizado,
              usarCredito: payload.usarCredito,
              valorDescontoManual: payload.valorDescontoManual,
              motivoDescontoManual: payload.motivoDescontoManual,
              cobrarTaxaEntrega: payload.cobrarTaxaEntrega,
              abaterTaxaEntregaPlano: payload.abaterTaxaEntregaPlano,
              itens: payload.itens.map((it: any) => ({
                tipoItem: it.tipoItem,
                destinatarioNome: it.destinatarioNome,
                grupoPedido: it.grupoPedido,
                incluirRateioEntrega: it.incluirRateioEntrega !== false,
                tamanhoId: it.tamanhoId ? Number(it.tamanhoId) : null,
                salgadoId: it.salgadoId ? Number(it.salgadoId) : null,
                congeladaId: it.congeladaId ? Number(it.congeladaId) : null,
                quantidade: Number(it.quantidade),

                opcaoId: it.opcaoId ? Number(it.opcaoId) : null,
                carboId: it.carboId ? Number(it.carboId) : null,
                proteinaId: it.proteinaId ? Number(it.proteinaId) : null,
                legumeId: it.legumeId ? Number(it.legumeId) : null,
                feijaoId: it.feijaoId ? Number(it.feijaoId) : null,
                complementoId: it.complementoId ? Number(it.complementoId) : null,
                trocaCarboId: it.trocaCarboId ? Number(it.trocaCarboId) : null,
                trocaProteinaId: it.trocaProteinaId ? Number(it.trocaProteinaId) : null,
                trocaLegumeId: it.trocaLegumeId ? Number(it.trocaLegumeId) : null,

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
                observacaoItem: it.observacaoItem ?? "",
                precoUnit: Number(it.precoUnit ?? 0),
                usarPlano: !!it.usarPlano,
                voucher: !!it.voucher,
              })),
            });
            pedidoCriadoId = Number(criado.pedidoId);
            agendamentoCriadoId = Number(criado.agendamentoId);
            if (criado.entregaIntegracao?.status === "PENDENTE") {
              sonnerToast.warning("Entrega pendente no LevaCerto", {
                description: criado.entregaIntegracao.message, duration: Infinity,
                action: { label: "Tentar novamente", onClick: async () => {
                  try {
                    const result = await integrarEntrega(Number(criado.agendamentoId));
                    if (result.entregaIdExterno) sonnerToast.success("Entrega sincronizada com o LevaCerto");
                    else sonnerToast.info(result.reason || "Esse agendamento não requer envio");
                  } catch (error: any) {
                    sonnerToast.error("Entrega ainda pendente", { description: error?.message || "Tente novamente mais tarde." });
                  }
                } },
              });
            }
            if (criado.entregaIntegracao?.status === "NAO_CONFIGURADA" &&
              (payload.tipo === "ENTREGA" || (payload.tipo === "CONGELAR" && payload.congelarSubtipo === "ENTREGA"))) {
              sonnerToast.warning("Agendamento salvo", { description: "A integração com o LevaCerto ainda não está configurada.", duration: 12000 });
            }

            const pedidosPublicosImportadosIds = Array.from(new Set([
              ...(Array.isArray(payload.pedidosPublicosIds) ? payload.pedidosPublicosIds : []),
              ...(Array.isArray(dadosEdicao?.pedidosPublicosIds) ? dadosEdicao.pedidosPublicosIds : []),
              ...(dadosEdicao?.pedidoPublicoId ? [dadosEdicao.pedidoPublicoId] : []),
            ].map(Number).filter(Boolean)));
            await Promise.all(pedidosPublicosImportadosIds.map((pedidoPublicoImportadoId) =>
              apiFetch(`${String(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api").replace(/\/+$/, "")}/pedidos-publicos/${pedidoPublicoImportadoId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  clienteId: Number(payload.clienteId),
                  status: "AGENDADO",
                  agendamentoId: Number(criado.agendamentoId),
                }),
              })
            ));
          }

          const date = utils.toISODateOnly(selectedDate);
          const res = await getAgendamentos({ date, page: 1, pageSize: 200 });
          const agendamentosAtualizados = (res.rows || []).map(mapApiToUi);
          setAgendamentos(agendamentosAtualizados);

          if (pedidoCriadoId != null) {
            let novoPedido = agendamentosAtualizados.find(
              (agendamento) =>
                (agendamentoCriadoId != null && agendamento.id === String(agendamentoCriadoId)) ||
                agendamento.numeroPedido === `#${pedidoCriadoId}`,
            );

            if (!novoPedido && agendamentoCriadoId != null) {
              const agendamentoCriado = await getAgendamentoById(agendamentoCriadoId);
              novoPedido = mapApiToUi(agendamentoCriado);
            }

            if (novoPedido) {
              await copiarResumoPedido(novoPedido);
            } else {
              toast({
                title: "Pedido criado",
                description: "O pedido foi salvo, mas não foi possível copiar o resumo automaticamente.",
                variant: "destructive",
              });
            }
          }

          setCadastroOpen(false);
        }}
      />
    </div>
  );
}
