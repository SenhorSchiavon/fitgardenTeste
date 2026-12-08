import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

const PESAGENS = ["200g", "300g", "400g", "500g"] as const;

const PRICING_TABLE = [
  { titulo: "Plano Semanal (10 refeições)", referencia: "Acima de 10 un (Semanal)", valores: [107, 135, 157, 200] },
  { titulo: "Plano Quinzenal (20 refeições)", referencia: "Acima de 20 un (Quinzenal)", valores: [195, 257, 305, 390] },
  { titulo: "Plano Mensal (40 refeições)", referencia: "Acima de 40 un (Mensal)", valores: [375, 492, 567, 720] },
  { titulo: "Refeições Avulsas", referencia: "Avulso", valores: [14, 16, 18, 22] },
];

const SALGADOS = [
  ["01 unidade", 8.5],
  ["04 unidades", 32],
  ["08 unidades", 60],
] as const;

const reais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const modalClass = "w-[calc(100%-1.5rem)] max-h-[85dvh] grid-rows-[auto_minmax(0,1fr)] rounded-2xl border-[#e3d8c8] bg-[#fffdf8] p-4 text-[#14332f] sm:p-6";

function Valores({ linhas }: { linhas: ReadonlyArray<readonly [string, number, string?]> }) {
  return (
    <dl className="divide-y divide-[#e3d8c8] text-sm">
      {linhas.map(([rotulo, preco, unidade]) => (
        <div key={rotulo} className="flex items-baseline justify-between gap-3 py-1.5">
          <dt>{rotulo}</dt>
          <dd className="shrink-0 font-semibold tabular-nums">{reais.format(preco)}{unidade}</dd>
        </div>
      ))}
    </dl>
  );
}

export function InformacoesCardapio() {
  return (
    <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="rounded-xl border-[#d8cbbd]">Como funciona o pedido</Button>
        </DialogTrigger>
        <DialogContent className={modalClass} aria-describedby={undefined}>
          <DialogTitle className="pr-7">Como funciona o pedido</DialogTitle>
          <div className="space-y-3 overflow-y-auto pr-2 text-sm leading-relaxed">
            <p>🍽️ As marmitas são entregues frescas, produzidas no dia da entrega<br />❄️ Assim que receber, congele imediatamente<br />👉 Descongele apenas no momento do consumo!</p>
            <div>
              <p>📝 <strong>Para pedir:</strong></p>
              <ul className="list-disc pl-5">
                <li>Pode escolher quantas opções desejar</li>
                <li>Preencha seu nome e número de telefone e clique em enviar</li>
                <li>O pedido é confirmado e finalizado pelo Whatsapp, neste site é feita apenas a escolha das opções.</li>
              </ul>
            </div>
            <p>⏰ Pedidos devem ser feitos com 1 a 2 dias de antecedência (conforme disponibilidade de agenda)</p>
            <p>✅ Caso necessite de marmitas com pesagens diferentes em um mesmo pedido, pode gerar um pedido para cada tamanho, e associamos no momento do agendamento.</p>
            <p>💡 Produzimos somente o que foi agendado, garantindo marmitas fresquinhas e sem desperdício!</p>
            <p>Qualquer dúvida, estou por aqui! 💚</p>
          </div>
        </DialogContent>
      </Dialog>
      <Dialog>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="rounded-xl border-[#d8cbbd]">Tabela de valores</Button>
        </DialogTrigger>
        <DialogContent className={modalClass}>
          <DialogTitle className="pr-7">Tabela de valores</DialogTitle>
          <div className="space-y-4 overflow-y-auto pr-2">
            {PRICING_TABLE.map(({ titulo, valores }) => (
              <section key={titulo}>
                <h3 className="font-bold">{titulo}</h3>
                <Valores linhas={PESAGENS.map((peso, index) => [peso, valores[index]])} />
              </section>
            ))}
            <section>
              <h3 className="font-bold">Salgados Fit</h3>
              <Valores linhas={SALGADOS} />
            </section>
            <DialogDescription className="text-[#47625d]">
              Valores válidos para montagens padrão. Em caso de personalizações o orçamento será realizado conforme o plano alimentar solicitado.
            </DialogDescription>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type Gramaturas = { carboGramas: string; proteinaGramas: string; feijaoGramas: string; legumeGramas: string };
type Preco = { quantidade: number; valorUnitario: number; valorTotal: number };
type Orcamento = { faixas: Preco[]; atual: Preco };

export function ReferenciaPersonalizado({ gramaturas, quantidade }: { gramaturas: Gramaturas; quantidade: number }) {
  const [resultado, setResultado] = useState<{ chave: string; dados?: Orcamento; erro?: string } | null>(null);
  const carboGramas = Number(gramaturas.carboGramas || 0);
  const proteinaGramas = Number(gramaturas.proteinaGramas || 0);
  const feijaoGramas = Number(gramaturas.feijaoGramas || 0);
  const legumeGramas = Number(gramaturas.legumeGramas || 0);
  const peso = carboGramas + proteinaGramas + feijaoGramas + legumeGramas;
  const chave = JSON.stringify({ carboGramas, proteinaGramas, feijaoGramas, legumeGramas, quantidade });
  useEffect(() => {
    if (!peso) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const base = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333/api").replace(/\/+$/, "");
        const resposta = await fetch(base + "/public/personalizada/orcamento", {
          method: "POST", headers: { "Content-Type": "application/json" }, body: chave, signal: controller.signal,
        });
        const dados = await resposta.json();
        if (!resposta.ok) throw new Error(dados.message || "Não foi possível calcular os valores.");
        if (!controller.signal.aborted) setResultado({ chave, dados });
      } catch (error) {
        if (!controller.signal.aborted) setResultado({ chave, erro: error instanceof Error ? error.message : "Não foi possível calcular os valores." });
      }
    }, 300);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [chave, peso]);
  const atual = resultado?.chave === chave ? resultado : null;
  return <section className="mt-3 space-y-2 rounded-xl border border-[#e9d8c8] bg-[#fffdf8] p-3" aria-live="polite" aria-atomic="true">
    <h3 className="text-sm font-bold">Valores da sua personalizada{peso > 0 ? " · " + peso + "g" : ""}</h3>
    {!peso ? <p className="text-sm text-[#47625d]">Preencha as gramaturas para calcular o preço por unidade.</p>
      : !atual ? <p role="status" className="text-sm text-[#47625d]">Calculando valores…</p>
      : atual.erro ? <p role="alert" className="text-sm text-[#b85b36]">{atual.erro}</p>
      : atual.dados && <>
        <Valores linhas={atual.dados.faixas.map(faixa => [faixa.quantidade === 1 ? "Avulso" : "A partir de " + faixa.quantidade + " unidades", faixa.valorUnitario, "/un"])} />
        {quantidade > 0 && <p className="text-sm font-semibold">Seu pedido: {quantidade} marmita(s) · {reais.format(atual.dados.atual.valorUnitario)}/un · Total {reais.format(atual.dados.atual.valorTotal)}</p>}
        <p className="text-xs text-[#47625d]">Valores conforme as gramaturas informadas, sem entrega ou adicionais das opções. A confirmação do pedido é feita pelo WhatsApp.</p>
      </>}
  </section>;
}
