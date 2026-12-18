"use client";

import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Plus, Pencil, Trash, Check, Power, ImageIcon, Upload, ExternalLink, Phone, Globe2, Factory, PauseCircle, PlayCircle, Snowflake } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Header } from "@/components/header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter as AlertDialogFooterUi,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useCardapios, Cardapio } from "@/hooks/useCardapios";
import { useOpcoes, Opcao } from "@/hooks/useOpcoes";
import { useMontadores } from "@/hooks/useMontadores";
import { useTableSort } from "@/hooks/useTableSort";
import { SortableHead } from "@/components/ui/sorttable";

type NovoCardapioForm = {
  codigo: string;
  nome: string;
  ativo: boolean;
  opcoesIds: number[];
  montadores: Record<string, string>;
};

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3333";

function imageUrl(url: string) {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  return `${API_URL.replace(/\/api\/?$/, "")}${url}`;
}

export default function CardapiosPage() {
  const {
    cardapios,
    loading: loadingCardapios,
    saving,
    createCardapio,
    updateCardapio,
    deleteCardapio,
    setCardapioAtivo,
    uploadCardapioImagem,
    deleteCardapioImagem,
    fetchCardapios,
    fetchTelefones,
    saveTelefones,
    configuracaoOperacional,
    saveConfiguracaoOperacional,
  } = useCardapios();

  const { opcoes, loading: loadingOpcoes } = useOpcoes();
  const { montadores, isLoading: loadingMontadores } = useMontadores();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [telefonesDialogOpen, setTelefonesDialogOpen] = useState(false);
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false);

  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [busca, setBusca] = useState("");

  const [form, setForm] = useState<NovoCardapioForm>({
    codigo: "",
    nome: "",
    ativo: false,
    opcoesIds: [],
    montadores: {},
  });
  const [telefonesForm, setTelefonesForm] = useState({ principal: "", alternativo: "" });
  const [loadingTelefones, setLoadingTelefones] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; nome: string } | null>(null);

  const isLoading = loadingCardapios || loadingOpcoes || loadingMontadores;
  const handleToggleAtivo = async (cardapio: Cardapio) => {
    await setCardapioAtivo(cardapio.id, !cardapio.ativo);
    await fetchCardapios();
  };
  const cardapiosFiltrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return cardapios;
    return cardapios.filter((c) => [c.codigo, c.nome, c.ativo ? "ativo" : "inativo"].some((v) => String(v).toLowerCase().includes(q)));
  }, [cardapios, busca]);
  const { sort, onSort, sortedRows } = useTableSort<Cardapio, "codigo" | "nome" | "ativo">(cardapiosFiltrados);

  const opcoesPorCategoria = useMemo(() => {
    const categorias: Record<string, Opcao[]> = {};
    for (const o of opcoes) {
      const cat = o.tipo === "MARMITA" ? (o.categoriaDescricao ?? "SEM CATEGORIA") : "OUTROS";
      if (!categorias[cat]) categorias[cat] = [];
      categorias[cat].push(o);
    }
    for (const k of Object.keys(categorias)) {
      categorias[k].sort((a, b) => a.nome.localeCompare(b.nome));
    }
    return categorias;
  }, [opcoes]);

  const resetForm = () => {
    setForm({
      codigo: "",
      nome: "",
      ativo: false,
      opcoesIds: [],
      montadores: {},
    });
    setEditandoId(null);
  };

  const handleNew = () => {
    resetForm();
    setDialogOpen(true);
  };

  const handleEdit = (cardapio: Cardapio) => {
    const montadoresForm: Record<string, string> = {};
    for (const opcao of cardapio.opcoes || []) {
      for (const componente of opcao.componentes || []) {
        if (componente.montadorId) {
          montadoresForm[`${opcao.opcaoId}:${componente.opcaoPreparoId}`] = String(componente.montadorId);
        }
      }
    }

    setForm({
      codigo: cardapio.codigo,
      nome: cardapio.nome,
      ativo: cardapio.ativo,
      opcoesIds: (cardapio.opcoes || []).filter((x) => x.ativo).map((x) => x.opcaoId),
      montadores: montadoresForm,
    });
    setEditandoId(cardapio.id);
    setDialogOpen(true);
  };

  const handleToggleOpcao = (opcaoId: number) => {
    setForm((p) => {
      const ids = p.opcoesIds || [];
      const has = ids.includes(opcaoId);
      return { ...p, opcoesIds: has ? ids.filter((id) => id !== opcaoId) : [...ids, opcaoId] };
    });
  };

  const handleChangeMontador = (opcaoId: number, opcaoPreparoId: number, value: string) => {
    const key = `${opcaoId}:${opcaoPreparoId}`;
    setForm((p) => {
      const next = { ...p.montadores };
      if (value === "none") delete next[key];
      else next[key] = value;
      return { ...p, montadores: next };
    });
  };

  const labelComponente = (tipo: string) => {
    if (tipo === "CARBOIDRATO") return "Carboidrato";
    if (tipo === "PROTEINA") return "Proteína";
    if (tipo === "LEGUMES") return "Legumes";
    if (tipo === "FEIJAO") return "Feijao";
    if (tipo === "COMPLEMENTO") return "Complemento";
    return tipo;
  };

  const handlePreSave = () => {
    if (!form.codigo.trim()) return;
    if (!form.nome.trim()) return;
    setConfirmDialogOpen(true);
  };

  const handleConfirmSave = async () => {
    setConfirmDialogOpen(false);

    const opcoesPayload = (form.opcoesIds || []).map((opcaoId, idx) => {
      const opcao = opcoes.find((o) => o.id === opcaoId);
      return {
        opcaoId,
        ordem: idx + 1,
        ativo: true,
        montadores: (opcao?.componentes || [])
          .map((componente) => ({
            opcaoPreparoId: componente.opcaoPreparoId,
            montadorId: form.montadores[`${opcaoId}:${componente.opcaoPreparoId}`]
              ? Number(form.montadores[`${opcaoId}:${componente.opcaoPreparoId}`])
              : null,
          }))
          .filter((item) => item.montadorId != null),
      };
    });

    const payload = {
      codigo: form.codigo.trim(),
      nome: form.nome.trim(),
      ativo: !!form.ativo,
      opcoes: opcoesPayload,
    };

    if (editandoId) await updateCardapio(editandoId, payload);
    else await createCardapio(payload);

    setDialogOpen(false);
    resetForm();
  };

  const openDeleteDialog = (cardapio: Cardapio) => {
    setDeleteTarget({ id: cardapio.id, nome: cardapio.nome });
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteCardapio(deleteTarget.id);
    setDeleteDialogOpen(false);
    setDeleteTarget(null);
  };

  const selectedResumo = useMemo(() => {
    const selectedSet = new Set(form.opcoesIds || []);
    const mapById = new Map<number, Opcao>();
    for (const o of opcoes) mapById.set(o.id, o);

    const list = [...selectedSet]
      .map((id) => mapById.get(id))
      .filter(Boolean) as Opcao[];

    // ordena por nome
    list.sort((a, b) => a.nome.localeCompare(b.nome));
    return list;
  }, [form.opcoesIds, opcoes]);

  const cardapioEditando = useMemo(
    () => (editandoId ? cardapios.find((cardapio) => cardapio.id === editandoId) || null : null),
    [cardapios, editandoId],
  );

  const handleUploadImagem = async (file: File | null) => {
    if (!editandoId || !file) return;
    await uploadCardapioImagem(editandoId, file);
  };

  const publicFormLink = (destino?: "alternativo") => {
    if (typeof window === "undefined") return "/cardapio-da-semana";
    const base = `${window.location.origin}/cardapio-da-semana`;
    return destino === "alternativo" ? `${base}?destino=alternativo` : base;
  };

  const congeladasFormLink = (destino?: "alternativo") => {
    if (typeof window === "undefined") return "/congeladas-da-semana";
    const base = `${window.location.origin}/congeladas-da-semana`;
    return destino === "alternativo" ? `${base}?destino=alternativo` : base;
  };

  const openTelefonesDialog = async () => {
    setTelefonesDialogOpen(true);
    setLoadingTelefones(true);
    try {
      const data = await fetchTelefones();
      setTelefonesForm({
        principal: data.principal || "",
        alternativo: data.alternativo || "",
      });
    } finally {
      setLoadingTelefones(false);
    }
  };

  const handleSaveTelefones = async () => {
    const data = await saveTelefones(telefonesForm);
    setTelefonesForm(data);
    setTelefonesDialogOpen(false);
  };

  return (
    <div className="container mx-auto p-6">
      <Header
        title="Cardápios"
        subtitle="Gerencie os cardápios disponíveis"
        searchValue={busca}
        onSearchChange={setBusca}
      />

      <div className="flex items-center justify-end gap-2 mb-6">
        <Button variant="outline" asChild>
          <a href={publicFormLink()} target="_blank" rel="noreferrer">
            Principal <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={publicFormLink("alternativo")} target="_blank" rel="noreferrer">
            Alternativo <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={congeladasFormLink()} target="_blank" rel="noreferrer">
            <Snowflake className="mr-2 h-4 w-4" /> Congeladas <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
        <Button variant="outline" asChild>
          <a href={congeladasFormLink("alternativo")} target="_blank" rel="noreferrer">
            <Snowflake className="mr-2 h-4 w-4" /> Congeladas alt. <ExternalLink className="h-4 w-4" />
          </a>
        </Button>
        <Button variant="outline" onClick={openTelefonesDialog} disabled={saving}>
          <Phone className="mr-2 h-4 w-4" /> Telefones
        </Button>
        <Button onClick={handleNew} disabled={saving || isLoading}>
          <Plus className="mr-2 h-4 w-4" /> Criar Cardápio
        </Button>
      </div>

      <Card className="mb-6 border-emerald-200">
        <CardHeader>
          <CardTitle>Publicação e produção</CardTitle>
          <p className="text-sm text-muted-foreground">
            O cardápio do site pode ser diferente do utilizado nas rotas e relatórios. Toda segunda-feira, o publicado passa automaticamente a ser o cardápio em produção.
          </p>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 md:items-end">
          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Globe2 className="h-4 w-4" /> Publicado no site</Label>
            <Select
              value={configuracaoOperacional?.publicadoId ? String(configuracaoOperacional.publicadoId) : undefined}
              onValueChange={(value) => saveConfiguracaoOperacional({ publicadoId: Number(value) })}
              disabled={saving || !configuracaoOperacional}
            >
              <SelectTrigger><SelectValue placeholder="Selecione o cardápio público" /></SelectTrigger>
              <SelectContent>
                {cardapios.map((cardapio) => <SelectItem key={cardapio.id} value={String(cardapio.id)}>{cardapio.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2"><Factory className="h-4 w-4" /> Em produção</Label>
            <Select
              value={configuracaoOperacional?.producaoId ? String(configuracaoOperacional.producaoId) : undefined}
              onValueChange={(value) => saveConfiguracaoOperacional({ producaoId: Number(value) })}
              disabled={saving || !configuracaoOperacional}
            >
              <SelectTrigger><SelectValue placeholder="Selecione o cardápio da produção" /></SelectTrigger>
              <SelectContent>
                {cardapios.map((cardapio) => <SelectItem key={cardapio.id} value={String(cardapio.id)}>{cardapio.nome}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div>
              <p className="text-sm font-semibold">Cardápio semanal</p>
              <p className={configuracaoOperacional ? (configuracaoOperacional.publicoPausado ? "text-xs text-amber-700" : "text-xs text-emerald-700") : "text-xs text-muted-foreground"}>
                {!configuracaoOperacional ? "Carregando…" : configuracaoOperacional.publicoPausado ? "Pausado para clientes" : "Disponível para pedidos"}
              </p>
            </div>
            <Button
              type="button"
              className="shrink-0"
              variant={configuracaoOperacional?.publicoPausado ? "default" : "outline"}
              onClick={() => saveConfiguracaoOperacional({ publicoPausado: !configuracaoOperacional?.publicoPausado })}
              disabled={saving || !configuracaoOperacional}
            >
              {configuracaoOperacional?.publicoPausado ? (
                <><PlayCircle className="mr-2 h-4 w-4" /> Liberar</>
              ) : (
                <><PauseCircle className="mr-2 h-4 w-4" /> Pausar</>
              )}
            </Button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div>
              <p className="text-sm font-semibold">Cardápio de congelados</p>
              <p className={configuracaoOperacional ? (configuracaoOperacional.congeladasPausado ? "text-xs text-amber-700" : "text-xs text-emerald-700") : "text-xs text-muted-foreground"}>
                {!configuracaoOperacional ? "Carregando…" : configuracaoOperacional.congeladasPausado ? "Pausado para clientes" : "Disponível para pedidos"}
              </p>
            </div>
            <Button
              type="button"
              className="shrink-0"
              variant={configuracaoOperacional?.congeladasPausado ? "default" : "outline"}
              onClick={() => saveConfiguracaoOperacional({ congeladasPausado: !configuracaoOperacional?.congeladasPausado })}
              disabled={saving || !configuracaoOperacional}
            >
              {configuracaoOperacional?.congeladasPausado ? (
                <><PlayCircle className="mr-2 h-4 w-4" /> Liberar</>
              ) : (
                <><PauseCircle className="mr-2 h-4 w-4" /> Pausar</>
              )}
            </Button>
          </div>
          <label className="flex items-center gap-3 rounded-lg border p-3 md:col-span-2">
            <input
              type="checkbox"
              className="size-5 accent-emerald-700"
              checked={configuracaoOperacional?.blackFridayAtiva ?? false}
              disabled={saving || !configuracaoOperacional}
              onChange={(event) => void saveConfiguracaoOperacional({ blackFridayAtiva: event.currentTarget.checked })}
            />
            <span>
              <span className="block text-sm font-semibold">Campanha Black Friday</span>
              <span className="block text-xs text-muted-foreground">Exibir a promoção de salgados nos cardápios principal e alternativo.</span>
            </span>
          </label>

        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Cardápios Cadastrados</CardTitle>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <SortableHead label="Código" field="codigo" sort={sort} onSort={onSort} />
                  <SortableHead label="Nome" field="nome" sort={sort} onSort={onSort} />
                  <TableHead>Imagens</TableHead>
                  <SortableHead label="Ativo" field="ativo" sort={sort} onSort={onSort} />
                  <div className="flex items-center justify-center gap-2">
                    Ações
                  </div>                </TableRow>
              </TableHeader>

              <TableBody>
                {sortedRows.map((cardapio) => (
                  <TableRow key={cardapio.id}>
                    <TableCell>{cardapio.codigo}</TableCell>
                    <TableCell>{cardapio.nome}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                        <ImageIcon className="h-3 w-3" />
                        {cardapio.imagens?.length || 0}
                      </span>
                    </TableCell>
                    <TableCell>
                      {cardapio.ativo ? (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800">
                          <Check className="mr-1 h-3 w-3" />
                          Ativo
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-800">
                          Inativo
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleToggleAtivo(cardapio)}
                        disabled={saving}
                        title={cardapio.ativo ? "Inativar" : "Ativar"}
                      >
                        <Power className={`h-4 w-4 ${cardapio.ativo ? "text-green-600" : "text-gray-500"}`} />
                      </Button>

                      <Button variant="ghost" size="icon" onClick={() => handleEdit(cardapio)} disabled={saving}>
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <Button variant="ghost" size="icon" onClick={() => openDeleteDialog(cardapio)} disabled={saving}>
                        <Trash className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}

                {cardapiosFiltrados.length === 0 && !isLoading && (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-4">
                      Nenhum cardápio cadastrado.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* MODAL CRIAR/EDITAR */}
      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) resetForm();
        }}
      >
        <DialogContent className="max-w-5xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editandoId ? "Editar Cardápio" : "Novo Cardápio"}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="nome">Nome</Label>
                <Input
                  id="nome"
                  value={form.nome}
                  onChange={(e) => setForm((p) => ({ ...p, nome: e.target.value }))}
                  disabled={saving}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="codigo">Código</Label>
                <Input
                  id="codigo"
                  value={form.codigo}
                  onChange={(e) => setForm((p) => ({ ...p, codigo: e.target.value }))}
                  disabled={saving}
                />
                <p className="text-xs text-muted-foreground">Código para ordenação dos cardápios</p>
              </div>
            </div>

            <div className="space-y-3 border-t pt-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <Label>Imagens do cardápio</Label>
                  <p className="text-xs text-muted-foreground">
                    Use JPG, PNG ou WEBP. Essas imagens ficarão disponíveis para envio pelo WhatsApp.
                  </p>
                </div>
                {editandoId ? (
                  <label className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90">
                    <Upload className="h-4 w-4" />
                    Adicionar imagem
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      disabled={saving}
                      onChange={(event) => {
                        const file = event.target.files?.[0] || null;
                        void handleUploadImagem(file);
                        event.target.value = "";
                      }}
                    />
                  </label>
                ) : (
                  <span className="text-xs text-muted-foreground">Salve o cardápio antes de anexar imagens.</span>
                )}
              </div>

              {cardapioEditando?.imagens?.length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {cardapioEditando.imagens.map((imagem) => (
                    <div key={imagem.id} className="overflow-hidden rounded-lg border bg-white">
                      <img src={imageUrl(imagem.url)} alt={imagem.nome} className="h-32 w-full object-cover" />
                      <div className="flex items-center justify-between gap-2 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{imagem.nome}</p>
                          <p className="text-xs text-muted-foreground">{Math.round(imagem.tamanho / 1024)} KB</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={saving}
                          onClick={() => void deleteCardapioImagem(editandoId!, imagem.id)}
                          title="Remover imagem"
                        >
                          <Trash className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                  Nenhuma imagem anexada neste cardápio.
                </div>
              )}
            </div>



            <div className="space-y-2 border-t pt-4">
              <Label>Refeições (opções)</Label>

              <ScrollArea className="h-[460px] rounded-md border">
                <div className="p-4">
                  {Object.entries(opcoesPorCategoria).map(([categoria, opcoesCategoria]) => (
                    <div key={categoria} className="mb-4">
                      <h3 className="mb-2 font-medium">
                        {categoria}
                      </h3>

                      <div className="space-y-2">
                        {opcoesCategoria.map((opcao) => {
                          const selecionada = (form.opcoesIds || []).includes(opcao.id);

                          return (
                            <div key={opcao.id} className="rounded-md border border-transparent px-2 py-2 data-[selected=true]:border-emerald-100 data-[selected=true]:bg-emerald-50/40" data-selected={selecionada}>
                              <div className="flex items-center space-x-2">
                                <Checkbox
                                  id={`opcao-${opcao.id}`}
                                  checked={selecionada}
                                  onCheckedChange={() => handleToggleOpcao(opcao.id)}
                                  disabled={saving}
                                />
                                <Label htmlFor={`opcao-${opcao.id}`} className="font-medium">
                                  {opcao.nome}
                                </Label>
                              </div>

                              {selecionada && opcao.tipo === "MARMITA" && (
                                <div className="ml-7 mt-3 space-y-2">
                                  {(opcao.componentes || []).length === 0 ? (
                                    <p className="text-xs text-muted-foreground">
                                      Esta opção não possui componentes cadastrados.
                                    </p>
                                  ) : (
                                    (opcao.componentes || []).map((componente) => {
                                      const key = `${opcao.id}:${componente.opcaoPreparoId}`;

                                      return (
                                        <div
                                          key={componente.opcaoPreparoId}
                                          className="grid grid-cols-1 gap-2 rounded-md border bg-white px-3 py-2 md:grid-cols-[minmax(0,1fr)_220px] md:items-center"
                                        >
                                          <div className="min-w-0">
                                            <p className="truncate text-sm font-semibold text-slate-800">
                                              {componente.preparoNome || "-"}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                              {labelComponente(componente.tipo)} · {componente.porcentagem}%
                                            </p>
                                          </div>

                                          <Select
                                            value={form.montadores[key] || "none"}
                                            onValueChange={(value) =>
                                              handleChangeMontador(opcao.id, componente.opcaoPreparoId, value)
                                            }
                                            disabled={saving}
                                          >
                                            <SelectTrigger>
                                              <SelectValue placeholder="Montador" />
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="none">Sem montador</SelectItem>
                                              {montadores.map((montador) => (
                                                <SelectItem key={montador.id} value={String(montador.id)}>
                                                  {montador.nome}
                                                </SelectItem>
                                              ))}
                                            </SelectContent>
                                          </Select>
                                        </div>
                                      );
                                    })
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      <Separator className="my-2" />
                    </div>
                  ))}
                </div>
              </ScrollArea>

              <p className="text-xs text-muted-foreground">
                A ordem é definida pela ordem de seleção (você pode melhorar depois com drag & drop).
              </p>
            </div>

            <div className="flex justify-end space-x-2 pt-4">
              <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={saving}>
                Cancelar
              </Button>
              <Button onClick={handlePreSave} disabled={saving}>
                {saving ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={telefonesDialogOpen} onOpenChange={setTelefonesDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Telefones do formulário de cardápio</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="space-y-2">
              <Label htmlFor="telefone-principal">WhatsApp principal</Label>
              <Input
                id="telefone-principal"
                value={telefonesForm.principal}
                onChange={(e) => setTelefonesForm((p) => ({ ...p, principal: e.target.value }))}
                placeholder="Ex: 43999999999"
                disabled={saving || loadingTelefones}
              />
              <p className="text-xs text-muted-foreground">Usado em /cardapio-da-semana.</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="telefone-alternativo">WhatsApp alternativo</Label>
              <Input
                id="telefone-alternativo"
                value={telefonesForm.alternativo}
                onChange={(e) => setTelefonesForm((p) => ({ ...p, alternativo: e.target.value }))}
                placeholder="Ex: 43999999999"
                disabled={saving || loadingTelefones}
              />
              <p className="text-xs text-muted-foreground">Usado em /cardapio-da-semana?destino=alternativo e /congeladas-da-semana?destino=alternativo.</p>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setTelefonesDialogOpen(false)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSaveTelefones} disabled={saving || loadingTelefones}>
              {saving ? "Salvando..." : "Salvar telefones"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* CONFIRMAR SALVAR */}
      <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar Seleção</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            <h3 className="mb-2 font-medium">Opções selecionadas:</h3>

            {selectedResumo.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhuma opção selecionada.</p>
            ) : (
              <ul className="ml-4 list-disc">
                {selectedResumo.map((op) => (
                  <li key={op.id} className="text-sm">
                    {op.nome}
                    {op.tipo === "MARMITA" && op.categoriaDescricao ? (
                      <span className="text-muted-foreground"> — {op.categoriaDescricao}</span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDialogOpen(false)} disabled={saving}>
              Voltar
            </Button>
            <Button onClick={handleConfirmSave} disabled={saving}>
              Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ALERT DIALOG EXCLUIR */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Excluir cardápio?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleteTarget?.nome
                ? `Você tem certeza que deseja excluir "${deleteTarget.nome}"? Essa ação não pode ser desfeita.`
                : "Você tem certeza que deseja excluir este cardápio? Essa ação não pode ser desfeita."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooterUi>
            <AlertDialogCancel disabled={saving}>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={saving}>
              Excluir
            </AlertDialogAction>
          </AlertDialogFooterUi>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
