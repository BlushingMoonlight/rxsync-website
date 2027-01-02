// Painel: a consulta nova (rxsync-sistema DEC-599), com o n8n SIMULADO aqui (nada sai para a internet):
//   1. ao digitar o nome, aparecem os pacientes do cadastro, e um toque põe o nome e o telefone;
//   2. o dia mostra os horários livres, sem um em cima do outro, para o médico e a duração escolhidos; um toque põe a hora;
//   3. no modo médicos com um médico só, ele já vem escolhido; com dois, pede o médico antes dos horários;
//   4. tocar num horário vazio do calendário abre a consulta com o dia e a hora; num que já passou, não abre;
//   5. a ficha do paciente tem "Nova consulta", já com o nome e o telefone; sem o plano Gestão, a busca é na agenda.
// Uso (precisa do Playwright): node scripts/testes/painel_consulta_nova.mjs
import { abrirNavegador, servirSite } from './apoio/central_simulado.mjs';
let falhas = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); falhas++; } else console.log('✓ ' + m); return c; };
const N8N = 'https://rxsync-n8nwithpostgres-a30144-187-127-49-110.sslip.io/webhook/', SESSAO = 'a'.repeat(64);
const chamadas = []; let MEDICOS = [{ id: 7, nome: 'Dra. Lia', ativo: true, tipos: [] }], GESTAO = true;
const diaSP = n => new Date(Date.now() + n * 86400000).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }), ALVO = diaSP(2);
const PAC = { paciente_id: 'PAC-1', nome: 'Ana Souza', telefone: '41988882222', conversou_em: '2026-12-01T12:00:00Z', criado_em: '2026-12-01T12:00:00Z' };
function responder(url, h, b) {
  const caminho = url.slice(N8N.length), d = b.dados || {}; chamadas.push({ acao: b.acao, dados: d });
  if (caminho === 'integracao-agenda') return { ok: true, conectado: false };
  switch (b.acao) {
    case 'abrir': return { ok: true, editaveis: { nome_exibicao: 'Clínica Exemplo', fuso_horario: 'America/Sao_Paulo', func_medicos: GESTAO ? 'SIM' : '' }, papel: 'dono', recursos: { medicos: GESTAO, pacientes: GESTAO, fila: GESTAO } };
    case 'agenda_listar': return { ok: true, data: [{ id: 1, nome_paciente: 'Bia Lima', telefone_paciente: '41977773333', servico: 'Consulta', inicio: ALVO + 'T10:00:00-03:00', fim: ALVO + 'T10:30:00-03:00', status: 'confirmado', criado_por: 'manual', visto: true, medico_id: 7 }] };
    case 'agenda_medicos_listar': return { ok: true, data: { medicos: MEDICOS, modo_medicos: GESTAO } };
    case 'paciente_listar': return { ok: true, data: { ok: true, total: 1, pacientes: [PAC] } };
    case 'paciente_ver': return { ok: true, data: { ok: true, paciente: PAC, consultas_futuras: [], consultas_passadas: [] } };
    case 'agenda_livres': return { ok: true, data: { ok: true, reservio: false, livres: ['08:00', '08:15', '08:30', '08:45', '09:00', '14:00'].map(x => ({ inicio: d.de + 'T' + x + ':00-03:00', fim: '' })) } };
    case 'agenda_criar': return { ok: true, data: { ok: true } };
  }
  return { ok: true, data: [] };
}

const site = await servirSite(); const browser = await abrirNavegador();
const ctx = await browser.newContext({ viewport: { width: 1180, height: 900 } });
await ctx.addInitScript(s => { try { sessionStorage.setItem('painel_sessao', s); } catch (e) {} }, SESSAO);
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
  const q = r.request();
  if (!q.url().startsWith(N8N)) return r.abort();
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
  let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch {}
  return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(responder(q.url(), q.headers(), b)) });
});
const erros = [];
const page = await ctx.newPage(); page.setDefaultTimeout(8000); page.on('pageerror', e => erros.push(String(e)));
const nova = page.locator('#conteudo, main').getByRole('button', { name: 'Nova consulta' }).first(), livres = page.locator('#agfLivres button');
await page.goto(site.base + '/painel/#agenda'); await nova.waitFor();
await page.waitForTimeout(400);

// 1 a 3. um médico só: já escolhido; o paciente pelo nome; os horários livres
await nova.click();
ok(await page.locator('#agfMed').inputValue() === '7', 'com um médico só, ele já vem escolhido');
ok(await page.locator('#agfHora').inputValue() === '', 'a hora começa vazia: ninguém marca sem escolher');
await page.fill('#agfNome', 'ana');
await page.locator('#agfSug button', { hasText: 'Ana Souza' }).click();
ok(await page.locator('#agfNome').inputValue() === 'Ana Souza' && (await page.locator('#agfTel').inputValue()).replace(/\D/g, '') === '41988882222' && await page.locator('#agfSug button').count() === 0, 'um toque no paciente põe o nome e o telefone');
await page.fill('#agfData', ALVO); await page.fill('#agfDur', '30'); await livres.first().waitFor(); await page.waitForTimeout(400);
ok((await livres.allTextContents()).join() === '08:00,08:30,09:00,14:00', 'os horários livres, sem um em cima do outro: ' + (await livres.allTextContents()).join());
const pedido = chamadas.filter(c => c.acao === 'agenda_livres').pop().dados;
ok(!('id' in pedido) && pedido.medico_id === '7' && pedido.minutos === 30 && pedido.de === ALVO && pedido.ate === ALVO, 'agenda_livres com o médico, a duração e o dia');
await livres.filter({ hasText: '08:30' }).click();
ok(await page.locator('#agfHora').inputValue() === '08:30' && await livres.filter({ hasText: '08:30' }).getAttribute('aria-pressed') === 'true', 'um toque põe a hora');
await page.click('#agfSalvar'); await page.locator('#toast', { hasText: 'Salvo' }).waitFor();
const criou = chamadas.filter(c => c.acao === 'agenda_criar').pop().dados;
ok(criou.nome_paciente === 'Ana Souza' && new Date(criou.inicio).getTime() === new Date(ALVO + 'T08:30:00-03:00').getTime(), 'salva no horário escolhido');

// 4. o calendário: o horário vazio abre com o dia e a hora; o que já passou, não
await page.locator('#calViews').getByRole('button', { name: 'Semana' }).click(); await page.locator('.cal-col').first().waitFor();
const tocar = async (dia, y) => { const i = await page.locator('.cal-col').evaluateAll((l, d) => l.findIndex(c => c._d === d), dia); if (i < 0) return false; await page.locator('.cal-col').nth(i).click({ position: { x: 20, y } }); return true; };
if (!(await page.locator('.cal-col').evaluateAll((l, d) => l.some(c => c._d === d), ALVO))) { await page.locator('#calProx, [aria-label="Próxima semana"], [aria-label="Próximo"]').first().click(); await page.waitForTimeout(300); }
await tocar(ALVO, 52 * 3 + 30);
await page.locator('#agfHora').waitFor();
ok(await page.locator('#agfData').inputValue() === ALVO && await page.locator('#agfHora').inputValue() === '11:30', 'tocar às 11h30 vazias: a consulta nova abre com o dia e a hora');
await page.getByRole('button', { name: 'Cancelar', exact: true }).click();
if (await tocar(diaSP(-1), 100)) { await page.waitForTimeout(200); ok(await page.locator('#agfHora').count() === 0, 'tocar num dia que já passou: não abre'); }

// 5. a ficha do paciente
await page.goto(site.base + '/painel/#pacientes/ficha/PAC-1'); await page.locator('#pacFicha').getByRole('button', { name: 'Nova consulta' }).click();
ok(await page.locator('#agfNome').inputValue() === 'Ana Souza' && (await page.locator('#agfTel').inputValue()).includes('98888-2222'), 'a ficha do paciente: "Nova consulta" com o nome e o telefone');
ok(await page.locator('#pacFicha').getByRole('button', { name: 'Juntar com outro' }).count() === 1, '"Juntar com outro" continua na ficha');

// 3. dois médicos: pede o médico antes
MEDICOS = [...MEDICOS, { id: 8, nome: 'Dr. Rui', ativo: true, tipos: [] }]; await page.goto(site.base + '/painel/?2#agenda'); await nova.waitFor(); await page.waitForTimeout(400); await nova.click(); await page.waitForTimeout(300);
ok(await page.locator('#agfMed').inputValue() === '' && (await page.locator('#agfLivres').textContent()).includes('Escolha o médico'), 'com dois médicos, pede o médico antes dos horários');
await page.selectOption('#agfMed', '8'); await livres.first().waitFor();
ok(chamadas.filter(c => c.acao === 'agenda_livres').pop().dados.medico_id === '8', 'escolhido o médico, os horários são os dele');

// 5. sem o plano Gestão: a busca é na agenda
GESTAO = false; MEDICOS = []; const antes = chamadas.filter(c => c.acao === 'paciente_listar').length;
await page.goto(site.base + '/painel/?3#agenda'); await nova.waitFor(); await page.waitForTimeout(400); await nova.click(); await page.fill('#agfNome', 'bi');
ok(await page.locator('#agfSug button', { hasText: 'Bia Lima' }).count() === 1 && chamadas.filter(c => c.acao === 'paciente_listar').length === antes, 'sem o plano Gestão, acha quem já está na agenda');
ok(erros.length === 0, 'sem erro de script na página' + (erros.length ? ': ' + erros[0] : ''));
await browser.close(); site.fechar();
console.log(falhas ? falhas + ' falha(s).' : 'Tudo certo: a consulta nova acha o paciente e mostra os horários livres.'); process.exit(falhas ? 1 : 0);
