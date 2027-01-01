import { PWA_HEAD } from '../pwa.js';
import { JARVIS_EXTRA_JS } from './jarvis-extra.js';
import { JARVIS_TEMP_JS } from './jarvis-temp.js';
// Versão JARVIS do painel (3.14.7): o visual HUD do kit jarvis-painel (núcleo com
// anéis, partida "bom dia", voz em português, barra de comando) com os dados de
// verdade do /api/painel. Mesmo login e mesmas rotas de dados do painel clássico;
// só lê — Aprovar/Depois marcam apenas neste navegador.
// Sem template literal dentro do JS: o arquivo é String.raw (crase e "${" quebrariam calados).

const JARVIS_CSS = String.raw`
:root{--bg:#040a17;--painel:rgba(10,28,58,.62);--linha:rgba(95,227,255,.22);--ciano:#5fe3ff;--ciano2:#2bb8e6;--gelo:#e8f7ff;--mut:#8fb2c9;--alerta:#ffb020;--erro:#ff5d6c;
  --mono:ui-monospace,"JetBrains Mono",Menlo,Consolas,monospace;--sans:system-ui,-apple-system,"Segoe UI",Roboto,Inter,sans-serif}
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{background:radial-gradient(ellipse at 50% 40%,#0b2148 0%,var(--bg) 62%) fixed,var(--bg);color:var(--gelo);font:15px/1.45 var(--sans);overflow-x:hidden;-webkit-font-smoothing:antialiased}
body::before{content:"";position:fixed;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(95,227,255,.035) 0 1px,transparent 1px 3px);z-index:0}
.app{position:relative;z-index:1;display:grid;grid-template-rows:auto 1fr auto;min-height:100vh;max-width:1700px;margin:0 auto;padding:14px 18px 16px;gap:14px}
header{display:flex;align-items:center;gap:12px;flex-wrap:wrap;border-bottom:1px solid var(--linha);padding-bottom:10px}
.marca{font:700 13px var(--mono);letter-spacing:.32em;color:var(--ciano)}
.ver{font:11px var(--mono);color:var(--mut)}
.relogio{margin-left:auto;font:600 22px var(--mono);letter-spacing:.06em}
.data{font:12px var(--mono);color:var(--mut);letter-spacing:.12em;text-transform:uppercase}
.selo{font:600 11px var(--mono);letter-spacing:.16em;text-transform:uppercase;border:1px solid var(--linha);color:var(--ciano);background:transparent;border-radius:999px;padding:6px 12px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;min-height:32px}
.selo.desl{color:var(--mut)}.selo:hover{border-color:var(--ciano)}
form.in{display:inline;margin:0}
button:focus-visible,a:focus-visible{outline:2px solid var(--ciano);outline-offset:2px}
main{display:grid;grid-template-columns:minmax(0,1fr) minmax(320px,1.05fr) minmax(0,1fr);gap:16px;align-items:stretch;min-height:0}
.painel{background:var(--painel);border:1px solid var(--linha);border-radius:14px;padding:14px 14px 10px;display:flex;flex-direction:column;min-height:0;max-height:calc(100vh - 230px);transition:opacity .5s;position:relative}
.painel::after{content:"";position:absolute;top:-1px;left:16px;width:56px;height:2px;background:var(--ciano);box-shadow:0 0 12px var(--ciano)}
.painel h2{margin:0 0 4px;font:700 12px var(--mono);letter-spacing:.24em;text-transform:uppercase;color:var(--ciano)}
.painel h3{margin:12px 0 2px;font:700 11px var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--mut)}
.painel .sub{margin:0 0 8px;font-size:12px;color:var(--mut)}
.rolar{overflow-y:auto;scrollbar-width:thin;scrollbar-color:var(--ciano2) transparent;padding-right:4px}
.lista{list-style:none;margin:0;padding:0}
.lista li{display:grid;grid-template-columns:12px minmax(0,1fr) auto;gap:2px 10px;align-items:start;padding:8px 2px;border-bottom:1px solid rgba(95,227,255,.09)}
.ponto{width:9px;height:9px;border-radius:50%;margin-top:6px;background:var(--ciano);box-shadow:0 0 8px var(--ciano)}
.ponto.erro{background:var(--erro);box-shadow:0 0 10px var(--erro);animation:pisca 1.2s infinite}
.ponto.aviso{background:var(--alerta);box-shadow:0 0 10px var(--alerta)}
.ponto.rodando{background:#fff;box-shadow:0 0 10px #fff;animation:pisca .8s infinite}
.ponto.semdados,.ponto.info{background:transparent;border:1px solid var(--mut);box-shadow:none}
@keyframes pisca{50%{opacity:.35}}
.nome{font:600 13px var(--mono);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.acao{grid-column:2/4;font-size:12px;color:var(--mut);overflow-wrap:anywhere}
.rot{font:600 12px var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--mut);white-space:nowrap}
.rot.erro{color:var(--erro)}.rot.aviso{color:var(--alerta)}
.esp li{grid-template-columns:12px minmax(0,1fr);gap:6px 10px}
.esp .titulo{font-size:13px;overflow-wrap:anywhere}.esp .titulo.erro{color:var(--erro)}.esp .titulo.aviso{color:var(--alerta)}
.esp .botoes{grid-column:2;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.esp button{font:600 11px var(--mono);letter-spacing:.1em;text-transform:uppercase;background:transparent;color:var(--ciano);border:1px solid var(--linha);border-radius:8px;padding:5px 10px;cursor:pointer;min-height:30px}
.esp button:hover{border-color:var(--ciano);background:rgba(95,227,255,.08)}
.esp li.marcado{opacity:.45}.esp li.pergunta .titulo{color:var(--alerta);font-weight:600}.esp .marca-tela{font:11px var(--mono);color:var(--mut)}
.aviso-rod{font-size:12px;color:var(--mut);border-top:1px solid var(--linha);margin:8px 0 0;padding-top:8px}
.nucleo{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:380px}
#cv{width:100%;max-width:520px;aspect-ratio:1/1;display:block}
.centro{position:absolute;inset:0;bottom:56px;display:flex;flex-direction:column;align-items:center;justify-content:center;pointer-events:none;text-align:center}
.centro .nomeia{font:800 clamp(20px,2.5vw,34px) var(--mono);letter-spacing:.34em;margin-right:-.34em;text-shadow:0 0 18px var(--ciano)}
.centro .status{margin-top:8px;font:12px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--ciano);max-width:48%}
.contas{display:flex;gap:18px;justify-content:center;flex-wrap:wrap;margin-top:6px;font:12px var(--mono);color:var(--mut)}
.contas b{color:var(--gelo);font-size:15px}.contas .al b{color:var(--alerta)}.contas .er b{color:var(--erro)}
footer{display:grid;gap:10px}
.resposta{min-height:3em;font:15px/1.5 var(--mono);border-left:2px solid var(--ciano);padding:4px 0 4px 12px;overflow-wrap:anywhere}
.resposta .cursor{display:inline-block;width:.55em;height:1.05em;background:var(--ciano);vertical-align:-2px;animation:pisca 1s infinite}
.barra{display:flex;gap:10px;flex-wrap:wrap;align-items:center;border:1px solid var(--linha);border-radius:12px;padding:8px;background:rgba(6,18,40,.7)}
.barra .pr{font:700 12px var(--mono);color:var(--ciano);padding:0 6px;letter-spacing:.2em}
.barra button{flex:1 1 140px;font:600 13px var(--sans);color:var(--gelo);background:rgba(95,227,255,.07);border:1px solid var(--linha);border-radius:10px;padding:11px 12px;cursor:pointer;min-height:44px}
.barra button:hover,.barra button.on{border-color:var(--ciano);background:rgba(95,227,255,.16);box-shadow:0 0 14px rgba(95,227,255,.25) inset}
.resposta{max-height:14em;overflow-y:auto}
.perg{display:flex;gap:8px;align-items:center;border:1px solid var(--linha);border-radius:12px;padding:6px 8px;background:rgba(6,18,40,.7)}
.perg .pr{font:700 12px var(--mono);color:var(--ciano);padding:0 6px}
.perg input{flex:1;min-width:0;font:14px var(--sans);color:var(--gelo);background:transparent;border:0;outline:0;padding:10px 4px}
.perg button{font:600 13px var(--sans);color:var(--gelo);background:rgba(95,227,255,.12);border:1px solid var(--ciano);border-radius:10px;padding:9px 14px;cursor:pointer;min-height:40px}
.perg button:disabled{opacity:.5;cursor:wait}
.barra kbd{font:11px var(--mono);color:var(--mut);margin-left:6px}
body.foco .painel{opacity:.15}body.foco .painel:hover{opacity:.9}
#partida{position:fixed;inset:0;z-index:10;background:rgba(4,10,23,.35);display:flex;align-items:flex-end;justify-content:center;padding-bottom:14vh;transition:opacity .6s;pointer-events:none}
body.partindo .painel,body.partindo footer,body.partindo .contas,body.partindo header{opacity:0}
header,footer,.contas{transition:opacity .8s}
#partida.fim{opacity:0}
#partida pre{font:16px/1.9 var(--mono);text-shadow:0 0 12px #000;color:var(--ciano);margin:0;padding:0 20px;white-space:pre-wrap;max-width:100%}
.seg{display:inline-flex;border:1px solid var(--linha);border-radius:999px;overflow:hidden}
.seg button{font:600 11px var(--mono);letter-spacing:.14em;text-transform:uppercase;background:transparent;color:var(--mut);border:0;padding:6px 12px;cursor:pointer;min-height:32px}
.seg button[aria-pressed=true]{color:var(--bg);background:var(--ciano)}
.icbar{display:flex;justify-content:flex-end;margin:0 0 10px}
.oculto{display:none!important}
.ics{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:10px;padding:4px 2px 8px}
.ic{display:flex;flex-direction:column;align-items:center;gap:2px;padding:12px 6px 10px;border:1px solid var(--linha);border-radius:14px;background:rgba(95,227,255,.05);color:var(--gelo);cursor:pointer;font:inherit;--c:var(--ciano)}
.ic:hover{background:rgba(95,227,255,.12)}
.ic.erro{--c:var(--erro)}.ic.aviso{--c:var(--alerta)}.ic.semdados{--c:var(--mut)}.ic.rodando{--c:#fff}
.ic .gl{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;font-size:22px;color:var(--c);border:2px solid var(--c);box-shadow:0 0 14px var(--c),inset 0 0 10px rgba(95,227,255,.15);margin-bottom:4px}
.ic.erro .gl{animation:pisca 1.2s infinite}
.ic b{font:700 18px var(--mono)}.ic small{font-size:11px;color:var(--mut)}.ic i{font:600 11px var(--mono);font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:var(--c);margin-top:2px}
.gbox{margin:4px 0 14px}
.aneis{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px}
.g-anel{position:relative;text-align:center}
.g-anel svg{width:84px;height:84px;transform:rotate(-90deg)}
.cpus{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px 16px}
.cpus .cpu{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;color:var(--ciano)}
.cpus .cpu span{font:12px var(--mono);color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cpus .cpu b{font:600 13px var(--mono);color:var(--gelo)}.cpus .cpu b.al{color:var(--alerta)}.cpus .cpu b.cr{color:var(--erro)}
.cpus .spk{grid-column:1/3;width:100%;height:44px;display:block}
.cpus small{grid-column:1/-1}
.g-anel circle{fill:none;stroke-width:7}.g-anel .trilho{stroke:rgba(95,227,255,.12)}.g-anel .val{stroke-linecap:round;filter:drop-shadow(0 0 4px currentColor)}
.g-anel b{position:absolute;left:0;right:0;top:28px;font:700 16px var(--mono)}
.g-anel span{display:block;font-size:11px;color:var(--mut);margin-top:-2px}
.barras{display:grid;gap:5px}
.barras .bl{display:grid;grid-template-columns:72px minmax(0,1fr) 34px;gap:8px;align-items:center;font:12px var(--mono)}
.barras .bl span{color:var(--mut);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.barras .tr{height:10px;border-radius:6px;background:rgba(95,227,255,.1);overflow:hidden}
.barras .tr i{display:block;height:100%;background:linear-gradient(90deg,var(--ciano2),var(--ciano));box-shadow:0 0 8px var(--ciano)}
.barras .hj{background:linear-gradient(90deg,#fff,var(--ciano))!important}
.vg{display:grid;grid-template-columns:62px minmax(0,1fr);gap:8px;align-items:center;font:12px var(--mono);margin-bottom:6px}
.vg span{color:var(--mut)}.vg .bl{display:flex;gap:4px;flex-wrap:wrap}
.vg .bl i{width:18px;height:18px;border-radius:4px;border:1px solid var(--linha)}
.vg .bl i.on{background:var(--ciano);box-shadow:0 0 8px var(--ciano)}.vg .bl i.esp{border-color:var(--alerta);border-style:dashed}
.tl{position:relative;height:46px;margin:6px 4px 0;border-bottom:1px solid var(--linha)}
.tl .tk{position:absolute;bottom:-16px;font:10px var(--mono);color:var(--mut);transform:translateX(-50%)}
.tl .tk::before{content:"";position:absolute;left:50%;bottom:16px;height:6px;border-left:1px solid var(--linha)}
.tl .mk{position:absolute;bottom:-5px;width:10px;height:10px;border-radius:50%;background:var(--ciano);box-shadow:0 0 8px var(--ciano);transform:translateX(-50%)}
.tl .mk.al{bottom:10px;background:#fff}.tl .mk.al2{bottom:25px}
.tlleg{margin-top:22px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:2px 10px;font:11px var(--mono);color:var(--mut)}
.tlleg b{color:var(--gelo);font-weight:600}
.st{display:flex;gap:8px;flex-wrap:wrap}
.st i{width:16px;height:16px;border-radius:50%;background:var(--ciano);box-shadow:0 0 8px var(--ciano)}.st i.fora{background:var(--erro);box-shadow:0 0 10px var(--erro);animation:pisca 1.2s infinite}
.st small{font-size:11px;color:var(--mut);width:100%}
[data-det]{cursor:pointer}
.lista li[data-det]:hover{background:rgba(95,227,255,.06)}
.gbox[data-det]:hover,h3[data-det]:hover{filter:brightness(1.25)}
.folha{position:fixed;inset:0;z-index:20;background:rgba(2,6,15,.72);display:none;align-items:center;justify-content:center;padding:16px}
.folha.aberta{display:flex}
.folha .cx{width:min(760px,100%);max-height:88vh;overflow-y:auto;background:#06142c;border:1px solid var(--ciano);border-radius:14px;padding:18px 18px 14px;box-shadow:0 0 40px rgba(95,227,255,.25)}
.folha .cab{display:flex;align-items:center;gap:10px;margin-bottom:6px}
.folha h2{margin:0;font:700 14px var(--mono);letter-spacing:.22em;text-transform:uppercase;color:var(--ciano);flex:1}
.folha .fch{font:600 11px var(--mono);letter-spacing:.12em;text-transform:uppercase;background:transparent;color:var(--gelo);border:1px solid var(--linha);border-radius:8px;padding:6px 12px;cursor:pointer;min-height:34px}
.folha .exp{margin:4px 0 12px;font-size:14px;color:var(--gelo);border-left:2px solid var(--ciano);padding-left:10px}
.folha h4{margin:14px 0 6px;font:700 11px var(--mono);letter-spacing:.2em;text-transform:uppercase;color:var(--mut)}
.folha .ln{display:grid;grid-template-columns:minmax(120px,38%) minmax(0,1fr);gap:10px;padding:5px 0;border-bottom:1px solid rgba(95,227,255,.08);font-size:13px}
.folha .ln span{color:var(--mut)}.folha .ln b{font-weight:500;overflow-wrap:anywhere}
.folha .ln b.erro{color:var(--erro)}.folha .ln b.aviso{color:var(--alerta)}
.folha a{color:var(--ciano)}
.folha .dica{font-size:13px;color:var(--mut);margin-top:12px}
.conv{max-height:52vh;overflow-y:auto;border:1px solid var(--linha);border-radius:10px;padding:8px 10px;background:rgba(2,8,20,.6);margin-top:8px}
.msg{padding:6px 0;border-bottom:1px solid rgba(95,227,255,.06)}
.msg span{font:600 10px var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--mut)}
.msg p{margin:2px 0 0;font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}
.msg.voce span{color:var(--alerta)}.msg.voce p{color:#fff}
.msg.claude span{color:var(--ciano)}
.msg.ferramenta p,.msg.resultado p{font:12px var(--mono);color:var(--mut)}
.msg.resultado p{opacity:.7}
.folha .fch:disabled{opacity:.6;cursor:default}
.acoes{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0}
.folha .fch.quente{border-color:var(--alerta);color:var(--alerta)}
.tela{max-height:46vh;overflow:auto;background:#000;color:#d7e7f0;border:1px solid var(--linha);border-radius:10px;padding:10px;font:12px/1.35 var(--mono);white-space:pre;margin-top:8px}
.assumir textarea{width:100%;background:#020814;color:var(--gelo);border:1px solid var(--alerta);border-radius:10px;padding:10px;font:14px var(--sans);resize:vertical}
@media (max-width:980px){main{grid-template-columns:minmax(0,1fr)}.nucleo{order:-1;min-height:0}#cv{max-width:340px}.painel{max-height:none}.rolar{max-height:60vh}.relogio{font-size:18px}.app{padding:12px 16px 14px}
  footer{position:sticky;bottom:0;z-index:5;margin:0 -16px -14px;padding:10px 16px 12px;background:var(--bg);box-shadow:0 -18px 18px var(--bg)}
  .resposta{min-height:0;max-height:6.2em;overflow-y:auto;font-size:14px}.barra button{flex:1 1 40%;padding:9px 8px;font-size:13px}}
@media (prefers-reduced-motion:reduce){.ponto.erro,.ponto.rodando,.resposta .cursor{animation:none}}
`;

/** JS do cliente (exportado para o teste de sintaxe e de resumo). */
export const JARVIS_JS = String.raw`(function(){'use strict';
var $=function(id){return document.getElementById(id)};
var LS={get:function(k,d){try{var v=localStorage.getItem(k);return v===null?d:v}catch(e){return d}},set:function(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
var REDUZ=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
var NOME='Nei';
var D=null,falando=false,ondaAte=0,vozLigada=LS.get('jarvis.voz','1')==='1',marcas={},falados={},primeira=true,partiu=false;
try{marcas=JSON.parse(LS.get('jarvis.marcas','{}'))||{}}catch(e){marcas={}}
// Três marcas (Nei, 01/12): Visto = fica na lista, apagado, e para de cobrar; Depois = esconde por DEPOIS_H horas e volta;
// Feito = sai da lista e só volta se o erro surgir de novo. A marca é pela chave fixa do item e vale para a ocorrência
// atual: o servidor dá um desde novo quando o item some e reaparece, e aí a marca antiga deixa de valer.
var DEPOIS_H=3,verOcultos=false,DESDE={};
Object.keys(marcas).forEach(function(k){var v=marcas[k];if(!v||typeof v!=='object'||!v.m||(v.em&&Date.now()-v.em>30*86400e3))delete marcas[k]});
function salvarMarcas(){LS.set('jarvis.marcas',JSON.stringify(marcas))}
salvarMarcas();
function marcaValida(id){var m=marcas[id];if(!m)return null;var d=DESDE[id];if(d&&m.em&&m.em<d*1000){delete marcas[id];salvarMarcas();return null}
  if(m.m==='depois'&&!(m.ate>Date.now())){delete marcas[id];salvarMarcas();return null}return m}
function oculto(id){var m=marcaValida(id);return!!m&&(m.m==='feito'||m.m==='depois')}
function calado(id){return!!marcaValida(id)}
function semConsulta(t){return String(t).replace(/ \(consultado em [^)]*\)$/,'')}
function idAlerta(a){return a.chave||idDe(semConsulta(a.texto))}
// Alerta marcado (Visto, Depois ou Feito) não pinta quadro, contagem nem o círculo de vermelho (Nei, 14/11): o painel só cobra o que ainda está aberto.
function alertasAbertos(){return(D&&D.alertas||[]).filter(function(a){var id=idAlerta(a);if(a.desde)DESDE[id]=a.desde;return!calado(id)})}
function rotMarca(m){return!m?'não':m.m==='visto'?'Visto':m.m==='feito'?'Feito — volta se o erro surgir de novo':'Depois — volta às '+new Date(m.ate).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})}
// Aviso do sistema (notificação do navegador) para o que precisa de você: pergunta de sessão, OK do inemaccbot, erro.
var AV={ligado:LS.get('jarvis.avisos','0')==='1',avisados:{}};
function avisoPode(){return'Notification'in window&&Notification.permission==='granted'&&AV.ligado}
function urgente(x){return x.tipo==='pergunta'||x.tipo==='ok'||x.nivel==='erro'}
function avisarNovos(lista,primeiraVez){lista.forEach(function(x){if(AV.avisados[x.id])return;AV.avisados[x.id]=1;if(primeiraVez||!urgente(x)||calado(x.id)||!avisoPode())return;
  try{var nt=new Notification(x.tipo==='pergunta'?'Sessão pedindo sua resposta':x.tipo==='ok'?'Esperando seu OK':'Erro no painel',{body:x.texto,tag:x.id,requireInteraction:x.tipo==='pergunta'});nt.onclick=function(){window.focus();nt.close()}}catch(e){}})}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function n(v,c){return v==null||isNaN(v)?'–':Number(v).toLocaleString('pt-BR',{maximumFractionDigits:c==null?1:c})}
function hm(t){return t?new Date(t*1000).toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'–'}
function ha(t){if(!t)return'ainda não rodou';var s=Date.now()/1000-t;if(s<0)return'agora';if(s<90)return'há 1 min';if(s<3600)return'há '+Math.round(s/60)+' min';if(s<86400)return'há '+Math.round(s/3600)+' h';return'há '+Math.round(s/86400)+' d'}
function plural(q,um,varios){return q+' '+(q===1?um:varios)}
function idDe(s){s=String(s);var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))>>>0;return'i'+h.toString(36)}
var NOMES={maquina:'Máquina',v3:'Bot v3',inemaccbot:'inemaccbot',v2:'Bot v2',producao:'Produção',publicacao:'Publicação',creditos:'Claude e Codex',sites:'Sites',vagas:'Vagas',radar:'Radar Viral',escada:'Minha escada',tendencias:'Tendências de rede',pay:'Pay e bancos',inemapro:'INEMA.PRO',portal:'Portal',terminais:'Terminais',vps:'VPS',apis:'Outras APIs'};
var ROT={ok:'ok',erro:'erro',aviso:'atenção',semdados:'sem dados',rodando:'rodando'};
function estadoGrupo(nome,g,al){if(!g||!g.ok)return'semdados';var e=al.filter(function(a){return a.grupo===nome&&a.quadro!==false});if(e.some(function(a){return a.nivel==='erro'}))return'erro';if(e.length)return'aviso';return'ok'}
// Uma frase curta por sistema, a partir dos dados de cada grupo.
var FRASE={
  inemapro:function(d){var a=(d.acessos_7d||{}).pessoas,e=(d.rotinas||[]).filter(function(r){return r.estado==='erro'});return e.length?e[0].nome+' falhou':(a==null?'sem leitura':a+' pessoas logadas em 7 dias')},
  portal:function(d){var v=(d.visitas_24h||{}).visitas;return v==null?'sem leitura':v+' visitas em 24 h'},
  pay:function(d){var rs=d.robos||[],e=rs.filter(function(r){return r.estado!=='ok'});return d.parado?'monitor parado':e.length?e[0].nome+': '+(e[0].motivo||e[0].estado):rs.length+' robô(s) funcionando'},
  tendencias:function(d){return !d.videos?'sem coleta ainda':d.videos+' vídeos · em alta: '+(d.assuntos||[]).slice(0,3).map(function(t){return t.termo}).join(', ')},
  escada:function(d){return d.parcela_ia==null?'sem relatório ainda':'IA conduz '+n(d.parcela_ia,0)+'%'+(d.variacao?' ('+(d.variacao>0?'+':'')+n(d.variacao)+' p.p.)':'')+(d.missao?' · missão: '+d.missao.titulo:'')},
  vps:function(d){var vs=d.vps||[],ok=vs.filter(function(x){return x.medida&&x.medida.ok}),fora=vs.filter(function(x){return x.medida&&!x.medida.ok}),mx=0;ok.forEach(function(x){mx=Math.max(mx,x.medida.disco_pct||0)});if(!vs.some(function(x){return x.medida}))return'medindo as '+vs.length+' VPS…';return ok.length+' de '+vs.length+' VPS respondendo'+(fora.length?' · sem resposta: '+fora.map(function(x){return x.id.toUpperCase()}).join(', '):'')+' · disco mais cheio '+n(mx,0)+'%'},
  apis:function(d){var hh=d.hoje||[],c=hh.reduce(function(s,x){return s+x.chamadas},0),u=hh.reduce(function(s,x){return s+x.usd},0);return plural(c,'chamada','chamadas')+' de API hoje, US$ '+u.toFixed(2)+(d.avisos&&d.avisos.length?' · '+plural(d.avisos.length,'aviso de login','avisos de login'):'')},
  v3:function(d){var b=d.bot;if(!b)return'serviço '+d.servico+' · sem leitura do banco';return(d.servico==='active'?'ativo':'serviço '+d.servico)+' · '+b.jobs.rodando+' rodando, '+b.jobs.na_fila+' na fila · '+b.jobs.criados_hoje+' jobs hoje · '+plural((b.falhas_24h||[]).length,'falha','falhas')+' em 24 h'},
  inemaccbot:function(d){var b=d.bot;if(!b)return'serviço '+d.servico+' · sem leitura do banco';return(d.servico==='active'?'ativo':'serviço '+d.servico)+' · '+plural(b.fluxos_abertos.length,'fluxo aberto','fluxos abertos')+(b.aguardando_ok.length?' · '+b.aguardando_ok.length+' esperando seu OK':'')+' · '+plural((b.falhas_24h||[]).length,'falha','falhas')+' em 24 h'},
  v2:function(d){var b=d.bot;if(!b)return'serviço '+d.servico+' · sem leitura do banco';return(d.servico==='active'?'ativo':'serviço '+d.servico)+' · '+(b.msgs_24h?plural(b.msgs_24h,'mensagem','mensagens')+' em 24 h':'sem conversa'+(b.ultima_msg?' há '+Math.round((Date.now()/1000-b.ultima_msg)/86400)+' dias':''))},
  radar:function(d){var l=(d.fila||[]).filter(function(i){return i.estado==='liberado'});return plural(d.hoje||0,'publicado','publicados')+' hoje no '+(d.canal||'lives24')+' · '+((d.fila||[]).length+(d.no_x3||0))+' na fila'+(l.length?' · próximo: '+l[0].nome+' às '+hm(d.proxima):'')},
  maquina:function(d){var m=d.memoria||{},k=d.disco||{},o=d.gpu_oom||{};return n(m.disponivel_gb,0)+' GB livres · disco '+n(k.usado_pct,0)+'%'+tpCurta()+' · falhas de memória da GPU 24 h: '+n(o.ultimas_24h,0)},
  bots:function(d){var v=(d.v3&&d.v3.jobs)||{},f=((d.v3&&d.v3.falhas_24h)||[]).length,s=d.servicos||{},caidos=Object.keys(s).filter(function(k){return s[k]!=='active'});
    return'v3: '+n(v.rodando,0)+' rodando, '+n(v.na_fila,0)+' na fila, '+plural(f,'falha','falhas')+' em 24 h'+(caidos.length?' · parado: '+caidos.join(', '):'')},
  producao:function(d){var h=d.hoje||[],p=(d.presas||[]).length,f=(d.falhas||[]).length,prox=(d.timers||[]).filter(function(t){return t.proxima}).sort(function(a,b){return a.proxima-b.proxima}).filter(function(t){return!/watchdog|vigia|ocioso|continua|-producao$/.test(t.unidade)})[0];
    return plural(h.length,'rodada','rodadas')+' hoje · '+p+' presas · '+f+' falhas'+(prox?' · próxima: '+prox.unidade+' às '+hm(prox.proxima):'')},
  publicacao:function(d){var s=d.semana_por_canal||{},t=0;Object.keys(s).forEach(function(k){t+=s[k]});return plural(d.hoje||0,'vídeo','vídeos')+' hoje · '+t+' na semana'},
  creditos:function(d){if(d.contas&&d.contas.length)return d.contas.map(function(k){if(k.parada)return k.servico+' '+k.conta+(k.servico==='Claude'?' sem leitura de cota':' parada');var l=k.servico==='Claude'?(k.limites.filter(function(z){return/todos/.test(z.nome)})[0]||k.limites[0]):k.limites[0];var c5=cinco(k);return l?k.servico+' '+k.conta+' '+n(l.pct,0)+'%'+(l.dias==null?'':' ('+(l.dias===0?'hoje':l.dias+' d')+')')+(c5&&c5!==l?' · 5 h '+n(c5.pct,0)+'%':''):''}).filter(Boolean).join(' · ');var c=(d.claude&&d.claude.limites)||[],x=d.codex||{};return c.filter(function(l){return/todos/.test(l.nome)}).map(function(l){return String(l.nome).replace(/^Semana \(todos\)$/,'Claude semana').replace(/^Semana · /,'')+' '+n(l.pct,0)+'%'}).join(' · ')+(x.pct!=null?' · Codex '+n(x.pct,0)+'%':'')},
  sites:function(d){if(d.desligado)return'checagem desligada';var s=d.sites||[];if(!s.length)return d.checando?'checando agora…':'sem leitura ainda';var ok=s.filter(function(x){return x.ok}).length,ruins=s.filter(function(x){return!x.ok}).map(function(x){return String(x.url).replace(/^https?:\/\//,'')});return ok+' de '+s.length+' no ar'+(ruins.length?' · fora: '+ruins.join(', '):'')},
  vagas:function(d){return(d.classes||[]).filter(function(c){return c.ocupadas||c.esperando||c.classe==='gpu'||c.classe==='render'}).map(function(c){return c.classe+' '+c.ocupadas+'/'+c.vagas+(c.dono?' ('+c.dono+')':'')+(c.esperando?' +'+c.esperando+' esperando':'')}).join(' · ')},
  terminais:function(d){var v=d.vivos||[],f=v.filter(function(t){return t.origem&&t.origem.tipo==='fisica'}).length;return plural(v.length,'sessão viva','sessões vivas')+': '+f+' sua'+(f===1?'':'s')+' · '+(v.length-f)+' de agente'+(v.length-f===1?'':'s')+' · '+plural((d.interrompidos||[]).length,'interrompida','interrompidas')}
};
function sistemas(){var al=alertasAbertos();return Object.keys(NOMES).map(function(nome){var g=D.grupos[nome],st=estadoGrupo(nome,g,al),fr;
  try{fr=g&&g.ok?FRASE[nome](g.dados||{}):(g&&g.erro)||'fonte ausente'}catch(e){fr='não consegui ler: '+e.message}
  if(st==='ok'&&nome==='vagas'&&g&&g.dados&&(g.dados.classes||[]).some(function(c){return c.ocupadas}))st='rodando';
  if(st==='ok'&&((nome==='x3'&&!((g.dados||{}).canais||[]).length)||(nome==='metricool'&&!((g.dados||{}).marcas||[]).length&&!((g.dados||{}).sem_marca||[]).length)))st='semdados';
  if(st==='ok'&&(nome==='x4v'||nome==='x4'))st=estadoX4(nome,g.dados||{});
  if(st==='ok'&&nome==='temperatura')st=(g.dados||{}).estado||'semdados';
  return{nome:nome,estado:st,frase:fr}})}
function esperando(){var it=(D.grupos.esperando&&D.grupos.esperando.ok&&D.grupos.esperando.dados.itens)||[],vistos={},out=[];
  it.concat(D.alertas||[]).forEach(function(x){var k=idAlerta(x);if(vistos[k])return;vistos[k]=1;if(x.desde)DESDE[k]=x.desde;out.push({id:k,texto:x.texto,nivel:x.nivel||'info',tipo:x.tipo||'alerta',desde:x.desde})});
  var ordem={erro:0,aviso:1,info:2};out.sort(function(a,b){return(ordem[a.nivel]-ordem[b.nivel])});return out}
function contagem(){var al=alertasAbertos(),er=al.filter(function(a){return a.nivel==='erro'}).length,pub=(D.grupos.publicacao&&D.grupos.publicacao.dados&&D.grupos.publicacao.dados.hoje)||0;
  var v=(D.grupos.vagas&&D.grupos.vagas.dados&&D.grupos.vagas.dados.classes)||[],oc=0;v.forEach(function(c){oc+=c.ocupadas||0});
  var sis=sistemas();return{erros:er,avisos:al.length-er,publicados:pub,ocupadas:oc,ok:sis.filter(function(s){return s.estado==='ok'||s.estado==='rodando'}).length,total:sis.length,abertos:esperando().filter(function(x){return!calado(x.id)}).length}}
// ---------- modos visuais (lista / ícones / gráficos) ----------
var MODO=LS.get('jarvis.modo','lista');if(['lista','icones','graficos'].indexOf(MODO)<0)MODO='lista';
var GLIFO={maquina:'⚙',bots:'◉',v3:'◉',inemaccbot:'◎',v2:'○',producao:'▶',publicacao:'▲',creditos:'◔',sites:'◎',vagas:'▦',radar:'◈',escada:'⟰',tendencias:'↗',pay:'$',inemapro:'◆',portal:'◇',terminais:'▭',vps:'▣',apis:'⌁'};
function dg(nome){var g=D.grupos[nome];return g&&g.ok&&g.dados?g.dados:null}
function numero(nome){var d=dg(nome);if(!d)return['–','sem dados'];
  if(nome==='maquina')return[n(d.memoria&&d.memoria.disponivel_gb,0)+' GB','memória livre'];
  if(nome==='v3'){var b3=d.bot||{jobs:{}};return[n(b3.jobs.rodando,0)+' · '+n(b3.jobs.na_fila,0),'rodando · fila']}
  if(nome==='inemaccbot'){var ba=d.bot||{fluxos_abertos:[]};return[String(ba.fluxos_abertos.length),'fluxos abertos']}
  if(nome==='v2'){var b2=d.bot||{};return[String(b2.msgs_24h||0),'mensagens 24 h']}
  if(nome==='bots'){var j=(d.v3&&d.v3.jobs)||{};return[n(j.rodando,0)+' · '+n(j.na_fila,0),'rodando · fila']}
  if(nome==='producao')return[String((d.hoje||[]).length),'rodadas hoje'];
  if(nome==='publicacao')return[String(d.hoje||0),'vídeos hoje'];
  if(nome==='creditos'&&d.contas&&d.contas.length){var pr=d.contas.map(function(k){var l=k.servico==='Claude'?(k.limites.filter(function(z){return/todos/.test(z.nome)})[0]||k.limites[0]):k.limites[0];return{k:k,l:l}}).filter(function(x){return x.l}),mx=pr.reduce(function(a,b){return b.l.pct>a.l.pct?b:a},pr[0]);return mx?[n(mx.l.pct,0)+'%'+(mx.l.dias!=null?' · '+(mx.l.dias===0?'hoje':mx.l.dias+' d'):''),'mais usada: '+mx.k.servico+' '+mx.k.conta]:['–','Claude · Codex']}
  if(nome==='creditos'){var cl=((d.claude&&d.claude.limites)||[]).filter(function(l){return/todos/.test(l.nome)})[0];return[(cl?n(cl.pct,0):'–')+'% · '+(d.codex&&d.codex.pct!=null?n(d.codex.pct,0):'–')+'%','Claude · Codex']}
  if(nome==='sites'){var s=d.sites||[];return[s.length?s.filter(function(x){return x.ok}).length+'/'+s.length:'…','no ar']}
  if(nome==='vagas'){var o=0,t=0;(d.classes||[]).forEach(function(c){if(c.classe==='gpu'||c.classe==='render'){o+=c.ocupadas||0;t+=c.vagas||0}});return[o+'/'+t,'gpu + render']}
  if(nome==='radar')return[String(d.hoje||0),'radar hoje'];
  if(nome==='tendencias')return[String(d.videos||0),'vídeos no YouTube'];
  if(nome==='escada')return[d.parcela_ia==null?'–':n(d.parcela_ia,0)+'%','IA conduz'];
  if(nome==='vps'){var vs=d.vps||[];return[vs.filter(function(x){return x.medida&&x.medida.ok}).length+'/'+vs.length,'VPS no ar']}
  if(nome==='apis'){var hh=d.hoje||[];return[String(hh.reduce(function(s,x){return s+x.chamadas},0)),'chamadas hoje']}
  if(nome==='terminais'){var vv=d.vivos||[],ff=vv.filter(function(t){return t.origem&&t.origem.tipo==='fisica'}).length;return[ff+' · '+(vv.length-ff),'você · agentes']}return['–','']}
function sesJ(){var td=dg('terminais')||{};return td.vivos||[]}
function projS(t){return(t.retrato&&t.retrato.ativo)||t.projeto||'?'}
function emoS(t){var o=t.origem||{};return o.tipo==='fisica'?'👤':o.tipo==='agente'?'🤖':'·'}
function atS(t){var r=t.retrato||{},x=t.transcript||{};return x.ultima_atividade||r.em||t.inicio}
function subS(t){var r=t.retrato||{},x=t.transcript||{};return String(t.cwd||'').replace(/^\/home\/[^\/]+\//,'~/')+' · '+(r.modelo||x.modelo||'modelo ?')+(r.esforco?'/'+r.esforco:'')+' · ativo '+ha(atS(t))}
// Cotas no modo Ícones (Nei, 21/11: "claude nei, claude inematds, codex inematds e ter em cada um a cota e o dia").
// Limite da janela de 5 h da conta (Claude "5 horas", Codex Plus "Janela de 5 h"); Codex Business não tem.
function est(k){return k.padrao?' ★':''}// ★ = conta padrão da plataforma (claude-conta/codex-conta), Nei 09/12/2026
function cinco(k){return(k.limites||[]).filter(function(z){return/^5 horas|^Janela de 5 h/.test(z.nome)})[0]||null}
function icCotas(s){var d=dg('creditos');if(!d||!d.contas||!d.contas.length)return null;
  var pri=function(k){return k.servico==='Claude'?(k.limites.filter(function(z){return/todos/.test(z.nome)})[0]||k.limites[0]):k.limites[0]};
  var dd=function(l){return l.dias==null?(l.reset_em?'zera '+hm(l.reset_em):'sem data'):l.dias===0?'zera hoje '+hm(l.reset_em):l.dias===1?'zera em 1 dia':'zera em '+l.dias+' dias'};
  var cor=function(p){return p>=90?'erro':p>=75?'aviso':'ok'};
  var h=d.contas.map(function(k){var l=pri(k);if(!l)return'<button type="button" class="ic aviso" data-det="sis:creditos" title="'+esc(k.servico+' '+k.conta+est(k)+' · sem leitura de cota')+'"><span class="gl" aria-hidden="true">◔</span><b>?</b><small>sem leitura de cota</small><i>'+esc(k.servico+' '+k.conta+est(k))+'</i></button>';var c5=cinco(k),pc=Math.max(l.pct,c5&&c5!==l?c5.pct:0);
    return'<button type="button" class="ic '+cor(pc)+'" data-det="sis:creditos" title="'+esc(k.servico+' '+k.conta+est(k)+(k.padrao?' (padrão)':'')+' · '+l.nome+(c5&&c5!==l?' · 5 horas '+c5.pct+'%':''))+'"><span class="gl" aria-hidden="true">◔</span><b>'+esc(n(l.pct,0)+'%')+'</b><small>'+esc((c5&&c5!==l?'5 h '+n(c5.pct,0)+'% · ':'')+dd(l))+'</small><i>'+esc(k.servico+' '+k.conta+est(k))+'</i></button>'}).join('');
  return h||null}
function icones(){return barraOrdemIcones()+'<div class="ics">'+ordenarIcones(sistemas().map(function(s){if(s.nome==='creditos'){var cc=icCotas(s);if(cc)return cc}if(s.nome==='maquina')return icMaquina(s);if(s.nome==='temperatura')return'';var v=numero(s.nome);return'<button type="button" class="ic '+s.estado+'" data-det="sis:'+s.nome+'" title="'+esc(s.frase)+'"><span class="gl" aria-hidden="true">'+GLIFO[s.nome]+'</span><b>'+esc(v[0])+'</b><small>'+esc(v[1])+'</small><i>'+esc(NOMES[s.nome])+'</i></button>'}))+'</div>'+(sesJ().length?'<h3>Sessões do Claude</h3><div class="ics">'+sesJ().map(function(t){var r=t.retrato||{};return'<button type="button" class="ic" data-det="term:'+esc(t.session_id)+'" title="'+esc(subS(t))+'"><span class="gl" aria-hidden="true">'+emoS(t)+'</span><b>'+esc(projS(t))+'</b><small>'+esc((r.modelo||'?')+(r.ctx_pct!=null?' · '+r.ctx_pct+'%':''))+'</small><i>'+esc(ha(atS(t)))+'</i></button>'}).join('')+'</div>':'')}
function anel(pct,rot,gr,centro,cor){var p=Math.max(0,Math.min(100,Number(pct)||0)),C=2*Math.PI*34,txt=centro!=null?centro:n(pct,0)+'%';cor=cor||(p>=90?'#ff5d6c':p>=75?'#ffb020':'#5fe3ff');
  return'<div class="g-anel" data-det="sis:'+gr+'" tabindex="0" title="'+esc(rot)+' '+esc(txt)+'"><svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="34" class="trilho"></circle><circle cx="42" cy="42" r="34" class="val" style="color:'+cor+';stroke:'+cor+';stroke-dasharray:'+(C*p/100).toFixed(1)+' '+C.toFixed(1)+'"></circle></svg><b>'+esc(txt)+'</b><span>'+esc(rot)+'</span></div>'}
// Dias até a cota zerar: anel cheio = 7 dias (semana inteira pela frente).
function anelDias(dias,rot){return anel(dias==null?0:100*Math.min(7,dias)/7,rot,'creditos',dias==null?'–':dias===0?'hoje':dias+' d','#a98bff')}
function sparkCpu(hist,agora){var W=240,H=44,ini=agora-86400,pts=(hist||[]).filter(function(p){return p[0]>=ini});if(pts.length<2)return'<svg class="spk" viewBox="0 0 '+W+' '+H+'" aria-hidden="true"><line x1="0" y1="'+(H-1)+'" x2="'+W+'" y2="'+(H-1)+'" stroke="currentColor" stroke-opacity=".25"/></svg>';
  var xy=pts.map(function(p){return(W*(p[0]-ini)/86400).toFixed(1)+','+(H-2-(H-4)*Math.min(100,p[1])/100).toFixed(1)}).join(' ');
  return'<svg class="spk" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="'+(H-2-(H-4)*.8).toFixed(1)+'" x2="'+W+'" y2="'+(H-2-(H-4)*.8).toFixed(1)+'" stroke="#ffb020" stroke-opacity=".35" stroke-dasharray="3 3"/><polyline points="'+xy+'" fill="none" stroke="currentColor" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>'}
function graficos(){var h='',m=dg('maquina'),cr=dg('creditos'),pb=dg('publicacao'),vg=dg('vagas'),pr=dg('producao'),st=dg('sites'),an=[];
  if(m){var me=m.memoria||{};if(me.total_gb)an.push(anel(100*(1-(me.disponivel_gb||0)/me.total_gb),'memória usada','maquina'));if(m.disco)an.push(anel(m.disco.usado_pct,'disco','maquina'));an.push(tpAnel());if(m.carga&&m.carga.nucleos)an.push(anel(100*m.carga.m5/m.carga.nucleos,'carga 5 min','maquina'))}
  var acota=[],adias=[],a5=[];
  if(cr&&cr.contas&&cr.contas.length){cr.contas.forEach(function(c){if(!c.limites.length)acota.push(anel(0,c.servico+' '+c.conta+est(c)+' · sem leitura','creditos','?','#ffb020'));var c5=cinco(c);if(c5)a5.push(anel(c5.pct,c.servico+' '+c.conta+est(c)+(c5.reset_em?' · zera '+hm(c5.reset_em):''),'creditos'));c.limites.forEach(function(l){if(l===c5)return;if(c.servico==='Claude'&&!/todos/.test(l.nome))return;var rot=c.servico+' '+c.conta+est(c);acota.push(anel(l.pct,rot,'creditos'));adias.push(anelDias(l.dias,rot))})})}
  else if(cr){((cr.claude&&cr.claude.limites)||[]).forEach(function(l){an.push(anel(l.pct,String(l.nome).replace(/^Semana \(todos\)$/,'Claude semana').replace(/^Semana · /,''),'creditos'))});if(cr.codex&&cr.codex.pct!=null)an.push(anel(cr.codex.pct,'Codex','creditos'))}
  if(an.length)h+='<h3>'+(acota.length?'Máquina':'Máquina e limites')+'</h3><div class="gbox aneis">'+an.join('')+'</div>';
  if(a5.length||acota.length)h+='<p class="nota">★ = conta padrão</p>';
  if(a5.length)h+='<h3>Cota das 5 horas</h3><div class="gbox aneis">'+a5.join('')+'</div>';
  if(acota.length)h+='<h3>Cota usada (semana)</h3><div class="gbox aneis">'+acota.join('')+'</div><h3>Dias para zerar</h3><div class="gbox aneis">'+adias.join('')+'</div>';
  if(pb){var sc=pb.semana_por_canal||{},hj=pb.hoje_por_canal||{},ks=Object.keys(sc).sort(function(a,b){return sc[b]-sc[a]}),mx=ks.length?sc[ks[0]]:1;
    h+='<h3>Publicação na semana</h3><div class="gbox barras" data-det="sis:publicacao" tabindex="0">'+(ks.map(function(k){return'<div class="bl"><span>'+esc(k)+'</span><span class="tr"><i class="'+(hj[k]?'hj':'')+'" style="width:'+Math.max(3,100*sc[k]/mx).toFixed(0)+'%"></i></span><b>'+sc[k]+'</b></div>'}).join('')||'<small>nada na semana</small>')+'</div>'}
  if(vg){h+='<h3>Vagas</h3><div class="gbox" data-det="sis:vagas" tabindex="0">'+(vg.classes||[]).map(function(c){var b='';for(var i=0;i<c.vagas;i++)b+='<i class="'+(i<c.ocupadas?'on':'')+'" title="'+esc(i<c.ocupadas&&c.dono?c.dono:'livre')+'"></i>';for(var k=0;k<(c.esperando||0);k++)b+='<i class="esp" title="esperando"></i>';
    return'<div class="vg"><span>'+esc(c.classe)+'</span><span class="bl">'+b+'</span></div>'}).join('')+'</div>'}
  if(pr){var ag=Date.now()/1000,J=12*3600,ev=(pr.timers||[]).filter(function(t){return t.proxima&&t.proxima>=ag&&t.proxima<=ag+J&&!/watchdog|vigia|ocioso|^continua$|-producao$|^lembretes$/.test(t.unidade)}).sort(function(a,b){return a.proxima-b.proxima}),tl='',ult={};
    for(var q=0;q<=6;q++){var tt=ag+q*J/6;tl+='<span class="tk" style="left:'+(q*100/6).toFixed(1)+'%">'+hm(tt)+'</span>'}
    ev.forEach(function(t,i){var x=(100*(t.proxima-ag)/J),lin=0;for(var z=0;z<3;z++){if(ult[z]==null||x-ult[z]>3){lin=z;break}lin=z}ult[lin]=x;tl+='<span class="mk'+(lin===1?' al':lin===2?' al al2':'')+'" style="left:'+x.toFixed(1)+'%" title="'+esc(t.unidade)+' às '+hm(t.proxima)+'"></span>'});
    h+='<h3>Próximas 12 horas</h3><div class="gbox" data-det="sis:producao" tabindex="0"><div class="tl">'+tl+'</div><div class="tlleg">'+(ev.slice(0,10).map(function(t){return'<span><b>'+hm(t.proxima)+'</b> '+esc(t.unidade)+'</span>'}).join('')||'<span>nenhum timer nas próximas 12 h</span>')+'</div></div>'}
  if(st&&(st.sites||[]).length){var fora=st.sites.filter(function(s){return!s.ok});h+='<h3>Sites</h3><div class="gbox st" data-det="sis:sites" tabindex="0">'+st.sites.map(function(s){return'<i class="'+(s.ok?'':'fora')+'" title="'+esc(String(s.url).replace(/^https?:\/\//,''))+(s.ok?' · '+s.ms+' ms':' · '+(s.erro||'fora'))+'"></i>'}).join('')+'<small>'+(fora.length?'fora: '+esc(fora.map(function(s){return String(s.url).replace(/^https?:\/\//,'')}).join(', ')):st.sites.length+' no ar')+'</small></div>'}
  // VPS, bots, APIs e radar também nos gráficos (Nei, 11/11: "vps e outros card tem aparecer nos gráficos do jarvis").
  var vp=dg('vps');if(vp&&(vp.vps||[]).length){var barV=function(rot,campo){return'<div class="gbox barras" data-det="sis:vps" tabindex="0"><small>'+rot+'</small>'+vp.vps.map(function(x){var m=x.medida,v=!m||!m.ok?null:campo==='disco'?m.disco_pct:(m.ram_total_mb?Math.round(100*m.ram_mb/m.ram_total_mb):null);
      return'<div class="bl" title="'+esc(x.id.toUpperCase()+' · '+x.nome+(m&&!m.ok?' · sem resposta':''))+'"><span>'+esc(x.id.toUpperCase()+' '+x.nome)+'</span><span class="tr"><i style="width:'+Math.max(2,v||0)+'%;'+(v==null?'background:#ff5d6c':v>=90?'background:#ff5d6c':v>=75?'background:#ffb020':'')+'"></i></span><b>'+(v!=null?v+'%':(m?'fora':'…'))+'</b></div>'}).join('')+'</div>'};
    h+='<h3>VPS · disco e memória</h3>'+barV('disco usado','disco')+barV('memória usada','ram');
    var ag2=Date.now()/1000;h+='<h3>VPS · CPU nas últimas 24 h</h3><div class="gbox cpus" data-det="sis:vps" tabindex="0">'+vp.vps.map(function(x){var m=x.medida,c=m&&m.ok&&m.cpu_pct!=null?m.cpu_pct:null;
      return'<div class="cpu" title="'+esc(x.id.toUpperCase()+' · '+x.nome)+'"><span>'+esc(x.id.toUpperCase()+' '+x.nome)+'</span><b class="'+(c>=90?'cr':c>=75?'al':'')+'">'+(c!=null?c+'%':(m&&!m.ok?'fora':'…'))+'</b>'+sparkCpu(x.cpu_hist,ag2)+'</div>'}).join('')+'<small>linha tracejada = 80 % · ponto a cada 10 min</small></div>'}
  var bl=['v3','inemaccbot','v2'].filter(function(b){return dg(b)});if(bl.length){var al=alertasAbertos();
    h+='<h3>Bots</h3><div class="gbox"><div class="tlleg">'+bl.map(function(b){var g=D.grupos[b],st=estadoGrupo(b,g,al),fr='';try{fr=FRASE[b](g.dados||{})}catch(e){fr='–'}
      return'<span data-det="sis:'+b+'" tabindex="0" style="cursor:pointer"><b class="'+(st==='erro'?'er':st==='aviso'?'al':'')+'">'+esc(NOMES[b])+'</b> '+esc(fr)+'</span>'}).join('')+'</div></div>'}
  var ap=dg('apis');if(ap){var hh=ap.hoje||[],mxa=hh.reduce(function(m,x){return Math.max(m,x.chamadas)},1),lib=(ap.apis||[]).filter(function(a){return a.situacao==='liberada'}).length;
    h+='<h3>Outras APIs · chamadas hoje</h3><div class="gbox barras" data-det="sis:apis" tabindex="0">'+(hh.map(function(x){return'<div class="bl"><span>'+esc(x.provedor)+'</span><span class="tr"><i style="width:'+Math.max(3,100*x.chamadas/mxa).toFixed(0)+'%"></i></span><b>'+x.chamadas+'</b></div>'}).join('')||'<small>nenhuma chamada hoje</small>')
      +'<small>'+lib+' de '+(ap.apis||[]).length+' APIs liberadas'+((ap.avisos||[]).length?' · '+(ap.avisos||[]).length+' aviso(s) de login':'')+'</small></div>'}
  var rd=dg('radar');if(rd){var frr='';try{frr=FRASE.radar(rd)}catch(e){}h+='<h3>Radar Viral</h3><div class="gbox" data-det="sis:radar" tabindex="0"><div class="tlleg"><span>'+esc(frr)+'</span></div></div>'}
  var ss=sesJ();if(ss.length)h+='<h3>Sessões do Claude · contexto até compactar</h3><div class="gbox barras">'+ss.map(function(t){var c=(t.retrato||{}).ctx_pct;return'<div class="bl" data-det="term:'+esc(t.session_id)+'" title="'+esc(subS(t))+'"><span>'+emoS(t)+' '+esc(projS(t))+'</span><span class="tr"><i style="width:'+Math.max(2,c||0)+'%;'+(c>=85?'background:#ff5d6c':c>=70?'background:#ffb020':'')+'"></i></span><b>'+(c!=null?c+'%':'–')+'</b></div>'}).join('')+'</div>';
  return h||'<p class="sub">sem dados para desenhar</p>'}
function marcarModo(){document.querySelectorAll('[data-modo]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.modo===MODO))})}
function trocarModo(m){MODO=m;LS.set('jarvis.modo',m);marcarModo();desenhar()}
document.querySelectorAll('[data-modo]').forEach(function(b){b.addEventListener('click',function(){trocarModo(b.dataset.modo)})});
marcarModo();
// ---------- detalhe (clique em qualquer item) ----------
var EXPLICA={
  inemapro:'INEMA.PRO: o que fizemos (git), rotinas do cron, quem entra logado e uso de IA da curadoria, lidos 1 vez por dia.',
  portal:'Portal inema.club: visitas, busca, eventos e chat, lidos 1 vez por dia.',
  pay:'Robôs de pagamento (PIX do Nubank e aviso de renovação na VPS1, Asaas) vigiados a cada 10 min: falha vira alerta aqui e aviso no v3.',
  tendencias:'Monitor diário (07:15) dos vídeos e assuntos que mais crescem no YouTube nos seus nichos; o painel completo abre em /bombando/.',
  escada:'Mede pelos seus logs do Claude Code e do Codex quanto do seu trabalho a IA já conduz (AL4+AL5), comparado com a Anthropic; o relatório roda 1x por dia.',
  radar:'O Radar Viral: finanças, saúde, direito, contábil e futebol publicam no lives24 por uma fila única, 1 vídeo por hora. Contábil só sai a partir das 12 h e futebol a partir das 14 h; o que fica mais de 24 h na fila é esquecido. Segurar um vídeo: criar SEGURAR na pasta da edição.',
  maquina:'A saúde do computador (spark-922b): quanta memória sobra, quanto do disco está cheio, a carga dos processadores e quantas vezes a placa de vídeo falhou ao pedir memória (a GPU usa a mesma RAM do sistema). Se a GPU fica sem memória, render e voz local falham.',
  bots:'Os robôs de atendimento: o v3 (este bot, que recebe seus pedidos no Telegram) e o inemaccbot (que executa vídeos e fluxos). Mostra o que está rodando, o que está na fila e o que falhou nas últimas 24 h.',
  producao:'As rodadas automáticas de vídeo (finviral, saudeviral, clima…): quantas rodaram hoje, se alguma travou ("presa") ou falhou, as esperas longas (HeyGen) e a agenda dos próximos timers.',
  publicacao:'O que foi publicado no YouTube, pelo x3 (na VPS6) e pelo envio direto: quantos vídeos hoje, quantos por canal na semana e os últimos, com link.',
  creditos:'Quanto já foi usado do limite da semana e da janela de 5 horas da assinatura: Claude (e o do Fable) e Codex, e quando zera. Os avisos de login estão em Outras APIs.',
  sites:'Os sites do ecossistema (inema.club, inema.pro…): se responderam e em quanto tempo. É checado a cada 5 min enquanto o painel está aberto.',
  vagas:'As vagas da máquina: quantos trabalhos pesados podem rodar ao mesmo tempo em cada classe (GPU, render, estúdio, Claude, Codex), quem está ocupando e quem espera. Mudar: "vagas <classe> <n>" no terminal.',
  terminais:'As sessões do Claude abertas agora (terminais) e as que foram interrompidas no meio — essas podem ter deixado trabalho pela metade.'
};
function ln(k,v,cls){return'<div class="ln"><span>'+esc(k)+'</span><b class="'+(cls||'')+'">'+v+'</b></div>'}
function lnt(k,v,cls){return ln(k,esc(v),cls)}
// Tokens por conta (24/12/2026): números do gasto-tokens; mi/bi no jeito brasileiro.
function tk(v){v=Number(v)||0;return v>=1e9?n(v/1e9,2)+' bi':v>=1e6?n(v/1e6,0)+' mi':n(v/1e3,0)+' mil'}
function tkSoma(t,s,j){return(t.contas||[]).filter(function(c){return c.servico===s}).reduce(function(a,c){return a+((c[j]||{}).total||0)},0)}
function tkJ(c,j){return tk((c[j]||{}).total)}
function tkNota(t){return 'Medido 1×/dia; dias fechados até ontem. Cerca de 95% é releitura de cache. US$ = valor equivalente em API, não é cobrança.'+(t.erros&&t.erros.length?' Sem leitura: '+t.erros.join(' · ')+'.':'')}
function tkBloco(t){if(!t)return'';return ['claude','codex'].map(function(s){return bloco('Tokens · '+(s==='claude'?'Claude':'Codex'),['ontem','d7','d30','mes'].map(function(j){return lnt({ontem:'ontem',d7:'7 dias',d30:'30 dias',mes:'mês'}[j],tk(tkSoma(t,s,j)))}).join('')
    +t.contas.filter(function(c){return c.servico===s&&((c.d30||{}).total||(c.mes||{}).total)}).map(function(c){return lnt(c.conta,'ontem '+tkJ(c,'ontem')+' · 7 d '+tkJ(c,'d7')+' · 30 d '+tkJ(c,'d30')+(s==='claude'?' · equiv. US$ '+n((c.d30||{}).usd,0):''))}).join(''))}).join('')
    +bloco('Tokens · dia a dia',t.dias.slice(-7).reverse().map(function(x){return lnt(x.dia.slice(8)+'/'+x.dia.slice(5,7),'Claude '+tk(x.claude)+' · Codex '+tk(x.codex))}).join(''))
    +bloco('Tokens · VPS (já somadas acima)',t.vps.map(function(v){return lnt(v.id.toUpperCase(),'7 d '+tkJ(v,'d7')+' · 30 d '+tkJ(v,'d30'))}).join(''))
    +'<p class="dica">'+esc(tkNota(t))+' Atualizado '+quando(t.atualizado)+(t.parado?' (PARADO)':'')+'.</p>'}
function bloco(t,linhas){return linhas?'<h4>'+esc(t)+'</h4>'+linhas:''}
function quando(t){return t?new Date(t*1000).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'})+' ('+ha(t)+')':'–'}
function emQuanto(t){if(!t)return'–';var s=t-Date.now()/1000;return hm(t)+(s>0?' (daqui a '+(s<3600?Math.round(s/60)+' min':Math.round(s/3600)+' h')+')':'')}
var DET={
  inemapro:function(d){var a=d.acessos_7d||{},i=d.ia_7d||{};return bloco('INEMA.PRO',lnt('logados 7 dias',(a.pessoas==null?'–':a.pessoas)+'')+lnt('IA 7 dias',(i.consultas||0)+' consultas')+lnt('rotinas',(d.rotinas||[]).map(function(r){return r.nome+' '+r.estado}).join(', ')))},
  portal:function(d){var v=d.visitas_24h||{},c=d.cliques_7d||{},h=d.chat_7d||{};return bloco('Portal',lnt('visitas 24 h',(v.visitas==null?'–':v.visitas)+'')+lnt('busca 7 dias',(c.busca||0)+' resultados · '+(c.busca_menu||0)+' no menu')+lnt('chat 7 dias',(h.conversas||0)+' conversas'))},
  pay:function(d){return (d.robos||[]).map(function(r){return bloco(r.nome+' · '+r.onde,lnt('estado',r.estado+(r.motivo?' — '+r.motivo:''))+lnt('último sucesso',quando(r.ultimo_ok))+lnt((r.rotulo||'PIX baixados')+' 24 h · 7 dias',(r.pix_24h==null?'–':r.pix_24h)+' · '+(r.pix_7d==null?'–':r.pix_7d))+(r.extra||[]).map(function(x){return lnt(x[0],x[1])}).join('')+(r.token_vence?lnt('token vence',quando(r.token_vence)):''))}).join('')||bloco('Pay e bancos',lnt('robôs','sem leitura'))},
  tendencias:function(d){var a='<a href="'+esc(d.link||'/bombando/')+'" target="_blank" rel="noopener">abrir o painel de tendências</a>';if(!d.videos)return bloco('Tendências de rede',lnt('coleta','sem coleta ainda')+ln('painel',a));return bloco('Tendências de rede',ln('painel',a)+lnt('vídeos',String(d.videos))+lnt('coleta',quando(d.gerado_em))+(d.conclusao?'<p class="sub">'+esc(d.conclusao)+'</p>':''))+bloco('Em alta',(d.assuntos||[]).map(function(t){return lnt(t.termo,n(t.peso,0)+' views/h')}).join(''))+bloco('Mais quente por nicho',(d.quentes||[]).map(function(q){return lnt(q.nicho,q.titulo)}).join(''))},
  escada:function(d){if(d.parcela_ia==null)return bloco('Minha escada',lnt('relatório','sem relatório ainda'));var f=d.fontes||{};return bloco('Missão de hoje',d.missao?lnt(d.missao.titulo,'')+'<p class="sub">'+esc(d.missao.texto)+'</p>':lnt('missão','–'))+bloco('IA conduz',lnt('agora',n(d.parcela_ia)+'%')+lnt('relatório anterior',d.parcela_anterior!=null?n(d.parcela_anterior)+'%':'–')+lnt('Anthropic ago/2026',d.anthropic_ref!=null?n(d.anthropic_ref,0)+'%':'–')+(d.projecao||[]).filter(function(p){return p.meses>0}).map(function(p){return lnt('em '+p.meses+(p.meses===1?' mês':' meses'),n(p.pct)+'%')}).join(''))
    +bloco('Tarefas',(d.tarefas||[]).map(function(t){return lnt(t.tarefa+' · '+n(t.horas_semana)+' h/sem',t.nivel+(t.proximo?' → '+t.proximo:'')+(t.critico?' · crítica':''),t.critico?'aviso':'')}).join(''))+bloco('Ações',(d.acoes||[]).map(function(a,i){return lnt(String(i+1),a)}).join(''))+bloco('Fontes',lnt('sessões Claude · Codex',n(f.claude_sessoes,0)+' · '+n(f.codex_sessoes,0))+lnt('conversas · automáticas',n(f.conversas,0)+' · '+n(f.automaticas,0))+lnt('ações',n(f.acoes,0))+lnt('motor',d.motor||'–')+lnt('gerado',quando(d.gerado_em)))},
  radar:function(d){return bloco('Nichos ('+(d.canal||'lives24')+', 1 por hora)',(d.nichos||[]).map(function(x){return lnt(x.nome+' · gera '+x.gera+' · sai ≥ '+x.a_partir,{publicado:'publicado',na_fila:'na fila',erro:'erro',nada:'ainda não'}[x.hoje]+(x.quando&&x.hoje==='publicado'?' '+hm(x.quando):''),x.hoje==='erro'?'erro':x.hoje==='na_fila'?'aviso':'')}).join(''))
      +bloco('Fila',(d.fila||[]).map(function(i){return lnt(i.nome+' · '+i.edicao,i.estado==='liberado'?'liberado':i.estado==='espera'?'espera '+i.a_partir:'SEGURADO',i.estado==='segurado'?'aviso':'')}).join('')||lnt('fila','vazia'))
      +bloco('Últimos',(d.historico||[]).slice(0,10).map(function(h){return lnt(h.nome+' · '+ha(h.quando),h.resultado+(h.motivo?' — '+h.motivo:''),h.resultado==='erro'?'erro':'')}).join(''))},
  maquina:function(d){var m=d.memoria||{},c=d.carga||{},k=d.disco||{},o=d.gpu_oom||{},r=(d.reinicios&&d.reinicios.em)||[];
    return tpBloco()+bloco('Memória',lnt('livre',n(m.disponivel_gb)+' de '+n(m.total_gb)+' GB',m.disponivel_gb<10?'erro':'')+lnt('swap em uso',n(m.swap_usado_gb)+' GB'))
      +bloco('Processador',lnt('carga 1 / 5 / 15 min',n(c.m1)+' / '+n(c.m5)+' / '+n(c.m15))+lnt('núcleos',n(c.nucleos,0)))
      +bloco('Disco',lnt('usado',n(k.usado_pct,0)+'%',k.usado_pct>90?'erro':k.usado_pct>80?'aviso':'')+lnt('livre',n(k.livre_gb,0)+' de '+n(k.total_gb,0)+' GB'))
      +bloco('Falhas de memória da GPU (24 h)',lnt('últimas 24 h',n(o.ultimas_24h,0),o.ultima_hora?'erro':o.ultimas_24h?'aviso':'')+lnt('última hora',n(o.ultima_hora,0))+lnt('última vez',quando(o.ultima_em)))
      +bloco('Reinícios',lnt('ligada desde',quando(d.boot_em))+r.slice(-5).reverse().map(function(t){return lnt('reinício',quando(t))}).join(''))},
  v3:function(d){return DET.bots({v3:d.bot,servicos:{openpcbotv3:d.servico}})},
  inemaccbot:function(d){return DET.bots({inemaccbot:d.bot,servicos:{inemaccbot:d.servico}})},
  v2:function(d){var b=d.bot||{},u=b.ultimo_video;return bloco('Bot v2',lnt('serviço',d.servico==='active'?'no ar':d.servico,d.servico==='active'?'':'erro')+lnt('última conversa',b.ultima_msg?quando(b.ultima_msg):'–')+lnt('mensagens 24 h / 7 dias',n(b.msgs_24h,0)+' / '+n(b.msgs_7d,0))+lnt('custo 7 dias','US$ '+Number(b.custo_7d_usd||0).toFixed(2))+(u?lnt('último vídeo','#'+u.id+' '+u.skill+' · '+u.status,u.status==='failed'?'erro':''):''))},
  vps:function(d){return bloco('VPS',(d.vps||[]).map(function(x){var m=x.medida;return lnt(x.id.toUpperCase()+' · '+x.nome,!m?'medindo…':m.ok?'disco '+m.disco_pct+'% · '+(m.ram_mb/1024).toFixed(1)+' de '+(m.ram_total_mb/1024).toFixed(1)+' GB · no ar há '+(m.uptime||'–'):'sem resposta: '+(m.erro||''),!m?'':!m.ok?'erro':m.disco_pct>=90?'aviso':'')}).join(''))},
  apis:function(d){return bloco('Uso hoje (bot v3)',(d.hoje||[]).map(function(x){return lnt(x.provedor,x.chamadas+' chamadas · US$ '+Number(x.usd).toFixed(2))}).join('')||lnt('uso','nada hoje'))
    +bloco('O que está liberado',(d.apis||[]).map(function(a){return lnt(a.nome,a.situacao+(a.nota?' · '+a.nota:''),a.situacao==='pedir antes'?'aviso':a.situacao==='desligada'?'erro':'')}).join(''))
    +bloco('Avisos de login',(d.avisos||[]).map(function(a){return lnt(a.titulo,a.ate||'–',a.vencido?'erro':'aviso')}).join('')||lnt('avisos','nenhum'))},
  bots:function(d){var v=d.v3||{},j=v.jobs||{},a=d.inemaccbot||{},s=d.servicos||{};
    return bloco('Serviços',Object.keys(s).map(function(k){return lnt(k,s[k]==='active'?'no ar':s[k],s[k]==='active'?'':'erro')}).join(''))
      +bloco('v3',lnt('rodando agora',n(j.rodando,0))+lnt('na fila',n(j.na_fila,0))+lnt('pedidos hoje',n(j.criados_hoje,0))+lnt('sessões na última hora',n(v.sessoes_1h,0))+(v.custo_hoje?lnt('custo hoje','US$ '+Number(v.custo_hoje.usd||0).toFixed(2)+' em '+n(v.custo_hoje.chamadas,0)+' chamadas'):''))
      +bloco('Falhas do v3 (24 h)',(v.falhas_24h||[]).map(function(f){return lnt('#'+f.id+' '+(f.tarefa||''),(f.erro||'falhou')+' · '+ha(f.quando),'erro')}).join('')||lnt('falhas','nenhuma'))
      +bloco('inemaccbot',(a.jobs?lnt('rodando / fila',n(a.jobs.rodando,0)+' / '+n(a.jobs.na_fila,0)):'')+(a.fluxos_abertos||[]).map(function(f){return lnt('fluxo '+f.tipo,f.slug+' · '+f.status)}).join('')+(a.aguardando_ok||[]).map(function(f){return lnt('esperando seu OK',f.slug+' · fase '+f.fase,'aviso')}).join('')+(a.falhas_24h||[]).map(function(f){return lnt('falhou #'+f.id,f.erro||'',' erro')}).join(''))},
  producao:function(d){var lr=function(x){return lnt(x.unidade+(x.edicao?' · '+x.edicao:''),(x.resultado||'rodando')+(x.dur_s?' em '+Math.round(x.dur_s/60)+' min':'')+(x.motivo?' — '+x.motivo:'')+(x.presa?' · presa há '+x.aberta_min+' min':'')+(x.interrompida?' pelo reinício da máquina (não terminou)':''),x.presa||x.resultado==='falhou'?'erro':x.interrompida?'aviso':'')};
    return bloco('Rodadas de hoje',(d.hoje||[]).map(lr).join('')||lnt('hoje','nenhuma rodada ainda'))+bloco('Presas',(d.presas||[]).map(lr).join(''))+bloco('Interrompidas pelo reinício',(d.interrompidas||[]).map(lr).join(''))+bloco('Falhas',(d.falhas||[]).map(lr).join(''))
      +bloco('Esperas longas (HeyGen etc.)',(d.esperas||[]).map(function(e){return lnt(e.chave,e.estado+' desde '+quando(e.desde)+(e.passou_teto?' · passou do teto':''),e.passou_teto?'aviso':'')}).join(''))
      +bloco('Agenda dos timers',(d.timers||[]).filter(function(t){return t.proxima}).sort(function(a,b){return a.proxima-b.proxima}).slice(0,25).map(function(t){return lnt(t.unidade,'próxima '+emQuanto(t.proxima)+' · última '+(t.ultima?ha(t.ultima):'ainda não rodou'))}).join(''))},
  publicacao:function(d){var hj=d.hoje_por_canal||{},sc=d.semana_por_canal||{};
    return bloco('Hoje',Object.keys(hj).map(function(k){return lnt(k,plural(hj[k],'vídeo','vídeos'))}).join('')||lnt('hoje','nada ainda'))
      +bloco('Semana por canal',Object.keys(sc).sort(function(a,b){return sc[b]-sc[a]}).map(function(k){return lnt(k,plural(sc[k],'vídeo','vídeos'))}).join(''))
      +bloco('Últimos',(d.ultimos||[]).slice(0,12).map(function(u){return ln(u.canal+' · '+ha(u.quando),/^https:\/\/(www\.)?youtube\.com\//.test(u.url||'')?'<a href="'+esc(u.url)+'" target="_blank" rel="noopener">'+esc(u.titulo||u.video_id)+'</a>':esc(u.titulo||u.video_id))}).join(''))},
  creditos:function(d){var c=d.claude||{},x=d.codex||{};
    if(d.contas&&d.contas.length)return tkBloco(d.tokens)+d.contas.map(function(k){return bloco(k.servico+' · '+k.conta,(k.parada?lnt('situação',k.servico==='Claude'?'sem leitura de cota'+(k.idade_s!=null?' — última há '+Math.max(1,Math.round(k.idade_s/86400))+' d':''):k.idade_s!=null?'parada — último uso '+ha(Date.now()/1000-k.idade_s):'login feito, sem uso registrado'):'')+k.limites.map(function(l){return lnt(l.nome,n(l.pct,0)+'% usado · zera '+quando(l.reset_em).replace(/ \(.*\)$/,'')+(l.dias==null?'':l.dias===0?' · hoje':l.dias===1?' · falta 1 dia':' · faltam '+l.dias+' dias'),l.pct>=80?'aviso':'')}).join('')+(k.plano?lnt('plano',k.plano):'')+(k.idade_s!=null?lnt('lido',ha(Date.now()/1000-k.idade_s)):''))}).join('')
      +bloco('Custo de API hoje',(d.custo_hoje||[]).map(function(k){return lnt(k.provedor,'US$ '+Number(k.usd||0).toFixed(2)+' · '+k.chamadas+' chamadas')}).join(''))
      +bloco('Avisos com prazo',(d.avisos||[]).map(function(a){return lnt(a.titulo,'até '+a.ate+(a.vencido?' · VENCIDO':' · faltam '+plural(a.dias,'dia','dias')),a.vencido?'erro':a.nivel==='aviso'?'aviso':'')}).join(''));
    return bloco('Claude',(c.limites||[]).map(function(l){return lnt(l.nome,n(l.pct,0)+'% usado · zera '+quando(l.reset_em).replace(/ \(.*\)$/,''),l.pct>=80?'aviso':'')}).join('')+(c.idade_s!=null?lnt('lido',ha(Date.now()/1000-c.idade_s)):''))
      +bloco('Codex',x.pct!=null?lnt('usado',n(x.pct,0)+'% da janela de '+n(x.janela_h,0)+' h',x.pct>=80?'aviso':'')+lnt('zera',quando(x.reset_em).replace(/ \(.*\)$/,''))+lnt('plano',x.plano||'–'):'')
      +bloco('Custo de API hoje',(d.custo_hoje||[]).map(function(k){return lnt(k.provedor,'US$ '+Number(k.usd||0).toFixed(2)+' · '+k.chamadas+' chamadas')}).join(''))
      +bloco('Avisos com prazo',(d.avisos||[]).map(function(a){return lnt(a.titulo,'até '+a.ate+(a.vencido?' · VENCIDO':' · faltam '+plural(a.dias,'dia','dias')),a.vencido?'erro':a.nivel==='aviso'?'aviso':'')}).join(''))},
  sites:function(d){return bloco('Sites',(d.sites||[]).map(function(s){return lnt(String(s.url).replace(/^https?:\/\//,''),s.ok?'no ar · '+s.ms+' ms':'FORA · '+(s.erro||s.status),s.ok?'':'erro')}).join('')||lnt('sites',d.checando?'checando agora…':'sem leitura'))},
  vagas:function(d){return bloco('Classes',(d.classes||[]).map(function(c){return lnt(c.classe,c.ocupadas+' de '+c.vagas+' ocupadas'+(c.dono?' · '+c.dono+(c.desde?' desde '+String(c.desde).slice(11,16):''):'')+(c.esperando?' · '+c.esperando+' esperando':'')+' · teto '+c.teto,c.esperando?'aviso':'')}).join(''))+(d.dica?'<p class="dica">Para mudar: '+esc(d.dica)+'</p>':'')},
  terminais:function(d){var lt=function(t,cls){var o=t.origem||{},r=t.retrato||{},x=t.transcript||{};return'<div class="ln" data-det="term:'+esc(t.session_id)+'" tabindex="0"><span>'+(o.tipo==='fisica'?'👤 ':o.tipo==='agente'?'🤖 ':'')+esc(t.projeto||'?')+(r.ativo?' → '+esc(r.ativo):'')+'</span><b class="'+(cls||'')+'">'+esc(o.quem||t.tipo)+' · '+esc(r.modelo||x.modelo||'modelo ?')+(r.ctx_pct!=null?' · ctx '+r.ctx_pct+'%':'')+' · '+esc(x.ultima_atividade?'ativa '+ha(x.ultima_atividade):'aberta '+ha(t.inicio))+'</b></div>'};
    return bloco('Sessões vivas (clique para ver tudo)',(d.vivos||[]).map(function(t){return lt(t)}).join('')||lnt('vivas','nenhuma'))
      +bloco('Interrompidas — pode ter ficado trabalho pela metade',(d.interrompidos||[]).map(function(t){return lt(t,'aviso')}).join(''))}
};
var fTexto='';
function abrirDet(chave){if(!D)return;var p=chave.split(':'),tit='',h='',fala='';
  if(p[0]==='sis'){var nome=p[1],g=D.grupos[nome],s=sistemas().filter(function(x){return x.nome===nome})[0];tit=NOMES[nome];fala=tit+': '+(s?s.frase:'')+'.';
    h='<p class="exp">'+esc(EXPLICA[nome]||'')+'</p>'+ln('agora',esc(s?ROT[s.estado]+' — '+s.frase:'–'),s&&(s.estado==='erro'||s.estado==='aviso')?s.estado:'');
    var al=(D.alertas||[]).filter(function(a){return a.grupo===nome});if(al.length)h+=bloco('Alertas',al.map(function(a){return lnt(a.nivel==='erro'?'erro':'atenção',a.texto,a.nivel)}).join(''));
    try{h+=g&&g.ok?DET[nome](g.dados||{}):lnt('fonte',(g&&g.erro)||'sem dados','aviso')}catch(e){h+=lnt('erro ao ler',e.message,'erro')}
    if(g&&g.ausentes&&g.ausentes.length)h+=bloco('Fontes sem dados',lnt('arquivos',g.ausentes.join(', '),'aviso'))}
  else if(p[0]==='esp'){var eid=decodeURIComponent(chave.slice(4)),x=esperando().filter(function(i){return i.id===eid})[0];if(!x)return;tit='Esperando você';fala=x.texto;
    var o={alerta:'Alerta automático do painel: uma regra viu algo fora do normal agora.',manual:'Aviso manual com prazo, guardado em ~/.config/inema/painel-avisos.json.',pendencia:'Pendência anotada no hub ~/projetos/wifi/pendencias.md (o que você pediu para olhar depois).',falha:'Falha de um trabalho dos bots nas últimas 24 h.'};
    h='<p class="exp">'+esc(x.texto)+'</p>'+lnt('tipo',o[x.tipo]||x.tipo)+lnt('nível',x.nivel==='erro'?'erro':x.nivel==='aviso'?'atenção':'informação',x.nivel)+lnt('marcado na tela',oculto(x.id)?rotMarca(marcas[x.id]):'não');
    var it=(D.grupos.esperando&&D.grupos.esperando.dados&&D.grupos.esperando.dados.itens)||[],orig=it.concat(D.alertas||[]).filter(function(i){return i.texto===x.texto})[0];
    if(orig&&orig.grupo&&NOMES[orig.grupo])h+='<p class="dica">Vem de <a href="#" data-det="sis:'+orig.grupo+'">'+esc(NOMES[orig.grupo])+'</a> — clique para ver o sistema.</p>'}
  else if(p[0]==='pub'){var u=((dg('publicacao')||{}).ultimos||[])[Number(p[1])];if(!u)return;tit='Publicado';fala=u.titulo||'';
    h=(u.miniatura&&/^https:\/\/i\.ytimg\.com\//.test(u.miniatura)?'<p><img src="'+esc(u.miniatura)+'" alt="" style="max-width:100%;border-radius:10px"></p>':'')+'<p class="exp">'+esc(u.titulo||u.video_id)+'</p>'+lnt('canal',u.canal)+lnt('quando',quando(u.quando))+lnt('público',u.publico===false?'não':'sim')+lnt('miniatura',u.thumb_ok===false?'faltando':'ok')
      +(/^https:\/\/(www\.)?youtube\.com\//.test(u.url||'')?ln('link','<a href="'+esc(u.url)+'" target="_blank" rel="noopener">abrir no YouTube</a>'):'')}
  else if(p[0]==='term'){var td=dg('terminais')||{},t=(td.vivos||[]).concat(td.interrompidos||[]).filter(function(s){return s.session_id===p[1]})[0];if(!t)return;
    var o=t.origem||{},r=t.retrato||{},x=t.transcript||{},pr=t.processo,viva=(td.vivos||[]).indexOf(t)>=0;
    tit=(o.tipo==='fisica'?'Sessão sua':o.tipo==='agente'?'Sessão de agente':'Sessão')+' · '+(t.projeto||'?');
    fala=tit+'. '+(o.quem?'Aberta por '+o.quem+'. ':'')+(r.modelo?'Modelo '+r.modelo+(r.esforco?', esforço '+r.esforco:'')+'. ':'')+(r.ctx_pct!=null?'Contexto em '+r.ctx_pct+' por cento. ':'')+(x.ultimo_pedido?'Último pedido: '+x.ultimo_pedido:'');
    var ent={cli:'aberta à mão (claude no terminal)','sdk-cli':'automática (claude -p, sem tela)'}[t.entrada]||t.entrada||'–';
    h='<p class="exp">'+esc(o.tipo==='fisica'?'Você abriu esta sessão num terminal. Ela só anda quando você digita.':o.tipo==='agente'?'Esta sessão foi aberta por um agente ('+o.quem+'). Ela trabalha sozinha e fecha quando termina.':'Não deu para saber quem abriu esta sessão.')+(viva?'':' Esta sessão foi INTERROMPIDA: o processo sumiu sem fechar direito.')+'</p>'
      +bloco('Quem abriu e controla',lnt('tipo',o.tipo==='fisica'?'física (você)':o.tipo==='agente'?'agente':'desconhecido',o.tipo==='agente'?'':'')+lnt('quem',o.quem||'–')+(o.unidade?lnt('unidade do sistema',o.unidade):'')+lnt('como entrou',ent)+((o.cadeia||[]).length?lnt('processos pais',o.cadeia.join('  ←  ')):''))
      +bloco('Sessão',(r.nome?lnt('nome',r.nome):'')+lnt('projeto',t.projeto||'?')+(r.ativo?lnt('mexendo agora em',r.ativo):'')+lnt('pasta',t.cwd||'–')+lnt('terminal',t.tty||'sem terminal')+lnt('aberta',quando(t.inicio))+lnt('id',t.session_id))
      +bloco('Modelo',lnt('modelo',r.modelo||x.modelo||'–')+(r.esforco?lnt('esforço',r.esforco):'')+(r.rapido?lnt('modo rápido','ligado'):'')+(r.versao?lnt('Claude Code',r.versao):'')+(r.em?'':lnt('retrato da statusline','sem — sessão sem barra de status (claude -p) ou ainda não desenhou','')))
      +(r.em?bloco('Uso',lnt('contexto',(r.ctx_pct!=null?r.ctx_pct+'%':'–')+(r.ctx_tokens?' · '+n(r.ctx_tokens/1000,0)+' mil tokens'+(r.ctx_pct>0?' · compacta em ~'+n(r.ctx_tokens/r.ctx_pct/10,0)+' mil':''):''),r.ctx_pct>=85?'erro':r.ctx_pct>=70?'aviso':'')+lnt('custo equivalente','US$ '+Number(r.custo_usd||0).toFixed(2))+lnt('tempo total',r.dur_ms?Math.round(r.dur_ms/60000)+' min':'–')+lnt('tempo do modelo',r.api_ms?Math.round(r.api_ms/60000)+' min':'–')+lnt('linhas mudadas','+'+n(r.linhas_mais,0)+' / −'+n(r.linhas_menos,0))+lnt('lido',ha(r.em))):'')
      +(pr?bloco('Processo',lnt('CPU',n(pr.cpu)+'%')+lnt('memória',n(pr.mem_mb,0)+' MB')+lnt('rodando há',ha(Date.now()/1000-pr.rodando_s).replace('há ',''))):'')
      +bloco('Conversa',lnt('última atividade',x.ultima_atividade?quando(x.ultima_atividade):'–')+lnt('último pedido',x.ultimo_pedido||'–')+lnt('última resposta',x.ultima_resposta||'–')+(x.tamanho_mb!=null?lnt('tamanho',n(x.tamanho_mb)+' MB'):''))
      +'<h4>O que fazer com esta sessão</h4><p class="acoes"><button type="button" class="fch" id="bConv" data-sid="'+esc(t.session_id)+'">👁 Visualizar conversa</button>'
      +(viva&&t.tmux?'<button type="button" class="fch" id="bTela" data-sid="'+esc(t.session_id)+'">🖥 Ver tela ao vivo</button>'+(td.assumir?'<button type="button" class="fch quente" id="bAssumir" data-sid="'+esc(t.session_id)+'">⌨ Assumir</button>':''):'')+'</p>'
      +(viva&&!t.tmux?'<p class="dica">Ver a tela ao vivo e assumir só funcionam em sessões abertas com <b>cct &lt;projeto&gt;</b> (o cc dentro do tmux). Esta foi aberta com cc, então aqui é só visualizar a conversa.</p>':'')
      +(viva&&t.tmux&&!td.assumir?'<p class="dica">Assumir está desligado no painel (PAINEL_ASSUMIR=1 no .env do v3 liga).</p>':'')
      +'<pre id="tela" class="tela oculto"></pre><div id="assumir" class="assumir oculto"><p class="dica">Você está digitando NESTA sessão'+(o.tipo==='fisica'?' (a mesma que está aberta no seu terminal)':'')+'. Enter envia; Shift+Enter quebra linha.</p><textarea id="aTexto" rows="3" placeholder="Escreva o pedido para esta sessão…"></textarea><p class="acoes"><button type="button" class="fch quente" data-env="texto">Enviar</button><button type="button" class="fch" data-env="Escape">Esc (parar)</button><button type="button" class="fch" data-env="C-c">Ctrl+C</button><button type="button" class="fch" data-env="Up">↑</button><button type="button" class="fch" data-env="Down">↓</button><button type="button" class="fch" data-env="Enter">Enter</button></p><p class="sub" id="aMsg"></p></div>'
      +'<div id="conv" class="conv oculto"></div>'}
  if(!tit)return;fTexto=fala;$('fTit').textContent=tit;$('fCorpo').innerHTML=h;$('folha').classList.add('aberta');$('fFechar').focus()}
var convT=null,telaT=null,confirmouAssumir=false;
function fecharDet(){$('folha').classList.remove('aberta');if(convT){clearInterval(convT);convT=null}if(telaT){clearInterval(telaT);telaT=null}}
async function lerTela(sid){var c=$('tela');if(!c)return;try{var r=await fetch('/api/painel/terminal/tela?id='+encodeURIComponent(sid),{cache:'no-store',credentials:'same-origin'});var j=await r.json();c.textContent=r.ok?j.tela:(j.erro||('HTTP '+r.status));c.scrollTop=c.scrollHeight}catch(e){c.textContent='não consegui ler a tela: '+e.message}}
function ligarTela(sid){var c=$('tela');c.classList.remove('oculto');lerTela(sid);if(telaT)clearInterval(telaT);telaT=setInterval(function(){lerTela(sid)},2000)}
async function enviar(sid,corpo){var m=$('aMsg');m.textContent='enviando…';try{var r=await fetch('/api/painel/terminal/enviar',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Painel':'1'},body:JSON.stringify(Object.assign({id:sid},corpo))});var j=await r.json();m.textContent=r.ok?'enviado às '+new Date().toLocaleTimeString('pt-BR'):('não foi: '+(j.erro||('HTTP '+r.status)));if(r.ok)setTimeout(function(){lerTela(sid)},600)}catch(e){m.textContent='não foi: '+e.message}}
document.addEventListener('click',function(ev){var b=ev.target.closest('#bTela,#bAssumir,[data-env]');if(!b)return;
  if(b.id==='bTela'){ligarTela(b.dataset.sid);b.disabled=true;b.textContent='🖥 Tela ao vivo (a cada 2 s)';return}
  if(b.id==='bAssumir'){if(!confirmouAssumir&&!confirm('Assumir esta sessão? O que você digitar aqui vai direto para o Claude, que roda sem pedir permissão.'))return;confirmouAssumir=true;ligarTela(b.dataset.sid);$('assumir').classList.remove('oculto');$('assumir').dataset.sid=b.dataset.sid;var bt=$('bTela');if(bt){bt.disabled=true}b.disabled=true;b.textContent='⌨ Assumida';$('aTexto').focus();return}
  var sid=$('assumir').dataset.sid;if(!sid)return;
  if(b.dataset.env==='texto'){var t=$('aTexto').value;if(!t.trim())return;enviar(sid,{texto:t});$('aTexto').value='';$('aTexto').focus();return}
  enviar(sid,{tecla:b.dataset.env})});
document.addEventListener('keydown',function(ev){if(ev.target&&ev.target.id==='aTexto'&&ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();var sid=$('assumir').dataset.sid,t=ev.target.value;if(sid&&t.trim()){enviar(sid,{texto:t});ev.target.value=''}}},true);
var QUEM={voce:'você',claude:'claude',ferramenta:'ferramenta',resultado:'resultado'};
async function lerConv(sid){var c=$('conv');if(!c)return;try{var r=await fetch('/api/painel/terminal?id='+encodeURIComponent(sid)+'&n=120',{cache:'no-store',credentials:'same-origin'});var j=await r.json();
  if(!r.ok){c.innerHTML='<p class="sub">'+esc(j.erro==='conversa não encontrada'?'Sessão nova, ainda sem conversa. Clique em Assumir e cole o pedido.':j.erro||('HTTP '+r.status))+'</p>';return}
  var fim=c.scrollTop+c.clientHeight>=c.scrollHeight-30;
  c.innerHTML=(j.mensagens||[]).map(function(m){return'<div class="msg '+m.quem+'"><span>'+QUEM[m.quem]+(m.quando?' · '+hm(m.quando):'')+'</span><p>'+esc(m.texto)+'</p></div>'}).join('')||'<p class="sub">sem mensagens</p>';
  if(fim)c.scrollTop=c.scrollHeight}catch(e){c.innerHTML='<p class="sub">não consegui ler: '+esc(e.message)+'</p>'}}
document.addEventListener('click',function(ev){var b=ev.target.closest('#bConv');if(!b)return;var c=$('conv');c.classList.remove('oculto');b.textContent='Atualizando a cada 5 s (só leitura)';b.disabled=true;lerConv(b.dataset.sid).then(function(){c.scrollTop=c.scrollHeight});if(convT)clearInterval(convT);convT=setInterval(function(){lerConv(b.dataset.sid)},5000)});
$('fFechar').addEventListener('click',fecharDet);
$('fFalar').addEventListener('click',function(){if(fTexto)falar(fTexto,'detalhe')});
$('folha').addEventListener('click',function(ev){if(ev.target.id==='folha')fecharDet()});
document.addEventListener('click',function(ev){if(ev.target.closest('button[data-id]'))return;var t=ev.target.closest('[data-det]');if(!t)return;ev.preventDefault();abrirDet(t.dataset.det)});
document.addEventListener('keydown',function(ev){if(ev.key==='Escape')fecharDet();var t=ev.target;if((ev.key==='Enter'||ev.key===' ')&&t.dataset&&t.dataset.det&&t.tagName!=='BUTTON'&&t.tagName!=='A'){ev.preventDefault();abrirDet(t.dataset.det)}});
function desenhar(){if(!D)return;var c=contagem(),sis=sistemas(),ordem={erro:0,aviso:1,rodando:2,ok:3,semdados:4};
  $('modoLista').classList.toggle('oculto',MODO!=='lista');$('vis').classList.toggle('oculto',MODO==='lista');
  if(MODO!=='lista'){var hv=MODO==='icones'?icones():graficos();if($('vis').dataset.h!==hv){$('vis').innerHTML=hv;$('vis').dataset.h=hv}}
  $('ver').textContent='v'+D.versao+' · leitura '+hm(D.gerado_em);
  $('subSis').textContent=c.total+' sistemas · '+c.ok+' ok'+(c.erros?' · '+plural(c.erros,'erro','erros'):'')+(c.avisos?' · '+plural(c.avisos,'aviso','avisos'):'');
  $('listaSis').innerHTML=sis.slice().sort(function(a,b){return ordem[a.estado]-ordem[b.estado]}).map(function(s){return'<li data-det="sis:'+s.nome+'" tabindex="0"><span class="ponto '+s.estado+'" aria-hidden="true"></span><span class="nome">'+esc(NOMES[s.nome])+'</span><span class="rot '+s.estado+'">'+ROT[s.estado]+'</span><span class="acao">'+esc(s.frase)+'</span>'+(s.nome==='temperatura'?tpLista():'')+'</li>'}).join('');
  $('listaSes').innerHTML=sesJ().map(function(t){var r=t.retrato||{},rec=Date.now()/1000-atS(t)<120;return'<li data-det="term:'+esc(t.session_id)+'" tabindex="0"><span class="ponto '+(rec?'rodando':'')+'" aria-hidden="true"></span><span class="nome">'+emoS(t)+' '+esc(projS(t))+(t.tmux?' · tmux':'')+'</span><span class="rot">'+(r.ctx_pct!=null?'ctx '+r.ctx_pct+'%':'')+'</span><span class="acao">'+esc(subS(t))+'</span></li>'}).join('')||'<li><span></span><span class="acao">nenhuma sessão aberta</span></li>';
  var tm=(D.grupos.producao&&D.grupos.producao.dados&&D.grupos.producao.dados.timers)||[],agora=Date.now()/1000;
  $('listaTim').innerHTML=tm.filter(function(t){return t.proxima&&t.proxima>agora-60&&!/watchdog|vigia|ocioso|^continua$|-producao$/.test(t.unidade)}).sort(function(a,b){return a.proxima-b.proxima}).slice(0,8).map(function(t){return'<li data-det="sis:producao" tabindex="0"><span class="ponto info" aria-hidden="true"></span><span class="nome">'+esc(t.unidade)+'</span><span class="rot">'+hm(t.proxima)+'</span><span class="acao">última: '+esc(t.ultima?ha(t.ultima):'ainda não rodou')+'</span></li>'}).join('')||'<li><span></span><span class="acao">nenhum timer à vista</span></li>';
  var ult=(D.grupos.publicacao&&D.grupos.publicacao.dados&&D.grupos.publicacao.dados.ultimos)||[];
  $('listaPub').innerHTML=ult.slice(0,5).map(function(u,i){return'<li data-det="pub:'+i+'" tabindex="0"><span class="ponto" aria-hidden="true"></span><span class="nome" title="'+esc(u.titulo)+'">'+esc(u.titulo||u.video_id)+'</span><span class="rot">'+esc(u.canal)+'</span><span class="acao">'+ha(u.quando)+'</span></li>'}).join('')||'<li><span></span><span class="acao">nada publicado ainda</span></li>';
  var esp=esperando(),nOc=esp.filter(function(x){return oculto(x.id)}).length,nVis=esp.length-c.abertos-nOc;avisarNovos(esp,!AV.iniciado);AV.iniciado=true;
  $('subEsp').textContent=plural(c.abertos,'aberto','abertos')+(nVis?' · '+plural(nVis,'visto','vistos'):'')+(nOc?' · '+plural(nOc,'escondido','escondidos'):'');
  var mostra=esp.filter(function(x){return verOcultos||!oculto(x.id)});
  $('listaEsp').innerHTML=(mostra.map(function(x){var oc=calado(x.id),xi=esc(x.id);return'<li class="'+(oc?'marcado':'')+(x.tipo==='pergunta'?' pergunta':'')+'" data-det="esp:'+esc(encodeURIComponent(x.id))+'" tabindex="0"><span class="ponto '+x.nivel+'" aria-hidden="true"></span><span class="titulo '+x.nivel+'">'+(x.tipo==='pergunta'?'❓ ':'')+esc(x.texto)+'</span><span class="botoes">'+(oc?'<span class="marca-tela">'+esc(rotMarca(marcas[x.id]))+'</span><button type="button" data-id="'+xi+'" data-m="">Desfazer</button>'+(marcas[x.id]&&marcas[x.id].m==='visto'?'<button type="button" data-id="'+xi+'" data-m="feito" title="Sai da lista e só volta se o erro surgir de novo">Feito</button>':''):'<button type="button" data-id="'+xi+'" data-m="visto" title="Fica na lista, apagado, e para de cobrar">Visto</button><button type="button" data-id="'+xi+'" data-m="depois" title="Esconde por '+DEPOIS_H+' h e volta">Depois</button><button type="button" data-id="'+xi+'" data-m="feito" title="Sai da lista e só volta se o erro surgir de novo">Feito</button>')+'</span></li>'}).join('')||'<li><span></span><span class="titulo">Nada esperando você.</span></li>')
    +(nOc?'<li><span></span><span class="titulo"><button type="button" class="link" data-ver="1">'+(verOcultos?'esconder os marcados':'mostrar '+plural(nOc,'escondido','escondidos'))+'</button></span></li>':'');
  $('contas').innerHTML='<span class="'+(c.erros?'er':'')+'"><b>'+c.erros+'</b> erros</span><span class="al"><b>'+c.avisos+'</b> avisos</span><span><b>'+c.publicados+'</b> publicados hoje</span><span><b>'+c.ocupadas+'</b> vagas ocupadas</span>';
  if(!falando&&partiu)$('status').textContent=c.erros?plural(c.erros,'erro','erros')+' pedindo atenção':c.avisos?plural(c.avisos,'aviso','avisos'):'tudo em ordem';
  var sair=$('sair'),ss=D.sessao;if(sair)sair.hidden=!ss||ss.via!=='senha'}
$('listaEsp').addEventListener('click',function(ev){var v=ev.target.closest('button[data-ver]');if(v){ev.stopPropagation();verOcultos=!verOcultos;desenhar();return}
  var b=ev.target.closest('button[data-id]');if(!b)return;ev.stopPropagation();var m=b.dataset.m;
  if(m==='visto'||m==='feito')marcas[b.dataset.id]={m:m,em:Date.now()};else if(m==='depois')marcas[b.dataset.id]={m:'depois',em:Date.now(),ate:Date.now()+DEPOIS_H*3600e3};else delete marcas[b.dataset.id];
  salvarMarcas();desenhar()});
// Botão "Avisos no PC": pede a permissão do navegador uma vez. Só funciona em https ou 127.0.0.1 (a 3143 por IP da rede não deixa).
function pintarAvisos(){var b=$('bAvisos');if(!b)return;var ok='Notification'in window&&window.isSecureContext;b.disabled=!ok;b.title=ok?'Aviso do sistema quando uma sessão perguntar algo, o inemaccbot pedir OK ou der erro':'Este endereço não permite aviso (use 127.0.0.1:3142 ou ccc.inema.pro)';
  var on=ok&&AV.ligado&&Notification.permission==='granted';b.firstChild.textContent='Avisos: '+(on?'ligados':'desligados');b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))}
// ---------- fala ----------
// Voz: prefere mulher em pt-BR (Nei, 10/11: "pode ser uma mulher, q saiba falar português correto e termos em inglês").
// As vozes vêm do navegador; no Edge as "Multilingual"/"Online (Natural)" leem inglês sozinhas, nas outras uso a lista PRON.
var vozPt=null,vozes=[],vozNome=LS.get('jarvis.vozNome','');
var FEM=/francisca|thalita|luciana|maria|vit[oó]ria|fernanda|raquel|leila|yara|camila|helena|brenda|elza|giovanna|let[ií]cia|manuela|google portugu/i;
function acharVoz(){var vs=(window.speechSynthesis&&speechSynthesis.getVoices())||[];
  vozes=vs.filter(function(v){return/pt[-_]BR/i.test(v.lang)}).concat(vs.filter(function(v){return/^pt/i.test(v.lang)&&!/pt[-_]BR/i.test(v.lang)}));
  vozPt=vozes.filter(function(v){return v.name===vozNome})[0]||vozes.filter(function(v){return FEM.test(v.name)&&/multilingual/i.test(v.name)})[0]
    ||vozes.filter(function(v){return FEM.test(v.name)&&/natural|online/i.test(v.name)})[0]||vozes.filter(function(v){return FEM.test(v.name)})[0]||vozes[0]||null;pintarVozNome()}
function pintarVozNome(){var b=$('vozSel');if(!b)return;b.textContent='Voz: '+(vozPt?vozPt.name.replace(/^(Microsoft|Google)\s+/,'').replace(/\s*\(.*$/,'').replace(/\s+-\s+.*$/,'').slice(0,22):'padrão');b.title=vozPt?vozPt.name+' — clique para trocar ('+vozes.length+' em português neste navegador)':'nenhuma voz em português neste navegador'}
var PRON=[[/\bClaude\b/gi,'Clóde'],[/\bJarvis\b/g,'Djárvis'],[/\bdeploy\b/gi,'diplói'],[/\bcommits?\b/gi,'comít'],[/\bpush\b/gi,'púch'],[/\btokens?\b/gi,'tôken'],[/\bprompts?\b/gi,'prômpti'],
  [/\bdashboard\b/gi,'déchbord'],[/\btimers?\b/gi,'táimer'],[/\bupload\b/gi,'âploud'],[/\bdownload\b/gi,'dáunloud'],[/\blives(\d+)\b/gi,'láivs $1'],[/\blives?\b/gi,'láivs'],
  [/\bshorts?\b/gi,'chórts'],[/\breels?\b/gi,'ríls'],[/\brender\b/gi,'rênder'],[/\bonline\b/gi,'onláine'],[/\be-?mails?\b/gi,'iméil'],[/\bYouTube\b/gi,'iutúbi'],[/\bTikTok\b/gi,'tic tóc'],
  [/\bMetricool\b/gi,'métricul'],[/\bHeyGen\b/gi,'rêi djén'],[/\bCodex\b/gi,'códecs'],[/\bSonnet\b/gi,'sónet'],[/\bGPU\b/g,'gê pê u'],[/\bCPU\b/g,'cê pê u'],[/\bVPS\b/g,'vê pê ésse'],
  [/\bOAuth\b/gi,'ô áuf'],[/\bbots?\b/gi,'bóts'],[/\bscripts?\b/gi,'iscrípt'],[/\btmux\b/gi,'tê múcs'],[/\bcache\b/gi,'kéch'],[/\bAPIs?\b/g,'a pê is'],[/\bOK\b/g,'oquêi'],
  [/\bdry-run\b/gi,'drái rân'],[/\blogin\b/gi,'lóguin'],[/\bWhisper\b/gi,'uíspêr'],[/\bclub\b/gi,'clâb'],[/\bfeed\b/gi,'fíd'],[/\bctx\b/gi,'contexto']];
function pronuncia(t){if(vozPt&&/multilingual/i.test(vozPt.name))return t;PRON.forEach(function(p){t=t.replace(p[0],p[1])});return t}
if(window.speechSynthesis){acharVoz();speechSynthesis.onvoiceschanged=acharVoz}
// Uma voz só (Nei, 13/11: "dois narradores"): com várias abas do Jarvis abertas, só a aba dona fala.
// Dona = a última que ganhou foco ou ficou visível; as outras mostram o texto calado. Vale dentro do mesmo navegador.
var MEU=Math.random().toString(36).slice(2);
function lerDono(){try{return JSON.parse(localStorage.getItem('jarvis.dono')||'null')}catch(e){return null}}
function souDono(){var d=lerDono();return!d||d.id===MEU||Date.now()-d.t>15000}
function reivindicar(){LS.set('jarvis.dono',JSON.stringify({id:MEU,t:Date.now()}))}
function tomarVoz(){reivindicar()}
addEventListener('focus',tomarVoz);document.addEventListener('visibilitychange',function(){if(!document.hidden)tomarVoz()});
addEventListener('storage',function(ev){if(ev.key==='jarvis.dono'&&!souDono()&&window.speechSynthesis)speechSynthesis.cancel()});
addEventListener('pagehide',function(){var d=lerDono();if(d&&d.id===MEU)try{localStorage.removeItem('jarvis.dono')}catch(e){}});
if(!document.hidden)tomarVoz();setInterval(function(){if(souDono())reivindicar()},5000);
var digitando=0;function digitar(texto){var alvo=$('resposta'),id=++digitando,i=0;if(REDUZ){alvo.textContent=texto;return}
  (function passo(){if(id!==digitando)return;i=Math.min(texto.length,i+Math.max(2,Math.round(2*VEL)));alvo.innerHTML=esc(texto.slice(0,i))+'<span class="cursor"></span>';if(i<texto.length)setTimeout(passo,14)})()}
function falar(texto,rotulo,falado){digitar(texto);ondaAte=performance.now()+Math.min(9000,9*texto.length/VEL+600);$('status').textContent=rotulo||'falando';
  var fim=function(){falando=false;desenhar()};
  if(!vozLigada||!window.speechSynthesis||!souDono()){falando=true;setTimeout(fim,Math.min(6000,60*texto.length));return}
  // Vozes ainda não carregaram: espera um pouco em vez de cair na voz padrão (masculina) do sistema.
  if(!vozes.length&&!falar.esperou){falar.esperou=true;falando=true;setTimeout(function(){acharVoz();falar(texto,rotulo,falado)},900);return}
  try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance(pronuncia(falado||texto));u.lang=vozPt?vozPt.lang:'pt-BR';u.volume=1;if(vozPt)u.voice=vozPt;u.rate=VEL;
    var vigia=setTimeout(fim,Math.max(3000,90*texto.length/VEL));u.onend=u.onerror=function(){clearTimeout(vigia);fim()};falando=true;speechSynthesis.speak(u)}catch(e){fim()}}
function saudacao(){var h=new Date().getHours();return h<5?'Boa madrugada':h<12?'Bom dia':h<18?'Boa tarde':'Boa noite'}
function textoBomDia(){var c=contagem(),esp=esperando().filter(function(x){return!calado(x.id)}),prod=D.grupos.producao&&D.grupos.producao.dados,prox=null;
  if(prod)prox=(prod.timers||[]).filter(function(t){return t.proxima&&/diario|publicar|dia$/.test(t.unidade)}).sort(function(a,b){return a.proxima-b.proxima})[0];
  return saudacao()+', '+NOME+'. '+c.ok+' de '+c.total+' sistemas em ordem'+(c.erros?', '+plural(c.erros,'erro','erros'):'')+(c.avisos?', '+plural(c.avisos,'aviso','avisos'):'')+'. '
    +plural(c.publicados,'vídeo publicado','vídeos publicados')+' hoje. '+(prox?'Próxima rodada: '+prox.unidade.replace(/-/g,' ')+' às '+hm(prox.proxima)+'. ':'')
    +(esp.length?'A primeira coisa a ver: '+esp[0].texto+'.':'Nada esperando você.')}
var CMDS={
  bomdia:function(){falar(textoBomDia(),'bom dia')},
  status:function(){var s=sistemas().map(function(x){return NOMES[x.nome]+': '+x.frase}).slice(0,5).join('. ');falar('Status. '+s+'. Leitura '+ha(D.gerado_em)+'.','status')},
  espera:function(){var ab=esperando().filter(function(x){return!calado(x.id)});if(!ab.length)return falar('Nada esperando você. Tudo marcado.','livre');
    falar(plural(ab.length,'coisa esperando','coisas esperando')+' você. '+ab.slice(0,3).map(function(x,i){return(i+1)+': '+x.texto}).join('. ')+'.','esperando você')},
  modo:function(){var ms=['lista','icones','graficos'],m=ms[(ms.indexOf(MODO)+1)%3];trocarModo(m);falar('Visão: '+{lista:'lista',icones:'ícones',graficos:'gráficos'}[m]+'.','visão')},
  avisos:function(){if(!('Notification'in window)||!window.isSecureContext)return falar('Este endereço não permite aviso do sistema. Abra pelo 127.0.0.1 ou pelo ccc.inema.pro.','avisos');
    if(AV.ligado&&Notification.permission==='granted'){AV.ligado=false;LS.set('jarvis.avisos','0');pintarAvisos();return falar('Avisos desligados.','avisos')}
    Notification.requestPermission().then(function(p){AV.ligado=p==='granted';LS.set('jarvis.avisos',AV.ligado?'1':'0');pintarAvisos();falar(AV.ligado?'Avisos ligados. Quando uma sessão perguntar algo, eu aviso mesmo com a aba escondida.':'O navegador bloqueou os avisos. Libere nas permissões do site.','avisos')})},
  foco:function(){var on=document.body.classList.toggle('foco');$('bFoco').classList.toggle('on',on);$('bFoco').setAttribute('aria-pressed',String(on));falar(on?'Modo foco ligado. Escondi os painéis.':'Modo foco desligado.',on?'modo foco':'')}
};
document.querySelectorAll('.barra button').forEach(function(b){b.addEventListener('click',function(){if(D)CMDS[b.dataset.cmd]()})});
addEventListener('keydown',function(ev){if(ev.target.closest&&ev.target.closest('input,textarea'))return;if($('folha').classList.contains('aberta')&&ev.key!=='Escape')return;var k={'1':'bomdia','2':'status','3':'espera','4':'foco','5':'modo','6':'avisos'}[ev.key];if(k&&D)CMDS[k]()});
function pintarVoz(){$('voz').textContent='Voz: '+(vozLigada?'ligada':'desligada');$('voz').classList.toggle('desl',!vozLigada);$('voz').setAttribute('aria-pressed',String(vozLigada))}
var VELS=[1,1.3,1.6,2],VEL=Number(LS.get('jarvis.vel','1.3'));if(VELS.indexOf(VEL)<0)VEL=1.3;
function pintarVel(){$('vel').textContent='Velocidade: '+String(VEL).replace('.',',')+'×'}
$('vel').addEventListener('click',function(){VEL=VELS[(VELS.indexOf(VEL)+1)%VELS.length];LS.set('jarvis.vel',String(VEL));pintarVel();falar('Velocidade '+String(VEL).replace('.',',')+'.','velocidade')});pintarVel();
$('voz').addEventListener('click',function(){vozLigada=!vozLigada;pintarVoz();LS.set('jarvis.voz',vozLigada?'1':'0');if(!vozLigada&&window.speechSynthesis)speechSynthesis.cancel()});
if(!window.speechSynthesis){vozLigada=false;$('voz').disabled=true}
pintarVoz();
pintarAvisos();
$('vozSel').addEventListener('click',function(){if(!vozes.length)return;var i=vozes.indexOf(vozPt);vozPt=vozes[(i+1)%vozes.length];vozNome=vozPt.name;LS.set('jarvis.vozNome',vozNome);pintarVozNome();falar('Olá, '+NOME+'. Esta é a voz '+vozPt.name.replace(/^(Microsoft|Google)\s+/,'').replace(/\s*\(.*$/,'')+'. O deploy do Claude subiu no YouTube.','voz')});
// ---------- conversa com o bot (o que estiver na tela vai junto) ----------
var CJ={ult:null,esperando:false};
function ctxTela(){if(!D)return'';var c=contagem(),f=$('folha').classList.contains('aberta')?$('fTit').textContent:'';
  var al=(D.alertas||[]).slice(0,8).map(function(a){return a.nivel+': '+a.texto}).join('; ');
  return(f?'detalhe aberto: '+f+'. ':'')+c.ok+' de '+c.total+' sistemas em ordem, '+c.erros+' erros, '+c.avisos+' avisos. Alertas: '+(al||'nenhum')}
function semMarcas(t){return String(t).replace(/\[([^\]]+)\]\([^)]+\)/g,'$1').replace(/https?:\/\/\S+/g,'link').replace(/[*#_>|\x60]+/g,' ').replace(/\s+/g,' ').trim()}
async function chatLerJ(){try{var r=await fetch('/api/painel/chat?desde='+(CJ.ult||0),{cache:'no-store',credentials:'same-origin'}),j=await r.json();
  var ms=j.msgs||[];if(CJ.ult===null){CJ.ult=ms.length?ms[ms.length-1].n:0;return}
  ms.forEach(function(m){CJ.ult=m.n;if(m.quem==='bot'){if(/^\S*\s*\S+ — job #\d+/.test(m.texto)){$('status').textContent='pensando…';$('resposta').textContent='O bot está pensando (pedido #'+((m.texto.match(/#(\d+)/)||[])[1]||'?')+')…';return}CJ.esperando=false;$('pergBt').disabled=false;var t=semMarcas(String(m.texto).replace(/^\S*\s*#\d+ \S+ · /,''));falar(t,'resposta do bot',t.length>900?t.slice(0,900)+'… o resto está escrito na tela.':t)}})}catch(e){}}
$('perg').addEventListener('submit',async function(ev){ev.preventDefault();var x=$('pergTxt'),t=x.value.trim();if(!t)return;
  $('resposta').textContent='você: '+t+' — perguntando ao bot…';$('status').textContent='pensando';$('pergBt').disabled=true;CJ.esperando=true;
  try{var r=await fetch('/api/painel/chat',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Painel':'1'},body:JSON.stringify({texto:t,contexto:ctxTela(),voz:true})}),j={};try{j=await r.json()}catch(e){}
    if(!r.ok){$('pergBt').disabled=false;CJ.esperando=false;falar(j.erro||('Não consegui enviar: HTTP '+r.status),'erro');return}x.value=''}catch(e){$('pergBt').disabled=false;falar('Não consegui enviar: '+e.message,'erro')}});
chatLerJ();setInterval(chatLerJ,3000);
// Alertas novos (depois da primeira leitura) viram fala, uma vez cada.
function vozNovos(al){var novos=al.filter(function(a){return!falados[a.chave]});novos.forEach(function(a){falados[a.chave]=1});if(novos.length&&partiu)falar('Atenção. '+novos.slice(0,3).map(function(a){return a.texto}).join('. ')+'.','alerta novo')}
// ---------- dados ----------
async function ler(){try{var r=await fetch('/api/painel',{cache:'no-store',credentials:'same-origin'});
  if(r.status===401){location.href='/login';return}
  if(!r.ok)throw new Error('HTTP '+r.status);D=await r.json();
  if(primeira){(D.alertas||[]).forEach(function(a){falados[a.chave]=1});primeira=false}else vozNovos(D.alertas||[]);
  desenhar()}catch(e){$('ver').textContent='sem conexão com o bot ('+e.message+') — tento de novo em 15 s'}}
// ---------- relógio ----------
function relogio(){var d=new Date();$('relogio').textContent=d.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit',second:'2-digit'});$('data').textContent=d.toLocaleDateString('pt-BR',{weekday:'long',day:'2-digit',month:'long'})}
relogio();setInterval(relogio,1000);
// ---------- núcleo (canvas) ----------
var cv=$('cv'),cx=cv.getContext&&cv.getContext('2d');
function ajustar(){var r=cv.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1);cv.width=Math.max(200,r.width*dpr);cv.height=Math.max(200,r.height*dpr)}
addEventListener('resize',ajustar);ajustar();
var ANEIS=[{r:.84,v:.18,seg:64,w:2,gap:.35},{r:.74,v:-.42,seg:6,w:6,gap:.5},{r:.64,v:.9,seg:24,w:3,gap:.3}];
var t0=performance.now(),visivel=true;
document.addEventListener('visibilitychange',function(){visivel=!document.hidden;if(visivel)requestAnimationFrame(quadro)});
function quadro(agora){if(!visivel||!cx)return;var t=(agora-t0)/1000,W=cv.width,H=cv.height,R=Math.min(W,H)/2,X=W/2,Y=H/2,k=W/520;
  var erro=D&&alertasAbertos().some(function(a){return a.nivel==='erro'}),cor=erro?'255,93,108':'95,227,255';
  cx.clearRect(0,0,W,H);var pulso=REDUZ?.7:.55+.45*(.5+.5*Math.sin(t*2.1));
  var g=cx.createRadialGradient(X,Y,0,X,Y,R*.62);g.addColorStop(0,'rgba(160,240,255,'+(.30*pulso)+')');g.addColorStop(.6,'rgba('+cor+','+(.12*pulso)+')');g.addColorStop(1,'rgba(0,0,0,0)');
  cx.fillStyle=g;cx.beginPath();cx.arc(X,Y,R*.62,0,7);cx.fill();
  ANEIS.forEach(function(a,i){var rot=REDUZ?i:t*a.v,rr=R*a.r,passo=Math.PI*2/a.seg;cx.beginPath();
    for(var s=0;s<a.seg;s++){var ini=rot+s*passo;cx.moveTo(X+Math.cos(ini)*rr,Y+Math.sin(ini)*rr);cx.arc(X,Y,rr,ini,ini+passo*(1-a.gap))}
    cx.lineWidth=a.w*3.5*k;cx.strokeStyle='rgba('+cor+','+(.10+.10*pulso)+')';cx.stroke();
    cx.lineWidth=a.w*k;cx.strokeStyle=i===1?'rgba(232,247,255,.9)':'rgba('+cor+','+(.6+.35*pulso)+')';cx.stroke()});
  cx.strokeStyle='rgba('+cor+',.25)';cx.lineWidth=k;cx.beginPath();
  for(var s=0;s<120;s++){var an=s*Math.PI/60-(REDUZ?0:t*.05),r1=R*.9,r2=R*(s%10?.92:.95);cx.moveTo(X+Math.cos(an)*r1,Y+Math.sin(an)*r1);cx.lineTo(X+Math.cos(an)*r2,Y+Math.sin(an)*r2)}
  cx.stroke();
  if(falando||agora<ondaAte){for(var q=0;q<2;q++){cx.beginPath();for(var p=0;p<=180;p++){var b=p/180*Math.PI*2,amp=R*.035*(Math.sin(b*6+t*9+q*2)*.6+Math.sin(b*11-t*13)*.4)*(.6+.4*Math.sin(t*7+q)),r=R*(.55+q*.035)+amp,x=X+Math.cos(b)*r,y=Y+Math.sin(b)*r;if(p)cx.lineTo(x,y);else cx.moveTo(x,y)}
    cx.strokeStyle=q?'rgba(232,247,255,.45)':'rgba('+cor+',.85)';cx.lineWidth=2*k;cx.stroke()}}
  requestAnimationFrame(quadro)}
requestAnimationFrame(quadro);
// ---------- partida (~3 s) ----------
function espera(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function partida(){await ler();var c=D?contagem():null;
  var linhas=['> Inicializando…','> Sistemas no ar. ('+(c?c.ok+' de '+c.total+' em ordem':'sem leitura')+')','> '+saudacao()+', '+NOME+'.'],pre=$('partidaTxt');
  if(REDUZ){pre.textContent=linhas.join('\n');await espera(800)}
  else for(var i=0;i<linhas.length;i++){for(var j=0;j<=linhas[i].length;j++){pre.textContent=linhas.slice(0,i).join('\n')+(i?'\n':'')+linhas[i].slice(0,j);await espera(22)}await espera(380)}
  $('partida').classList.add('fim');document.body.classList.remove('partindo');partiu=true;
  var hs=decodeURIComponent(location.hash.slice(1));if(/^(sis|term):[\w-]+(:responder)?$/.test(hs))abrirDet(hs.replace(/:responder$/,''));
  if(/^term:/.test(hs)&&!$('folha').classList.contains('aberta')){fTexto='';$('fTit').textContent='Sessão fechada';$('fCorpo').innerHTML='<p class="exp">'+(D?'Esta sessão não está mais aberta nesta máquina, então não dá para responder por aqui.':'O painel ainda não conseguiu ler as sessões. Recarregue a página em alguns segundos.')+'</p>'+(D?'<div id="fechou"></div><p class="dica">Para continuar o assunto, abra um terminal novo. <a href="/central#esperando">Voltar à Central</a></p>':'');$('folha').classList.add('aberta');$('fFechar').focus();
    if(D)fetch('/api/painel/esperando/detalhe?sessao='+encodeURIComponent(hs.split(':')[1]),{cache:'no-store',credentials:'same-origin'}).then(function(r){return r.ok?r.json():null}).then(function(j){var f=$('fechou');if(j&&f)f.innerHTML=j.blocos.map(function(b){return'<h4>'+esc(b.t)+'</h4><p class="exp" style="white-space:pre-wrap">'+esc(b.x)+'</p>'}).join('')}).catch(function(){})}
  // Vindo de "Esperando você" da Central: já na conversa, com Assumir à vista (assumir continua pedindo confirmação).
  if(/:responder$/.test(hs)&&$('bConv')){$('bConv').click();$('conv').style.minHeight='55vh';$('bConv').closest('p').previousElementSibling.scrollIntoView()}
  if(D)falar(saudacao()+', '+NOME+'. '+(c.erros?plural(c.erros,'erro pedindo','erros pedindo')+' atenção.':'Sistemas no ar.'),'online');
  setInterval(ler,15000)}
`+JARVIS_EXTRA_JS+JARVIS_TEMP_JS+String.raw`
partida();
})();`;

export const JARVIS_HTML = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<title>JARVIS — Painel INEMA</title>${PWA_HEAD}
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark">
<style>${JARVIS_CSS}</style></head>
<body class="partindo">
<div id="partida" aria-hidden="true"><pre id="partidaTxt"></pre></div>
<div class="app">
  <header>
    <span class="marca">JARVIS · INEMA</span>
    <span class="ver" id="ver">carregando…</span>
    <span class="data" id="data"></span>
    <span class="relogio" id="relogio">--:--</span>
    <span class="seg" role="group" aria-label="Como mostrar os sistemas"><button type="button" data-modo="lista" aria-pressed="true">Lista</button><button type="button" data-modo="icones" aria-pressed="false">Ícones</button><button type="button" data-modo="graficos" aria-pressed="false">Gráficos</button></span>
    <a class="selo" href="/central" style="text-decoration:none">Painel novo</a><!--MOSAICO-->
    <button class="selo" id="voz" type="button" aria-pressed="true">Voz: ligada</button>
    <button class="selo" id="vel" type="button" title="Velocidade da fala (clique para trocar)">Velocidade: 1,3×</button>
    <button class="selo" id="vozSel" type="button">Voz: …</button>
    <span id="sair" hidden><form class="in" method="post" action="/logout"><button class="selo" type="submit">Sair</button></form></span>
  </header>
  <main>
    <section class="painel" aria-labelledby="hSis">
      <h2 id="hSis">Sistemas</h2>
      <p class="sub" id="subSis">lendo…</p>
      <div class="rolar">
        <div id="vis" class="oculto"></div>
        <div id="modoLista">
          <ul class="lista" id="listaSis"></ul>
          <h3>Sessões do Claude</h3><ul class="lista" id="listaSes"></ul>
          <h3>Próximos timers</h3><ul class="lista" id="listaTim"></ul>
          <h3>Últimos publicados</h3><ul class="lista" id="listaPub"></ul>
        </div>
      </div>
    </section>
    <section class="nucleo" aria-label="Núcleo do Jarvis">
      <canvas id="cv" width="520" height="520" aria-hidden="true"></canvas>
      <div class="centro"><div class="nomeia">JARVIS</div><div class="status" id="status">inicializando</div></div>
      <div class="contas" id="contas"></div>
    </section>
    <section class="painel" aria-labelledby="hEsp">
      <h2 id="hEsp">Esperando você</h2>
      <p class="sub" id="subEsp">lendo…</p>
      <div class="rolar"><ul class="lista esp" id="listaEsp"></ul></div>
      <p class="aviso-rod">Visto deixa na lista, apagado, sem cobrar. Depois esconde por 3 h. Feito tira da lista até o erro surgir de novo. Fica neste navegador; nada é executado.</p>
    </section>
  </main>
  <footer>
    <div class="resposta" id="resposta" aria-live="polite"></div>
    <form class="perg" id="perg"><span class="pr">?</span><input id="pergTxt" maxlength="4000" autocomplete="off" placeholder="Pergunte ao Jarvis sobre qualquer coisa do painel (o que está na tela vai junto)" aria-label="Pergunta ao Jarvis"><button type="submit" id="pergBt">Perguntar</button></form>
    <div class="barra" role="toolbar" aria-label="Atalhos">
      <span class="pr">&gt;_</span>
      <button type="button" data-cmd="bomdia">Bom dia<kbd>1</kbd></button>
      <button type="button" data-cmd="status">Status<kbd>2</kbd></button>
      <button type="button" data-cmd="espera">O que espera<kbd>3</kbd></button>
      <button type="button" data-cmd="foco" id="bFoco" aria-pressed="false">Modo foco<kbd>4</kbd></button>
      <button type="button" data-cmd="modo" id="bModo">Trocar visão<kbd>5</kbd></button>
      <button type="button" data-cmd="avisos" id="bAvisos" aria-pressed="false">Avisos: desligados<kbd>6</kbd></button>
    </div>
  </footer>
</div>
<div class="folha" id="folha" role="dialog" aria-modal="true" aria-labelledby="fTit"><div class="cx"><div class="cab"><h2 id="fTit"></h2><button type="button" class="fch" id="fFalar">Falar</button><button type="button" class="fch" id="fFechar">Fechar (Esc)</button></div><div id="fCorpo"></div></div></div>
<script>${JARVIS_JS}</script>
</body></html>`;

/** O endereço do Mosaico (todos os terminais) vem do .env: PAINEL_MOSAICO_URL. Vazio ou inválido = sem link. */
export function jarvisHtml(url = process.env.PAINEL_MOSAICO_URL ?? ''): string {
  const link = /^https?:\/\/[\w.:/-]+$/.test(url)
    ? `\n    <a class="selo" href="${url}" target="_blank" rel="noopener" style="text-decoration:none" title="Todos os terminais ao vivo (nesta máquina ou com o Tailscale ligado)">Terminais</a>` : '';
  return JARVIS_HTML.replace('<!--MOSAICO-->', link);
}
