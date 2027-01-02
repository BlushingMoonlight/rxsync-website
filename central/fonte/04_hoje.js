// ---------------------------------------------------------------- avisos (tipos) e a tela Hoje
const TIPOS = {
  cadastro_teste: 'Teste novo (7 dias)', contratacao_nova: 'Contratação nova', mini_teste_comecou: 'Mini teste começou', mini_teste_terminou: 'Mini teste terminou',
  pedido_demonstracao: 'Pedido de demonstração', pedido_demonstracao_nao_gravado: 'Pedido de demonstração NÃO guardado',
  onboarding_enviado: 'Link de onboarding enviado', onboarding_concluido: 'Onboarding concluído', no_ar: 'Clínica no ar', teste_ambiente_criado: 'Ambiente de teste criado',
  teste_fim_proximo: 'Teste chegando ao fim', teste_encerrado: 'Teste encerrado', teste_virou_contrato: 'Teste virou contrato', pago_na_implantacao: 'Pago na implantação', teste_parado: 'Teste parado',
  aviso_equipe_nao_chegou: 'Aviso à equipe da clínica NÃO chegou', franquia_100: 'Franquia atingida', franquia_80: '80% da franquia', integracao_agenda: 'Problema na agenda externa',
  assistente_dono_falhou: 'Assistente do dono falhou', whatsapp_caiu: 'WhatsApp desconectado', whatsapp_voltou: 'WhatsApp reconectado', aviso_evento_nao_entregue: 'Aviso de evento não entregue',
  mini_teste_teto: 'Mini teste no teto', copia_n8n_parada: 'Cópia do n8n parada', chat_teto: 'Teto do chat da Maria', chat_fora: 'Chat do site fora do ar', saiu_do_teste: 'Saiu do teste',
  cobranca_criada: 'Cobrança criada', cobranca_faltam_dados: 'Cobrança: faltam dados', cobranca_incompleta: 'Cobrança pela metade', pagamento_confirmado: 'Pagamento confirmado',
  mensalidade_recebida: 'Mensalidade recebida', taxa_recebida: 'Implantação completa recebida', atraso_na_implantacao: 'Atraso (ainda em implantação)', pagamento_atrasado: 'Pagamento atrasado',
  pagamento_nao_identificado: 'Pagamento não identificado', nota_fiscal_erro: 'Erro na nota fiscal', reativado_apos_atraso: 'Pagou o atraso', valor_divergente: 'Valor diferente do esperado',
  aviso_suspensao: 'Aviso de suspensão', suspenso: 'Suspenso', reativado: 'Reativado', atraso_30_dias: '30 dias sem pagamento', contrato_encerrado: 'Contrato encerrado',
  valor_atualizado: 'Valor atualizado', resumo_do_dia: 'Resumo do dia', troca_de_plano: 'Troca de plano', teste_encerrado_pelo_cliente: 'Teste encerrado pelo cliente',
  pedido_cancelamento: 'Pedido de cancelamento', cancelamento_agendado: 'Cancelamento agendado', cancelamento_desfeito: 'Desistiu do cancelamento', teste_quer_pagar: 'Teste quer pagar', pedido_assinatura: 'Pedido sobre a assinatura',
  ajuda_agenda: 'Pedido de ajuda com a agenda', email_recebido: 'E-mail recebido', painel_movimento: 'Movimento no painel',
  exclusao_amanha: 'Dados serão apagados amanhã', exclusao_falhou: 'Falha ao apagar dados', dados_apagados: 'Dados apagados', outro: 'Outro aviso',
  // Os tipos que o workflow 02 grava e ainda não tinham nome (auditoria de 01/11/2026, FD-25; o central_entrada_e_avisos.mjs confere a lista).
  deploy_recusado: 'Aplicar SQL: pedido recusado', github_recusado: 'Aviso do GitHub recusado', deploy_sem_prova: 'Aplicar SQL sem a prova do GitHub', limpeza_falhou: 'Limpeza de dados: etapa falhou',
  coleta_recusada: 'Coleta da Central recusada', lembrete_nao_saiu: 'Lembrete de consulta não saiu', link_conexao_nao_saiu: 'Link de conexão não saiu', reenvio_sem_ip: 'Reenvio do link sem o IP',
  encerramento_adiado: 'Contrato sem pagamento não encerrado', contrato_sem_pagamento: 'Contrato sem pagamento', contrato_parado: 'Contrato parado', valor_nao_atualizado: 'Valor da assinatura não atualizado',
  recancelado: 'Assinatura cancelada no Asaas (nova tentativa)', recancelamento_falhou: 'O Asaas ainda não cancelou', pedido_asaas_falhou: 'Pedido ao Asaas falhou',
  conversas_falhou: 'Envio das conversas falhou', conversas_enviadas: 'Conversas enviadas', pago_em_dobro: 'Consulta paga duas vezes',
  contatos_chatwoot_ficaram: 'Contatos do Chatwoot não apagados', contatos_antigos: 'Contatos antigos do Chatwoot',
  // O programa de indicação (rxsync-sistema sql/148, DEC-298): os avisos que o banco grava.
  indicacao_conferir: 'Indicação para conferir', indicacao_volume: 'Muitas indicações em 30 dias',
  // As falhas como as da Maria (rxsync-sistema sql/189, DEC-346): a nova, a que continua (a cada 6 horas) e a que voltou.
  falha_nova: 'Falha nova num workflow', falha_continua: 'A falha continua', falha_voltou: 'Voltou a funcionar',
  // A lista única de avisos (rxsync-sistema DEC-520, sql/298).
  calada: 'Assistente ficou calada', golive_parado: 'Clínica não entrou no ar', numero_reservado: 'Clínica com número reservado', teste_volta_sem_dia: 'Teste não começa a contar',
  teste_volta_andou: 'Volta da clínica mudou de data', falha_cliente: 'Falha que pode afetar clientes', precisa_de_voce: 'Precisa de você (clínica)', congelamento: 'Clínica congelada',
  whatsapp_sem_codigo: 'Código do WhatsApp não apareceu', whatsapp_continua_fora: 'WhatsApp continua desconectado', whatsapp_religando: 'Tentativa de religar o WhatsApp',
  whatsapp_outro_numero: 'WhatsApp com outro número', desconectar_falhou: 'WhatsApp não desconectou', dono_nao_confirmado: 'Número do dono não confirmado',
  chat_atrasado: 'Pedido do chat não chegou à Maria', aviso_maria: 'Aviso não chegou à Maria', pedido_chat: 'Pedido do chat', pedido_chat_equipe: 'Pedido do chat para a equipe',
  central_tentativa: 'Tentativa de entrar na Central', central_entrada: 'Entrada na Central', central_mudanca: 'Mudança na Central', central_erro: 'Erro na Central', aviso_teste: 'Alerta de teste',
  ia_reserva: 'IA na reserva: sem crédito', ia_voltou: 'IA voltou ao Claude', ia_falhou: 'Falha na IA', leitura_falhou_seguidas: 'Leitura de áudios e arquivos falhou', ia_custo_mes: 'Custo da IA no mês',
  aviso_suspensao_nao_saiu: 'Aviso de suspensão NÃO saiu', estorno: 'Pagamento estornado', chave_asaas_recusada: 'Asaas recusou a chave da clínica', asaas_producao: 'Asaas em produção',
  pix_fora_asaas: 'Pix fora do Asaas registrado', pix_cli904_nao_achada: 'Pix: clínica não encontrada', pix_cli904_cadastro_diferente: 'Pix: cadastro diferente', pix_cli904_sql108: 'Pix fora do Asaas não marcado',
  cli904_sql113: 'Proposta aceita não registrada', cli904_fica: 'Proposta aceita pela clínica',
  email_nao_saiu: 'E-mail à clínica NÃO saiu', email_mes_gratis: 'E-mail do mês grátis', email_avx: 'E-mail recebido (AVX)', termos_nao_saiu: 'Aviso dos Termos NÃO saiu',
  copia_banco: 'Cópia do banco atrasada', retomada_falhou: 'Retomada do cadastro falhou', assinatura_recusada: 'Assinatura de aviso externo recusada', caminho_inventado: 'Assistente citou caminho que não existe',
  falha_cobranca: 'A cobrança falhou', email_cobranca_asaas: 'E-mail de cobrança não mudou no Asaas', agenda_parada: 'Agenda ligada parou', banco_fora: 'Banco não respondeu',
  pedido_demonstracao_teto: 'Pedidos de demonstração demais', indicacao_movimento: 'Movimento na indicação', exclusao_simulada: 'Exclusão simulada',
  urgencia_nao_chegou: 'URGÊNCIA não chegou à clínica', calada_inativa: 'Assistente parada', calada_atribuida: 'Conversa com a equipe', calada_caixa_trocada: 'Assistente só no teste', calada_sem_clinica: 'Caixa sem clínica'
};
const CATEGORIAS = ['alertas', 'falhas', 'clientes', 'financeiro', 'vendas', 'suporte', 'painel', 'sistema', 'entradas'];
const NOME_ASSUNTO = { alertas: 'Alertas', falhas: 'Falhas', clientes: 'Clientes', financeiro: 'Financeiro', vendas: 'Vendas', suporte: 'Suporte', painel: 'Painel', sistema: 'Sistema', entradas: 'Entradas', painel_chamado: 'Precisa de você' };
const rotuloTipo = t => TIPOS[t] || (/^calada_/.test(t) ? TIPOS.calada : t) || 'Aviso';
const irCliente = (id, aba) => ir('clientes/' + encodeURIComponent(id) + (aba ? '/' + aba : ''));
function listaAvisos(avisos, comClinica) {
  if (!avisos || !avisos.length) return vazio('Nenhum aviso.', 'avisos');
  return el('ul', { class: 'lista' }, avisos.map(a => el('li', {}, el('div', { class: 'linha' },
    el('div', { class: 'cresce' }, el('div', { class: 't1', text: rotuloTipo(a.tipo) }), el('div', { class: 't2', text: fmtHora(a.recebido_em) + (comClinica && a.cliente_id ? ' · ' + (a.nome || a.cliente_id) : '') })),
    el('div', { class: 'direita' }, etq(a.categoria || '—', '', true))))));
}
const semEntrar = x => x.entrou_em ? `Ninguém entra no painel há ${fmtNum(x.dias_sem_entrar)} dias` : 'Ninguém entrou no painel ainda';
const nomeCli = x => x.nome || x.cliente_id || '—';

TELAS.hoje = async c => {
  topo('Hoje', [['Hoje']]);
  const [r, rd] = await Promise.all([chamar('inicio'), ligada('tela_dinheiro') ? chamar('dinheiro') : Promise.resolve(null)]);
  if (falhou(c, r, 'Hoje')) return;
  const d = r.dados, p = d.pendencias || {}, n = d.numeros || {}, f = d.funil_30d || { totais: {}, por_dia: [] };
  // "Precisa da sua atenção": crítico → atenção → informação; cada item leva à tela que resolve.
  const pend = [];
  const add = (prior, t, s, rota) => pend.push({ prior, t, s, rota });
  for (const w of p.whatsapp_fora || []) add('critico', 'WhatsApp desconectado', `${nomeCli(w)} · desde ${fmtHora(w.desde)}`, 'clientes/' + encodeURIComponent(w.cliente_id));
  if (p.falhas_24h) add('critico', `${pl(p.falhas_24h, 'falha', 'falhas')} de workflow em 24 horas`, 'Ver em Saúde do sistema', 'sistema');
  for (const x of p.suspensos || []) add('critico', 'Clínica suspensa', nomeCli(x), 'clientes/' + encodeURIComponent(x.cliente_id) + '/cobranca');
  for (const x of p.aviso_atraso || []) add('atencao', 'Aviso de atraso enviado', nomeCli(x), 'clientes/' + encodeURIComponent(x.cliente_id) + '/cobranca');
  for (const x of p.cancelamentos_agendados || []) add('atencao', 'Cancelamento em ' + fmtData(x.em), nomeCli(x), 'clientes/' + encodeURIComponent(x.cliente_id));
  for (const x of p.onboarding_vencido || []) add('atencao', 'Onboarding vencido', nomeCli(x), 'clientes/' + encodeURIComponent(x.cliente_id) + '/cadastro');
  for (const x of p.franquia_80 || []) add('atencao', `${fmtNum(x.usadas)} de ${fmtNum(x.franquia)} mensagens`, nomeCli(x), 'clientes/' + encodeURIComponent(x.cliente_id) + '/recursos');
  // rxsync-sistema DEC-604: a clínica que está parando de usar. A queda nas consultas pede atenção; só não entrar no painel é informação.
  for (const x of p.clinicas_parando || []) add(x.consultas_cairam ? 'atencao' : 'info', x.consultas_cairam ? `Consultas marcadas: de ${fmtNum(x.consultas_antes)} para ${fmtNum(x.consultas)}` : semEntrar(x),
    nomeCli(x) + (x.consultas_cairam ? ' · em 14 dias' + (x.sem_entrar ? ' · ' + semEntrar(x).toLowerCase() : '') : ''), 'clientes/' + encodeURIComponent(x.cliente_id));
  if (p.integracoes_com_erro) add('atencao', `${pl(p.integracoes_com_erro, 'integração', 'integrações')} de agenda com erro`, 'Ver em Saúde do sistema', 'sistema');
  if (p.avisos_eventos_desistidos_7d) add('atencao', `${pl(p.avisos_eventos_desistidos_7d, 'aviso de eventos não entregue', 'avisos de eventos não entregues')}`, 'Últimos 7 dias', 'sistema');
  // As indicações para conferir (sql/147, DEC-297): atenção; a linha leva à mais antiga (ou à lista, quando há mais de uma).
  if (p.indicacoes_conferir) { const ia = p.indicacao_mais_antiga || {};
    add('atencao', pl(p.indicacoes_conferir, 'indicação para conferir', 'indicações para conferir'),
      ia.quem ? `${nomeCli(ia.quem)} indicou ${nomeCli(ia.indicado || {})}` + (ia.motivo && IND_MOTIVO[ia.motivo] ? ' · ' + IND_MOTIVO[ia.motivo].replace(/ da clínica que indicou$/, '') : '') : 'Ver em Financeiro',
      'financeiro/indicacoes' + (p.indicacoes_conferir === 1 && ia.id ? '/' + ia.id : '')); }
  const limite = somaDias(hojeISO(), 3);
  for (const x of (rd && rd.ok ? rd.dados.testes : []) || []) if (x.fim_teste && x.fim_teste <= limite) add('atencao', 'Teste termina em ' + fmtData(x.fim_teste), nomeCli(x), 'clientes/' + encodeURIComponent(x.cliente_id) + (crmLigado() ? '/acompanhamento' : '/cobranca'));
  // Os leads (sql/124, DEC-264): o de mais de 24 horas é atenção (conta no número); o mais novo, informação.
  const crm = crmLigado(), esperam = Number(p.leads_esperam) || 0;   // rxsync-sistema DEC-458: o que espera o Jean, na primeira visão de Leads
  // O quadro: "Precisa de você", a mesma conta do filtro (o servidor de antes não manda, e vale a linha de sempre).
  const novo = crm && p.leads_precisam != null, precisam = Number(p.leads_precisam) || 0, cliPrecisam = Number(p.clientes_precisam) || 0, semConversa = novo ? esperam - precisam - cliPrecisam : 0;
  if (novo) {
    if (precisam) add('atencao', pl(precisam, 'lead precisa de você', 'leads precisam de você'), 'O motivo está em cada cartão', 'leads/precisa');
    if (cliPrecisam) add('atencao', pl(cliPrecisam, 'cliente precisa de você', 'clientes precisam de você'), 'O motivo está em cada cartão', 'clientes/precisa');
    if (semConversa > 0) add('info', pl(semConversa, 'lead novo sem conversa', 'leads novos sem conversa'), 'Chegou há mais de 10 minutos, e a Maria ainda não escreveu', 'leads/funil/chegou');
  } else if (crm) { if (esperam) add('atencao', pl(esperam, 'lead espera você', 'leads esperam você'), 'Responder, ligar ou marcar a próxima ação', 'leads'); }
  else if (p.leads_24h) add('atencao', pl(p.leads_24h, 'lead sem resposta há mais de 24 horas', 'leads sem resposta há mais de 24 horas'), 'Toque para responder', 'leads');
  if (!crm && (p.leads_sem_resposta || 0) > (p.leads_24h || 0)) add('info', pl(p.leads_sem_resposta - (p.leads_24h || 0), 'lead novo sem resposta', 'leads novos sem resposta'), 'Toque para ver', 'leads');
  if (novo) est.contadores.clientes = cliPrecisam;
  est.contadores.leads = novo ? precisam : crm ? esperam : p.leads_sem_resposta || 0;
  est.contadores.hoje = pend.filter(x => x.prior !== 'info').length || 0;
  // AF-24 (DEC-275): os avisos não lidos no botão Avisos (barra, trilho e menu), como o Hoje (sql/131).
  est.contadores.avisos = Number(p.avisos_nao_lidos) || 0;
  est.contadores.sistema = (p.whatsapp_fora || []).length + (p.falhas_24h ? 1 : 0) + (p.integracoes_com_erro ? 1 : 0);
  montarNav();
  const nomePrior = { critico: 'Crítico', atencao: 'Atenção', info: 'Informação' };
  const agora = new Date();
  trocar(c, 
    cabecalho('Hoje', agora.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }), n.asaas_ambiente === 'sandbox' ? etq('Asaas no sandbox', 'atencao') : null),
    el('div', { class: 'pilha' },
      el('div', { class: 'grade-2' },
        cartao('Precisa da sua atenção', etq(pend.length ? pend.length + (pend.length === 1 ? ' item' : ' itens') : 'tudo em dia', pend.length ? '' : 'ok', !!pend.length),
          pend.length ? el('ul', { class: 'lista' }, pend.slice(0, 10).map(x => el('li', {}, el('button', { class: 'linha', type: 'button', onclick: () => ir(x.rota) },
            el('span', { class: 'prior ' + x.prior, 'aria-hidden': 'true' }), el('div', { class: 'cresce' }, el('div', { class: 't1' }, el('span', { class: 'sr', text: nomePrior[x.prior] + ': ' }), x.t), el('div', { class: 't2', text: x.s })), icone('seta')))))
            : vazio('Nada pendente agora.', 'ok')),
        cartao('Agora', null, corpo(dados([['Mensagens hoje', fmtNum(n.mensagens_hoje)], ['Falhas hoje', fmtNum(n.falhas_hoje)], ['Avisos hoje', fmtNum(n.avisos_hoje)],
          novo ? ['Leads que precisam de você', fmtNum(precisam)] : crm ? ['Leads esperando você', fmtNum(esperam)] : ['Leads sem resposta', fmtNum(p.leads_sem_resposta)]])))),
      el('div', { class: 'kpis' }, kpi(crm ? 'Entra por mês hoje' : 'Receita do mês', fmtReal(n.receita_mensal), 'anual à vista conta 1/12'), kpi(crm ? 'Clientes pagando' : 'Pagantes no ar', fmtNum(n.pagantes_no_ar)),
        kpi('Em teste', fmtNum(n.em_teste)), kpi('Em implantação', fmtNum(n.em_implantacao))),
      el('div', { class: 'grade-2' },
        cartao('Funil · 30 dias', null, corpo(grafBarras((f.por_dia || []).map(x => ({ r: diaCurto(x.dia), v: (x.pedidos || 0) + (x.mini_testes || 0) + (x.cadastros || 0) })), 'Pedidos, mini testes e cadastros por dia'),
          el('div', { class: 'mt' }, dados([['Mini testes', fmtNum(f.totais.mini_testes) + ' (' + fmtNum(f.totais.mini_testes_com_consulta) + ' marcaram consulta)'], ['Cadastros (teste\u00a0/\u00a0contrato)', fmtNum(f.totais.cadastros_teste) + ' / ' + fmtNum(f.totais.cadastros_contratacao)], ['Foram ao ar', fmtNum(f.totais.go_lives)]])))),
        cartao('Últimos avisos', btn('Ver todos', () => ir('avisos'), 'fant'), listaAvisos((d.ultimos_avisos || []).slice(0, 6), true))),
      cartaoInstalar()));   // #225, item 28: só no navegador; no fim, depois do que precisa de atenção (FD-26)
};
