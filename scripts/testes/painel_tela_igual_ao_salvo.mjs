// Painel (painel/): a tela mostra o que está salvo, também com toque rápido, resposta fora de ordem e falha no meio do
// caminho. Com o n8n SIMULADO aqui (nada sai para a internet):
//   1. a escolha volta para a opção padrão e o botão dela fica marcado;
//   2. dois toques seguidos no mesmo campo: o último vale, na tela e no servidor;
//   3. "Desfazer" dos lembretes: os horários aparecem ou somem junto com a chave;
//   4. Resultados: a resposta atrasada de um período não cobre o período escolhido depois;
//   5. "Resolvido" sem conexão: o botão volta a funcionar;
//   6. médico: salvar um tipo ou mexer numa chave não apaga os horários ainda não salvos, e depois de salvar a folha fecha
//      sem perguntar;
//   7. Pacientes: "Mostrar mais 50" que falha guarda a lista e tenta a mesma página de novo;
//   8. o Asaas que não respondeu não aparece como desconectado.
// Uso (precisa do Playwright): node scripts/testes/painel_tela_igual_ao_salvo.mjs
import { abrirNavegador, servirSite } from './apoio/central_simulado.mjs';
let falhas = 0; const ok = (c, m) => { if (!c) { console.log('✗ ' + m); falhas++; } else console.log('✓ ' + m); return c; };
const N8N = 'https://rxsync-n8nwithpostgres-a30144-187-127-49-110.sslip.io/webhook/';
const SESSAO = 'a'.repeat(64);
const RECURSOS = ['documentos', 'fila', 'pesquisa', 'medicos', 'relacionamento', 'pacientes', 'pagamento_asaas'];
const dia = (n, h) => { const d = new Date(Date.now() + n * 86400000); d.setHours(h, 0, 0, 0); return d.toISOString(); };
const novo = () => ({ campos: { nome_exibicao: 'Clínica Painel A', fuso_horario: 'America/Sao_Paulo', func_medicos: 'SIM', func_lembretes: 'SIM', lembrete_horarios: '24,2', pausa_humano_horas: '24' },
  demora: {}, cai: {}, chamadas: [], chamados: [{ id: 7, telefone: '41999991111', nome_paciente: 'Ana Souza', motivo: 'quer falar com a equipe', criado_em: dia(0, 0) }],
  medico: { id: 1, nome: 'Dra. Ana', ativo: true, funcoes: {}, tipos: [], grade: [{ dia: 1, inicio: '08:00', fim: '12:00' }] },
  asaas: { ok: true, situacao: { conectado: true, conta_nome: 'Clínica Painel A' } } });
let S = novo();
const consulta = () => ({ id: 21, nome_paciente: 'Ana Souza', telefone_paciente: '41999991111', servico: 'Consulta', inicio: dia(1, 9), fim: dia(1, 10), status: 'confirmado', criado_por: 'manual', visto: true });
const pacientes = n => Array.from({ length: 50 }, (_, i) => ({ paciente_id: 'P' + (n * 50 + i), nome: 'Paciente ' + (n * 50 + i), telefone: '41999990000', conversou_em: dia(-1, 9) }));
function responder(caminho, b) {
  const d = b.dados || {};
  if (caminho === 'pagamento-clinica') return S.asaas;
  if (caminho === 'integracao-agenda') return { ok: true, conectado: false };
  if (b.acao === 'abrir') return { ok: true, editaveis: S.campos, papel: 'dono', somenteLeitura: { plano: 'Gestão' }, recursos: Object.fromEntries(RECURSOS.map(k => [k, true])), limite_catalogo: 500 };
  if (b.acao === 'salvar') { Object.assign(S.campos, d); return { ok: true, mensagem: 'Salvo!' }; }
  const data = { agenda_listar: () => d.nao_pagas || d.sem_telefone || d.sem_lembrete ? [] : [consulta()],
    agenda_chamados: () => S.chamados, agenda_chamado_resolver: () => { S.chamados = []; return { ok: true }; },
    agenda_medicos_listar: () => ({ modo_medicos: true, reservio_ativo: false, funcoes_padrao: { agendamento: true, paga_consultorio: false }, medicos: [S.medico] }),
    agenda_medico_funcao: () => { S.medico.funcoes = { ...S.medico.funcoes, [d.funcao]: d.ligado }; return { ok: true }; },
    agenda_grade_medico_salvar: () => { S.medico.grade = d.grade; return { ok: true }; },
    paciente_listar: () => ({ ok: true, total: 150, pacientes: pacientes(d.pagina) }),
    indicadores: () => ({ atual: { conversas: d.dias * 100, agendadas_ia: 5, agendadas_manual: 2, canceladas: 0 }, anterior: null }) }[b.acao];
  return { ok: true, data: data ? data() : [] };
}
const site = await servirSite(); const browser = await abrirNavegador();
const ctx = await browser.newContext({ viewport: { width: 900, height: 900 } });
await ctx.addInitScript(s => { try { sessionStorage.setItem('painel_sessao', s); } catch (e) {} }, SESSAO);
await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, async r => {
  const q = r.request(), cab = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
  if (!q.url().startsWith(N8N)) return r.abort();
  if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cab });
  let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch {}
  const vez = S; S.chamadas.push({ acao: b.acao, dados: b.dados || {} });
  const espera = vez.demora[b.acao]; if (espera) await new Promise(f => setTimeout(f, espera(b.dados || {})));
  if (vez.cai[b.acao]) return r.abort().catch(() => {});
  return r.fulfill({ status: 200, contentType: 'application/json', headers: cab, body: JSON.stringify(responder(q.url().slice(N8N.length), b)) }).catch(() => {});
});
const erros = [];
// Cada parte abre o painel do zero; o que não aparece na tela a tempo conta como falha da parte, sem parar as outras.
async function parte(nome, rota, fn) {
  S = novo(); const p = await ctx.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => erros.push(String(e)));
  try { await p.goto(site.base + '/painel/#' + rota); await p.waitForFunction(() => !document.getElementById('app').hidden); await fn(p); } catch (e) { ok(false, nome + ': ' + String(e.message).split('\n')[0]); }
  await p.close();
}
const aviso = (p, t) => p.locator('#toast', { hasText: t }).waitFor();
const pedidos = a => S.chamadas.filter(c => c.acao === a);

await parte('escolha', 'assistente/urgencia', async p => {
  const b = v => p.locator(`#fld_pausa_humano_horas .seg button[data-v="${v}"]`);
  ok(await b('24').getAttribute('aria-pressed') === 'true', 'escolha: abre com "24 horas", o que está salvo');
  await b('').click(); await p.waitForFunction(() => /Salvo/.test(document.querySelector('[data-estado-campo="pausa_humano_horas"]').textContent));
  ok(S.campos.pausa_humano_horas === '' && await b('').getAttribute('aria-pressed') === 'true' && await b('24').getAttribute('aria-pressed') === 'false', 'escolha: voltar para "12 horas (padrão)" salva e marca o botão certo');
});
await parte('toques seguidos', 'assistente/automaticas', async p => {
  S.demora.salvar = () => 300;
  const cb = p.locator('#fld_lembrete_horarios input[value="48"]');
  await cb.check(); await cb.uncheck(); await p.waitForTimeout(1200);
  ok(!await cb.isChecked() && S.campos.lembrete_horarios === '24,2', 'toques seguidos: marcar e desmarcar depressa deixa o servidor igual à tela (ficou "' + S.campos.lembrete_horarios + '")');
});
await parte('lembretes', 'assistente/automaticas', async p => {
  const horarios = p.locator('[data-lembretes]');
  await p.getByRole('switch', { name: 'Lembretes de consulta' }).click(); await aviso(p, 'Desligado: lembretes');
  ok(await horarios.isHidden(), 'lembretes: desligar esconde os horários');
  await p.locator('#toast').getByRole('button', { name: 'Desfazer' }).click(); await p.waitForTimeout(500);
  ok(S.campos.func_lembretes === 'SIM' && await horarios.isVisible(), 'lembretes: "Desfazer" liga de novo e os horários voltam');
});
await parte('resultados', 'resultados', async p => {
  const cartao = p.locator('#resCorpo .numeros'); await cartao.waitFor();
  S.demora.indicadores = d => d.dias === 90 ? 900 : 50;
  await p.locator('#resPeriodo button[data-dias="90"]').click(); await p.locator('#resPeriodo button[data-dias="7"]').click(); await p.waitForTimeout(1500);
  ok(/700/.test(await cartao.textContent()), 'resultados: com "7 dias" escolhido por último, os números são os de 7 dias');
});
await parte('chamado', 'hoje', async p => {
  S.cai.agenda_chamado_resolver = true;
  const b = p.getByRole('button', { name: 'Resolvido' }); await b.click(); await aviso(p, 'Tente de novo');
  ok(await b.isEnabled(), 'chamado: sem conexão, "Resolvido" aceita outro toque');
  S.cai = {}; await b.click(); await aviso(p, 'Marcado como resolvido');
  ok(true, 'chamado: o segundo toque resolve');
});
await parte('médico', 'agenda/horarios/medicos', async p => {
  await p.locator('#medLista').getByRole('button', { name: /Dra\. Ana/ }).click();
  const fim = p.getByLabel('Segunda: fim'); await fim.fill('17:00'); await fim.blur();
  await p.getByRole('switch', { name: 'Paciente paga no consultório' }).click(); await aviso(p, 'não manda link'); await p.waitForTimeout(400);
  ok(await fim.inputValue() === '17:00', 'médico: mexer numa chave não apaga o horário ainda não salvo (ficou ' + await fim.inputValue() + ')');
  await fim.fill('17:00'); await p.getByRole('button', { name: 'Salvar horários de Dra. Ana' }).click(); await aviso(p, 'Horários salvos'); await p.waitForTimeout(300);
  ok(S.medico.grade[0].fim === '17:00' && await fim.inputValue() === '17:00', 'médico: o horário foi salvo');
  await p.locator('.janela .cab button[aria-label="Fechar"]').click(); await p.waitForTimeout(300);
  ok(await p.locator('.janela').count() === 0, 'médico: depois de salvar, fecha sem perguntar se descarta');
});
await parte('pacientes', 'pacientes', async p => {
  const linhas = p.locator('#pacLista .linha'), mais = p.locator('#pacMais'); await mais.waitFor();
  S.cai.paciente_listar = true; await mais.click(); await p.waitForTimeout(500);
  ok(await linhas.count() === 50 && await mais.isVisible(), 'pacientes: "Mostrar mais 50" que falhou guarda a lista e o botão (linhas: ' + await linhas.count() + ')');
  S.cai = {}; await mais.click(); await p.waitForTimeout(500);
  ok(await linhas.count() === 100 && pedidos('paciente_listar').pop().dados.pagina === 1, 'pacientes: o segundo toque traz a mesma página, sem pular ninguém');
});
await parte('Asaas', 'agenda/horarios/pagamento', async p => {
  const asaas = p.locator('#pagModo button[data-v="asaas"]'); await asaas.waitFor();
  ok(await asaas.getAttribute('aria-pressed') === 'true', 'Asaas: conectado, a escolha mostra o Asaas');
  S.asaas = { ok: false, mensagem: 'Não consegui agora. Tente de novo em instantes.', situacao: null };
  await p.locator('#pagModo button[data-v="links"]').click(); await p.click('#confOk'); await aviso(p, 'Não consegui agora'); await p.waitForTimeout(200);
  ok(await asaas.getAttribute('aria-pressed') === 'true', 'Asaas: o desconectar que falhou continua mostrando o Asaas conectado');
});
await parte('Asaas sem resposta', 'hoje', async p => {
  S.asaas = { ok: false, mensagem: 'Não consegui agora. Tente de novo em instantes.', situacao: null };
  await p.evaluate(() => { location.hash = '#agenda/horarios/pagamento'; }); await p.locator('#pagEscolha').getByText('Não consegui ver se o Asaas').waitFor();
  ok(await p.locator('#pagModo').count() === 0, 'Asaas: sem a situação, diz que não conseguiu ver, em vez de mostrar como desconectado');
});
ok(!erros.length, 'sem erro de script na página' + (erros.length ? ': ' + erros.join(' | ') : ''));
await browser.close(); site.fechar();
console.log(falhas ? `${falhas} falha(s).` : 'Tudo certo: a tela igual ao que está salvo.');
process.exit(falhas ? 1 : 0);
