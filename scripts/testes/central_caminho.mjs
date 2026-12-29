// Central RXSync: o caminho no alto de cada seção (as migalhas, no iPad e no computador) começa pelo grupo do menu em que
// a seção está (rxsync-sistema DEC-191: Operação, Análise e Sistema), nunca por um nome que não é grupo do menu
// ("Administração") nem por outro grupo (pente fino da camada 3, I-08). Seção sem grupo no caminho
// (Hoje, Clientes) passa.
// E a resposta atrasada: quem troca de tela antes de o servidor responder fica na tela nova. O que chega depois, também o erro, não muda o
// conteúdo, o alto da página nem o endereço, em nenhuma tela; e a gravação que estava a caminho vai uma vez só. A ação que leva a outra tela no fim
// (excluir, perdido, encerrar o lead) não leva quem já saiu: só o aviso aparece. Com o servidor SIMULADO (scripts/testes/apoio/central_simulado.mjs: nada sai para a internet).
// Uso (precisa do Playwright): node scripts/testes/central_caminho.mjs
import fs from 'node:fs';
import { abrirNavegador, servirSite, entrar, CHAVES_LIGADAS, N8N } from './apoio/central_simulado.mjs';
let falhas = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); falhas++; } else console.log('✓ ' + m); return c; };
const site = await servirSite(); const browser = await abrirNavegador();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage(); page.setDefaultTimeout(15000);
const erros = []; page.on('pageerror', e => erros.push(String(e)));
await entrar(page, site.base, CHAVES_LIGADAS(), [], {});
// As seções e os grupos, lidos da fonte (central/fonte/03_casca.js, SECOES).
const casca = fs.readFileSync('central/fonte/03_casca.js', 'utf8');
const secoes = [...casca.matchAll(/\{ id: '([a-z]+)', nome: '([^']+)'[^}]*?grupo: '([^']+)'/g)].map(m => ({ id: m[1], nome: m[2], grupo: m[3] }));
ok(secoes.length >= 12, 'as seções do menu (' + secoes.length + ')');
const grupos = new Set(secoes.map(s => s.grupo));
for (const s of secoes) {
  await page.evaluate(id => { location.hash = id; }, s.id);
  await page.waitForFunction(id => (location.hash === '#' + id) && document.querySelector('#topo .migalhas li'), s.id);
  await page.waitForTimeout(150);
  const itens = (await page.locator('#topo .migalhas li').allTextContents()).map(t => t.trim());
  const primeiro = itens.length > 1 ? itens[0] : '';
  ok(!primeiro || primeiro === s.grupo || primeiro === s.nome, `${s.nome}: o caminho começa por "${primeiro || s.nome}"` + (primeiro && primeiro !== s.grupo && primeiro !== s.nome ? ` (no menu, o grupo é "${s.grupo}"${grupos.has(primeiro) ? '' : '; "' + primeiro + '" não é grupo do menu'})` : ''));
}
await ctx.close();

// ---------- a resposta atrasada
const foto = p => p.evaluate(() => { const t = i => document.getElementById(i); return JSON.stringify([location.hash, document.title, t('topo').innerText, t('conteudo').innerHTML, !!document.querySelector('.q-ficha'), t('camada').childElementCount]); });
const resumoDe = f => { const v = JSON.parse(f); return v[0] + ' com "' + ((v[3].match(/<h1[^>]*>([^<]*)/) || [])[1] || 'aviso, sem título') + '"'; };
async function lenta(crm) {   // uma Central em que o teste segura as respostas (segurar) e as entrega quando quiser (soltar)
  const c = await browser.newContext({ viewport: { width: 1280, height: 900 } }), p = await c.newPage(); p.setDefaultTimeout(15000);
  p.on('pageerror', e => erros.push(String(e)));
  const chamadas = [], chaves = CHAVES_LIGADAS(); if (crm) chaves.tela_leads_crm = 'SIM';
  await entrar(p, site.base, chaves, chamadas, crm ? { crm_marca: { ok: true, dados: { marca: 'm1' } } } : {});
  let presas = null, erro = false, abertas = 0, so = null;
  await p.route(N8N, async r => {
    abertas++;
    if (presas && (!so || (r.request().postData() || '').includes('"acao":"' + so + '"'))) await new Promise(f => presas.push(f));
    if (erro) await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: false, mensagem: 'Erro atrasado (simulado).' }) }); else await r.fallback();
    abertas--;
  });
  const ir = async h => { await p.evaluate(x => new Promise(f => { if (location.hash === '#' + x) return f(); addEventListener('hashchange', () => f(), { once: true }); location.hash = x; }), h); };
  return { c, p, chamadas, ir, segurar: (e, acao) => { presas = []; erro = !!e; so = acao || null; }, presas: () => presas.length,
    soltar: async () => { const l = presas; presas = null; l.forEach(f => f()); do await p.waitForTimeout(120); while (abertas); await p.waitForTimeout(80); erro = false; } };
}
async function trocaAntes(L, rota, erro) {   // abre a rota, vai para o Mais antes da resposta e só então deixa o servidor responder
  await L.ir('hoje'); await L.p.waitForFunction(() => !document.querySelector('#conteudo [aria-busy=true]')); await L.p.waitForTimeout(60);
  L.segurar(erro); await L.ir(rota);
  await L.p.waitForTimeout(60); const pediu = L.presas();
  await L.ir('mais'); await L.p.locator('#conteudo h1', { hasText: 'Mais' }).waitFor(); await L.p.waitForTimeout(60);
  const antes = await foto(L.p); await L.soltar(); const depois = await foto(L.p);
  return { pediu, igual: antes === depois, ficou: resumoDe(depois) };
}
for (const crm of [false, true]) {
  const L = await lenta(crm), nome = crm ? 'com o CRM' : 'sem o CRM';
  const rotas = [...secoes.map(s => s.id), 'hoje', 'clientes/lista', 'clientes/CLI-001', 'clientes/CLI-001/historico', 'indicacoes/1', ...(crm ? ['leads/teste', 'leads/perdidos', 'leads/LEAD-0001', 'clientes/sairam'] : ['leads/1'])].filter((r, i, l) => l.indexOf(r) === i && r !== 'mais');
  for (const erro of [false, true]) {
    const ruins = []; let comPedido = 0;
    for (const r of rotas) { const x = await trocaAntes(L, r, erro); if (x.pediu) comPedido++; if (!x.igual) ruins.push(`${r} → ${x.ficou}`); }
    ok(!ruins.length && comPedido >= 10, `${nome}, ${erro ? 'o erro atrasado' : 'a resposta atrasada'} não mexe na tela aberta depois (${comPedido} telas com pedido a caminho)` + (ruins.length ? ': ' + ruins.join('; ') : ''));
  }
  if (!crm) {   // a gravação lenta, com a troca de tela no meio
    await L.ir('avisos'); const b = L.p.locator('#conteudo button', { hasText: /^(Já vi|Marcar todos como lidos)$/ }).first(); await b.waitFor();
    L.segurar(); await b.click(); await L.p.waitForTimeout(60); await L.ir('mais'); await L.soltar();
    const n = L.chamadas.filter(x => x.acao === 'avisos_lidos').length;
    ok(n === 1 && await L.p.locator('#conteudo h1', { hasText: 'Mais' }).count() === 1, `a gravação a caminho chega ao servidor uma vez só, e a tela continua no Mais (${n})`);
  }
  // as ações que levam a outra tela no fim: quem já saiu fica onde está, com o aviso; quem não saiu é levado, como sempre
  const J = L.p.locator('#camada .janela'), bot = (n, o) => (o || L.p.locator('#conteudo')).getByRole('button', { name: n, exact: true }).first();
  const excluir = async () => { await bot('Ações').click(); await L.p.locator('#camada .menu-acoes button', { hasText: 'Excluir a clínica' }).first().click(); await J.locator('#c-motivo').fill('Pediu por e-mail'); await J.locator('#c-nome-clinica').fill(await J.locator('label[for=c-nome-clinica] b').textContent()); await bot('Excluir', J).click(); };
  const acoes = crm ? [['Marcar como perdido', 'crm_perdido', 'leads/LEAD-000007', '#leads/perdidos', async () => { await bot('Marcar como perdido').click(); await J.getByText('Achou caro').click(); await bot('Marcar como perdido', J).click(); }]]
    : [['Encerrar o lead', 'lead_encerrar', 'leads/' + 'a'.repeat(32), '#leads', async () => { await bot('Encerrar o lead').click(); await bot('Encerrar', J).click(); }], ['Excluir a clínica', 'cliente_excluir', 'clientes/CLI-001', '#clientes', excluir]];
  for (const [n, acao, rota, fim, tocar] of acoes) for (const para of ['mais', crm ? 'leads/LEAD-000030' : 'clientes/lista', null]) {
    await L.ir('hoje'); await L.p.evaluate(() => { document.getElementById('rapida').hidden = true; }); await L.ir(rota); await L.p.waitForFunction(() => document.querySelector('#conteudo h1') && !document.querySelector('#conteudo [aria-busy=true]'));
    const antes = L.chamadas.filter(x => x.acao === acao).length;
    L.segurar(false, acao); await tocar(); for (let i = 0; i < 60 && !L.presas(); i++) await L.p.waitForTimeout(50);
    if (para) { await L.ir(para); await L.p.waitForTimeout(150); }
    await L.soltar(); await L.p.waitForTimeout(250);
    const hash = await L.p.evaluate(() => location.hash), aviso = await L.p.locator('#rapida:not([hidden])').textContent({ timeout: 1000 }).catch(() => ''), vezes = L.chamadas.filter(x => x.acao === acao).length - antes;
    ok(hash === (para ? '#' + para : fim) && aviso && vezes === 1, `"${n}", ${para ? 'saindo antes para #' + para + ': fica lá' : 'sem sair: vai para ' + fim}, com o aviso e uma gravação só` + (hash === (para ? '#' + para : fim) ? '' : ' (foi para ' + hash + ')') + ` ("${aviso.slice(0, 30)}", ${vezes})`);
  }
  await L.c.close();
}
ok(!erros.length, 'sem erro de script na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
await browser.close(); site.fechar();
console.log(falhas ? `${falhas} falha(s).` : 'Tudo certo: o caminho de cada seção começa pelo grupo do menu, e a resposta atrasada não troca a tela.');
process.exit(falhas ? 1 : 0);
