"use client";

import { ratearEntregaPorPedido } from "@/lib/rateio-entrega";

import { grupoSalgadoBlackFriday, ratearTotalBlackFriday, resolverSalgadosBlackFriday } from "@/lib/black-friday-salgados";
import { isAdicionalAvulso } from "@/lib/classificacao-salgados";
import { useEffect, useMemo, useRef, useState } from "react";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import {
  Plus,
  Trash,
  CalendarIcon,
  User,
  MapPin,
  Send,
  Minus,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Pencil,
  Cookie,
  Package,
  Search,
  X,
} from "lucide-react";

import { useRegrasPersonalizadas } from "@/hooks/useRegrasPersonalizadas";
import { toast } from "sonner";
import { useAgendamentos } from "@/hooks/useAgendamentos";
import { FeriadoOperacional, dataEhFeriadoOperacional, useFeriadosOperacionais } from "@/hooks/useFeriadosOperacionais";
import { PlanoCatalogo, usePlanosCliente } from "@/hooks/usePlanosCliente";
import { ClienteFormDialog } from "@/components/clientes/ClienteFormDialog";
import { apiFetch } from "@/hooks/api";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api";

type PedidoTipo = "NAO_DEFINIR" | "ENTREGA" | "RETIRADA" | "CONGELAR";
type CongelarSubtipo = "ENTREGA" | "RETIRADA";
type FormaPagamento =
  | "A_DEFINIR"
  | "DINHEIRO"
  | "PIX"
  | "CREDITO"
  | "DEBITO"
  | "VALE_ALIMENTACAO"
  | "VALE_REFEICAO"
  | "LINK"
  | "VOUCHER"
  | "PLANO"
  | "VOUCHER_TAXA_DINHEIRO"
  | "VOUCHER_TAXA_CARTAO"
  | "VOUCHER_TAXA_PIX"
  | "TROCA"
  | "BONIFICACAO";

type CupomAgendamento = {
  id: number;
  nome: string;
  percentual: number;
};

function isVoucherForma(forma: FormaPagamento) {
  return (
    forma === "VOUCHER" ||
    forma === "VOUCHER_TAXA_DINHEIRO" ||
    forma === "VOUCHER_TAXA_CARTAO" ||
    forma === "VOUCHER_TAXA_PIX"
  );
}

type ClienteOption = {
  id: string;
  nome: string;
  telefone?: string | null;
  valorTaxaEntregaManual?: number | string | null;
  enderecoPrincipal?: string | null;
  tags?: Array<{ id?: number; tag: string }>;
  enderecos?: Array<{
    id?: number;
    principal?: boolean;
    apelido?: string | null;
    endereco?: string | null;
    cep?: string | null;
    uf?: string | null;
    cidade?: string | null;
    bairro?: string | null;
    logradouro?: string | null;
    numero?: string | null;
    complemento?: string | null;
    latitude?: number | null;
    longitude?: number | null;
  }>;
  planos?: any[];
};

type TamanhoOption = {
  id: string;
  nome: string;
  valorUnitario: number;
  valor10?: number;
  valor20?: number;
  valor40?: number;
};

type OpcaoCardapio = {
  id: string;
  nome: string;
  tipo?: "PRATO" | "CARBOIDRATO" | "PROTEINA" | "LEGUME" | "FEIJAO" | "COMPLEMENTO";
  categoria?: string | null;
  preparos?: {
    tipo: "CARBOIDRATO" | "PROTEINA" | "LEGUMES" | "FEIJAO" | "COMPLEMENTO";
    preparoId: string;
    nome: string;
  }[];
};

type SalgadoOption = {
  id: string;
  nome: string;
  preco: number;
};

type CongeladaOption = {
  id: string;
  nome: string;
  tamanhoGramas: 200 | 300 | 400 | 500;
  quantidade: number;
};

type NovoPedidoItem = {
  id: string;
  tipoItem: "PADRAO" | "PERSONALIZADA" | "SALGADO" | "CONGELADA";
  destinatarioNome: string;
  tamanhoId: string;
  tamanhoLabel: string;
  quantidade: number;

  opcaoId?: string;
  opcaoNome?: string;
  salgadoId?: string;
  salgadoNome?: string;
  congeladaId?: string;
  congeladaNome?: string;

  carboId?: string;
  carboNome?: string;

  proteinaId?: string;
  proteinaNome?: string;

  legumeId?: string;
  legumeNome?: string;

  feijaoId?: string;
  feijaoNome?: string;
  complementoId?: string;
  complementoNome?: string;

  zerarLegume: boolean;
  adicionarFeijao: boolean;
  adicionarPure: boolean;
  adicionarLegumes: boolean;
  adicionarArroz?: boolean;
  observacaoItem: string;

  precoUnit: number;

  trocaCarboId?: string;
  trocaCarboNome?: string;

  trocaProteinaId?: string;
  trocaProteinaNome?: string;

  trocaLegumeId?: string;
  trocaLegumeNome?: string;

  carboGramas?: number;
  proteinaGramas?: number;
  legumeGramas?: number;
  feijaoGramas?: number;
  complementoGramas?: number;
  groupId?: string;
  incluirRateioEntrega?: boolean;
  usarPlano?: boolean;
  voucher?: boolean;
};

type Props = {
  open: boolean;
  onOpenChange: (value: boolean) => void;
  clientes: ClienteOption[];
  tamanhos: TamanhoOption[];
  opcoesPadrao: OpcaoCardapio[];
  carboidratos: OpcaoCardapio[];
  proteinas: OpcaoCardapio[];
  legumes: OpcaoCardapio[];
  feijoes?: OpcaoCardapio[];
  complementos?: OpcaoCardapio[];
  salgados?: SalgadoOption[];
  congeladas?: CongeladaOption[];
  initialData?: any;
  onSubmit?: (payload: any) => Promise<void> | void;
  onCreateCliente?: (payload: any) => Promise<any> | any;
  onUpdateCliente?: (id: number, payload: any) => Promise<any> | any;
  savingCliente?: boolean;
  modoOrcamento?: boolean;
};

type HorarioIntervalo = {
  inicio: string;
  fim: string;
};

function toMin(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

function fromMin(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function gerarHorarios30({ start, end }: { start: string; end: string }) {
  const ini = toMin(start);
  const fim = toMin(end);
  const arr: string[] = [];
  for (let t = ini; t <= fim; t += 30) {
    arr.push(fromMin(t));
  }
  return arr;
}

function getJanelaEntregaPorDistancia(distanciaKm: number | null) {
  if (distanciaKm == null) return { start: "13:00", end: "20:30" };
  return distanciaKm <= 3.5
    ? { start: "13:00", end: "20:30" }
    : { start: "15:00", end: "20:30" };
}

function isSabado(date?: Date | null) {
  return !!date && date.getDay() === 6;
}

const HORARIO_ROTA_19 = { inicio: "19:00", fim: "19:30" };

function ajustarHorarioNaJanela(
  atual: HorarioIntervalo,
  janela: { start: string; end: string },
) {
  const minInicio = toMin(janela.start);
  const maxFim = toMin(janela.end);
  const inicioAtual = toMin(atual.inicio);
  const fimAtual = toMin(atual.fim);
  const inicio = fromMin(Math.min(Math.max(inicioAtual, minInicio), maxFim - 60));
  const fimMinimo = toMin(inicio) + 60;
  const fim = fromMin(Math.min(Math.max(fimAtual, fimMinimo), maxFim));

  return { inicio, fim };
}

function getPrecoUnitPorQuantidade(tamanho: TamanhoOption, quantidade: number) {
  const qtd = Math.max(1, Number(quantidade || 1));

  if (qtd >= 40 && tamanho.valor40 != null) return tamanho.valor40;
  if (qtd >= 20 && tamanho.valor20 != null) return tamanho.valor20;
  if (qtd >= 10 && tamanho.valor10 != null) return tamanho.valor10;

  return tamanho.valorUnitario;
}

function currency(value: number) {
  return Number(value || 0).toFixed(2);
}

function arredondarParaCentavos(value: number) {
  return Math.round((Number(value || 0) + 1e-9) * 100) / 100;
}

function normalizarBusca(value: string) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function normalizarTelefoneComparacao(value?: string | null) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length > 11) digits = digits.slice(2);
  if (digits.length === 10) digits = `${digits.slice(0, 2)}9${digits.slice(2)}`;
  return digits;
}

type EnderecoClienteOption = NonNullable<ClienteOption["enderecos"]>[number];
const ENDERECO_SALVO_ID = "endereco-salvo-agendamento";

function formatEnderecoCliente(e?: EnderecoClienteOption | null) {
  if (!e) return "";
  if (e.endereco?.trim()) return String(e.endereco).trim();

  return [
    e.logradouro,
    e.numero ? `nº ${e.numero}` : null,
    e.bairro,
    e.cidade ? `${e.cidade}${e.uf ? `/${e.uf}` : ""}` : null,
    e.cep ? `CEP ${e.cep}` : null,
    e.complemento,
  ]
    .filter(Boolean)
    .map((x) => String(x).trim())
    .join(" • ");
}

function getEnderecoLabel(e: EnderecoClienteOption, index: number) {
  if (e.apelido?.trim()) return e.apelido.trim();
  return e.principal ? "Principal" : index === 1 ? "Secundário" : `Endereço ${index + 1}`;
}

function getPlanoCatalogoResumo(plano?: PlanoCatalogo | null) {
  if (!plano) return "";
  if (plano.itens?.length) {
    return plano.itens
      .map((item) => {
        const label = item.pesoPersonalizadoGramas
          ? getPlanoPersonalizadoLabel(item)
          : item.tamanho?.pesagemGramas
            ? `${item.tamanho.pesagemGramas}g`
            : item.tamanhoId
              ? `#${item.tamanhoId}`
              : "sem tamanho";
        return `${item.unidades}x ${label}`;
      })
      .join(" + ");
  }

  const label = plano.tamanho?.pesagemGramas
    ? `${plano.tamanho.pesagemGramas}g`
    : plano.tamanhoId
      ? `#${plano.tamanhoId}`
      : "sem tamanho";
  return `${plano.unidades}x ${label}`;
}

function getPlanoPersonalizadoLabel(item: {
  pesoPersonalizadoGramas?: number | string | null;
  carboGramas?: number | string | null;
  proteinaGramas?: number | string | null;
  legumeGramas?: number | string | null;
  feijaoGramas?: number | string | null;
  complementoGramas?: number | string | null;
}) {
  const partes = [
    ["carbo", item.carboGramas],
    ["proteína", item.proteinaGramas],
    ["legume", item.legumeGramas],
    ["feijão", item.feijaoGramas],
    ["complemento", item.complementoGramas],
  ]
    .map(([label, value]) => ({ label, value: Number(value || 0) }))
    .filter((parte) => parte.value > 0)
    .map((parte) => `${parte.value}g ${parte.label}`);

  if (partes.length) return partes.join(" + ");
  return item.pesoPersonalizadoGramas ? `${item.pesoPersonalizadoGramas}g personalizada` : "personalizada";
}

function uid() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function toLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isFeriadoOperacional(date: Date | undefined | null, feriados: FeriadoOperacional[]) {
  return !!date && dataEhFeriadoOperacional(toLocalDateKey(date), feriados);
}

function isFimDeSemana(date: Date | undefined | null) {
  return !!date && (date.getDay() === 0 || date.getDay() === 6);
}

function getDefaultAgendamentoDate(feriados: FeriadoOperacional[] = []) {
  const proximaData = new Date();
  const diaSemana = proximaData.getDay();
  const diasAAdicionar = diaSemana === 5 ? 3 : diaSemana === 6 ? 2 : 1;
  proximaData.setDate(proximaData.getDate() + diasAAdicionar);
  while (isFimDeSemana(proximaData) || isFeriadoOperacional(proximaData, feriados)) {
    proximaData.setDate(proximaData.getDate() + 1);
  }
  return proximaData;
}

function dadosTaxasCompraPlano(vinculo: any, pixEmitido = false) {
  const quantidadeTaxas = Number(vinculo?.taxasEntregaCompradas || 0);
  return {
    quantidadeTaxasOriginal: quantidadeTaxas,
    quantidadeTaxas,
    valorTaxaUnitario: Number(vinculo?.valorTaxaEntrega || 0),
    saldoEntregas: Number(vinculo?.saldoEntregas || 0),
    pixEmitido,
  };
}

function getVoucherCodigoSalvo(pagamentos: any[] = []) {
  return String(
    pagamentos.find((pagamento: any) =>
      pagamento?.forma === "VOUCHER" ||
      pagamento?.voucherId ||
      String(pagamento?.voucherCodigo || "").trim()
    )?.voucherCodigo || "",
  ).trim();
}

function getPagamentoAutomaticoUltimoPedido(ultimo: any): {
  forma: FormaPagamento;
  formaTaxaVoucher?: FormaPagamento;
  formaRestanteVoucher?: FormaPagamento;
  voucherCodigo?: string;
} | null {
  const pagamentos = Array.isArray(ultimo?.pedido?.pagamentos) ? ultimo.pedido.pagamentos : [];
  const temVoucher = pagamentos.some((pagamento: any) =>
    pagamento?.forma === "VOUCHER" ||
    pagamento?.voucherId ||
    String(pagamento?.voucherCodigo || "").trim()
  );
  if (temVoucher) {
    const formaTaxaVoucher = String(ultimo?.pedido?.formaPagamentoTaxaVoucher || ultimo?.formaPagamentoTaxaVoucher || "") as FormaPagamento;
    const formaRestanteVoucher = String(ultimo?.pedido?.formaPagamentoRestanteVoucher || ultimo?.formaPagamentoRestanteVoucher || formaTaxaVoucher || "") as FormaPagamento;
    return {
      forma: "VOUCHER",
      formaTaxaVoucher: formaTaxaVoucher || "A_DEFINIR",
      formaRestanteVoucher: formaRestanteVoucher || formaTaxaVoucher || "A_DEFINIR",
      voucherCodigo: "",
    };
  }
  const pagamentoPrincipal = pagamentos.find((pagamento: any) =>
    pagamento?.forma &&
    pagamento.forma !== "PLANO" &&
    pagamento.forma !== "VOUCHER" &&
    !pagamento.voucherId &&
    Number(pagamento.valor || 0) > 0,
  );
  const forma = String(pagamentoPrincipal?.forma || ultimo?.formaPagamento || "");
  const formasAutomaticas = new Set<FormaPagamento>([
    "A_DEFINIR",
    "DINHEIRO",
    "PIX",
    "CREDITO",
    "DEBITO",
    "VALE_ALIMENTACAO",
    "VALE_REFEICAO",
    "LINK",
  ]);
  return formasAutomaticas.has(forma as FormaPagamento) ? { forma: forma as FormaPagamento } : null;
}

function getFormaPagamentoLabel(forma: FormaPagamento) {
  const labels: Record<string, string> = {
    A_DEFINIR: "não definido",
    DINHEIRO: "dinheiro",
    PIX: "PIX",
    CREDITO: "cartão",
    DEBITO: "cartão de débito",
    VALE_ALIMENTACAO: "vale alimentação",
    VALE_REFEICAO: "vale refeição",
    LINK: "link de pagamento",
    VOUCHER: "voucher",
  };
  return labels[forma] || forma;
}

function getGruposVoucherSalvos(pagamentos: any[]) {
  return Array.from(new Set(
    pagamentos
      .filter((pagamento: any) =>
        (pagamento.forma === "VOUCHER" || pagamento.voucherId || String(pagamento.voucherCodigo || "").trim()) &&
        String(pagamento.grupoPedido || "").trim(),
      )
      .map((pagamento: any) => String(pagamento.grupoPedido).trim()),
  ));
}

function getGruposVoucherDosItens(itens: any[]) {
  return Array.from(new Set(
    (itens || [])
      .filter((item: any) => !!item.voucher)
      .map((item: any, indice: number) => String(item.grupoPedido || item.groupId || item.id || indice).trim())
      .filter(Boolean),
  ));
}

function toISODateOnlyLocal(date?: Date | null) {
  if (!date) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateOnlyLocal(value?: Date | string | null) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function isPastLocalDay(date?: Date | null) {
  if (!date) return false;
  return startOfLocalDay(date) < startOfLocalDay(new Date());
}

function formatDateBR(date?: Date | string | null) {
  if (!date) return "-";
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("pt-BR");
}

export function NovoAgendamentoNovoLayout({
  open,
  onOpenChange,
  clientes,
  tamanhos,
  opcoesPadrao,
  carboidratos,
  proteinas,
  legumes,
  feijoes = [],
  complementos = [],
  salgados = [],
  congeladas = [],
  onSubmit,
  onCreateCliente,
  onUpdateCliente,
  savingCliente = false,
  modoOrcamento = false,
  initialData,
}: Props) {
  const { regras } = useRegrasPersonalizadas();
  const { feriados } = useFeriadosOperacionais();
  const { estimarTaxaEntrega, getAgendamentos, getUltimoAgendamentoCliente } = useAgendamentos();
  const { listPlanos, vincularPlano, saving: savingPlano } = usePlanosCliente();
  const [valorTaxa, setValorTaxa] = useState(0);
  const [taxaFixaCidade, setTaxaFixaCidade] = useState(false);
  const [valorTaxaPlano, setValorTaxaPlano] = useState(0);
  const [distanciaEntregaKm, setDistanciaEntregaKm] = useState<number | null>(null);
  const [horarioAnterior, setHorarioAnterior] = useState<{
    clienteId: string;
    tipo: string;
    congelarSubtipo?: string;
    faixa: string;
  } | null>(null);
  const [avisoPagamentoAutomatico, setAvisoPagamentoAutomatico] = useState("");
  const [clienteDialogOpen, setClienteDialogOpen] = useState(false);
  const [importarPedidoOpen, setImportarPedidoOpen] = useState(false);
  const [pedidosPendentesCliente, setPedidosPendentesCliente] = useState<any[]>([]);
  const [buscaImportacao, setBuscaImportacao] = useState("");
  const [nomesImportacao, setNomesImportacao] = useState<Record<number, string>>({});
  const [carregandoPedidosPendentes, setCarregandoPedidosPendentes] = useState(false);
  const [pedidosPublicosIds, setPedidosPublicosIds] = useState<number[]>([]);
  const [dadosClientePedidoImportado, setDadosClientePedidoImportado] = useState<{ nome: string; telefone: string } | null>(null);
  const [agendamentoDuplicado, setAgendamentoDuplicado] = useState<any | null>(null);
  const [checandoDuplicidade, setChecandoDuplicidade] = useState(false);
  const [finalizandoAgendamento, setFinalizandoAgendamento] = useState(false);
  const finalizandoAgendamentoRef = useRef(false);
  const [incluirTaxaEntregaManual, setIncluirTaxaEntrega] = useState(true);
  const incluirTaxaEntrega = taxaFixaCidade || incluirTaxaEntregaManual;
  const [abaterTaxaEntregaPlano, setAbaterTaxaEntregaPlano] = useState(false);
  const [clienteId, setClienteId] = useState("");
  const [comboboxOpen, setComboboxOpen] = useState(false);
  const [tipo, setTipo] = useState<PedidoTipo>("NAO_DEFINIR");
  const [data, setData] = useState<Date | undefined>(() => getDefaultAgendamentoDate());
  const [dataEntregaCongelada, setDataEntregaCongelada] = useState<Date | undefined>(() => getDefaultAgendamentoDate());
  const [congelarSubtipo, setCongelarSubtipo] = useState<CongelarSubtipo>("RETIRADA");
  const [horario, setHorario] = useState<HorarioIntervalo>({
    inicio: "13:00",
    fim: "14:00",
  });
  const [endereco, setEndereco] = useState("");
  const [enderecoSelecionadoId, setEnderecoSelecionadoId] = useState("");
  const [observacoesPedido, setObservacoesPedido] = useState("");
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>("A_DEFINIR");
  const [precisaTroco, setPrecisaTroco] = useState(false);
  const [trocoPara, setTrocoPara] = useState(0);
  const [formaPagamentoTaxaVoucher, setFormaPagamentoTaxaVoucher] = useState<FormaPagamento>("A_DEFINIR");
  const [formaPagamentoRestanteVoucher, setFormaPagamentoRestanteVoucher] = useState<FormaPagamento>("A_DEFINIR");
  const [voucherCodigo, setVoucherCodigo] = useState("");
  const [pagamentoJaRealizado, setPagamentoJaRealizado] = useState(false);
  const [usarCredito, setUsarCredito] = useState(false);
  const [saldoCredito, setSaldoCredito] = useState(0);
  const [descontoManualOpen, setDescontoManualOpen] = useState(false);
  const [valorDescontoManual, setValorDescontoManual] = useState(0);
  const [motivoDescontoManual, setMotivoDescontoManual] = useState("");
  const [cupons, setCupons] = useState<CupomAgendamento[]>([]);
  const [cupomSelecionadoId, setCupomSelecionadoId] = useState("");
  const [cupomComboboxOpen, setCupomComboboxOpen] = useState(false);
  const [voucherGruposPedido, setVoucherGruposPedido] = useState<string[]>([]);
  const [gruposPlanoRemovidoManualmente, setGruposPlanoRemovidoManualmente] = useState<string[]>([]);
  const [usarPlanoEscolhidoManualmente, setUsarPlanoEscolhidoManualmente] = useState(false);
  const [incluirComplementoPersonalizada, setIncluirComplementoPersonalizada] = useState(true);

  const [currentGroupId, setCurrentGroupId] = useState("");
  const [modalNovoPedidoOpen, setModalNovoPedidoOpen] = useState(false);
  const [modalEscolhaPedidoOpen, setModalEscolhaPedidoOpen] = useState(false);
  const [modalPlanoOpen, setModalPlanoOpen] = useState(false);
  const [confirmacaoAplicarPlano, setConfirmacaoAplicarPlano] = useState<{
    ids: string[];
    unidades: number;
  } | null>(null);
  const [itensImportadosAguardandoPlano, setItensImportadosAguardandoPlano] = useState<string[]>([]);
  const [modalTrocasOpen, setModalTrocasOpen] = useState(false);
  const [buscaMarmita, setBuscaMarmita] = useState("");
  const [filtroCatalogo, setFiltroCatalogo] = useState<"TODAS" | "PEDIDO">("TODAS");
  const [categoriaCatalogo, setCategoriaCatalogo] = useState("TODAS");
  const [tamanhoFiltroCongelada, setTamanhoFiltroCongelada] = useState("");
  const [buscaCongelada, setBuscaCongelada] = useState("");
  const [itens, setItens] = useState<NovoPedidoItem[]>([]);
  const [quantidadesSalgados, setQuantidadesSalgados] = useState<Record<string, number>>({});
  const [quantidadesCongeladas, setQuantidadesCongeladas] = useState<Record<string, number>>({});
  const [planosCatalogo, setPlanosCatalogo] = useState<PlanoCatalogo[]>([]);
  const [planoSelecionadoId, setPlanoSelecionadoId] = useState("");
  const [planoComboboxOpen, setPlanoComboboxOpen] = useState(false);
  const [planoPago, setPlanoPago] = useState(false);
  const [planoJaConsumido, setPlanoJaConsumido] = useState(false);
  const [quantidadeConsumidaPlano, setQuantidadeConsumidaPlano] = useState(0);
  const [quantidadesConsumidasPorItem, setQuantidadesConsumidasPorItem] = useState<Record<number, number>>({});
  const [incluirTaxaPlano, setIncluirTaxaPlano] = useState(false);
  const [quantidadeTaxasPlano, setQuantidadeTaxasPlano] = useState(1);
  const [quantidadeAdicionaisPlano, setQuantidadeAdicionaisPlano] = useState(0);
  const [planosComprados, setPlanosComprados] = useState<Array<{
    id: number;
    nome: string;
    resumo: string;
    valorPlano: number;
    valorTaxas: number;
    valorTotal: number;
    pago: boolean;
    createdAt?: string | Date;
  } & ReturnType<typeof dadosTaxasCompraPlano>>>([]);

  const [formItem, setFormItem] = useState<NovoPedidoItem>({
    id: "",
    tipoItem: "PADRAO",
    destinatarioNome: "",
    tamanhoId: "",
    tamanhoLabel: "",
    quantidade: 1,

    opcaoId: "",
    opcaoNome: "",
    salgadoId: "",
    salgadoNome: "",
    congeladaId: "",
    congeladaNome: "",

    carboId: "",
    carboNome: "",

    proteinaId: "",
    proteinaNome: "",

    legumeId: "",
    legumeNome: "",

    feijaoId: "",
    feijaoNome: "",
    complementoId: "",
    complementoNome: "",

    zerarLegume: false,
    adicionarFeijao: false,
    adicionarPure: false,
    adicionarLegumes: false,
    adicionarArroz: false,
    observacaoItem: "",
    trocaCarboId: "",
    trocaCarboNome: "",

    trocaProteinaId: "",
    trocaProteinaNome: "",

    trocaLegumeId: "",
    trocaLegumeNome: "",

    precoUnit: 0,
    usarPlano: false,
    carboGramas: 0,
    proteinaGramas: 0,
    legumeGramas: 0,
    feijaoGramas: 0,
    complementoGramas: 0,
  });

  const ingredientePadraoPersonalizada = (items: OpcaoCardapio[], nome: string) => {
    const normalizar = (valor: string) => valor.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
    const procurado = normalizar(nome);
    return items.find((item) => normalizar(item.nome) === procurado) || null;
  };

  const defaultsPersonalizada = () => {
    const legume = ingredientePadraoPersonalizada(legumes, "Mix de legumes");
    const feijao = ingredientePadraoPersonalizada(feijoes, "Feijão");
    return {
      legumeId: legume?.id || "",
      legumeNome: legume?.nome || "",
      legumeGramas: 0,
      feijaoId: feijao?.id || "",
      feijaoNome: feijao?.nome || "",
      feijaoGramas: 0,
    };
  };

  const clienteSelecionado = useMemo(
    () => clientes.find((c) => c.id === clienteId) || null,
    [clientes, clienteId]
  );
  const ehEntrega = tipo === "ENTREGA" || (tipo === "CONGELAR" && congelarSubtipo === "ENTREGA");

  const enderecosDisponiveis = useMemo(
    () => (clienteSelecionado?.enderecos || []).filter((e) => !!formatEnderecoCliente(e)),
    [clienteSelecionado],
  );

  const enderecoSelecionado = useMemo(
    () => (enderecoSelecionadoId === ENDERECO_SALVO_ID
      ? enderecosDisponiveis.find((e) => formatEnderecoCliente(e).trim().toLocaleLowerCase("pt-BR") === endereco.trim().toLocaleLowerCase("pt-BR"))
      : enderecosDisponiveis.find((e) => String(e.id ?? "0") === enderecoSelecionadoId)) || null,
    [enderecosDisponiveis, enderecoSelecionadoId, endereco],
  );

  const clienteFormInitialValue = useMemo(() => {
    if (!clienteSelecionado) return dadosClientePedidoImportado;
    const principal = clienteSelecionado.enderecos?.find((e) => e.principal) || clienteSelecionado.enderecos?.[0];
    const secundario = clienteSelecionado.enderecos?.find((e) => !e.principal);

    return {
      nome: clienteSelecionado.nome,
      telefone: clienteSelecionado.telefone || "",
      valorTaxaEntregaManual: clienteSelecionado.valorTaxaEntregaManual ?? "",
      apelidoPrincipal: principal?.apelido || "",
      cep: principal?.cep || "",
      uf: principal?.uf || "",
      cidade: principal?.cidade || "",
      bairro: principal?.bairro || "",
      logradouro: principal?.logradouro || principal?.endereco || "",
      numero: principal?.numero || "",
      complemento: principal?.complemento || "",
      latitude: principal?.latitude ?? null,
      longitude: principal?.longitude ?? null,
      apelidoSecundario: secundario?.apelido || "",
      secundarioCep: secundario?.cep || "",
      secundarioUf: secundario?.uf || "",
      secundarioCidade: secundario?.cidade || "",
      secundarioBairro: secundario?.bairro || "",
      secundarioLogradouro: secundario?.logradouro || secundario?.endereco || "",
      secundarioNumero: secundario?.numero || "",
      secundarioComplemento: secundario?.complemento || "",
      secundarioLatitude: secundario?.latitude ?? null,
      secundarioLongitude: secundario?.longitude ?? null,
      tags: clienteSelecionado.tags?.map((t) => t.tag) || [],
    };
  }, [clienteSelecionado, dadosClientePedidoImportado]);

  const horarios = useMemo(
    () => {
      if (tipo === "CONGELAR") return gerarHorarios30({ start: "00:00", end: "23:30" });
      if (isSabado(data)) return gerarHorarios30({ start: "09:30", end: "12:30" });
      return gerarHorarios30(
        tipo === "RETIRADA"
          ? { start: "12:30", end: "18:00" }
          : getJanelaEntregaPorDistancia(tipo === "ENTREGA" ? distanciaEntregaKm : null),
      );
    },
    [tipo, distanciaEntregaKm, data]
  );

  const rota19 = tipo === "ENTREGA" && horario.inicio === HORARIO_ROTA_19.inicio && horarios.includes(horario.inicio);

  const horariosFimDisponiveis = useMemo(() => {
    if (tipo === "RETIRADA") return [];
    if (rota19) return [HORARIO_ROTA_19.fim];
    const ini = toMin(horario.inicio);
    return horarios.filter((h) => toMin(h) >= ini + 60);
  }, [horario.inicio, horarios, tipo, rota19]);

  function alterarModalidade(novoTipo: PedidoTipo) {
    if (novoTipo === tipo) return;
    setTipo(novoTipo);
    const janelaEntrega = isSabado(data) ? { start: "09:30", end: "12:30" } : getJanelaEntregaPorDistancia(distanciaEntregaKm);
    setHorario(novoTipo === "ENTREGA"
      ? { inicio: janelaEntrega.start, fim: fromMin(toMin(janelaEntrega.start) + 60) }
      : { inicio: "13:00", fim: "14:00" });
  }

  useEffect(() => {
    if (!horarios.length) return;
    if (tipo === "RETIRADA") {
      if (!horarios.includes(horario.inicio)) {
        setHorario({ inicio: horarios[0], fim: horarios[0] });
      } else if (horario.fim !== horario.inicio) {
        setHorario((prev) => ({ ...prev, fim: prev.inicio }));
      }
      return;
    }
    if (rota19) {
      if (horario.fim !== HORARIO_ROTA_19.fim) setHorario(HORARIO_ROTA_19);
      return;
    }

    const ini = toMin(horario.inicio);
    const fim = toMin(horario.fim);
    const primeiro = horarios[0];
    const ultimo = horarios[horarios.length - 1];

    if (!horarios.includes(horario.inicio) || fim < ini + 60 || toMin(horario.fim) > toMin(ultimo)) {
      setHorario((prev) => ajustarHorarioNaJanela(prev, { start: primeiro, end: ultimo }));
      return;
    }

    if (fim >= ini + 60) return;

    const prox = horarios.find((h) => toMin(h) >= ini + 60) || ultimo;
    setHorario((prev) => ({ ...prev, fim: prox }));
  }, [horario.inicio, horario.fim, horarios, tipo, rota19]);

  useEffect(() => {
    if (!open || initialData || !feriados.length) return;
    setData((atual) => isFeriadoOperacional(atual, feriados) ? getDefaultAgendamentoDate(feriados) : atual);
    setDataEntregaCongelada((atual) => isFeriadoOperacional(atual, feriados) ? getDefaultAgendamentoDate(feriados) : atual);
  }, [open, initialData, feriados]);

  useEffect(() => {
    if (open && initialData) {
      setClienteId(String(initialData.pedido?.clienteId || initialData.clienteId || ""));
      setPedidosPublicosIds(
        Array.isArray(initialData.pedidosPublicosIds)
          ? initialData.pedidosPublicosIds.map(Number).filter(Boolean)
          : initialData.pedidoPublicoId
            ? [Number(initialData.pedidoPublicoId)]
            : [],
      );
      setTipo(initialData.tipoEntrega || initialData.tipo || "NAO_DEFINIR");
      setData(parseDateOnlyLocal(initialData.data) || getDefaultAgendamentoDate(feriados));
      setDataEntregaCongelada(parseDateOnlyLocal(initialData.dataEntregaCongelada) || getDefaultAgendamentoDate(feriados));
      setCongelarSubtipo(initialData.congelarSubtipo === "ENTREGA" ? "ENTREGA" : "RETIRADA");
      
      const faixa = initialData.faixaHorario || "13:00-14:00";
      const [inicio, fim] = faixa.includes("-") ? faixa.split("-") : [faixa, "14:00"];
      setHorario({ inicio: inicio || "13:00", fim: fim || "14:00" });
      
      const enderecoInicialSalvo = initialData.endereco === "NAO_DEFINIR" ? "" : initialData.endereco || "";
      setEndereco(enderecoInicialSalvo);
      setEnderecoSelecionadoId(enderecoInicialSalvo ? ENDERECO_SALVO_ID : "");
      setValorTaxa(Number(initialData.valorTaxa ?? initialData.pedido?.valorTaxa ?? 0));
      setObservacoesPedido(initialData.observacoes || "");
      setPrecisaTroco(!!(initialData.precisaTroco ?? initialData.pedido?.precisaTroco));
      setTrocoPara(Number(initialData.trocoPara ?? initialData.pedido?.trocoPara ?? 0));
      const formaInicial = initialData.formaPagamento || "A_DEFINIR";
      setFormaPagamento(isVoucherForma(formaInicial) ? "VOUCHER" : formaInicial);
      setFormaPagamentoTaxaVoucher(
        initialData.formaPagamentoTaxaVoucher ||
        (formaInicial === "VOUCHER_TAXA_DINHEIRO" ? "DINHEIRO" :
          formaInicial === "VOUCHER_TAXA_CARTAO" ? "CREDITO" :
          formaInicial === "VOUCHER_TAXA_PIX" ? "PIX" : "A_DEFINIR"),
      );
      setFormaPagamentoRestanteVoucher(initialData.formaPagamentoRestanteVoucher || initialData.formaPagamentoTaxaVoucher || "A_DEFINIR");
      const pagamentosIniciais = initialData.pagamentos || initialData.pedido?.pagamentos || [];
      setVoucherCodigo(initialData.voucherCodigo || initialData.pedido?.voucherCodigo || getVoucherCodigoSalvo(pagamentosIniciais));
      setCupomSelecionadoId(String(initialData.cupomId || initialData.pedido?.cupomId || ""));
      setVoucherGruposPedido([]);
      const descontoInicial = Number(initialData.valorDescontoManual || initialData.pedido?.valorDescontoManual || 0);
      setValorDescontoManual(descontoInicial);
      setMotivoDescontoManual(initialData.motivoDescontoManual || initialData.pedido?.motivoDescontoManual || "");
      setDescontoManualOpen(descontoInicial > 0);
      setPagamentoJaRealizado(!!initialData.pagamentoJaRealizado);
      const comprasPlanoRegistradas = pagamentosIniciais.filter((pagamento: any) =>
        pagamento.planoClienteId &&
        pagamento.status !== "CANCELADO" &&
        pagamento.planoCliente?.ativo !== false &&
        Number(pagamento.consumoUnidades || 0) === 0 &&
        Number(pagamento.consumoEntregas || 0) === 0 &&
        Number(pagamento.consumoAdicionais || 0) === 0,
      );
      const planosCompradosExibidos = Array.isArray(initialData.planosCompradosExibidos)
        ? initialData.planosCompradosExibidos
            .filter((plano: any) => Number(plano.id) > 0)
            .map((plano: any) => {
              const compra = comprasPlanoRegistradas.find((pagamento: any) => Number(pagamento.planoClienteId) === Number(plano.id));
              const taxas = dadosTaxasCompraPlano(compra?.planoCliente, !!compra?.pixTxid);
              return {
                id: Number(plano.id),
                nome: String(plano.nome || `Plano #${plano.id}`),
                resumo: "Plano lançado neste pedido",
                valorPlano: Number(plano.valorPlano || plano.valor || 0),
                valorTaxas: taxas.quantidadeTaxas * taxas.valorTaxaUnitario,
                valorTotal: Number(plano.valor || 0),
                pago: plano.pago === true,
                createdAt: plano.createdAt,
                ...taxas,
              };
            })
        : [];

      setPlanosComprados(
        planosCompradosExibidos.length > 0
          ? planosCompradosExibidos
          : comprasPlanoRegistradas.map((pagamento: any) => {
            const plano = pagamento.planoCliente?.plano;
            const valorTotal = Number(pagamento.valor || 0);
            const valorPlano = Number(plano?.valor || valorTotal);
            const taxas = dadosTaxasCompraPlano(pagamento.planoCliente, !!pagamento.pixTxid);
            return {
              id: Number(pagamento.planoClienteId),
              nome: plano?.nome || `Plano #${pagamento.planoClienteId}`,
              resumo: plano?.unidades ? `${plano.unidades} marmitas` : "Plano lançado neste pedido",
              valorPlano,
              valorTaxas: taxas.quantidadeTaxas * taxas.valorTaxaUnitario,
              valorTotal,
              pago: pagamento.status === "CONFIRMADO",
              createdAt: pagamento.planoCliente?.createdAt || pagamento.createdAt,
              ...taxas,
            };
          }),
      );
      setAbaterTaxaEntregaPlano(
        pagamentosIniciais.some(
          (pagamento: any) => pagamento.forma === "PLANO" && Number(pagamento.consumoEntregas || 0) > 0,
        ),
      );
      setIncluirTaxaEntrega(
        initialData.cobrarTaxaEntrega ??
          initialData.pedido?.cobrarTaxaEntrega ??
          Number(initialData.valorTaxa ?? initialData.pedido?.valorTaxa ?? 0) > 0,
      );
      
      const rawItens = initialData.itens || initialData.pedido?.itens || [];
      const grupoPedidoPublico = initialData.pedidoPublicoId
        ? `pedido-publico:${initialData.pedidoPublicoId}:tamanho:${initialData.tamanhoId || initialData.tamanhoLabel || "unico"}`
        : null;
      const mappedItens: NovoPedidoItem[] = rawItens.map((it: any) => {
        const opcaoCardapio = opcoesPadrao.find((opcao) => String(opcao.id) === String(it.opcaoId || it.opcao?.id || ""));
        const preparoDaOpcao = (tipo: "CARBOIDRATO" | "PROTEINA" | "LEGUMES" | "FEIJAO" | "COMPLEMENTO") =>
          opcaoCardapio?.preparos?.find((preparo) => preparo.tipo === tipo);
        const carboOpcao = preparoDaOpcao("CARBOIDRATO");
        const proteinaOpcao = preparoDaOpcao("PROTEINA");
        const legumeOpcao = preparoDaOpcao("LEGUMES");
        const feijaoOpcao = preparoDaOpcao("FEIJAO");
        const complementoOpcao = preparoDaOpcao("COMPLEMENTO");
        const personalizada = it.tipoItem === "PERSONALIZADA";

        return ({
        id: it.id ? String(it.id) : uid(),
        groupId: String(it.grupoPedido || grupoPedidoPublico || `item:${it.id || uid()}`),
        incluirRateioEntrega: it.incluirRateioEntrega !== false,
        tipoItem: it.tipoItem || (it.congeladaId || it.congelada ? "CONGELADA" : it.salgadoId || it.salgado ? "SALGADO" : it.opcaoId || it.opcao ? "PADRAO" : "PERSONALIZADA"),
        destinatarioNome: it.destinatarioNome || "",
        tamanhoId: String(it.tamanhoId || ""),
        tamanhoLabel: it.congelada?.tamanhoGramas
          ? `${it.congelada.tamanhoGramas}g`
          : it.tamanho?.pesagemGramas
            ? `${it.tamanho.pesagemGramas}g`
            : (it.tamanhoLabel || ""),
        quantidade: it.quantidade || 1,
        opcaoId: String(it.opcaoId || ""),
        opcaoNome: it.opcao?.nome || it.nome || "",
        salgadoId: String(it.salgadoId || ""),
        salgadoNome: it.salgado?.nome || (it.salgadoId ? it.nome : "") || "",
        congeladaId: String(it.congeladaId || ""),
        congeladaNome: it.congelada?.nome || it.congeladaNome || "",
        carboId: String(it.carboId || (personalizada ? carboOpcao?.preparoId : "") || ""),
        carboNome: it.carbo?.nome || (personalizada ? carboOpcao?.nome : "") || "",
        proteinaId: String(it.proteinaId || (personalizada ? proteinaOpcao?.preparoId : "") || ""),
        proteinaNome: it.proteina?.nome || (personalizada ? proteinaOpcao?.nome : "") || "",
        legumeId: String(it.legumeId || (personalizada ? legumeOpcao?.preparoId : "") || ""),
        legumeNome: it.legume?.nome || (personalizada ? legumeOpcao?.nome : "") || "",
        feijaoId: String(it.feijaoId || (personalizada && Number(it.feijaoGramas || 0) > 0 ? feijaoOpcao?.preparoId : "") || ""),
        feijaoNome: it.feijao?.nome || (personalizada && Number(it.feijaoGramas || 0) > 0 ? feijaoOpcao?.nome : "") || "",
        complementoId: String(it.complementoId || (personalizada ? complementoOpcao?.preparoId : "") || ""),
        complementoNome: it.complemento?.nome || (personalizada ? complementoOpcao?.nome : "") || "",
        zerarLegume: !!it.zerarLegume,
        adicionarFeijao: !!it.adicionarFeijao,
        adicionarPure: !!it.adicionarPure,
        adicionarLegumes: !!it.adicionarLegumes,
        adicionarArroz: !!it.adicionarArroz,
        observacaoItem: it.observacaoItem || "",
        precoUnit: Number(it.valor || it.precoUnit || 0) / Math.max(1, Number(it.quantidade || 1)),
        usarPlano: !!it.usarPlano,
        trocaCarboId: String(it.trocaCarboId || ""),
        trocaCarboNome: it.trocaCarbo?.nome || it.trocaCarboNome || "",
        trocaProteinaId: String(it.trocaProteinaId || ""),
        trocaProteinaNome: it.trocaProteina?.nome || it.trocaProteinaNome || "",
        trocaLegumeId: String(it.trocaLegumeId || ""),
        trocaLegumeNome: it.trocaLegume?.nome || it.trocaLegumeNome || "",
        carboGramas: Number(it.carboGramas || 0),
        proteinaGramas: Number(it.proteinaGramas || 0),
        legumeGramas: Number(it.legumeGramas || 0),
        feijaoGramas: Number(it.feijaoGramas || 0),
        complementoGramas: Number(it.complementoGramas || 0),
        });
      });
      const gruposVoucherSalvos = [
        ...getGruposVoucherSalvos(pagamentosIniciais),
        ...getGruposVoucherDosItens(rawItens),
      ];
      if (gruposVoucherSalvos.length > 0) {
        setVoucherGruposPedido(Array.from(new Set(gruposVoucherSalvos)));
      } else if (isVoucherForma(formaInicial)) {
        const valorVoucher = pagamentosIniciais
          .filter((pagamento: any) => pagamento.forma === "VOUCHER" || pagamento.voucherId)
          .reduce((total: number, pagamento: any) => total + Number(pagamento.valor || 0), 0);
        const gruposPorValor = Object.values(
          mappedItens.reduce((acc, item) => {
            const chave = String(item.groupId || item.id);
            acc[chave] = acc[chave] || { id: chave, subtotal: 0 };
            acc[chave].subtotal += Number(item.precoUnit || 0) * Number(item.quantidade || 0);
            return acc;
          }, {} as Record<string, { id: string; subtotal: number }>),
        );
        const grupoInferido = gruposPorValor.find((grupo) =>
          Math.abs(Number(grupo.subtotal || 0) - valorVoucher) < 0.01,
        ) || gruposPorValor
          .filter((grupo) => Number(grupo.subtotal || 0) >= valorVoucher)
          .sort((a, b) => Number(a.subtotal || 0) - Number(b.subtotal || 0))[0];
        setVoucherGruposPedido(grupoInferido ? [grupoInferido.id] : []);
      }
      setItens(mappedItens);

    } else if (open && !initialData) {
      resetForm();
    }
  }, [open, initialData]);

  useEffect(() => {
    let ativo = true;
    async function carregarCupons() {
      if (!open) return;
      try {
        const response = await apiFetch(`${API_URL}/cupons`);
        const data = await response.json().catch(() => []);
        if (!response.ok) throw new Error(data?.message || "Erro ao carregar cupons");
        if (!ativo) return;
        const cuponsCarregados = (data || []).map((cupom: any) => ({
          id: Number(cupom.id),
          nome: String(cupom.nome || ""),
          percentual: Number(cupom.percentual || 0),
        }));
        const initialCupomId = initialData ? Number(initialData.cupomId || initialData.pedido?.cupomId || 0) : 0;
        if (initialCupomId > 0 && !cuponsCarregados.some((c: any) => c.id === initialCupomId)) {
          const initialCupomNome = String(initialData.cupomNome || initialData.pedido?.cupomNome || `Cupom #${initialCupomId}`);
          const initialCupomPct = Number(initialData.cupomPercentual || initialData.pedido?.cupomPercentual || 0);
          cuponsCarregados.push({ id: initialCupomId, nome: initialCupomNome, percentual: initialCupomPct });
        }
        setCupons(cuponsCarregados);
      } catch {
        if (ativo) setCupons([]);
      }
    }
    void carregarCupons();
    return () => {
      ativo = false;
    };
  }, [open]);

  const pagamentosDoPedidoEmEdicao = initialData?.pagamentos || initialData?.pedido?.pagamentos || [];
  const entregasDoPedidoEmEdicao = pagamentosDoPedidoEmEdicao.filter(
    (pagamento: any) => pagamento.forma === "PLANO" && pagamento.status !== "CANCELADO" && Number(pagamento.consumoEntregas || 0) > 0,
  );
  const manterAbatimentoEntrega = ehEntrega && incluirTaxaEntrega && abaterTaxaEntregaPlano;
  const entregasDevolvidas = manterAbatimentoEntrega ? [] : entregasDoPedidoEmEdicao;
  const planosDoPedidoEmEdicao = pagamentosDoPedidoEmEdicao.map((pagamento: any) => pagamento.planoCliente);
  // A lista atual do cliente prevalece sobre os vínculos históricos do agendamento.
  const planosVisiveisCliente = Array.from(new Map(
    (clienteSelecionado?.planos ?? planosDoPedidoEmEdicao)
      .filter((plano: any) => plano && plano.ativo !== false)
      .map((plano: any) => [Number(plano.id), plano]),
  ).values()) as any[];

  const saldoEntregasPlano = planosVisiveisCliente.reduce(
    (total: number, plano: any) => total + Math.max(0, Number(plano.saldoEntregas || 0)),
    0,
  ) + planosComprados.reduce((total, plano) => total + plano.quantidadeTaxas - plano.quantidadeTaxasOriginal, 0)
    + entregasDevolvidas.reduce((total: number, pagamento: any) =>
      planosVisiveisCliente.some((plano) => Number(plano.id) === Number(pagamento.planoClienteId))
        ? total + Number(pagamento.consumoEntregas)
        : total, 0);
  const saldoAdicionaisPlano = planosVisiveisCliente.reduce(
    (total: number, plano: any) => total + Math.max(0, Number(plano.saldoAdicionais || 0)),
    0,
  );

  useEffect(() => {
    if (!open || initialData || !ehEntrega || saldoEntregasPlano <= 0) return;
    setAbaterTaxaEntregaPlano(true);
  }, [open, initialData, clienteId, ehEntrega, saldoEntregasPlano]);

  useEffect(() => {
    if (!open || !clienteSelecionado || !ehEntrega) return;
    // O cadastro pode estar em cache ou ter sido alterado depois do pedido.
    // Durante a edição, somente a escolha explícita nos radios muda o destino.
    if (initialData?.endereco && initialData.endereco !== "NAO_DEFINIR") return;
    const principal = enderecosDisponiveis.find((e) => e.principal) || enderecosDisponiveis[0];
    if (!principal) {
      setEndereco("");
      setEnderecoSelecionadoId("");
      return;
    }

    if (!enderecoSelecionadoId) {
      const enderecoNormalizado = endereco.trim().toLocaleLowerCase("pt-BR");
      const enderecoSalvo = enderecosDisponiveis.find(
        (item) => formatEnderecoCliente(item).trim().toLocaleLowerCase("pt-BR") === enderecoNormalizado,
      );
      const enderecoInicial = enderecoSalvo || principal;
      setEnderecoSelecionadoId(String(enderecoInicial.id ?? "0"));
      setEndereco(formatEnderecoCliente(enderecoInicial));
      return;
    }

    const selected = enderecosDisponiveis.find((e) => String(e.id ?? "0") === enderecoSelecionadoId);
    if (selected) setEndereco(formatEnderecoCliente(selected));
  }, [open, initialData, clienteId, clienteSelecionado, ehEntrega, enderecosDisponiveis, enderecoSelecionadoId]);

  // Estimativa de taxa de entrega
  useEffect(() => {
    let ativo = true;

    async function updateTaxa() {
      if (initialData && enderecoSelecionadoId === ENDERECO_SALVO_ID && !enderecoSelecionado) {
        setValorTaxa(Number(initialData.valorTaxa ?? initialData.pedido?.valorTaxa ?? 0));
        return;
      }
      if (!ehEntrega || !clienteId || !endereco.trim()) {
        setValorTaxa(0);
        setTaxaFixaCidade(false);
        setDistanciaEntregaKm(null);
        return;
      }

      try {
        const latitude =
          enderecoSelecionado?.latitude != null ? Number(enderecoSelecionado.latitude) : undefined;
        const longitude =
          enderecoSelecionado?.longitude != null ? Number(enderecoSelecionado.longitude) : undefined;
        const res = await estimarTaxaEntrega({ clienteId: Number(clienteId), latitude, longitude });
        if (!ativo) return;
        if (res && typeof res.valorTaxa === "number") {
          setValorTaxa(res.valorTaxa);
          setTaxaFixaCidade(res.taxaFixaCidade === true);
          setDistanciaEntregaKm(typeof res.distanciaKm === "number" ? res.distanciaKm : null);
        }
      } catch (e: any) {
        if (!ativo) return;
        console.error("Erro ao estimar taxa:", e);
        setValorTaxa(0);
        setTaxaFixaCidade(false);
        setDistanciaEntregaKm(null);
      }
    }

    updateTaxa();
    return () => {
      ativo = false;
    };
  }, [initialData, enderecoSelecionadoId, clienteId, ehEntrega, endereco, enderecoSelecionado, estimarTaxaEntrega]);

  // A compra de taxinhas do plano usa a taxa estimada do endereço principal,
  // mesmo quando o agendamento atual é retirada ou ainda não teve o tipo definido.
  useEffect(() => {
    let ativo = true;

    async function updateTaxaPlano() {
      if (!clienteId) {
        setValorTaxaPlano(0);
        return;
      }
      const principal = enderecosDisponiveis.find((item) => item.principal) || enderecosDisponiveis[0];
      try {
        const res = await estimarTaxaEntrega({
          clienteId: Number(clienteId),
          latitude: principal?.latitude != null ? Number(principal.latitude) : undefined,
          longitude: principal?.longitude != null ? Number(principal.longitude) : undefined,
        });
        if (ativo) setValorTaxaPlano(Number(res?.valorTaxa || 0));
      } catch {
        if (ativo) setValorTaxaPlano(0);
      }
    }

    updateTaxaPlano();
    return () => { ativo = false; };
  }, [clienteId, enderecosDisponiveis, estimarTaxaEntrega]);

  useEffect(() => {
    let ativo = true;

    async function carregarUltimoAgendamento() {
      setAvisoPagamentoAutomatico("");
      if (!open || !clienteId || initialData) return;

      try {
        const ultimo = await getUltimoAgendamentoCliente(Number(clienteId));
        if (!ativo || !ultimo) return;

        const tipoAnterior = ultimo.pedido?.tipo || ultimo.tipoEntrega || ultimo.tipo;
        if (tipoAnterior === "ENTREGA" || tipoAnterior === "RETIRADA" || tipoAnterior === "CONGELAR") {
          setTipo(tipoAnterior);
          if (tipoAnterior === "CONGELAR") {
            setCongelarSubtipo(ultimo.congelarSubtipo === "ENTREGA" ? "ENTREGA" : "RETIRADA");
          }
        }

        const pagamentoAutomatico = getPagamentoAutomaticoUltimoPedido(ultimo);
        if (pagamentoAutomatico) {
          setFormaPagamento(pagamentoAutomatico.forma);
          setFormaPagamentoTaxaVoucher(pagamentoAutomatico.formaTaxaVoucher || "A_DEFINIR");
          setFormaPagamentoRestanteVoucher(pagamentoAutomatico.formaRestanteVoucher || "A_DEFINIR");
          setVoucherCodigo(pagamentoAutomatico.voucherCodigo || "");
          setPagamentoJaRealizado(false);
          if (pagamentoAutomatico.forma !== "DINHEIRO") {
            setPrecisaTroco(false);
            setTrocoPara(0);
          }
          const complementoVoucher = pagamentoAutomatico.forma === "VOUCHER" && pagamentoAutomatico.formaTaxaVoucher && pagamentoAutomatico.formaTaxaVoucher !== "A_DEFINIR"
            ? ` com entrega ${getFormaPagamentoLabel(pagamentoAutomatico.formaTaxaVoucher)}`
            : "";
          setAvisoPagamentoAutomatico(`Forma de pagamento puxada automaticamente do último pedido: ${getFormaPagamentoLabel(pagamentoAutomatico.forma)}${complementoVoucher}.`);
        }

      } catch {
        if (ativo) {
          setAvisoPagamentoAutomatico("");
        }
      }
    }

    carregarUltimoAgendamento();
    return () => {
      ativo = false;
    };
  }, [open, clienteId, initialData, getUltimoAgendamentoCliente]);

  const subtipoHorario = tipo === "CONGELAR" ? congelarSubtipo : undefined;

  useEffect(() => {
    setHorarioAnterior(null);
    if (!open || initialData || !clienteId || tipo === "NAO_DEFINIR") return;

    let ativo = true;
    getUltimoAgendamentoCliente(Number(clienteId), { tipo, congelarSubtipo: subtipoHorario })
      .then((ultimo) => {
        if (ativo && typeof ultimo?.faixaHorario === "string") {
          setHorarioAnterior({
            clienteId,
            tipo: String(ultimo.pedido?.tipo || ultimo.tipoEntrega || ultimo.tipo || ""),
            congelarSubtipo: ultimo.congelarSubtipo,
            faixa: ultimo.faixaHorario,
          });
        }
      })
      .catch(() => {
        if (ativo) setHorarioAnterior(null);
      });

    return () => { ativo = false; };
  }, [open, initialData, clienteId, tipo, subtipoHorario, getUltimoAgendamentoCliente]);

  useEffect(() => {
    if (!open || initialData || tipo === "NAO_DEFINIR" ||
        horarioAnterior?.clienteId !== clienteId || horarioAnterior.tipo !== tipo) return;
    if (tipo === "CONGELAR" && horarioAnterior.congelarSubtipo !== congelarSubtipo) return;

    const [inicio, fim] = horarioAnterior.faixa.split("-").map((hora) => hora.trim());
    if (!horarios.includes(inicio)) return;
    if (tipo === "RETIRADA") {
      setHorario({ inicio, fim: inicio });
      return;
    }
    if (tipo === "ENTREGA" && inicio === HORARIO_ROTA_19.inicio) {
      if (fim === HORARIO_ROTA_19.fim) setHorario(HORARIO_ROTA_19);
      return;
    }
    if (horarios.includes(fim) && toMin(fim) >= toMin(inicio) + 60) {
      setHorario({ inicio, fim });
    }
  }, [open, initialData, clienteId, tipo, congelarSubtipo, horarioAnterior, horarios]);

  useEffect(() => {
    let ativo = true;

    async function verificarAgendamentoDuplicado() {
      if (!open || !clienteId || !data || initialData) {
        setAgendamentoDuplicado(null);
        setChecandoDuplicidade(false);
        return;
      }

      setAgendamentoDuplicado(null);
      setChecandoDuplicidade(true);
      try {
        const dateISO = toISODateOnlyLocal(data);
        const res = await getAgendamentos({
          date: dateISO,
          clienteId: Number(clienteId),
          page: 1,
          pageSize: 1,
        });
        if (!ativo) return;
        const duplicado = res?.rows?.[0] || null;
        setAgendamentoDuplicado(duplicado);
        if (duplicado) {
          toast.warning(`Cliente já possui agendamento para o dia ${formatDateBR(data)}`, {
            description: "Para adicionar mais coisas, altere o pedido existente.",
          });
        }
      } catch {
        if (ativo) setAgendamentoDuplicado(null);
      } finally {
        if (ativo) setChecandoDuplicidade(false);
      }
    }

    verificarAgendamentoDuplicado();
    return () => {
      ativo = false;
    };
  }, [open, clienteId, data, initialData, getAgendamentos]);

  const totalMarmitas = useMemo(
    () => itens
      .filter((item) =>
        (item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA" || item.tipoItem === "CONGELADA") &&
        (!isVoucherForma(formaPagamento) || !voucherGruposPedido.includes(String(item.groupId || item.id))),
      )
      .reduce((acc, item) => acc + Number(item.quantidade || 0), 0),
    [formaPagamento, itens, voucherGruposPedido]
  );

  const totalSalgados = useMemo(
    () => itens.filter((item) => item.tipoItem === "SALGADO").reduce((acc, item) => acc + Number(item.quantidade || 0), 0),
    [itens]
  );

  const totalItens = useMemo(
    () => itens.reduce((acc, item) => acc + Number(item.quantidade || 0), 0),
    [itens]
  );

  const itensDoGrupoAtual = useMemo(
    () => itens.filter((item) => (item.groupId || "") === currentGroupId),
    [itens, currentGroupId]
  );

  const quantidadeCatalogoPorOpcao = useMemo(() => {
    return itensDoGrupoAtual.reduce<Record<string, number>>((acc, item) => {
      if (
        item.tipoItem !== "PADRAO" ||
        !item.opcaoId ||
        item.trocaCarboId ||
        item.trocaProteinaId ||
        item.trocaLegumeId ||
        item.zerarLegume ||
        item.adicionarFeijao ||
        item.adicionarPure ||
        item.adicionarLegumes
      ) return acc;
      acc[item.opcaoId] = (acc[item.opcaoId] || 0) + Number(item.quantidade || 0);
      return acc;
    }, {});
  }, [itensDoGrupoAtual]);

  const quantidadeCatalogoIncluindoEdicaoPorOpcao = useMemo(() => {
    return itensDoGrupoAtual.reduce<Record<string, number>>((acc, item) => {
      if (item.tipoItem !== "PADRAO" || !item.opcaoId || item.tamanhoId !== formItem.tamanhoId) return acc;
      acc[item.opcaoId] = (acc[item.opcaoId] || 0) + Number(item.quantidade || 0);
      return acc;
    }, {});
  }, [itensDoGrupoAtual, formItem.tamanhoId]);

  const categoriasCatalogo = useMemo(() => {
    const categorias = new Map<string, string>();
    opcoesPadrao.forEach((opcao) => {
      const label = String(opcao.categoria || "").trim();
      if (!label) return;
      categorias.set(normalizarBusca(label), label);
    });
    return Array.from(categorias.entries()).map(([value, label]) => ({ value, label }));
  }, [opcoesPadrao]);

  const opcoesPadraoFiltradas = useMemo(() => {
    const quantidadesFiltro = formItem.id ? quantidadeCatalogoIncluindoEdicaoPorOpcao : quantidadeCatalogoPorOpcao;
    const termos = normalizarBusca(buscaMarmita).split(/\s+/).filter(Boolean);

    return opcoesPadrao
      .filter((opcao) => {
        if (filtroCatalogo === "PEDIDO" && !quantidadesFiltro[opcao.id]) return false;
        if (categoriaCatalogo !== "TODAS" && normalizarBusca(opcao.categoria || "") !== categoriaCatalogo) return false;
        const nome = normalizarBusca(opcao.nome);
        return termos.every((termo) => nome.includes(termo));
      })
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" }));
  }, [buscaMarmita, categoriaCatalogo, filtroCatalogo, opcoesPadrao, quantidadeCatalogoPorOpcao, quantidadeCatalogoIncluindoEdicaoPorOpcao, formItem.id]);

  const opcoesPersonalizadasFiltradas = useMemo(() => {
    const termos = normalizarBusca(buscaMarmita).split(/\s+/).filter(Boolean);
    return opcoesPadrao.filter((opcao) => {
      if (categoriaCatalogo !== "TODAS" && normalizarBusca(opcao.categoria || "") !== categoriaCatalogo) return false;
      const nome = normalizarBusca(opcao.nome);
      return termos.every((termo) => nome.includes(termo));
    });
  }, [buscaMarmita, categoriaCatalogo, opcoesPadrao]);
  const tamanhosCongeladaDisponiveis = useMemo(() => {
    const setGramas = new Set(
      congeladas
        .filter((c) => Number(c.quantidade || 0) > 0)
        .map((c) => Number(c.tamanhoGramas)),
    );
    return Array.from(setGramas).sort((a, b) => a - b);
  }, [congeladas]);

  const congeladasFiltradas = useMemo(() => {
    const busca = normalizarBusca(buscaCongelada);
    return congeladas.filter((congelada) => {
      if (Number(congelada.quantidade || 0) <= 0 && congelada.id !== formItem.congeladaId) return false;
      if (tamanhoFiltroCongelada && String(congelada.tamanhoGramas) !== tamanhoFiltroCongelada) return false;
      if (busca && !normalizarBusca(congelada.nome).includes(busca)) return false;
      return true;
    });
  }, [congeladas, tamanhoFiltroCongelada, buscaCongelada, formItem.congeladaId]);

  const hasItensNoGrupoAtual = itensDoGrupoAtual.length > 0;

  const planoSelecionado = useMemo(
    () => planosCatalogo.find((plano) => String(plano.id) === String(planoSelecionadoId)) || null,
    [planosCatalogo, planoSelecionadoId],
  );

  function selecionarPlanoCatalogo(value: string) {
    setPlanoSelecionadoId(value);
    setPlanoComboboxOpen(false);
    setPlanoJaConsumido(false);
    setQuantidadeConsumidaPlano(0);
    setQuantidadesConsumidasPorItem({});
    setQuantidadeAdicionaisPlano(0);
  }

  const valorPlanoSelecionado = Number(planoSelecionado?.valor || 0);
  const unidadesPlanoSelecionado = Number(planoSelecionado?.unidades || 0);
  const quantidadeAdicionaisPlanoFinal = Math.max(0, Math.floor(Number(quantidadeAdicionaisPlano || 0)));
  const valorAdicionaisPlano = quantidadeAdicionaisPlanoFinal * 2;
  const valorPlanoCliente = valorPlanoSelecionado + valorAdicionaisPlano;
  const quantidadeTaxasPlanoFinal =
    incluirTaxaPlano
      ? Math.max(0, Math.floor(Number(quantidadeTaxasPlano || 0)))
      : 0;
  const valorTaxaPlanoUnitario = valorTaxa > 0 ? valorTaxa : Number(valorTaxaPlano || 0);
  const valorTaxasPlanoTotal = quantidadeTaxasPlanoFinal * valorTaxaPlanoUnitario;
  const valorTotalPlanoCliente = valorPlanoCliente + valorTaxasPlanoTotal;
  const valorPlanosNaoPagosResumo = planosComprados
    .filter((plano) => !plano.pago)
    .reduce((acc, plano) => acc + plano.valorTotal, 0);
  const temCompraPlanoNoAgendamento = planosComprados.length > 0;

  function minimoTaxasCompraPlano(plano: (typeof planosComprados)[number]) {
    const devolvidas = entregasDevolvidas.reduce((total: number, pagamento: any) =>
      Number(pagamento.planoClienteId) === plano.id ? total + Number(pagamento.consumoEntregas) : total, 0);
    return Math.max(0, plano.quantidadeTaxasOriginal - plano.saldoEntregas - devolvidas);
  }

  function alterarQuantidadeTaxasPlano(plano: (typeof planosComprados)[number], quantidade: number) {
    const minimo = minimoTaxasCompraPlano(plano);
    if (!Number.isSafeInteger(quantidade) || quantidade < minimo || quantidade > 2147483647) return;
    const valorUnitario = plano.quantidadeTaxasOriginal > 0 ? plano.valorTaxaUnitario : plano.valorTaxaUnitario || valorTaxaPlanoUnitario;
    const diferenca = quantidade - plano.quantidadeTaxas;
    setPlanosComprados((atuais) => atuais.map((atual) => atual.id === plano.id ? {
      ...atual,
      quantidadeTaxas: quantidade,
      valorTaxaUnitario: valorUnitario,
      valorTaxas: quantidade * valorUnitario,
      valorTotal: atual.valorTotal + diferenca * valorUnitario,
    } : atual));
    if (saldoEntregasPlano + diferenca <= 0 && entregasDoPedidoEmEdicao.length === 0) {
      setAbaterTaxaEntregaPlano(false);
    }
  }

  useEffect(() => {
    if (temCompraPlanoNoAgendamento && formaPagamento === "PLANO") {
      setFormaPagamento("A_DEFINIR");
    }
  }, [temCompraPlanoNoAgendamento, formaPagamento]);

  function getSaldoPlanoPorTamanho(tamanhoId?: string) {
    if (!tamanhoId) return 0;
    return planosVisiveisCliente.reduce((acc: number, plano: any) => {
      const planoTamanhoId = String(plano.plano?.tamanhoId ?? plano.tamanhoId ?? "");
      if (planoTamanhoId !== String(tamanhoId)) return acc;
      return acc + Number(plano.saldoUnidades || 0);
    }, 0);
  }

  function getPesoPersonalizadoItem(item: NovoPedidoItem) {
    return (
      Number(item.carboGramas || 0) +
      Number(item.proteinaGramas || 0) +
      Number(item.legumeGramas || 0) +
      Number(item.feijaoGramas || 0) +
      Number(item.complementoGramas || 0)
    );
  }

  function getPlanoConsumoKey(item: NovoPedidoItem) {
    if (item.tipoItem === "PERSONALIZADA") {
      return [
        "custom",
        Number(item.carboGramas || 0),
        Number(item.proteinaGramas || 0),
        Number(item.legumeGramas || 0),
        Number(item.feijaoGramas || 0),
        Number(item.complementoGramas || 0),
      ].join(":");
    }
    return `size:${item.tamanhoId || ""}`;
  }

  function getPlanoConsumoLabel(item: NovoPedidoItem) {
    if (item.tipoItem === "PERSONALIZADA") {
      return getPlanoPersonalizadoLabel({
        pesoPersonalizadoGramas: getPesoPersonalizadoItem(item),
        carboGramas: item.carboGramas,
        proteinaGramas: item.proteinaGramas,
        legumeGramas: item.legumeGramas,
        feijaoGramas: item.feijaoGramas,
        complementoGramas: item.complementoGramas,
      });
    }
    return item.tamanhoLabel || "Tamanho desconhecido";
  }

  function getSaldoPlanoParaItem(item: NovoPedidoItem, planosDisponiveis = planosVisiveisCliente) {
    return planosDisponiveis.reduce((acc: number, plano: any) => {
      const saldos = plano.itens || [];
      if (saldos.length > 0) {
        return acc + saldos.reduce((subAcc: number, saldo: any) => {
          const planoItem = saldo.planoItem || {};
          const compativel = item.tipoItem === "PERSONALIZADA"
            ? planoItemCombinaComPersonalizada(planoItem, item)
            : Number(item.tamanhoId) === Number(planoItem.tamanhoId);
          return compativel ? subAcc + Number(saldo.saldoUnidades || 0) : subAcc;
        }, 0);
      }

      const planoTamanhoId = String(plano.plano?.tamanhoId ?? plano.tamanhoId ?? "");
      return item.tipoItem !== "PERSONALIZADA" && planoTamanhoId === String(item.tamanhoId || "")
        ? acc + Number(plano.saldoUnidades || 0)
        : acc;
    }, 0);
  }

  function planoItemTemComposicao(planoItem: any) {
    return (
      planoItem.carboGramas != null ||
      planoItem.proteinaGramas != null ||
      planoItem.legumeGramas != null ||
      planoItem.feijaoGramas != null ||
      planoItem.complementoGramas != null
    );
  }

  function planoItemCombinaComPersonalizada(planoItem: any, item: NovoPedidoItem) {
    if (!planoItemTemComposicao(planoItem)) {
      return Number(planoItem.pesoPersonalizadoGramas || 0) === getPesoPersonalizadoItem(item);
    }

    return (
      Number(planoItem.carboGramas || 0) === Number(item.carboGramas || 0) &&
      Number(planoItem.proteinaGramas || 0) === Number(item.proteinaGramas || 0) &&
      Number(planoItem.legumeGramas || 0) === Number(item.legumeGramas || 0) &&
      Number(planoItem.feijaoGramas || 0) === Number(item.feijaoGramas || 0) &&
      Number(planoItem.complementoGramas || 0) === Number(item.complementoGramas || 0)
    );
  }

  function planoClienteTemItemCompativel(plano: any, item: NovoPedidoItem) {
    const saldos = plano.itens || [];
    if (saldos.length > 0) {
      return saldos.some((saldo: any) => {
        const planoItem = saldo.planoItem || {};
        if (Number(saldo.saldoUnidades || 0) <= 0) return false;
        if (item.tipoItem === "PERSONALIZADA") {
          return planoItemCombinaComPersonalizada(planoItem, item);
        }
        return String(planoItem.tamanhoId || "") === String(item.tamanhoId || "");
      });
    }

    const planoTamanhoId = String(plano.plano?.tamanhoId ?? plano.tamanhoId ?? "");
    return (
      item.tipoItem !== "PERSONALIZADA" &&
      planoTamanhoId === String(item.tamanhoId || "") &&
      Number(plano.saldoUnidades || 0) > 0
    );
  }

  function getItensElegiveisParaAplicarPlano(idsPermitidos?: string[], planosDisponiveis = planosVisiveisCliente) {
    const permitidos = idsPermitidos ? new Set(idsPermitidos) : null;
    const saldoRestantePorChave = new Map<string, number>();

    for (const item of itens) {
      if (item.tipoItem === "SALGADO") continue;
      const chave = getPlanoConsumoKey(item);
      if (!saldoRestantePorChave.has(chave)) {
        saldoRestantePorChave.set(chave, getSaldoPlanoParaItem(item, planosDisponiveis));
      }
      if (item.usarPlano) {
        saldoRestantePorChave.set(
          chave,
          Math.max(0, Number(saldoRestantePorChave.get(chave) || 0) - Number(item.quantidade || 0)),
        );
      }
    }

    const ids: string[] = [];
    let unidades = 0;
    for (const item of itens) {
      if (permitidos && !permitidos.has(item.id)) continue;
      if (item.usarPlano || item.tipoItem === "SALGADO") continue;
      if (!planosDisponiveis.some((plano: any) => planoClienteTemItemCompativel(plano, item))) continue;

      const chave = getPlanoConsumoKey(item);
      const quantidade = Math.max(1, Number(item.quantidade || 1));
      const saldoRestante = Number(saldoRestantePorChave.get(chave) || 0);
      if (saldoRestante < quantidade) continue;

      ids.push(item.id);
      unidades += quantidade;
      saldoRestantePorChave.set(chave, saldoRestante - quantidade);
    }

    return { ids, unidades };
  }

  useEffect(() => {
    if (!itensImportadosAguardandoPlano.length || !clienteSelecionado) return;

    const itensElegiveis = getItensElegiveisParaAplicarPlano(itensImportadosAguardandoPlano);
    setItensImportadosAguardandoPlano([]);

    if (itensElegiveis.ids.length > 0) {
      setConfirmacaoAplicarPlano(itensElegiveis);
    }
  }, [itensImportadosAguardandoPlano, clienteSelecionado, itens]);

  function canUsePlanoForItem(item: NovoPedidoItem) {
    if (!item.usarPlano || item.tipoItem === "SALGADO") return true;
    return planosVisiveisCliente.some((plano: any) => planoClienteTemItemCompativel(plano, item));
  }

  function temSaldoPlanoSuficienteParaItem(item: NovoPedidoItem) {
    if (item.tipoItem === "SALGADO") return false;
    const chave = getPlanoConsumoKey(item);
    const reservadoNoPedido = itens
      .filter((atual) => atual.id !== item.id && atual.usarPlano && getPlanoConsumoKey(atual) === chave)
      .reduce((total, atual) => total + Number(atual.quantidade || 0), 0);
    return getSaldoPlanoParaItem(item) - reservadoNoPedido >= Number(item.quantidade || 1);
  }

  useEffect(() => {
    if (formItem.id || usarPlanoEscolhidoManualmente) return;
    const deveUsarPlano = temSaldoPlanoSuficienteParaItem(formItem);
    setFormItem((atual) => atual.usarPlano === deveUsarPlano ? atual : { ...atual, usarPlano: deveUsarPlano });
  }, [
    formItem.id,
    formItem.tipoItem,
    formItem.tamanhoId,
    formItem.quantidade,
    formItem.carboGramas,
    formItem.proteinaGramas,
    formItem.legumeGramas,
    formItem.feijaoGramas,
    formItem.complementoGramas,
    clienteSelecionado,
    itens,
    usarPlanoEscolhidoManualmente,
  ]);

  const itensComPrecoBruto = useMemo(() => {
    const nomeSalgado = (item: NovoPedidoItem) => salgados.find((salgado) => String(salgado.id) === String(item.salgadoId))?.nome || item.salgadoNome;
    const unidadesSalgadosComuns = itens.filter(item => item.tipoItem === "SALGADO" && !item.groupId?.includes(":black-friday:") && !isAdicionalAvulso(nomeSalgado(item)))
      .reduce((total, item) => total + Number(item.quantidade), 0);
    const regraSalgado = regras
      .filter((r) => r.tipo === "VOLUME_SALGADOS" && unidadesSalgadosComuns >= Number(r.limite))
      .sort((a, b) => Number(b.limite) - Number(a.limite))[0];
    const precoSalgadoVolume = regraSalgado ? Number(regraSalgado.preco) : null;

    return itens.map((item) => {
      if (item.tipoItem === "SALGADO") {
        return {
          ...item,
          precoUnit: isAdicionalAvulso(nomeSalgado(item))
            ? Number(salgados.find((salgado) => String(salgado.id) === String(item.salgadoId))?.preco ?? item.precoUnit ?? 0)
            : !item.groupId?.includes(":black-friday:") && precoSalgadoVolume != null ? precoSalgadoVolume : Number(item.precoUnit || 0),
        };
      }

      if (item.tipoItem === "CONGELADA") {
        const congelada = congeladas.find((opcao) => opcao.id === item.congeladaId);
        const tamanho = tamanhos.find((opcao) => Number.parseInt(opcao.nome, 10) === Number(congelada?.tamanhoGramas));
        return {
          ...item,
          precoUnit: tamanho ? getPrecoUnitPorQuantidade(tamanho, totalMarmitas || 1) : 0,
          tamanhoId: tamanho?.id || item.tamanhoId,
        };
      }

      // Personalizadas são precificadas pelas gramaturas/regras atuais e não
      // dependem de possuir um tamanho padrão cadastrado.
      if (item.tipoItem === "PERSONALIZADA") {
        return {
          ...item,
          precoUnit: calcularPrecoPersonalizada(item),
        };
      }

      const tamanho = tamanhos.find((t) => t.id === item.tamanhoId);
      if (!tamanho) return item;

      const precoFaixa = getPrecoUnitPorQuantidade(tamanho, totalMarmitas || 1);
      const adicionalTrocas = item.tipoItem === "PADRAO" ? getAdicionaisUnitarios(item) : 0;

      return {
        ...item,
        precoUnit:
          Number(precoFaixa || 0) + adicionalTrocas,
      };
    });
  }, [itens, tamanhos, congeladas, salgados, totalMarmitas, totalSalgados, regras]);

  const itensComPrecoFinal = useMemo(() => {
    return itensComPrecoBruto.map((item) => {
      if (!item.usarPlano) return item;
      // Na edição, o saldo já foi abatido quando o pedido foi criado. O próprio
      // item salvo confirma o uso do plano e não deve ser cobrado novamente.
      if (initialData) return { ...item, precoUnit: item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA" ? getAdicionaisUnitarios(item) : 0 };
      if (!canUsePlanoForItem(item)) return item;
      return { ...item, precoUnit: item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA" ? getAdicionaisUnitarios(item) : 0 };
    });
  }, [itensComPrecoBruto, clienteSelecionado, initialData]);

  const subtotalPedido = useMemo(() => {
    const totalBrutoPadrao = itensComPrecoFinal
      .filter((item) => item.tipoItem === "PADRAO" || item.tipoItem === "CONGELADA")
      .reduce(
      (acc, item) => acc + Number(item.precoUnit || 0) * Number(item.quantidade || 0),
      0
    );
    const totalBrutoPersonalizadas = itensComPrecoFinal
      .filter((item) => item.tipoItem === "PERSONALIZADA")
      .reduce(
      (acc, item) => acc + Number(item.precoUnit || 0) * Number(item.quantidade || 0),
      0
    );
    const totalAdicionaisPersonalizadas = itensComPrecoFinal
      .filter((item) => item.tipoItem === "PERSONALIZADA")
      .reduce(
        (acc, item) => acc + getAdicionaisUnitarios(item) * Number(item.quantidade || 0),
        0,
      );
    const totalBrutoSalgados = itensComPrecoFinal
      .filter((item) => item.tipoItem === "SALGADO")
      .reduce(
        (acc, item) => acc + Number(item.precoUnit || 0) * Number(item.quantidade || 0),
        0
      );

    const totalMarmitas = itensComPrecoFinal
      .filter((item) => item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA" || item.tipoItem === "CONGELADA")
      .reduce((acc, it) => acc + it.quantidade, 0);

    // Desconto por volume total
    const regrasVolume = regras
      .filter((r) => r.tipo === "VOLUME_TOTAL" && totalMarmitas >= Number(r.limite))
      .sort((a, b) => Number(b.limite) - Number(a.limite));

    if (regrasVolume.length > 0) {
      const pct = Number(regrasVolume[0].preco);
      const baseComDesconto = Math.max(0, totalBrutoPersonalizadas - totalAdicionaisPersonalizadas);
      return arredondarParaCentavos(
        totalBrutoPadrao + baseComDesconto * (1 - pct / 100) + totalAdicionaisPersonalizadas + totalBrutoSalgados,
      );
    }

    return totalBrutoPadrao + totalBrutoPersonalizadas + totalBrutoSalgados;
  }, [itensComPrecoFinal, regras]);

  const resumoPedidos = useMemo(() => {
    const grupos = Object.values(
      itensComPrecoFinal.reduce((acc, item) => {
        const key = item.groupId || item.id;
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
      }, {} as Record<string, typeof itensComPrecoFinal>)
    );

    const totalBasePersonalizadas = itensComPrecoFinal
      .filter((item) => item.tipoItem === "PERSONALIZADA")
      .reduce(
        (acc, item) =>
          acc + Math.max(0, Number(item.precoUnit || 0) - getAdicionaisUnitarios(item)) * Number(item.quantidade || 0),
        0,
      );

    const totalMarmitasResumo = itensComPrecoFinal
      .filter((item) => item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA" || item.tipoItem === "CONGELADA")
      .reduce((acc, item) => acc + Number(item.quantidade || 0), 0);

    const regraVolume = regras
      .filter((r) => r.tipo === "VOLUME_TOTAL" && totalMarmitasResumo >= Number(r.limite))
      .sort((a, b) => Number(b.limite) - Number(a.limite))[0];

    const descontoVolume = regraVolume ? totalBasePersonalizadas * (Number(regraVolume.preco) / 100) : 0;

    return grupos.map((grupo, index) => {
      const subtotalMarmitas = grupo
        .filter((item) => item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA" || item.tipoItem === "CONGELADA")
        .reduce((acc, item) => acc + Number(item.precoUnit || 0) * Number(item.quantidade || 0), 0);
      const basePersonalizadasGrupo = grupo
        .filter((item) => item.tipoItem === "PERSONALIZADA")
        .reduce(
          (acc, item) =>
            acc + Math.max(0, Number(item.precoUnit || 0) - getAdicionaisUnitarios(item)) * Number(item.quantidade || 0),
          0,
        );
      const subtotalSalgados = grupo
        .filter((item) => item.tipoItem === "SALGADO")
        .reduce((acc, item) => acc + Number(item.precoUnit || 0) * Number(item.quantidade || 0), 0);
      const descontoGrupo =
        totalBasePersonalizadas > 0 ? descontoVolume * (basePersonalizadasGrupo / totalBasePersonalizadas) : 0;
      const itemReferencia = grupo[0];
      const detalhesAlteracoes = grupo.flatMap((item) => {
        const quantidade = Math.max(1, Number(item.quantidade || 1));
        const valorAdicional = currency(2 * quantidade);
        const marmita = `${quantidade}x ${getNomeItem(item)}`;
        const detalhes: string[] = [];

        if (item.tipoItem === "PERSONALIZADA") {
          const calculo = detalharPrecoPersonalizada(item);
          const partes = [
            `${calculo.criterioBase}: R$ ${currency(calculo.precoBase)}`,
            calculo.ajusteIngredientes !== 0
              ? `ajuste por ${calculo.tiposCount} ingrediente${calculo.tiposCount === 1 ? "" : "s"}: ${calculo.ajusteIngredientes > 0 ? "+ " : "- "}R$ ${currency(Math.abs(calculo.ajusteIngredientes))}`
              : null,
            calculo.adicionais > 0 ? `adicionais: + R$ ${currency(calculo.adicionais)}` : null,
          ].filter(Boolean);
          detalhes.push(
            `${marmita} (${calculo.totalGramas}g): ${partes.join("; ")} = R$ ${currency(calculo.precoUnitario)}/un. × ${quantidade} = R$ ${currency(calculo.precoUnitario * quantidade)}`,
          );
        }

        if (item.trocaCarboId || item.trocaCarboNome) {
          detalhes.push(
            `${marmita}: carboidrato${item.carboNome ? ` ${item.carboNome}` : ""} → ${item.trocaCarboNome || "substituição escolhida"} (+ R$ ${valorAdicional})`,
          );
        }
        if (item.trocaProteinaId || item.trocaProteinaNome) {
          detalhes.push(
            `${marmita}: proteína${item.proteinaNome ? ` ${item.proteinaNome}` : ""} → ${item.trocaProteinaNome || "substituição escolhida"} (+ R$ ${valorAdicional})`,
          );
        }
        if (!item.zerarLegume && (item.trocaLegumeId || item.trocaLegumeNome)) {
          detalhes.push(
            `${marmita}: legume${item.legumeNome ? ` ${item.legumeNome}` : ""} → ${item.trocaLegumeNome || "substituição escolhida"} (+ R$ ${valorAdicional})`,
          );
        }
        if (item.zerarLegume) {
          detalhes.push(`${marmita}: sem legume`);
        }
        if (item.adicionarFeijao && item.tipoItem !== "PERSONALIZADA") {
          detalhes.push(`${marmita}: feijão adicional (+ R$ ${valorAdicional})`);
        }
        if (item.adicionarPure && item.tipoItem !== "PERSONALIZADA") {
          detalhes.push(`${marmita}: purê adicional (+ R$ ${valorAdicional})`);
        }
        if (item.adicionarLegumes && item.tipoItem !== "PERSONALIZADA") {
          detalhes.push(`${marmita}: legumes adicionais (+ R$ ${valorAdicional})`);
        }
        if (item.adicionarArroz) {
          detalhes.push(`${marmita}: arroz adicional (+ R$ ${valorAdicional})`);
        }

        return detalhes;
      });

      if (descontoGrupo > 0 && regraVolume) {
        detalhesAlteracoes.push(
          `Desconto por volume (${Number(regraVolume.preco)}%): - R$ ${currency(descontoGrupo)}`,
        );
      }

      return {
        id: itemReferencia?.groupId || itemReferencia?.id || String(index),
        label: `Pedido #${index + 1}`,
        nome: itemReferencia ? getDestinatarioItem(itemReferencia) : "-",
        subtotal: subtotalMarmitas - descontoGrupo + subtotalSalgados,
        incluirRateioEntrega: grupo.every((item) => item.incluirRateioEntrega !== false),
        detalhesAlteracoes,
      };
    });
  }, [itensComPrecoFinal, regras, clienteSelecionado]);
  const possuiPedidoSemVoucher = isVoucherForma(formaPagamento) &&
    resumoPedidos.some((pedido) => !voucherGruposPedido.includes(String(pedido.id)));

  const valorTaxaEntregaResumo =
    ehEntrega && incluirTaxaEntrega && !abaterTaxaEntregaPlano ? Number(valorTaxa || 0) : 0;
  const valorAdicionaisVoucherResumo = itensComPrecoFinal
    .filter((item) => item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA")
    .reduce(
      (total, item) => total + getAdicionaisUnitarios(item) * Math.max(1, Number(item.quantidade || 1)),
      0,
    );
  const quantidadeAdicionaisSelecionadosResumo = Math.round(valorAdicionaisVoucherResumo / 2);
  const quantidadeAdicionaisCobertosResumo = Math.min(
    quantidadeAdicionaisSelecionadosResumo,
    saldoAdicionaisPlano,
  );
  const valorAdicionaisCobertosResumo = quantidadeAdicionaisCobertosResumo * 2;
  const itemCobertoPeloVoucherResumo = (item: NovoPedidoItem) =>
    voucherGruposPedido.length === 0 || voucherGruposPedido.includes(String(item.groupId || item.id));
  const valorAdicionaisVoucherSelecionadosResumo = itensComPrecoFinal
    .filter((item) => itemCobertoPeloVoucherResumo(item) && (item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA"))
    .reduce(
      (total, item) => total + getAdicionaisUnitarios(item) * Math.max(1, Number(item.quantidade || 1)),
      0,
    );
  const valorDescontoVoucherResumo = isVoucherForma(formaPagamento)
    ? Math.max(
        0,
        resumoPedidos
          .filter((pedido) => voucherGruposPedido.length === 0 || voucherGruposPedido.includes(String(pedido.id)))
          .reduce((total, pedido) => total + Number(pedido.subtotal || 0), 0) -
          valorAdicionaisVoucherSelecionadosResumo,
      )
    : 0;
  const valorAntesDescontoManual = Math.max(
    0,
    subtotalPedido - valorDescontoVoucherResumo - valorAdicionaisCobertosResumo + valorTaxaEntregaResumo + valorPlanosNaoPagosResumo,
  );
  const valorDescontoManualAplicado = Math.min(
    Math.max(0, Number(valorDescontoManual || 0)),
    valorAntesDescontoManual,
  );
  const cupomSelecionado = useMemo(
    () => cupons.find((cupom) => String(cupom.id) === String(cupomSelecionadoId)) || null,
    [cupons, cupomSelecionadoId],
  );
  const valorBaseCupomResumo = Math.max(0, valorAntesDescontoManual - valorDescontoManualAplicado);
  const valorDescontoCupomResumo = cupomSelecionado
    ? Math.min(valorBaseCupomResumo, Math.floor(valorBaseCupomResumo * Math.max(0, Math.min(100, cupomSelecionado.percentual))) / 100)
    : 0;
  useEffect(() => {
    const mesmoCliente = String(initialData?.pedido?.clienteId ?? initialData?.clienteId ?? "") === String(clienteId);
    const creditoAnterior = mesmoCliente ? Number(initialData?.pedido?.valorCreditoAplicado ?? initialData?.valorCreditoAplicado ?? 0) : 0;
    setUsarCredito(creditoAnterior > 0);
    setSaldoCredito(creditoAnterior);
    if (!clienteId) return;
    const controller = new AbortController();
    void apiFetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api"}/clientes/${clienteId}`, { signal: controller.signal })
      .then(async response => { if (!response.ok) throw new Error("Falha ao consultar crédito"); return response.json(); })
      .then(cliente => { if (!controller.signal.aborted) setSaldoCredito(Number(cliente.saldoCredito || 0) + creditoAnterior); })
      .catch(() => { /* Saldo indisponível não pode ser aplicado. */ });
    return () => controller.abort();
  }, [clienteId]);
  const creditoAplicado = usarCredito ? Math.min(saldoCredito, Math.max(0, valorBaseCupomResumo - valorDescontoCupomResumo)) : 0;
  const valorTotalFinalResumo = Math.max(0, valorBaseCupomResumo - valorDescontoCupomResumo - creditoAplicado);
  const pedidoCobertoPeloVoucherResumo = (pedido: { id: string }) =>
    isVoucherForma(formaPagamento) && voucherGruposPedido.includes(String(pedido.id));
  const taxasPorPedidoResumo = ratearEntregaPorPedido(valorTaxaEntregaResumo, resumoPedidos.map((pedido) => ({
    id: String(pedido.id), incluirRateioEntrega: pedido.incluirRateioEntrega, voucher: pedidoCobertoPeloVoucherResumo(pedido),
  })));
  const getValorTaxaPedidoResumo = (pedido: { id: string }) => taxasPorPedidoResumo.get(String(pedido.id)) || 0;

  function resetForm() {
    setClienteId("");
    setTipo("NAO_DEFINIR");
    setData(getDefaultAgendamentoDate(feriados));
    setDataEntregaCongelada(getDefaultAgendamentoDate(feriados));
    setCongelarSubtipo("RETIRADA");
    setHorario({ inicio: "13:00", fim: "14:00" });
    setEndereco("");
    setObservacoesPedido("");
    setFormaPagamento("A_DEFINIR");
    setPrecisaTroco(false);
    setTrocoPara(0);
    setPagamentoJaRealizado(false);
    setUsarCredito(false);
    setDescontoManualOpen(false);
    setValorDescontoManual(0);
    setMotivoDescontoManual("");
    setFormaPagamentoTaxaVoucher("A_DEFINIR");
    setFormaPagamentoRestanteVoucher("A_DEFINIR");
    setVoucherCodigo("");
    setCupomSelecionadoId("");
    setCupomComboboxOpen(false);
    setVoucherGruposPedido([]);
    setGruposPlanoRemovidoManualmente([]);
    setDistanciaEntregaKm(null);
    setEnderecoSelecionadoId("");
    setAvisoPagamentoAutomatico("");
    setItens([]);
    setPedidosPublicosIds([]);
    setTaxaFixaCidade(false);
    setDadosClientePedidoImportado(null);
    setPlanosComprados([]);
    setConfirmacaoAplicarPlano(null);
    setIncluirTaxaEntrega(true);
    setAbaterTaxaEntregaPlano(false);
    resetFormItem();
  }

  function resetFormItem() {
    setUsarPlanoEscolhidoManualmente(false);
    setIncluirComplementoPersonalizada(true);
    setFormItem({
      id: "",
      tipoItem: "PADRAO",
      destinatarioNome: "",
      tamanhoId: "",
      tamanhoLabel: "",
      quantidade: 1,
      opcaoId: "",
      opcaoNome: "",
      salgadoId: "",
      salgadoNome: "",
      congeladaId: "",
      congeladaNome: "",
      carboId: "",
      carboNome: "",
      proteinaId: "",
      proteinaNome: "",
      legumeId: "",
      legumeNome: "",
      feijaoId: "",
      feijaoNome: "",
      complementoId: "",
      complementoNome: "",
      zerarLegume: false,
      adicionarFeijao: false,
      adicionarPure: false,
      adicionarLegumes: false,
      observacaoItem: "",
      precoUnit: 0,
      trocaCarboId: "",
      trocaCarboNome: "",

      trocaProteinaId: "",
      trocaProteinaNome: "",

      trocaLegumeId: "",
      trocaLegumeNome: "",
      usarPlano: false,
      carboGramas: 0,
      proteinaGramas: 0,
      legumeGramas: 0,
      feijaoGramas: 0,
      complementoGramas: 0,
    });
  }

  function resetFormItemPartial() {
    setIncluirComplementoPersonalizada(true);
    setFormItem((prev) => ({
      ...prev,
      id: "",
      quantidade: 1,
      opcaoId: "",
      opcaoNome: "",
      salgadoId: "",
      salgadoNome: "",
      carboId: "",
      carboNome: "",
      proteinaId: "",
      proteinaNome: "",
      legumeId: "",
      legumeNome: "",
      feijaoId: "",
      feijaoNome: "",
      complementoId: "",
      complementoNome: "",
      zerarLegume: false,
      adicionarFeijao: false,
      adicionarPure: false,
      adicionarLegumes: false,
      observacaoItem: "",
      precoUnit: 0,
      trocaCarboId: "",
      trocaCarboNome: "",
      trocaProteinaId: "",
      trocaProteinaNome: "",
      trocaLegumeId: "",
      trocaLegumeNome: "",
      carboGramas: 0,
      proteinaGramas: 0,
      legumeGramas: 0,
      feijaoGramas: 0,
      complementoGramas: 0,
    }));
  }

  function resetFormItemMantendoPesagens() {
    setFormItem((prev) => ({
      ...prev,
      id: "",
      quantidade: 1,
      opcaoId: "",
      opcaoNome: "",
      carboId: "",
      carboNome: "",
      proteinaId: "",
      proteinaNome: "",
      legumeId: "",
      legumeNome: "",
      feijaoId: "",
      feijaoNome: "",
      complementoId: "",
      complementoNome: "",
      adicionarFeijao: false,
      adicionarPure: false,
      adicionarLegumes: false,
      observacaoItem: "",
    }));
  }

  const totalGramasPersonalizada = useMemo(() => {
    if (formItem.tipoItem !== "PERSONALIZADA") return 0;

    return (
      Number(formItem.carboGramas || 0) +
      Number(formItem.proteinaGramas || 0) +
      Number(formItem.legumeGramas || 0) +
      Number(formItem.feijaoGramas || 0) +
      Number(formItem.complementoGramas || 0)
    );
  }, [
    formItem.tipoItem,
    formItem.carboGramas,
    formItem.proteinaGramas,
    formItem.legumeGramas,
    formItem.feijaoGramas,
    formItem.complementoGramas,
  ]);

  useEffect(() => {
    if (formItem.tipoItem !== "PERSONALIZADA") return;
    const finalPrice = calcularPrecoPersonalizada(formItem);

    setFormItem((prev) => {
      if (prev.precoUnit === finalPrice) return prev;
      return { ...prev, precoUnit: finalPrice };
    });
  }, [formItem.tipoItem, formItem.carboId, formItem.proteinaId, formItem.legumeId, formItem.feijaoId, formItem.complementoId, formItem.proteinaGramas, totalGramasPersonalizada, regras]);

  function abrirNovoPedido() {
    if (!clienteId) {
      toast.error("Cliente não selecionado", {
        description: "Selecione um cliente antes de adicionar um pedido.",
      });
      return;
    }
    if (checandoDuplicidade) {
      toast.info("Verificando agendamento do cliente", {
        description: "Aguarde a checagem do dia escolhido antes de adicionar pedidos.",
      });
      return;
    }
    if (agendamentoDuplicado && !initialData) {
      toast.warning(`Cliente já possui agendamento para o dia ${formatDateBR(data)}`, {
        description: "Para adicionar mais coisas, alterar o pedido existente.",
      });
      return;
    }

    setCurrentGroupId(uid());
    resetFormItem();
    setModalEscolhaPedidoOpen(true);
  }

  function abrirNovoItemNoGrupo(itemReferencia: NovoPedidoItem) {
    setCurrentGroupId(itemReferencia.groupId || itemReferencia.id);
    resetFormItem();
    setFormItem((prev) => ({
      ...prev,
      destinatarioNome: getDestinatarioItem(itemReferencia),
      tamanhoId: itemReferencia.tamanhoId || "",
      tamanhoLabel: itemReferencia.tamanhoLabel || "",
    }));
    setModalEscolhaPedidoOpen(true);
  }

  function abrirFormularioMarmita() {
    if (tipo === "NAO_DEFINIR") {
      toast.error("Defina o tipo do agendamento", {
        description: "Escolha entrega, retirada ou congelar antes de adicionar marmitas.",
      });
      return;
    }
    const referencia = itensDoGrupoAtual[0];
    const tamanhoHerdadoId = referencia?.tamanhoId || "";
    const tamanhoHerdadoLabel = referencia?.tamanhoLabel || "";
    const personalizadaHerdada = referencia?.tipoItem === "PERSONALIZADA";
    resetFormItem();
    setBuscaMarmita("");
    setFiltroCatalogo("TODAS");
    setCategoriaCatalogo("TODAS");
    setFormItem((prev) => ({
      ...prev,
      tipoItem: personalizadaHerdada ? "PERSONALIZADA" : "PADRAO",
      tamanhoId: personalizadaHerdada ? "" : tamanhoHerdadoId,
      tamanhoLabel: tamanhoHerdadoLabel,
      carboGramas: personalizadaHerdada ? Number(referencia?.carboGramas || 0) : 0,
      proteinaGramas: personalizadaHerdada ? Number(referencia?.proteinaGramas || 0) : 0,
      legumeGramas: personalizadaHerdada ? Number(referencia?.legumeGramas || 0) : 0,
      feijaoGramas: personalizadaHerdada ? Number(referencia?.feijaoGramas || 0) : 0,
      complementoGramas: personalizadaHerdada ? Number(referencia?.complementoGramas || 0) : 0,
      destinatarioNome: itensDoGrupoAtual[0]
        ? getDestinatarioItem(itensDoGrupoAtual[0])
        : clienteSelecionado?.nome || "",
    }));
    setModalEscolhaPedidoOpen(false);
    setModalNovoPedidoOpen(true);
  }

  function abrirFormularioSalgado() {
    resetFormItem();
    setQuantidadesSalgados(Object.fromEntries(salgados.map((salgado) => [salgado.id, 0])));
    setFormItem((prev) => ({
      ...prev,
      tipoItem: "SALGADO",
      destinatarioNome: itensDoGrupoAtual[0] ? getDestinatarioItem(itensDoGrupoAtual[0]) : "",
    }));
    setModalEscolhaPedidoOpen(false);
    setModalNovoPedidoOpen(true);
  }

  function adicionarSalgadosSelecionados() {
    const selecionados = salgados
      .map((salgado) => ({ salgado, quantidade: Math.max(0, Math.floor(Number(quantidadesSalgados[salgado.id] || 0))) }))
      .filter((item) => item.quantidade > 0);
    if (!selecionados.length) {
      toast.error("Informe a quantidade", { description: "Adicione ao menos um salgado para continuar." });
      return;
    }
    const groupId = currentGroupId || uid();
    const novos: NovoPedidoItem[] = selecionados.map(({ salgado, quantidade }) => ({
      ...formItem,
      id: uid(),
      groupId,
      tipoItem: "SALGADO",
      salgadoId: salgado.id,
      salgadoNome: salgado.nome,
      quantidade,
      opcaoId: "",
      opcaoNome: "",
      tamanhoId: "",
      tamanhoLabel: "Salgado",
      precoUnit: Number(salgado.preco || 0),
      usarPlano: false,
    }));
    setItens((atuais) => [...atuais, ...novos]);
    setModalNovoPedidoOpen(false);
    resetFormItem();
    setQuantidadesSalgados({});
    toast.success("Salgados adicionados", {
      description: novos.map((item) => `${item.quantidade}x ${item.salgadoNome}`).join(" · "),
    });
  }

  function adicionarCongeladasSelecionadas() {
    const selecionadas = congeladas
      .map((congelada) => ({
        congelada,
        quantidade: Math.max(0, Math.floor(Number(quantidadesCongeladas[congelada.id] || 0))),
      }))
      .filter((item) => item.quantidade > 0);
    if (!selecionadas.length) {
      toast.error("Informe a quantidade", { description: "Adicione ao menos uma congelada para continuar." });
      return;
    }
    const semEstoque = selecionadas.find(({ congelada, quantidade }) => quantidade > Number(congelada.quantidade || 0));
    if (semEstoque) {
      toast.error("Estoque insuficiente", {
        description: `${semEstoque.congelada.nome}: disponível ${semEstoque.congelada.quantidade}.`,
      });
      return;
    }
    const groupId = currentGroupId || uid();
    const novas: NovoPedidoItem[] = selecionadas.map(({ congelada, quantidade }) => {
      const tamanho = tamanhos.find((item) => Number.parseInt(item.nome, 10) === Number(congelada.tamanhoGramas));
      return {
        ...formItem,
        id: uid(),
        groupId,
        tipoItem: "CONGELADA",
        congeladaId: congelada.id,
        congeladaNome: congelada.nome,
        quantidade,
        opcaoId: "",
        opcaoNome: "",
        salgadoId: "",
        salgadoNome: "",
        tamanhoId: tamanho?.id || "",
        tamanhoLabel: `${congelada.tamanhoGramas}g`,
        precoUnit: tamanho ? getPrecoUnitPorQuantidade(tamanho, totalMarmitas || 1) : 0,
        usarPlano: !!formItem.usarPlano,
      };
    });
    setItens((atuais) => [...atuais, ...novas]);
    setModalNovoPedidoOpen(false);
    resetFormItem();
    setQuantidadesCongeladas({});
    toast.success("Congeladas adicionadas", {
      description: novas.map((item) => `${item.quantidade}x ${item.congeladaNome}`).join(" · "),
    });
  }

  function abrirFormularioCongelada() {
    resetFormItem();
    setFormItem((prev) => ({
      ...prev,
      tipoItem: "CONGELADA",
      destinatarioNome: itensDoGrupoAtual[0] ? getDestinatarioItem(itensDoGrupoAtual[0]) : "",
    }));
    setModalEscolhaPedidoOpen(false);
    setModalNovoPedidoOpen(true);
  }

  async function abrirModalPlano() {
    if (!clienteId) {
      toast.error("Cliente não selecionado", { description: "Selecione um cliente antes de vincular um plano." });
      return;
    }
    if (agendamentoDuplicado && !initialData) {
      toast.warning(`Cliente já possui agendamento para o dia ${formatDateBR(data)}`, {
        description: "Para adicionar plano, altere o pedido existente.",
      });
      return;
    }
    if (ehEntrega && !clienteSelecionado?.enderecoPrincipal?.trim() && !endereco.trim()) {
      toast.error("Cliente sem endereço", { description: "Cadastre um endereço antes de adicionar plano com entrega." });
      return;
    }

    setModalEscolhaPedidoOpen(false);
    setModalPlanoOpen(true);
    setPlanoSelecionadoId("");
    setPlanoPago(false);
    setPlanoJaConsumido(false);
    setQuantidadeConsumidaPlano(0);
    setQuantidadesConsumidasPorItem({});
    setIncluirTaxaPlano(false);
    setQuantidadeTaxasPlano(0);
    setQuantidadeAdicionaisPlano(0);

    try {
      const planos = await listPlanos();
      setPlanosCatalogo(planos || []);
    } catch {
      setPlanosCatalogo([]);
    }
  }

  async function handleVincularPlanoCliente() {
    if (!clienteId) return;
    if (!planoSelecionado) {
      toast.error("Plano não selecionado", {
        description: "Escolha um plano cadastrado para vincular ao cliente.",
      });
      return;
    }

    const consumosItens = planoJaConsumido && planoSelecionado.itens?.length
      ? planoSelecionado.itens.map((item) => ({
          planoItemId: Number(item.id),
          quantidadeConsumida: Math.min(
            Number(item.unidades || 0),
            Math.max(0, Math.floor(Number(quantidadesConsumidasPorItem[Number(item.id)] || 0))),
          ),
        }))
      : undefined;
    const quantidadeConsumida = consumosItens
      ? consumosItens.reduce((total, item) => total + item.quantidadeConsumida, 0)
      : planoJaConsumido
        ? Math.min(unidadesPlanoSelecionado, Math.max(0, Math.floor(Number(quantidadeConsumidaPlano || 0))))
        : 0;
    let senhaAutorizacao: string | undefined;

    if (planoJaConsumido && quantidadeConsumida <= 0) {
      toast.error("Informe o consumo", {
        description: "Digite ao menos uma marmita consumida antes de continuar.",
      });
      return;
    }

    if (planoJaConsumido) {
      senhaAutorizacao = window.prompt("Informe a senha de administrador para cadastrar plano já consumido:") || "";
      if (!senhaAutorizacao.trim()) {
        toast.error("Senha obrigatória", {
          description: "Plano já consumido precisa de autorização.",
        });
        return;
      }
    }

    const vinculo = await vincularPlano(Number(clienteId), Number(planoSelecionado.id), planoPago, {
      quantidadeTaxasEntrega: quantidadeTaxasPlanoFinal,
      valorTaxaEntrega: quantidadeTaxasPlanoFinal > 0 ? valorTaxaPlanoUnitario : 0,
      quantidadeAdicionais: quantidadeAdicionaisPlanoFinal,
      quantidadeConsumida,
      consumosItens,
      senhaAutorizacao,
    });
    const novoVinculo = { ...vinculo, plano: planoSelecionado };

    if (clienteSelecionado) {
      clienteSelecionado.planos = [...(clienteSelecionado.planos || []), novoVinculo];
    }
    setPlanosComprados((prev) => [
      ...prev,
      {
        id: Number(vinculo.id),
        nome: planoSelecionado.nome || `Plano #${planoSelecionado.id}`,
        resumo: getPlanoCatalogoResumo(planoSelecionado),
        valorPlano: valorPlanoCliente,
        valorTaxas: valorTaxasPlanoTotal,
        valorTotal: valorTotalPlanoCliente,
        // Usa a resposta persistida pelo backend como fonte de verdade.
        pago: vinculo.pago === true,
        ...dadosTaxasCompraPlano(vinculo),
      },
    ]);

    const planosDisponiveisAtualizados = Array.from(new Map(
      [...planosVisiveisCliente, novoVinculo].map((plano: any) => [Number(plano.id), plano]),
    ).values()) as any[];
    const itensElegiveis = getItensElegiveisParaAplicarPlano(undefined, planosDisponiveisAtualizados);
    if (itensElegiveis.ids.length > 0) {
      setConfirmacaoAplicarPlano(itensElegiveis);
    } else if (itens.some((item) => item.tipoItem !== "SALGADO" && item.tipoItem !== "CONGELADA" && !item.usarPlano)) {
      toast.warning("Plano vinculado, mas as marmitas não são compatíveis", {
        description: `O pedido está em outro tamanho/composição. Altere o tamanho do pedido para ${getPlanoCatalogoResumo(planoSelecionado)} para usar o saldo deste plano.`,
      });
    }

    setModalPlanoOpen(false);
    setPlanoSelecionadoId("");
    setPlanoPago(false);
    setPlanoJaConsumido(false);
    setQuantidadeConsumidaPlano(0);
    setQuantidadesConsumidasPorItem({});
    setIncluirTaxaPlano(false);
    setQuantidadeTaxasPlano(0);
  }

  function getResumoEscolhas(item: NovoPedidoItem) {
    if (item.tipoItem === "SALGADO") {
      return item.salgadoNome || "Salgado";
    }
    if (item.tipoItem === "CONGELADA") {
      return item.congeladaNome || "Congelada";
    }

    if (item.tipoItem === "PERSONALIZADA") {
      const partes = [
        item.carboNome ? `Carbo: ${item.carboNome} (${item.carboGramas || 0}g)` : null,
      item.proteinaNome ? `Proteína: ${item.proteinaNome} (${item.proteinaGramas || 0}g)` : null,
        !item.zerarLegume && item.legumeNome
          ? `Legume: ${item.legumeNome} (${item.legumeGramas || 0}g)`
          : null,
        item.adicionarFeijao && item.feijaoNome
          ? `Feijão: ${item.feijaoNome} (${item.feijaoGramas || 0}g)`
          : null,
        item.complementoNome ? `Complemento: ${item.complementoNome} (${item.complementoGramas || 0}g)` : null,
      ].filter(Boolean);

      return partes.join(" • ");
    }

    const formatTroca = (nome: string) => `${nome} (+ R$ 2,00 Troca)`;
    const extras = [
      item.opcaoNome || "Marmita padrão",
      item.trocaCarboNome ? `Troca carbo: ${formatTroca(item.trocaCarboNome)}` : null,
      item.trocaProteinaNome ? `Troca proteína: ${formatTroca(item.trocaProteinaNome)}` : null,
      !item.zerarLegume && item.trocaLegumeNome
        ? `Troca legume: ${formatTroca(item.trocaLegumeNome)}`
        : null,
      item.zerarLegume ? "Sem legume" : null,
      item.adicionarFeijao ? "Com feijão" : null,
      item.adicionarPure ? "Com purê" : null,
      item.adicionarLegumes ? "Com legumes adicionais" : null,
      item.adicionarArroz ? "Com arroz adicional" : null,
    ].filter(Boolean);

    return extras.join(" • ");
  }

  function contarTrocasItem(item: NovoPedidoItem) {
    return [
      item.trocaCarboId,
      item.trocaProteinaId,
      item.trocaLegumeId && !item.zerarLegume ? item.trocaLegumeId : "",
    ].filter(Boolean).length;
  }

  function getAdicionaisUnitarios(item: NovoPedidoItem) {
    const adicionalFeijao = item.tipoItem === "PADRAO" && item.adicionarFeijao ? 2 : 0;
    const adicionalPure = item.tipoItem === "PADRAO" && item.adicionarPure ? 2 : 0;
    const adicionalLegumes = item.tipoItem === "PADRAO" && item.adicionarLegumes ? 2 : 0;
    return contarTrocasItem(item) * 2 + adicionalFeijao + adicionalPure + adicionalLegumes + (item.adicionarArroz ? 2 : 0);
  }

  function calcularPrecoPersonalizada(item: NovoPedidoItem) {
    return detalharPrecoPersonalizada(item).precoUnitario;
  }

  function detalharPrecoPersonalizada(item: NovoPedidoItem) {
    const proteina = Number(item.proteinaGramas || 0);
    const total = getPesoPersonalizadoItem(item);
    const regrasProteina = regras.filter((r) => r.tipo === "PROTEINA").sort((a, b) => Number(a.limite) - Number(b.limite));
    const regrasTotal = regras.filter((r) => r.tipo === "PESO_TOTAL").sort((a, b) => Number(a.limite) - Number(b.limite));
    const precoFaixa = (faixas: typeof regrasProteina, valor: number) => {
      if (!faixas.length) return 0;
      return Number((faixas.find((r) => valor <= Number(r.limite)) || faixas[faixas.length - 1]).preco);
    };
    const tiposCount = [
      Number(item.carboGramas || 0) > 0,
      Number(item.proteinaGramas || 0) > 0,
      Number(item.legumeGramas || 0) > 0,
      Number(item.feijaoGramas || 0) > 0,
      Number(item.complementoGramas || 0) > 0,
    ].filter(Boolean).length;
    const regraAjuste = regras.find((r) => r.tipo === "QUANTIDADE_INGREDIENTES" && Number(r.limite) === tiposCount);
    const precoProteina = precoFaixa(regrasProteina, proteina);
    const precoPesoTotal = precoFaixa(regrasTotal, total);
    const precoBase = Math.max(precoProteina, precoPesoTotal);
    const ajusteIngredientes = Number(regraAjuste?.preco || 0);
    const adicionais = item.adicionarArroz ? 2 : 0;

    return {
      precoUnitario: precoBase + ajusteIngredientes + adicionais,
      precoBase,
      criterioBase: precoProteina > precoPesoTotal ? `faixa da proteína (${proteina}g)` : `faixa do peso total (${total}g)`,
      ajusteIngredientes,
      adicionais,
      tiposCount,
      totalGramas: total,
    };
  }

  function itemTemTroca(item: NovoPedidoItem) {
    return contarTrocasItem(item) > 0 || !!item.zerarLegume || !!item.adicionarFeijao || !!item.adicionarPure || !!item.adicionarLegumes || !!item.adicionarArroz;
  }

  function selecionarOpcaoPersonalizada(opcao: OpcaoCardapio) {
    const componente = (tipo: "CARBOIDRATO" | "PROTEINA" | "LEGUMES" | "FEIJAO" | "COMPLEMENTO") =>
      opcao.preparos?.find((preparo) => preparo.tipo === tipo);
    const carbo = componente("CARBOIDRATO");
    const proteina = componente("PROTEINA");
    const legume = componente("LEGUMES");
    const feijao = componente("FEIJAO");
    const complemento = componente("COMPLEMENTO");
    const defaults = defaultsPersonalizada();
    setIncluirComplementoPersonalizada(true);

    setFormItem((prev) => ({
      ...prev,
      opcaoId: opcao.id,
      opcaoNome: opcao.nome,
      carboId: carbo?.preparoId || "",
      carboNome: carbo?.nome || "",
      proteinaId: proteina?.preparoId || "",
      proteinaNome: proteina?.nome || "",
      legumeId: defaults.legumeId || legume?.preparoId || "",
      legumeNome: defaults.legumeNome || legume?.nome || "",
      feijaoId: defaults.feijaoId || feijao?.preparoId || "",
      feijaoNome: defaults.feijaoNome || feijao?.nome || "",
      legumeGramas: prev.legumeGramas || 0,
      feijaoGramas: prev.feijaoGramas || 0,
      complementoId: complemento?.preparoId || "",
      complementoNome: complemento?.nome || "",
      adicionarFeijao: false,
      adicionarPure: false,
    }));
  }

  function editarItem(item: NovoPedidoItem) {
    const itemNormalizado: NovoPedidoItem = {
      ...item,
      id: String(item.id || uid()),
      groupId: String(item.groupId || item.id || ""),
      tipoItem: item.tipoItem === "PERSONALIZADA"
        ? "PERSONALIZADA"
        : item.tipoItem === "SALGADO"
          ? "SALGADO"
          : item.tipoItem === "CONGELADA"
            ? "CONGELADA"
            : "PADRAO",
      destinatarioNome: String(item.destinatarioNome || clienteSelecionado?.nome || ""),
      tamanhoId: String(item.tamanhoId || ""),
      tamanhoLabel: String(item.tamanhoLabel || ""),
      quantidade: Math.max(1, Number(item.quantidade || 1)),
      opcaoId: String(item.opcaoId || ""),
      opcaoNome: String(item.opcaoNome || ""),
      salgadoId: String(item.salgadoId || ""),
      salgadoNome: String(item.salgadoNome || ""),
      congeladaId: String(item.congeladaId || ""),
      congeladaNome: String(item.congeladaNome || ""),
      carboId: String(item.carboId || ""),
      carboNome: String(item.carboNome || ""),
      proteinaId: String(item.proteinaId || ""),
      proteinaNome: String(item.proteinaNome || ""),
      legumeId: String(item.legumeId || ""),
      legumeNome: String(item.legumeNome || ""),
      feijaoId: String(item.feijaoId || ""),
      feijaoNome: String(item.feijaoNome || ""),
      complementoId: String(item.complementoId || ""),
      complementoNome: String(item.complementoNome || ""),
      trocaCarboId: String(item.trocaCarboId || ""),
      trocaCarboNome: String(item.trocaCarboNome || ""),
      trocaProteinaId: String(item.trocaProteinaId || ""),
      trocaProteinaNome: String(item.trocaProteinaNome || ""),
      trocaLegumeId: String(item.trocaLegumeId || ""),
      trocaLegumeNome: String(item.trocaLegumeNome || ""),
      carboGramas: Math.max(0, Number(item.carboGramas || 0)),
      proteinaGramas: Math.max(0, Number(item.proteinaGramas || 0)),
      legumeGramas: Math.max(0, Number(item.legumeGramas || 0)),
      feijaoGramas: Math.max(0, Number(item.feijaoGramas || 0)),
      complementoGramas: Math.max(0, Number(item.complementoGramas || 0)),
      precoUnit: Math.max(0, Number(item.precoUnit || 0)),
      observacaoItem: String(item.observacaoItem || ""),
      zerarLegume: !!item.zerarLegume,
      adicionarFeijao: !!item.adicionarFeijao || Number(item.feijaoGramas || 0) > 0,
      adicionarPure: !!item.adicionarPure,
      adicionarLegumes: !!item.adicionarLegumes,
      adicionarArroz: !!item.adicionarArroz,
      usarPlano: !!item.usarPlano,
    };
    setUsarPlanoEscolhidoManualmente(true);
    setIncluirComplementoPersonalizada(
      !!itemNormalizado.complementoId || Number(itemNormalizado.complementoGramas || 0) > 0,
    );
    setFormItem(itemNormalizado);
    setCurrentGroupId(itemNormalizado.groupId || "");
    setBuscaMarmita("");
    setFiltroCatalogo("PEDIDO");
    setCategoriaCatalogo("TODAS");
    setModalNovoPedidoOpen(true);
  }

  function alterarTamanhoDoPedido(groupId: string, tamanhoId: string) {
    const tamanho = tamanhos.find((item) => String(item.id) === String(tamanhoId));
    if (!tamanho) return;

    const itensPadraoDoGrupo = itens.filter(
      (item) => (item.groupId || item.id) === groupId && item.tipoItem === "PADRAO",
    );
    if (!itensPadraoDoGrupo.length) return;

    const quantidadeTotal = itensPadraoDoGrupo.reduce(
      (total, item) => total + Number(item.quantidade || 0),
      0,
    );
    const referenciaNovoTamanho: NovoPedidoItem = {
      ...itensPadraoDoGrupo[0],
      tamanhoId: tamanho.id,
      tamanhoLabel: tamanho.nome,
      quantidade: quantidadeTotal,
      usarPlano: true,
    };
    const chaveNovoTamanho = getPlanoConsumoKey(referenciaNovoTamanho);
    const itensOriginais = (initialData?.itens || initialData?.pedido?.itens || []) as NovoPedidoItem[];
    const consumoOriginalMesmoTamanho = initialData
      ? itensOriginais
          .filter((item) => item.usarPlano && getPlanoConsumoKey(item) === chaveNovoTamanho)
          .reduce((total, item) => total + Number(item.quantidade || 0), 0)
      : 0;
    const reservadoForaDoGrupo = itens
      .filter((item) => (item.groupId || item.id) !== groupId && item.usarPlano && getPlanoConsumoKey(item) === chaveNovoTamanho)
      .reduce((total, item) => total + Number(item.quantidade || 0), 0);
    const saldoDisponivel = getSaldoPlanoParaItem(referenciaNovoTamanho) + consumoOriginalMesmoTamanho - reservadoForaDoGrupo;
    const usarPlanoNoGrupo = saldoDisponivel >= quantidadeTotal;

    setItens((atuais) => atuais.map((item) => {
      if ((item.groupId || item.id) !== groupId || item.tipoItem !== "PADRAO") return item;
      return {
        ...item,
        tamanhoId: tamanho.id,
        tamanhoLabel: tamanho.nome,
        usarPlano: usarPlanoNoGrupo,
      };
    }));

    toast.success("Tamanho do pedido atualizado", {
      description: `${quantidadeTotal} marmita${quantidadeTotal === 1 ? "" : "s"} alterada${quantidadeTotal === 1 ? "" : "s"} para ${tamanho.nome}${usarPlanoNoGrupo ? " usando o plano" : ""}.`,
    });
  }

  function getNomeItem(item: NovoPedidoItem) {
    if (item.tipoItem === "SALGADO") return item.salgadoNome || "Salgado";
    if (item.tipoItem === "CONGELADA") return item.congeladaNome || "Congelada";
    if (item.tipoItem === "PERSONALIZADA") return item.opcaoNome ? `${item.opcaoNome} (Personalizada)` : "Personalizada";
    return item.opcaoNome || "Marmita padrão";
  }

  function getDestinatarioItem(item: NovoPedidoItem) {
    return (item.destinatarioNome || "").trim() || clienteSelecionado?.nome || "-";
  }

  function getDetalheListaItem(item: NovoPedidoItem) {
    if (item.tipoItem === "PERSONALIZADA") return getResumoEscolhas(item);
    if (item.tipoItem === "SALGADO") return "";
    if (item.tipoItem === "CONGELADA") return "Abate do estoque de congeladas";

    const formatTroca = (nome: string) => `${nome} (+ R$ 2,00 Troca)`;
    return [
      item.trocaCarboNome ? `Troca carbo: ${formatTroca(item.trocaCarboNome)}` : null,
      item.trocaProteinaNome ? `Troca proteína: ${formatTroca(item.trocaProteinaNome)}` : null,
      !item.zerarLegume && item.trocaLegumeNome
        ? `Troca legume: ${formatTroca(item.trocaLegumeNome)}`
        : null,
      item.zerarLegume ? "Sem legume" : null,
      item.adicionarFeijao ? "Com feijão" : null,
      item.adicionarPure ? "Com purê" : null,
      item.adicionarLegumes ? "Com legumes adicionais" : null,
      item.adicionarArroz ? "Com arroz adicional" : null,
    ].filter(Boolean).join(" • ");
  }

  function renderIngredientePersonalizada({
    label,
    items,
    idKey,
    nomeKey,
    gramasKey,
    optional = false,
  }: {
    label: string;
    items: Array<{ id: string; nome: string }>;
    idKey: keyof NovoPedidoItem;
    nomeKey: keyof NovoPedidoItem;
    gramasKey: keyof NovoPedidoItem;
    optional?: boolean;
  }) {
    const selectedId = String(formItem[idKey] || "");
    const selectedName = String(formItem[nomeKey] || "");
    const clearSelection = () => {
      setFormItem((prev) => ({
        ...prev,
        [idKey]: "",
        [nomeKey]: "",
        [gramasKey]: 0,
        ...(idKey === "feijaoId" ? { adicionarFeijao: false } : {}),
      }));
    };

    return (
      <div className="grid grid-cols-[minmax(0,1fr)_120px] gap-3">
        <div className="space-y-2">
          <Label>{label}</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                className="h-11 w-full justify-between bg-white text-left font-normal"
              >
                <span className={cn("truncate", !selectedName && "text-muted-foreground")}>
                  {selectedName || `Buscar ${label.toLowerCase()}`}
                </span>
                <Search className="ml-2 h-4 w-4 shrink-0 text-muted-foreground" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[320px] p-0" align="start">
              <Command>
                <CommandInput placeholder={`Pesquisar ${label.toLowerCase()}...`} />
                <CommandList>
                  <CommandEmpty>Nenhum ingrediente encontrado.</CommandEmpty>
                  <CommandGroup>
                    {optional && (
                      <CommandItem value={`nenhum-${label}`} onSelect={clearSelection}>
                        Nenhum
                      </CommandItem>
                    )}
                    {items.map((item) => (
                      <CommandItem
                        key={item.id}
                        value={item.nome}
                        onSelect={() => {
                          setFormItem((prev) => ({
                            ...prev,
                            [idKey]: item.id,
                            [nomeKey]: item.nome,
                            ...(idKey === "feijaoId" ? { adicionarFeijao: true } : {}),
                          }));
                        }}
                      >
                        <Check className={cn("mr-2 h-4 w-4", selectedId === item.id ? "opacity-100" : "opacity-0")} />
                        {item.nome}
                      </CommandItem>
                    ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-2">
          <Label>Gramas</Label>
          <Input
            type="number"
            min={0}
            step="1"
            value={Number(formItem[gramasKey] || 0)}
            onChange={(e) =>
              setFormItem((prev) => ({
                ...prev,
                [gramasKey]: Number(e.target.value || 0),
                ...(idKey === "feijaoId"
                  ? { adicionarFeijao: Number(e.target.value || 0) > 0 || !!prev.feijaoId }
                  : {}),
              }))
            }
            placeholder="0"
            disabled={!selectedId}
          />
        </div>
      </div>
    );
  }

  function getCategoriasPersonalizadaPendentes(item: NovoPedidoItem) {
    const categorias = [
      { nome: "carboidrato", gramas: item.carboGramas, ingredienteId: item.carboId },
      { nome: "proteína", gramas: item.proteinaGramas, ingredienteId: item.proteinaId },
      { nome: "legumes", gramas: item.legumeGramas, ingredienteId: item.legumeId },
      { nome: "feijão", gramas: item.feijaoGramas, ingredienteId: item.feijaoId },
      { nome: "complemento", gramas: item.complementoGramas, ingredienteId: item.complementoId },
    ];
    return categorias
      .filter((categoria) => Number(categoria.gramas || 0) > 0 && !categoria.ingredienteId)
      .map((categoria) => categoria.nome);
  }

  function addPedidoNaLista(fechar = true, options?: { manterPesagens?: boolean }) {
    if (fechar && formItem.tipoItem === "PADRAO" && !formItem.opcaoId) {
      setModalNovoPedidoOpen(false);
      resetFormItem();
      return;
    }

    if (formItem.tipoItem !== "SALGADO" && formItem.tipoItem !== "CONGELADA" && !formItem.destinatarioNome.trim()) {
      toast.error("Nome não informado", { description: "Informe o nome para a etiqueta antes de adicionar a marmita." });
      return;
    }

    if (formItem.tipoItem === "PADRAO" && !formItem.tamanhoId) {
      toast.error("Tamanho não selecionado", { description: "Selecione um tamanho para continuar." })
      return;
    }

    const tamanho = tamanhos.find((t) => t.id === formItem.tamanhoId);
    const salgado = salgados.find((s) => s.id === formItem.salgadoId);
    const congelada = congeladas.find((c) => c.id === formItem.congeladaId);
    const isEdit = !!formItem.id;

    if (formItem.tipoItem === "SALGADO") {
      if (!salgado) {
        toast.error("Salgado não selecionado", { description: "Selecione um salgado antes de adicionar." });
        return;
      }

      const novo: NovoPedidoItem = {
        ...formItem,
        id: isEdit ? formItem.id : uid(),
        groupId: currentGroupId,
        salgadoId: salgado.id,
        salgadoNome: salgado.nome,
        opcaoId: "",
        opcaoNome: "",
        tamanhoId: "",
        tamanhoLabel: "Salgado",
        precoUnit: Number(salgado.preco || 0),
        usarPlano: false,
      };

      if (isEdit) {
        setItens((prev) => prev.map((it) => (it.id === formItem.id ? novo : it)));
      } else {
        setItens((prev) => [...prev, novo]);
      }

      toast.success(isEdit ? "Salgado atualizado" : "Salgado adicionado", {
        description: `${novo.quantidade}x ${novo.salgadoNome}`,
      });

      if (fechar) {
        setModalNovoPedidoOpen(false);
        resetFormItem();
      } else {
        if (options?.manterPesagens) resetFormItemMantendoPesagens();
        else resetFormItemPartial();
        setFormItem((prev) => ({ ...prev, tipoItem: "SALGADO" }));
      }
      return;
    }

    if (formItem.tipoItem === "CONGELADA") {
      if (!congelada) {
        toast.error("Congelada não selecionada", { description: "Selecione uma marmita congelada antes de adicionar." });
        return;
      }
      const quantidadeAtualNoPedido = isEdit
        ? Number(itens.find((item) => item.id === formItem.id && item.congeladaId === congelada.id)?.quantidade || 0)
        : 0;
      const estoqueDisponivel = Number(congelada.quantidade || 0) + quantidadeAtualNoPedido;
      if (Number(formItem.quantidade || 0) > estoqueDisponivel) {
        toast.error("Estoque insuficiente", { description: `Disponível em estoque: ${estoqueDisponivel}.` });
        return;
      }

      const novo: NovoPedidoItem = {
        ...formItem,
        id: isEdit ? formItem.id : uid(),
        groupId: currentGroupId,
        congeladaId: congelada.id,
        congeladaNome: congelada.nome,
        opcaoId: "",
        opcaoNome: "",
        salgadoId: "",
        salgadoNome: "",
        tamanhoId: tamanhos.find((item) => Number.parseInt(item.nome, 10) === Number(congelada.tamanhoGramas))?.id || "",
        tamanhoLabel: `${congelada.tamanhoGramas}g`,
        precoUnit: (() => {
          const tamanhoCongelada = tamanhos.find((item) => Number.parseInt(item.nome, 10) === Number(congelada.tamanhoGramas));
          return tamanhoCongelada ? getPrecoUnitPorQuantidade(tamanhoCongelada, totalMarmitas || 1) : 0;
        })(),
        usarPlano: !!formItem.usarPlano,
      };

      if (isEdit) {
        setItens((prev) => prev.map((it) => (it.id === formItem.id ? novo : it)));
      } else {
        setItens((prev) => [...prev, novo]);
      }

      toast.success(isEdit ? "Congelada atualizada" : "Congelada adicionada", {
        description: `${novo.quantidade}x ${novo.congeladaNome} - ${novo.tamanhoLabel}`,
      });

      if (fechar) {
        setModalNovoPedidoOpen(false);
        resetFormItem();
      } else {
        resetFormItemPartial();
        setFormItem((prev) => ({ ...prev, tipoItem: "CONGELADA" }));
      }
      return;
    }

    if (formItem.tipoItem === "PADRAO") {
      if (!tamanho) {
        toast.error("Tamanho inválido", { description: "Selecione um tamanho válido antes de continuar." })
        return;
      }
      if (!formItem.opcaoId) {
        toast.error("Opção não selecionada", { description: "Selecione a opção do cardápio antes de adicionar." })
        return;
      }

      let precoUnit = Number(
        getPrecoUnitPorQuantidade(tamanho, totalMarmitas + (isEdit ? 0 : formItem.quantidade))
      );

      precoUnit += getAdicionaisUnitarios(formItem);

      const novo: NovoPedidoItem = {
        ...formItem,
        id: isEdit ? formItem.id : uid(),
        groupId: itens.find((item) =>
          (item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA") &&
          ((item.tamanhoId && item.tamanhoId === formItem.tamanhoId) || item.tamanhoLabel === tamanho.nome)
        )?.groupId || currentGroupId,
        tamanhoLabel: tamanho.nome,
        precoUnit,
      };

      if (!canUsePlanoForItem(novo)) {
        toast.error("Plano não encontrado", {
          description: "O cliente não tem um plano compatível com este tamanho.",
        });
        return;
      }

      if (isEdit) {
        setItens((prev) => prev.map((it) => (it.id === formItem.id ? novo : it)));
      } else {
        setItens((prev) => [...prev, novo]);
      }

      toast.success(isEdit ? "Item atualizado" : "Item adicionado ao pedido", {
        description: `${novo.quantidade}x ${novo.tamanhoLabel} — ${novo.opcaoNome || "Marmita padrão"}${novo.usarPlano ? " (Plano)" : ""}`,
      });

      if (fechar) {
        setModalNovoPedidoOpen(false);
        resetFormItem();
      } else {
        if (options?.manterPesagens) resetFormItemMantendoPesagens();
        else resetFormItemPartial();
      }
      return;
    }

    if (formItem.tipoItem === "PERSONALIZADA") {
      if (!formItem.opcaoId) {
        toast.error("Marmita não selecionada", { description: "Escolha uma marmita do cardápio antes de informar as gramaturas." });
        return;
      }
      if (totalGramasPersonalizada <= 0) {
        toast.error("Peso não informado", { description: "Informe a gramagem dos ingredientes da sua personalizada." })
        return;
      }
      const categoriasPendentes = getCategoriasPersonalizadaPendentes(formItem);
      if (categoriasPendentes.length > 0) {
        toast.error("Ingredientes obrigatórios não selecionados", {
          description: `Selecione: ${categoriasPendentes.join(", ")}. A gramagem dessas categorias é maior que zero.`,
        });
        return;
      }

      const novo: NovoPedidoItem = {
        ...formItem,
        id: isEdit ? formItem.id : uid(),
        groupId: itens.find((item) =>
          (item.tipoItem === "PADRAO" || item.tipoItem === "PERSONALIZADA") &&
          item.tamanhoLabel === `${totalGramasPersonalizada}g`
        )?.groupId || currentGroupId,
        // Tenta encontrar um ID de tamanho que combine com a gramagem da personalizada
        tamanhoId: tamanhos.find(t => parseInt(t.nome) === totalGramasPersonalizada)?.id || "",
        tamanhoLabel: `${totalGramasPersonalizada}g`,
        precoUnit: Number(formItem.precoUnit || 0),
      };

      if (!canUsePlanoForItem(novo)) {
        toast.error("Plano não encontrado", {
          description: "O cliente não tem um plano compatível com este tamanho.",
        });
        return;
      }

      if (isEdit) {
        setItens((prev) => prev.map((it) => (it.id === formItem.id ? novo : it)));
      } else {
        setItens((prev) => [...prev, novo]);
      }

      toast.success(isEdit ? "Item personalizado atualizado" : "Item personalizado adicionado", {
        description: `${novo.quantidade}x ${novo.tamanhoLabel} — Personalizada`,
      });

      if (fechar) {
        setModalNovoPedidoOpen(false);
        resetFormItem();
      } else {
        if (options?.manterPesagens) resetFormItemMantendoPesagens();
        else resetFormItemPartial();
      }
    }
  }

  function removeItem(id: string) {
    setItens((prev) => prev.filter((item) => item.id !== id));
  }

  function changeItemQty(id: string, delta: number) {
    const atual = itens.find((item) => item.id === id);
    if (!atual) return;
    const quantidade = Math.max(1, Number(atual.quantidade || 1) + delta);
    const nextItem = { ...atual, quantidade };
    if (delta > 0 && !canUsePlanoForItem(nextItem)) {
      toast.error("Plano não encontrado", {
        description: "O cliente não tem um plano compatível com este tamanho.",
      });
      return;
    }
    setItens((prev) => prev.map((item) => (item.id === id ? nextItem : item)));
    // Durante a edição, o modal mantém uma cópia do item. Ela precisa acompanhar
    // a lista para não restaurar a quantidade antiga ao clicar em Salvar.
    setFormItem((prev) =>
      prev.id === id ? { ...prev, quantidade } : prev,
    );
  }

  function setItemQty(id: string, quantidade: number) {
    const qtd = Math.max(1, Math.floor(Number(quantidade || 1)));
    const atual = itens.find((item) => item.id === id);
    if (!atual) return;
    const nextItem = { ...atual, quantidade: qtd };
    if (qtd > Number(atual.quantidade || 0) && !canUsePlanoForItem(nextItem)) {
      toast.error("Plano não encontrado", {
        description: "O cliente não tem saldo compatível para essa quantidade.",
      });
      return;
    }
    setItens((prev) => prev.map((item) => (item.id === id ? nextItem : item)));
    setFormItem((prev) => (prev.id === id ? { ...prev, quantidade: qtd } : prev));
  }

  function ajustarQuantidadeMarmitaCatalogo(opcao: OpcaoCardapio, delta: number) {
    const tamanho = tamanhos.find((item) => item.id === formItem.tamanhoId);
    if (!tamanho) {
      toast.error("Escolha o tamanho primeiro", {
        description: "O catálogo usa o tamanho selecionado para adicionar as marmitas.",
      });
      return;
    }

    if (!formItem.destinatarioNome.trim()) {
      toast.error("Informe o nome da etiqueta", {
        description: "Preencha o destinatário antes de montar o pedido.",
      });
      return;
    }

    const itemExistente = itens.find(
      (item) =>
        item.groupId === currentGroupId &&
        item.tipoItem === "PADRAO" &&
        item.opcaoId === opcao.id &&
        item.tamanhoId === formItem.tamanhoId &&
        !item.trocaCarboId &&
        !item.trocaProteinaId &&
        !item.trocaLegumeId &&
        !item.zerarLegume &&
        !item.adicionarFeijao &&
        !item.adicionarPure &&
        !item.adicionarLegumes,
    );

    if (itemExistente) {
      if (delta < 0 && Number(itemExistente.quantidade || 0) <= 1) {
        removeItem(itemExistente.id);
        return;
      }
      changeItemQty(itemExistente.id, delta);
      return;
    }

    if (delta < 0) return;

    const novo: NovoPedidoItem = {
      ...formItem,
      id: uid(),
      groupId: currentGroupId,
      tipoItem: "PADRAO",
      opcaoId: opcao.id,
      opcaoNome: opcao.nome,
      quantidade: 1,
      tamanhoLabel: tamanho.nome,
      precoUnit: getPrecoUnitPorQuantidade(tamanho, totalMarmitas + 1),
      observacaoItem: "",
      trocaCarboId: "",
      trocaCarboNome: "",
      trocaProteinaId: "",
      trocaProteinaNome: "",
      trocaLegumeId: "",
      trocaLegumeNome: "",
      zerarLegume: false,
      adicionarFeijao: false,
      adicionarPure: false,
    };

    if (!canUsePlanoForItem(novo)) {
      toast.error("Plano não encontrado", {
        description: "O cliente não tem saldo compatível com este tamanho.",
      });
      return;
    }

    setItens((prev) => [...prev, novo]);
  }

  function abrirTrocasParaOpcao(opcao: OpcaoCardapio) {
    const tamanho = tamanhos.find((item) => item.id === formItem.tamanhoId);
    if (!tamanho) {
      toast.error("Escolha o tamanho primeiro", {
        description: "Selecione o tamanho antes de configurar uma substituição.",
      });
      return;
    }

    const editandoMesmaOpcao =
      !!formItem.id &&
      formItem.tipoItem === "PADRAO" &&
      String(formItem.opcaoId || "") === String(opcao.id);

    setFormItem((prev) => ({
      ...prev,
      id: editandoMesmaOpcao ? prev.id : "",
      tipoItem: "PADRAO",
      opcaoId: opcao.id,
      opcaoNome: opcao.nome,
      quantidade: editandoMesmaOpcao ? prev.quantidade : 1,
      tamanhoLabel: tamanho.nome,
      trocaCarboId: editandoMesmaOpcao ? prev.trocaCarboId : "",
      trocaCarboNome: editandoMesmaOpcao ? prev.trocaCarboNome : "",
      trocaProteinaId: editandoMesmaOpcao ? prev.trocaProteinaId : "",
      trocaProteinaNome: editandoMesmaOpcao ? prev.trocaProteinaNome : "",
      trocaLegumeId: editandoMesmaOpcao ? prev.trocaLegumeId : "",
      trocaLegumeNome: editandoMesmaOpcao ? prev.trocaLegumeNome : "",
      zerarLegume: editandoMesmaOpcao ? prev.zerarLegume : false,
      adicionarFeijao: editandoMesmaOpcao ? prev.adicionarFeijao : false,
      adicionarPure: editandoMesmaOpcao ? prev.adicionarPure : false,
      adicionarLegumes: editandoMesmaOpcao ? prev.adicionarLegumes : false,
      adicionarArroz: editandoMesmaOpcao ? prev.adicionarArroz : false,
    }));
    setModalTrocasOpen(true);
  }

  function adicionarMarmitaComTrocas() {
    setModalTrocasOpen(false);
    addPedidoNaLista(false);
  }

  async function handleSubmit() {
    if (finalizandoAgendamentoRef.current) {
      return;
    }

    if (!clienteId) {
      toast.error("Cliente não selecionado", {
        description: "Selecione um cliente antes de finalizar o agendamento.",
      });
      return;
    }
    if (!data) {
      toast.error("Data não selecionada", {
        description: "Escolha a data do agendamento antes de finalizar.",
      });
      return;
    }
    if (!initialData && isPastLocalDay(data)) {
      toast.error("Data inválida", {
        description: "Não é possível finalizar agendamento para uma data anterior a hoje.",
      });
      return;
    }
    if (isFeriadoOperacional(data, feriados)) {
      toast.error("Data indisponível", {
        description: "Essa data está marcada como feriado operacional.",
      });
      return;
    }
    if (tipo === "CONGELAR" && isFeriadoOperacional(dataEntregaCongelada, feriados)) {
      toast.error("Data de entrega indisponível", {
        description: "A entrega da congelada não pode cair em feriado operacional.",
      });
      return;
    }
    if (agendamentoDuplicado && !initialData) {
      toast.error(`Cliente já possui agendamento para o dia ${formatDateBR(data)}`, {
        description: "Para adicionar mais coisas, alterar o pedido existente.",
      });
      return;
    }
    if (tipo === "NAO_DEFINIR" && itens.some((item) => item.tipoItem !== "SALGADO" && item.tipoItem !== "CONGELADA")) {
      toast.error("Defina o tipo do agendamento", {
        description: "Pedidos com marmitas precisam ser entrega, retirada ou congelar.",
      });
      return;
    }
    if (tipo === "CONGELAR" && !dataEntregaCongelada) {
      toast.error("Data de entrega obrigatória", {
        description: "Informe a data de entrega da congelada antes de finalizar.",
      });
      return;
    }
    if (tipo === "CONGELAR" && !congelarSubtipo) {
      toast.error("Tipo da congelada obrigatório", {
        description: "Informe se a congelada será entrega ou retirada.",
      });
      return;
    }
    if (ehEntrega && !endereco.trim()) {
      toast.error("Pedido marcado como entrega mas sem endereço", {
        description: "Cadastre ou selecione um endereço do cliente antes de finalizar.",
      });
      return;
    }
    if (itens.length === 0) {
      toast.error("Nenhum pedido adicionado", {
        description: planosComprados.length > 0
          ? "A compra do plano já foi vinculada, mas adicione uma marmita para criar o agendamento."
          : "Adicione pelo menos uma marmita ou item antes de finalizar.",
      });
      return;
    }

    const janelaEntrega = isSabado(data) ? { start: "09:30", end: "12:30" } : getJanelaEntregaPorDistancia(tipo === "ENTREGA" ? distanciaEntregaKm : null);
    if (tipo === "ENTREGA" && !rota19 && (
      toMin(horario.inicio) < toMin(janelaEntrega.start) ||
      toMin(horario.fim) > toMin(janelaEntrega.end) ||
      toMin(horario.fim) - toMin(horario.inicio) < 60
    )) {
      toast.error("Horário inválido", {
        description: `Selecione uma janela de pelo menos 1 hora entre ${janelaEntrega.start} e ${janelaEntrega.end}.`,
      });
      return;
    }

    const formaPagamentoPayload: FormaPagamento = formaPagamento;

    if (temCompraPlanoNoAgendamento && formaPagamentoPayload === "PLANO") {
      toast.error("Forma de pagamento inválida", {
        description: "Na adesão de plano, escolha PIX, cartão, dinheiro ou outra forma externa.",
      });
      return;
    }

    if (formaPagamentoPayload === "DINHEIRO" && precisaTroco && Number(trocoPara || 0) <= 0) {
      toast.error("Informe o valor para o troco");
      return;
    }

    if (formaPagamentoPayload === "PLANO" && !itens.some((it) => it.usarPlano)) {
      toast.error("Plano não selecionado", {
        description: "Forma de pagamento Plano precisa ter um plano vinculado ao pedido.",
      });
      return;
    }

    let senhaAutorizacao: string | undefined;
    if (formaPagamentoPayload === "TROCA" || formaPagamentoPayload === "BONIFICACAO") {
      senhaAutorizacao = window.prompt("Informe a senha de administrador para autorizar troca/bonificação:") || "";
      if (!senhaAutorizacao.trim()) {
        toast.error("Senha obrigatória", {
          description: "Troca e bonificação só podem ser finalizadas com autorização.",
        });
        return;
      }
    }

    if (isVoucherForma(formaPagamentoPayload) && !voucherCodigo.trim()) {
      toast.error("Voucher obrigatório", {
        description: "Digite o código do voucher para finalizar este agendamento.",
      });
      return;
    }
    if (isVoucherForma(formaPagamentoPayload) && voucherGruposPedido.length === 0) {
      toast.error("Pedido do voucher obrigatório", {
        description: "Marque qual Pedido # será coberto pelo voucher.",
      });
      return;
    }

    // Validação final de gramagem e ingredientes das personalizadas.
    const itemInvalido = itensComPrecoBruto.find(it => 
      it.tipoItem === "PERSONALIZADA" && 
      (Number(it.carboGramas || 0) + Number(it.proteinaGramas || 0) + Number(it.legumeGramas || 0) + Number(it.feijaoGramas || 0) + Number(it.complementoGramas || 0)) <= 0
    );

    if (itemInvalido) {
      toast.error("Erro na personalizada", {
        description: `A marmita personalizada "${itemInvalido.destinatarioNome || 'Sem nome'}" está com peso zerado. Por favor, edite-a e informe as gramas.`,
      });
      return;
    }
    const itemComCategoriaPendente = itensComPrecoBruto.find(
      (item) => item.tipoItem === "PERSONALIZADA" && getCategoriasPersonalizadaPendentes(item).length > 0,
    );
    if (itemComCategoriaPendente) {
      const categorias = getCategoriasPersonalizadaPendentes(itemComCategoriaPendente);
      toast.error("Personalizada incompleta", {
        description: `Edite a marmita de "${itemComCategoriaPendente.destinatarioNome || "Sem nome"}" e selecione: ${categorias.join(", ")}.`,
      });
      return;
    }

    if (valorTaxaEntregaResumo > 0 && taxasPorPedidoResumo.size === 0) {
      toast.error("Selecione ao menos um pedido para o rateio da entrega.");
      return;
    }
    const payload: any = {
      ...(initialData ? { enderecoOriginal: initialData.endereco ?? "" } : {}),
      orcamentoResumo: {
        clienteNome: clienteSelecionado?.nome || dadosClientePedidoImportado?.nome || "Cliente",
        subtotal: subtotalPedido,
        taxaEntrega: valorTaxaEntregaResumo,
        desconto: valorDescontoManualAplicado + valorDescontoVoucherResumo,
        cupom: cupomSelecionado ? `${cupomSelecionado.nome} (${cupomSelecionado.percentual}%)` : undefined,
        descontoCupom: valorDescontoCupomResumo,
        total: valorTotalFinalResumo,
        itens: itensComPrecoFinal.map((item) => ({
          quantidade: Number(item.quantidade || 0),
          nome: getNomeItem(item),
          detalhe: getDetalheListaItem(item),
          valor: Number(item.precoUnit || 0) * Number(item.quantidade || 0),
        })),
      },
      pedidosPublicosIds,
      planosCompradosIds: planosComprados.map((plano) => plano.id),
      ajustesTaxasPlano: planosComprados
        .filter((plano) => plano.quantidadeTaxas !== plano.quantidadeTaxasOriginal)
        .map((plano) => ({
          planoClienteId: plano.id,
          quantidadeAnterior: plano.quantidadeTaxasOriginal,
          quantidade: plano.quantidadeTaxas,
          valorUnitario: plano.valorTaxaUnitario,
        })),
      clienteId,
      tipo,
      data: data instanceof Date ? data.toISOString() : data,
      dataEntregaCongelada: tipo === "CONGELAR" && dataEntregaCongelada
        ? (dataEntregaCongelada instanceof Date ? dataEntregaCongelada.toISOString() : dataEntregaCongelada)
        : null,
      congelarSubtipo: tipo === "CONGELAR" ? congelarSubtipo : null,
      faixaHorario: tipo === "RETIRADA" ? horario.inicio : `${horario.inicio}-${rota19 ? HORARIO_ROTA_19.fim : horario.fim}`,
      endereco: ehEntrega ? endereco : "",
      entregaLatitude: ehEntrega && enderecoSelecionado?.latitude != null ? Number(enderecoSelecionado.latitude) : undefined,
      entregaLongitude: ehEntrega && enderecoSelecionado?.longitude != null ? Number(enderecoSelecionado.longitude) : undefined,
      observacoes: observacoesPedido,
      precisaTroco: formaPagamentoPayload === "DINHEIRO" && precisaTroco,
      trocoPara: formaPagamentoPayload === "DINHEIRO" && precisaTroco ? Number(trocoPara) : null,
      formaPagamento: formaPagamentoPayload,
      senhaAutorizacao,
      voucherCodigo: isVoucherForma(formaPagamentoPayload) ? voucherCodigo.trim() : undefined,
      cupomId: cupomSelecionadoId ? Number(cupomSelecionadoId) : null,
      formaPagamentoTaxaVoucher: isVoucherForma(formaPagamento) ? (formaPagamentoTaxaVoucher || "A_DEFINIR") : (formaPagamentoTaxaVoucher !== "A_DEFINIR" ? formaPagamentoTaxaVoucher : undefined),
      formaPagamentoRestanteVoucher: isVoucherForma(formaPagamento) ? (formaPagamentoRestanteVoucher || "A_DEFINIR") : undefined,
      voucherGruposPedido: isVoucherForma(formaPagamentoPayload) ? voucherGruposPedido : [],
      pagamentoJaRealizado: !usarCredito && formaPagamento === "LINK" ? pagamentoJaRealizado : false,
      usarCredito,
      valorDescontoManual: Math.max(0, Number(valorDescontoManual || 0)),
      motivoDescontoManual: motivoDescontoManual.trim(),
      cobrarTaxaEntrega: ehEntrega && incluirTaxaEntrega,
      abaterTaxaEntregaPlano: ehEntrega && incluirTaxaEntrega && abaterTaxaEntregaPlano,
      ...(ehEntrega && incluirTaxaEntrega && valorTaxa > 0 ? { valorTaxa } : {}),
      itens: itensComPrecoBruto.map(it => ({
         ...it,
         grupoPedido: it.groupId || it.id,
         incluirRateioEntrega: it.incluirRateioEntrega !== false,
         voucher: isVoucherForma(formaPagamentoPayload) && voucherGruposPedido.includes(String(it.groupId || it.id)),
         carboGramas: Number(it.carboGramas || 0),
         proteinaGramas: Number(it.proteinaGramas || 0),
         legumeGramas: Number(it.legumeGramas || 0),
         feijaoGramas: Number(it.feijaoGramas || 0),
         complementoGramas: Number(it.complementoGramas || 0),
         usarPlano: !!it.usarPlano
      })),
    };

    finalizandoAgendamentoRef.current = true;
    setFinalizandoAgendamento(true);
    try {
      await onSubmit?.(payload);
      onOpenChange(false);
      resetForm();
    } finally {
      finalizandoAgendamentoRef.current = false;
      setFinalizandoAgendamento(false);
    }
  }

  async function abrirImportacaoPedido() {
    setBuscaImportacao("");
    setNomesImportacao({});
    setImportarPedidoOpen(true);
    setCarregandoPedidosPendentes(true);
    try {
      const query = new URLSearchParams({ status: "PENDENTE" });
      const base = String(process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api").replace(/\/+$/, "");
      const res = await apiFetch(`${base}/pedidos-publicos?${query}`, { cache: "no-store" });
      const data = await res.json().catch(() => []);
      if (!res.ok) throw new Error(data?.message || "Erro ao carregar pedidos pendentes.");
      setPedidosPendentesCliente(data || []);
    } catch (e: any) {
      toast.error("Não foi possível carregar os pedidos", { description: e?.message });
      setPedidosPendentesCliente([]);
    } finally {
      setCarregandoPedidosPendentes(false);
    }
  }

  const pedidosPendentesFiltrados = useMemo(() => {
    const termos = normalizarBusca(buscaImportacao).split(/\s+/).filter(Boolean);
    if (!termos.length) return pedidosPendentesCliente;
    return pedidosPendentesCliente.filter((pedido) => {
      const texto = normalizarBusca([pedido.id, pedido.nome, pedido.telefone, pedido.tamanhoLabel].join(" "));
      return termos.every((termo) => texto.includes(termo));
    });
  }, [buscaImportacao, pedidosPendentesCliente]);

  function importarPedidoPublico(pedido: any) {
    const nomeImportado = String(nomesImportacao[Number(pedido.id)] ?? pedido.nome ?? clienteSelecionado?.nome ?? "").trim();
    if (!nomeImportado) {
      toast.error("Nome não informado", { description: "Informe o nome para a etiqueta antes de importar o pedido." });
      return;
    }
    const telefonePedido = normalizarTelefoneComparacao(pedido.telefone);
    const personalizada = pedido.itens?.personalizada || {};
    const customizado = String(pedido.tamanhoLabel).toUpperCase() === "PERSONALIZADO";
    const pesoPersonalizado = customizado
      ? Number(personalizada.carboGramas || 0) +
        Number(personalizada.proteinaGramas || 0) +
        Number(personalizada.feijaoGramas || 0) +
        Number(personalizada.legumeGramas || 0) +
        Number(personalizada.complementoGramas || 0)
      : 0;
    const tamanhoPersonalizado = customizado
      ? tamanhos.find((tamanho) => parseInt(tamanho.nome, 10) === pesoPersonalizado)
      : undefined;
    // Cada pedido importado representa um subpedido. Congeladas agrupam por
    // destinatario e tamanho para manter itens iguais na mesma ficha.
    const groupId = `pedido-publico:${pedido.id}:tamanho:${customizado ? pesoPersonalizado : pedido.tamanhoId || pedido.tamanhoLabel}`;
    const congeladasPedido = Array.isArray(pedido.itens?.congeladas) ? pedido.itens.congeladas : [];
    const importadosCongeladas: NovoPedidoItem[] = congeladasPedido
      .map((item: any) => {
          const congelada = congeladas.find((opcao) => String(opcao.id) === String(item.congeladaId));
          const tamanho = tamanhos.find((opcao) => Number.parseInt(opcao.nome, 10) === Number(item.tamanhoGramas || congelada?.tamanhoGramas));
          return {
            ...formItem,
            id: uid(),
            groupId: `pedido-publico:${pedido.id}:congeladas:${nomeImportado}:${Number(item.tamanhoGramas || congelada?.tamanhoGramas || 0)}`,
            tipoItem: "CONGELADA",
            destinatarioNome: nomeImportado,
            opcaoId: "",
            opcaoNome: "",
            salgadoId: "",
            salgadoNome: "",
            congeladaId: String(item.congeladaId || ""),
            congeladaNome: item.nome || congelada?.nome || "Congelada",
            tamanhoId: tamanho?.id || "",
            tamanhoLabel: `${Number(item.tamanhoGramas || congelada?.tamanhoGramas || 0)}g`,
            quantidade: Math.max(1, Number(item.quantidade || 1)),
            usarPlano: false,
          };
        });
    const importadosMarmitas: NovoPedidoItem[] = (pedido.itens?.escolhas || []).map((item: any) => {
      const opcao = opcoesPadrao.find((opcaoAtual) => String(opcaoAtual.id) === String(item.opcaoId));
      const componente = (tipo: "CARBOIDRATO" | "PROTEINA" | "LEGUMES" | "FEIJAO" | "COMPLEMENTO") =>
        opcao?.preparos?.find((preparo) => preparo.tipo === tipo);
      const carbo = componente("CARBOIDRATO");
      const proteina = componente("PROTEINA");
      const legume = componente("LEGUMES");
      const feijao = componente("FEIJAO");
      const complemento = componente("COMPLEMENTO");
      const defaults = defaultsPersonalizada();

      return {
        ...formItem,
        id: uid(),
        groupId,
        tipoItem: customizado ? "PERSONALIZADA" : "PADRAO",
        destinatarioNome: nomeImportado,
        congeladaId: "",
        congeladaNome: "",
        salgadoId: "",
        salgadoNome: "",
        tamanhoId: customizado ? tamanhoPersonalizado?.id || "" : pedido.tamanhoId ? String(pedido.tamanhoId) : "",
        tamanhoLabel: customizado && pesoPersonalizado > 0 ? `${pesoPersonalizado}g` : pedido.tamanhoLabel || "",
        quantidade: Math.max(1, Number(item.quantidade || 1)),
        opcaoId: String(item.opcaoId || ""),
        opcaoNome: item.nome || opcao?.nome || "",
        adicionarFeijao: !!item.adicionarFeijao,
        adicionarPure: !!item.adicionarPure,
        adicionarLegumes: !!item.adicionarLegumes,
        adicionarArroz: !!item.adicionarArroz,
        carboId: customizado ? carbo?.preparoId || "" : formItem.carboId,
        carboNome: customizado ? carbo?.nome || "" : formItem.carboNome,
        proteinaId: customizado ? proteina?.preparoId || "" : formItem.proteinaId,
        proteinaNome: customizado ? proteina?.nome || "" : formItem.proteinaNome,
        legumeId: customizado ? defaults.legumeId || legume?.preparoId || "" : formItem.legumeId,
        legumeNome: customizado ? defaults.legumeNome || legume?.nome || "" : formItem.legumeNome,
        feijaoId: customizado ? defaults.feijaoId || feijao?.preparoId || "" : formItem.feijaoId,
        feijaoNome: customizado ? defaults.feijaoNome || feijao?.nome || "" : formItem.feijaoNome,
        complementoId: customizado ? complemento?.preparoId || "" : formItem.complementoId,
        complementoNome: customizado ? complemento?.nome || "" : formItem.complementoNome,
        carboGramas: Number(personalizada.carboGramas || 0),
        proteinaGramas: Number(personalizada.proteinaGramas || 0),
        feijaoGramas: Number(personalizada.feijaoGramas || 0),
        legumeGramas: Number(personalizada.legumeGramas || 0),
        complementoGramas: Number(personalizada.complementoGramas || 0),
        usarPlano: false,
      };
        });
    let importadosSalgados: NovoPedidoItem[];
    try {
      importadosSalgados = ratearTotalBlackFriday(resolverSalgadosBlackFriday(pedido.itens?.blackFriday?.pacotes || [], salgados), Number(pedido.itens?.blackFriday?.total ?? 0))
        .map(({ salgado, quantidade, valor }) => ({
          ...formItem,
          id: uid(),
          groupId: grupoSalgadoBlackFriday(pedido.id, salgado.id),
          tipoItem: "SALGADO",
          destinatarioNome: nomeImportado,
          salgadoId: salgado.id,
          salgadoNome: salgado.nome,
          quantidade,
          opcaoId: "",
          opcaoNome: "",
          congeladaId: "",
          congeladaNome: "",
          tamanhoId: "",
          tamanhoLabel: "Salgado",
          precoUnit: valor / quantidade,
          usarPlano: false,
        }));
    } catch (erro) {
      toast.error("Não foi possível importar os salgados", { description: (erro as Error).message });
      return;
    }
    const importadosSalgadosNormais: NovoPedidoItem[] = (pedido.itens?.salgados || []).map((item: any) => ({
      ...formItem,
      id: uid(),
      groupId: `pedido-publico:${pedido.id}:salgados`,
      tipoItem: "SALGADO",
      destinatarioNome: nomeImportado,
      salgadoId: String(item.salgadoId),
      salgadoNome: item.nome || salgados.find((salgado) => String(salgado.id) === String(item.salgadoId))?.nome || "Salgado",
      quantidade: Number(item.quantidade),
      precoUnit: Number(item.preco || 0),
      opcaoId: "",
      opcaoNome: "",
      congeladaId: "",
      congeladaNome: "",
      tamanhoId: "",
      tamanhoLabel: "Salgado",
      usarPlano: false,
      incluirRateioEntrega: true,
      voucher: false,
      adicionarFeijao: false,
      adicionarPure: false,
      adicionarLegumes: false,
      adicionarArroz: false,
    }));
    const importados = [...importadosCongeladas, ...importadosMarmitas, ...importadosSalgados, ...importadosSalgadosNormais];
    setItens((prev) => [...prev, ...importados]);
    setItensImportadosAguardandoPlano(importados.map((item) => item.id));
    const itemSemCarboidratoComAdicao = importados.find((itemImportado) => {
      if (!itemImportado.adicionarArroz || !itemImportado.opcaoId) return false;
      const opcaoImportada = opcoesPadrao.find(
        (opcaoAtual) => String(opcaoAtual.id) === String(itemImportado.opcaoId),
      );
      return !opcaoImportada?.preparos?.some((preparo) => preparo.tipo === "CARBOIDRATO");
    });
    if (itemSemCarboidratoComAdicao) {
      setFormItem({
        ...itemSemCarboidratoComAdicao,
        trocaCarboId: "",
        trocaCarboNome: "",
      });
      setModalTrocasOpen(true);
      toast.info("Escolha o carboidrato", {
        description: "Essa opção não tem carboidrato. Informe qual deve ser adicionado.",
      });
    }
    setPedidosPublicosIds((prev) => Array.from(new Set([...prev, Number(pedido.id)])));
    setDadosClientePedidoImportado({ nome: String(pedido.nome || ""), telefone: String(pedido.telefone || "") });
    setPedidosPendentesCliente((prev) => prev.filter((item) => Number(item.id) !== Number(pedido.id)));
    if (!clienteId) {
      const clientesPeloTelefone = clientes.filter(
        (cliente) =>
          !!telefonePedido &&
          normalizarTelefoneComparacao(cliente.telefone) === telefonePedido,
      );
      // Pedidos publicos antigos podem estar ligados a um cadastro duplicado do
      // cliente. Nesse caso, prioriza o cadastro do mesmo telefone que possui o
      // plano ativo, para que o saldo correto apareca no novo agendamento.
      const clienteComPlano = clientesPeloTelefone.find(
        (cliente) => Array.isArray(cliente.planos) && cliente.planos.length > 0,
      );
      const clienteVinculadoAoPedido = clientesPeloTelefone.find(
        (cliente) => String(cliente.id) === String(pedido.cliente?.id || ""),
      );
      const clienteEncontradoId =
        clienteComPlano?.id ||
        clienteVinculadoAoPedido?.id ||
        clientesPeloTelefone[0]?.id ||
        pedido.cliente?.id;
      if (clienteEncontradoId) setClienteId(String(clienteEncontradoId));
    }
    setObservacoesPedido((prev) => [prev, pedido.observacoes].filter(Boolean).join("\n"));
    toast.success("Pedido importado", { description: `${importados.length} item(ns) adicionados ao agendamento.` });
  }

  const podeAdicionarPlano =
    !!clienteSelecionado &&
    !(agendamentoDuplicado && !initialData) &&
    (!ehEntrega || !!clienteSelecionado.enderecoPrincipal?.trim() || !!endereco.trim());

  const opcaoBaseTrocas = opcoesPadrao.find(
    (opcao) => String(opcao.id) === String(formItem.opcaoId || ""),
  );
  const opcaoTemComponente = (tipoComponente: "CARBOIDRATO" | "LEGUMES") =>
    !!opcaoBaseTrocas?.preparos?.some((preparo) => preparo.tipo === tipoComponente);
  const opcaoSemCarboidrato = !!formItem.opcaoId && !opcaoTemComponente("CARBOIDRATO");
  const opcaoSemLegumes = !!formItem.opcaoId && !opcaoTemComponente("LEGUMES");

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          onOpenChange(v);
          if (!v) resetForm();
        }}
      >
        <DialogContent className="max-w-7xl max-h-[92vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="font-serif text-3xl text-primary flex items-center gap-3">
              <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center p-2 shadow-lg shadow-primary/20">
                {/* Ícone simplificado que remete ao logo */}
                <div className="w-full h-full border-2 border-white/50 rounded-lg relative overflow-hidden">
                  <div className="absolute top-0 left-0 w-1/2 h-1/2 bg-white/20"></div>
                  <div className="absolute bottom-0 right-0 w-1/2 h-1/2 border-l border-t border-white/30"></div>
                </div>
              </div>
              {initialData ? "Editar Agendamento" : "Novo Agendamento"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-hidden pr-1">
            <div className="grid grid-cols-1 xl:grid-cols-[320px_minmax(0,1fr)_320px] gap-4 h-full">
              {/* CLIENTE */}
              <div className="overflow-y-auto pr-1 max-h-[calc(92vh-180px)]">
                <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="font-serif text-xl flex items-center gap-2">
                    <User className="h-5 w-5 text-secondary" />
                    Cliente
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2 flex flex-col">
                    <Label>Cliente</Label>
                    <div className="grid grid-cols-[minmax(0,1fr)_40px] gap-2">
                      <Popover open={comboboxOpen} onOpenChange={setComboboxOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            role="combobox"
                            aria-expanded={comboboxOpen}
                            className="w-full justify-between"
                          >
                            <span className="truncate">
                              {clienteId
                                ? clientes.find((c) => c.id === clienteId)?.nome
                                : "Selecione o cliente"}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="p-0" style={{ width: 'var(--radix-popover-trigger-width)' }} align="start">
                          <Command filter={(value, search) => {
                            const query = search.toLowerCase();
                            const client = clientes.find(c => c.id === value);
                            if (!client) return 0;
                            const name = client.nome.toLowerCase();
                            const phone = client.telefone?.replace(/\D/g, '') || "";
                            const rawPhoneSearch = query.replace(/\D/g, '');
                            if (name.includes(query) || (rawPhoneSearch && phone.includes(rawPhoneSearch))) {
                              return 1;
                            }
                            return 0;
                          }}>
                            <CommandInput placeholder="Pesquisar por nome ou telefone..." />
                            <CommandEmpty>Nenhum cliente encontrado.</CommandEmpty>
                            <CommandList>
                              <CommandGroup>
                                {clientes.map((cliente) => (
                                  <CommandItem
                                    key={cliente.id}
                                    value={cliente.id}
                                    onSelect={(currentValue) => {
                                      const nextClienteId = currentValue === clienteId ? "" : currentValue;
                                      setClienteId(nextClienteId);
                                      setEnderecoSelecionadoId("");
                                      if (!nextClienteId) {
                                        setEndereco("");
                                      } else if (!initialData) {
                                        const clienteEscolhido = clientes.find((item) => item.id === nextClienteId);
                                        const possuiEndereco =
                                          !!clienteEscolhido?.enderecoPrincipal?.trim() ||
                                          !!clienteEscolhido?.enderecos?.length;
                                        if (tipo === "NAO_DEFINIR" && possuiEndereco) {
                                          alterarModalidade("ENTREGA");
                                        } else if ((tipo === "NAO_DEFINIR" || tipo === "ENTREGA") && !possuiEndereco) {
                                          alterarModalidade("RETIRADA");
                                          setEndereco("");
                                        }
                                      }
                                      setComboboxOpen(false);
                                    }}
                                  >
                                    <Check
                                      className={cn(
                                        "mr-2 h-4 w-4 shrink-0",
                                        clienteId === cliente.id ? "opacity-100" : "opacity-0"
                                      )}
                                    />
                                    <div className="flex flex-col truncate">
                                      <span className="truncate">{cliente.nome}</span>
                                      {cliente.telefone && (
                                        <span className="text-xs text-muted-foreground">{cliente.telefone}</span>
                                      )}
                                    </div>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        className="h-10 w-10"
                        onClick={() => setClienteDialogOpen(true)}
                        disabled={savingCliente || (clienteSelecionado ? !onUpdateCliente : !onCreateCliente)}
                        title={clienteSelecionado ? "Editar cliente" : "Cadastrar cliente"}
                      >
                        {clienteSelecionado ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        <span className="sr-only">{clienteSelecionado ? "Editar cliente" : "Cadastrar cliente"}</span>
                      </Button>
                    </div>
                    <Button
                        type="button"
                        className="mt-2 w-full bg-blue-600 text-white hover:bg-blue-700"
                        onClick={() => void abrirImportacaoPedido()}
                      >
                        <Package className="mr-2 h-4 w-4" />
                        {pedidosPublicosIds.length
                          ? "Importar mais pedidos"
                          : "Importar pedidos"}
                      </Button>
                  </div>

                  {checandoDuplicidade && clienteId && data && !initialData && (
                    <div className="rounded-lg border border-dashed border-border/60 bg-muted/20 px-3 py-2 text-xs text-muted-foreground">
                      Verificando agendamento do cliente para {formatDateBR(data)}...
                    </div>
                  )}

                  {agendamentoDuplicado && !initialData && (
                    <div className="rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs text-orange-800">
                      <div className="font-bold">Cliente já possui agendamento para {formatDateBR(data)}.</div>
                      <div>Para adicionar mais coisas, altere o pedido existente.</div>
                    </div>
                  )}

                  <div className="rounded-lg border p-3 space-y-2 text-sm">
                    <div>
                      <span className="font-medium">Nome:</span>{" "}
                      {clienteSelecionado?.nome || "-"}
                    </div>
                    <div>
                      <span className="font-medium">Telefone:</span>{" "}
                      {clienteSelecionado?.telefone || "-"}
                    </div>
                    <div>
                      <span className="font-medium">Endereço padrão:</span>{" "}
                      {clienteSelecionado?.enderecoPrincipal || "-"}
                    </div>
                    
                    {clienteSelecionado && (
                      <div className="pt-2 border-t mt-2 flex flex-col gap-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium">Plano Ativo:</span>{" "}
                            {planosVisiveisCliente.length > 0 ? (
                              <Badge className="bg-green-500 hover:bg-green-600">Sim</Badge>
                            ) : (
                              <Badge variant="outline">Não</Badge>
                            )}
                          </div>
                          <Link href={`/historico-pedidos?search=${encodeURIComponent(clienteSelecionado.nome)}`} target="_blank">
                            <Button size="sm" variant="outline">
                              Ver Histórico
                            </Button>
                          </Link>
                        </div>
                        {planosVisiveisCliente.length > 0 && (
                          <div className="flex flex-col gap-1 mt-1">
                            {saldoAdicionaisPlano > 0 && (
                              <div className="text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-1 rounded border border-blue-100">
                                {saldoAdicionaisPlano} {saldoAdicionaisPlano === 1 ? "adicional disponível" : "adicionais disponíveis"} no plano
                              </div>
                            )}
                            {planosVisiveisCliente.map((plano: any) => {
                              const statusPlano = plano.pago === true ? "PAGO" : "NÃO PAGO";
                              const dataCriacao = plano.createdAt ? formatDateBR(plano.createdAt) : null;
                              if (plano.itens?.length) {
                                return (
                                  <div key={plano.id} className="rounded border border-gray-100 px-2 py-1.5">
                                    <div className="mb-1 flex items-start justify-between gap-2">
                                      <div className="flex flex-col min-w-0">
                                        <span className="text-[10px] font-bold text-foreground truncate">{plano.plano?.nome || `Plano #${plano.id}`}</span>
                                        {dataCriacao && (
                                          <span className="text-[9px] font-medium text-slate-500">
                                            Adquirido em {dataCriacao}
                                          </span>
                                        )}
                                      </div>
                                      <Badge variant="outline" className={plano.pago === true ? "border-green-200 text-green-700 shrink-0 text-[9px]" : "border-amber-300 text-amber-700 shrink-0 text-[9px]"}>{statusPlano}</Badge>
                                    </div>
                                    {plano.itens.map((saldo: any) => {
                                  const planoItem = saldo.planoItem || {};
                                  const peso = planoItem.tamanho?.pesagemGramas || planoItem.pesoPersonalizadoGramas;
                                  const label = planoItem.pesoPersonalizadoGramas
                                    ? getPlanoPersonalizadoLabel(planoItem)
                                    : peso
                                      ? `${peso}g`
                                      : "Tamanho desconhecido";
                                  const isInUse = itens.some((it) => {
                                    if (!it.usarPlano) return false;
                                    if (it.tipoItem === "PERSONALIZADA") {
                                      return planoItemCombinaComPersonalizada(planoItem, it);
                                    }
                                    return Number(it.tamanhoId) === Number(planoItem.tamanhoId);
                                  });

                                  return (
                                    <div key={`${plano.id}-${saldo.id}`} className={`text-xs font-medium ${isInUse ? "text-green-600 bg-green-50 px-1 rounded-sm border border-green-100" : "text-muted-foreground"}`}>
                                      {saldo.saldoUnidades} marmitas - {label}
                                    </div>
                                  );
                                    })}
                                  </div>
                                );
                              }
                              const peso = plano.tamanho?.pesagemGramas || plano.plano?.tamanho?.pesagemGramas;
                              const pTamanhoId = plano.plano?.tamanhoId || plano.tamanhoId;
                              const isInUse = itens.some(it => it.usarPlano && Number(it.tamanhoId) === Number(pTamanhoId));
                              
                              return (
                                <div key={plano.id} className={`rounded border px-2 py-1.5 text-xs font-medium ${isInUse ? "text-green-600 bg-green-50 border-green-100" : "text-muted-foreground border-gray-100"}`}>
                                  <div className="mb-1 flex items-start justify-between gap-2">
                                    <div className="flex flex-col min-w-0">
                                      <span className="text-[10px] font-bold text-foreground truncate">{plano.plano?.nome || `Plano #${plano.id}`}</span>
                                      {dataCriacao && (
                                        <span className="text-[9px] font-medium text-slate-500">
                                          Adquirido em {dataCriacao}
                                        </span>
                                      )}
                                    </div>
                                    <Badge variant="outline" className={plano.pago === true ? "border-green-200 text-green-700 shrink-0 text-[9px]" : "border-amber-300 text-amber-700 shrink-0 text-[9px]"}>{statusPlano}</Badge>
                                  </div>
                                  <div>{plano.saldoUnidades} marmitas{peso ? ` - ${peso}g` : ""}</div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                        
                        {(() => {
                           const itensComPlano = itens.filter(it => it.usarPlano);
                           if (itensComPlano.length === 0) return null;
                           
                           return (
                             <div className="mt-3 p-3 bg-blue-50/50 border border-blue-100 rounded-lg space-y-1">
                                <div className="text-[10px] font-bold text-blue-800 uppercase tracking-tight">Consumo do Plano</div>
                                {(() => {
                                   const porPlano: Record<string, { item: NovoPedidoItem; quantidade: number }> = {};
                                   itensComPlano.forEach(it => {
                                      const key = getPlanoConsumoKey(it);
                                      porPlano[key] = porPlano[key] || { item: it, quantidade: 0 };
                                      porPlano[key].quantidade += Number(it.quantidade);
                                   });
                                   
                                   return Object.entries(porPlano).map(([key, grupo]) => {
                                      const qtdTotal = grupo.quantidade;
                                      const saldo = getSaldoPlanoParaItem(grupo.item);
                                      const abatido = Math.min(qtdTotal, saldo);
                                      const novoPlano = Math.max(0, qtdTotal - abatido);
                                      
                                      return (
                                         <div key={key} className="border-b border-blue-100/50 last:border-0 pb-1 last:pb-0 mb-1">
                                            <div className="text-[10px] font-semibold text-blue-600 mb-1">{getPlanoConsumoLabel(grupo.item)}</div>
                                            <div className="text-sm flex justify-between">
                                               <span className="text-muted-foreground">Abatido:</span>
                                               <span className="font-bold">{abatido} un.</span>
                                            </div>
                                            {novoPlano > 0 && (
                                               <div className="text-xs flex justify-between text-orange-700">
                                                  <span>Novo plano não pago:</span>
                                                  <span className="font-bold">{novoPlano} un.</span>
                                               </div>
                                            )}
                                            {novoPlano > 0 && (
                                               <div className="text-[9px] text-orange-600 italic mt-0.5">Será renovado automaticamente</div>
                                            )}
                                         </div>
                                      );
                                   });
                                })()}
                             </div>
                           );
                        })()}
                      </div>
                    )}
                  </div>
                </CardContent>
                </Card>
              </div>

              {/* LISTA CENTRAL */}
              <div className="overflow-y-auto pr-1 max-h-[calc(92vh-180px)]">
                <Card className="min-w-0">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 gap-4">
                  <div>
                    <CardTitle className="font-serif text-xl flex items-center gap-2">
                      <Plus className="h-5 w-5 text-secondary" />
                      Pedidos
                    </CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Cada linha representa um subpedido/marmita adicionada.
                    </p>
                  </div>

                  <Button
                    onClick={abrirNovoPedido}
                    disabled={!clienteId || checandoDuplicidade || (!!agendamentoDuplicado && !initialData)}
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Novo pedido
                  </Button>
                </CardHeader>

                <CardContent className="p-0">
                  {itensComPrecoFinal.length === 0 && planosComprados.length === 0 ? (
                    <div className="p-12 text-center text-sm text-muted-foreground border-b border-dashed">
                      Nenhum item adicionado à lista.
                    </div>
                  ) : (
                    <div className="divide-y divide-border/40">
                      {Object.values(
                        itensComPrecoFinal.reduce((acc, item) => {
                          const key = item.groupId || item.id;
                          if (!acc[key]) acc[key] = [];
                          acc[key].push(item);
                          return acc;
                        }, {} as Record<string, typeof itensComPrecoFinal>)
                      ).map((grupo, gIdx) => {
                        const totalMarmitasG = grupo.reduce((sum, i) => sum + Number(i.quantidade || 0), 0);
                        // Usa a mesma fonte do resumo lateral, inclusive rateio do desconto por volume.
                        const subtotalG = Number(resumoPedidos[gIdx]?.subtotal || 0);
                        const itemReferencia = grupo[0];
                        const groupId = itemReferencia.groupId || itemReferencia.id;
                        const itensPadraoGrupo = grupo.filter((item) => item.tipoItem === "PADRAO");
                        const tamanhosPadraoGrupo = Array.from(new Set(itensPadraoGrupo.map((item) => String(item.tamanhoId || ""))));
                        const tamanhoPadraoGrupo = tamanhosPadraoGrupo.length === 1 ? tamanhosPadraoGrupo[0] : "";
                        const nomePedido = getDestinatarioItem(itemReferencia);
                        const tamanhoPedido =
                          itemReferencia.tipoItem === "SALGADO"
                            ? "Salgado"
                            : itemReferencia.tamanhoLabel || "Tamanho não definido";
                        const grupoUsaPlano = grupo.some((item) => item.usarPlano);
                        const grupoVoucherSelecionado = voucherGruposPedido.includes(groupId);
                        
                        return (
                          <div key={groupId} className="bg-background">
                            {/* Cabeçalho do Grupo - Estilo Minimalista */}
                            <div className="bg-muted/30 px-4 py-3 flex flex-col gap-1 border-b border-border/10 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-primary/70">Pedido #{gIdx + 1}</span>
                                  <Badge variant="outline" className="text-[9px] h-3.5 px-1 bg-white/50">{totalMarmitasG} un.</Badge>
                                  {grupoUsaPlano && (
                                    <>
                                      <Badge className="h-4 text-[9px] bg-green-600 hover:bg-green-700 border-none font-bold">PLANO</Badge>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="h-6 rounded-full border-red-200 px-2 text-[10px] font-bold text-red-700 hover:bg-red-50"
                                        onClick={(event) => {
                                          event.stopPropagation();
                                          const ids = new Set(grupo.map((item) => item.id));
                                          setItens((atuais) => atuais.map((item) => ids.has(item.id) ? { ...item, usarPlano: false } : item));
                                          if (formaPagamento === "PLANO") setFormaPagamento("A_DEFINIR");
                                          toast.success("Plano removido deste pedido", {
                                            description: "As marmitas voltarão a ser cobradas normalmente e o saldo utilizado será devolvido ao salvar.",
                                          });
                                        }}
                                      >
                                        Desutilizar plano
                                      </Button>
                                    </>
                                  )}
                                  {ehEntrega && (
                                    <label className="flex cursor-pointer items-center gap-2 rounded-full border px-2 py-1 text-xs" onClick={(event) => event.stopPropagation()}>
                                      <Checkbox
                                        checked={grupo.every((item) => item.incluirRateioEntrega !== false)}
                                        onCheckedChange={(checked) => setItens((atuais) => atuais.map((item) =>
                                          String(item.groupId || item.id) === String(groupId)
                                            ? { ...item, incluirRateioEntrega: checked === true } : item,
                                        ))}
                                      />
                                      Incluir no rateio da entrega
                                    </label>
                                  )}
                                  {isVoucherForma(formaPagamento) && (
                                    <label
                                      className="flex h-6 cursor-pointer items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 text-[10px] font-bold text-blue-800"
                                      onClick={(event) => event.stopPropagation()}
                                    >
                                      <Checkbox
                                        checked={grupoVoucherSelecionado}
                                        onCheckedChange={(checked) => {
                                          setVoucherGruposPedido((atuais) => {
                                            const set = new Set(atuais);
                                            if (checked) set.add(groupId);
                                            else set.delete(groupId);
                                            return Array.from(set);
                                          });
                                          if (checked) {
                                            setItens((atuais) => atuais.map((item) =>
                                              String(item.groupId || item.id) === groupId
                                                ? { ...item, usarPlano: false }
                                                : item,
                                            ));
                                          }
                                        }}
                                      />
                                      Voucher
                                    </label>
                                  )}
                                </div>
                                <div className="mt-1 flex items-center gap-2 min-w-0 flex-wrap">
                                  <span className="text-sm font-bold text-foreground truncate">{nomePedido}</span>
                                  <Badge variant="secondary" className="text-[10px] h-5 px-2 font-medium uppercase tracking-tighter">
                                    {tamanhoPedido}
                                  </Badge>
                                </div>
                              </div>
                              <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto sm:justify-end">
                                {itensPadraoGrupo.length > 0 && (
                                  <div className="min-w-[150px] space-y-1" onClick={(event) => event.stopPropagation()}>
                                    <Label className="block text-[9px] font-black uppercase tracking-widest text-primary/60">
                                      Tamanho do pedido
                                    </Label>
                                    <Select
                                      value={tamanhoPadraoGrupo}
                                      onValueChange={(value) => alterarTamanhoDoPedido(groupId, value)}
                                    >
                                      <SelectTrigger className="h-8 rounded-full bg-white text-xs">
                                        <SelectValue placeholder="Escolher tamanho" />
                                      </SelectTrigger>
                                      <SelectContent>
                                        {tamanhos.map((tamanho) => (
                                          <SelectItem key={tamanho.id} value={tamanho.id}>
                                            {tamanho.nome}
                                          </SelectItem>
                                        ))}
                                      </SelectContent>
                                    </Select>
                                  </div>
                                )}
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  className="h-8 rounded-full px-3 text-xs"
                                  onClick={() => abrirNovoItemNoGrupo(itemReferencia)}
                                >
                                  <Plus className="mr-1 h-3.5 w-3.5" />
                                  Adicionar aqui
                                </Button>
                                <div className="text-left sm:text-right">
                                  <div className="text-[9px] font-black uppercase tracking-widest text-primary/60">Subtotal</div>
                                  <div className="text-sm font-extrabold text-primary">R$ {currency(subtotalG)}</div>
                                </div>
                              </div>
                            </div>

                            <div className="divide-y divide-border/30">
                              {grupo.map((item, iIdx) => {
                                const detalhe = getDetalheListaItem(item);
                                return (
                                  <div
                                    key={item.id}
                                    className="group relative flex items-start gap-4 p-4 hover:bg-muted/20 transition-colors cursor-pointer"
                                    onClick={() => editarItem(item)}
                                  >
                                    <div className="flex-1 min-w-0 space-y-1">
                                      <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-bold text-sm">
                                          {item.quantidade}x
                                        </span>
                                        <span className="font-bold text-sm truncate">
                                          {getNomeItem(item)}
                                        </span>
                                        {item.tipoItem === "SALGADO" && (
                                          <Badge variant="outline" className="h-4 text-[9px] border-slate-200 bg-slate-50 text-slate-600 font-bold">SALGADO</Badge>
                                        )}
                                        {item.tipoItem === "CONGELADA" && (
                                          <Badge variant="outline" className="h-4 text-[9px] border-sky-200 bg-sky-50 text-sky-700 font-bold">CONGELADA</Badge>
                                        )}
                                      </div>

                                      {detalhe ? (
                                        <div className="text-[11px] text-muted-foreground leading-relaxed italic">
                                          {detalhe}
                                        </div>
                                      ) : null}

                                    {item.observacaoItem?.trim() ? (
                                      <div className="text-[11px] bg-orange-50 text-orange-700 px-2 py-0.5 rounded border border-orange-100 w-fit mt-1">
                                        <span className="font-bold uppercase text-[9px]">Obs:</span> {item.observacaoItem}
                                      </div>
                                    ) : null}
                                  </div>

                                  <div className="flex flex-col items-end justify-between self-stretch gap-2">
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-all">
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 rounded-full"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          editarItem(item);
                                        }}
                                      >
                                        <Pencil className="h-4 w-4" />
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="icon"
                                        className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-full"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          removeItem(item.id);
                                        }}
                                      >
                                        <Trash className="h-4 w-4" />
                                      </Button>
                                    </div>
                                  </div>
                                </div>
                              )})}
                            </div>
                          </div>
                        );
                      })}
                      {planosComprados.map((plano, index) => {
                        const dataPlano = plano.createdAt ? formatDateBR(plano.createdAt) : null;
                        const minimoTaxas = minimoTaxasCompraPlano(plano);
                        return (
                          <div key={`plano-${plano.id}`} className="bg-emerald-50/50">
                            <div className="border-b border-emerald-100 px-4 py-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">
                                    Compra de plano #{index + 1}
                                  </span>
                                  <Badge className="h-4 border-none bg-emerald-600 text-[9px] font-bold hover:bg-emerald-600">
                                    PLANO
                                  </Badge>
                                  <Badge
                                    variant="outline"
                                    className={cn(
                                      "h-4 text-[9px] font-bold",
                                      plano.pago
                                        ? "border-emerald-200 bg-white text-emerald-700"
                                        : "border-amber-300 bg-amber-50 text-amber-700",
                                    )}
                                  >
                                    {plano.pago ? "PAGO" : "NÃO PAGO"}
                                  </Badge>
                                  {dataPlano && (
                                    <span className="text-[10px] font-semibold text-emerald-800">
                                      ({dataPlano})
                                    </span>
                                  )}
                                </div>
                                <div className="mt-1 text-sm font-bold text-foreground">{plano.nome}</div>
                                <div className="text-[11px] text-muted-foreground">{plano.resumo}</div>
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                  <Label htmlFor={`taxas-compra-${plano.id}`} className="text-xs">Taxas de entrega</Label>
                                  <Input
                                    id={`taxas-compra-${plano.id}`}
                                    type="number"
                                    className="h-8 w-20"
                                    min={minimoTaxas}
                                    value={plano.quantidadeTaxas}
                                    disabled={plano.pago || plano.pixEmitido || modoOrcamento}
                                    onChange={(event) => alterarQuantidadeTaxasPlano(plano, Number(event.target.value))}
                                  />
                                  {(plano.pago || plano.pixEmitido) && (
                                    <span className="text-xs text-muted-foreground">{plano.pago ? "Compra paga" : "Pix já emitido"}</span>
                                  )}
                                  {!plano.pago && !plano.pixEmitido && minimoTaxas > 0 && (
                                    <span className="text-xs text-muted-foreground">Mínimo de {minimoTaxas} por entregas já utilizadas</span>
                                  )}
                                </div>
                              </div>
                            <div className="flex shrink-0 items-center gap-2 text-left sm:text-right">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 rounded-full text-red-600 hover:bg-red-50 hover:text-red-700"
                                title="Excluir compra de plano"
                                onClick={() => {
                                  const usaPlano = itens.some((item) => item.usarPlano);
                                  const aviso = usaPlano
                                    ? `Cancelar a compra de ${plano.nome}? As marmitas sairão do plano e precisarão ser cobradas em outra forma de pagamento.`
                                    : `Remover a compra de ${plano.nome} deste agendamento?`;
                                  if (window.confirm(aviso)) {
                                    setPlanosComprados((atuais) => atuais.filter((item) => item.id !== plano.id));
                                    if (usaPlano) {
                                      setItens((atuais) => atuais.map((item) => item.usarPlano ? { ...item, usarPlano: false } : item));
                                      setAbaterTaxaEntregaPlano(false);
                                    }
                                    if (formaPagamento === "PLANO") setFormaPagamento("A_DEFINIR");
                                    toast.success("Compra de plano removida", {
                                      description: usaPlano
                                        ? "As marmitas foram retiradas do plano. Escolha outra forma de pagamento antes de salvar."
                                        : "A compra será cancelada ao salvar a edição.",
                                    });
                                  }
                                }}
                              >
                                <Trash className="h-4 w-4" />
                              </Button>
                              <div>
                                <div className="text-[9px] font-black uppercase tracking-widest text-emerald-700">Valor</div>
                                <div className="text-sm font-extrabold text-emerald-800">R$ {currency(plano.valorTotal)}</div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                    </div>
                  )}

                  <div className="p-4 bg-muted/10 border-t flex items-center justify-between">
                    <div className="text-xs text-muted-foreground font-medium">
                      Total de itens no agendamento: <span className="text-foreground font-bold">{totalItens}</span>
                    </div>
                  </div>
                </CardContent>
                </Card>
              </div>

              {/* DADOS DO AGENDAMENTO */}
              <div className="overflow-y-auto pr-1 max-h-[calc(92vh-180px)]">
                <Card className="h-fit">
                <CardHeader>
                  <CardTitle className="font-serif text-xl flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5 text-secondary" />
                    Agendamento
                  </CardTitle>
                </CardHeader>

                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label>{tipo === "CONGELAR" ? "Data de produção" : "Data"}</Label>
                    <div className="rounded-md border p-2">
                      <Calendar
                        mode="single"
                        selected={data}
                        onSelect={setData}
                        disabled={(day) => (!initialData && isPastLocalDay(day)) || isFeriadoOperacional(day, feriados)}
                        locale={ptBR}
                      />
                    </div>
                    {isFeriadoOperacional(data, feriados) ? (
                      <p className="text-xs font-semibold text-amber-700">
                        Data marcada como feriado operacional.
                      </p>
                    ) : null}
                  </div>

                  {tipo === "CONGELAR" && (
                    <div className="space-y-2">
                      <Label>Data de entrega da congelada</Label>
                      <div className="rounded-md border p-2">
                        <Calendar
                          mode="single"
                          selected={dataEntregaCongelada}
                          onSelect={setDataEntregaCongelada}
                          disabled={(day) => (!initialData && isPastLocalDay(day)) || isFeriadoOperacional(day, feriados)}
                          locale={ptBR}
                        />
                      </div>
                      {isFeriadoOperacional(dataEntregaCongelada, feriados) ? (
                        <p className="text-xs font-semibold text-amber-700">
                          Data marcada como feriado operacional.
                        </p>
                      ) : null}
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Tipo</Label>
                    <Select value={tipo} onValueChange={alterarModalidade}>
                      <SelectTrigger className={cn(tipo === "NAO_DEFINIR" && "border-red-300 bg-red-50 text-red-700")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NAO_DEFINIR">Não definido</SelectItem>
                        <SelectItem value="ENTREGA">Entrega</SelectItem>
                        <SelectItem value="RETIRADA">Retirada</SelectItem>
                        <SelectItem value="CONGELAR">Congelar</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {tipo === "CONGELAR" && (
                    <div className="space-y-2">
                      <Label>Congelada para</Label>
                      <Select value={congelarSubtipo} onValueChange={(v: CongelarSubtipo) => setCongelarSubtipo(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="RETIRADA">Retirada</SelectItem>
                          <SelectItem value="ENTREGA">Entrega</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className={tipo === "RETIRADA" ? "grid grid-cols-1 gap-3" : "grid grid-cols-2 gap-3"}>
                    <div className="space-y-2">
                      <Label>{tipo === "RETIRADA" ? "Horário" : "Início"}</Label>
                      <Select
                        value={horario.inicio}
                        onValueChange={(v) =>
                          tipo === "ENTREGA" && v === HORARIO_ROTA_19.inicio
                            ? setHorario(HORARIO_ROTA_19)
                            : setHorario((prev) => ({ inicio: v, fim: tipo === "RETIRADA" ? v : prev.fim }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {horarios.map((h) => (
                            <SelectItem key={h} value={h}>
                              {h}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {tipo !== "RETIRADA" && (
                      <div className="space-y-2">
                        <Label>Fim</Label>
                        <Select
                          value={rota19 ? HORARIO_ROTA_19.fim : horario.fim}
                          disabled={rota19}
                          onValueChange={(v) =>
                            setHorario((prev) => ({ ...prev, fim: v }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {horariosFimDisponiveis.map((h) => (
                              <SelectItem key={h} value={h}>
                                {h}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {tipo === "RETIRADA"
                      ? "Retirada usa horário único entre 12:30 e 18:00."
                      : tipo === "CONGELAR"
                      ? "Congeladas podem ser agendadas em qualquer horário do dia."
                      : tipo === "ENTREGA" && distanciaEntregaKm != null
                      ? `Distância estimada: ${distanciaEntregaKm.toFixed(2).replace(".", ",")} km. Janela disponível: ${horarios[0]}-${horarios[horarios.length - 1]}.`
                      : `Janela disponível: ${horarios[0]}-${horarios[horarios.length - 1]}.`}
                  </p>
                  {ehEntrega ? (
                    <div className="space-y-2">
                      <Label>Endereço</Label>
                      {enderecosDisponiveis.length > 0 || (initialData?.endereco && initialData.endereco !== "NAO_DEFINIR") ? (
                        <RadioGroup
                          value={enderecoSelecionadoId}
                          onValueChange={(value) => {
                            setEnderecoSelecionadoId(value);
                            if (value === ENDERECO_SALVO_ID) {
                              setEndereco(initialData?.endereco || "");
                              return;
                            }
                            const selected = enderecosDisponiveis.find((e) => String(e.id ?? "0") === value);
                            setEndereco(formatEnderecoCliente(selected));
                          }}
                          className="space-y-2"
                        >
                          {initialData?.endereco && initialData.endereco !== "NAO_DEFINIR" && (
                            <Label htmlFor="endereco-salvo-agendamento" className="flex cursor-pointer items-start gap-3 rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm">
                              <RadioGroupItem value={ENDERECO_SALVO_ID} id="endereco-salvo-agendamento" className="mt-1" />
                              <span><span className="block font-semibold">Endereço salvo neste agendamento</span><span>{initialData.endereco}</span></span>
                            </Label>
                          )}
                          {enderecosDisponiveis.map((end, index) => {
                            const value = String(end.id ?? index);
                            return (
                              <Label
                                key={value}
                                htmlFor={`endereco-${value}`}
                                className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm"
                              >
                                <RadioGroupItem value={value} id={`endereco-${value}`} className="mt-1" />
                                <span>
                                  <span className="block font-semibold">{getEnderecoLabel(end, index)}</span>
                                  <span className="text-muted-foreground">{formatEnderecoCliente(end)}</span>
                                </span>
                              </Label>
                            );
                          })}
                        </RadioGroup>
                      ) : (
                        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                          Pedido marcado como entrega mas sem endereço.
                        </div>
                      )}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setClienteDialogOpen(true)}
                        disabled={!clienteSelecionado || savingCliente || !onUpdateCliente}
                      >
                        {enderecosDisponiveis.length ? "Editar endereços do cliente" : "Adicionar endereço ao cliente"}
                      </Button>
                    </div>
                  ) : tipo === "CONGELAR" ? (
                    <div className="rounded-lg border p-3 text-sm text-muted-foreground">
                      Pedido marcado para congelar. O subtipo acima informa se depois será entrega ou retirada.
                    </div>
                  ) : (
                    <div className="rounded-lg border p-3 text-sm text-muted-foreground">
                      Pedido marcado como retirada.
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Forma de pagamento</Label>
                    <Select
                      value={formaPagamento}
                      onValueChange={(v: FormaPagamento) => {
                        if (v === "PLANO" && temCompraPlanoNoAgendamento) {
                          toast.error("Forma de pagamento inválida", {
                            description: "Na adesão de plano, escolha PIX, cartão, dinheiro ou outra forma externa.",
                          });
                          return;
                        }
                        if (v === "PLANO" && !itens.some((item) => item.usarPlano)) {
                          const elegiveis = getItensElegiveisParaAplicarPlano();
                          if (elegiveis.ids.length > 0) {
                            const ids = new Set(elegiveis.ids);
                            setItens((atuais) => atuais.map((item) => ids.has(item.id) ? { ...item, usarPlano: true } : item));
                            toast.success("Plano reaplicado ao agendamento", {
                              description: `${elegiveis.unidades} marmitas continuarão abatidas do plano.`,
                            });
                          }
                        }
                        setFormaPagamento(v);
                        if (!isVoucherForma(v)) {
                          setVoucherGruposPedido([]);
                          setFormaPagamentoRestanteVoucher("A_DEFINIR");
                        }
                        if (v !== "DINHEIRO") {
                          setPrecisaTroco(false);
                          setTrocoPara(0);
                        }
                        setPagamentoJaRealizado(false);
                      }}
                    >
                      <SelectTrigger className={cn(formaPagamento === "A_DEFINIR" && "border-red-300 bg-red-50 text-red-700")}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="A_DEFINIR">Não definido</SelectItem>
                        <SelectItem value="PIX">PIX</SelectItem>
                        <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                        <SelectItem value="CREDITO">Cartão</SelectItem>
                        <SelectItem value="VALE_ALIMENTACAO">Vale Alimentação</SelectItem>
                        <SelectItem value="VALE_REFEICAO">Vale Refeição</SelectItem>
                        <SelectItem value="LINK">Link de pagamento</SelectItem>
                        <SelectItem value="VOUCHER">Voucher</SelectItem>
                        <SelectItem value="TROCA">Troca</SelectItem>
                        <SelectItem value="BONIFICACAO">Bonificação</SelectItem>
                        {!modoOrcamento && !temCompraPlanoNoAgendamento && <SelectItem value="PLANO">Plano</SelectItem>}
                      </SelectContent>
                    </Select>
                    {temCompraPlanoNoAgendamento ? (
                      <p className="text-xs font-medium text-amber-700">
                        Compra inicial de plano deve ser recebida por uma forma externa.
                      </p>
                    ) : null}
                    {avisoPagamentoAutomatico && (
                      <p className="text-xs font-medium text-emerald-700">
                        {avisoPagamentoAutomatico}
                      </p>
                    )}
                    {formaPagamento === "LINK" && (
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border p-3 text-sm font-medium">
                        <Checkbox
                          checked={pagamentoJaRealizado}
                          onCheckedChange={(checked) => setPagamentoJaRealizado(checked === true)}
                        />
                        Já foi pago
                      </label>
                    )}
                    {formaPagamento === "DINHEIRO" && (
                      <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
                          <Checkbox
                            checked={precisaTroco}
                            onCheckedChange={(checked) => {
                              setPrecisaTroco(checked === true);
                              if (checked !== true) setTrocoPara(0);
                            }}
                          />
                          Precisa de troco
                        </label>
                        {precisaTroco && (
                          <div className="space-y-2">
                            <Label htmlFor="trocoPara">Troco para quanto?</Label>
                            <Input
                              id="trocoPara"
                              type="number"
                              min="0"
                              step="0.01"
                              value={trocoPara || ""}
                              onChange={(e) => setTrocoPara(Number(e.target.value || 0))}
                              placeholder="Ex.: 100,00"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {isVoucherForma(formaPagamento) && (
                    <div className="space-y-3 rounded-lg border border-emerald-100 bg-emerald-50/40 p-3">
                      <div className="space-y-2">
                        <Label htmlFor="voucherCodigo">Código do voucher</Label>
                        <Input
                          id="voucherCodigo"
                          value={voucherCodigo}
                          onChange={(e) => setVoucherCodigo(e.target.value)}
                          placeholder="Digite o voucher"
                        />
                      </div>
                      {possuiPedidoSemVoucher && (
                        <div className="space-y-2">
                          <Label>Forma de pagamento dos pedidos sem voucher</Label>
                          <Select
                            value={formaPagamentoRestanteVoucher}
                            onValueChange={(v: FormaPagamento) => {
                              setFormaPagamentoRestanteVoucher(v);
                              setPagamentoJaRealizado(false);
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="A_DEFINIR">Não definido</SelectItem>
                              <SelectItem value="PIX">PIX</SelectItem>
                              <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                              <SelectItem value="CREDITO">Cartão de crédito</SelectItem>
                              <SelectItem value="DEBITO">Cartão de débito</SelectItem>
                              <SelectItem value="VALE_ALIMENTACAO">Vale Alimentação</SelectItem>
                              <SelectItem value="VALE_REFEICAO">Vale Refeição</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label>Forma de pagamento da entrega</Label>
                        <Select
                          value={formaPagamentoTaxaVoucher}
                          onValueChange={(v: FormaPagamento) => {
                            setFormaPagamentoTaxaVoucher(v);
                            setPagamentoJaRealizado(false);
                          }}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="A_DEFINIR">Não definido</SelectItem>
                            <SelectItem value="PIX">PIX</SelectItem>
                            <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                            <SelectItem value="CREDITO">Cartão de crédito</SelectItem>
                            <SelectItem value="DEBITO">Cartão de débito</SelectItem>
                            <SelectItem value="VALE_ALIMENTACAO">Vale Alimentação</SelectItem>
                            <SelectItem value="VALE_REFEICAO">Vale Refeição</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Observações gerais</Label>
                    <Textarea
                      value={observacoesPedido}
                      onChange={(e) => setObservacoesPedido(e.target.value)}
                      placeholder="Observações gerais do pedido"
                    />
                  </div>

                  <Separator />

                  <div className="space-y-2 text-sm">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                        <span>Pedidos</span>
                        <span>Valores</span>
                      </div>

                      {resumoPedidos.length > 0 ? (
                        <div className="space-y-2">
                          {resumoPedidos.map((pedido) => {
                            const valorTaxaPedido = getValorTaxaPedidoResumo(pedido);
                            const totalPedido = pedido.subtotal + valorTaxaPedido;
                            return (
                              <div key={pedido.id} className="rounded-lg border border-border/70 bg-muted/10 px-3 py-2">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="text-[10px] font-black uppercase tracking-widest text-primary/70">
                                      {pedido.label}
                                    </div>
                                    <div className="truncate text-xs font-semibold text-foreground">
                                      {pedido.nome}
                                    </div>
                                    {pedido.detalhesAlteracoes.length > 0 && (
                                      <div className="mt-1.5 space-y-1">
                                        {pedido.detalhesAlteracoes.map((detalhe, detalheIndex) => (
                                          <div
                                            key={`${pedido.id}-alteracao-${detalheIndex}`}
                                            className="rounded bg-amber-50 px-2 py-1 text-[10px] font-medium leading-snug text-amber-800"
                                          >
                                            {detalhe}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <div className="shrink-0 text-right font-bold text-foreground">
                                    R$ {currency(pedido.subtotal)}
                                  </div>
                                </div>

                                {valorTaxaPedido > 0 && (
                                  <div className="mt-2 border-t border-border/60 pt-2 text-xs">
                                    <div className="flex items-center justify-between text-muted-foreground">
                                      <span>Taxa de entrega</span>
                                      <span>R$ {currency(valorTaxaPedido)}</span>
                                    </div>
                                    <div className="mt-1 flex items-center justify-between font-bold text-primary">
                                      <span>Total do pedido</span>
                                      <span>R$ {currency(totalPedido)}</span>
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span>Subtotal marmitas</span>
                          <span>R$ {currency(subtotalPedido)}</span>
                        </div>
                      )}

                      {planosComprados.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {planosComprados.map((plano) => {
                            const dataPlano = plano.createdAt ? formatDateBR(plano.createdAt) : null;
                            return (
                              <div key={plano.id} className="rounded-lg border border-emerald-200 bg-emerald-50/70 px-3 py-2">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="text-[10px] font-black uppercase tracking-widest text-emerald-700">
                                        Compra de plano {plano.pago ? "paga" : "não paga"}
                                      </span>
                                      {dataPlano && (
                                        <span className="text-[10px] font-semibold text-emerald-800">
                                          ({dataPlano})
                                        </span>
                                      )}
                                    </div>
                                    <div className="truncate text-xs font-semibold text-foreground">{plano.nome}</div>
                                    <div className="text-[11px] text-muted-foreground">{plano.resumo}</div>
                                  </div>
                                  <div className="shrink-0 text-right font-bold text-emerald-800">
                                    R$ {currency(plano.valorTotal)}
                                  </div>
                                </div>
                                {plano.valorTaxas > 0 && (
                                  <div className="mt-2 border-t border-emerald-200 pt-2 text-xs text-emerald-800">
                                    Inclui taxas de entrega: R$ {currency(plano.valorTaxas)}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {ehEntrega && valorTaxa > 0 && (
                      <div className="rounded-lg border border-dashed border-border/60 p-3 space-y-2 bg-muted/20">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            id="incluirTaxaEntrega"
                            checked={incluirTaxaEntrega}
                            disabled={taxaFixaCidade}
                            onCheckedChange={(v) => setIncluirTaxaEntrega(!!v)}
                          />
                          <Label htmlFor="incluirTaxaEntrega" className="text-sm font-medium cursor-pointer leading-tight">
                            Cobrar taxa de entrega
                            <span className="block text-[11px] text-muted-foreground font-normal">{taxaFixaCidade ? "Taxa fixa por cidade" : "Calculado pelo endereço"}: R$ {currency(valorTaxa)}</span>
                          </Label>
                        </div>
                        {(saldoEntregasPlano > 0 || abaterTaxaEntregaPlano || entregasDoPedidoEmEdicao.length > 0) && incluirTaxaEntrega && (
                          <div className="flex items-center gap-3 border-t border-border/60 pt-2">
                            <Checkbox
                              id="abaterTaxaEntregaPlano"
                              checked={abaterTaxaEntregaPlano}
                              onCheckedChange={(v) => setAbaterTaxaEntregaPlano(!!v)}
                            />
                            <Label htmlFor="abaterTaxaEntregaPlano" className="text-sm font-medium cursor-pointer leading-tight">
                              Abater taxa de entrega do plano
                              <span className="block text-[11px] text-muted-foreground font-normal">
                                {saldoEntregasPlano > 0
                                  ? `${saldoEntregasPlano} entrega${saldoEntregasPlano === 1 ? "" : "s"} paga${saldoEntregasPlano === 1 ? " disponível" : "s disponíveis"}`
                                  : "Entrega já abatida por este pedido"}
                              </span>
                            </Label>
                          </div>
                        )}
                      </div>
                    )}

                    <Separator className="my-2" />

                    {valorDescontoVoucherResumo > 0 && (
                      <div className="flex items-center justify-between text-sm font-semibold text-emerald-700">
                        <span>Desconto do voucher (marmitas)</span>
                        <span>- R$ {currency(valorDescontoVoucherResumo)}</span>
                      </div>
                    )}

                    <div className="space-y-3 rounded-lg border border-primary/15 bg-primary/5 p-3">
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor="cupomAgendamento" className="font-semibold text-primary">Cupom</Label>
                        {cupomSelecionado && (
                          <Button type="button" variant="ghost" size="sm" onClick={() => setCupomSelecionadoId("")}>Remover</Button>
                        )}
                      </div>
                      <Popover open={cupomComboboxOpen} onOpenChange={setCupomComboboxOpen}>
                        <PopoverTrigger asChild>
                          <Button
                            id="cupomAgendamento"
                            type="button"
                            variant="outline"
                            role="combobox"
                            aria-expanded={cupomComboboxOpen}
                            className="w-full justify-between bg-white"
                          >
                            <span className={cn("truncate", !cupomSelecionado && "text-muted-foreground")}>
                              {cupomSelecionado ? `${cupomSelecionado.nome} - ${cupomSelecionado.percentual}%` : "Adicionar cupom"}
                            </span>
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                          <Command>
                            <CommandInput placeholder="Pesquisar cupom..." />
                            <CommandList>
                              <CommandEmpty>Nenhum cupom encontrado.</CommandEmpty>
                              <CommandGroup>
                                <CommandItem
                                  value="sem-cupom"
                                  onSelect={() => {
                                    setCupomSelecionadoId("");
                                    setCupomComboboxOpen(false);
                                  }}
                                >
                                  <Check className={cn("mr-2 h-4 w-4", !cupomSelecionadoId ? "opacity-100" : "opacity-0")} />
                                  Sem cupom
                                </CommandItem>
                                {cupons.map((cupom) => (
                                  <CommandItem
                                    key={cupom.id}
                                    value={`${cupom.nome} ${cupom.percentual}`}
                                    onSelect={() => {
                                      setCupomSelecionadoId(String(cupom.id));
                                      setCupomComboboxOpen(false);
                                    }}
                                  >
                                    <Check className={cn("mr-2 h-4 w-4", String(cupom.id) === cupomSelecionadoId ? "opacity-100" : "opacity-0")} />
                                    <span className="truncate">{cupom.nome}</span>
                                    <span className="ml-auto text-xs font-bold text-primary">{cupom.percentual}%</span>
                                  </CommandItem>
                                ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </PopoverContent>
                      </Popover>
                      {cupomSelecionado && (
                        <div className="flex items-center justify-between text-sm font-semibold text-primary">
                          <span>{cupomSelecionado.nome} ({cupomSelecionado.percentual}%)</span>
                          <span>- R$ {currency(valorDescontoCupomResumo)}</span>
                        </div>
                      )}
                    </div>

                    {saldoCredito > 0 && <label className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm"><input type="checkbox" checked={usarCredito} onChange={e => setUsarCredito(e.target.checked)} />Abater saldo disponível (R$ {currency(saldoCredito)})</label>}
                    {!descontoManualOpen ? (
                      <Button type="button" variant="outline" className="w-full border-amber-300 text-amber-800 hover:bg-amber-50" onClick={() => setDescontoManualOpen(true)}>
                        Inserir desconto ou brinde
                      </Button>
                    ) : (
                      <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50/60 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <Label className="font-semibold text-amber-900">Desconto manual</Label>
                          <Button type="button" variant="ghost" size="sm" onClick={() => { setValorDescontoManual(0); setMotivoDescontoManual(""); setDescontoManualOpen(false); }}>Remover</Button>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div className="space-y-1"><Label htmlFor="valorDescontoManual">Valor (R$)</Label><Input id="valorDescontoManual" type="number" min="0" step="0.01" max={valorAntesDescontoManual} value={valorDescontoManual || ""} onChange={(event) => setValorDescontoManual(Math.max(0, Number(event.target.value || 0)))} placeholder="0,00" /></div>
                          <div className="space-y-1"><Label htmlFor="motivoDescontoManual">Motivo</Label><Input id="motivoDescontoManual" value={motivoDescontoManual} onChange={(event) => setMotivoDescontoManual(event.target.value)} placeholder="Ex.: marmita de brinde" maxLength={200} /></div>
                        </div>
                        <Button type="button" variant="outline" size="sm" onClick={() => { setValorDescontoManual(valorAntesDescontoManual); if (!motivoDescontoManual.trim()) setMotivoDescontoManual("Pedido de brinde"); }}>Dar pedido inteiro como brinde</Button>
                        {valorDescontoManualAplicado > 0 && <div className="flex items-center justify-between text-sm font-semibold text-amber-800"><span>Desconto aplicado</span><span>- R$ {currency(valorDescontoManualAplicado)}</span></div>}
                      </div>
                    )}

                    <div className="flex items-center justify-between text-lg">
                      <span className="font-bold text-primary">Total a pagar</span>
                      <span className="font-extrabold text-xl text-primary">R$ {currency(valorTotalFinalResumo)}</span>
                    </div>
                    {(formaPagamento === "PLANO" || itens.some((item) => item.usarPlano)) && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs leading-relaxed text-emerald-800">
                        Itens marcados como plano aparecem zerados porque serão abatidos do saldo do cliente. A taxa também fica zerada quando “Abater taxa de entrega do plano” estiver marcado.
                      </div>
                    )}
                  </div>

                  <Button 
                    className="w-full h-14 text-lg font-bold bg-secondary hover:bg-secondary/90 text-white shadow-xl shadow-secondary/20 transition-all active:scale-[0.98]" 
                    onClick={handleSubmit}
                    disabled={finalizandoAgendamento || checandoDuplicidade || (!!agendamentoDuplicado && !initialData)}
                  >
                    <Send className="h-5 w-5 mr-2" />
                    {finalizandoAgendamento ? "Finalizando..." : "Finalizar Agendamento"}
                  </Button>
                </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* MODAL SECUNDÁRIA */}
      {/* MODAL SECUNDÁRIA */}
      <Dialog open={modalEscolhaPedidoOpen} onOpenChange={setModalEscolhaPedidoOpen}>
        <DialogContent className="max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-primary">
              O que deseja vender?
            </DialogTitle>
          </DialogHeader>

          <div className="grid gap-3 py-2">
            <Button
              type="button"
              variant="outline"
              className="h-auto justify-start gap-3 rounded-xl border-primary/15 p-4 text-left hover:bg-primary/5"
              onClick={abrirFormularioMarmita}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary text-white">
                <Plus className="h-5 w-5" />
              </div>
              <div>
                <div className="font-bold text-primary">Marmita</div>
                <div className="text-xs font-normal text-muted-foreground">Pedido padrão ou personalizada.</div>
              </div>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto justify-start gap-3 rounded-xl border-secondary/20 p-4 text-left hover:bg-secondary/5"
              onClick={abrirFormularioSalgado}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-white">
                <Cookie className="h-5 w-5" />
              </div>
              <div>
                <div className="font-bold text-primary">Salgado</div>
                <div className="text-xs font-normal text-muted-foreground">Venda avulsa pelo cadastro de salgados.</div>
              </div>
            </Button>

            <Button
              type="button"
              variant="outline"
              className="h-auto justify-start gap-3 rounded-xl border-sky-200 p-4 text-left hover:bg-sky-50"
              onClick={abrirFormularioCongelada}
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <div className="font-bold text-primary">Congelada</div>
                <div className="text-xs font-normal text-muted-foreground">
                  Abater do estoque de congeladas ({congeladas.reduce((acc, item) => acc + Number(item.quantidade || 0), 0)} disponíveis).
                </div>
              </div>
            </Button>

            {podeAdicionarPlano && !modoOrcamento && (
              <Button
                type="button"
                variant="outline"
                className="h-auto w-full justify-start gap-3 rounded-xl border-emerald-200 p-4 text-left hover:bg-emerald-50"
                onClick={abrirModalPlano}
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white">
                  <Package className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-primary">Planos</div>
                  <div className="text-xs font-normal text-muted-foreground">Vincular um plano cadastrado ao cliente.</div>
                </div>
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={!!confirmacaoAplicarPlano}
        onOpenChange={(aberto) => {
          if (!aberto) setConfirmacaoAplicarPlano(null);
        }}
      >
        <DialogContent className="max-w-md bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-primary">
              Aplicar plano ao pedido?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm text-muted-foreground">
            <p>
              Encontramos <strong className="text-primary">{confirmacaoAplicarPlano?.unidades || 0} marmita(s)</strong>{" "}
              compatível(is) neste agendamento.
            </p>
            <p>
              Deseja marcar todos esses itens para usar o saldo do plano? Adicionais e trocas usam os créditos contratados e só o excedente será cobrado.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setConfirmacaoAplicarPlano(null)}>
              Agora não
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!confirmacaoAplicarPlano) return;
                const ids = new Set(confirmacaoAplicarPlano.ids);
                const unidades = confirmacaoAplicarPlano.unidades;
                setItens((atuais) => atuais.map((item) => ids.has(item.id) ? { ...item, usarPlano: true } : item));
                setConfirmacaoAplicarPlano(null);
                toast.success("Plano aplicado ao agendamento", {
                  description: `${unidades} marmita${unidades === 1 ? "" : "s"} marcada${unidades === 1 ? "" : "s"} para usar o saldo do plano.`,
                });
              }}
            >
              Aplicar a todos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={modalPlanoOpen} onOpenChange={setModalPlanoOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl text-primary">
              Vincular Plano ao Cliente
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-4">
              <div className="text-[10px] font-black uppercase tracking-widest text-emerald-700">Cliente</div>
              <div className="mt-1 font-bold text-primary">{clienteSelecionado?.nome || "Selecione um cliente"}</div>
            </div>

            <div className="space-y-3">
              <Label>Plano cadastrado</Label>
              <Popover open={planoComboboxOpen} onOpenChange={setPlanoComboboxOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={planoComboboxOpen}
                    disabled={savingPlano || !clienteSelecionado || planosCatalogo.length === 0}
                    className="h-auto min-h-10 w-full justify-between gap-2 px-3 py-2 text-left font-normal"
                  >
                    <span className="min-w-0 flex-1 truncate">
                      {planoSelecionado
                        ? `${planoSelecionado.nome || `Plano #${planoSelecionado.id}`} - ${getPlanoCatalogoResumo(planoSelecionado)} - R$ ${currency(Number(planoSelecionado.valor || 0))}`
                        : planosCatalogo.length ? "Selecione ou pesquise um plano" : "Nenhum plano cadastrado"}
                    </span>
                    <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="p-0" style={{ width: "var(--radix-popover-trigger-width)" }} align="start">
                  <Command
                    filter={(value, search) => {
                      const plano = planosCatalogo.find((item) => String(item.id) === value);
                      const texto = normalizarBusca([
                        plano?.nome,
                        plano ? `Plano #${plano.id}` : "",
                        plano ? getPlanoCatalogoResumo(plano) : "",
                        plano ? currency(Number(plano.valor || 0)) : "",
                      ].join(" "));
                      const termos = normalizarBusca(search).split(/\s+/).filter(Boolean);
                      return termos.every((termo) => texto.includes(termo)) ? 1 : 0;
                    }}
                  >
                    <CommandInput placeholder="Pesquisar plano..." />
                    <CommandEmpty>Nenhum plano encontrado.</CommandEmpty>
                    <CommandList>
                      <CommandGroup>
                        {planosCatalogo.map((plano) => (
                          <CommandItem
                            key={plano.id}
                            value={String(plano.id)}
                            onSelect={(value) => selecionarPlanoCatalogo(value)}
                            className="items-start gap-2"
                          >
                            <Check className={cn("mt-0.5 h-4 w-4 shrink-0", String(plano.id) === String(planoSelecionadoId) ? "opacity-100" : "opacity-0")} />
                            <div className="min-w-0 flex-1">
                              <div className="truncate font-semibold">
                                {plano.nome || `Plano #${plano.id}`}
                              </div>
                              <div className="truncate text-xs text-muted-foreground">
                                {getPlanoCatalogoResumo(plano)} - R$ {currency(Number(plano.valor || 0))}
                              </div>
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>

              {planoSelecionado && (
                <div className="rounded-xl border border-border/70 bg-muted/20 p-3 text-sm">
                  <div className="font-semibold text-primary">
                    {planoSelecionado.nome || `Plano #${planoSelecionado.id}`}
                  </div>
                  <div className="mt-1 text-muted-foreground">{getPlanoCatalogoResumo(planoSelecionado)}</div>
                  <div className="mt-2 flex items-center justify-between">
                    <span>{unidadesPlanoSelecionado} marmitas</span>
                    <span className="font-bold text-primary">R$ {currency(valorPlanoSelecionado)}</span>
                  </div>
                </div>
              )}

              {planosCatalogo.length === 0 && (
                <div className="rounded-xl border border-dashed border-border/70 p-3 text-sm text-muted-foreground">
                  Cadastre os planos na aba Planos da sidebar antes de vincular ao cliente.
                </div>
              )}
            </div>

            <div className="flex items-center justify-between rounded-xl border border-border/70 p-3">
              <div>
                <Label htmlFor="planoPagoAgendamento" className="text-sm font-semibold cursor-pointer">
                  Plano já foi pago?
                </Label>
                <p className="text-xs text-muted-foreground">Marque se o pagamento já entrou.</p>
              </div>
              <Checkbox
                id="planoPagoAgendamento"
                checked={planoPago}
                onCheckedChange={(v) => setPlanoPago(!!v)}
                disabled={savingPlano}
              />
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-3 space-y-3">
              <div>
                <Label htmlFor="quantidadeAdicionaisPlano" className="text-sm font-semibold">
                  Quantidade de adicionais incluídos
                </Label>
                <p className="text-xs text-muted-foreground">
                  Crédito genérico para qualquer adicional. Valor: R$ 2,00 cada.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3 items-end">
                <div className="space-y-1.5">
                  <Label htmlFor="quantidadeAdicionaisPlano" className="text-xs text-muted-foreground">Quantidade</Label>
                  <Input
                    id="quantidadeAdicionaisPlano"
                    type="number"
                    min={0}
                    step={1}
                    value={quantidadeAdicionaisPlano}
                    onChange={(e) => setQuantidadeAdicionaisPlano(Math.max(0, Math.floor(Number(e.target.value || 0))))}
                    disabled={savingPlano}
                  />
                </div>
                <div className="rounded-lg bg-blue-50 border border-blue-100 px-3 py-2 text-sm">
                  <div className="text-xs text-blue-700 font-semibold">Adicionais</div>
                  <div className="font-bold text-primary">
                    {`${quantidadeAdicionaisPlanoFinal} x R$ 2,00 = R$ ${currency(valorAdicionaisPlano)}`}
                  </div>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border/70 p-3 space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label htmlFor="planoJaConsumido" className="text-sm font-semibold cursor-pointer">
                    Já teve consumo?
                  </Label>
                  <p className="text-xs text-muted-foreground">Use para migrar plano antigo com saldo parcial.</p>
                </div>
                <Checkbox
                  id="planoJaConsumido"
                  checked={planoJaConsumido}
                  onCheckedChange={(v) => {
                    setPlanoJaConsumido(!!v);
                    if (!v) {
                      setQuantidadeConsumidaPlano(0);
                      setQuantidadesConsumidasPorItem({});
                    }
                  }}
                  disabled={savingPlano || !planoSelecionado}
                />
              </div>

              {planoJaConsumido && (
                planoSelecionado?.itens?.length ? (
                  <div className="space-y-2">
                    {planoSelecionado.itens.map((item, index) => {
                      const itemId = Number(item.id);
                      const totalItem = Number(item.unidades || 0);
                      const consumidasItem = Number(quantidadesConsumidasPorItem[itemId] || 0);
                      const tipoItem = item.pesoPersonalizadoGramas
                        ? getPlanoPersonalizadoLabel(item)
                        : item.tamanho?.pesagemGramas
                          ? `${item.tamanho.pesagemGramas}g`
                          : "Sem tamanho";
                      return (
                        <div key={itemId || index} className="grid grid-cols-1 sm:grid-cols-[1fr_160px] gap-3 items-end rounded-lg bg-amber-50 border border-amber-100 px-3 py-2">
                          <div className="space-y-1.5">
                            <Label htmlFor={`quantidadeConsumidaPlano-${itemId}`} className="text-xs font-semibold text-amber-800">
                              Consumidas — {tipoItem} (de {totalItem})
                            </Label>
                            <Input
                              id={`quantidadeConsumidaPlano-${itemId}`}
                              type="number"
                              min={0}
                              max={totalItem}
                              step={1}
                              value={consumidasItem}
                              onChange={(e) => {
                                const quantidade = Math.min(totalItem, Math.max(0, Math.floor(Number(e.target.value || 0))));
                                setQuantidadesConsumidasPorItem((atual) => ({ ...atual, [itemId]: quantidade }));
                              }}
                              disabled={savingPlano}
                            />
                          </div>
                          <div className="pb-2 text-sm">
                            <div className="text-xs text-amber-700 font-semibold">Saldo inicial de {tipoItem}</div>
                            <div className="font-bold text-primary">{totalItem - consumidasItem} de {totalItem} marmitas</div>
                          </div>
                        </div>
                      );
                    })}
                    <div className="text-sm text-muted-foreground text-right">
                      Saldo total inicial: <span className="font-bold text-primary">
                        {Math.max(0, unidadesPlanoSelecionado - Object.values(quantidadesConsumidasPorItem).reduce((total, quantidade) => total + Number(quantidade || 0), 0))} de {unidadesPlanoSelecionado} marmitas
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3 items-end">
                    <div className="space-y-1.5">
                      <Label htmlFor="quantidadeConsumidaPlano" className="text-xs text-muted-foreground">Consumidas</Label>
                      <Input
                        id="quantidadeConsumidaPlano"
                        type="number"
                        min={0}
                        max={unidadesPlanoSelecionado}
                        step={1}
                        value={quantidadeConsumidaPlano}
                        onChange={(e) => setQuantidadeConsumidaPlano(
                          Math.min(unidadesPlanoSelecionado, Math.max(0, Math.floor(Number(e.target.value || 0)))),
                        )}
                        disabled={savingPlano || !planoSelecionado}
                      />
                    </div>
                    <div className="rounded-lg bg-amber-50 border border-amber-100 px-3 py-2 text-sm">
                      <div className="text-xs text-amber-700 font-semibold">Saldo inicial</div>
                      <div className="font-bold text-primary">
                        {Math.max(0, unidadesPlanoSelecionado - Number(quantidadeConsumidaPlano || 0))} de {unidadesPlanoSelecionado} marmitas
                      </div>
                    </div>
                  </div>
                )
              )}
            </div>

            <div className="rounded-xl border border-border/70 p-3 space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <Label htmlFor="incluirTaxaPlano" className="text-sm font-semibold cursor-pointer">
                      Adicionar taxinhas de entrega?
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Valor de cada taxa: R$ {currency(valorTaxaPlanoUnitario)}
                    </p>
                  </div>
                  <Checkbox
                    id="incluirTaxaPlano"
                    checked={incluirTaxaPlano}
                    onCheckedChange={(v) => setIncluirTaxaPlano(!!v)}
                    disabled={savingPlano}
                  />
                </div>

                {incluirTaxaPlano && (
                  <div className="grid grid-cols-1 sm:grid-cols-[160px_1fr] gap-3 items-end">
                    <div className="space-y-1.5">
                      <Label htmlFor="quantidadeTaxasPlano" className="text-xs text-muted-foreground">
                        Quantidade
                      </Label>
                      <Input
                        id="quantidadeTaxasPlano"
                        type="number"
                        min={0}
                        step={1}
                        value={quantidadeTaxasPlano}
                        onChange={(e) =>
                          setQuantidadeTaxasPlano(Math.max(0, Math.floor(Number(e.target.value || 0))))
                        }
                        disabled={savingPlano}
                      />
                    </div>
                    <div className="rounded-lg bg-emerald-50 border border-emerald-100 px-3 py-2 text-sm">
                      <div className="text-xs text-emerald-700 font-semibold">Taxas de entrega</div>
                      <div className="font-bold text-primary">
                        {`${quantidadeTaxasPlanoFinal} x R$ ${currency(valorTaxaPlanoUnitario)} = R$ ${currency(valorTaxasPlanoTotal)}`}
                      </div>
                    </div>
                  </div>
                )}
              </div>

            <div className="rounded-xl border border-primary/10 bg-primary/5 p-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Plano</span>
                <span className="font-semibold">R$ {currency(valorPlanoSelecionado)}</span>
              </div>
              {valorTaxasPlanoTotal > 0 && (
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Taxas de entrega</span>
                  <span className="font-semibold">R$ {currency(valorTaxasPlanoTotal)}</span>
                </div>
              )}
              {valorAdicionaisPlano > 0 && (
                <div className="mt-1 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Adicionais incluídos</span>
                  <span className="font-semibold">R$ {currency(valorAdicionaisPlano)}</span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-primary/10 pt-3">
                <span className="font-bold text-primary">Total</span>
                <span className="text-xl font-extrabold text-primary">R$ {currency(valorTotalPlanoCliente)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setModalPlanoOpen(false)} disabled={savingPlano}>
                Cancelar
              </Button>
              <Button onClick={handleVincularPlanoCliente} disabled={savingPlano || !clienteSelecionado || !planoSelecionado}>
                {savingPlano ? "Vinculando..." : "Vincular plano"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={modalNovoPedidoOpen} onOpenChange={setModalNovoPedidoOpen}>
        <DialogContent className="max-w-6xl max-h-[92vh] overflow-hidden flex flex-col p-0">
          <DialogHeader className="px-6 pt-6 pb-2 border-b">
            <DialogTitle className="font-serif text-2xl text-primary">
              {formItem.id
                ? "Editar item"
                : formItem.tipoItem === "SALGADO"
                  ? "Adicionar Salgado ao Pedido"
                  : formItem.tipoItem === "CONGELADA"
                    ? "Adicionar Congelada ao Pedido"
                  : "Adicionar Marmita ao Pedido"}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto px-6 py-6">
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-8 items-start">
              {/* LADO ESQUERDO: FORMULÁRIO */}
              <div className="space-y-6">
                <div className="p-5 rounded-2xl bg-muted/30 border border-border/50 relative overflow-hidden space-y-4">
                  <div>
                    <Label className="text-[10px] uppercase text-muted-foreground font-bold tracking-wider mb-1 block">Para quem é este item?</Label>
                    <div className="font-medium text-lg">{clienteSelecionado?.nome || "Selecione um cliente antes"}</div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_170px] gap-4 relative z-10">
                    <div className="space-y-2">
                      <Label>Nome na Etiqueta / Subpedido</Label>
                      <Input
                        value={formItem.destinatarioNome}
                        onChange={(e) =>
                          setFormItem((prev) => ({
                            ...prev,
                            destinatarioNome: e.target.value,
                          }))
                        }
                        placeholder="Ex.: João / Maria / Criança"
                        className="bg-background border-muted-foreground/20 h-11"
                        disabled={formItem.tipoItem !== "SALGADO" && hasItensNoGrupoAtual && !formItem.id}
                      />
                      {formItem.tipoItem !== "SALGADO" && hasItensNoGrupoAtual && !formItem.id && (
                        <p className="text-[10px] text-muted-foreground">
                          Nome travado para manter este subpedido no mesmo destinatário.
                        </p>
                      )}
                    </div>

                    {formItem.tipoItem === "SALGADO" && !formItem.id ? (
                      <div className="space-y-2">
                        <Label>Quantidade por salgado</Label>
                        <div className="grid gap-3 sm:grid-cols-2">
                          {salgados.map((salgado) => (
                            <div key={salgado.id} className="rounded-xl border bg-background p-3">
                              <Label htmlFor={`qtd-salgado-${salgado.id}`} className="text-sm font-bold">{salgado.nome}</Label>
                              <Input
                                id={`qtd-salgado-${salgado.id}`}
                                type="number"
                                min={0}
                                step={1}
                                value={quantidadesSalgados[salgado.id] || 0}
                                onChange={(event) => setQuantidadesSalgados((atual) => ({
                                  ...atual,
                                  [salgado.id]: Math.max(0, Math.floor(Number(event.target.value || 0))),
                                }))}
                                className="mt-2 h-11"
                              />
                            </div>
                          ))}
                        </div>
                        <p className="text-xs text-muted-foreground">A faixa de preço considera a soma de todos os sabores.</p>
                      </div>
                    ) : formItem.tipoItem === "SALGADO" ? (
                      <div className="text-sm font-semibold">{formItem.salgadoNome}</div>
                    ) : formItem.tipoItem === "CONGELADA" && !formItem.id ? (
                      <div className="space-y-4 md:col-span-2">
                        <div className="space-y-2">
                          <Label className="text-xs font-bold uppercase text-muted-foreground">Filtrar por Tamanho</Label>
                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant={tamanhoFiltroCongelada === "" ? "default" : "outline"}
                              size="sm"
                              className="h-8 rounded-lg text-xs font-bold"
                              onClick={() => setTamanhoFiltroCongelada("")}
                            >
                              Todos os tamanhos
                            </Button>
                            {tamanhosCongeladaDisponiveis.map((tam) => (
                              <Button
                                key={tam}
                                type="button"
                                variant={tamanhoFiltroCongelada === String(tam) ? "default" : "outline"}
                                size="sm"
                                className="h-8 rounded-lg text-xs font-bold"
                                onClick={() => setTamanhoFiltroCongelada(String(tam))}
                              >
                                {tam}g
                              </Button>
                            ))}
                          </div>
                          <div className="relative mt-2">
                            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                            <Input
                              placeholder="Pesquisar marmita congelada pelo nome..."
                              value={buscaCongelada}
                              onChange={(e) => setBuscaCongelada(e.target.value)}
                              className="pl-9 h-10"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <Label className="text-sm font-bold">Quantidade por congelada</Label>
                            <span className="text-xs text-muted-foreground">{congeladasFiltradas.length} encontrada(s)</span>
                          </div>
                          <div className="divide-y overflow-hidden rounded-xl border bg-background max-h-[350px] overflow-y-auto">
                            {congeladasFiltradas.map((congelada) => {
                              const qtdAtual = Number(quantidadesCongeladas[congelada.id] || 0);
                              return (
                                <div key={congelada.id} className="grid grid-cols-[1fr_auto] items-center gap-4 p-3 hover:bg-slate-50">
                                  <div>
                                    <p className="text-sm font-bold text-slate-800">{congelada.nome}</p>
                                    <p className="text-xs text-muted-foreground">{congelada.tamanhoGramas}g · Estoque: {congelada.quantidade}</p>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg"
                                      onClick={() => setQuantidadesCongeladas((atual) => ({
                                        ...atual,
                                        [congelada.id]: Math.max(0, Number(atual[congelada.id] || 0) - 1),
                                      }))}
                                      disabled={qtdAtual <= 0}
                                    >
                                      <Minus className="h-3 w-3" />
                                    </Button>
                                    <Input
                                      id={`qtd-congelada-${congelada.id}`}
                                      type="number"
                                      min={0}
                                      max={congelada.quantidade}
                                      step={1}
                                      value={qtdAtual}
                                      onChange={(event) => setQuantidadesCongeladas((atual) => ({
                                        ...atual,
                                        [congelada.id]: Math.max(0, Math.min(congelada.quantidade, Math.floor(Number(event.target.value || 0)))),
                                      }))}
                                      className="h-8 w-14 text-center font-bold"
                                    />
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="icon"
                                      className="h-8 w-8 rounded-lg"
                                      onClick={() => setQuantidadesCongeladas((atual) => ({
                                        ...atual,
                                        [congelada.id]: Math.min(congelada.quantidade, Number(atual[congelada.id] || 0) + 1),
                                      }))}
                                      disabled={qtdAtual >= congelada.quantidade}
                                    >
                                      <Plus className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                            {congeladasFiltradas.length === 0 && (
                              <p className="p-6 text-center text-sm text-muted-foreground">
                                Nenhuma congelada encontrada para os filtros selecionados.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : formItem.tipoItem === "CONGELADA" ? (
                      <div className="space-y-2">
                        <Label>Congelada</Label>
                        <Select
                          value={formItem.congeladaId || ""}
                          onValueChange={(v) => {
                            const congelada = congeladas.find((c) => c.id === v);
                            setFormItem((prev) => ({
                              ...prev,
                              congeladaId: v,
                              congeladaNome: congelada?.nome || "",
                              precoUnit: 0,
                            }));
                          }}
                        >
                          <SelectTrigger className="bg-background border-muted-foreground/20 h-11">
                            <SelectValue placeholder="Selecione a congelada" />
                          </SelectTrigger>
                          <SelectContent>
                            {congeladas.filter((congelada) => Number(congelada.quantidade || 0) > 0 || congelada.id === formItem.congeladaId).map((congelada) => (
                              <SelectItem key={congelada.id} value={congelada.id}>
                                {congelada.tamanhoGramas}g - {congelada.nome} - estoque {congelada.quantidade}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Label>Tamanho</Label>
                        <Select
                          value={formItem.tipoItem === "PERSONALIZADA" ? "__personalizado__" : formItem.tamanhoId}
                          onValueChange={(v) => {
                            if (v === "__personalizado__") {
                              setFormItem((prev) => ({
                                ...prev,
                                ...defaultsPersonalizada(),
                                tipoItem: "PERSONALIZADA",
                                tamanhoId: "",
                                tamanhoLabel: "",
                                opcaoId: "",
                                opcaoNome: "",
                              }));
                            } else {
                              const tamanho = tamanhos.find((t) => t.id === v);
                              if (hasItensNoGrupoAtual && !formItem.id && formItem.tipoItem !== "PERSONALIZADA") {
                                alterarTamanhoDoPedido(currentGroupId, v);
                              }
                              setFormItem((prev) => ({
                                ...prev,
                                tipoItem: "PADRAO",
                                tamanhoId: v,
                                tamanhoLabel: tamanho?.nome || "",
                              }));
                            }
                          }}
                        >
                          <SelectTrigger className="bg-background border-muted-foreground/20 h-11">
                            <SelectValue placeholder="Selecione o tamanho" />
                          </SelectTrigger>
                          <SelectContent>
                            {tamanhos.map((t) => (
                              <SelectItem key={t.id} value={t.id}>
                                {t.nome}
                              </SelectItem>
                            ))}
                            <SelectItem value="__personalizado__">Personalizado</SelectItem>
                          </SelectContent>
                        </Select>
                        {hasItensNoGrupoAtual && !formItem.id && formItem.tipoItem !== "PERSONALIZADA" && (
                          <p className="text-[10px] text-muted-foreground">
                            Ao alterar, todas as marmitas deste subpedido serão atualizadas para o novo tamanho.
                          </p>
                        )}
                      </div>
                    )}

                    {formItem.tipoItem !== "PADRAO" && (formItem.id || (formItem.tipoItem !== "SALGADO" && formItem.tipoItem !== "CONGELADA")) && (
                    <div className="space-y-2">
                      <Label>Quantidade</Label>
                      <div className="grid grid-cols-[36px_minmax(0,1fr)_36px] gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-11 w-9"
                          onClick={() =>
                            setFormItem((prev) => ({
                              ...prev,
                              quantidade: Math.max(1, Number(prev.quantidade || 1) - 1),
                            }))
                          }
                        >
                          <Minus className="h-4 w-4" />
                        </Button>

                        <Input
                          type="number"
                          min={1}
                          className="h-11 text-center"
                          value={formItem.quantidade}
                          onChange={(e) =>
                            setFormItem((prev) => ({
                              ...prev,
                              quantidade: Math.max(1, Number(e.target.value || 1)),
                            }))
                          }
                        />

                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          className="h-11 w-9"
                          onClick={() =>
                            setFormItem((prev) => ({
                              ...prev,
                              quantidade: Number(prev.quantidade || 1) + 1,
                            }))
                          }
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    )}
                  </div>
                  
                  {(() => {
                    if (formItem.tipoItem === "SALGADO") return null;
                    const temPlanoCompativel = planosVisiveisCliente.some((p: any) =>
                      planoClienteTemItemCompativel(p, formItem),
                    );
                    // Na edição, mantém o controle visível para permitir devolver um
                    // consumo antigo mesmo quando o cliente já não possui saldo ativo.
                    if (!temPlanoCompativel && !formItem.usarPlano) return null;
                    return (
                      <div className="mt-4 flex items-center justify-between p-3 rounded-lg bg-green-50 border border-green-100">
                         <div className="space-y-0.5">
                            <Label htmlFor="itemUsarPlano" className="text-sm font-semibold text-green-900 cursor-pointer">Usar saldo do plano</Label>
                            <p className="text-[10px] text-green-700">Abate este item do plano do cliente.</p>
                         </div>
                         <Checkbox 
                            id="itemUsarPlano" 
                            checked={formItem.usarPlano}
                            disabled={hasItensNoGrupoAtual && !formItem.id}
                            onCheckedChange={(v) => {
                               setUsarPlanoEscolhidoManualmente(true);
                               const usarPlano = !!v;
                               const itemComPlano = { ...formItem, usarPlano };
                               if (usarPlano && !canUsePlanoForItem(itemComPlano)) {
                                 toast.error("Plano não encontrado", {
                                   description: "O cliente não tem um plano compatível com este tamanho.",
                                 });
                                 return;
                               }
                               setFormItem(prev => ({ ...prev, usarPlano }));
                            }}
                         />
                      </div>
                    );
                  })()}
                </div>



                {formItem.tipoItem === "SALGADO" ? (
                  <div className="rounded-xl border border-secondary/20 bg-secondary/5 p-4 text-sm text-muted-foreground">
                    <span className="font-semibold text-primary">Salgados selecionados:</span>{" "}
                    {formItem.id
                      ? `${formItem.quantidade}x ${formItem.salgadoNome}`
                      : salgados
                          .map((salgado) => ({
                            nome: salgado.nome,
                            quantidade: Math.max(0, Number(quantidadesSalgados[salgado.id] || 0)),
                          }))
                          .filter((item) => item.quantidade > 0)
                          .map((item) => `${item.quantidade}x ${item.nome}`)
                          .join(" · ") || "Informe a quantidade de cada salgado acima"}.
                  </div>
                ) : formItem.tipoItem === "CONGELADA" ? (
                  <div className="rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
                    <span className="font-semibold">Congelada selecionada:</span>{" "}
                    {formItem.congeladaNome || "Escolha uma congelada acima"}.
                    {formItem.congeladaId && (() => {
                      const estoque = congeladas.find((c) => c.id === formItem.congeladaId)?.quantidade ?? 0;
                      return <span className="ml-1">Estoque disponível: {estoque}.</span>;
                    })()}
                  </div>
                ) : formItem.tipoItem === "PADRAO" ? (
                  <div className="space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50/30 p-4">
                    <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                      <div>
                        <Label className="text-base font-bold text-slate-800">Monte as marmitas</Label>
                        <p className="text-xs text-muted-foreground">
                          Pesquise e ajuste as quantidades. O pedido atualiza na hora.
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          size="sm"
                          variant={filtroCatalogo === "TODAS" ? "default" : "outline"}
                          onClick={() => setFiltroCatalogo("TODAS")}
                        >
                          Todas
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant={filtroCatalogo === "PEDIDO" ? "default" : "outline"}
                          onClick={() => setFiltroCatalogo("PEDIDO")}
                        >
                          No pedido
                          <Badge variant="secondary" className="ml-2">
                            {Object.values(formItem.id ? quantidadeCatalogoIncluindoEdicaoPorOpcao : quantidadeCatalogoPorOpcao).reduce((acc, quantidade) => acc + quantidade, 0)}
                          </Badge>
                        </Button>
                      </div>
                    </div>

                    <div className="relative">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        value={buscaMarmita}
                        onChange={(event) => setBuscaMarmita(event.target.value)}
                        placeholder="Buscar marmita por nome. Ex.: arroz integral frango"
                        className="h-11 bg-white pl-10 pr-10"
                      />
                      {buscaMarmita && (
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="absolute right-1.5 top-1/2 h-8 w-8 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          onClick={() => setBuscaMarmita("")}
                          title="Limpar busca"
                          aria-label="Limpar busca"
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant={categoriaCatalogo === "TODAS" ? "default" : "outline"}
                        className="h-7 rounded-full px-3 text-xs"
                        onClick={() => setCategoriaCatalogo("TODAS")}
                      >
                        Todas categorias
                      </Button>
                      {categoriasCatalogo.map((categoria) => (
                        <Button
                          key={categoria.value}
                          type="button"
                          size="sm"
                          variant={categoriaCatalogo === categoria.value ? "default" : "outline"}
                          className="h-7 rounded-full px-3 text-xs"
                          onClick={() => setCategoriaCatalogo(categoria.value)}
                        >
                          {categoria.label}
                        </Button>
                      ))}
                    </div>

                    <div className="max-h-[42vh] space-y-1 overflow-y-auto pr-1 custom-scrollbar">
                      {opcoesPadraoFiltradas.map((opcao) => {
                        const quantidade = formItem.id
                          ? quantidadeCatalogoIncluindoEdicaoPorOpcao[opcao.id] || 0
                          : quantidadeCatalogoPorOpcao[opcao.id] || 0;
                        const editandoEstaOpcao = !!formItem.id && String(formItem.opcaoId || "") === String(opcao.id);
                        return (
                          <div
                            key={opcao.id}
                            className={cn(
                              "flex items-center gap-2 rounded-lg border bg-white px-3 py-2 transition-colors",
                              quantidade > 0 || editandoEstaOpcao ? "border-emerald-300 bg-emerald-50/60" : "border-slate-200 hover:border-emerald-200",
                            )}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-slate-800">{opcao.nome}</div>
                              <div className="text-[10px] text-muted-foreground">
                                {editandoEstaOpcao && itemTemTroca(formItem)
                                  ? `${quantidade || formItem.quantidade} no pedido com troca`
                                  : quantidade > 0
                                    ? `${quantidade} no pedido`
                                    : "Ainda não adicionada"}
                              </div>
                            </div>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              className="h-7 w-7 text-muted-foreground hover:text-primary"
                              onClick={() => abrirTrocasParaOpcao(opcao)}
                              title="Adicionar com substituições"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <div className="grid grid-cols-[30px_36px_30px] items-center gap-1">
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="h-7 w-7"
                                disabled={quantidade === 0}
                                onClick={() => ajustarQuantidadeMarmitaCatalogo(opcao, -1)}
                              >
                                <Minus className="h-4 w-4" />
                              </Button>
                              <div className="text-center text-sm font-extrabold tabular-nums text-emerald-700">{quantidade}</div>
                              <Button
                                type="button"
                                size="icon"
                                className="h-7 w-7 bg-emerald-600 text-white hover:bg-emerald-700"
                                onClick={() => ajustarQuantidadeMarmitaCatalogo(opcao, 1)}
                              >
                                <Plus className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                      {opcoesPadraoFiltradas.length === 0 && (
                        <div className="rounded-xl border border-dashed bg-white p-8 text-center text-sm text-muted-foreground">
                          Nenhuma marmita encontrada com essa busca.
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed bg-white/70 p-3">
                      <p className="text-xs text-muted-foreground">
                        Para exceções, use o ícone de lápis na linha da marmita desejada.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-4 rounded-2xl border border-emerald-100 bg-emerald-50/30 p-4">
                      <div>
                        <Label className="text-base font-bold text-slate-800">Escolha a marmita do cardápio</Label>
                        <p className="text-xs text-muted-foreground">
                          Os ingredientes vêm da marmita escolhida. Na personalizada, você altera somente as gramaturas.
                        </p>
                      </div>

                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                        <Input
                          value={buscaMarmita}
                          onChange={(event) => setBuscaMarmita(event.target.value)}
                          placeholder="Buscar marmita por nome. Ex.: arroz integral frango"
                          className="h-11 bg-white pl-10"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant={categoriaCatalogo === "TODAS" ? "default" : "outline"}
                          className="h-7 rounded-full px-3 text-xs"
                          onClick={() => setCategoriaCatalogo("TODAS")}
                        >
                          Todas categorias
                        </Button>
                        {categoriasCatalogo.map((categoria) => (
                          <Button
                            key={categoria.value}
                            type="button"
                            size="sm"
                            variant={categoriaCatalogo === categoria.value ? "default" : "outline"}
                            className="h-7 rounded-full px-3 text-xs"
                            onClick={() => setCategoriaCatalogo(categoria.value)}
                          >
                            {categoria.label}
                          </Button>
                        ))}
                      </div>

                      <div className="max-h-[260px] space-y-1 overflow-y-auto pr-1 custom-scrollbar">
                        {opcoesPersonalizadasFiltradas.map((opcao) => {
                          const selecionada = String(formItem.opcaoId || "") === String(opcao.id);
                          return (
                            <div
                              key={opcao.id}
                              className={cn(
                                "rounded-lg border bg-white transition-colors",
                                selecionada
                                  ? "border-emerald-500 bg-emerald-50 ring-1 ring-emerald-300"
                                  : "border-slate-200 hover:border-emerald-300",
                              )}
                            >
                              <button
                                type="button"
                                onClick={() => selecionarOpcaoPersonalizada(opcao)}
                                className="flex w-full items-center justify-between px-3 py-3 text-left"
                              >
                                <div>
                                  <div className="text-sm font-semibold text-slate-800">{opcao.nome}</div>
                                  <div className="text-[10px] text-muted-foreground">
                                    {selecionada ? "Gramagens abertas" : "Clique para informar as gramagens"}
                                  </div>
                                </div>
                                {selecionada ? <ChevronDown className="h-4 w-4 text-emerald-600" /> : <Plus className="h-4 w-4 text-emerald-600" />}
                              </button>

                              {selecionada && (
                                <div className="border-t border-emerald-200 px-3 py-3">
                                  <div className="grid gap-3 md:grid-cols-2">
                                    {renderIngredientePersonalizada({ label: "Carboidrato", items: carboidratos, idKey: "carboId", nomeKey: "carboNome", gramasKey: "carboGramas", optional: true })}
                                    {renderIngredientePersonalizada({ label: "Proteína", items: proteinas, idKey: "proteinaId", nomeKey: "proteinaNome", gramasKey: "proteinaGramas", optional: true })}
                                    {renderIngredientePersonalizada({ label: "Legumes", items: legumes, idKey: "legumeId", nomeKey: "legumeNome", gramasKey: "legumeGramas", optional: true })}
                                    {renderIngredientePersonalizada({ label: "Feijão", items: feijoes, idKey: "feijaoId", nomeKey: "feijaoNome", gramasKey: "feijaoGramas", optional: true })}
                                    <div className="space-y-3">
                                      <div className="space-y-2">
                                        <Label>Complemento?</Label>
                                        <Select
                                          value={incluirComplementoPersonalizada ? "SIM" : "NAO"}
                                          onValueChange={(value) => {
                                            const incluir = value === "SIM";
                                            setIncluirComplementoPersonalizada(incluir);
                                            setFormItem((prev) => {
                                              if (!incluir) {
                                                return {
                                                  ...prev,
                                                  complementoId: "",
                                                  complementoNome: "",
                                                  complementoGramas: 0,
                                                };
                                              }

                                              const opcaoAtual = opcoesPadrao.find((opcaoAtual) => String(opcaoAtual.id) === String(prev.opcaoId));
                                              const complementoPadrao = opcaoAtual?.preparos?.find((preparo) => preparo.tipo === "COMPLEMENTO");
                                              return {
                                                ...prev,
                                                complementoId: complementoPadrao?.preparoId || prev.complementoId || "",
                                                complementoNome: complementoPadrao?.nome || prev.complementoNome || "",
                                              };
                                            });
                                          }}
                                        >
                                          <SelectTrigger className="h-11 bg-white">
                                            <SelectValue />
                                          </SelectTrigger>
                                          <SelectContent>
                                            <SelectItem value="SIM">Sim</SelectItem>
                                            <SelectItem value="NAO">Não</SelectItem>
                                          </SelectContent>
                                        </Select>
                                      </div>
                                      {incluirComplementoPersonalizada && renderIngredientePersonalizada({
                                        label: "Complemento",
                                        items: complementos,
                                        idKey: "complementoId",
                                        nomeKey: "complementoNome",
                                        gramasKey: "complementoGramas",
                                        optional: true,
                                      })}
                                    </div>
                                  </div>
                                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                                    <div className="rounded-md border bg-white px-3 py-2 text-sm font-bold text-emerald-700">
                                      Total: {totalGramasPersonalizada}g
                                    </div>
                                    {!formItem.id && (
                                      <Button type="button" onClick={() => addPedidoNaLista(false)} className="h-9 rounded-lg px-4">
                                        <Plus className="mr-1.5 h-4 w-4" />
                                        Adicionar
                                      </Button>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {!formItem.opcaoId && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        Selecione uma marmita acima para abrir as gramagens.
                      </div>
                    )}
                  </div>
                )}

                {formItem.tipoItem !== "CONGELADA" && <div className="space-y-2">
                  <Label>Observação para a cozinha</Label>
                  <Textarea
                    value={formItem.observacaoItem}
                    onChange={(e) =>
                      setFormItem((prev) => ({
                        ...prev,
                        observacaoItem: e.target.value,
                      }))
                    }
                    placeholder="Ex.: sem cebola, carne mais passada, separar talher..."
                  />
                </div>}
              </div>

              {/* LADO DIREITO: RESUMO DO PEDIDO (SIDEBAR) */}
              <aside className="lg:sticky lg:top-0 space-y-4">
                {itensDoGrupoAtual.length > 0 ? (
                  <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-4 shadow-sm flex flex-col max-h-[60vh]">
                    <div className="text-[10px] font-extrabold uppercase tracking-widest text-emerald-700 mb-4 flex items-center justify-between">
                      <span>Total de marmitas no pedido</span>
                      <Badge className="bg-emerald-600 hover:bg-emerald-700">
                        {itensDoGrupoAtual
                          .filter((item) => item.tipoItem !== "SALGADO")
                          .reduce((total, item) => total + Number(item.quantidade || 0), 0)}
                      </Badge>
                    </div>
                    
                    <div className="space-y-2 overflow-y-auto pr-2 custom-scrollbar flex-1">
                      {itensDoGrupoAtual.map((it) => (
                        <div
                          key={it.id}
                          className="flex flex-col gap-1 bg-white border border-emerald-100 rounded-xl p-3 text-xs shadow-sm hover:border-emerald-300 transition-all group"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="font-bold text-slate-800 leading-tight">
                              {it.quantidade}x {getNomeItem(it)}
                            </span>
                            {it.usarPlano && (
                              <Badge className="h-4 px-1 text-[8px] bg-green-500 hover:bg-green-600 border-none font-black text-white shrink-0">PLANO</Badge>
                            )}
                            {it.tipoItem === "SALGADO" && (
                              <Badge variant="outline" className="h-4 px-1 text-[8px] border-slate-200 bg-slate-50 text-slate-600 font-black shrink-0">SALGADO</Badge>
                            )}
                            {it.tipoItem === "CONGELADA" && (
                              <Badge variant="outline" className="h-4 px-1 text-[8px] border-sky-200 bg-sky-50 text-sky-700 font-black shrink-0">CONGELADA</Badge>
                            )}
                            {itemTemTroca(it) && (
                              <Badge variant="outline" className="h-4 px-1 text-[8px] border-amber-200 bg-amber-50 text-amber-700 font-black shrink-0">TROCA</Badge>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5 flex-wrap">
                            {it.tamanhoLabel && it.tipoItem !== "SALGADO" && (
                              <Badge variant="secondary" className="text-[9px] h-3.5 px-1 font-medium uppercase tracking-tighter">{it.tamanhoLabel}</Badge>
                            )}
                          </div>

                          <div className="mt-2 flex items-center gap-1">
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => Number(it.quantidade || 0) <= 1 ? removeItem(it.id) : changeItemQty(it.id, -1)}
                            >
                              <Minus className="h-3 w-3" />
                            </Button>
                            <Input
                              type="number"
                              min={1}
                              value={it.quantidade}
                              onChange={(event) => setItemQty(it.id, Number(event.target.value || 1))}
                              className="h-7 w-12 px-1 text-center text-xs font-bold"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-7 w-7"
                              onClick={() => changeItemQty(it.id, 1)}
                            >
                              <Plus className="h-3 w-3" />
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="ml-auto h-7 w-7 text-muted-foreground hover:text-destructive"
                              onClick={() => removeItem(it.id)}
                            >
                              <Trash className="h-3 w-3" />
                            </Button>
                          </div>

                          {it.tipoItem === "PERSONALIZADA" && (() => {
                            const partes = [
                              it.carboNome && it.carboGramas ? `${it.carboNome} ${it.carboGramas}g` : null,
                              it.proteinaNome && it.proteinaGramas ? `${it.proteinaNome} ${it.proteinaGramas}g` : null,
                              it.legumeNome && it.legumeGramas && !it.zerarLegume ? `${it.legumeNome} ${it.legumeGramas}g` : null,
                              it.feijaoNome && it.feijaoGramas && it.adicionarFeijao ? `${it.feijaoNome} ${it.feijaoGramas}g` : null,
                              it.complementoNome && it.complementoGramas ? `${it.complementoNome} ${it.complementoGramas}g` : null,
                            ].filter(Boolean);
                            if (partes.length === 0) return null;
                            return (
                              <div className="text-[10px] text-slate-500 leading-relaxed mt-0.5">
                                {partes.map((p, i) => (
                                  <span key={i}>{p}{i < partes.length - 1 && <br />}</span>
                                ))}
                              </div>
                            );
                          })()}

                          {it.tipoItem === "PADRAO" && itemTemTroca(it) && (() => {
                            const partes = [
                              it.trocaCarboNome ? `Troca carbo: ${it.trocaCarboNome}` : null,
                              it.trocaProteinaNome ? `Troca proteína: ${it.trocaProteinaNome}` : null,
                              !it.zerarLegume && it.trocaLegumeNome ? `Troca legume: ${it.trocaLegumeNome}` : null,
                              it.zerarLegume ? "Sem legume" : null,
                              it.adicionarFeijao ? "Com feijão" : null,
                              it.adicionarPure ? "Com purê" : null,
                              it.adicionarLegumes ? "Com legumes adicionais" : null,
                              it.adicionarArroz ? "Com arroz adicional" : null,
                            ].filter(Boolean);
                            return (
                              <div className="text-[10px] text-amber-700 leading-relaxed mt-0.5">
                                {partes.map((p, i) => (
                                  <span key={i}>{p}{i < partes.length - 1 && <br />}</span>
                                ))}
                              </div>
                            );
                          })()}
                          
                          {it.destinatarioNome && it.destinatarioNome !== getNomeItem(it) && (
                            <div className="text-[10px] text-muted-foreground flex items-center gap-1 italic mt-0.5">
                              <User className="h-2.5 w-2.5 opacity-60" />
                              {it.destinatarioNome}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    

                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-muted p-8 text-center bg-muted/5 flex flex-col items-center gap-3">
                    <div className="p-3 bg-muted/10 rounded-full">
                      <Plus className="h-6 w-6 text-muted-foreground opacity-40" />
                    </div>
                    <p className="text-xs text-muted-foreground font-medium">O seu pedido aparecerá aqui à medida que você adicionar itens.</p>
                  </div>
                )}


              </aside>
            </div>
          </div>

          <DialogFooter className="px-6 py-4 border-t bg-muted/30 flex flex-row items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setModalNovoPedidoOpen(false)}
              className="rounded-xl"
            >
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => {
                if ((formItem.tipoItem === "PADRAO" || formItem.tipoItem === "PERSONALIZADA") && !formItem.id) {
                  setModalNovoPedidoOpen(false);
                  resetFormItem();
                  return;
                }
                if (formItem.tipoItem === "SALGADO" && !formItem.id) adicionarSalgadosSelecionados();
                else if (formItem.tipoItem === "CONGELADA" && !formItem.id) adicionarCongeladasSelecionadas();
                else addPedidoNaLista(true);
              }}
              className="rounded-xl shadow-lg"
            >
              {(formItem.tipoItem === "PADRAO" || formItem.tipoItem === "PERSONALIZADA") && !formItem.id ? "Concluir montagem" : "Salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Substituições da Marmita Opcional */}
      <Dialog open={modalTrocasOpen} onOpenChange={setModalTrocasOpen}>
        <DialogContent className="max-w-3xl overflow-y-auto max-h-[90vh]">
          <DialogHeader>
            <DialogTitle>Substituições da Marmita</DialogTitle>
          </DialogHeader>

          {opcaoSemCarboidrato && (
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm font-medium text-amber-900">
              Essa opção não tem carboidrato, qual gostaria de adicionar?
            </div>
          )}

          <div className="space-y-6 pt-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>{opcaoSemCarboidrato ? "Adicionar carboidrato" : "Trocar carboidrato"}</Label>
                <Select
                  value={formItem.trocaCarboId || ""}
                  onValueChange={(v) => {
                    const item = carboidratos.find((o) => o.id === v);
                    setFormItem((prev) => ({
                      ...prev,
                      trocaCarboId: v,
                      trocaCarboNome: item?.nome || "",
                      adicionarArroz: opcaoSemCarboidrato ? false : prev.adicionarArroz,
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={opcaoSemCarboidrato ? "Escolha o carboidrato" : "Sem troca"} />
                  </SelectTrigger>
                  <SelectContent>
                    {carboidratos.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {formItem.trocaCarboId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto px-0 text-xs"
                    onClick={() =>
                      setFormItem((prev) => ({
                        ...prev,
                        trocaCarboId: "",
                        trocaCarboNome: "",
                      }))
                    }
                  >
                    {opcaoSemCarboidrato ? "Remover adição" : "Limpar troca"}
                  </Button>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label>Trocar proteína</Label>
                <Select
                  value={formItem.trocaProteinaId || ""}
                  onValueChange={(v) => {
                    const item = proteinas.find((o) => o.id === v);
                    setFormItem((prev) => ({
                      ...prev,
                      trocaProteinaId: v,
                      trocaProteinaNome: item?.nome || "",
                    }));
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Sem troca" />
                  </SelectTrigger>
                  <SelectContent>
                    {proteinas.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {formItem.trocaProteinaId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto px-0 text-xs"
                    onClick={() =>
                      setFormItem((prev) => ({
                        ...prev,
                        trocaProteinaId: "",
                        trocaProteinaNome: "",
                      }))
                    }
                  >
                    Limpar troca
                  </Button>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label>{opcaoSemLegumes ? "Adicionar legume" : "Trocar legume"}</Label>
                <Select
                  value={formItem.trocaLegumeId || ""}
                  onValueChange={(v) => {
                    const item = legumes.find((o) => o.id === v);
                    setFormItem((prev) => ({
                      ...prev,
                      trocaLegumeId: v,
                      trocaLegumeNome: item?.nome || "",
                      zerarLegume: false,
                    }));
                  }}
                  disabled={formItem.zerarLegume}
                >
                  <SelectTrigger>
                    <SelectValue
                      placeholder={
                        formItem.zerarLegume
                          ? "Legume zerado"
                          : opcaoSemLegumes
                            ? "Escolha o legume"
                            : "Sem troca"
                      }
                    />
                  </SelectTrigger>
                  <SelectContent>
                    {legumes.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {formItem.trocaLegumeId ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-auto px-0 text-xs"
                    onClick={() =>
                      setFormItem((prev) => ({
                        ...prev,
                        trocaLegumeId: "",
                        trocaLegumeNome: "",
                        zerarLegume: false,
                      }))
                    }
                  >
                    {opcaoSemLegumes ? "Remover adição" : "Limpar troca"}
                  </Button>
                ) : null}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={formItem.zerarLegume}
                onCheckedChange={(checked) =>
                  setFormItem((prev) => ({
                    ...prev,
                    zerarLegume: !!checked,
                    trocaLegumeId: checked ? "" : prev.trocaLegumeId,
                    trocaLegumeNome: checked ? "" : prev.trocaLegumeNome,
                  }))
                }
              />
              <Label className="m-0">Zerar legume</Label>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={formItem.adicionarFeijao}
                onCheckedChange={(checked) =>
                  setFormItem((prev) => ({
                    ...prev,
                    adicionarFeijao: !!checked,
                    adicionarLegumes: checked ? false : prev.adicionarLegumes,
                  }))
                }
              />
              <Label className="m-0">Adicionar feijão (+ R$ 2,00)</Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={!!formItem.adicionarLegumes}
                onCheckedChange={(checked) =>
                  setFormItem((prev) => ({
                    ...prev,
                    adicionarLegumes: !!checked,
                    adicionarFeijao: checked ? false : prev.adicionarFeijao,
                  }))
                }
              />
              <Label className="m-0">Adicionar legumes (+ R$ 2,00)</Label>
            </div>
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={formItem.adicionarPure}
                onCheckedChange={(checked) =>
                  setFormItem((prev) => ({
                    ...prev,
                    adicionarPure: !!checked,
                  }))
                }
              />
              <Label className="m-0">Adicionar purê (+ R$ 2,00)</Label>
            </div>

            <div className="flex items-center gap-3 rounded-lg border p-3">
              <Checkbox
                checked={!!formItem.adicionarArroz}
                onCheckedChange={(checked) =>
                  setFormItem((prev) => ({ ...prev, adicionarArroz: !!checked }))
                }
              />
              <Label className="m-0">Adicionar arroz (+ R$ 2,00)</Label>
            </div>
          </div>

          <DialogFooter className="mt-6">
            <Button type="button" onClick={adicionarMarmitaComTrocas}>
              {formItem.id ? "Salvar substituições" : "Adicionar marmita com substituições"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={importarPedidoOpen} onOpenChange={setImportarPedidoOpen}>
        <DialogContent className="flex max-h-[85vh] max-w-2xl flex-col overflow-hidden p-0">
          <div className="shrink-0 border-b px-6 pb-4 pt-6">
          <DialogHeader><DialogTitle>Importar pedido pendente</DialogTitle></DialogHeader>
            <div className="relative mt-4">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={buscaImportacao}
                onChange={(event) => setBuscaImportacao(event.target.value)}
                placeholder="Pesquisar por nome, telefone ou nº do pedido"
                className="pl-9"
              />
            </div>
          </div>
          {carregandoPedidosPendentes ? <p className="py-8 text-center text-muted-foreground">Carregando pedidos...</p> : null}
          {!carregandoPedidosPendentes && pedidosPendentesCliente.length === 0 ? <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground">Não há pedidos pendentes para importar.</p> : null}
          {!carregandoPedidosPendentes && pedidosPendentesCliente.length > 0 && pedidosPendentesFiltrados.length === 0 ? <p className="m-6 rounded-lg border border-dashed p-6 text-center text-muted-foreground">Nenhum pedido encontrado para essa busca.</p> : null}
          <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-6 py-4">
            {pedidosPendentesFiltrados.map((pedido) => {
              const importado = pedidosPublicosIds.includes(Number(pedido.id));
              const nomeImportacao = nomesImportacao[Number(pedido.id)] ?? String(pedido.nome || "");
              return (
              <div key={pedido.id} className={cn("space-y-3 rounded-lg border p-3", importado && "border-emerald-300 bg-emerald-50 opacity-70")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0"><p className="font-bold">Pedido #{pedido.id} · {pedido.tamanhoLabel}</p><p className="truncate text-sm font-medium">{pedido.nome || "Sem nome"} · {pedido.telefone || "Sem telefone"}</p><p className="text-xs text-muted-foreground">{new Date(pedido.createdAt).toLocaleString("pt-BR")}</p></div>
                  <Badge>{importado ? "Importado" : [
                    `${([...(pedido.itens?.escolhas || []), ...(pedido.itens?.congeladas || [])]).reduce((acc: number, item: any) => acc + Number(item.quantidade || 0), 0)} marmitas`,
                    pedido.itens?.salgados?.length ? `${pedido.itens.salgados.reduce((acc: number, item: any) => acc + Number(item.quantidade || 0), 0)} salgados` : "",
                  ].filter(Boolean).join(" + ")}</Badge>
                </div>
                <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
                  <div className="space-y-1">
                    <Label htmlFor={`nome-importacao-${pedido.id}`} className="text-xs">Nome na etiqueta / subpedido</Label>
                    <Input
                      id={`nome-importacao-${pedido.id}`}
                      value={nomeImportacao}
                      disabled={importado}
                      onChange={(event) => setNomesImportacao((atual) => ({
                        ...atual,
                        [Number(pedido.id)]: event.target.value,
                      }))}
                      placeholder="Informe o nome para a etiqueta"
                    />
                  </div>
                  <Button type="button" disabled={importado || !nomeImportacao.trim()} onClick={() => importarPedidoPublico(pedido)}>
                    {importado ? "Importado" : "Importar"}
                  </Button>
                </div>
              </div>
            )})}
          </div>
          <div className="shrink-0 border-t bg-slate-50 px-6 py-3"><p className="text-xs text-muted-foreground">Você pode importar vários pedidos. Todos sairão dos pendentes após salvar o agendamento.</p></div>
        </DialogContent>
      </Dialog>

      <ClienteFormDialog
        open={clienteDialogOpen}
        onOpenChange={setClienteDialogOpen}
        title={clienteSelecionado ? "Editar Cliente" : "Novo Cliente"}
        saving={savingCliente}
        initialValue={clienteFormInitialValue}
        onSubmit={async (payload) => {
          if (clienteSelecionado && onUpdateCliente) {
            return onUpdateCliente(Number(clienteSelecionado.id), payload);
          }
          if (!onCreateCliente) return null;
          return onCreateCliente(payload);
        }}
        onCreated={(created) => {
          if (created?.id) {
            setClienteId(String(created.id));
          }
        }}
      />
    </>
  );
}
