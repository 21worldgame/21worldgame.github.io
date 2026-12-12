// Guarda contra script injetado: Tampermonkey, Violentmonkey, Greasemonkey, extensões e "cole isto no console".
// Como o Tampermonkey age (tampermonkey.net/documentation.php e developer.chrome.com, API userScripts):
//  - @run-at document-start: o script entra "o quanto antes", antes do jogo; o padrão (document-idle) entra DEPOIS do jogo;
//  - @sandbox raw (o padrão): roda no MESMO mundo da página. Vê window, pode trocar Math.random, Date.now, setTimeout,
//    fetch, e até fazer import('./store.js'), que devolve o MESMO módulo do jogo, com o estado vivo (G.S) para mexer;
//  - @sandbox DOM / mundo isolado: não vê o JavaScript da página, só o HTML. Aí ele clica nos botões por código;
//  - GM_xmlhttpRequest sai pelo fundo da extensão, fora da página: chamada direta ao servidor não passa por aqui.
// Esta guarda só atrapalha. Quem segura de verdade é o servidor (teto-dinheiro.sql, compras-servidor.sql):
//  1) clique ou tecla feito por código (isTrusted = false) longe de um toque de verdade: barrado; 5 barrados = trava.
//     Clicador automático (toques de verdade, mas com ritmo de máquina: mesmo ponto, mesmo intervalo) também trava;
//  2) dinheiro, fichas, XP e horas jogadas que SOBEM com código de fora na pilha de chamadas (Error.stack): recusado e trava.
//     Pega o import('./store.js') e as funções do jogo chamadas pelo script, porque o script fica no fundo da pilha;
//  3) sorteio e relógio: Math.random e Date.now vêm de uma janela limpa (iframe em branco, onde o script não mexeu) e ficam
//     trancados; setTimeout, fetch, JSON e afins ficam trancados como estão. Roleta, aviator, 21 e corrida não dão para
//     viciar. Relógio acelerado (speed hack) é medido contra o relógio da janela limpa;
//  4) a conexão do jogo com o servidor (Auth.sbClient) só atende o código do jogo;
//  5) iscas: variáveis globais com nome de "estado do jogo" (devolvem um estado falso) e um botão "resgatar tudo"
//     invisível. Gente não alcança nenhum dos dois; quem mexe é robô.
// Detectou: a mesma trava do devguard.js (tela parada, G.devtools: para de gravar na nuvem, registro no diário, kind 'script').
// Não age para o administrador nem no computador local.
import { G } from './store.js';
import * as Auth from './auth.js';
import { caught, off, LOCAL } from './devguard.js';

const TIT = 'Programa de trapaça detectado';
const TXT = 'A Polícia Federal do 21 World flagrou um programa mexendo no jogo por fora (Tampermonkey, extensão ou código colado no navegador).';
const pega = why => caught(why, 'script', TIT, TXT);

// ---------- janela limpa: funções do navegador como vieram de fábrica ----------
let PR = null;
try {
  const f = document.createElement('iframe');
  f.style.display = 'none'; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = '';
  document.documentElement.append(f);
  PR = f.contentWindow;   // ponytail: script que também entra em iframe em branco engana isto; o servidor cobre
} catch {}
const toStr = PR?.Function.prototype.toString || Function.prototype.toString;
const nativo = (fn, nome) => { try { return typeof fn === 'function' && /\{\s*\[native code\]\s*\}\s*$/.test(toStr.call(fn)) && (!nome || fn.name === nome); } catch { return false; } };

// ---------- quem está na pilha de chamadas ----------
const NE = Error;   // ponytail: script que troca o Error antes do jogo carregar engana isto; o servidor cobre
const OK = [location.origin, 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://challenges.cloudflare.com'].map(o => o + '/');

function pilha() {
  // prepareStackTrace e stackTraceLimit são como se esconde a pilha: neutraliza os dois só durante a leitura
  const lim = NE.stackTraceLimit, pst = NE.prepareStackTrace;
  try { NE.stackTraceLimit = 80; if (pst !== undefined) NE.prepareStackTrace = undefined; return String(new NE().stack || ''); }
  catch { return null; }   // trancados por alguém (não-graváveis)
  finally { try { NE.stackTraceLimit = lim; if (pst !== undefined) NE.prepareStackTrace = pst; } catch {} }
}

// lugares (arquivos) da pilha. Chrome: "at f (url:1:2)", "at url:1:2", "at <anonymous>:1:2"; Firefox/Safari: "f@url:1:2"
export function lugares(st) {
  const out = [];
  for (const ln of st.split('\n')) { const m = ln.match(/(\S+?):\d+:\d+\)?\s*$/); if (m) out.push(m[1].replace(/^\(/, '').replace(/^[^/]*@/, '')); }
  return out;
}

// '' = só código do jogo (e das bibliotecas dele). Senão, o primeiro lugar de fora.
export function intruso(st = pilha()) {
  if (st == null) return 'pilha trancada';
  const ls = lugares(st);
  if (!ls.some(l => l.startsWith(OK[0]))) return 'pilha escondida';   // nem a própria guarda aparece: alguém mexeu
  const f = ls.find(l => !OK.some(o => l.startsWith(o)));
  return f ? f.slice(0, 120) : '';
}
const deFora = () => !off() && intruso();

// ---------- 2) dinheiro, fichas, XP e horas vigiados ----------
const VIGIA = { money: 'dinheiro', chips: 'fichas', xp: 'XP', playMs: 'horas jogadas' };
function arma(s) {
  if (!s || typeof s !== 'object') return s;
  for (const k in VIGIA) {
    const d = Object.getOwnPropertyDescriptor(s, k);
    if (d && !('value' in d)) continue;   // já armado
    let v = d?.value;
    try {
      Object.defineProperty(s, k, {
        enumerable: true, configurable: false,   // não dá para trocar por um valor comum com defineProperty/delete
        get: () => v,
        set: n => { if (typeof n === 'number' && n > v) { const f = deFora(); if (f) return pega(`${VIGIA[k]} subiu por código de fora: ${f}`); } v = n; },
      });
    } catch { pega(`${VIGIA[k]} trancado por fora`); }
  }
  return s;
}
let atual = arma(G.S);
try {
  Object.defineProperty(G, 'S', {
    enumerable: true, configurable: false,
    get: () => atual,
    set: s => { const f = deFora(); if (f) return pega(`trocou o save inteiro por código de fora: ${f}`); atual = arma(s); },   // o jogo troca o save ao carregar da nuvem ou recomeçar; script não
  });
} catch { setTimeout(() => pega('estado do jogo trancado por fora'), 8000); }

// ---------- 3) sorteio, relógio e funções do navegador trancados ----------
// trancado = getter que devolve a função boa; quem tenta trocar depois não consegue. grave: tentar trocar já é trapaça
// (sorteio, relógio e timers); os outros só recusam calado, porque extensão comum também mexe neles
const tranca = (o, k, v = o[k], grave = false) => {
  try { Object.defineProperty(o, k, { configurable: false, enumerable: false, get: () => v, set: () => { if (grave && !off()) pega(`tentou trocar ${k} com o jogo aberto`); } }); return true; } catch { return false; }
};
const suspeitas = [];
if (!LOCAL && PR) {
  // sorteio e relógio: troca pelos da janela limpa (são funções puras, valem em qualquer janela) e tranca
  if (!nativo(Math.random, 'random')) suspeitas.push('Math.random');
  // script que entra também em iframe deixa a janela limpa suja: aí o sorteio sai do crypto (se esse estiver limpo)
  const gv = nativo(crypto.getRandomValues, 'getRandomValues') ? crypto.getRandomValues.bind(crypto) : null, u = new Uint32Array(2);
  const rnd = nativo(PR.Math.random, 'random') ? PR.Math.random : gv ? () => (gv(u), (u[0] * 2 ** 21 + (u[1] >>> 11)) / 2 ** 53) : Math.random;
  if (!tranca(Math, 'random', rnd, true)) suspeitas.push('Math.random trancado');
  tranca(Date, 'now', PR.Date.now, true);   // extensão de privacidade que arredonda o relógio volta ao normal; não é trapaça
  if (!nativo(crypto.getRandomValues, 'getRandomValues')) suspeitas.push('crypto.getRandomValues');
  else tranca(Crypto.prototype, 'getRandomValues', Crypto.prototype.getRandomValues, true);
  if (!NE.prepareStackTrace) tranca(NE, 'prepareStackTrace', undefined, true);   // ninguém mais esconde a pilha
  // o resto fica como está (pode ser de extensão comum), só não aceita troca depois que o jogo abriu
  for (const [o, k, grave] of [[window, 'setTimeout', 1], [window, 'setInterval', 1], [window, 'requestAnimationFrame', 1], [Performance.prototype, 'now', 1],
    [window, 'fetch'], [JSON, 'parse'], [JSON, 'stringify'], [Function.prototype, 'toString'], [XMLHttpRequest.prototype, 'open'], [XMLHttpRequest.prototype, 'send'], [WebSocket.prototype, 'send'], [EventTarget.prototype, 'dispatchEvent']]) {
    if (nativo(o[k], k)) tranca(o, k, o[k], !!grave);
  }
}

// relógio acelerado: um setInterval de 1 s conta as batidas; a janela limpa mede o tempo de verdade
if (!LOCAL && PR) {
  let bat = 0, t0 = PR.performance.now();
  setInterval(() => { bat++; }, 1000);
  PR.setInterval(() => {
    if (suspeitas.length && !off()) pega(`trocou o sorteio do jogo (${suspeitas.join(', ')})`);
    const t = PR.performance.now(), dt = (t - t0) / 1000;
    if (bat > dt * 1.5 + 3 && !off()) pega(`relógio do jogo acelerado: ${bat} batidas em ${Math.round(dt)} s`);
    if (Math.abs(Date.now() - PR.Date.now()) > 5000 && !off()) pega('relógio do jogo adulterado');
    bat = 0; t0 = t;
  }, 15000);
}

// ---------- 4) conexão com o servidor: só para o código do jogo ----------
const SENS = new Set(['from', 'rpc', 'channel', 'removeChannel', 'removeAllChannels', 'getChannels', 'functions', 'storage', 'schema', 'auth', 'realtime', 'rest']);
Auth.onClient(c => new Proxy(c, {
  get(t, k) {
    if (SENS.has(k)) { const f = deFora(); if (f) { pega(`usou a conexão do jogo com o servidor por fora: ${f}`); throw new NE('bloqueado'); } }
    const v = Reflect.get(t, k, t);
    return typeof v === 'function' ? v.bind(t) : v;
  },
}));

// ---------- 1) clique e tecla feitos por código ----------
// O próprio jogo repassa toques (Enter no formulário, atalho do teclado, menu): isso acontece dentro de um toque de verdade,
// em poucos milissegundos. Campo de texto fica de fora: gerenciador de senha preenche o login por código.
const CAMPO = 'input, textarea, select, [contenteditable]';
let real = 0, robo = 0;
const filtro = e => {
  if (e.target?.closest?.('[data-isca]')) { e.stopImmediatePropagation(); e.preventDefault(); return pega('apertou o botão-isca invisível'); }
  if (e.isTrusted) { real = performance.now(); return; }
  if (off() || performance.now() - real < 80) return;
  if (e.type.startsWith('key') && e.target?.closest?.(CAMPO)) return;
  if (e.type === 'click' && e.target?.closest?.('[data-sub]')) return;   // abas que o jogo abre sozinho (convite de mesa pelo link)
  e.stopImmediatePropagation(); e.preventDefault();
  if (++robo >= 5) pega(`${robo} cliques feitos por código`);
};
for (const t of ['click', 'dblclick', 'auxclick', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'submit', 'keydown', 'keyup', 'keypress']) addEventListener(t, filtro, true);

// clicador automático: 30 cliques de verdade seguidos no mesmo ponto com o intervalo variando menos de 5 ms, ou mais de
// 25 por segundo. Dedo e mouse variam dezenas de ms e ninguém sustenta 25 cliques por segundo. Clique vindo do teclado (detail 0: Enter segurado repete no ritmo do sistema) fica de fora.
const ritmo = [];
addEventListener('click', e => {
  if (!e.isTrusted || !e.detail || off()) return;
  ritmo.push([performance.now(), e.screenX, e.screenY]);
  if (ritmo.length > 30) ritmo.shift();
  if (ritmo.length < 30) return;
  const iv = ritmo.slice(1).map((r, i) => r[0] - ritmo[i][0]);
  if (Math.max(...iv) > 1000) return;
  const md = iv.reduce((a, b) => a + b) / iv.length, dp = Math.sqrt(iv.reduce((a, b) => a + (b - md) ** 2, 0) / iv.length);
  const parado = ritmo.every(r => Math.abs(r[1] - ritmo[0][1]) < 2 && Math.abs(r[2] - ritmo[0][2]) < 2);
  if ((dp < 5 || md < 40) && parado) { ritmo.length = 0; pega(`clicador automático: 30 cliques no mesmo ponto a cada ${Math.round(md)} ms`); }
}, true);

// ---------- 5) iscas ----------
const falso = { money: 10000, chips: 0, month: 1, lands: [], herd: [] };   // estado de mentira: quem escreve aqui não ganha nada
for (const k of ['jogo', 'game', 'estado', 'state', 'gameState', 'player', 'save21', 'world21']) {
  if (k in window) continue;
  Object.defineProperty(window, k, {
    enumerable: false, configurable: false,
    get() { const f = deFora(); if (f) pega(`procurou o estado do jogo em window.${k} (${f})`); return falso; },
    set() {},
  });
}
const isca = () => {
  if (document.querySelector('[data-isca]')) return;
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'btn btn--gold'; b.dataset.act = 'claim-all'; b.dataset.isca = '1'; b.tabIndex = -1;
  b.setAttribute('aria-hidden', 'true'); b.textContent = 'resgatar tudo';
  b.style.cssText = 'position:absolute;left:-9999px;top:0;width:1px;height:1px;overflow:hidden;opacity:0';
  document.body.append(b);
};
if (document.body) isca(); else addEventListener('DOMContentLoaded', isca);
