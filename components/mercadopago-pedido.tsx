"use client";
import { useState } from "react";
import { CreditCard, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { mensagemMp, moedaMp, mpRequest, statusMp, type MpCobranca, type MpPagamento } from "@/lib/mercadopago";

export function MercadoPagoLink({ cobranca }: { cobranca: MpCobranca }) {
  if (!cobranca.checkoutUrl || !cobranca.ativo || cobranca.status !== "created") return null;
  async function copiar(mensagem = false) {
    try { await navigator.clipboard.writeText(mensagem ? mensagemMp(cobranca) : cobranca.checkoutUrl!); toast.success(mensagem ? "Mensagem copiada para enviar ao cliente" : "Link copiado"); }
    catch { toast.error("Não foi possível copiar. Selecione o link no campo abaixo."); }
  }
  return <div className="space-y-3">
    <Label htmlFor={`mp-link-${cobranca.id}`}>Link de pagamento</Label>
    <Input id={`mp-link-${cobranca.id}`} readOnly value={cobranca.checkoutUrl} onFocus={event => event.target.select()} />
    <div className="flex flex-wrap gap-2">
      <Button type="button" variant="outline" size="sm" onClick={() => void copiar()}><Copy className="mr-2 h-4 w-4" />Copiar link</Button>
      <Button type="button" variant="outline" size="sm" onClick={() => void copiar(true)}>Copiar mensagem para WhatsApp</Button>
      <Button type="button" variant="outline" size="sm" asChild><a href={cobranca.checkoutUrl} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-2 h-4 w-4" />Abrir</a></Button>
    </div>
  </div>;
}

export function MercadoPagoPedido({ pedidoId, compacto = false }: { pedidoId: number; compacto?: boolean }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pagamentos, setPagamentos] = useState<MpPagamento[]>([]);
  const [cobrancas, setCobrancas] = useState<Record<number, MpCobranca>>({});
  const [parcelas, setParcelas] = useState(1);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [erro, setErro] = useState("");
  async function carregar() {
    setOpen(true); setLoading(true); setErro(""); setCobrancas({});
    try {
      if (!Number.isSafeInteger(pedidoId) || pedidoId < 1) throw new Error("Salve o pedido antes de gerar o link");
      const [config, lista] = await Promise.all([
        mpRequest<{ configurado: boolean; parcelasMax: number }>("/config"),
        mpRequest<{ pagamentos: MpPagamento[] }>(`/pagamentos?pedidoId=${pedidoId}`),
      ]);
      if (!config.configurado) throw new Error("O Mercado Pago ainda precisa ser configurado no servidor.");
      setParcelas(config.parcelasMax); setPagamentos(lista.pagamentos);
    } catch (error) { setErro(error instanceof Error ? error.message : "Falha ao carregar os pagamentos"); }
    finally { setLoading(false); }
  }
  async function gerar(pagamentoId: number) {
    setOcupado(pagamentoId); setErro("");
    try {
      const cobranca = await mpRequest<MpCobranca>(`/pagamentos/${pagamentoId}/gerar`, { parcelasMax: parcelas });
      setCobrancas(atual => ({ ...atual, [pagamentoId]: cobranca }));
    } catch (error) { setErro(error instanceof Error ? error.message : "Falha ao gerar o link"); }
    finally { setOcupado(null); }
  }
  return <span onClick={event => event.stopPropagation()}>
    <Button type="button" variant="outline" size={compacto ? "icon" : "default"} className={compacto ? "h-9 w-9 border-sky-200 text-sky-700" : "w-full"} title="Link Mercado Pago" aria-label="Link Mercado Pago" onClick={event => { event.preventDefault(); void carregar(); }}><CreditCard className={compacto ? "h-4 w-4" : "mr-2 h-4 w-4"} />{!compacto && "Link Mercado Pago"}</Button>
    <Dialog open={open} onOpenChange={value => { if (!ocupado) setOpen(value); }}><DialogContent className="max-h-[90dvh] max-w-lg overflow-y-auto"><DialogHeader><DialogTitle>Cartão — pedido #{pedidoId}</DialogTitle><DialogDescription>Gere o link e copie a mensagem para enviar ao cliente. A baixa ocorre após a aprovação no Mercado Pago.</DialogDescription></DialogHeader>
      {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
      {loading ? <p role="status">Consultando pagamentos…</p> : <>
        {!erro && !pagamentos.length && <p className="text-sm text-muted-foreground">Nenhum pagamento Link pendente. Escolha a forma Link no agendamento e salve antes de gerar a cobrança.</p>}
        {pagamentos.length > 0 && <div className="space-y-2"><Label htmlFor="mp-parcelas-pedido">Máximo de parcelas</Label><Input id="mp-parcelas-pedido" className="w-24" type="number" min={1} max={12} value={parcelas} disabled={Boolean(ocupado)} onChange={event => setParcelas(Number(event.target.value))} /><p className="text-xs text-muted-foreground">Padrão em 1x. Juros e condições são apresentados pelo Mercado Pago.</p></div>}
        {pagamentos.slice(0, 1).map(p => <section key={p.id} className="space-y-3 rounded-lg border p-4"><p className="font-semibold">Total no cartão · {moedaMp(pagamentos.reduce((total, item) => total + Number(item.valor), 0))}</p><p className="text-sm text-muted-foreground">Um único link para os {pagamentos.length} pagamento(s) pendente(s) deste pedido.</p><Button type="button" disabled={Boolean(ocupado) || !Number.isInteger(parcelas) || parcelas < 1 || parcelas > 12} onClick={() => void gerar(p.id)}>{ocupado === p.id ? "Preparando…" : cobrancas[p.id] ? "Conferir link novamente" : "Gerar / recuperar link"}</Button>{cobrancas[p.id] && <><p className="text-sm">{statusMp(cobrancas[p.id])}</p><MercadoPagoLink cobranca={cobrancas[p.id]} />{cobrancas[p.id].alerta && <p role="alert" className="text-sm text-amber-800">{cobrancas[p.id].alerta}</p>}</>}</section>)}
      </>}
    </DialogContent></Dialog>
  </span>;
}
