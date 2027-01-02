// Painel (painel/, DEC-156): testa pela tela o "Chegou" e "Faltou" e o motivo do cancelamento (rxsync-sistema sql/075,
// S4), com o n8n SIMULADO aqui (nada sai para a internet):
//   1. consulta que já começou: "Chegou" e "Faltou"; "Faltou" manda agenda_comparecimento com o id e o valor, mostra o
//      selo "Faltou" e o botão para desmarcar; a consulta que ainda não começou não tem os botões;
//   2. cancelar: o motivo é opcional; sem escolher, vai só o id (como antes); com "Outro motivo", vai o motivo e o texto;
//      a consulta cancelada mostra o motivo; na consulta futura, a caixa de avisar o paciente vem desmarcada e com o texto
//      (rxsync-sistema DEC-600), some com "O paciente pediu" e, sem poder avisar, a janela diz por quê, com o WhatsApp dele;
//   4. a presença na própria linha (rxsync-sistema DEC-597): "Chegou" e "Faltou" na que já começou, também em Hoje; em
//      Hoje, "Amanhã" com quantas faltam confirmar leva ao filtro "Sem confirmar", com o WhatsApp e "Confirmou" (com "Desfazer");
//   3. Resultados: as 4 respostas do alto, as dobras e a taxa de faltas, com quantas consultas foram marcadas.
// Uso (precisa do Playwright): node scripts/testes/painel_chegou_faltou.mjs
import { abrirNavegador, servirSite } from './apoio/central_simulado.mjs';
let PREVIA = { pode_avisar: true, texto: 'Oi, Ana! A clínica precisou cancelar a sua consulta.' };
let AVISO = { agendado: true, id: 9, desfazer: true };
let falhas = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); falhas++; } else console.log('✓ ' + m); return c; };
const N8N = 'https://rxsync-n8nwithpostgres-a30144-187-127-49-110.sslip.io/webhook/';
const SESSAO = 'a'.repeat(64);
const chamadas = [];
const dia = (n, h) => { const d = new Date(Date.now() + n * 86400000); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const chaveDia = iso => new Date(iso).toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
const amanha = h => chaveDia(new Date(Date.now() + 86400000).toISOString()) + 'T' + h + ':00:00-03:00';   // amanhã no fuso da clínica
const min = m => new Date(Date.now() + m * 60000).toISOString();
const CONSULTAS = () => [
  { id: 31, nome_paciente: 'Eva Agora', telefone_paciente: '41999991111', servico: 'Consulta', inicio: min(-10), fim: min(20), status: 'confirmado', criado_por: 'manual', visto: true, comparecimento: '' },
  { id: 32, nome_paciente: 'Ana Futura', telefone_paciente: '41988882222', servico: 'Consulta', inicio: dia(2, 11), fim: dia(2, 12), status: 'confirmado', criado_por: 'ia', visto: true, comparecimento: '' },
  { id: 34, nome_paciente: 'Caio Amanhã', telefone_paciente: '41966664444', servico: 'Consulta', inicio: amanha(11), fim: amanha(12), status: 'confirmado', criado_por: 'manual', visto: true, comparecimento: '', presenca_confirmada: false },
  { id: 35, nome_paciente: 'Davi Amanhã', telefone_paciente: '41955555555', servico: 'Consulta', inicio: amanha(14), fim: amanha(15), status: 'confirmado', criado_por: 'manual', visto: true, comparecimento: '', presenca_confirmada: true },
  { id: 33, nome_paciente: 'Bia Cancelada', telefone_paciente: '41977773333', servico: 'Consulta', inicio: dia(3, 9), fim: dia(3, 10), status: 'cancelado', criado_por: 'ia', visto: true, motivo_cancelamento: 'clinica', motivo_cancelamento_outro: '' }
];
function responder(url, h, b) {
  const caminho = url.slice(N8N.length);
  chamadas.push({ caminho, acao: b.acao, sessao: h['x-rxsync-painel'] || '', dados: b.dados || {} });
  if (caminho === 'autoedicao' && b.acao === 'abrir') return { ok: true, editaveis: { nome_exibicao: 'Clínica Painel A', fuso_horario: 'America/Sao_Paulo' }, papel: 'equipe',
    recursos: Object.fromEntries(['documentos', 'fila', 'pesquisa', 'medicos', 'pacientes'].map(k => [k, k !== 'medicos'])) };
  if (caminho === 'autoedicao' && b.acao === 'agenda_listar') return { ok: true, data: CONSULTAS() };
  if (caminho === 'autoedicao' && b.acao === 'agenda_aviso_previa') return { ok: true, data: PREVIA };
  if (caminho === 'autoedicao' && b.acao === 'agenda_cancelar' && b.dados.avisar_paciente) return { ok: true, data: { ok: true, aviso_paciente: AVISO } };
  if (caminho === 'autoedicao' && ['agenda_comparecimento', 'agenda_presenca', 'agenda_cancelar'].includes(b.acao)) return { ok: true, data: { ok: true } };
  if (caminho === 'autoedicao' && b.acao === 'indicadores') return { ok: true, data: { atual: { conversas: 10, agendadas_ia: 2, agendadas_manual: 1, canceladas: 1, com_lembrete: 0, presenca_confirmada: 0, chegaram: 3, faltaram: 1, taxa_faltas: 25 },
    respostas: { fora_horario: 1, voltaram: 1, avisados: 3 },
    anterior: { conversas: 8, agendadas_ia: 1, agendadas_manual: 1, canceladas: 0, com_lembrete: 0, presenca_confirmada: 0, chegaram: 1, faltaram: 1, taxa_faltas: 50 } } };
  if (caminho === 'autoedicao' && b.acao === 'agenda_medicos_listar') return { ok: true, data: { medicos: [] } };
  if (caminho === 'integracao-agenda') return { ok: true, conectado: false };
  return { ok: true, data: [] };
}

const site = await servirSite(); const browser = await abrirNavegador();
const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } });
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
await page.goto(site.base + '/painel/#agenda'); await page.locator('#calViews').getByRole('button', { name: 'Lista' }).click();
await page.locator('#agLista').getByText('Eva Agora').first().waitFor();
const cartao = nome => page.locator('#agLista .linha', { hasText: nome }).first();
const folha = page.locator('#consultaFolha');

// 1. "Chegou" e "Faltou"
await cartao('Eva Agora').locator('.linha-abrir').click();
ok(await folha.getByRole('button', { name: 'Chegou', exact: true }).isVisible() && await folha.getByRole('button', { name: 'Faltou', exact: true }).isVisible(), 'consulta que já começou: "Chegou" e "Faltou"');
// Auditoria de 01/11/2026, FD-08: até 3 ações rápidas (molde C); depois do início, sem "Remarcar" e sem "Enviar link agora".
ok(await folha.locator('.acoes-rapidas button').count() <= 3 && !(await folha.locator('.acoes-rapidas').getByRole('button', { name: 'Remarcar' }).count()), 'consulta que já começou: até 3 ações rápidas, sem "Remarcar"');
ok(await folha.locator('.acoes-rapidas').getByRole('button', { name: 'Marcar como não vista' }).count() === 0 && await folha.getByRole('button', { name: 'Marcar como não vista' }).count() === 1, '"Marcar como não vista" fica embaixo, fora das ações rápidas');
await folha.getByRole('button', { name: 'Faltou', exact: true }).click();
await page.locator('#toast', { hasText: 'Marcado: faltou' }).waitFor();
let ch = chamadas.filter(c => c.acao === 'agenda_comparecimento').pop();
ok(ch && String(ch.dados.id) === '31' && ch.dados.valor === 'faltou' && Object.keys(ch.dados).sort().join() === 'id,valor' && ch.sessao === SESSAO, '"Faltou": agenda_comparecimento com o id e o valor, pela sessão');
ok(await folha.locator('.etq', { hasText: 'Faltou' }).count() === 1 && await folha.getByRole('button', { name: 'Desmarcar "Faltou"' }).isVisible(), 'a consulta mostra "Faltou" e o botão para desmarcar');
await page.keyboard.press('Escape');
await cartao('Ana Futura').locator('.linha-abrir').click();
ok(await folha.getByRole('button', { name: 'Chegou', exact: true }).count() === 0, 'consulta que ainda não começou: sem "Chegou" e "Faltou"');

// 2. o motivo do cancelamento
await folha.getByRole('button', { name: 'Cancelar consulta' }).click();
ok(await page.locator('#cancMotivo').isVisible() && !(await page.locator('#cancOutro').isVisible()), 'cancelar: "Motivo (opcional)", sem o campo do "outro"');
// rxsync-sistema DEC-600: a caixa de avisar vem desmarcada, com o texto; com "O paciente pediu", some.
const cxAviso = page.locator('#cancAvisar'), janCanc = page.locator('#confJanela');
await cxAviso.waitFor();
ok(!(await cxAviso.isChecked()) && (await janCanc.textContent()).includes(PREVIA.texto), 'cancelar uma consulta futura: "Avisar o paciente no WhatsApp" desmarcada, com o texto à mostra');
await page.locator('#cancMotivo').selectOption('paciente');
ok(await cxAviso.count() === 0 && (await janCanc.textContent()).includes('O paciente não é avisado por aqui'), '"O paciente pediu": sem a caixa de avisar');
await page.locator('#cancMotivo').selectOption('clinica');
await cxAviso.check();
await page.click('#confOk');
await page.locator('#toast', { hasText: 'O paciente recebe o aviso em 1 minuto' }).waitFor();
ok(chamadas.filter(c => c.acao === 'agenda_cancelar').pop().dados.avisar_paciente === true, 'com a caixa marcada: o pedido leva o aviso ao paciente');
// DEC-617: a caixa marcada e o servidor sem pôr o aviso na fila: a tela não deixa a equipe achar que o paciente sabe.
AVISO = { agendado: false, motivo: 'O paciente já foi avisado deste cancelamento.' };
await cartao('Ana Futura').locator('.linha-abrir').click();
await folha.getByRole('button', { name: 'Cancelar consulta' }).click();
await cxAviso.check(); await page.click('#confOk');
await page.locator('#toast', { hasText: 'Consulta cancelada. O paciente não foi avisado: O paciente já foi avisado deste cancelamento.' }).waitFor();
// DEC-596: sem poder avisar, a janela diz por quê e traz o WhatsApp dele.
PREVIA = { pode_avisar: false, motivo: 'O paciente pediu para não receber mensagens.' };
await cartao('Ana Futura').locator('.linha-abrir').click();
await folha.getByRole('button', { name: 'Cancelar consulta' }).click();
await page.locator('#cancZap').waitFor();
ok((await page.locator('#confJanela').textContent()).includes('O paciente não é avisado por aqui') && await page.locator('#cancZap').getAttribute('href') === 'https://wa.me/5541988882222', 'cancelar uma consulta futura: a janela diz que o paciente não é avisado, com o "Abrir no WhatsApp" dele');
await page.locator('#cancMotivo').selectOption('outro');
await page.locator('#cancOutro').fill('  Viajou  ');
await page.click('#confOk');
await page.locator('#toast', { hasText: 'Consulta cancelada' }).waitFor();
ch = chamadas.filter(c => c.acao === 'agenda_cancelar').pop();
ok(ch && String(ch.dados.id) === '32' && !('avisar_paciente' in ch.dados) && ch.dados.motivo === 'outro' && ch.dados.motivo_outro === 'Viajou', '"Outro motivo": vai o motivo e o texto');
await cartao('Eva Agora').locator('.linha-abrir').click();
await folha.getByRole('button', { name: 'Cancelar consulta' }).click();
ok(!(await page.locator('#confJanela').textContent()).includes('não é avisado') && await page.locator('#cancZap').count() === 0, 'cancelar uma consulta que já começou: sem o aviso');
await page.click('#confOk');
await page.locator('#toast', { hasText: 'Consulta cancelada' }).last().waitFor();
await page.waitForTimeout(300);
ch = chamadas.filter(c => c.acao === 'agenda_cancelar').pop();
ok(ch && String(ch.dados.id) === '31' && Object.keys(ch.dados).join() === 'id', 'sem escolher o motivo: vai só o id, como antes');
const chip = page.locator('#agChips button', { hasText: 'Canceladas' });
if (await chip.isVisible()) await chip.click(); else { await page.click('#agFiltroBtn'); await page.locator('.folha button.linha', { hasText: 'Canceladas' }).click(); }
await cartao('Bia Cancelada').locator('.linha-abrir').click();
ok((await folha.textContent()).includes('Motivo do cancelamento') && (await folha.textContent()).includes('A clínica precisou desmarcar'), 'a consulta cancelada mostra o motivo');
await page.keyboard.press('Escape');

// 4. a presença na própria linha
await page.goto(site.base + '/painel/#hoje'); await page.reload();
const linhaHoje = page.locator('#hojeLinha .linha', { hasText: 'Eva Agora' });
if (chaveDia(min(-10)) === chaveDia(min(0))) {   // logo depois da meia-noite, a consulta que começou há 10 minutos é de ontem
  await linhaHoje.getByRole('button', { name: 'Chegou', exact: true }).click();
  await page.locator('#toast', { hasText: 'Marcado: chegou' }).waitFor();
  ch = chamadas.filter(c => c.acao === 'agenda_comparecimento').pop();
  ok(String(ch.dados.id) === '31' && ch.dados.valor === 'chegou' && await linhaHoje.locator('.etq', { hasText: 'Chegou' }).count() === 1 && await linhaHoje.getByRole('button', { name: 'Faltou', exact: true }).count() === 0, 'Hoje: "Chegou" na própria linha; marcado, os botões saem');
}
ok((await page.locator('#hojeAmanha').textContent()).replace(/\s+/g, ' ').includes('Amanhã: 2 consultas1 sem confirmar'), 'Hoje: amanhã, 2 consultas, 1 sem confirmar');
await page.locator('#hojeAmanha').click();
await cartao('Caio Amanhã').waitFor();
ok(await page.locator('#agLista .linha[data-consulta]').count() === 1 && await cartao('Caio Amanhã').locator('a', { hasText: 'WhatsApp' }).getAttribute('href') === 'https://wa.me/5541966664444', 'filtro "Sem confirmar": só quem falta, com o WhatsApp dele');
await cartao('Caio Amanhã').getByRole('button', { name: 'Confirmou', exact: true }).click();
await page.locator('#toast', { hasText: 'Marcado: confirmou' }).waitFor();
ch = chamadas.filter(c => c.acao === 'agenda_presenca').pop();
ok(String(ch.dados.id) === '34' && ch.dados.valor === true && (await page.locator('#agLista').textContent()).includes('Todas as consultas de amanhã estão confirmadas'), '"Confirmou": agenda_presenca com o id; a linha sai da lista');
await page.locator('#toast').getByRole('button', { name: 'Desfazer' }).click();
await cartao('Caio Amanhã').waitFor();
ok(chamadas.filter(c => c.acao === 'agenda_presenca').pop().dados.valor === false, '"Desfazer": volta a faltar confirmar');

// 3. Resultados
await page.goto(site.base + '/painel/#resultados');
const tf = page.locator('.indicador', { hasText: 'Taxa de faltas' });
await tf.waitFor();
// rxsync-sistema DEC-603: 4 respostas no alto; o resto, nas dobras, fechadas.
const resp = page.locator('#resRespostas .indicador');
ok(await resp.count() === 4 && (await resp.nth(0).textContent()).includes('1 fora do horário de atendimento') && (await resp.nth(1).textContent()).includes('1 de 3'), 'Resultados: 4 respostas no alto, com o "fora do horário" e quem voltou pelo aviso');
ok(!(await page.locator('#resMais .indicador').first().isVisible()), 'Resultados: os outros números ficam numa dobra fechada');
await page.locator('#resMais summary').click();
ok(await page.locator('#resCorpo .indicador .rot').getByText('Conversas', { exact: true }).count() === 1, 'Resultados: cada número aparece uma vez só');
ok((await tf.textContent()).includes('25%') && (await tf.textContent()).includes('1 de 4 consultas marcadas'), 'Resultados: taxa de faltas de 25%, 1 de 4 consultas marcadas');
ok(!erros.length, 'sem erro de script na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
await browser.close(); site.fechar();
console.log(falhas ? `${falhas} falha(s).` : 'Tudo certo: "Chegou", "Faltou", o motivo do cancelamento e a taxa de faltas.');
process.exit(falhas ? 1 : 0);
