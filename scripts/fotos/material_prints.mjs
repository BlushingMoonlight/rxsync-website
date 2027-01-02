// As três telas do painel que aparecem no material de vendas (material/clinica/): trechos do próprio painel
// (painel/index.html), com o servidor simulado e a clínica inventada do scripts/fotos/painel_prints.mjs. Só os dados de exemplo
// mudam, para a lista do dia caber inteira e os Resultados não mostrarem variação. Nada sai para a internet.
// Grava material/clinica/<nome>.webp (2x, a coluna do conteúdo no iPad em pé) e o prints.json com o resumo do painel: o verificar_site.mjs
// avisa quando o painel mudar. Quando avisar: node scripts/fotos/material_prints.mjs (e confira as fotos no PR).
// É uma ferramenta, não um teste (fora da lista do testes_tela.mjs).
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto'; import { fileURLToPath } from 'node:url';
import { abrirNavegador, servirSite } from '../testes/apoio/central_simulado.mjs';
import { N8N, AGORA, responder, mascarar } from './painel_prints.mjs';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SAIDA = path.join(RAIZ, 'material', 'clinica');
const as = (h, m = 0) => new Date(Date.UTC(2026, 10, 4, h + 3, m)).toISOString();   // 04/11/2026, hora de Brasília

const CHAMADO = [{ id: 1, nome_paciente: 'Lia S.', telefone: '48987652318', motivo: 'Pediu para falar com uma pessoa', urgente: false, criado_em: AGORA.toISOString() }];
// O dia em Hoje: três consultas, duas pagas, para a lista caber inteira na folha.
const DIA = [[10, 'Ana R.', 'Retorno', 'manual', 1, true], [11, 'Bruno C.', 'Consulta', 'ia', 2, true], [14, 'Carla M.', 'Consulta', 'ia', 1, false]]
  .map(([h, nome, servico, por, medico, paga], i) => ({ id: 500 + i, nome_paciente: nome, telefone_paciente: '4898765231' + i, servico, inicio: as(h), fim: as(h, 40), status: 'agendado', visto: i === 1, criado_por: por, presenca: null, medico_id: medico, pago_em: paga ? as(7) : null }));

// nome, tela, o que os dados de exemplo trocam e o trecho da foto: a coluna do conteúdo (sem o menu lateral), do alto de
// "de" até o fim de "ate" (o texto de um título e o de um bloco com borda, ou o último deles).
// "janela" é a largura da tela e "altura", a da foto pronta (a que a página do material declara; a largura é sempre 1464): a janela
// é a que faz o trecho sair nessa proporção.
const TELAS = [
  { nome: 'hoje', janela: 843, altura: 1446, rota: 'hoje', de: 'Hoje', ate: 'Carla M.', dados: { agenda_chamados: CHAMADO, agenda_listar: DIA } },
  { nome: 'agenda', janela: 818, altura: 1486, rota: 'agenda', de: 'Consultas', ate: '16:00', dados: {} },
  { nome: 'resultados', janela: 843, altura: 801, rota: 'resultados', de: 'Resultados', ate: 'Confirmaram presença', dados: { indicadores: r => ({ ...r.data, anterior: null }) } },
];

const site = await servirSite(), navegador = await abrirNavegador();
for (const t of TELAS) {
  const ctx = await navegador.newContext({ viewport: { width: t.janela, height: 1700 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });
  await ctx.clock.setFixedTime(AGORA);
  await ctx.addInitScript(() => { try { sessionStorage.setItem('painel_sessao', 'e'.repeat(64)); localStorage.setItem('painel_instalar_depois', String(Date.now())); } catch (e) { /* nada */ } });
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
    const q = r.request(); if (!q.url().startsWith(N8N)) return r.abort();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } });
    let b = {}; try { b = JSON.parse(q.postData() || '{}'); } catch { /* corpo vazio */ }
    const d = b.dados || {}, troca = d.nao_pagas || d.sem_lembrete ? null : t.dados[b.acao], r0 = responder(q.url().slice(N8N.length), b);
    const corpo = !troca ? r0 : { ok: true, data: typeof troca === 'function' ? troca(r0) : troca };
    return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(corpo) });
  });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000);
  await p.goto(site.base + '/painel/#' + t.rota); await p.locator('#app').waitFor({ state: 'visible' }); await p.waitForTimeout(1200);
  await p.evaluate(mascarar);
  const clip = await p.evaluate(({ de, ate }) => {
    const area = document.querySelector('main') || document.querySelector('#app'), todos = [...area.querySelectorAll('*')].filter(e => e.getClientRects().length);
    const topo = todos.filter(e => e.textContent.trim() === de && e.getBoundingClientRect().left > 88).pop();
    // o cartão (borda e canto) mais de dentro que contém o texto do fim
    const fim = todos.filter(e => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return e.textContent.includes(ate) && b.width > 120 && parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderTopLeftRadius) > 8; }).pop();
    if (!topo || !fim) return null;
    const y = Math.floor(topo.getBoundingClientRect().top) - 16;
    return { x: 88, y, width: innerWidth - 88, height: Math.ceil(fim.getBoundingClientRect().bottom) + 8 - y };
  }, { de: t.de, ate: t.ate });
  if (!clip) { console.log(`${t.nome}: não achei o trecho de "${t.de}" a "${t.ate}"`); process.exit(1); }
  const png = await p.screenshot({ type: 'png', clip });
  const [w, h, b64] = await p.evaluate(async ([b, altura]) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b; await img.decode();
    const c = document.createElement('canvas'); c.width = 1464; c.height = altura; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(img, 0, 0, c.width, c.height);
    return [c.width, c.height, c.toDataURL('image/webp', 0.88).split(',')[1]];
  }, [png.toString('base64'), t.altura]);
  fs.writeFileSync(path.join(SAIDA, t.nome + '.webp'), Buffer.from(b64, 'base64'));
  console.log(`✓ ${t.nome}: ${w}×${h}`);
  await ctx.close();
}
await navegador.close(); site.fechar();
const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(RAIZ, 'painel', 'index.html'))).digest('hex');
fs.writeFileSync(path.join(SAIDA, 'prints.json'), JSON.stringify({ _sobre: 'Gerado por node scripts/fotos/material_prints.mjs; o painel_sha256 é o painel/index.html do dia das fotos.', painel_sha256: hash }, null, 2) + '\n');
