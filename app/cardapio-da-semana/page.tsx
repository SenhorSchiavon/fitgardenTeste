"use client";

import { isAdicionalAvulso } from "@/lib/classificacao-salgados";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, ChevronDown, ClipboardList, Leaf, MessageCircle, Minus, Plus, Send, ShoppingBasket, Soup, Star, User, Utensils } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { isMobileWhatsAppDevice, openWhatsApp } from "@/lib/open-whatsapp";
import { cn } from "@/lib/utils";
import { InformacoesCardapio, ReferenciaPersonalizado } from "./informacoes-cardapio";

type OpcaoPublica = {
  id: string;
  nome: string;
  categoria: string;
  descricao?: string | null;
  ordem?: number;
};

type CardapioPublico = {
  salgados?: { id: string; nome: string; preco: number; quantidade: number }[];
  id: number;
  nome: string;
  codigo: string;
  blackFridaySalgados?: { id: string; nome: string; pacote: string; descricao: string }[];
  whatsappNumber?: string | null;
  destinoWhatsApp?: "principal" | "alternativo";
  opcoes: OpcaoPublica[];
};

const TAMANHOS = ["200g", "300g", "400g", "500g", "PERSONALIZADO"] as const;
type TamanhoSelecionado = (typeof TAMANHOS)[number] | "";

function apiUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api";
  return `${base.replace(/\/+$/, "")}${path}`;
}

function normalize(value?: string | null) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .trim();
}

function cleanPhone(value?: string | null) {
  const digits = String(value || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.startsWith("55") ? digits : `55${digits}`;
}

function formatPhoneInput(value: string) {
  let digits = String(value || "").replace(/\D/g, "");
  if (digits.startsWith("55") && digits.length > 11) digits = digits.slice(2);
  digits = digits.slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

function cleanGramas(value?: string | number | null) {
  return String(value ?? "").replace(/\D/g, "").slice(0, 4);
}

function categoryLabel(category: string) {
  const normalized = normalize(category);
  if (!normalized || normalized === "OUTROS" || normalized === "DELETADO") return "FIT - MONTE SUA MARMITA";
  if (normalized.includes("ARROZ")) return "ARROZ PADRÃO";
  if (normalized.includes("PURE")) return "PURÊ PADRÃO";
  if (normalized.includes("SOPA")) return "SOPAS E CALDOS";
  if (normalized === "VEGETARIANA" || normalized === "VEGETARIANO") return "VEGETARIANA";
  return category.toUpperCase();
}

function categoryOrder(category: string) {
  const normalized = normalize(category);
  if (normalized.startsWith("FIT")) return 0;
  if (normalized.includes("ARROZ")) return 1;
  if (normalized.includes("PURE")) return 2;
  if (normalized.includes("LOW")) return 3;
  if (normalized.includes("VEGET")) return 4;
  if (normalized.includes("SOPA") || normalized.includes("CALDO")) return 5;
  return 99;
}

function categoryStyle(category: string) {
  const normalized = normalize(category);
  if (normalized.includes("LOW")) return { icon: Leaf, color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-100" };
  if (normalized.includes("SOPA")) return { icon: Soup, color: "text-orange-700", bg: "bg-orange-50", border: "border-orange-100" };
  if (normalized.includes("VEGET")) return { icon: Leaf, color: "text-teal-700", bg: "bg-teal-50", border: "border-teal-100" };
  if (normalized === "DELETADO" || normalized === "FIT" || normalized === "OUTROS") {
    return { icon: Utensils, color: "text-[#b85b36]", bg: "bg-[#fff7f2]", border: "border-[#f1d7c8]" };
  }
  return { icon: Star, color: "text-[#b85b36]", bg: "bg-[#fff7f2]", border: "border-[#f1d7c8]" };
}

function naoPermitePersonalizacao(opcao: OpcaoPublica) {
  const texto = `${normalize(opcao.nome)} ${normalize(opcao.categoria)}`;
  return /\b(?:SOPA|SOPAS|CANJA|CALDO|CALDOS)\b/.test(texto);
}

function permiteAdicionais(opcao: OpcaoPublica) {
  return !naoPermitePersonalizacao(opcao);
}

function isLowCarbCategory(category: string) {
  return normalize(category).includes("LOW");
}

export default function CardapioDaSemanaPage() {
  const dadosSectionRef = useRef<HTMLElement>(null);
  const [cardapio, setCardapio] = useState<CardapioPublico | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [itensPedido, setItensPedido] = useState<Record<string, number>>({});
  const [feijaoOpcional, setFeijaoOpcional] = useState<Record<string, boolean>>({});
  const [legumesOpcional, setLegumesOpcional] = useState<Record<string, boolean>>({});
  const [tamanhoSelecionado, setTamanhoSelecionado] = useState<TamanhoSelecionado>("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const [personalizada, setPersonalizada] = useState({
    carboGramas: "",
    proteinaGramas: "",
    feijaoGramas: "",
    legumeGramas: "",
  });

  const [quantidadesSalgados, setQuantidadesSalgados] = useState<Record<string, number>>({});
  const totalSalgados = Object.values(quantidadesSalgados).reduce((soma, quantidade) => soma + quantidade, 0);
  const salgadosDisponiveis = (cardapio?.salgados || []).filter((item) => item.quantidade > 0 && !isAdicionalAvulso(item.nome));
  const [blackFriday, setBlackFriday] = useState<Record<string, number>>({});
  const totalPacotes = Object.values(blackFriday).reduce((soma, quantidade) => soma + quantidade, 0);

  const whatsappNumber = cleanPhone(
    cardapio?.whatsappNumber ||
      (cardapio?.destinoWhatsApp === "alternativo" ? "" : process.env.NEXT_PUBLIC_WHATSAPP_PEDIDOS_NUMERO),
  );

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        setLoading(true);
        setError("");
        const destino = new URLSearchParams(window.location.search).get("destino");
        const path = destino === "alternativo" ? "/public/cardapio-semana?destino=alternativo" : "/public/cardapio-semana";
        const res = await fetch(apiUrl(path), { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!res.ok) throw new Error(data?.message || "Não foi possível carregar o cardápio.");
        if (alive) setCardapio(data);
      } catch (e: any) {
        if (alive) setError(e?.message || "Erro ao carregar cardápio.");
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  const opcoes = cardapio?.opcoes || [];
  const personalizadaComCarbo = tamanhoSelecionado === "PERSONALIZADO" && Number(cleanGramas(personalizada.carboGramas)) > 0;
  const opcoesVisiveis = useMemo(() => {
    if (!personalizadaComCarbo) return opcoes;
    return opcoes.filter((opcao) => !isLowCarbCategory(opcao.categoria));
  }, [opcoes, personalizadaComCarbo]);
  const total = useMemo(() => {
    return Object.values(itensPedido).reduce((acc, quantidade) => acc + Number(quantidade || 0), 0);
  }, [itensPedido]);
  const totalFeijaoOpcional = useMemo(() => {
    if (tamanhoSelecionado === "PERSONALIZADO") return 0;
    return opcoes.reduce((acc, opcao) => (
      acc + (permiteAdicionais(opcao) && feijaoOpcional[opcao.id] ? Number(itensPedido[opcao.id] || 0) : 0)
    ), 0);
  }, [feijaoOpcional, itensPedido, opcoes, tamanhoSelecionado]);
  const totalLegumesOpcional = useMemo(() => {
    if (tamanhoSelecionado === "PERSONALIZADO") return 0;
    return opcoes.reduce((acc, opcao) => (
      acc + (permiteAdicionais(opcao) && legumesOpcional[opcao.id] ? Number(itensPedido[opcao.id] || 0) : 0)
    ), 0);
  }, [legumesOpcional, itensPedido, opcoes, tamanhoSelecionado]);

  const grupos = useMemo(() => {
    const map = new Map<string, OpcaoPublica[]>();
    opcoesVisiveis.forEach((opcao) => {
      const label = categoryLabel(opcao.categoria);
      if (!map.has(label)) map.set(label, []);
      map.get(label)!.push(opcao);
    });

    return Array.from(map.entries())
      .map(([categoria, items]) => ({
        categoria,
        items: items.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR", { sensitivity: "base" })),
      }))
      .sort((a, b) => {
        return categoryOrder(a.categoria) - categoryOrder(b.categoria);
      });
  }, [opcoesVisiveis]);

  useEffect(() => {
    if (!personalizadaComCarbo) return;
    const lowCarbIds = new Set(opcoes.filter((opcao) => isLowCarbCategory(opcao.categoria)).map((opcao) => opcao.id));
    if (!lowCarbIds.size) return;

    setItensPedido((atuais) => Object.fromEntries(
      Object.entries(atuais).filter(([id]) => !lowCarbIds.has(id)),
    ));
    setFeijaoOpcional((atuais) => Object.fromEntries(
      Object.entries(atuais).filter(([id]) => !lowCarbIds.has(id)),
    ));
    setLegumesOpcional((atuais) => Object.fromEntries(
      Object.entries(atuais).filter(([id]) => !lowCarbIds.has(id)),
    ));
  }, [opcoes, personalizadaComCarbo]);

  function getItemPedido(id: string) {
    return itensPedido[id] || 0;
  }

  function changeQuantity(id: string, delta: number) {
    if (!tamanhoSelecionado) return;
    const opcao = opcoes.find((item) => item.id === id);
    if (tamanhoSelecionado === "PERSONALIZADO" && opcao && naoPermitePersonalizacao(opcao)) return;

    setItensPedido((prev) => {
      const atual = Number(prev[id] || 0);
      const proximo = Math.max(0, atual + delta);
      if (proximo === 0) {
        setFeijaoOpcional((feijaoPrev) => ({ ...feijaoPrev, [id]: false }));
        setLegumesOpcional((legumesPrev) => ({ ...legumesPrev, [id]: false }));
      }
      return {
        ...prev,
        [id]: proximo,
      };
    });
  }

  function toggleFeijaoOpcional(id: string, checked: boolean) {
    if (!getItemPedido(id)) return;
    const opcao = opcoes.find((item) => item.id === id);
    if (!opcao || !permiteAdicionais(opcao)) return;
    setFeijaoOpcional((prev) => ({ ...prev, [id]: checked }));
    if (checked) {
      setLegumesOpcional((prev) => ({ ...prev, [id]: false }));
    }
  }

  function toggleLegumesOpcional(id: string, checked: boolean) {
    if (!getItemPedido(id)) return;
    const opcao = opcoes.find((item) => item.id === id);
    if (!opcao || !permiteAdicionais(opcao)) return;
    setLegumesOpcional((prev) => ({ ...prev, [id]: checked }));
    if (checked) {
      setFeijaoOpcional((prev) => ({ ...prev, [id]: false }));
    }
  }

  const podeContinuar = total > 0 ? !!tamanhoSelecionado : totalPacotes > 0 || totalSalgados > 0;

  function enviarPedido() {
    if (!podeContinuar) return;
    if (!whatsappNumber) return;

    const personalizadaSanitizada = {
      carboGramas: cleanGramas(personalizada.carboGramas),
      proteinaGramas: cleanGramas(personalizada.proteinaGramas),
      feijaoGramas: cleanGramas(personalizada.feijaoGramas),
      legumeGramas: cleanGramas(personalizada.legumeGramas),
    };

    // Abre no clique para o navegador não bloquear; a URL final recebe o número
    // retornado pelo cadastro do pedido.
    const whatsappWindow = isMobileWhatsAppDevice() ? null : window.open("about:blank", "_blank");

    void (async () => {
    try {
      setEnviando(true);
      setErroEnvio("");
      const res = await fetch(apiUrl("/public/pedidos"), {
        method: "POST",
        headers: { "Content-Type": "application/json", "Cache-Control": "no-cache" },
        body: JSON.stringify({
          cardapioId: cardapio?.id,
          origem: cardapio?.destinoWhatsApp || "principal",
          nome,
          telefone,
          tamanhoLabel: total > 0 ? tamanhoSelecionado : undefined,
          personalizada: personalizadaSanitizada,
          blackFriday,
          salgados: salgadosDisponiveis
            .filter((item) => (quantidadesSalgados[item.id] || 0) > 0)
            .map((item) => ({ salgadoId: Number(item.id), quantidade: quantidadesSalgados[item.id] })),
          itens: opcoes
            .map((opcao) => ({
              opcaoId: Number(opcao.id),
              quantidade: Number(itensPedido[opcao.id] || 0),
              adicionarFeijao: tamanhoSelecionado !== "PERSONALIZADO" && permiteAdicionais(opcao) && !!feijaoOpcional[opcao.id],
              adicionarLegumes: tamanhoSelecionado !== "PERSONALIZADO" && permiteAdicionais(opcao) && !!legumesOpcional[opcao.id],
            }))
            .filter((item) => item.quantidade > 0),
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) throw new Error(data?.message || "Não foi possível registrar o pedido.");
      const text = `Olá, fiz um novo pedido pelo site! 😎\nPedido #${data.id}`;
      openWhatsApp({ phone: whatsappNumber, message: text, desktopWindow: whatsappWindow });
    } catch (e: any) {
      whatsappWindow?.close();
      setErroEnvio(e?.message || "O pedido não pôde ser registrado no sistema agora.");
    } finally {
      setEnviando(false);
    }
    })();
  }

  function continuarParaEnvio() {
    dadosSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderGramasInput(label: string, keyName: "carboGramas" | "proteinaGramas" | "feijaoGramas" | "legumeGramas") {
    return (
      <div className="space-y-2">
        <Label>{label}</Label>
        <Input
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={4}
          value={personalizada[keyName]}
          onChange={(event) => setPersonalizada((prev) => ({ ...prev, [keyName]: cleanGramas(event.target.value) }))}
          placeholder="Somente números"
        />
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#f5f1e9] px-3 py-4 text-[#15332f] sm:px-6 sm:py-8">
      <div className="mx-auto max-w-5xl rounded-[28px] border border-[#e3d8c8] bg-[#fffdf8] p-4 shadow-2xl shadow-black/10 sm:p-8">
        <header className="grid gap-5 sm:grid-cols-[280px_1fr] sm:items-center">
          <div className="flex items-center justify-center overflow-hidden rounded-2xl bg-[#1b413c] p-2 shadow-sm">
            <img src="/brand/fitgarden-logo-04.png" alt="Fit Garden" className="h-auto w-full object-contain" />
          </div>

          <div className="text-center sm:text-left">
            <p className="text-xs font-black uppercase tracking-[0.28em] text-[#b85b36]">Marmitas saudáveis</p>
            <h1 className="mt-1 text-3xl font-black uppercase tracking-tight text-[#14332f] sm:text-5xl">
              Cardápio da Semana
            </h1>
            <p className="mt-2 text-sm font-medium text-[#47625d] sm:text-base">
              Monte seu pedido escolhendo o tamanho e a quantidade de cada marmita.
            </p>
            <InformacoesCardapio />
          </div>

        </header>

        <section className="mt-6 rounded-2xl border-4 border-[#14332f] bg-white p-3 shadow-sm">
          <div className="mb-2 text-xs font-black uppercase tracking-widest text-[#14332f]">É muito fácil pedir:</div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              { icon: CheckCircle2, text: "Escolha um tamanho para as marmitas." },
              { icon: ClipboardList, text: "Informe as quantidades de cada marmita." },
              { icon: Send, text: "Digite nome, telefone e envie." },
            ].map((step, index) => {
              const Icon = step.icon;
              return (
                <div key={step.text} className="flex items-center gap-3 rounded-xl bg-[#f7faf8] p-3">
                  <div className="grid h-9 w-9 place-items-center rounded-full bg-[#14332f] text-sm font-black text-white">{index + 1}</div>
                  <Icon className="h-7 w-7 shrink-0 text-[#14332f]" />
                  <p className="text-sm font-bold leading-snug text-[#14332f]">{step.text}</p>
                </div>
              );
            })}
          </div>
        </section>

        {loading && (
          <div className="mt-8 rounded-2xl border border-dashed p-10 text-center font-semibold text-[#47625d]">
            Carregando cardápio...
          </div>
        )}

        {error && (
          <div className="mt-8 rounded-2xl border border-red-200 bg-red-50 p-5 text-center font-semibold text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && (
          <>
            <section className="mt-6 rounded-2xl border bg-white p-4 shadow-sm">
              <div className="grid gap-4 lg:grid-cols-[260px_1fr] lg:items-start">
                <div className="space-y-2">
                  <Label className="text-base font-black uppercase text-[#14332f]">Tamanho do pedido</Label>
                  <select
                    value={tamanhoSelecionado}
                    onChange={(event) => {
                      const tamanho = event.target.value as TamanhoSelecionado;
                      setTamanhoSelecionado(tamanho);
                      if (tamanho === "PERSONALIZADO") {
                        const bloqueados = new Set(opcoes.filter(naoPermitePersonalizacao).map((opcao) => opcao.id));
                        setItensPedido((atuais) => Object.fromEntries(
                          Object.entries(atuais).filter(([id]) => !bloqueados.has(id)),
                        ));
                      }
                    }}
                    className="h-11 w-full rounded-xl border border-[#d8cbbd] bg-[#fffdf8] px-3 text-sm font-black text-[#14332f]"
                  >
                    <option value="" disabled>
                      Selecionar
                    </option>
                    {TAMANHOS.map((tamanho) => (
                      <option key={tamanho} value={tamanho}>
                        {tamanho}
                      </option>
                    ))}
                  </select>
                  <p className={cn("text-xs font-medium", tamanhoSelecionado ? "text-[#60746f]" : "font-bold text-[#b85b36]")}>
                    {tamanhoSelecionado
                      ? "Todas as marmitas do pedido usam esse tamanho."
                      : "Selecione o tamanho para liberar as quantidades."}
                  </p>
                </div>

                {tamanhoSelecionado === "PERSONALIZADO" && (
                  <div className="rounded-2xl border border-[#e9d8c8] bg-[#fff7f2] p-4">
                    <h2 className="text-sm font-black uppercase tracking-wide text-[#b85b36]">Personalizado</h2>
                    <div className="mt-3 grid gap-4 md:grid-cols-4">
                      {renderGramasInput("Carbo", "carboGramas")}
                      {renderGramasInput("Proteína", "proteinaGramas")}
                      {renderGramasInput("Feijão", "feijaoGramas")}
                      {renderGramasInput("Legumes", "legumeGramas")}
                    </div>
                    <ReferenciaPersonalizado gramaturas={personalizada} quantidade={Object.values(itensPedido).reduce((total, quantidade) => total + quantidade, 0)} />
                  </div>
                )}
              </div>
            </section>

            <section className={cn("mt-6 grid gap-4 lg:grid-cols-2", cardapio?.blackFridaySalgados?.length && "xl:grid-cols-3")}>
              {!!cardapio?.blackFridaySalgados?.length && (
                <Card className="overflow-hidden border-[#003b2d] bg-white lg:col-span-2 xl:col-span-1">
                  <div className="flex items-center gap-4 bg-[#003b2d] px-4 py-4 text-white">
                    <ShoppingBasket aria-hidden="true" className="h-9 w-9 shrink-0 text-[#ff952e]" />
                    <div>
                      <h2 className="text-xl font-black uppercase leading-tight">Black da Fit Garden</h2>
                      <p className="mt-1 inline-block rounded-full bg-[#b94305] px-3 py-1 text-sm font-bold">Descontos nos pacotes</p>
                    </div>
                  </div>
                  <div className="divide-y px-3 sm:px-4">
                    {cardapio.blackFridaySalgados.map((item, index) => {
                      const quantidade = blackFriday[item.id] ?? 0;
                      return (
                        <div key={item.id} className="flex flex-wrap items-center gap-2 py-3">
                          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-orange-100 font-black text-orange-900">{index + 1}</span>
                          <div className="min-w-[9rem] flex-1 text-[#14332f]">
                            <p className="text-sm font-black uppercase">{item.nome}</p>
                            <p className="text-xs font-bold">({item.pacote})</p>
                            {item.descricao && <p className="mt-1 text-xs">{item.descricao}</p>}
                          </div>
                          <div className="ml-auto flex items-center overflow-hidden rounded-xl border bg-white text-[#14332f]">
                            <output className="min-w-8 text-center text-sm font-black" aria-label={`Pacotes de ${item.nome}`}>{quantidade}</output>
                            <button type="button" aria-label={`Remover pacote de ${item.nome}`} disabled={!quantidade} className="grid h-11 w-11 place-items-center border-l hover:bg-orange-50 disabled:opacity-40" onClick={() => setBlackFriday((atual) => ({ ...atual, [item.id]: Math.max(0, (atual[item.id] ?? 0) - 1) }))}><Minus className="h-4 w-4" /></button>
                            <button type="button" aria-label={`Adicionar pacote de ${item.nome}`} disabled={quantidade >= 999} className="grid h-11 w-11 place-items-center border-l hover:bg-orange-50 disabled:opacity-40" onClick={() => setBlackFriday((atual) => ({ ...atual, [item.id]: Math.min(999, (atual[item.id] ?? 0) + 1) }))}><Plus className="h-4 w-4" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="m-3 space-y-2 rounded-xl bg-[#fff0d9] p-3 text-sm text-[#14332f]">
                    <p><strong>8 salgados</strong> · de <del>R$ 64,00</del> por <strong className="text-red-800">R$ 48,00</strong></p>
                    <p><strong>16 salgados</strong> · de <del>R$ 120,00</del> por <strong className="text-red-800">R$ 90,00</strong></p>
                    <p className="text-xs">Cada pacote vem com 4 salgados. Combine os sabores como preferir.</p>
                  </div>
                </Card>
              )}
              {salgadosDisponiveis.length > 0 && (
                <Card className="overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-sm">
                  <div className="flex items-center gap-3 border-b border-amber-200 bg-amber-50 px-4 py-3">
                    <ShoppingBasket aria-hidden="true" className="h-6 w-6 text-amber-700" />
                    <h2 className="text-lg font-black uppercase tracking-tight text-amber-800">Salgados</h2>
                  </div>
                  <div className="divide-y">
                    {salgadosDisponiveis.map((item, index) => {
                      const quantidade = quantidadesSalgados[item.id] || 0;
                      return (
                        <div key={item.id} className="grid gap-2 px-3 py-2.5 sm:grid-cols-[42px_minmax(0,1fr)_120px] sm:items-center sm:px-4">
                          <Badge variant="secondary" className="h-7 w-fit justify-center rounded-lg bg-amber-100 font-black text-amber-800 sm:w-auto">{index + 1}</Badge>
                          <div className="min-w-0">
                            <p className="text-sm font-black uppercase text-[#14332f]">{item.nome}</p>
                            <p className="text-xs text-[#60746f]">R$ {Number(item.preco).toFixed(2).replace(".", ",")} por unidade</p>
                          </div>
                          <div className="ml-auto flex items-center overflow-hidden rounded-xl border bg-white text-[#14332f]">
                            <output className="min-w-8 text-center text-sm font-black" aria-label={`Quantidade de ${item.nome}`}>{quantidade}</output>
                            <button type="button" aria-label={`Remover ${item.nome}`} disabled={!quantidade} className="grid h-11 w-11 place-items-center border-l hover:bg-amber-50 disabled:opacity-40" onClick={() => setQuantidadesSalgados((atual) => ({ ...atual, [item.id]: Math.max(0, (atual[item.id] || 0) - 1) }))}><Minus className="h-4 w-4" /></button>
                            <button type="button" aria-label={`Adicionar ${item.nome}`} disabled={quantidade >= item.quantidade} className="grid h-11 w-11 place-items-center border-l hover:bg-amber-50 disabled:opacity-40" onClick={() => setQuantidadesSalgados((atual) => ({ ...atual, [item.id]: Math.min(item.quantidade, (atual[item.id] || 0) + 1) }))}><Plus className="h-4 w-4" /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}
              {grupos.map((grupo) => {
                const style = categoryStyle(grupo.categoria);
                const Icon = style.icon;
                return (
                  <Card key={grupo.categoria} className={cn("overflow-hidden rounded-2xl border bg-white shadow-sm", style.border)}>
                    <div className={cn("flex items-center gap-3 border-b px-4 py-3", style.bg, style.border)}>
                      <Icon className={cn("h-6 w-6", style.color)} />
                      <h2 className={cn("text-lg font-black uppercase tracking-tight", style.color)}>{grupo.categoria}</h2>
                    </div>
                    <div className="divide-y">
                      {grupo.items.map((opcao, index) => {
                        const quantidade = getItemPedido(opcao.id);
                        return (
                          <div key={opcao.id} className="grid gap-2 px-3 py-2.5 sm:grid-cols-[42px_minmax(0,1fr)_120px] sm:items-center sm:px-4">
                            <Badge variant="secondary" className="h-7 w-fit justify-center rounded-lg bg-[#f6e4d8] font-black text-[#b85b36] sm:w-auto">
                              {index + 1}
                            </Badge>
                            <div className="min-w-0">
                              <div className="text-sm font-semibold leading-snug text-[#253f3a]">{opcao.nome}</div>
                              {tamanhoSelecionado === "PERSONALIZADO" && naoPermitePersonalizacao(opcao) ? (
                                <p className="mt-1 text-xs font-bold text-orange-700">Não disponível como personalizada.</p>
                              ) : null}
                              {opcao.descricao?.trim() ? (
                                <p className="mt-1 text-xs font-medium leading-snug text-[#60746f]">{opcao.descricao}</p>
                              ) : null}
                            </div>
                            <div className="grid grid-cols-[34px_34px_34px] justify-end overflow-hidden rounded-lg border bg-white sm:grid-cols-[38px_38px_38px]">
                              <div className="grid place-items-center text-sm font-black tabular-nums text-[#14332f]">{quantidade}</div>
                              <button type="button" disabled={!tamanhoSelecionado || (tamanhoSelecionado === "PERSONALIZADO" && naoPermitePersonalizacao(opcao))} className="grid place-items-center border-l text-[#14332f] transition hover:bg-[#f6e4d8] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-300" onClick={() => changeQuantity(opcao.id, -1)}>
                                <Minus className="h-4 w-4" />
                              </button>
                              <button type="button" disabled={!tamanhoSelecionado || (tamanhoSelecionado === "PERSONALIZADO" && naoPermitePersonalizacao(opcao))} className="grid place-items-center border-l text-[#14332f] transition hover:bg-[#dceee5] disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-300" onClick={() => changeQuantity(opcao.id, 1)}>
                                <Plus className="h-4 w-4" />
                              </button>
                            </div>
                            {quantidade > 0 && tamanhoSelecionado !== "PERSONALIZADO" && permiteAdicionais(opcao) ? (
                              <div className="grid gap-2 sm:col-start-2 sm:col-span-2">
                              <label className="flex items-center gap-2 rounded-lg bg-[#fff7f2] px-3 py-2 text-xs font-bold text-[#b85b36]">
                                <input
                                  type="checkbox"
                                  checked={!!feijaoOpcional[opcao.id]}
                                  onChange={(event) => toggleFeijaoOpcional(opcao.id, event.target.checked)}
                                  className="h-4 w-4 accent-[#b85b36]"
                                />
                                Adicionar feijão opcional nesta marmita (+R$2 por unidade)
                              </label>
                              <label className="flex items-center gap-2 rounded-lg bg-[#fff7f2] px-3 py-2 text-xs font-bold text-[#b85b36]">
                                <input
                                  type="checkbox"
                                  checked={!!legumesOpcional[opcao.id]}
                                  onChange={(event) => toggleLegumesOpcional(opcao.id, event.target.checked)}
                                  className="h-4 w-4 accent-[#b85b36]"
                                />
                                Adicionar legumes nesta marmita (+R$2 por unidade)
                              </label>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  </Card>
                );
              })}
            </section>

            <section className="sticky bottom-2 z-20 mt-6 rounded-2xl border-2 border-[#14332f] bg-white/95 p-3 shadow-2xl backdrop-blur sm:bottom-3 sm:p-4">
              <div className="grid gap-2 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-4">
                <div className="flex min-w-0 items-center justify-center gap-2 text-[#14332f] sm:justify-start">
                  <ShoppingBasket className="h-6 w-6 shrink-0" />
                  <div className="flex items-baseline gap-2 leading-tight sm:block">
                    <p className="text-xs font-bold uppercase tracking-wide text-[#60746f]">Seu pedido</p>
                    <p className="font-black">{total > 0 || (totalPacotes === 0 && totalSalgados === 0) ? <><span className="text-2xl text-[#b85b36]">{total}</span> marmita(s)</> : null}{totalSalgados > 0 && `${total > 0 ? " + " : ""}${totalSalgados} salgado(s)`}{totalPacotes > 0 && `${total > 0 || totalSalgados > 0 ? " + " : ""}${totalPacotes} pacote(s) de salgados`}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={continuarParaEnvio}
                  disabled={!podeContinuar}
                  className="h-12 w-full rounded-xl bg-[#c24f2f] px-3 text-sm font-black uppercase text-white shadow-lg shadow-[#c24f2f]/25 hover:bg-[#a94329] sm:justify-self-end sm:px-7 sm:text-base"
                >
                  <span className="truncate">{podeContinuar ? "Continuar para enviar" : "Escolha os itens"}</span>
                  {podeContinuar ? <ChevronDown className="ml-2 h-5 w-5" /> : null}
                </Button>
              </div>
              {totalFeijaoOpcional ? (
                <p className="mt-1 text-center text-sm font-bold text-[#b85b36]">
                  Feijão opcional: {totalFeijaoOpcional} unidade(s) (+R$2 cada)
                </p>
              ) : null}
              {totalLegumesOpcional ? (
                <p className="mt-1 text-center text-sm font-bold text-[#b85b36]">
                  Legumes adicionais: {totalLegumesOpcional} unidade(s) (+R$2 cada)
                </p>
              ) : null}
              {total + totalPacotes + totalSalgados > 0 ? (
                <p className="mt-2 text-center text-xs font-black uppercase tracking-wide text-[#b85b36]">
                  Atenção: seu pedido ainda não foi enviado
                </p>
              ) : null}
            </section>

            <section ref={dadosSectionRef} className="mt-5 scroll-mt-4 rounded-2xl border-2 border-[#14332f] bg-white p-4 shadow-sm">
              <div className="mb-4 flex items-center gap-2 text-lg font-black uppercase text-[#14332f]">
                <User className="h-5 w-5" />
                Último passo: enviar pedido
              </div>
              <div className="mb-4 flex gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm font-bold leading-snug text-emerald-900">
                <MessageCircle className="h-6 w-6 shrink-0" />
                <p>Preencha seus dados e toque no botão abaixo. Não precisa tirar print: seu pedido completo abrirá pronto no WhatsApp.</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Nome completo</Label>
                  <Input value={nome} onChange={(event) => setNome(event.target.value)} placeholder="Digite seu nome" />
                </div>
                <div className="space-y-2">
                  <Label>Telefone</Label>
                  <Input
                    value={telefone}
                    onChange={(event) => setTelefone(formatPhoneInput(event.target.value))}
                    inputMode="tel"
                    maxLength={15}
                    placeholder="(43) 99999-9999"
                  />
                </div>
              </div>
              {cardapio?.destinoWhatsApp === "alternativo" && (
                <p className="mt-4 text-sm font-semibold">Taxa de entrega para Arapongas e Rolândia: R$ 15,00</p>
              )}
              {!whatsappNumber && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                  Configure o número em NEXT_PUBLIC_WHATSAPP_PEDIDOS_NUMERO para ativar o envio pelo WhatsApp.
                </div>
              )}

              <div className="mt-5 flex justify-center">
                <Button
                  type="button"
                  size="lg"
                  className="h-14 w-full max-w-xl rounded-xl bg-[#c24f2f] text-base font-black uppercase tracking-wide text-white shadow-lg shadow-[#c24f2f]/25 hover:bg-[#a94329] sm:text-xl"
                  onClick={enviarPedido}
                  disabled={enviando || !podeContinuar || !nome.trim() || !telefone.trim() || !whatsappNumber}
                >
                  <Send className="mr-3 h-5 w-5" />
                  {enviando ? "Registrando pedido..." : "Abrir WhatsApp e enviar pedido"}
                </Button>
              </div>

              {(total + totalPacotes + totalSalgados) > 0 && (!nome.trim() || !telefone.trim()) ? (
                <p className="mt-3 text-center text-sm font-bold text-[#b85b36]">
                  Preencha nome e telefone para liberar o botão de envio.
                </p>
              ) : null}

              {erroEnvio ? <p className="mt-3 text-center text-sm font-semibold text-red-700">{erroEnvio}</p> : null}

              <p className="mt-4 text-center text-xs font-medium text-[#60746f]">
                Seus dados estão seguros e seu pedido será enviado para nossa equipe pelo WhatsApp.
              </p>
            </section>
          </>
        )}
      </div>
    </main>
  );
}
