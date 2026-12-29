// Painel (painel/): gravar numa folha e fechá-la antes de o servidor responder. A recusa (conflito de horário, fora da grade, outro motivo) e a
// queda da conexão aparecem na mensagem rápida, onde a pessoa estiver, com o paciente ou o horário na frente; o sucesso também; e a gravação vai
// uma vez só. Vale para marcar, editar, remarcar, bloquear horário, cadastrar paciente e conectar o Asaas. Com a folha aberta, o erro
// continua nela. Com o n8n SIMULADO aqui (nada sai para a internet; dados inventados).
// Uso (precisa do Playwright): node scripts/testes/painel_folha_fechada.mjs
import { abrirNavegador, servirSite } from './apoio/central_simulado.mjs';
let falhas = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); falhas++; } else console.log('✓ ' + m); return c; };
const N8N = 'https://rxsync-n8nwithpostgres-a30144-187-127-49-110.sslip.io/webhook/', SESSAO = 'a'.repeat(64);
// "amanhã" no fuso do navegador do teste (a CI roda em UTC: das 21h à meia-noite de Brasília, o dia da máquina já é o seguinte)
const p2 = n => String(n).padStart(2, '0'), dia = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(Date.now() + 86400000));
const em = h => `${dia}T${p2(h)}:00:00-03:00`;
const base = { status: 'confirmado', criado_por: 'manual', visto: true, pago_em: null, observacoes: '' };
const CONSULTAS = () => [{ ...base, id: 11, nome_paciente: 'Ana Souza', telefone_paciente: '41999991111', servico: 'Consulta', inicio: em(9), fim: em(10) },
  { ...base, id: 13, nome_paciente: 'Horário bloqueado', telefone_paciente: '-', servico: 'BLOQUEIO', inicio: em(12), fim: em(13) }];
let resposta = null, balao = false; const chamadas = [];
function responder(url, b) {
  const caminho = url.slice(N8N.length); chamadas.push(b.acao);
  if (caminho === 'pagamento-clinica') return b.acao === 'conectar' ? resposta : { ok: true, conectado: false };
  if (caminho === 'painel-entrada' && b.acao === 'tour_ler') return { ok: true, tour: { assistente_gestao: 'visto', '*': 'pulado' } };
  if (caminho === 'integracao-agenda') return { ok: true, conectado: false };
  if (caminho !== 'autoedicao') return { ok: true, data: [] };
  if (b.acao === 'abrir') return { ok: true, papel: 'dono', editaveis: { nome_exibicao: 'Clínica Teste', fuso_horario: 'America/Sao_Paulo', func_pagamento_link: 'SIM' }, somenteLeitura: { plano: 'Gestão' }, limite_catalogo: 500,
    recursos: Object.fromEntries(['documentos', 'fila', 'pesquisa', 'reconhecer', 'tipo_visita', 'empilhamento', 'preconsulta', 'medicos', 'relacionamento', 'assistente_dono', 'pacientes'].map(k => [k, k === 'pacientes']).concat([['assistente_painel', balao]])) };
  if (['agenda_criar', 'agenda_editar', 'paciente_salvar'].includes(b.acao)) return { ok: true, data: resposta };
  if (b.acao === 'agenda_listar') return { ok: true, data: CONSULTAS() };
  if (b.acao === 'agenda_livres') return { ok: true, data: { ok: true, reservio: false, duracao_min: 60, livres: [{ inicio: em(15), fim: em(16) }] } };
  if (b.acao === 'agenda_aviso_previa') return { ok: true, data: { pode_avisar: false, motivo: 'teste.' } };
  if (b.acao === 'paciente_listar') return { ok: true, data: { ok: true, total: 0, pacientes: [] } };
  return { ok: true, data: [] };
}
const site = await servirSite(), browser = await abrirNavegador(), ctx = await browser.newContext({ viewport: { width: 900, height: 900 }, timezoneId: 'America/Sao_Paulo' });
await ctx.addInitScript(s => { try { sessionStorage.setItem('painel_sessao', s); } catch (e) {} }, SESSAO);
let presa = null;   // a gravação que o teste segura: { acao, solta, cai }
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, async r => {
  const q = r.request(), cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  if (!q.url().startsWith(N8N)) return r.abort();
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cab });
  let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch {}
  const corpo = responder(q.url(), b), p = presa;
  if (p && p.acao === b.acao) { p.chegou(); await p.espera; if (p.cai) return r.abort(); }
  return r.fulfill({ status: 200, contentType: 'application/json', headers: cab, body: JSON.stringify(corpo) });
});
const page = await ctx.newPage(); page.setDefaultTimeout(8000); const erros = []; page.on('pageerror', e => erros.push(String(e)));
const janela = page.locator('#camada .janela'), toast = page.locator('#toast:not([hidden])');
const abrir = async rota => { await page.goto('about:blank'); await page.goto(site.base + '/painel/#' + rota); await page.locator('#app').waitFor({ state: 'visible' }); };
const agenda = async nome => { await abrir('agenda'); await page.locator('#calViews').getByRole('button', { name: 'Lista' }).click(); if (nome) await page.locator('#agLista .linha', { hasText: nome }).first().locator('.linha-abrir').click(); };
const menu = async t => { await page.locator('#agMais').click(); await janela.getByRole('button', { name: t }).click(); };
// Cada caso abre a folha e grava. "quem": o que vem na frente do aviso.
const CASOS = {
  marcar: ['agenda_criar', /^Carla Dias · .*10:00 · /, async () => { await agenda(); await page.locator('#agNovo, #agNovoTopo').locator('visible=true').first().click(); await page.fill('#agfNome', 'Carla Dias'); await page.fill('#agfTel', '41977773333'); await page.fill('#agfServ', 'Consulta'); await page.fill('#agfData', dia); await page.fill('#agfHora', '10:00'); await page.click('#agfSalvar'); }],
  editar: ['agenda_editar', /^Ana Souza · .*11:00 · /, async () => { await agenda('Ana Souza'); await janela.getByRole('button', { name: 'Remarcar' }).click(); await page.click('#remMao'); await page.fill('#agfHora', '11:00'); await page.click('#agfSalvar'); }],
  'editar o bloqueio': ['agenda_editar', /^(?!Horário bloqueado ·).*14:00 · /, async () => { await agenda('bloqueado'); await janela.getByRole('button', { name: 'Editar' }).click(); await page.fill('#agfHora', '14:00'); await page.click('#agfSalvar'); }],
  remarcar: ['agenda_editar', /^Ana Souza · /, async () => { await agenda('Ana Souza'); await janela.getByRole('button', { name: 'Remarcar' }).click(); await page.locator('#remFolha .filtros button').nth(1).click(); await page.locator('#remLivres').getByRole('button', { name: '15:00' }).click(); await page.locator('#remAviso', { hasText: 'não é avisado' }).waitFor(); await page.click('#remOk'); }],
  bloquear: ['agenda_criar', /^.*12:00 · /, async () => { await agenda(); await menu('Bloquear horário'); await page.fill('#blqData', dia); await janela.getByRole('button', { name: 'Bloquear', exact: true }).click(); }],
  'cadastrar paciente': ['paciente_salvar', /^Davi Lima · /, async () => { await abrir('pacientes'); await page.locator('#pacNovo, #pacNovoTopo').locator('visible=true').first().click(); await page.fill('#pacF_nome', 'Davi Lima'); await page.fill('#pacF_telefone', '41966664444'); await page.click('#pacSalvar'); }],
  'conectar o Asaas': ['conectar', /^Conectar o Asaas · /, async () => { await abrir('agenda/horarios/pagamento'); await page.locator('#pagModo button[data-v="asaas"]').click(); await page.fill('#asaasChave', '$aact_hmlg_' + 'x'.repeat(24)); await page.check('#asaasAceite'); await janela.getByRole('button', { name: 'Conectar', exact: true }).click(); }],
};
const CONFLITO = { ok: false, erro: 'conflito' }, GRADE = { ok: false, erro: 'fora_da_grade' };
const PROVAS = [
  ...['marcar', 'editar', 'remarcar'].flatMap(c => [[c, 'conflito de horário', CONFLITO, /já (existe uma|tem) consulta/i], [c, 'fora da grade', GRADE, /marque "Permitir encaixe"/], [c, 'queda da conexão', null, /sem conexão/]]),
  ['marcar', 'recusa sem motivo conhecido', { ok: false, erro: 'dados' }, /Confira o nome, o telefone e o horário/], ['marcar', 'sucesso', { ok: true, id: 99 }, /Salvo\./], ['editar', 'sucesso', { ok: true, id: 11 }, /Salvo\./], ['remarcar', 'sucesso', { ok: true, id: 11 }, /Remarcada para/],
  ['editar o bloqueio', 'recusa', CONFLITO, /Já existe uma consulta/], ['editar o bloqueio', 'queda da conexão', null, /sem conexão/],
  ['bloquear', 'recusa', { ok: false, mensagem: 'Não deu para bloquear este horário.' }, /Não deu para bloquear/], ['bloquear', 'queda da conexão', null, /sem conexão/], ['bloquear', 'sucesso', { ok: true, id: 98 }, /Horário bloqueado\./],
  ['cadastrar paciente', 'recusa', { ok: false, erro: 'telefone' }, /./], ['cadastrar paciente', 'queda da conexão', null, /./],
  ['conectar o Asaas', 'recusa', { ok: false, mensagem: 'O Asaas não aceitou esta chave.' }, /não aceitou esta chave/], ['conectar o Asaas', 'queda da conexão', null, /Não consegui falar com o servidor/],
];
async function gravar(caso, r) {
  const [acao, , tocar] = CASOS[caso]; resposta = r || { ok: true };
  let solta, chegou; const espera = new Promise(f => { solta = f; }), veio = new Promise(f => { chegou = f; });
  presa = { acao, espera, chegou, cai: !r }; const antes = chamadas.filter(x => x === acao).length;
  await tocar(); await veio;
  return { soltar: async () => { solta(); presa = null; await page.waitForTimeout(250); return chamadas.filter(x => x === acao).length - antes; } };
}
// Fecha tudo como a pessoa faria: o "Fechar" ou o Esc, e o "Descartar" quando pergunta.
async function fecharTudo() { for (let i = 0; i < 6 && await janela.count(); i++) { if (await page.locator('#confOk').count()) await page.click('#confOk'); else await page.keyboard.press('Escape'); await page.waitForTimeout(40); } if (await janela.count()) throw new Error('a folha não fechou'); }
for (const [caso, nome, r, texto] of PROVAS) {
  const g = await gravar(caso, r); await fecharTudo();
  await page.evaluate(() => { location.hash = 'conta'; }); await page.waitForTimeout(80);
  const n = await g.soltar(), t = await toast.locator('span').first().textContent({ timeout: 700 }).catch(() => ''), onde = await page.evaluate(() => location.hash);
  ok(CASOS[caso][1].test(t) && texto.test(t) && n === 1 && onde === '#conta', `${caso}, folha fechada, ${nome}: o aviso aparece onde a pessoa está ("${t.slice(0, 90)}", ${n} gravação)`);
}
// Fica tempo bastante para ler: 8 segundos depois, o erro continua à vista (e aparece mesmo com outra folha aberta).
{ const g = await gravar('marcar', CONFLITO); await fecharTudo(); await menu('Bloquear horário'); await g.soltar();
  const vista = await toast.evaluate(e => { const q = e.getBoundingClientRect(), x = document.elementFromPoint(q.left + 20, q.top + q.height / 2); return !!x && e.contains(x); }, null, { timeout: 700 }).catch(() => false);
  ok(vista, 'com outra folha aberta, o aviso fica por cima dela'); await page.waitForTimeout(8000); ok(await toast.count() === 1, 'o erro continua na tela 8 segundos depois'); }
// O aviso longo nunca fica por cima da ação fixa ("Nova consulta") nem do balão do assistente, no celular e no iPad.
balao = true;
for (const [w, h] of [[390, 844], [820, 1180], [1024, 768], [1200, 800]]) {
  await page.setViewportSize({ width: 900, height: 900 }); const g = await gravar('marcar', CONFLITO); await fecharTudo(); await page.setViewportSize({ width: w, height: h }); await g.soltar(); await toast.waitFor();
  const r = await page.evaluate(() => { const t = document.getElementById('toast').getBoundingClientRect(), vis = [...document.querySelectorAll('.acao-fixa, .balao-ia, #barra button, .barra button')].filter(e => e.offsetParent !== null || getComputedStyle(e).position === 'fixed').map(e => [e.id || e.className || e.textContent.trim(), e.getBoundingClientRect()]).filter(([, q]) => q.width && q.height);
    return { alto: t.height, dentro: t.top >= 0 && t.left >= 0 && t.right <= innerWidth && t.bottom <= innerHeight, vistos: vis.length, cobertos: vis.filter(([, q]) => q.left < t.right && q.right > t.left && q.top < t.bottom && q.bottom > t.top).map(x => x[0]) }; });
  ok(r.dentro && r.vistos > 0 && !r.cobertos.length, `${w} px: o aviso longo não cobre a ação fixa, o balão nem a barra (${r.vistos} botões conferidos)` + (r.cobertos.length ? ': cobre ' + r.cobertos.join(', ') : ''));
}
await page.setViewportSize({ width: 900, height: 900 }); balao = false;
// Com a folha aberta, tudo como antes: o erro nela, sem a mensagem rápida.
for (const [caso, r, texto] of [['marcar', CONFLITO, /Já existe uma consulta/], ['remarcar', null, /sem conexão/], ['bloquear', { ok: false, mensagem: 'Não deu para bloquear este horário.' }, /Não deu para bloquear/]]) {
  const g = await gravar(caso, r); await g.soltar();
  ok(texto.test(await janela.last().locator('.aviso.perigo').last().textContent()) && await toast.count() === 0, `${caso}, folha aberta: o erro continua dentro dela`);
}
ok(!erros.length, 'sem erro de script na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
await browser.close(); site.fechar();
console.log(falhas ? `${falhas} falha(s).` : 'Tudo certo: a folha fechada antes da resposta não esconde o erro nem o sucesso.');
process.exit(falhas ? 1 : 0);
