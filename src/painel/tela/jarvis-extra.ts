// Cards novos do Jarvis (Nei, 01/12/2026): relatórios da manhã, zelador (pauta semanal para aprovar),
// vigias, EngineBridge e motores com nível e quarentena. Entra no fim do JS do Jarvis, antes da partida,
// e usa os ajudantes dele (esc, n, hm, ha, plural, ln, lnt, bloco, quando, emQuanto).
// Sem crase nem "${" aqui dentro: o texto vai num String.raw.
export const JARVIS_EXTRA_JS = String.raw`
NOMES.relatorios='Relatórios da manhã';NOMES.zelador='Zelador';NOMES.vigias='Vigias';NOMES.enginebridge='EngineBridge';NOMES.motores='Motores e níveis';NOMES.pendencias='Pendências';
GLIFO.relatorios='☀';GLIFO.zelador='✎';GLIFO.vigias='◍';GLIFO.enginebridge='⇄';GLIFO.motores='⚑';GLIFO.pendencias='☰';
EXPLICA.relatorios='O que chega de manhã: a madrugada do zelador (04:20), o relatório dos críticos com as notas dos vídeos (07:00) e a vistoria do dia no v3 (08:00). Mostra se cada um chegou hoje.';
EXPLICA.zelador='A pauta semanal do zelador (segunda 07:45): propostas de melhoria para você aprovar, recusar ou adiar no painel dele. O que fica sem decisão acumula para a semana seguinte.';
EXPLICA.vigias='Os vigias da máquina (continua, longrun, vistorias, rede INEMA e os vigias de canal): se o timer está ligado, como terminou a última rodada e quando roda de novo.';
EXPLICA.enginebridge='O EngineBridge escolhe o motor de IA de cada etapa pela assinatura. Mostra a conta ativa do Claude e do Codex, contas suspensas por cota, o modelo de cada nível (SUPER, TOPO, EXECUTOR, MENOR) e as execuções das últimas 24 h.';
EXPLICA.motores='Cada motor (projeto que chama a IA) com o nível de autonomia que VOCÊ define e a quarentena: quando o modelo ou o motor de uma etapa muda, ela fica em quarentena até 10 execuções limpas seguidas ou o seu OK. A quarentena não muda o nível, só marca.';
EXPLICA.pendencias='O que você pediu para olhar depois, no hub de pendências (~/projetos/wifi/pendencias.md): quantas estão abertas, quantas entraram nos últimos 7 dias e as mais recentes.';
var FRASE_EXTRA={
  relatorios:function(d){var l=d.relatorios||[],c=l.filter(function(r){return r.chegou});var f=l.filter(function(r){return!r.chegou});return c.length+' de '+l.length+' chegaram hoje'+(f.length?' · falta: '+f.map(function(r){return r.rotulo.replace(/ \(.*\)$/,'')+' ('+r.hora+')'}).join(', '):'')},
  zelador:function(d){if(!d.semana)return'sem pauta ainda';return'pauta de '+d.semana.slice(8,10)+'/'+d.semana.slice(5,7)+': '+d.pendentes+' de '+d.total+' esperando sua decisão'+(d.proxima_pauta?' · próxima '+new Date(d.proxima_pauta*1000).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'')},
  vigias:function(d){var v=d.vigias||[],ok=v.filter(function(x){return x.ok&&x.ligado}),r=v.filter(function(x){return!(x.ok&&x.ligado)});return ok.length+' de '+v.length+' vigias ok'+(r.length?' · ver: '+r.map(function(x){return x.nome}).join(', '):'')},
  enginebridge:function(d){var e=d.execucoes_24h||[],ok=0,er=0;e.forEach(function(x){ok+=x.ok;er+=x.erro});var s=(d.pools||[]).filter(function(p){return p.suspensa_ate||p.bloqueada});return'Claude '+(d.conta_claude||'?')+' · Codex '+(d.conta_codex||'?').replace(/^\.codex-?/,'')+' · '+ok+' execuções ok'+(er?', '+er+' com erro':'')+' em 24 h'+(s.length?' · '+s.length+' conta(s) parada(s)':'')},
  pendencias:function(d){return plural(d.abertas||0,'pendência aberta','pendências abertas')+(d.novas_7d?' · '+d.novas_7d+' nos últimos 7 dias':'')+((d.itens||[])[0]?' · última: '+d.itens[0].titulo.slice(0,60):'')},
  motores:function(d){var m=d.motores||[],q=m.filter(function(x){return x.quarentena.length}),sn=m.filter(function(x){return!x.nivel});return m.length+' motores · '+q.length+' em quarentena'+(sn.length?' · '+sn.length+' sem nível definido':'')}
};
Object.keys(FRASE_EXTRA).forEach(function(k){FRASE[k]=FRASE_EXTRA[k]});
var numeroBase=numero;
numero=function(nome){var d=dg(nome);if(!d||!FRASE_EXTRA[nome])return numeroBase(nome);
  if(nome==='relatorios'){var l=d.relatorios||[];return[l.filter(function(r){return r.chegou}).length+'/'+l.length,'chegaram hoje']}
  if(nome==='zelador')return[String(d.pendentes||0),'sem decisão'];
  if(nome==='vigias'){var v=d.vigias||[];return[v.filter(function(x){return x.ok&&x.ligado}).length+'/'+v.length,'vigias ok']}
  if(nome==='enginebridge'){var t=0;(d.execucoes_24h||[]).forEach(function(x){t+=x.ok+x.erro});return[String(t),'execuções 24 h']}
  if(nome==='pendencias')return[String(d.abertas||0),'pendências abertas'];
  return[String((d.motores||[]).filter(function(x){return x.quarentena.length}).length),'em quarentena']};
function dia(t){return t?new Date(t*1000).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):'–'}
DET.relatorios=function(d){return bloco('Hoje ('+(d.hoje||'').split('-').reverse().join('/')+')',(d.relatorios||[]).map(function(r){return lnt(r.rotulo+' · '+r.hora,(r.chegou?'chegou · ':r.rodando?'gerando agora · ':r.falhou?'FALHOU · ':'não chegou · ')+r.resumo,r.falhou?'erro':r.chegou?'':'aviso')}).join(''))
  +bloco('Onde ler',(d.relatorios||[]).map(function(r){return lnt(r.rotulo,r.onde)}).join(''))
  +bloco('Rotinas',(d.relatorios||[]).map(function(r){return lnt(r.nome,'última '+dia(r.ultima)+' · próxima '+dia(r.proxima))}).join(''))};
DET.zelador=function(d){var p=d.por_prioridade||{};return bloco('Pauta semanal para aprovar',lnt('semana',d.semana||'–')+lnt('propostas',n(d.total,0))+lnt('decididas',n(d.decididos,0))+lnt('esperando você',n(d.pendentes,0),d.pendentes?'aviso':'')
    +Object.keys(p).filter(function(k){return k!=='sem'}).map(function(k){return lnt('prioridade '+k,n(p[k],0))}).join('')
    +(d.link?ln('decidir','<a href="'+esc(d.link)+'" target="_blank" rel="noopener">abrir o painel do zelador</a>'):'')+lnt('próxima pauta',dia(d.proxima_pauta)))
  +(d.resumo?bloco('Se você aprovar',lnt('resumo',d.resumo)):'')
  +bloco('Rotinas',(d.servicos||[]).map(function(u){return lnt(u.nome,'última '+dia(u.fim||u.ultima)+' · próxima '+dia(u.proxima),u.resultado&&u.resultado!=='success'?'erro':'')}).join(''))};
DET.vigias=function(d){return bloco('Vigias',(d.vigias||[]).map(function(v){return lnt(v.nome,(!v.ligado?'timer desligado':v.rodando?'rodando agora':v.ok?'ok':'erro (código '+(v.codigo==null?'?':v.codigo)+')')+' · última '+dia(v.fim||v.ultima)+(v.proxima?' · próxima '+dia(v.proxima):''),!v.ligado||(!v.ok&&!v.rodando)?'erro':'')}).join('')||lnt('vigias','nenhum timer achado'))};
DET.enginebridge=function(d){return bloco('Contas ativas',lnt('Claude',d.conta_claude||'–')+lnt('Codex',d.conta_codex||'–'))
  +bloco('Pools',(d.pools||[]).map(function(p){return lnt(p.pool,p.bloqueada?'bloqueada à mão':p.suspensa_ate?'suspensa até '+dia(p.suspensa_ate):'livre',p.bloqueada||p.suspensa_ate?'aviso':'')}).join('')||lnt('pools','nenhuma'))
  +bloco('Níveis de modelo (modelos.env, mudou '+dia(d.modelos_mudou_em)+')',(d.niveis||[]).map(function(x){return lnt(x.nivel,'Claude '+(x.claude||'–')+(x.claude_esforco?' '+x.claude_esforco:'')+' · Codex '+(x.codex||'–')+(x.codex_esforco?' '+x.codex_esforco:''))}).join(''))
  +bloco('Execuções em 24 h',(d.execucoes_24h||[]).map(function(x){return lnt(x.motor,x.ok+' ok'+(x.erro?' · '+x.erro+' com erro':''),x.erro?'aviso':'')}).join('')||lnt('24 h','nenhuma'))
  +bloco('Últimos erros',(d.erros_24h||[]).map(function(e){return lnt(e.projeto+' · '+e.etapa+' · '+dia(e.quando),e.motor+' '+e.modelo+' — '+e.erro,'erro')}).join(''))};
DET.pendencias=function(d){return bloco('Abertas: '+(d.abertas||0)+(d.novas_7d?' ('+d.novas_7d+' nos últimos 7 dias)':''),(d.itens||[]).map(function(p,i){return lnt(String(i+1),p.titulo)}).join('')||lnt('pendências','nenhuma'))+((d.abertas||0)>(d.itens||[]).length?'<p class="dica">Mostrando as '+(d.itens||[]).length+' mais recentes. Todas em ~/projetos/wifi/pendencias.md.</p>':'')};
DET.motores=function(d){var m=d.motores||[];return'<p class="dica">O nível é seu: edite '+esc(d.arquivo_nivel)+' (ex.: "rtex": "AL4"). Quarentena = o modelo ou o motor da etapa mudou; sai com '+d.limpas_para_sair+' execuções limpas seguidas (uma falha zera) ou com o seu OK: no terminal, '+esc(d.comando_ok||'motor-ok')+'. Janela: '+d.janela_dias+' dias.</p>'
  +m.map(function(x){return bloco(x.projeto+' · '+(x.nivel||'sem nível')+(x.quarentena.length?' · EM QUARENTENA':''),lnt('último uso',dia(x.ultimo)+(x.ultimo_ok?'':' · com erro'),x.ultimo_ok?'':'erro')+lnt('7 dias',x.execucoes_7d+' execuções · '+plural(x.falhas_7d,'falha','falhas'),x.falhas_7d?'aviso':'')+lnt('modelos',x.modelos.join(', ')||'–')
    +x.quarentena.map(function(q){return lnt('quarentena · '+q.etapa,q.de+' → '+q.para+' em '+dia(q.desde)+' · '+q.limpas+' de '+q.precisa+' limpas','aviso')}).join(''))}).join('')};

// Ordem dos ícones (Nei, 01/12): Normal = ordem fixa; Alertas no topo = o mais grave primeiro.
var IC_ORDEM=LS.get('jarvis.icOrdem','normal')==='alertas'?'alertas':'normal';
// Cada ícone conta sozinho (as contas de Claude/Codex são vários ícones de um sistema só).
function ordenarIcones(htmls){var bs=[];htmls.forEach(function(h){(h||'').split(/(?=<button )/).forEach(function(x){if(x)bs.push(x)})});
  if(IC_ORDEM!=='alertas')return bs.join('');var o={erro:0,aviso:1,semdados:2,rodando:3,ok:4},est=function(x){var m=/class="ic ([a-z]+)/.exec(x);return m&&m[1] in o?o[m[1]]:4};
  return bs.map(function(x,i){return{x:x,i:i,e:est(x)}}).sort(function(a,b){return(a.e-b.e)||(a.i-b.i)}).map(function(z){return z.x}).join('')}
function barraOrdemIcones(){return'<div class="icbar"><span class="seg" role="group" aria-label="Ordem dos ícones"><button type="button" data-icord="normal" aria-pressed="'+(IC_ORDEM==='normal')+'">Normal</button><button type="button" data-icord="alertas" aria-pressed="'+(IC_ORDEM==='alertas')+'">Alertas no topo</button></span></div>'}
document.addEventListener('click',function(ev){var b=ev.target.closest('button[data-icord]');if(!b)return;IC_ORDEM=b.dataset.icord;LS.set('jarvis.icOrdem',IC_ORDEM);desenhar()});
`;
