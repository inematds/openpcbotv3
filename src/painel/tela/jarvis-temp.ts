// Card Temperatura do Jarvis (Nei, 26/12/2026): valor de agora e linha das últimas 24 h, na lista, nos gráficos e no
// detalhe. Entra depois do jarvis-extra e usa os ajudantes dele. Sem crase nem "${": o texto vai num String.raw.
export const JARVIS_TEMP_JS = String.raw`
NOMES.temperatura='Temperatura';GLIFO.temperatura='♨';
EXPLICA.temperatura='O calor do servidor (o sensor mais quente) agora e nas últimas 24 horas. A partir de 92 °C a guarda de calor congela o Blender e limita os renders de vídeo; em 84 °C ela solta. Perto de 97 °C a máquina já travou. Abaixo, o limite a partir do qual entram menos renders novos, e cada sensor em separado.';
function tpHm(t){return(new Date(t*1000).toDateString()===new Date().toDateString()?'às ':'ontem às ')+hm(t)}
function tpGuarda(d){var g=d.guarda||{};return g.ativa===false?'guarda de calor PARADA':g.nivel?'renders segurados'+(g.desde?' desde '+tpHm(g.desde).replace(/^às/,'as'):''):g.nivel===0?'renders livres':'guarda sem leitura'}
FRASE.temperatura=function(d){return(d.agora_c==null?'sem leitura do sensor':d.agora_c+' °C agora')+(d.pico?' · pico '+d.pico.c+' °C '+tpHm(d.pico.em):'')+' · '+tpGuarda(d)+(d.parado?' · registro parado':'')};
var numeroTemp=numero;
numero=function(nome){if(nome!=='temperatura')return numeroTemp(nome);var d=dg(nome);return!d||d.agora_c==null?['–','sem leitura']:[d.agora_c+' °C',d.pico?'pico '+d.pico.c+' °C':'agora']};
// Linha de 24 h, de 40 a 100 °C; buraco no registro (queda, timer parado) interrompe a linha.
function tpLinha(d,alta){var W=600,H=alta?150:44,hi=d.hist||[],fim=Date.now()/1000,ini=fim-86400,y=function(c){return(H-2-(H-4)*(Math.max(40,Math.min(100,c))-40)/60).toFixed(1)},x=function(t){return(W*Math.max(0,t-ini)/86400).toFixed(1)},p='',ant=0,q=(d.limites||{}).quente||92;
  if(hi.length<2)return'<small>sem registro para desenhar</small>';
  hi.forEach(function(v){p+=(v[0]-ant>900?'M':'L')+x(v[0])+' '+y(v[1]);ant=v[0]});
  var s='<svg class="spk" style="display:block;width:100%;height:'+H+'px;color:var(--ciano)" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" role="img" aria-label="Temperatura nas últimas 24 horas">';
  if(alta)[60,80].forEach(function(c){s+='<line x1="0" x2="'+W+'" y1="'+y(c)+'" y2="'+y(c)+'" stroke="currentColor" stroke-opacity=".15" vector-effect="non-scaling-stroke"/>'});
  s+='<line x1="0" x2="'+W+'" y1="'+y(q)+'" y2="'+y(q)+'" stroke="#ffb020" stroke-opacity=".6" stroke-dasharray="4 4" vector-effect="non-scaling-stroke"/><path d="'+p+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
  if(alta)hi.forEach(function(v){s+='<rect x="'+x(v[0])+'" y="0" width="'+(W/288).toFixed(2)+'" height="'+H+'" fill="transparent"><title>'+hm(v[0])+': '+v[1]+' °C</title></rect>'});
  s+='</svg>';if(!alta)return s;
  var e='';for(var i=0;i<=4;i++)e+='<span>'+(i===4?'agora':hm(ini+i*21600))+'</span>';
  return s+'<div style="display:flex;justify-content:space-between;font:11px var(--mono);color:var(--mut);margin-top:3px">'+e+'</div><small style="font-size:11px;color:var(--mut)">escala de 40 a 100 °C · tracejado = '+q+' °C, a guarda segura os renders</small>'}
// No card Máquina, ao lado de memória, disco e carga (Nei, 26/12). Sem leitura, não inventa valor.
function tpCurta(){var d=dg('temperatura');return d&&d.agora_c!=null?' · '+d.agora_c+' °C':''}
function tpAnel(){var d=dg('temperatura');return d&&d.agora_c!=null?anel(d.agora_c,'temperatura','temperatura',d.agora_c+' °C',d.estado==='erro'?'#ff5d6c':d.estado==='aviso'?'#ffb020':'#5fe3ff'):''}
function tpBloco(){var d=dg('temperatura');return d&&d.agora_c!=null?bloco('Temperatura',lnt('agora',d.agora_c+' °C',d.estado==='erro'?'erro':d.estado==='aviso'?'aviso':'')+(d.pico?lnt('pico em 24 h',d.pico.c+' °C '+tpHm(d.pico.em)):'')):''}
// Ícones: a Máquina vira três cards lado a lado, Memória, Disco e Temperatura (Nei, 26/12: "pode ser 3 cards").
// Alerta de disco pinta o Disco; os outros da máquina (memória, GPU, reinício) pintam a Memória.
function icMaquina(s){var d=dg('maquina')||{},m=d.memoria,k=d.disco,t=dg('temperatura'),al=alertasAbertos().filter(function(a){return a.grupo==='maquina'&&a.quadro!==false}),
    cor=function(f){var l=al.filter(f);return l.some(function(a){return a.nivel==='erro'})?'erro':l.length?'aviso':'ok'},disco=function(a){return/^disco:/.test(a.chave||'')},
    ic=function(est,det,gl,v,sub,nome){return'<button type="button" class="ic '+est+'" data-det="sis:'+det+'" title="'+esc(nome+': '+v+' '+sub)+'"><span class="gl" aria-hidden="true">'+gl+'</span><b>'+esc(v)+'</b><small>'+esc(sub)+'</small><i>'+esc(nome)+'</i></button>'};
  return ic(m?cor(function(a){return!disco(a)}):'semdados','maquina','⚙',m?n(m.disponivel_gb,0)+' GB':'–',m?'livres de '+n(m.total_gb,0):'sem leitura','Memória')
    +ic(k?cor(disco):'semdados','maquina','⛁',k?n(k.usado_pct,0)+'%':'–',k?n(k.livre_gb,0)+' GB livres':'sem leitura','Disco')
    +ic(t?t.estado:'semdados','temperatura','♨',t&&t.agora_c!=null?t.agora_c+' °C':'–',t&&t.pico?'pico '+t.pico.c+' °C':'sem leitura','Temperatura')}
function tpLista(){var d=dg('temperatura');return d&&(d.hist||[]).length>1?'<span class="acao">'+tpLinha(d,false)+'</span>':''}
var graficosTemp=graficos;
graficos=function(){var d=dg('temperatura');return(d?'<h3>Temperatura do servidor</h3><div class="gbox" data-det="sis:temperatura" tabindex="0"><p style="margin:2px 0 6px;font-size:12px;color:var(--mut)"><b style="font:700 26px var(--mono);color:'+(d.estado==='erro'?'var(--erro)':d.estado==='aviso'?'var(--alerta)':'var(--gelo)')+'">'+(d.agora_c==null?'–':d.agora_c+' °C')+'</b> '+esc((d.pico?'pico '+d.pico.c+' °C '+tpHm(d.pico.em)+' · ':'')+tpGuarda(d))+'</p>'+tpLinha(d,true)+'</div>':'')+graficosTemp()};
function tpPasso(rot,campo,v,min,max,un){var b=function(x,s){return'<button type="button" class="btn" style="min-width:40px;min-height:40px" aria-label="'+(s==='+'?'Aumentar ':'Diminuir ')+rot+'" data-calor="'+campo+':'+x+'"'+(x<min||x>max?' disabled':'')+'>'+s+'</button>'};
  return'<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0"><span>'+rot+'</span><span>'+b(v-1,'−')+' <output style="display:inline-block;min-width:52px;text-align:center">'+v+un+'</output> '+b(v+1,'+')+'</span></div>'}
function tpMenos(d){var c=d.config;if(!c)return'';return bloco('Menos renders quando esquentar',tpPasso('a partir de','reduz_em',c.reduz_em,70,97,' °C')+tpPasso('renders ao mesmo tempo','vagas_quente',c.vagas_quente,1,4,'')+lnt('agora',d.teto?'quente: no máximo '+d.teto+' (os que já rodam terminam)':'sem redução',d.teto?'aviso':'')+lnt('vale para','o total de renders, pelo sensor de zona mais quente')+lnt('volta ao normal','5 min em '+(c.reduz_em-6)+' °C ou menos, já sem limitação da guarda'))}
function tpPartes(d){return(d.partes||[]).length?'<h4>Por parte</h4>'+d.partes.map(function(p){return'<div style="margin:0 0 10px"><div style="display:flex;justify-content:space-between;gap:8px;font:13px var(--mono)"><b>'+esc(p.nome)+'</b><span style="color:'+(p.c>=97?'var(--erro)':p.c>=92?'var(--alerta)':'var(--gelo)')+'">'+(p.c==null?'–':p.c+' °C')+(p.pico!=null?' · pico '+p.pico+' °C':'')+'</span></div>'+((p.hist||[]).length>1?tpLinha({hist:p.hist,limites:d.limites},false):'<small style="color:var(--mut)">só o valor de agora</small>')+'</div>'}).join(''):''}
if(typeof document!=='undefined'&&document.addEventListener)document.addEventListener('click',function(ev){var t=ev.target.closest('button[data-calor]');if(!t)return;ev.preventDefault();ev.stopPropagation();var p=t.dataset.calor.split(':'),h={'Content-Type':'application/json','X-Painel':'1'};if(typeof hdr==='function')Object.assign(h,hdr());t.disabled=true;
  fetch('/api/calor',{method:'POST',credentials:'same-origin',headers:h,body:JSON.stringify({campo:p[0],valor:Number(p[1])})}).then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j.erro||'HTTP '+r.status);var d=dg('temperatura');d.config={reduz_em:j.reduz_em,vagas_quente:j.vagas_quente};var bl=document.getElementById('tpMenos');if(bl)bl.innerHTML=tpMenos(d)})}).catch(function(e){t.disabled=false;var bl=document.getElementById('tpErro');if(bl)bl.textContent='Não gravou: '+e.message})},true);
DET.temperatura=function(d){var g=d.guarda||{},c=d.estado==='erro'?'erro':d.estado==='aviso'?'aviso':'',ss=d.sem_sensor||[];
  return'<div id="tpMenos">'+tpMenos(d)+'</div><small id="tpErro" role="alert" style="color:var(--erro)"></small><h4>Últimas 24 horas</h4>'+tpLinha(d,true)+tpPartes(d)
    +bloco(d.servidor||'Servidor',lnt('agora',d.agora_c==null?'sem leitura':d.agora_c+' °C',c)+lnt('placa de vídeo',d.gpu_c==null?'–':d.gpu_c+' °C')+lnt('pico em 24 h',d.pico?d.pico.c+' °C, '+quando(d.pico.em):'–')+lnt('tempo em '+d.limites.quente+' °C ou mais',n(d.min_quente/60)+' h em 24 h')+(d.parado?lnt('registro','parado desde '+quando(d.ultima_em),'aviso'):''))
    +bloco('Guarda de calor',lnt('agora',tpGuarda(d),g.ativa===false?'erro':g.nivel?'aviso':'')+lnt('vezes que segurou em 24 h',n(g.pausas_24h,0)))
    +(ss.length?bloco('VPS',lnt(ss[0]+' a '+ss[ss.length-1],'sem temperatura: são máquinas virtuais, a hospedagem não mostra o sensor')):'')};
`;
