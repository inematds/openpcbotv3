// Cards novos do Jarvis (Nei, 01/12/2026): relatórios da manhã, zelador (pauta semanal para aprovar),
// vigias, EngineBridge e motores com nível e quarentena. Entra no fim do JS do Jarvis, antes da partida,
// e usa os ajudantes dele (esc, n, hm, ha, plural, ln, lnt, bloco, quando, emQuanto).
// Sem crase nem "${" aqui dentro: o texto vai num String.raw.
export const JARVIS_EXTRA_JS = String.raw`
NOMES.relatorios='Relatórios da manhã';NOMES.zelador='Zelador';NOMES.vigias='Vigias';NOMES.enginebridge='EngineBridge';NOMES.motores='Motores e níveis';NOMES.pendencias='Pendências';NOMES.agendados='Agendados (cron e timers)';
GLIFO.relatorios='☀';GLIFO.zelador='✎';GLIFO.vigias='◍';GLIFO.enginebridge='⇄';GLIFO.motores='⚑';GLIFO.pendencias='☰';GLIFO.agendados='⏲';
EXPLICA.relatorios='O que chega de manhã: a madrugada do zelador (04:20), o relatório dos críticos com as notas dos vídeos (07:00) e a vistoria do dia no v3 (08:00). Mostra se cada um chegou hoje.';
EXPLICA.zelador='A pauta semanal do zelador (segunda 07:45): propostas de melhoria para você aprovar, recusar ou adiar no painel dele. O que fica sem decisão acumula para a semana seguinte.';
EXPLICA.vigias='Os vigias da máquina (continua, longrun, vistorias, rede INEMA e os vigias de canal): se o timer está ligado, como terminou a última rodada e quando roda de novo.';
EXPLICA.enginebridge='O EngineBridge escolhe o motor de IA de cada etapa pela assinatura. Mostra a conta ativa do Claude e do Codex, contas suspensas por cota, o motor padrão de cada plataforma, o tradutor (dá para trocar aqui), o modelo de cada nível (SUPER, TOPO, EXECUTOR, MENOR) e as execuções de 24 h e dos últimos 7 dias.';
EXPLICA.motores='Cada motor (projeto que chama a IA) com o nível de autonomia que VOCÊ define e a quarentena: quando o modelo ou o motor de uma etapa muda, ela fica em quarentena até 10 execuções limpas seguidas ou o seu OK. A quarentena não muda o nível, só marca.';
EXPLICA.agendados='Os trabalhos que rodam sozinhos (timers do systemd e cron) e chamam IA: em que plataforma (Claude ou Codex), com qual modelo e esforço cada etapa roda, e por qual conta. Dá para trocar a plataforma de um agendado ou de todos; etapa que gera imagem, por API ou com conector MCP fica fixa. A troca vale na próxima execução, sem reiniciar nada.';
EXPLICA.pendencias='O que você pediu para olhar depois, no hub de pendências (~/projetos/wifi/pendencias.md): quantas estão abertas, quantas entraram nos últimos 7 dias e as mais recentes.';
var FRASE_EXTRA={
  relatorios:function(d){var l=d.relatorios||[],c=l.filter(function(r){return r.chegou});var f=l.filter(function(r){return!r.chegou});return c.length+' de '+l.length+' chegaram hoje'+(f.length?' · falta: '+f.map(function(r){return r.rotulo.replace(/ \(.*\)$/,'')+' ('+r.hora+')'}).join(', '):'')},
  zelador:function(d){if(!d.semana)return'sem pauta ainda';return'pauta de '+d.semana.slice(8,10)+'/'+d.semana.slice(5,7)+': '+d.pendentes+' de '+d.total+' esperando sua decisão'+(d.proxima_pauta?' · próxima '+new Date(d.proxima_pauta*1000).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'}):'')},
  vigias:function(d){var v=d.vigias||[],ok=v.filter(function(x){return x.ok&&x.ligado}),r=v.filter(function(x){return!(x.ok&&x.ligado)});return ok.length+' de '+v.length+' vigias ok'+(r.length?' · ver: '+r.map(function(x){return x.nome}).join(', '):'')},
  enginebridge:function(d){var e=d.execucoes_24h||[],ok=0,er=0;e.forEach(function(x){ok+=x.ok;er+=x.erro});var s=(d.pools||[]).filter(function(p){return p.suspensa_ate||p.bloqueada});var pc=d.padrao_claude||{},px=d.padrao_codex||{},t=d.traducao||{},s7=0;(d.execucoes_7d||[]).forEach(function(x){s7+=x.ok+x.erro});return['Claude '+(d.conta_claude||'?')+' · '+(pc.id||pc.modelo||'?')+(pc.esforco?' '+pc.esforco:''),'Codex '+((d.conta_codex||'?').replace(/^\.codex-?/,'')||'nei')+' · '+(px.modelo||'?')+(px.esforco?' '+px.esforco:''),'Tradutor · '+(t.motor||'?')+' '+(t.modelo||'')+(t.esforco?' '+t.esforco:''),'24 h · '+ok+' ok'+(er?', '+er+' com erro':''),'7 dias · '+s7+' execuções'].concat(s.length?[s.length+' conta(s) parada(s)']:[]).join('\n')},
  pendencias:function(d){return plural(d.abertas||0,'pendência aberta','pendências abertas')+(d.novas_7d?' · '+d.novas_7d+' nos últimos 7 dias':'')+((d.itens||[])[0]?' · última: '+d.itens[0].titulo.slice(0,60):'')},
  agendados:function(d){var a=d.agendados||[],cx=a.filter(function(x){return x.motor==='codex'||x.motor==='misto'}).length,al=a.filter(function(x){return(x.alertas||[]).length});return a.length+' agendados com IA · '+(a.length-cx)+' no Claude · '+cx+' com Codex'+(al.length?' · '+al.length+' com conector sem login':'')},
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
  if(nome==='agendados'){var a=d.agendados||[];return[String(a.filter(function(x){return x.motor==='claude'}).length)+'/'+a.length,'no Claude']}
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
// Troca de motor e conta pelo card (Nei, 02/12/2026): tabela de serviços, tabela de níveis e os botões.
// Lista fechada no servidor (motor-troca); o botão pede um segundo clique para confirmar.
if(!document.getElementById('eb-css'))document.head.insertAdjacentHTML('beforeend','<style id="eb-css">.ebt{width:100%;border-collapse:collapse;font-size:12.5px;margin:4px 0 8px}.ebt th{text-align:left;font:700 10.5px var(--mono);letter-spacing:.12em;text-transform:uppercase;color:var(--mut);padding:5px 6px;border-bottom:1px solid var(--linha)}.ebt td{padding:6px;border-bottom:1px solid rgba(95,227,255,.08);vertical-align:middle;overflow-wrap:anywhere}.ebt td:nth-child(2),.ebt td:nth-child(3),.ebt td:nth-child(4){white-space:nowrap}.ebt .dv{color:var(--amb,#f5b942)}.ebc{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 10px}.ebc select,.ebt select{background:transparent;color:var(--gelo);border:1px solid var(--linha);border-radius:8px;padding:5px 6px;font:12px var(--mono)}.ebc button,.ebt button{font:600 11px var(--mono);letter-spacing:.08em;text-transform:uppercase;background:rgba(95,227,255,.1);color:var(--ciano);border:1px solid var(--linha);border-radius:8px;padding:6px 10px;cursor:pointer;min-height:32px}.ebc button.conf,.ebt button.conf{background:var(--ciano);color:var(--bg)}#ebMsg{font:12px var(--mono);color:var(--mut);min-height:16px}.ebw{overflow-x:auto}.ebt td.nm{text-align:right;font-variant-numeric:tabular-nums}.ebt .er{color:var(--amb,#f5b942)}.ln b,#listaSis .acao{white-space:pre-line}</style>');
var EB_CONTAS={claude:['nei','inematds'],codex:['inematds','tec']};var EB_TR={};var EB_NIV=[];// Codex nei banida no ChatGPT em 04/11: fora da troca (08/12/2026).
var EB_ESF={claude:['','low','medium','high','max'],codex:['','low','medium','high','xhigh']};// esforços aceitos pelo exb (core.py)
function ebEsfAtual(p,nv){var x=EB_NIV.filter(function(y){return y.nivel===nv})[0]||{};return x[p+'_esforco']||''}
function ebEsfOpts(p,sel){return(EB_ESF[p]||['']).map(function(e){return'<option value="'+esc(e)+'"'+(e===(sel||'')?' selected':'')+'>'+(e||'padrão da ferramenta')+'</option>'}).join('')}
function ebOpts(lista,sel){return lista.map(function(o){return'<option value="'+esc(o)+'"'+(o===sel?' selected':'')+'>'+esc(o)+'</option>'}).join('')}
function ebEsf(m,e){return m?esc(m)+(e?' <span style="color:var(--mut)">'+esc(e)+'</span>':''):'–'}
function ebTabelas(d){var sv=d.servicos||[],ct=d.contas||{},cl=(ct.claude||{}).escolhida||d.conta_claude||'nei',cx=(ct.codex||{}).escolhida||'tec';
  var h='<p class="dica">Troque o motor de um serviço, a conta de uma plataforma ou tudo de uma vez. O botão pede um segundo clique. Troca de conta reinicia os bots sempre ligados (o que estiver ocupado fica de fora e aparece aqui).</p>';
  h+='<h4>Mudar tudo</h4><div class="ebc"><select id="eb-tp" aria-label="Plataforma">'+ebOpts(['claude','codex'],'claude')+'</select><select id="eb-tc" aria-label="Conta">'+ebOpts(EB_CONTAS.claude,cl)+'</select><button type="button" data-eb="tudo">Todos neste motor e conta</button></div>';
  h+='<h4>Contas por plataforma</h4><div class="ebc">Claude <select id="eb-cc" aria-label="Conta Claude">'+ebOpts(EB_CONTAS.claude,cl)+'</select><button type="button" data-eb="conta" data-pl="claude">Trocar</button>  Codex <select id="eb-cx" aria-label="Conta Codex">'+ebOpts(EB_CONTAS.codex,cx)+'</select><button type="button" data-eb="conta" data-pl="codex">Trocar</button></div>';
  var pc=d.padrao_claude||{},px=d.padrao_codex||{};
  h+='<h4>Motor padrão (sem --model)</h4><div class="ebw"><table class="ebt"><thead><tr><th>Plataforma</th><th>Conta</th><th>Modelo</th><th>Esforço</th></tr></thead><tbody><tr><td>Claude</td><td>'+esc(d.conta_claude||'–')+'</td><td>'+esc(pc.id||pc.modelo||'–')+(pc.id&&pc.modelo&&pc.id!==pc.modelo?' <span style="color:var(--mut)">('+esc(pc.modelo)+')</span>':'')+'</td><td>'+esc(pc.esforco||'–')+'</td></tr><tr><td>Codex</td><td>'+esc(((d.conta_codex||'').replace(/^\.codex-?/,''))||'nei')+'</td><td>'+esc(px.modelo||'–')+'</td><td>'+esc(px.esforco||'–')+'</td></tr></tbody></table></div>';
  var t=d.traducao||{},op=t.opcoes||{};
  h+='<h4>Tradutor (inema-traduz)</h4><p class="dica">Vale para todo sistema que traduz, já na próxima tradução. Hoje: '+esc(t.motor||'?')+' · '+esc(t.modelo||'?')+(t.esforco?' · '+esc(t.esforco):'')+(t.motor==='claude'?' · conta '+esc(t.conta_claude||'nei'):'')+'.</p><div class="ebc"><select id="eb-trm" aria-label="Motor do tradutor">'+ebOpts(['claude','codex'],t.motor||'claude')+'</select><select id="eb-trmod" aria-label="Modelo do tradutor">'+ebOpts(op[t.motor||'claude']||[],t.modelo)+'</select><select id="eb-tre" aria-label="Esforço do tradutor">'+(t.esforcos||['']).map(function(e){return'<option value="'+esc(e)+'"'+(e===(t.esforco||'')?' selected':'')+'>'+(e||'padrão')+'</option>'}).join('')+'</select><button type="button" data-eb="traducao">Trocar tradutor</button></div>';
  EB_TR=op;
  h+='<h4>Serviços</h4><div class="ebw"><table class="ebt"><thead><tr><th>Serviço</th><th>Motor</th><th>Conta em uso</th><th>Trocar</th></tr></thead><tbody>'+sv.map(function(s){
    var tr=s.trocavel?'<select id="eb-m-'+esc(s.id)+'" aria-label="Motor de '+esc(s.nome)+'">'+ebOpts(['claude','codex'],s.motor)+'</select> <button type="button" data-eb="motor" data-sv="'+esc(s.id)+'">Aplicar</button>':s.id==='traducao'?'<span style="color:var(--mut)">troque no bloco Tradutor acima</span>':'<span style="color:var(--mut)">'+esc(s.motivo||'fixo')+'</span>';
    return'<tr><td>'+esc(s.nome)+'</td><td>'+esc(s.motor||'–')+'</td><td'+(s.diverge?' class="dv" title="diferente da conta escolhida: reinicie o serviço"':'')+'>'+esc(s.conta||'–')+(s.diverge?' ⚠':'')+'</td><td>'+tr+'</td></tr>'}).join('')+'</tbody></table></div>';
  h+='<h4>Níveis de modelo (modelos.env, mudou '+esc(dia(d.modelos_mudou_em))+')</h4><div class="ebw"><table class="ebt"><thead><tr><th>Nível</th><th>Claude</th><th>Codex</th><th>Ollama</th></tr></thead><tbody>'+(d.niveis||[]).map(function(x){return'<tr><td>'+esc(x.nivel)+(x.nivel==='EXECUTOR'?' <span style="color:var(--mut)">(padrão do exb)</span>':'')+'</td><td>'+ebEsf(x.claude,x.claude_esforco)+'</td><td>'+ebEsf(x.codex,x.codex_esforco)+'</td><td>'+esc(x.ollama||'–')+'</td></tr>'}).join('')+'</tbody></table></div>';
  // Esforço por nível (Nei, 09/12/2026): grava INEMA_<MOTOR>_<NIVEL>_EFFORT no modelos.env; vale na próxima chamada do exb.
  EB_NIV=d.niveis||[];var nv0='EXECUTOR';
  h+='<h4>Esforço do exb</h4><p class="dica">Escolha plataforma e nível; o esforço atual vem marcado. EXECUTOR é o nível padrão do exb. Vale na próxima chamada, sem reiniciar nada.</p><div class="ebc"><select id="eb-ep" aria-label="Plataforma do esforço">'+ebOpts(['claude','codex'],'claude')+'</select><select id="eb-en" aria-label="Nível do esforço">'+ebOpts(['SUPER','TOPO','EXECUTOR','MENOR'],nv0)+'</select><select id="eb-ee" aria-label="Esforço">'+ebEsfOpts('claude',ebEsfAtual('claude',nv0))+'</select><button type="button" data-eb="esforco">Trocar esforço</button></div>';
  return h+'<p id="ebMsg" aria-live="polite"></p>'}
function ebResumo(j){var p=[];if(j.esforco)p.push('esforço: '+j.esforco.plataforma+' '+j.esforco.nivel+' → '+(j.esforco.esforco||'padrão da ferramenta'));if(j.traducao)p.push('tradutor: '+j.traducao.motor+' · '+j.traducao.modelo+(j.traducao.esforco?' · '+j.traducao.esforco:''));if(j.mudou)p.push(j.mudou.length?'motor trocado em: '+j.mudou.join(', '):'motor já estava assim');if(j.conta)p.push('conta: '+Object.keys(j.conta).map(function(k){return k+' '+j.conta[k]}).join(', '));if(j.reiniciando&&j.reiniciando.length)p.push('reiniciando em 3 s: '+j.reiniciando.join(', '));var pu=j.pulados||{};Object.keys(pu).forEach(function(k){p.push(k+' NÃO reiniciado ('+pu[k]+') — reinicie depois')});return p.join(' · ')}
async function ebEnviar(corpo,det){det=det||'sis:enginebridge';var m=document.getElementById('ebMsg');if(m)m.textContent='aplicando…';
  try{var hd={'Content-Type':'application/json','X-Painel':'1'},t=LS.get('painel.token','');if(t)hd.Authorization='Bearer '+t;
    var r=await fetch('/api/motores/trocar',{method:'POST',credentials:'same-origin',headers:hd,body:JSON.stringify(corpo)});var j=await r.json();
    var txt=r.ok?'feito às '+new Date().toLocaleTimeString('pt-BR')+' — '+ebResumo(j):'não foi: '+(j.erro||('HTTP '+r.status))+(j.saida?' ('+j.saida+')':'');
    var volta=function(){ler().then(function(){abrirDet(det);var m2=document.getElementById('ebMsg');if(m2)m2.textContent=txt})};
    if(m)m.textContent=txt;setTimeout(volta,j.reiniciando&&j.reiniciando.indexOf('openpcbotv3')>=0?9000:800)}catch(e){if(m)m.textContent='não foi: '+e.message}}
document.addEventListener('change',function(ev){if(ev.target&&(ev.target.id==='eb-ep'||ev.target.id==='eb-en')){var ep=document.getElementById('eb-ep'),en=document.getElementById('eb-en'),ee=document.getElementById('eb-ee');if(ep&&en&&ee)ee.innerHTML=ebEsfOpts(ep.value,ebEsfAtual(ep.value,en.value))}
  if(ev.target&&ev.target.id==='eb-trm'){var mm=document.getElementById('eb-trmod');if(mm)mm.innerHTML=ebOpts(EB_TR[ev.target.value]||[],(EB_TR[ev.target.value]||[])[0])}});
document.addEventListener('change',function(ev){if(ev.target&&ev.target.id==='eb-tp'){var c=document.getElementById('eb-tc');if(c)c.innerHTML=ebOpts(EB_CONTAS[ev.target.value]||[],'inematds')}});
document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('button[data-eb]');if(!b)return;
  if(!b.classList.contains('conf')){document.querySelectorAll('button[data-eb].conf').forEach(function(x){x.classList.remove('conf');x.textContent=x.dataset.rot});b.dataset.rot=b.textContent;b.classList.add('conf');b.textContent='Confirmar?';return}
  b.classList.remove('conf');b.textContent=b.dataset.rot;var a=b.dataset.eb,v=function(id){var e=document.getElementById(id);return e?e.value:''};
  if(a==='motor')ebEnviar({acao:'motor',servico:b.dataset.sv,motor:v('eb-m-'+b.dataset.sv)},b.dataset.det);
  else if(a==='conta')ebEnviar({acao:'conta',plataforma:b.dataset.pl,conta:v(b.dataset.pl==='claude'?'eb-cc':'eb-cx')});
  else if(a==='esforco')ebEnviar({acao:'esforco',plataforma:v('eb-ep'),nivel:v('eb-en'),esforco:v('eb-ee')});
  else if(a==='traducao')ebEnviar({acao:'traducao',motor:v('eb-trm'),modelo:v('eb-trmod'),esforco:v('eb-tre')});
  else if(a==='tudo')ebEnviar({acao:'tudo',plataforma:v('eb-tp'),conta:v('eb-tc')})});
DET.enginebridge=function(d){return ebTabelas(d)
  +bloco('Pools',(d.pools||[]).map(function(p){return lnt(p.pool,p.bloqueada?'bloqueada à mão':p.suspensa_ate?'suspensa até '+dia(p.suspensa_ate):'livre',p.bloqueada||p.suspensa_ate?'aviso':'')}).join('')||lnt('pools','nenhuma'))
  +bloco('Últimos erros',(d.erros_24h||[]).map(function(e){return lnt(e.projeto+' · '+e.etapa+' · '+dia(e.quando),e.motor+' '+e.modelo+' — '+e.erro,'erro')}).join(''))
  +ebCols('Execuções por motor e modelo','Motor · modelo',d.execucoes_24h,d.execucoes_7d,'motor')
  +ebCols('Execuções por projeto','Projeto',d.projetos_24h,d.projetos_7d,'projeto')
  +ebDias(d.por_dia_7d)};
// Execuções em colunas 24 h × 7 dias (Nei, 08/12/2026).
function ebNum(x){if(!x)return'<td class="nm">–</td>';return'<td class="nm">'+x.ok+(x.erro?' <span class="er">+'+x.erro+' erro</span>':'')+'</td>'}
function ebCols(tit,col,a,b,k){var m={},o=[];(b||[]).concat(a||[]).forEach(function(x){if(!m[x[k]]){m[x[k]]={};o.push(x[k])}});(a||[]).forEach(function(x){m[x[k]].a=x});(b||[]).forEach(function(x){m[x[k]].b=x});
  if(!o.length)return'';return'<h4>'+esc(tit)+'</h4><div class="ebw"><table class="ebt"><thead><tr><th>'+esc(col)+'</th><th style="text-align:right">24 h</th><th style="text-align:right">7 dias</th></tr></thead><tbody>'+o.map(function(n){return'<tr><td>'+esc(n)+'</td>'+ebNum(m[n].a)+ebNum(m[n].b)+'</tr>'}).join('')+'</tbody></table></div>'}
function ebDias(l){if(!(l||[]).length)return'';var t={ok:0,erro:0};l.forEach(function(x){t.ok+=x.ok;t.erro+=x.erro});return'<h4>Últimos 7 dias, dia a dia</h4><div class="ebw"><table class="ebt"><thead><tr><th>Dia</th><th style="text-align:right">Execuções</th><th style="text-align:right">ok</th><th style="text-align:right">erro</th></tr></thead><tbody>'
  +l.map(function(x){return'<tr><td>'+esc(x.dia.slice(8,10)+'/'+x.dia.slice(5,7))+'</td><td class="nm">'+(x.ok+x.erro)+'</td><td class="nm">'+x.ok+'</td><td class="nm'+(x.erro?' er':'')+'">'+x.erro+'</td></tr>'}).join('')
  +'<tr><td><b>Total</b></td><td class="nm"><b>'+(t.ok+t.erro)+'</b></td><td class="nm"><b>'+t.ok+'</b></td><td class="nm'+(t.erro?' er':'')+'"><b>'+t.erro+'</b></td></tr></tbody></table></div>'}
// Card Agendados (Nei, 02/12/2026): plataforma e modelo de cada cron/timer que chama IA.
function agModelos(et){var g={},ordem=[];(et||[]).forEach(function(e){var k=e.motor+'|'+(e.modelo||'–')+'|'+(e.esforco||'')+'|'+(e.trocavel?'':'fixo');if(!g[k]){g[k]={e:e,n:0};ordem.push(k)}g[k].n++});
  return ordem.map(function(k){var x=g[k],e=x.e;return'<div>'+esc(e.motor)+' · '+esc(e.modelo||'–')+(e.esforco?' <span style="color:var(--mut)">'+esc(e.esforco)+'</span>':'')+(x.n>1?' ×'+x.n:'')+(e.trocavel?'':' <span style="color:var(--mut)" title="'+esc(e.motivo||'')+'">· fixo</span>')+'</div>'}).join('')}
DET.agendados=function(d){var a=d.agendados||[];
  var h='<p class="dica">Troca a plataforma das etapas de texto, agente e visão. Imagem, API e conector MCP (Metricool) ficam fixos. Vale na próxima execução; o botão pede um segundo clique.</p>';
  h+='<h4>Todos os agendados</h4><div class="ebc"><select id="eb-m-agendados" aria-label="Plataforma de todos os agendados">'+ebOpts(['claude','codex'],'claude')+'</select><button type="button" data-eb="motor" data-sv="agendados" data-det="sis:agendados">Trocar todos</button></div>';
  var al=[];a.forEach(function(x){(x.alertas||[]).forEach(function(t){al.push(x.nome+' — '+t)})});
  if(al.length)h+=bloco('Atenção',al.map(function(t){return lnt('conector',t,'aviso')}).join(''));
  h+='<h4>Agendados</h4><div class="ebw"><table class="ebt"><thead><tr><th>Agendado</th><th>Quando</th><th>Plataforma · modelo</th><th>Conta</th><th>Trocar</th></tr></thead><tbody>'+a.map(function(x){
    var q=(x.timers||[]).map(function(t){return'⏲ '+esc(t)}).concat((x.cron||[]).map(function(c){return'cron '+esc(c)})).join('<br>');
    var ct=Object.keys(x.conta||{}).map(function(k){return esc(k)+' '+esc(x.conta[k])}).join('<br>');
    var tr=x.trocavel?'<select id="eb-m-ag:'+esc(x.id)+'" aria-label="Plataforma de '+esc(x.nome)+'">'+ebOpts(['claude','codex'],x.motor==='codex'?'codex':'claude')+'</select> <button type="button" data-eb="motor" data-sv="ag:'+esc(x.id)+'" data-det="sis:agendados">Aplicar</button>':'<span style="color:var(--mut)">'+esc(x.motivo||'fixo')+'</span>';
    return'<tr><td>'+esc(x.nome)+((x.alertas||[]).length?' <span class="dv">⚠</span>':'')+'</td><td style="font-size:11.5px;white-space:normal">'+q+'</td><td style="white-space:normal">'+agModelos(x.etapas)+'</td><td>'+ct+'</td><td>'+tr+'</td></tr>'}).join('')+'</tbody></table></div>';
  return h+'<p id="ebMsg" aria-live="polite"></p>'};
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
