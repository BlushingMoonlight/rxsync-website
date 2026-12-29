# RXSync: o site

O site público da RXSync (rxsync.com.br), com o painel da clínica e a Central. O GitHub Pages publica a `main`.
Os workflows do n8n, o banco, as decisões e o mapa ficam no repositório `rxsync-sistema`.

Tudo aqui é público, inclusive este arquivo: nada de token, senha, dado de cliente nem detalhe interno.

## O mapa do repositório

"Montado" quer dizer que o arquivo sai de um script de `scripts/montar/`: mude a fonte e monte de novo, nunca à mão.

### Páginas (o endereço é o caminho do arquivo e nunca muda depois de publicado)

| Arquivo | O que é | Montado por |
|---|---|---|
| `index.html` | página inicial, com o teste ao vivo da assistente | o estilo, por `inicio_estilo.mjs`; as perguntas, por `faq_montar.mjs` |
| `painel-da-clinica/` | apresenta o painel da clínica | o topo e o rodapé, por `guias_montar.mjs` |
| `precos/` | os planos e a tabela de preços | o topo e o rodapé, por `guias_montar.mjs`; as perguntas, por `faq_montar.mjs` |
| `guias/` | os guias, um por pasta | tudo, de `guias/_fonte/`, por `guias_montar.mjs` |
| `contratar.html` | criar a conta (teste grátis, código no e-mail) | |
| `painel/` | o painel da clínica | `painel/index.html`, de `painel/fonte/`, por `painel_montar.mjs` |
| `central/` | a área administrativa da RXSync, com login | `central/index.html`, de `central/fonte/`, por `central_montar.mjs` |
| `privacidade.html` | a Política de Privacidade | o topo e o rodapé, por `guias_montar.mjs` |
| `termos/` | os Termos de Uso: uma página por versão, que nunca muda | `termos/index.html` (a versão vigente), por `termos_fixo.mjs` |
| `material/clinica/` | a apresentação para clínicas, em A4, fora da busca | o PDF, pela Action "Material de vendas", vai ao Release `material-de-vendas` |
| `conta-excluir.html`, `parar-de-receber.html`, `teste.html` | páginas abertas por link de e-mail: excluir a conta, sair da lista e conversar com a assistente em teste | |
| `onboarding.html`, `conectar.html`, `assistente-whatsapp-clinica/` | endereços antigos: só levam ao painel ou à página inicial | |
| `404.html` | página "não encontrada" | |

### Pastas e arquivos de apoio

| Onde | O que é |
|---|---|
| `assets/ancora/` | o visual (Âncora): `tokens.css` é a única fonte de cores e tamanhos; os outros são o estilo do site, dos guias, das peças e da entrada |
| `assets/css/` | o estilo próprio da página inicial, do chat, do aviso de cookies, da Política e dos Termos |
| `assets/fontes/`, `assets/vendor/` | a letra Inter e as bibliotecas Chart.js e Lucide, com as licenças |
| `assets/icones/`, `assets/logo-rxsync.png`, `assets/og-rxsync.png` | os ícones, o logo e a imagem da prévia de compartilhamento |
| `assets/email/` | o logo dos e-mails, enviados pelo `rxsync-sistema`: nenhuma página daqui o usa, e ele não pode sair |
| `assets/painel-da-clinica/` | as telas do painel no site, com dados inventados (`painel_prints.mjs` e `site_prints.mjs`) |
| `assets/municipios/` | os municípios por estado, para os feriados na agenda do painel |
| `assets/*.js` | o chat do site, o aviso de cookies com o Analytics e as abas da página inicial |
| `painel/*.js`, `painel/tour.css` | partes que o painel carrega só quando precisa: perguntas, importação, plano, primeiro acesso e tour |
| `painel/sw.js`, `central/sw.js` e os `manifest.webmanifest` | o painel e a Central na Tela de Início |
| `material/material.css` | o estilo da apresentação em A4 |
| `CNAME` | o domínio |
| `robots.txt`, `sitemap.xml`, `llms.txt` | o que os buscadores e os assistentes de IA leem |
| `c908caec43a8fb4f4fd6707117b16e57.txt` | a chave pública do aviso IndexNow (Bing); não mude o nome nem o conteúdo |
| `scripts/` | as montagens, as conferências e os testes (abaixo) |
| `.github/` | as Actions (`workflows/`), o modelo de pull request (`pull_request_template.md`) e o Dependabot |
| `.gitignore` | o que não entra no repositório: as pastas de saída dos testes e das Actions |
| `CLAUDE.md` | as regras de trabalho neste repositório |

As pastas que começam com "_" não são publicadas. O protótipo de uma tela nova fica em `_pranchetas/` até o código sair, e
então é apagado; `node scripts/fotos/prancheta_fotos.mjs` tira as fotos dele.

## Os scripts

| Pasta | O que tem |
|---|---|
| `scripts/montar/` | o que grava ou publica: as páginas montadas, o FAQ, o estilo da inicial, os Termos vigentes, a regra de segurança (`csp.mjs`, `central_csp.mjs`), o PDF (`material_pdf.mjs`) e o aviso ao Bing (`indexnow.mjs`) |
| `scripts/conferir/` | o que roda sem navegador: `verificar_site.mjs` (a conferência geral, que chama as outras), `seo.mjs`, `caminhos_conferir.mjs` e os casos das montagens e do IndexNow. Mais o `testes_tela.mjs`, que roda os testes, e o `seo_velocidade.mjs`, que mede no Chrome |
| `scripts/testes/` | os testes de tela, com o servidor simulado e dados inventados. **Todo `.mjs` desta pasta é um teste** e roda sozinho no pull request |
| `scripts/testes/apoio/` | o servidor simulado e o que os testes têm em comum; não é teste |
| `scripts/fotos/` | as telas do painel no site e no material, as fotos de antes e depois e as dos protótipos |
| `scripts/dados/` | os dados que os scripts leem: o FAQ, os caminhos de toque, os casos de urgência e a referência do SEO |

**O nome do teste:** `<página ou parte>_<o que confere>.mjs`, em português, sem sigla nem código. O começo é `inicio`, `painel`,
`central`, `guias`, `precos`, `contratar`, `documentos`, `site` (várias páginas) ou o nome da página. Os `painel_*`, o
`inicio_visual` e o `central_quadro` rodam também no motor do Safari.

**Fora das pastas:** só o `scripts/precos_oficiais.json`. O `rxsync-sistema` lê os preços por esse endereço, todo dia.

O `faq.json` e o `urgencia_casos.json` vêm do `rxsync-sistema`, e o `caminhos_validos.json` sai daqui (`node
scripts/testes/painel_alcance.mjs --gravar`) e é copiado para lá.

O comentário no alto de cada script diz o que ele faz e como usar.

## Como testar

```
node scripts/conferir/verificar_site.mjs       # a conferência geral, sem instalar nada
npm install --no-save playwright@1.63.0 && npx playwright install chromium
node scripts/conferir/testes_tela.mjs          # todos os testes de tela
node scripts/conferir/testes_tela.mjs painel_  # só os que começam com esse nome
```

`NAVEGADOR=webkit` roda no motor do Safari. No pull request, o GitHub roda tudo isso sozinho:

| Action | Quando | O que faz |
|---|---|---|
| Conferir pull request | todo pull request; e 1 vez por dia, se houve Merge | a conferência geral e, se o PR mexe em tela, os testes no Chrome e no Safari |
| SEO e velocidade | o PR mexe em página, estilo ou imagem | compara o que o Google lê, a velocidade e as fotos, antes e depois |
| Material de vendas | muda o material | gera o PDF; no Merge, troca o do Release |
| Avisar o IndexNow | Merge que mexe em página | conta ao Bing quais páginas mudaram |

Nenhuma usa segredo: só o acesso que o próprio GitHub dá a cada execução.

## Como publicar

1. O Claude abre um **pull request** com a mudança e a explicação.
2. O GitHub confere e testa (✓ verde).
3. Um revisor independente confere, e o orquestrador (a sessão que coordena o trabalho) dá o **Merge**.
4. Em 1 ou 2 minutos o site está atualizado.

Para desfazer: no pull request, botão **Revert**, e depois o Merge do pull request de reversão.

## Regra de segurança das páginas

Cada página tem a regra de segurança do navegador (CSP) no começo do arquivo: ela diz de onde a página pode carregar
scripts, estilos, imagens e conexões. Mudou o script ou o estilo de uma página: rode `node scripts/montar/csp.mjs`. O GitHub
recusa a página sem a regra ou com a regra desatualizada, e os testes de tela abrem cada página com a regra ligada.

## Pendências, decisões e mapa

- **O que falta mora só na "Lista de tarefas"** (Google Docs do Jean, a lista única); o detalhe fica nas **Issues do
  `rxsync-sistema`**, mesmo as corrigidas aqui. As Issues deste repositório ficam desligadas.
- **Decisões:** `docs/decisoes.md` do `rxsync-sistema`.
- **Mapa** do site e do painel: `docs/mapa/site.md` e `docs/mapa/painel-novo.md` do `rxsync-sistema`. PR que muda uma
  página atualiza o mapa num PR de lá, com a ordem do Merge.
- **Falha de segurança:** ver [SECURITY.md](SECURITY.md).
