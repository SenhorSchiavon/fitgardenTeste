"use client";
import { type ComponentProps, useEffect, useMemo, useState } from "react";
import { ptBR } from "date-fns/locale";
import { toast } from "sonner";
import {
  useAgendamentos,
  PedidoPendenteRow,
  FormaPagamento,
} from "@/hooks/useAgendamentos";
import { Button } from "@/components/ui/button";
import { Calendar, CalendarDayButton } from "@/components/ui/calendar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  CreditCard,
  MapPin,
  Phone,
  TruckIcon,
  User,
  CalendarIcon,
  CheckCircle2,
  RotateCcw,
  XCircle,
  Check,
  MessageCircle,
} from "lucide-react";
import { Header } from "@/components/header";
import { apiFetch } from "@/hooks/api";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { usePlanosCliente } from "@/hooks/usePlanosCliente";
import { formatarRetirada } from "@/components/retirada-agendamento";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

type PedidoAberto = {
  id: string;
  numeroPedido: string;
  cliente: string;
  tipoEntrega: "NAO_DEFINIR" | "ENTREGA" | "RETIRADA" | "CONGELAR";
  faixaHorario: "13-15" | "15-17" | "17-18" | "18-20:30";
  endereco: string;
  zona:
    | "CENTRO"
    | "ZONA SUL"
    | "ZONA NORTE"
    | "ZONA LESTE"
    | "CAMBÉ"
    | "IBIPORÃ";
  telefone: string;
  quantidade: number;
  formaPagamento: string;
  entregador: string;
  observacoes?: string;
  itens: {
    nome: string;
    tamanho: string;
    quantidade: number;
  }[];
  data: string;
};

function toISODateOnly(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function moneyBr(value: number) {
  return Number(value || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function getWhatsappUrl(telefone: string, mensagem: string) {
  const digits = String(telefone || "").replace(/\D/g, "");
  if (!digits) return null;
  const phone = digits.startsWith("55") ? digits : `55${digits}`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(mensagem)}`;
}

function PendingCalendarDayButton(props: ComponentProps<typeof CalendarDayButton>) {
  const hasPending = !!props.modifiers.pending;
  const isSelected = !!props.modifiers.selected;

  return (
    <div className="relative h-full w-full">
      <CalendarDayButton {...props} />
      {hasPending && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-1 left-1/2 h-1.5 w-1.5 -translate-x-1/2 rounded-full ${
            isSelected ? "bg-white" : "bg-red-500"
          }`}
        />
      )}
    </div>
  );
}

export default function PedidosAberto() {
  const {
    loading,
    getPedidosPendentes,
    getPagamentosParaConciliar,
    finalizarPagamento,
    conciliarPagamento,
    marcarPagamentoNaoPago,
  } = useAgendamentos();
  const {
    listPlanosNaoPagos,
    marcarPlanoComoPago,
    saving: savingPlanoCliente,
  } = usePlanosCliente();

  const [pedidosAberto, setPedidosAberto] = useState<PedidoPendenteRow[]>([]);
  const [pedidosPendentesCalendario, setPedidosPendentesCalendario] = useState<PedidoPendenteRow[]>([]);
  const [pagamentosConciliar, setPagamentosConciliar] = useState<PedidoPendenteRow[]>([]);
  const [conferenciaSelecionada, setConferenciaSelecionada] = useState<PedidoPendenteRow | null>(null);
  const [valorConferido, setValorConferido] = useState("");
  const [salvandoConferencia, setSalvandoConferencia] = useState(false);
  const [planosNaoPagos, setPlanosNaoPagos] = useState<any[]>([]);
  const [dataFiltro, setDataFiltro] = useState(() => toISODateOnly(new Date()));
  const [calendarioOpen, setCalendarioOpen] = useState(false);
  const [filtroPendentes, setFiltroPendentes] = useState<"todos" | "a-definir" | "definidos">("todos");
  const [filtroConciliacao, setFiltroConciliacao] = useState<"todos" | "a-conciliar" | "conciliados">("todos");
  const [salvandoObservacao, setSalvandoObservacao] = useState<Record<string, boolean>>({});

  const [pedidoSelecionado, setPedidoSelecionado] =
    useState<PedidoPendenteRow | null>(null);
  const [detalhesDialogOpen, setDetalhesDialogOpen] = useState(false);
  const [pagamentoDialogOpen, setPagamentoDialogOpen] = useState(false);

  const [formaPagamentoFinal, setFormaPagamentoFinal] =
    useState<Exclude<FormaPagamento, "PLANO" | "A_DEFINIR">>("PIX");
  const [senhaAutorizacaoPagamento, setSenhaAutorizacaoPagamento] = useState("");

  const pedidosAbertoFiltrados = useMemo(() => {
    const pedidosComDebitoForaDaCompraDoPlano = pedidosAberto.filter((pedido) => {
      const valorComprasPlanoPendentes = (pedido.pagamentos || [])
        .filter((pagamento) =>
          pagamento.status === "PENDENTE" &&
          pagamento.planoClienteId &&
          Number(pagamento.consumoUnidades || 0) === 0 &&
          Number(pagamento.consumoEntregas || 0) === 0 &&
          Number(pagamento.consumoAdicionais || 0) === 0,
        )
        .reduce((total, pagamento) => total + Number(pagamento.valor || 0), 0);
      const valorPendenteTotal = Number(pedido.valorTotalFinal ?? pedido.valorTotal ?? 0);
      return Math.max(0, valorPendenteTotal - valorComprasPlanoPendentes) > 0.009;
    });
    if (filtroPendentes === "a-definir") {
      return pedidosComDebitoForaDaCompraDoPlano.filter((pedido) => pedido.formaPagamento === "A_DEFINIR" || pedido.tipoEntrega === "NAO_DEFINIR");
    }
    if (filtroPendentes === "definidos") {
      return pedidosComDebitoForaDaCompraDoPlano.filter((pedido) => pedido.formaPagamento !== "A_DEFINIR" && pedido.tipoEntrega !== "NAO_DEFINIR");
    }
    return pedidosComDebitoForaDaCompraDoPlano;
  }, [filtroPendentes, pedidosAberto]);

  const pagamentosConciliarFiltrados = useMemo(() => {
    if (filtroConciliacao === "a-conciliar") {
      return pagamentosConciliar.filter((pedido) => !pedido.conciliado);
    }
    if (filtroConciliacao === "conciliados") {
      return pagamentosConciliar.filter((pedido) => pedido.conciliado);
    }
    return pagamentosConciliar;
  }, [filtroConciliacao, pagamentosConciliar]);

  const planosNaoPagosDoDia = useMemo(() => {
    return planosNaoPagos
      .map((plano) => {
        const pagamentoCompra = (plano.pagamentos || []).find((pagamento: any) =>
          Number(pagamento.consumoUnidades || 0) === 0 &&
          Number(pagamento.consumoEntregas || 0) === 0 &&
          Number(pagamento.consumoAdicionais || 0) === 0 &&
          Number(pagamento.valor || 0) > 0 && pagamento.status === "PENDENTE",
        );
        const dataEntrega = pagamentoCompra?.pedido?.agendamento?.data || null;
        return {
          ...plano,
          pagamentoCompra,
          dataReferencia: plano.createdAt,
          dataEntrega,
          dataEhEntrega: false,
        };
      })
      .filter((plano) => plano.dataReferencia && toISODateOnly(new Date(plano.dataReferencia)) === dataFiltro);
  }, [planosNaoPagos, dataFiltro]);

  const planosPendentesPedidoSelecionado = useMemo(() => {
    return (pedidoSelecionado?.pagamentos || [])
      .filter((pagamento) =>
        pagamento.status === "PENDENTE" &&
        pagamento.planoClienteId &&
        Number(pagamento.consumoUnidades || 0) === 0 &&
        Number(pagamento.consumoEntregas || 0) === 0 &&
        Number(pagamento.consumoAdicionais || 0) === 0,
      )
      .map((pagamento) => ({
        ...pagamento.planoCliente,
        id: Number(pagamento.planoClienteId),
        pagamentoId: pagamento.id,
        valorPendente: Number(pagamento.valor || 0),
      }));
  }, [pedidoSelecionado]);

  const valorPlanosPendentesPedidoSelecionado = useMemo(() => {
    return planosPendentesPedidoSelecionado.reduce((total, plano) => {
      return total + Number(plano.valorPendente || 0);
    }, 0);
  }, [planosPendentesPedidoSelecionado]);

  const valorTotalPedidoSelecionado = Number(pedidoSelecionado?.valorTotal ?? 0);
  const valorPedidoSelecionado = Number(
    pedidoSelecionado?.valorTotalFinal ?? pedidoSelecionado?.valorTotal ?? 0,
  );
  const valorPedidoTaxaPendente = Math.max(
    0,
    valorPedidoSelecionado - valorPlanosPendentesPedidoSelecionado,
  );

  const selectedDate = useMemo(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dataFiltro)) return undefined;
    const [year, month, day] = dataFiltro.split("-").map(Number);
    return new Date(year, (month || 1) - 1, day || 1);
  }, [dataFiltro]);

  const datasComPendencias = useMemo(() => {
    const datas = new Set<string>();
    pedidosPendentesCalendario.forEach((pedido) => {
      if (pedido.data) datas.add(toISODateOnly(new Date(pedido.data)));
    });
    planosNaoPagos.forEach((plano) => {
      const pagamentoCompra = (plano.pagamentos || []).find((pagamento: any) =>
        Number(pagamento.consumoUnidades || 0) === 0 &&
        Number(pagamento.consumoEntregas || 0) === 0 &&
        Number(pagamento.consumoAdicionais || 0) === 0 &&
        Number(pagamento.valor || 0) > 0,
      );
      const dataReferencia = pagamentoCompra?.pedido?.agendamento?.data || plano.createdAt;
      if (dataReferencia) datas.add(toISODateOnly(new Date(dataReferencia)));
    });
    return datas;
  }, [pedidosPendentesCalendario, planosNaoPagos]);

  async function load(date = dataFiltro) {
    const [resp, conciliacaoResp, planosResp, calendarioResp] = await Promise.all([
      getPedidosPendentes({ date, page: 1, pageSize: 50 }),
      getPagamentosParaConciliar({ date, page: 1, pageSize: 50 }),
      listPlanosNaoPagos(),
      getPedidosPendentes({ page: 1, pageSize: 100 }),
    ]);

    let pedidosCalendario = calendarioResp.rows || [];
    const totalCalendario = Number(calendarioResp.total || pedidosCalendario.length);
    if (totalCalendario > pedidosCalendario.length) {
      const pageSize = 100;
      const totalPages = Math.ceil(totalCalendario / pageSize);
      const demaisPaginas = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
          getPedidosPendentes({ page: index + 2, pageSize }),
        ),
      );
      pedidosCalendario = pedidosCalendario.concat(
        ...demaisPaginas.map((pagina) => pagina.rows || []),
      );
    }

    setPedidosAberto(resp.rows || []);
    setPagamentosConciliar(conciliacaoResp.rows || []);
    setPlanosNaoPagos(planosResp || []);
    setPedidosPendentesCalendario(pedidosCalendario);
  }

  useEffect(() => {
    load(dataFiltro).catch(() => {});
  }, [dataFiltro]);

  const handleShowDetalhes = (pedido: PedidoPendenteRow) => {
    setPedidoSelecionado(pedido);
    setDetalhesDialogOpen(true);
  };

  const handleObservacaoChange = (pedido: PedidoPendenteRow, observacoes: string) => {
    setPedidosAberto((atuais) =>
      atuais.map((item) =>
        item.agendamentoId === pedido.agendamentoId ? { ...item, observacoes } : item,
      ),
    );
    setPagamentosConciliar((atuais) =>
      atuais.map((item) =>
        item.agendamentoId === pedido.agendamentoId ? { ...item, observacoes } : item,
      ),
    );
    setPedidoSelecionado((atual) =>
      atual?.agendamentoId === pedido.agendamentoId ? { ...atual, observacoes } : atual,
    );
  };

  const handleSalvarObservacao = async (pedido: PedidoPendenteRow) => {
    if (!pedido.agendamentoId) {
      toast.error("Comentário disponível apenas para pedidos agendados");
      return;
    }
    const observacoes = String(pedido.observacoes || "").trim();
    const key = String(pedido.agendamentoId);
    setSalvandoObservacao((atuais) => ({ ...atuais, [key]: true }));
    try {
      const res = await apiFetch(`${API_URL}/agendamentos/${pedido.agendamentoId}/comentario`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ observacoes }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.message || "Erro ao salvar observação");
      }
      handleObservacaoChange(pedido, observacoes);
    } catch (error: any) {
      toast.error(error?.message || "Não foi possível salvar a observação");
      await load(dataFiltro).catch(() => {});
    } finally {
      setSalvandoObservacao((atuais) => {
        const proximos = { ...atuais };
        delete proximos[key];
        return proximos;
      });
    }
  };

  const getFaixaHorarioColor = (faixa: string) => {
    switch (faixa) {
      case "13-15":
        return "bg-red-500";
      case "15-17":
        return "bg-orange-500";
      case "17-18":
        return "bg-green-500";
      case "18-20:30":
        return "bg-blue-500";
      default:
        return "bg-gray-500";
    }
  };

  const getZonaColor = (zona: string) => {
    switch (zona) {
      case "CENTRO":
        return "bg-purple-500";
      case "ZONA SUL":
        return "bg-yellow-500";
      case "ZONA NORTE":
        return "bg-pink-500";
      case "ZONA LESTE":
        return "bg-emerald-500";
      case "CAMBÉ":
        return "bg-indigo-500";
      case "IBIPORÃ":
        return "bg-amber-500";
      default:
        return "bg-gray-500";
    }
  };
  const handlePagamento = () => {
    const formaAtual = pedidoSelecionado?.formaPagamento;
    if (formaAtual && formaAtual !== "A_DEFINIR" && formaAtual !== "PLANO") {
      setFormaPagamentoFinal(formaAtual as Exclude<FormaPagamento, "PLANO" | "A_DEFINIR">);
    } else {
      setFormaPagamentoFinal("PIX");
    }
    setSenhaAutorizacaoPagamento("");
    setPagamentoDialogOpen(true);
  };

  const handleFinalizarPagamento = async () => {
    if (!pedidoSelecionado) return;
    if (!pedidoSelecionado.agendamentoId) {
      toast.error("Finalize pedidos sem agendamento pela tela de Sem Agendamento");
      return;
    }
    if ((formaPagamentoFinal === "TROCA" || formaPagamentoFinal === "BONIFICACAO") && !senhaAutorizacaoPagamento.trim()) {
      toast.error("Senha obrigatória", {
        description: "Troca e bonificação só podem ser finalizadas com autorização.",
      });
      return;
    }

    await finalizarPagamento(pedidoSelecionado.agendamentoId, {
      formaPagamento: formaPagamentoFinal,
      senhaAutorizacao: senhaAutorizacaoPagamento.trim() || undefined,
      planoClienteIds: planosPendentesPedidoSelecionado.map((plano) => Number(plano.id)),
    });

    await load(dataFiltro);
    setPagamentoDialogOpen(false);
    setDetalhesDialogOpen(false);
    toast.success("Pagamento finalizado");
  };

  const handleConciliarPagamento = async (pedido: PedidoPendenteRow) => {
    if (!pedido.pagamentoId) {
      toast.error("Pagamento não encontrado para conciliação");
      return;
    }

    setValorConferido("");
    setConferenciaSelecionada(pedido);
  };

  const handleDesconciliarPagamento = async (pedido: PedidoPendenteRow) => {
    if (!pedido.pagamentoId) {
      toast.error("Pagamento não encontrado para conciliação");
      return;
    }

    await conciliarPagamento(pedido.pagamentoId, false);
    await load(dataFiltro);
    toast.success("Pagamento desconciliado");
  };

  const handleMarcarNaoPago = async (pedido: PedidoPendenteRow) => {
    if (!pedido.pagamentoId) {
      toast.error("Pagamento não encontrado");
      return;
    }

    await marcarPagamentoNaoPago(pedido.pagamentoId);
    await load(dataFiltro);
    toast.success("Pagamento marcado como não pago");
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("pt-BR", {
      weekday: "long",
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const formatTipoEntrega = (tipo?: string | null) => {
    if (tipo === "NAO_DEFINIR") return "Não definido";
    if (tipo === "ENTREGA") return "Entrega";
    if (tipo === "RETIRADA") return "Retirada";
    if (tipo === "CONGELAR") return "Congelar";
    return tipo || "-";
  };

  const formatFormaPagamento = (forma?: string | null) => {
    if (forma === "A_DEFINIR") return "Não definido";
    if (forma === "CREDITO") return "Cartão";
    if (forma === "DEBITO") return "Cartão de débito";
    if (forma === "VALE_ALIMENTACAO") return "Vale Alimentação";
    if (forma === "VALE_REFEICAO") return "Vale Refeição";
    if (forma === "DINHEIRO") return "Dinheiro";
    if (forma === "PIX") return "PIX";
    if (forma === "PLANO") return "Plano";
    if (forma === "TROCA") return "Troca";
    if (forma === "BONIFICACAO") return "Bonificação";
    if (forma === "VOUCHER") return "Voucher";
    if (forma === "VOUCHER_TAXA_DINHEIRO") return "Voucher + Dinheiro";
    if (forma === "VOUCHER_TAXA_CARTAO") return "Voucher + Cartão";
    if (forma === "VOUCHER_TAXA_PIX") return "Voucher + PIX";
    return forma || "-";
  };

  const getVoucherCodigo = (pedido: PedidoPendenteRow): string | null => {
    if (pedido.voucherCodigo) return String(pedido.voucherCodigo);
    const pagVoucher = (pedido.pagamentos || []).find(
      (pg) => (pg.forma === "VOUCHER" || pg.voucherId) && (pg.voucherCodigo || (pg as any).voucher?.codigo),
    );
    if (pagVoucher?.voucherCodigo) return String(pagVoucher.voucherCodigo);
    if ((pagVoucher as any)?.voucher?.codigo) return String((pagVoucher as any).voucher.codigo);
    return null;
  };

  const getBadgesPagamento = (pedido: PedidoPendenteRow) => {
    if (pedido.formaPagamento === "PLANO") {
      return [
        {
          key: "plano",
          label: "PLANO",
          variant: "outline" as const,
          className: "border-emerald-300 bg-emerald-50 text-emerald-800 font-bold",
        },
      ];
    }

    const formaStr = String(pedido.formaPagamento || "");
    const isVoucherForma =
      formaStr === "VOUCHER" ||
      formaStr.startsWith("VOUCHER_") ||
      (pedido.pagamentos || []).some((pg) => pg.forma === "VOUCHER" || pg.voucherId);

    if (isVoucherForma) {
      const codigo = getVoucherCodigo(pedido);
      const labelVoucher = codigo ? `VOUCHER #${codigo}` : "VOUCHER";

      let taxaForma: string | null = pedido.formaPagamentoTaxaVoucher || null;

      if (!taxaForma) {
        if (formaStr === "VOUCHER_TAXA_PIX" || (pedido.pagamentos || []).some((pg) => pg.forma === "PIX" && Number(pg.valor) > 0)) {
          taxaForma = "PIX";
        } else if (formaStr === "VOUCHER_TAXA_DINHEIRO" || (pedido.pagamentos || []).some((pg) => pg.forma === "DINHEIRO" && Number(pg.valor) > 0)) {
          taxaForma = "DINHEIRO";
        } else if (formaStr === "VOUCHER_TAXA_CARTAO" || (pedido.pagamentos || []).some((pg) => (pg.forma === "CREDITO" || pg.forma === "DEBITO") && Number(pg.valor) > 0)) {
          taxaForma = "CREDITO";
        } else {
          const pagTaxa = (pedido.pagamentos || []).find(
            (pg) => pg.forma !== "VOUCHER" && pg.forma !== "PLANO" && Number(pg.valor) > 0,
          );
          if (pagTaxa) taxaForma = pagTaxa.forma;
        }
      }

      const badges = [
        {
          key: "voucher",
          label: labelVoucher,
          variant: "outline" as const,
          className: "border-blue-300 bg-blue-50 text-blue-800 font-bold",
        },
      ];

      if (taxaForma && taxaForma !== "VOUCHER" && taxaForma !== "PLANO" && taxaForma !== "A_DEFINIR") {
        badges.push({
          key: "taxa",
          label: formatFormaPagamento(taxaForma),
          variant: "outline" as const,
          className: "border-emerald-300 bg-emerald-50 text-emerald-800 font-bold",
        });
      }

      return badges;
    }

    return [
      {
        key: "padrao",
        label: formatFormaPagamento(pedido.formaPagamento),
        variant: "outline" as const,
        className: pedido.formaPagamento === "A_DEFINIR" ? "border-red-300 bg-red-50 text-red-700" : undefined,
      },
    ];
  };

  const getItemResumo = (item: any) => ({
    nome:
      typeof item?.nome === "string"
        ? item.nome
        : item?.tipoItem === "SALGADO"
          ? item?.salgado?.nome || "Salgado"
          : item?.tipoItem === "PERSONALIZADA"
            ? "Personalizada"
            : item?.opcao?.nome || "Item",
    tamanho:
      typeof item?.tamanho === "string"
        ? item.tamanho
        : item?.tamanho?.pesagemGramas
          ? `${item.tamanho.pesagemGramas}g`
          : item?.tipoItem === "SALGADO"
            ? "Salgado"
            : "-",
    quantidade: Number(item?.quantidade || 0),
  });

  return (
    <div className="container mx-auto p-6">
      <Header
        title="Pedidos em Aberto"
        subtitle="Gerencie os pedidos com pagamento pendente"
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <Label htmlFor="dataFiltro">Data da conciliação</Label>
          <Popover open={calendarioOpen} onOpenChange={setCalendarioOpen}>
            <PopoverTrigger asChild>
              <Button
                id="dataFiltro"
                type="button"
                variant="outline"
                className="w-full justify-between font-normal sm:w-56"
              >
                <span>{selectedDate ? selectedDate.toLocaleDateString("pt-BR") : "Selecione a data"}</span>
                <CalendarIcon className="h-4 w-4 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="start" className="w-auto p-0">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={(date) => {
                  if (!date) return;
                  setDataFiltro(toISODateOnly(date));
                  setCalendarioOpen(false);
                }}
                locale={ptBR}
                className="rounded-md"
                modifiers={{
                  pending: (date) => datasComPendencias.has(toISODateOnly(date)),
                }}
                components={{
                  DayButton: PendingCalendarDayButton,
                }}
              />
              <div className="flex items-center justify-between border-t px-3 py-2 text-xs">
                <button
                  type="button"
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => setDataFiltro("")}
                >
                  Limpar
                </button>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <span className="h-2 w-2 rounded-full bg-red-500" aria-hidden="true" />
                  <span>Pendente</span>
                </div>
                <button
                  type="button"
                  className="text-primary hover:underline"
                  onClick={() => {
                    setDataFiltro(toISODateOnly(new Date()));
                    setCalendarioOpen(false);
                  }}
                >
                  Hoje
                </button>
              </div>
            </PopoverContent>
          </Popover>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => setDataFiltro(toISODateOnly(new Date()))}
        >
          Hoje
        </Button>
      </div>

      <Tabs defaultValue="pendentes" className="space-y-4">
        <TabsList>
          <TabsTrigger value="pendentes">Pendentes ({pedidosAbertoFiltrados.length})</TabsTrigger>
          <TabsTrigger value="conciliacao">Pagos / Conciliação ({pagamentosConciliarFiltrados.length})</TabsTrigger>
          <TabsTrigger value="planos">Planos ({planosNaoPagosDoDia.length})</TabsTrigger>
        </TabsList>

        <TabsContent value="pendentes">
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Pedidos com Pagamento Pendente</CardTitle>
            <Select
              value={filtroPendentes}
              onValueChange={(value) => setFiltroPendentes(value as typeof filtroPendentes)}
            >
              <SelectTrigger className="w-full sm:w-48">
                <SelectValue placeholder="Filtrar pagamento" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="a-definir">Não definido</SelectItem>
                <SelectItem value="definidos">Já definidos</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[calc(100vh-250px)]">
            <div className="space-y-4">
              {pedidosAbertoFiltrados.map((pedido) => (
                <div
                  key={pedido.agendamentoId || pedido.pedidoId}
                  className={`flex flex-col border rounded-lg overflow-hidden cursor-pointer hover:border-primary transition-colors ${
                    pedido.formaPagamento === "A_DEFINIR" || pedido.tipoEntrega === "NAO_DEFINIR"
                      ? "border-red-300 bg-red-50/70"
                      : ""
                  }`}
                  onClick={() => handleShowDetalhes(pedido)}
                >
                  <div className="flex items-center p-4 bg-muted/40">
                    <div className="flex-1">
                      <div className="flex items-center">
                        <span className="font-medium">
                          {pedido.numeroPedido}
                        </span>
                        <span className="mx-2">-</span>
                        <span>{pedido.cliente}</span>
                        <span className="mx-2">•</span>
                        <span className="text-sm text-muted-foreground">{pedido.telefone || "Sem telefone"}</span>
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground mt-1">
                        <Badge
                          variant={
                            pedido.tipoEntrega === "ENTREGA"
                              ? "default"
                              : "outline"
                          }
                        >
                          {formatTipoEntrega(pedido.tipoEntrega)}
                        </Badge>
                        <span className="mx-2">•</span>
                        <span>{formatDate(pedido.data)}</span>
                        <span className="mx-2">•</span>
                        <span>{pedido.quantidade} itens</span>
                        <span className="mx-2">•</span>
                        <span>{getBadgesPagamento(pedido).map((b) => b.label).join(" + ")}</span>
                        <span className="mx-2">•</span>
                        <span className="font-semibold text-emerald-700">
                          Total: {moneyBr(Number(pedido.valorTotal ?? 0))}
                        </span>
                        {Number(pedido.valorTotalFinal ?? pedido.valorTotal ?? 0) !== Number(pedido.valorTotal ?? 0) && (
                          <>
                            <span className="mx-2">•</span>
                            <span className="font-semibold text-amber-700">
                              Pendente: {moneyBr(Number(pedido.valorTotalFinal ?? 0))}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="mt-3 max-w-3xl" onClick={(event) => event.stopPropagation()}>
                        <Label htmlFor={`observacao-pendente-${pedido.agendamentoId}`} className="sr-only">
                          Observação do pedido
                        </Label>
                        <Input
                          id={`observacao-pendente-${pedido.agendamentoId}`}
                          value={pedido.observacoes || ""}
                          placeholder="Observação rápida do pedido"
                          disabled={!!salvandoObservacao[String(pedido.agendamentoId)]}
                          className="h-9 bg-white/90 text-sm"
                          onChange={(event) => handleObservacaoChange(pedido, event.target.value)}
                          onBlur={() => handleSalvarObservacao(pedido)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.currentTarget.blur();
                            }
                          }}
                        />
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {getBadgesPagamento(pedido).map((b) => (
                        <Badge key={b.key} variant={b.variant} className={b.className}>
                          {b.label}
                        </Badge>
                      ))}
                      {pedido.formaPagamento === "A_DEFINIR" ? (
                        <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Pagamento não definido</Badge>
                      ) : (
                        <Badge variant="destructive">Pagamento Pendente</Badge>
                      )}
                      {pedido.tipoEntrega === "NAO_DEFINIR" && (
                        <Badge className="bg-red-100 text-red-700 hover:bg-red-100">Tipo a definir</Badge>
                      )}
                    </div>
                  </div>
                </div>
              ))}
              {pedidosAbertoFiltrados.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  Não há pedidos com pagamento pendente
                </div>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
        </TabsContent>

        <TabsContent value="conciliacao">
          <Card>
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle>Pagamentos Confirmados e Conciliados</CardTitle>
                <Select
                  value={filtroConciliacao}
                  onValueChange={(value) => setFiltroConciliacao(value as typeof filtroConciliacao)}
                >
                  <SelectTrigger className="w-full sm:w-48">
                    <SelectValue placeholder="Filtrar status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="a-conciliar">A conciliar</SelectItem>
                    <SelectItem value="conciliados">Conciliados</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-300px)]">
                <div className="space-y-4">
                  {pagamentosConciliarFiltrados.map((pedido) => {
                    const valorConciliacao = Number(pedido.valorTotalFinal ?? pedido.valorTotal ?? 0);
                    const retirada = pedido.tipoEntrega === "RETIRADA" ||
                      (pedido.tipoEntrega === "CONGELAR" && pedido.congelarSubtipo === "RETIRADA");
                    const clienteLoja = pedido.agendamentoId == null;

                    return (
                      <div
                        key={pedido.pagamentoId || pedido.agendamentoId || pedido.pedidoId}
                        className="flex items-center gap-4 border rounded-lg p-4 bg-muted/20"
                      >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{pedido.numeroPedido}</span>
                          <span>-</span>
                          <span className="truncate">{pedido.cliente}</span>
                          <span className="text-sm text-muted-foreground">{pedido.telefone || "Sem telefone"}</span>
                          {getBadgesPagamento(pedido).map((b) => (
                            <Badge key={b.key} variant={b.variant} className={b.className}>
                              {b.label}
                            </Badge>
                          ))}
                          {pedido.conciliado ? (
                            <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                              Conciliado
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">
                              A conciliar
                            </Badge>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground mt-1">
                          <span>{formatDate(pedido.data)}</span>
                          <span>•</span>
                          <span>{clienteLoja ? "Cliente Loja" : formatTipoEntrega(pedido.tipoEntrega)}</span>
                          {(clienteLoja || retirada) && (
                            <>
                              <span>•</span>
                              {clienteLoja ? (
                                <span>Entrada na loja em {formatarRetirada(pedido.data)}</span>
                              ) : (
                                <span>{pedido.retiradoEm ? `Retirado em ${formatarRetirada(pedido.retiradoEm)}` : "Retirada sem registro"}</span>
                              )}
                            </>
                          )}
                          {pedido.pagoEm && (
                            <>
                              <span>•</span>
                              <span>Pago em {new Date(pedido.pagoEm).toLocaleDateString("pt-BR")}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        {pedido.formaPagamento === "PLANO" ? (
                          <>
                            <div className="text-sm text-muted-foreground">Pagamento</div>
                            <div className="text-lg font-bold text-emerald-700">PLANO</div>
                          </>
                        ) : (
                          <>
                            <div className="text-sm text-muted-foreground">Valor</div>
                            <div className="text-lg font-bold">
                              {moneyBr(valorConciliacao)}
                            </div>
                            {Number(pedido.valorTotalFinal ?? pedido.valorTotal ?? 0) !== Number(pedido.valorTotal ?? 0) && (
                              <div className="text-xs font-semibold text-amber-700">
                                Pendente: {moneyBr(Number(pedido.valorTotalFinal ?? 0))}
                              </div>
                            )}
                          </>
                        )}
                      </div>

                      <div className="flex flex-wrap justify-end gap-2">
                        {pedido.conciliado ? (
                          <Button
                            variant="outline"
                            onClick={() => handleDesconciliarPagamento(pedido)}
                            disabled={loading || !pedido.pagamentoId}
                          >
                            <RotateCcw className="mr-2 h-4 w-4" />
                            Desconciliar
                          </Button>
                        ) : (
                          <Button
                            onClick={() => handleConciliarPagamento(pedido)}
                            disabled={loading || !pedido.pagamentoId}
                          >
                            <CheckCircle2 className="mr-2 h-4 w-4" />
                            Conciliar
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          className="border-red-200 text-red-700 hover:bg-red-50"
                          onClick={() => handleMarcarNaoPago(pedido)}
                          disabled={loading || !pedido.pagamentoId}
                        >
                          <XCircle className="mr-2 h-4 w-4" />
                          Marcar nao pago
                        </Button>
                      </div>
                    </div>
                  );
                  })}

                  {pagamentosConciliarFiltrados.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      Nenhum pagamento encontrado para esse filtro
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="planos">
          <Card>
            <CardHeader>
              <CardTitle>Planos com Pagamento Pendente</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[calc(100vh-300px)]">
                <div className="space-y-4">
                  {planosNaoPagosDoDia.map((plano) => {
                    const nomePlano = plano.plano?.nome || "Plano";
                    const gramas = plano.plano?.tamanho?.pesagemGramas ? ` - ${plano.plano.tamanho.pesagemGramas}g` : "";
                    const telefone = plano.cliente?.telefone || "";
                    const qtdTaxas = Number(plano.taxasEntregaCompradas || 0);
                    const valorTaxas = qtdTaxas * Number(plano.valorTaxaEntrega || 0);
                    const valorAdicionais = Number(plano.adicionaisComprados || 0) * 2;
                    const valorTotal = Number(plano.pagamentoCompra?.valor || 0) || Number(plano.plano?.valor || 0) + valorAdicionais + valorTaxas;
                    const primeiroNome = String(plano.cliente?.nome || "").split(" ")[0] || "cliente";
                    const msgCobranca = `Olá ${primeiroNome}! Tudo bem? O pagamento do seu plano ${nomePlano}${gramas}${valorTotal > 0 ? ` no valor de ${moneyBr(valorTotal)}` : ""} ainda não foi identificado. Assim que realizar o pagamento, por favor envie o comprovante por aqui. Obrigado(a)!`;
                    const whatsappUrl = getWhatsappUrl(telefone, msgCobranca);

                    return (
                      <div key={plano.id} className="rounded-lg border border-amber-200 bg-amber-50/60 p-4">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium">{plano.cliente?.nome || "Cliente"}</span>
                              <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100">Plano pendente</Badge>
                            </div>
                            <div className="text-sm text-muted-foreground">{nomePlano}{gramas}</div>
                            <div className="text-sm text-muted-foreground">Pagamento: {formatFormaPagamento(plano.pagamentoCompra?.forma || "A_DEFINIR")}</div>
                            <div className="text-sm text-muted-foreground">{(plano.pagamentoCompra?.pedido?.agendamento?.retiradoEm || plano.pagamentoCompra?.pedido?.retiradoEm)
                              ? `Retirado em ${formatarRetirada(plano.pagamentoCompra?.pedido?.agendamento?.retiradoEm || plano.pagamentoCompra?.pedido?.retiradoEm)}`
                              : "Retirada sem registro"}</div>
                            <div className="text-sm text-muted-foreground">
                              {telefone || "Sem telefone"} • Compra: {plano.dataReferencia ? new Date(plano.dataReferencia).toLocaleDateString("pt-BR") : ""}
                              {qtdTaxas > 0 ? ` • ${qtdTaxas} taxa${qtdTaxas === 1 ? "" : "s"} de entrega` : ""}
                              {Number(plano.adicionaisComprados || 0) > 0 ? ` • ${plano.adicionaisComprados} adicionais` : ""}
                            </div>
                          </div>
                          <div className="flex flex-col gap-2 sm:items-end">
                            <span className="text-lg font-black text-emerald-700">{moneyBr(valorTotal)}</span>
                            <div className="flex gap-2">
                              <Button variant="outline" size="sm" disabled={!whatsappUrl} onClick={() => whatsappUrl && window.open(whatsappUrl, "_blank")}>
                                <MessageCircle className="mr-2 h-4 w-4" />
                                Cobrar
                              </Button>
                              <Button
                                size="sm"
                                disabled={savingPlanoCliente}
                                onClick={async () => {
                                  await marcarPlanoComoPago(plano.id);
                                  await load(dataFiltro);
                                }}
                              >
                                <Check className="mr-2 h-4 w-4" />
                                Marcar pago
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {planosNaoPagosDoDia.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      Nenhum plano pendente nessa data
                    </div>
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={detalhesDialogOpen} onOpenChange={setDetalhesDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              Detalhes do Pedido {pedidoSelecionado?.numeroPedido} -{" "}
              {pedidoSelecionado?.cliente}
            </DialogTitle>
          </DialogHeader>
          <Tabs defaultValue="detalhes">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="detalhes">Detalhes do Pedido</TabsTrigger>
              <TabsTrigger value="itens">Itens do Pedido</TabsTrigger>
            </TabsList>
            <TabsContent value="detalhes" className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-medium">Cliente</div>
                  <div className="flex items-center">
                    <User className="h-4 w-4 mr-2 text-muted-foreground" />
                    {pedidoSelecionado?.cliente}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-medium">Telefone</div>
                  <div className="flex items-center">
                    <Phone className="h-4 w-4 mr-2 text-muted-foreground" />
                    {pedidoSelecionado?.telefone}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-medium">Tipo de Entrega</div>
                  <div className="flex items-center">
                    <TruckIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                    {formatTipoEntrega(pedidoSelecionado?.tipoEntrega)}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-medium">Faixa de Horário</div>
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                    {pedidoSelecionado?.faixaHorario}h
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-sm font-medium">Endereço</div>
                <div className="flex items-center">
                  <MapPin className="h-4 w-4 mr-2 text-muted-foreground" />
                  {pedidoSelecionado?.endereco} (
                  {pedidoSelecionado?.zona || "-"})
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <div className="text-sm font-medium">Forma de Pagamento</div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <CreditCard className="h-4 w-4 mr-1 text-muted-foreground" />
                    {pedidoSelecionado && getBadgesPagamento(pedidoSelecionado).map((b) => (
                      <Badge key={b.key} variant={b.variant} className={b.className}>
                        {b.label}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <div className="text-sm font-medium">Data</div>
                  <div className="flex items-center">
                    <CalendarIcon className="h-4 w-4 mr-2 text-muted-foreground" />
                    {pedidoSelecionado && formatDate(pedidoSelecionado.data)}
                  </div>
                </div>
              </div>

              {pedidoSelecionado?.observacoes && (
                <div className="space-y-1">
                  <div className="text-sm font-medium">Observações</div>
                  <div className="p-2 bg-muted rounded-md">
                    {pedidoSelecionado.observacoes}
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-4">
                <Button onClick={handlePagamento}>
                  <CreditCard className="mr-2 h-4 w-4" /> Realizar Pagamento
                </Button>
              </div>
            </TabsContent>
            <TabsContent value="itens" className="py-4">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Item</TableHead>
                    <TableHead>Tamanho</TableHead>
                    <TableHead>Quantidade</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(pedidoSelecionado?.itens || []).map((item, index) => {
                    const resumo = getItemResumo(item);
                    return (
                      <TableRow key={index}>
                        <TableCell>{resumo.nome}</TableCell>
                        <TableCell>{resumo.tamanho}</TableCell>
                        <TableCell>{resumo.quantidade}</TableCell>
                      </TableRow>
                    );
                  })}
                  {(!pedidoSelecionado?.itens || pedidoSelecionado.itens.length === 0) && (
                    <TableRow>
                      <TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
                        Nenhum item encontrado para este pedido.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      <Dialog open={pagamentoDialogOpen} onOpenChange={setPagamentoDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Finalizar Pagamento</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <div className="space-y-2">
              <Label>Forma de Pagamento</Label>
              <Select
                value={formaPagamentoFinal}
                onValueChange={(v) => setFormaPagamentoFinal(v as any)}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Selecione a forma de pagamento" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                  <SelectItem value="CREDITO">Cartão de Crédito</SelectItem>
                  <SelectItem value="DEBITO">Cartão de Débito</SelectItem>
                  <SelectItem value="VALE_ALIMENTACAO">Vale Alimentação</SelectItem>
                  <SelectItem value="VALE_REFEICAO">Vale Refeição</SelectItem>
                  <SelectItem value="PIX">PIX</SelectItem>
                  <SelectItem value="VOUCHER">Voucher</SelectItem>
                  <SelectItem value="TROCA">Troca</SelectItem>
                  <SelectItem value="BONIFICACAO">Bonificação</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(formaPagamentoFinal === "TROCA" || formaPagamentoFinal === "BONIFICACAO") && (
              <div className="space-y-2">
                <Label>Senha de administrador</Label>
                <Input
                  type="password"
                  value={senhaAutorizacaoPagamento}
                  onChange={(event) => setSenhaAutorizacaoPagamento(event.target.value)}
                  placeholder="Informe a senha"
                />
              </div>
            )}

            <div className="space-y-2">
              <Label>Resumo da cobrança</Label>
              <div className="space-y-2 rounded-md border bg-muted/30 p-3 text-sm">
                <div className="flex items-center justify-between">
                  <span>Total do pedido</span>
                  <span className="font-semibold">{moneyBr(valorTotalPedidoSelecionado)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Pedido e taxa pendente</span>
                  <span className="font-semibold">{moneyBr(valorPedidoTaxaPendente)}</span>
                </div>
                {planosPendentesPedidoSelecionado.map((plano) => {
                  const valorPlano = Number(plano.valorPendente || 0);
                  return (
                    <div key={plano.id} className="flex items-center justify-between text-amber-800">
                      <span>{plano.plano?.nome || "Plano"} pendente</span>
                      <span className="font-semibold">{moneyBr(valorPlano)}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Total a receber</Label>
              <div className="text-2xl font-bold">
                {pedidoSelecionado
                  ? moneyBr(valorPedidoSelecionado)
                  : "-"}
              </div>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setPagamentoDialogOpen(false)}
              >
                Cancelar
              </Button>
              <Button
                onClick={handleFinalizarPagamento}
                disabled={loading || !pedidoSelecionado}
              >
                Finalizar Pagamento
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog open={!!conferenciaSelecionada} onOpenChange={(open) => { if (!open && !salvandoConferencia) setConferenciaSelecionada(null); }}>
        <DialogContent><DialogHeader><DialogTitle>Conferir recebimento do pedido {conferenciaSelecionada?.numeroPedido}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">O recebimento já foi registrado. Esta etapa apenas confere o valor no comprovante ou extrato, sem dar outra baixa.</p>
          <Label htmlFor="valor-conferido">Valor recebido no comprovante (R$)</Label>
          <Input id="valor-conferido" inputMode="decimal" value={valorConferido} onChange={event => setValorConferido(event.target.value)} placeholder="Ex.: 199,00" />
          <Button disabled={salvandoConferencia || !valorConferido.trim()} onClick={async () => {
            const valor = Number(valorConferido.replace(",", "."));
            if (!conferenciaSelecionada?.pagamentoId || !Number.isFinite(valor) || valor < 0) { toast.error("Informe um valor válido"); return; }
            setSalvandoConferencia(true);
            try {
              await conciliarPagamento(conferenciaSelecionada.pagamentoId, true, valor);
              setConferenciaSelecionada(null); await load(dataFiltro); toast.success("Conferência registrada");
            } catch { /* O hook apresenta a divergência retornada pela API. */ }
            finally { setSalvandoConferencia(false); }
          }}>{salvandoConferencia ? "Conferindo…" : "Confirmar conferência"}</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
