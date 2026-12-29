// Roda todos os testes de tela, um por vez, e mostra quais passaram. Todo arquivo .mjs da pasta scripts/testes/ é um teste: o novo
// entra sozinho, sem lista. O que os testes têm em comum (o servidor simulado) mora em scripts/testes/apoio/ e não é teste.
// Os que fotografam as telas rodam sem fotos. Quem usa: o GitHub em todo pull request (conferir.yml) e quem quiser rodar aqui.
// Uso (precisa do Playwright): node scripts/conferir/testes_tela.mjs
// Só os que começam com um nome: node scripts/conferir/testes_tela.mjs painel_ (o conferir.yml roda assim os do painel no Safari,
// com NAVEGADOR=webkit). Só os nomes, sem rodar: --listar.
import fs from 'node:fs'; import path from 'node:path'; import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), PASTA = path.join(RAIZ, 'scripts/testes');
const SEM_FOTOS = ['central_telas.mjs'];
const comeco = process.argv.slice(2).find(a => !a.startsWith('--')) || '';
const testes = fs.readdirSync(PASTA).filter(f => f.endsWith('.mjs') && f.startsWith(comeco)).sort();
if (!testes.length) { console.log(`::error::nenhum teste em scripts/testes/ começa com "${comeco}"`); process.exit(1); }
if (process.argv.includes('--listar')) { console.log(testes.join('\n')); process.exit(0); }
const rodar = f => new Promise(ok => {
  const inicio = Date.now(); let saida = '';
  const p = spawn(process.execPath, [path.join(PASTA, f), ...(SEM_FOTOS.includes(f) ? ['-', 'sem-fotos'] : [])], { cwd: RAIZ });
  p.stdout.on('data', d => { saida += d; }); p.stderr.on('data', d => { saida += d; });
  p.on('close', codigo => ok({ f, codigo, saida, s: Math.round((Date.now() - inicio) / 1000) }));
});
const falhas = [];
for (const f of testes) {
  const r = await rodar(f);
  console.log(`${r.codigo === 0 ? '✓' : '✗'} ${f} (${r.s} s)`);
  if (r.codigo !== 0) { falhas.push(f); console.log(r.saida.split('\n').filter(l => !l.startsWith('✓')).slice(-15).map(l => '    ' + l).join('\n')); }
}
console.log(falhas.length ? `::error::${falhas.length} de ${testes.length} teste(s) de tela falharam: ${falhas.join(', ')}` : `Tudo certo: ${testes.length} testes de tela.`);
process.exit(falhas.length ? 1 : 0);
