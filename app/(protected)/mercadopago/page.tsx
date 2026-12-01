"use client";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { MercadoPagoLink } from "@/components/mercadopago-pedido";
import { getStoredUser } from "@/lib/auth-permissions";
import { moedaMp, mpRequest, statusMp, type MpCobranca, type MpPagamento } from "@/lib/mercadopago";

const data = (value: string | null) => value ? new Date(value).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "—";
export default function MercadoPagoPage() {
  const [aba, setAba] = useState<"cobrancas" | "pagamentos">("cobrancas");
  const [busca, setBusca] = useState("");
  const [filtro, setFiltro] = useState("");
  const [alertas, setAlertas] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [paginas, setPaginas] = useState(1);
  const [cobrancas, setCobrancas] = useState<MpCobranca[]>([]);
  const [pagamentos, setPagamentos] = useState<MpPagamento[]>([]);
  const [config, setConfig] = useState<{ configurado: boolean; parcelasMax: number } | null>(null);
  const [parcelas, setParcelas] = useState(1);
  const [loading, setLoading] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [falhasWebhook, setFalhasWebhook] = useState(0);
  const [link, setLink] = useState<MpCobranca | null>(null);
  const [cancelar, setCancelar] = useState<MpCobranca | null>(null);
  const [revisar, setRevisar] = useState<MpCobranca | null>(null);
  const [motivo, setMotivo] = useState("");
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    setAdmin(Boolean(getStoredUser()?.isAdmin));
    mpRequest<{ configurado: boolean; parcelasMax: number }>("/config").then(c => { setConfig(c); setParcelas(c.parcelasMax); }).catch(error => setErro(error.message));
  }, []);
  const carregar = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setErro("");
    try {
      const params = new URLSearchParams({ busca: filtro, pagina: String(pagina), ...(alertas ? { alertas: "1" } : {}) });
      if (aba === "cobrancas") {
        const lista = await mpRequest<{ cobrancas: MpCobranca[]; paginas: number; falhasWebhook: number }>(`/cobrancas?${params}`, undefined, signal);
        setCobrancas(lista.cobrancas); setPaginas(lista.paginas); setFalhasWebhook(lista.falhasWebhook);
      } else {
        const lista = await mpRequest<{ pagamentos: MpPagamento[]; paginas: number }>(`/pagamentos?${params}`, undefined, signal);
        setPagamentos(lista.pagamentos); setPaginas(lista.paginas);
      }
    } catch (error) { if (!signal?.aborted) setErro(error instanceof Error ? error.message : "Falha ao carregar"); }
    finally { if (!signal?.aborted) setLoading(false); }
  }, [aba, filtro, pagina, alertas]);
  useEffect(() => {
    const controller = new AbortController(); void carregar(controller.signal);
    const timer = setInterval(() => { void carregar(controller.signal); }, 30_000);
    return () => { controller.abort(); clearInterval(timer); };
  }, [carregar]);
  async function operar(path: string, body: unknown = {}) {
    setOcupado(true); setErro("");
    try {
      const resultado = await mpRequest<MpCobranca>(path, body);
      if (resultado.checkoutUrl && resultado.ativo && resultado.status === "created") setLink(resultado);
      setCancelar(null); setRevisar(null); setMotivo(""); await carregar(); toast.success("Operação concluída");
    } catch (error) { const texto = error instanceof Error ? error.message : "Falha na operação"; setErro(texto); toast.error(texto); }
    finally { setOcupado(false); }
  }
  function buscar(event: FormEvent) { event.preventDefault(); setFiltro(busca.trim()); setPagina(1); }
  return <div className="space-y-6">
    <Header title="Mercado Pago" subtitle="Links de cartão, recebimentos e alertas dos pedidos." searchValue={busca} onSearchChange={value => { setBusca(value); setFiltro(value.trim()); setPagina(1); }} />
    {config && !config.configurado && <p role="alert" className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Integração aguardando configuração das credenciais e do webhook no servidor.</p>}
    {falhasWebhook > 0 && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{falhasWebhook} notificação(ões) aguardando nova tentativa. Confira os alertas e o monitoramento do Mercado Pago.</p>}
    <div className="flex flex-wrap gap-2"><Button variant={aba === "cobrancas" ? "default" : "outline"} onClick={() => { setAba("cobrancas"); setPagina(1); }}>Cobranças</Button><Button variant={aba === "pagamentos" ? "default" : "outline"} onClick={() => { setAba("pagamentos"); setPagina(1); }}>Gerar link</Button><Button variant="outline" disabled={ocupado || loading} onClick={() => void carregar()}>Atualizar</Button>{admin && <Button variant="outline" disabled={ocupado || !config?.configurado} onClick={() => void operar("/conciliar")}>Conciliar recebimentos</Button>}</div>
    <form className="flex flex-wrap items-end gap-3" onSubmit={buscar}><div className="space-y-1"><Label htmlFor="mp-busca">Cliente, pedido ou cobrança</Label><Input id="mp-busca" value={busca} onChange={event => setBusca(event.target.value)} placeholder="Nome ou número do pedido" /></div><Button type="submit">Buscar</Button>{aba === "cobrancas" && <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" checked={alertas} onChange={event => { setAlertas(event.target.checked); setPagina(1); }} />Somente alertas</label>}{aba === "pagamentos" && <div className="space-y-1"><Label htmlFor="mp-parcelas">Máximo de parcelas</Label><Input id="mp-parcelas" className="w-24" type="number" min={1} max={12} value={parcelas} onChange={event => setParcelas(Number(event.target.value))} /></div>}</form>
    {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
    {loading ? <p role="status" className="py-10 text-center">Carregando pagamentos…</p> : erro ? null : aba === "pagamentos" ? <div className="space-y-3">
      {!pagamentos.length && <p className="py-10 text-center text-muted-foreground">Nenhum pagamento Link pendente. Defina a forma Link no pedido e salve.</p>}
      {pagamentos.map(p => <Card key={p.id}><CardContent className="flex flex-wrap items-center justify-between gap-3 p-4"><div><p className="font-semibold">Pedido #{p.pedidoId} · {p.pedido.cliente.nome}</p><p className="text-sm text-muted-foreground">Pagamento #{p.id} · {moedaMp(p.valor)}</p></div><Button disabled={ocupado || !config?.configurado || !Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12} onClick={() => void operar(`/pagamentos/${p.id}/gerar`, { parcelasMax: parcelas })}>Gerar / recuperar link</Button></CardContent></Card>)}
    </div> : <div className="space-y-3">
      {!cobrancas.length && <p className="py-10 text-center text-muted-foreground">Nenhuma cobrança neste filtro.</p>}
      {cobrancas.map(c => <Card key={c.id}><CardContent className="space-y-3 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-semibold">Pedido #{c.pedidoId} · {c.cliente}</p><p className="text-sm text-muted-foreground">Pagamento #{c.pagamentoId} · {moedaMp(c.valorPedido)} · {c.parcelas || c.parcelasMax}x {c.bandeira || ""}</p></div><Badge variant={c.baixaAplicada ? "default" : "secondary"}>{statusMp(c)}</Badge></div>
        <p className="break-all text-xs text-muted-foreground">{c.orderId || "Criação em recuperação"} · Criada em {data(c.createdAt)} · Consulta: {data(c.consultadoEm)}</p>
        {c.aprovadoEm && <p className="text-sm">Recebido: {moedaMp(c.valorPago)} em {data(c.aprovadoEm)}{Number(c.valorEstornado) > 0 ? ` · Estornado: ${moedaMp(c.valorEstornado)}` : ""}</p>}
        {c.status === "failed" && <p className="text-sm text-muted-foreground">Motivo da recusa: {c.statusDetail || "Não informado"}. Gere uma nova cobrança na aba Gerar link.</p>}
        {(c.alerta || c.erro) && <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">{c.alerta || c.erro}</p>}
        <div className="flex flex-wrap gap-2">{admin && c.alerta && !c.baixaAplicada && !c.ativo && ["refunded", "canceled", "failed"].includes(c.status) && <Button size="sm" variant="outline" disabled={ocupado} onClick={() => { setRevisar(c); setMotivo(""); }}>Registrar conferência</Button>}<Button size="sm" variant="outline" disabled={ocupado || !config?.configurado || c.status === "ERRO_CRIACAO"} onClick={() => void operar(`/cobrancas/${c.id}/consultar`)}>Consultar Mercado Pago</Button>{c.ativo && c.status === "created" && <Button size="sm" variant="outline" onClick={() => setLink(c)}>Ver link</Button>}{c.ativo && ["created", "action_required", "CRIANDO"].includes(c.status) && <Button size="sm" variant="outline" disabled={ocupado} onClick={() => setCancelar(c)}>Cancelar link</Button>}</div>
      </CardContent></Card>)}
    </div>}
    <div className="flex items-center justify-end gap-3"><Button variant="outline" disabled={loading || ocupado || pagina <= 1} onClick={() => setPagina(p => p - 1)}>Anterior</Button><span className="text-sm">{pagina} / {Math.max(1, paginas)}</span><Button variant="outline" disabled={loading || ocupado || pagina >= paginas} onClick={() => setPagina(p => p + 1)}>Próxima</Button></div>
    <Dialog open={Boolean(link)} onOpenChange={open => { if (!open) setLink(null); }}><DialogContent><DialogHeader><DialogTitle>Cartão — pedido #{link?.pedidoId}</DialogTitle><DialogDescription>{link && moedaMp(link.valorPedido)} · até {link?.parcelasMax}x. Confira juros e condições no checkout.</DialogDescription></DialogHeader>{link && <MercadoPagoLink cobranca={link} />}</DialogContent></Dialog>
    <Dialog open={Boolean(cancelar)} onOpenChange={open => { if (!open && !ocupado) setCancelar(null); }}><DialogContent><DialogHeader><DialogTitle>Cancelar este link?</DialogTitle><DialogDescription>O link do pedido #{cancelar?.pedidoId} será cancelado no Mercado Pago. O pedido continuará pendente. Pagamentos já aprovados não serão estornados por esta ação.</DialogDescription></DialogHeader><Button variant="outline" disabled={ocupado} onClick={() => setCancelar(null)}>Voltar</Button><Button disabled={ocupado} onClick={() => cancelar && void operar(`/cobrancas/${cancelar.id}/cancelar`)}>{ocupado ? "Cancelando…" : "Confirmar cancelamento"}</Button></DialogContent></Dialog>
    <Dialog open={Boolean(revisar)} onOpenChange={open => { if (!open && !ocupado) setRevisar(null); }}><DialogContent><DialogHeader><DialogTitle>Conferir cobrança encerrada</DialogTitle><DialogDescription>Registre a conferência do estorno ou encerramento do pedido #{revisar?.pedidoId}. Isso libera o alerta para permitir novos ajustes no pedido. Não movimenta dinheiro.</DialogDescription></DialogHeader><Label htmlFor="mp-motivo">Conferência realizada</Label><Input id="mp-motivo" value={motivo} maxLength={500} onChange={event => setMotivo(event.target.value)} placeholder="Descreva o que foi conferido no Mercado Pago" /><Button disabled={ocupado || motivo.trim().length < 10} onClick={() => revisar && void operar(`/cobrancas/${revisar.id}/revisar`, { motivo })}>{ocupado ? "Registrando…" : "Registrar conferência e liberar alerta"}</Button></DialogContent></Dialog>
  </div>;
}
