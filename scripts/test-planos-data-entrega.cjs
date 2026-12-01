// Sem API ou banco: regressão da aba Planos de Pedidos em aberto.
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm'), ts = require('typescript');
process.env.TZ = 'America/Sao_Paulo';
const compilar = code => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', compilar(fs.readFileSync(path.join(__dirname, '../lib/plano-pendente-data.ts'), 'utf8')))(mod, mod.exports);
const { referenciaPlanoPendente } = mod.exports;
const compra = { status: 'PENDENTE', valor: 199, consumoUnidades: 0, consumoEntregas: 0, consumoAdicionais: 0, pedido: { agendamento: { data: '2026-12-02T15:00:00.000Z' } } };
const plano = { id: 1, createdAt: '2026-11-30T15:00:00.000Z', pagamentos: [compra] };
assert.equal(referenciaPlanoPendente(plano).dataReferencia, compra.pedido.agendamento.data);
assert.equal(referenciaPlanoPendente(plano).dataEhEntrega, true);
assert.equal(referenciaPlanoPendente({ ...plano, pagamentos: [] }).dataReferencia, plano.createdAt);
assert.equal(referenciaPlanoPendente({ ...plano, pagamentos: [{ ...compra, pedido: null }] }).dataEhEntrega, false);
for (const invalido of [{ ...compra, status: 'CONFIRMADO' }, { ...compra, status: 'CANCELADO' }, { ...compra, consumoUnidades: 1 }, { ...compra, consumoEntregas: 1 }, { ...compra, consumoAdicionais: 1 }, { ...compra, valor: 0 }]) {
  assert.equal(referenciaPlanoPendente({ ...plano, pagamentos: [invalido, compra] }).pagamentoCompra, compra);
}
const file = path.join(__dirname, '../app/(protected)/pedidos-aberto/page.tsx');
const source = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
const trechos = {};
function visitar(node) {
  if (ts.isVariableDeclaration(node) && ['planosNaoPagosDoDia', 'datasComPendencias'].includes(node.name.getText())) trechos[node.name.getText()] = node.initializer.getText(source);
  if (ts.isFunctionDeclaration(node) && node.name?.text === 'toISODateOnly') trechos.toISODateOnly = node.getText(source);
  ts.forEachChild(node, visitar);
}
visitar(source);
function renderizar(dataFiltro, planosNaoPagos) {
  const context = { referenciaPlanoPendente, dataFiltro, planosNaoPagos, pedidosPendentesCalendario: [], useMemo: fn => fn() };
  vm.runInNewContext(compilar(`${trechos.toISODateOnly}; lista = ${trechos.planosNaoPagosDoDia}; calendario = ${trechos.datasComPendencias};`), context);
  return context;
}
assert.equal(renderizar('2026-11-30', [plano]).lista.length, 0, 'Plano com entrega futura não fica no dia da compra');
let tela = renderizar('2026-12-02', [plano]);
assert.equal(tela.lista.length, 1); assert.equal(tela.lista[0].dataEhEntrega, true);
assert.equal(tela.calendario.has('2026-12-02'), true); assert.equal(tela.calendario.has('2026-11-30'), false);
const reagendado = { ...plano, pagamentos: [{ ...compra, pedido: { agendamento: { data: '2026-12-03T15:00:00.000Z' } } }] };
assert.equal(renderizar('2026-12-02', [reagendado]).lista.length, 0);
assert.equal(renderizar('2026-12-03', [reagendado]).lista.length, 1);
assert.equal(renderizar('2026-11-30', [{ ...plano, pagamentos: [] }]).lista.length, 1, 'Sem entrega vinculada mantém referência da compra');
console.log('OK: compra em 30/11 e entrega em 02/12 aparece só em 02/12; calendário, reagendamento, compras sem entrega e pagamentos válidos cobertos.');
