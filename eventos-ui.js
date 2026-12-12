// Faixa dos eventos ao vivo (eventos.js): aviso com antecedência, contagem, presença e entrega automática do prêmio.
// A faixa fica no alto de todas as abas. Durante o evento conta o tempo com o jogo aberto e visível; ao chegar em NEED,
// o prêmio entra na conta (livro-caixa + aviso) e fica marcado em s.evGot para não pagar duas vezes.
import * as EV from './eventos.js';
import * as P from './progress.js';
import * as Live from './live.js';
import { G, $, esc, brl, say, save, note, badge, confetti, levelUp } from './store.js';

const mmss = ms => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h ? `${h}h${String(m).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`; };
let strip = null, lastTick = 0;
function box() {
  if (strip?.isConnected) return strip;
  const main = document.querySelector('main.container'); if (!main) return null;
  strip = document.createElement('div'); strip.id = 'ev-strip'; strip.className = 'ev-strip'; strip.setAttribute('role', 'status'); strip.hidden = true;
  main.prepend(strip); return strip;
}
function deliver(s, e) {
  const p = EV.prize(e.type, s.level);
  if (p.money) s.money += p.money;
  if (p.chips) s.chips = (s.chips || 0) + p.chips;
  if (p.xp) P.addXp(s, p.xp).forEach(levelUp);
  (s.evGot ??= []).push(e.id); s.evGot = s.evGot.slice(-30);
  note(`TV 21 ao vivo: ${e.type.name} das ${EV.hora(e.h)}, prêmio por estar online`, p.money || 0);
  badge(`${e.type.icon} ${e.type.name}`, `Você ganhou ${EV.prizeTxt(p, brl)} por estar online no evento. Já está na sua conta.`, 'mission');
  confetti(80); save();
}
function tick() {
  const s = G.S, el = box(); if (!s || !el) return;
  const t = Live.now(), e = EV.at(t), dt = Math.min(5000, Math.max(0, t - (lastTick || t))); lastTick = t;
  if (!e) { el.hidden = true; return; }
  const got = (s.evGot || []).includes(e.id), p = EV.prize(e.type, s.level), pz = EV.prizeTxt(p, brl);
  // avisos com antecedência (1 vez cada por evento, para quem está com o jogo aberto)
  const seen = (s.evWarn ??= {});
  for (const key of Object.keys(seen)) if (!key.startsWith(`${e.id}:`)) delete seen[key];
  const due = EV.ALERTAS.filter(([ms, k]) => !seen[`${e.id}:${k}`] && t >= e.start - ms && (k === 'go' ? e.live : !e.live)).map(([, k]) => k);
  due.forEach(k => { seen[`${e.id}:${k}`] = 1; });
  const k = due.at(-1);   // abriu o jogo em cima da hora: só o aviso mais recente, sem repetir os anteriores
  if (k) {
    if (!got) say(k === 'go' ? `🔴 AO VIVO: ${e.type.icon} ${e.type.name} começou! Fique ${EV.NEED / 60e3} minutos com o jogo aberto e ganhe ${pz}.` : `⏰ TV 21: ${e.type.icon} ${e.type.name} às ${EV.hora(e.h)} (falta ${k === '1h' ? '1 hora' : '15 minutos'}). Esteja online e ganhe ${pz}.`);
  }
  if (e.live && !got && !document.hidden) {
    const on = (s.evOn ??= {}); for (const k of Object.keys(on)) if (k !== e.id) delete on[k];
    on[e.id] = (on[e.id] || 0) + dt;
    if (on[e.id] >= EV.NEED) deliver(s, e);
  }
  const prog = Math.min(1, (s.evOn?.[e.id] || 0) / EV.NEED);
  if (e.live) {
    el.hidden = false; el.className = `ev-strip is-live${got ? ' is-got' : ''}`;
    el.innerHTML = `<span class="ev-strip__tag">🔴 AO VIVO</span><b class="ev-strip__t">${e.type.icon} ${esc(e.type.name)}</b>
      <span class="ev-strip__m">${got ? `✅ você já ganhou ${esc(pz)}` : `fique online e ganhe <b>${esc(pz)}</b>`}</span>
      ${got ? '' : `<span class="ev-strip__bar" aria-label="presença no evento"><i style="width:${Math.round(prog * 100)}%"></i></span><span class="ev-strip__c">${mmss(EV.NEED - (s.evOn?.[e.id] || 0))}</span>`}
      <span class="ev-strip__end">termina em ${mmss(e.end - t)}</span>`;
  } else if (e.start - t <= EV.AVISO) {
    el.hidden = false; el.className = `ev-strip is-soon${e.start - t <= 15 * 60e3 ? ' is-hot' : ''}`;
    el.innerHTML = `<span class="ev-strip__tag">⏰ HOJE ÀS ${EV.hora(e.h)}</span><b class="ev-strip__t">${e.type.icon} ${esc(e.type.name)}</b>
      <span class="ev-strip__m">esteja online e ganhe <b>${esc(pz)}</b></span><span class="ev-strip__c">começa em ${mmss(e.start - t)}</span>`;
  } else el.hidden = true;
}
setInterval(tick, 1000);
// para a página inicial e a TV: o próximo evento como reportagem (home-ui.js)
export function slide(s, t = Live.now()) {
  const e = EV.at(t); if (!e || (!e.live && e.start - t > EV.AVISO)) return null;
  const pz = EV.prizeTxt(EV.prize(e.type, s?.level), brl);
  return { img: 'assets/photo-vegas.webp', tag: e.live ? '🔴 AO VIVO NA TV 21' : `⏰ hoje às ${EV.hora(e.h)}`, title: `${e.type.icon} ${e.type.name}${e.live ? ' acontecendo agora' : ` às ${EV.hora(e.h)}`}`,
    lead: `${e.live ? 'Está valendo!' : 'Prepare-se.'} Quem ficar ${EV.NEED / 60e3} minutos com o jogo aberto durante o evento ganha ${pz}, direto na conta, sem precisar pedir. Todo dia às ${EV.SLOTS.map(EV.hora).join(', ')}.` };
}
