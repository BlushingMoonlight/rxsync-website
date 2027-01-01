// Central RXSync: a lista de Clientes diz a verdade. Com o servidor SIMULADO (nada sai para a internet):
//   1. a lista que não carregou mostra o erro e "Tentar de novo", nunca "nenhum cliente", e a tentativa seguinte pergunta
//      outra vez ao servidor;
//   2. no computador, a situação mudada na ficha aparece também na lista ao lado;
//   3. salvar as configurações sem mexer em nada não manda nada.
// Uso (precisa do Playwright): node scripts/testes/central_lista_de_clientes.mjs
import { abrirNavegador, servirSite, entrar, CHAVES_LIGADAS, DADOS, ficha } from './apoio/central_simulado.mjs';
let falhas = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); falhas++; } else console.log('✓ ' + m); return c; };
const site = await servirSite(); const browser = await abrirNavegador(); const erros = [];
async function parte(nome, largura, respostas, fn) {
  const ctx = await browser.newContext({ viewport: { width: largura, height: 900 } }); const p = await ctx.newPage(); p.setDefaultTimeout(6000);
  p.on('pageerror', e => erros.push(String(e))); const chamadas = [];
  try { await entrar(p, site.base, CHAVES_LIGADAS(), chamadas, respostas); await fn(p, chamadas); } catch (e) { ok(false, nome + ': ' + String(e.message).split('\n')[0]); }
  await ctx.close();
}
const ir = (p, r) => p.evaluate(x => { location.hash = '#' + x; }, r);
const lista = () => ({ ok: true, ...DADOS.clientes });
const nome = DADOS.clientes.dados ? DADOS.clientes.dados.clientes.find(x => x.cliente_id === 'CLI-001').nome : '';

for (const [largura, rota] of [[390, 'clientes'], [1280, 'clientes'], [1280, 'clientes/CLI-001']]) {
  let cai = true;
  await parte('lista que falhou', largura, { clientes: () => cai ? { ok: false, mensagem: 'O servidor não respondeu.' } : lista() }, async p => {
    await ir(p, rota); await p.locator('#conteudo').getByText('O servidor não respondeu.').waitFor();
    ok(!/Nenhum cliente|Nenhuma clínica/.test(await p.locator('#conteudo').innerText()), `${largura} px, #${rota}: a falha aparece como falha, não como lista vazia`);
    cai = false; await p.locator('#conteudo').getByRole('button', { name: 'Tentar de novo' }).click();
    await p.locator('#conteudo .linha.cli', { hasText: nome }).first().waitFor(); ok(true, `${largura} px, #${rota}: "Tentar de novo" traz a lista`);
  });
}
let pausada = false;
await parte('lista ao lado', 1280, { situacao_pausar: () => { pausada = true; return { ok: true, mensagem: 'Pausada.' }; },
  clientes: () => { const r = structuredClone(lista()); if (pausada) r.dados.clientes.find(x => x.cliente_id === 'CLI-001').ativo = false; return r; } }, async p => {
  await ir(p, 'clientes/CLI-001'); const linha = p.locator('#conteudo .linha.cli', { hasText: nome }).first(); await linha.waitFor();
  ok(!/Pausada/.test(await linha.innerText()), 'lista ao lado: antes, a clínica não está pausada');
  await p.locator('#conteudo').getByRole('button', { name: 'Ações' }).click(); await p.locator('#camada .menu-acoes button', { hasText: 'Pausar' }).first().click();
  await p.locator('#camada form.janela button[type=submit]').click(); await p.waitForTimeout(600);
  ok(pausada && /Pausada/.test(await linha.innerText()), 'lista ao lado: depois de pausar na ficha, a lista mostra "Pausada"');
});
await parte('configurações', 1280, { cliente: () => { const c = ficha(); c.completa.campos.resumo_teste_frequencia = null; return { ok: true, cliente: c }; } }, async (p, chamadas) => {
  await ir(p, 'clientes/CLI-001/cadastro'); const g = p.locator('#conteudo details.grupo', { has: p.locator('summary', { hasText: 'Configurações' }) }).first();
  await g.locator('summary').click(); await g.getByRole('button', { name: 'Salvar' }).click(); await p.waitForTimeout(400);
  ok(!chamadas.some(c => c.acao === 'cliente_editar_configuracoes') && await p.locator('#camada form.janela').count() === 0, 'configurações: salvar sem mexer em nada não manda nada');
});
await browser.close(); site.fechar();
ok(!erros.length, 'sem erro de script na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
console.log(falhas ? `${falhas} falha(s).` : 'Tudo certo: a lista de Clientes diz a verdade.');
process.exit(falhas ? 1 : 0);
