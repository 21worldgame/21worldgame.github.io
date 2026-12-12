// Guarda contra script injetado: Tampermonkey, Violentmonkey, Greasemonkey, extensões e "cole isto no console".
// Como o Tampermonkey age (tampermonkey.net/documentation.php e developer.chrome.com, API userScripts):
//  - @run-at document-start: o script entra "o quanto antes", antes do jogo;
//  - @sandbox raw (o padrão): roda no MESMO mundo da página. Vê window, pode trocar fetch/WebSocket e até fazer
//    import('./store.js'), que devolve o MESMO módulo do jogo, com o estado vivo (G.S) para mexer;
//  - @sandbox DOM / mundo isolado: não vê o JavaScript da página, só o HTML. Aí ele clica nos botões por código;
//  - GM_xmlhttpRequest sai pelo fundo da extensão, fora da página: chamada direta ao servidor não passa por aqui.
// Esta guarda só atrapalha. Quem segura de verdade é o servidor (teto-dinheiro.sql, compras-servidor.sql):
//  1) clique ou tecla feito por código (isTrusted = false) longe de um toque de verdade: barrado; 5 barrados = trava;
//  2) dinheiro ou fichas que SOBEM com código de fora na pilha de chamadas (Error.stack): a subida é recusada e trava.
//     Isso pega o import('./store.js') e as funções do jogo chamadas pelo script, porque o script fica no fundo da pilha;
//  3) iscas: variáveis globais com nome de "estado do jogo" (devolvem um estado falso) e um botão "resgatar tudo"
//     invisível. Gente não alcança nenhum dos dois; quem mexe é robô.
// Detectou: a mesma trava do devguard.js (tela parada, G.devtools: para de gravar na nuvem, registro no diário, kind 'script').
// Não age para o administrador nem no computador local.
import { G } from './store.js';
import { caught, off } from './devguard.js';

const TIT = 'Programa de trapaça detectado';
const TXT = 'A Polícia Federal do 21 World flagrou um programa mexendo no jogo por fora (Tampermonkey, extensão ou código colado no navegador).';
const pega = why => caught(why, 'script', TIT, TXT);

// ---------- quem está na pilha de chamadas ----------
const NE = Error;   // ponytail: script que troca o Error antes do jogo carregar engana isto; o servidor cobre
const OK = [location.origin, 'https://cdn.jsdelivr.net', 'https://cdnjs.cloudflare.com', 'https://challenges.cloudflare.com'].map(o => o + '/');

function pilha() {
  // prepareStackTrace e stackTraceLimit são como se esconde a pilha: desliga os dois só durante a leitura
  const lim = NE.stackTraceLimit, pst = NE.prepareStackTrace;
  try { NE.stackTraceLimit = 80; NE.prepareStackTrace = undefined; return String(new NE().stack || ''); }
  catch { return null; }   // trancados por alguém (não-graváveis)
  finally { try { NE.stackTraceLimit = lim; NE.prepareStackTrace = pst; } catch {} }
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

// ---------- 2) dinheiro e fichas vigiados ----------
const VIGIA = ['money', 'chips'];
function arma(s) {
  if (!s || typeof s !== 'object') return s;
  for (const k of VIGIA) {
    const d = Object.getOwnPropertyDescriptor(s, k);
    if (d && !('value' in d)) continue;   // já armado
    let v = d?.value;
    Object.defineProperty(s, k, {
      enumerable: true, configurable: false,   // não dá para trocar por um valor comum com defineProperty/delete
      get: () => v,
      set: n => {
        if (typeof n === 'number' && n > v && !off()) { const f = intruso(); if (f) return pega(`${k === 'money' ? 'dinheiro' : 'fichas'} subiu por código de fora: ${f}`); }
        v = n;
      },
    });
  }
  return s;
}
let atual = arma(G.S);
Object.defineProperty(G, 'S', {
  enumerable: true, configurable: false,
  get: () => atual,
  set: s => {   // o jogo troca o save inteiro ao carregar da nuvem ou recomeçar; um script de fora não
    if (!off()) { const f = intruso(); if (f) return pega(`trocou o save inteiro por código de fora: ${f}`); }
    atual = arma(s);
  },
});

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

// ---------- 3) iscas ----------
const falso = { money: 10000, chips: 0, month: 1, lands: [], herd: [] };   // estado de mentira: quem escreve aqui não ganha nada
for (const k of ['jogo', 'game', 'estado', 'state', 'gameState', 'player', 'save21', 'world21']) {
  if (k in window) continue;
  Object.defineProperty(window, k, {
    enumerable: false, configurable: false,
    get() { if (!off()) { const f = intruso(); if (f) pega(`procurou o estado do jogo em window.${k} (${f})`); } return falso; },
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
