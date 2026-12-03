// Brasileirão ao vivo (regras puras): Séries A, B e C, 20 clubes cada, 38 rodadas (turno e returno), uma rodada a cada 4 min.
// Tudo igual para todos os jogadores: a semente é o horário. Dá para apostar em qualquer jogo da próxima rodada.
// 1 min de pré-jogo (apostas abertas, relatório dos times), 2,5 min de jogo ao vivo (90 minutos), 30 s de resultado.
// As odds saem do mesmo modelo que simula o jogo, com 7% de margem da casa: ninguém tem vantagem garantida.
import { CLUBS } from './futebol.js';
import * as CY from './ciclo.js';   // ciclo do mercado: cota de TV

export const PRE = 60000, LIVE = 150000, POST = 30000, SLOT = PRE + LIVE + POST, ROUNDS = 38, MARGIN = 0.07;
export const DIVS = ['Série A', 'Série B', 'Série C'];
export const PER_DIV = 10, PER_SLOT = PER_DIV * 3, BET_V = 2;
export const MIN_BET = 10, MAX_BET = 20000, EPOCH = Date.UTC(2026, 10, 1);

export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const slotOf = now => Math.floor((now - EPOCH) / SLOT);
// dificuldade extrema (v231, jogos a partir de 25/11/2026 00:00 de Brasília; os anteriores ficam como estavam, a tabela não muda):
// no campo, o favorito vale bem menos do que o papel diz e cada time tem o "dia" dele (sorteado, ninguém vê antes);
// as odds continuam saindo do papel, com margem maior. Placar exato vai até 4 x 4, sem "outro placar".
export const HARD_FROM = Math.floor((Date.UTC(2026, 10, 25, 3) - EPOCH) / SLOT), HARD_MARGIN = 0.4;
const day = (e, sd) => Math.exp((e() - 0.5) * 2 * sd);   // fator do dia: 1 = normal
function field(h, a, e) {   // médias reais do jogo: diferença de força quase some (1/10) e dia de cada time
  const d = (h.r - a.r) / 25, gh = day(e, 1.2), ga = day(e, 1.2), c = day(e, 0.7), y = day(e, 0.8);
  return { gh: 1.45 * Math.exp(0.3 * d) * gh, ga: 1.12 * Math.exp(-0.3 * d) * ga, ch: Math.max(2.5, 5.3 + 0.5 * d) * c * day(e, 0.3), ca: Math.max(2.5, 4.4 - 0.5 * d) * c * day(e, 0.3),
    yh: 1.9 * y * day(e, 0.3), ya: 2.3 * y * day(e, 0.3), sh: 12 + 2 * d, sa: 10 - 2 * d };
}
// jogo justo (a partir de FAIR_FROM; as rodadas anteriores ficam como estavam): a força volta a contar (12 pontos de diferença = ~35% mais gols)
// e o "dia" de cada time é bem menor. No modelo extremo 6,7% dos jogos tinham um time com 6 gols ou mais (7 x 1 toda semana); agora ~1%, como na vida real.
// Cada time tem ataque e defesa: o dono de clube leva o elenco e a tática dele (fut_escala no servidor, iguais em todo aparelho).
export const FAIR_FROM = 11818, FK = 12, FB = 0.3;
export function rates2(h, a) {
  const dh = ((h.att ?? h.r) - (a.def ?? a.r)) / FK, da = ((a.att ?? a.r) - (h.def ?? h.r)) / FK, d = (dh - da) / 2;
  return { gh: 1.4 * Math.exp(FB * dh), ga: 1.1 * Math.exp(FB * da), ch: Math.max(2.5, 5.3 + 0.5 * d), ca: Math.max(2.5, 4.4 - 0.5 * d), yh: 1.9, ya: 2.3, sh: Math.max(4, 12 + 2 * d), sa: Math.max(3, 10 - 2 * d) };
}
function field2(h, a, e) {
  const r = rates2(h, a), gh = day(e, 0.5), ga = day(e, 0.5), c = day(e, 0.5), y = day(e, 0.6);
  return { ...r, gh: r.gh * gh, ga: r.ga * ga, ch: r.ch * c * day(e, 0.3), ca: r.ca * c * day(e, 0.3), yh: r.yh * y * day(e, 0.3), ya: r.ya * y * day(e, 0.3) };
}
const real = (slot, h, a, e) => (slot >= FAIR_FROM ? field2(h, a, e) : slot >= HARD_FROM ? field(h, a, e) : rates(h, a));
// ---------- donos de clube: cada linha vale da rodada from_slot em diante (por até OWN_TTL rodadas, ~2 dias, se o dono sumir) ----------
// O servidor marca from_slot sempre numa rodada cujas apostas ainda não abriram: o dono não muda o time depois de ver as odds.
// Clube com mais de um dono: joga o elenco mais forte.
export const OWN_TTL = 720;
let OWN = new Map(), ownReady = false, ownVer = 0;
export const ownersReady = () => ownReady, ownersVer = () => ownVer;   // ownVer: quem guarda resultado calculado com os donos (futmundo) refaz quando muda
export function setOwners(rows) {
  OWN = new Map(); for (const r of rows) { if (!OWN.has(r.club)) OWN.set(r.club, []); OWN.get(r.club).push(r); }
  ownReady = true; ownVer++; cache.clear(); gCache.clear(); finCache.clear(); fixCache.clear();
  const fs0 = seasonOf(FAIR_FROM); for (const k of [...tabMap.keys()]) if (k >= fs0) tabMap.delete(k); for (const k of [...divMap.keys()]) if (k > fs0) divMap.delete(k);
}
export function eff(c, slot, home) {
  const rows = slot >= FAIR_FROM && OWN.get(c.n); if (!rows) return c;
  const last = new Map();   // a linha mais nova de cada dono que já vale nessa rodada
  for (const r of rows) if (r.from_slot <= slot && slot < r.from_slot + OWN_TTL) { const b = last.get(r.user_id); if (!b || r.from_slot > b.from_slot || (r.from_slot === b.from_slot && r.id > b.id)) last.set(r.user_id, r); }
  let top = null;
  for (const r of last.values()) {
    if (r.h_att == null) continue;   // dono vendeu o clube
    const x = home ? { att: +r.h_att, def: +r.h_def, form: r.h_form, style: r.h_style } : { att: +r.a_att, def: +r.a_def, form: r.a_form, style: r.a_style };
    if (!top || x.att + x.def > top.att + top.def) top = x;
  }
  return top ? { ...c, ...top, r: Math.round((top.att + top.def) / 2), own: true } : c;
}
export const slotStart = slot => EPOCH + slot * SLOT;
export function phase(slot, now) { const t = now - slotStart(slot); return t < PRE ? 'pre' : t < PRE + LIVE ? 'live' : 'post'; }
export const minuteAt = (slot, now) => Math.max(0, Math.min(90, Math.floor((now - slotStart(slot) - PRE) / (LIVE / 90))));
export const kickoffIn = (slot, now) => Math.max(0, slotStart(slot) + PRE - now);
export const seasonOf = slot => Math.floor(slot / ROUNDS), roundOf = slot => ((slot % ROUNDS) + ROUNDS) % ROUNDS;
// ---------- acesso e rebaixamento (a partir da temporada DYN): 4 sobem e 4 caem entre A, B e C, pela tabela final ----------
// Igual em todo aparelho (tudo sai das sementes). As divisões de cada temporada ficam guardadas no aparelho.
export const DYN = 291, UPDOWN = 4;
const BYN = new Map(CLUBS.flat().map(c => [c.n, c]));
const divMap = new Map(), tabMap = new Map();
const LSK = k => `21world.fut.${k}`;
const lsGet = k => { try { return JSON.parse(localStorage.getItem(LSK(k)) || 'null'); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(LSK(k), JSON.stringify(v)); } catch {} };
export function divsOf(season) {
  if (season <= DYN) return CLUBS;
  if (divMap.has(season)) return divMap.get(season);
  let k = season; while (k > DYN && !divMap.has(k)) { const j = lsGet(`div${k}`); if (j && j.every(l => l.every(n => BYN.has(n)))) { divMap.set(k, j.map(l => l.map(n => BYN.get(n)))); break; } k--; }
  for (let x = k + 1; x <= season; x++) {   // da última conhecida até a pedida, uma temporada por vez
    const [A, B, C] = seasonTables(x - 1).map(t => t.map(r => r.n)), Z = UPDOWN, n = A.length;
    const next = [[...A.slice(0, n - Z), ...B.slice(0, Z)], [...A.slice(n - Z), ...B.slice(Z, n - Z), ...C.slice(0, Z)], [...B.slice(n - Z), ...C.slice(Z)]];
    divMap.set(x, next.map(l => l.map(nm => BYN.get(nm)))); if (ownReady || x - 1 < seasonOf(FAIR_FROM)) lsSet(`div${x}`, next);
  }
  return divMap.get(season);
}
// tabela final de uma temporada já encerrada (as três séries), da melhor para a pior
export function seasonTables(season) {
  if (tabMap.has(season)) return tabMap.get(season);
  const j = season >= DYN ? lsGet(`tab${season}`) : null;
  if (j) { const t = j.map(d => d.map(([n, pts, v, e, dd, gp, gc]) => ({ n, c: BYN.get(n)?.c, r: BYN.get(n)?.r, pts, v, e, d: dd, gp, gc, j: v + e + dd }))); tabMap.set(season, t); return t; }
  const t = [0, 1, 2].map(d => table(season, d, ROUNDS));
  tabMap.set(season, t); if (season >= DYN && (ownReady || season < seasonOf(FAIR_FROM))) lsSet(`tab${season}`, t.map(d => d.map(r => [r.n, r.pts, r.v, r.e, r.d, r.gp, r.gc])));
  return t;
}
// tabela de jogos da temporada (método do círculo; ordem dos clubes sorteada por temporada)
const fixCache = new Map();
export function fixtures(season, div) {
  const k = `${season}:${div}`; if (fixCache.has(k)) return fixCache.get(k);
  const r = rng(season * 9973 + div * 31 + 7), t = divsOf(season)[div].map((_, i) => i);
  for (let i = t.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [t[i], t[j]] = [t[j], t[i]]; }
  const n = t.length, rounds = [];
  for (let rd = 0; rd < n - 1; rd++) {
    const games = [];
    for (let i = 0; i < n / 2; i++) { const a = t[i], b = t[n - 1 - i]; games.push(rd % 2 ? [b, a] : [a, b]); }
    rounds.push(games); t.splice(1, 0, t.pop());
  }
  const all = rounds.concat(rounds.map(g => g.map(([a, b]) => [b, a])));
  fixCache.set(k, all); return all;
}

// força dos times -> médias esperadas por jogo
export function rates(h, a) {
  const d = (h.r - a.r) / 10;
  return { gh: 1.45 * Math.exp(0.3 * d), ga: 1.12 * Math.exp(-0.3 * d), ch: Math.max(2.5, 5.3 + 0.5 * d), ca: Math.max(2.5, 4.4 - 0.5 * d), yh: 1.9, ya: 2.3, sh: 12 + 2 * d, sa: 10 - 2 * d };
}
const EV = [['gol', 'gh', 'ga'], ['esc', 'ch', 'ca'], ['cart', 'yh', 'ya'], ['chute', 'sh', 'sa']];

const pois = (l, e) => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= e(); } while (p > L && k < 40); return k - 1; };
const gCache = new Map();
function goalsOf(slot) {   // [div, casa, fora, gols casa, gols fora] na ordem de matches(slot); mesmos sorteios (gol é o primeiro tipo sorteado)
  if (gCache.has(slot)) return gCache.get(slot);
  const season = seasonOf(slot), rd = roundOf(slot), DV = divsOf(season), pairs = [0, 1, 2].flatMap(d => fixtures(season, d)[rd].map(([h, a]) => [d, eff(DV[d][h], slot, true), eff(DV[d][a], slot, false)]));
  const out = pairs.map(([div, home, away], i) => {
    const e = rng(slot * 131 + i * 17 + 1); e(); const rl = real(slot, home, away, e);
    const gh = pois(rl.gh, e); for (let q = 0; q < gh; q++) e(); const ga = pois(rl.ga, e);
    return [div, home.n, away.n, gh, ga];
  });
  gCache.set(slot, out); if (gCache.size > 400) gCache.delete(gCache.keys().next().value);
  return out;
}
const cache = new Map();
export function matches(slot) {
  if (cache.has(slot)) return cache.get(slot);
  const season = seasonOf(slot), rd = roundOf(slot), DV = divsOf(season), pairs = [0, 1, 2].flatMap(d => fixtures(season, d)[rd].map(([h, a]) => [d, eff(DV[d][h], slot, true), eff(DV[d][a], slot, false)]));
  const list = pairs.map(([div, home, away], i) => {
    const rt = slot >= FAIR_FROM ? rates2(home, away) : rates(home, away), e = rng(slot * 131 + i * 17 + 1), events = [];
    const kick = e() < 0.5 ? 'h' : 'a', rl = real(slot, home, away, e);
    if (season >= DYN) { for (const [type, kh, ka] of EV) for (const [k, side] of [[kh, 'h'], [ka, 'a']]) { const n = pois(rl[k], e); for (let q = 0; q < n; q++) events.push({ m: 1 + Math.floor(e() * 90), type, side }); } events.sort((x, y) => x.m - y.m); }
    else for (let m = 1; m <= 90; m++) for (const [type, kh, ka] of EV) {
      if (e() < rl[kh] / 90) events.push({ m, type, side: 'h' });
      if (e() < rl[ka] / 90) events.push({ m, type, side: 'a' });
    }
    return { id: `${slot}-${i}`, slot, i, div, round: rd, season, home, away, rt, kick, events, poss: Math.round(50 + (home.r - away.r) * 0.6 + (e() - 0.5) * 8) };
  });
  cache.set(slot, list); if (cache.size > 16) cache.delete(cache.keys().next().value);
  return list;
}
// placar final de cada jogo de uma rodada (guardado) e a classificação até agora
const finCache = new Map();
export function finals(slot) {
  if (finCache.has(slot)) return finCache.get(slot);
  const f = matches(slot).map(mt => [count(mt, 'gol', 'h'), count(mt, 'gol', 'a')]);
  finCache.set(slot, f); if (finCache.size > 200) finCache.delete(finCache.keys().next().value);
  return f;
}
export function standings(div, now) {
  const slot = slotOf(now), season = seasonOf(slot), first = season * ROUNDS, played = slot - first + (phase(slot, now) === 'post' ? 1 : 0);
  return table(season, div, played);
}
function table(season, div, played) {
  const first = season * ROUNDS, CL = divsOf(season)[div];
  const tb = CL.map(c => ({ n: c.n, c: c.c, r: c.r, j: 0, v: 0, e: 0, d: 0, gp: 0, gc: 0, pts: 0, last: [] }));
  const idx = new Map(CL.map((c, i) => [c.n, i]));
  for (let sl = first; sl < first + played; sl++) {
    const rows = season >= DYN ? goalsOf(sl) : (() => { const fin = finals(sl); return matches(sl).map((mt, k) => [mt.div, mt.home.n, mt.away.n, fin[k][0], fin[k][1]]); })();
    rows.forEach(([dv, hn, an, h, a]) => {
      if (dv !== div) return;
      const H = tb[idx.get(hn)], A = tb[idx.get(an)];
      H.j++; A.j++; H.gp += h; H.gc += a; A.gp += a; A.gc += h;
      if (h > a) { H.v++; A.d++; H.pts += 3; H.last.push('V'); A.last.push('D'); } else if (h < a) { A.v++; H.d++; A.pts += 3; A.last.push('V'); H.last.push('D'); } else { H.e++; A.e++; H.pts++; A.pts++; H.last.push('E'); A.last.push('E'); }
    });
  }
  return tb.sort((x, y) => y.pts - x.pts || y.v - x.v || (y.gp - y.gc) - (x.gp - x.gc) || y.gp - x.gp || x.n.localeCompare(y.n)).map(t => ({ ...t, last: t.last.slice(-5) }));
}
export const count = (mt, type, side, upto = 90) => mt.events.filter(ev => ev.type === type && (!side || ev.side === side) && ev.m <= upto).length;

// distribuições exatas do modelo (binomial de 90 minutos) para as odds
function binom(p, n = 90) { const out = [Math.pow(1 - p, n)]; for (let k = 1; k <= n; k++) out[k] = out[k - 1] * ((n - k + 1) / k) * (p / (1 - p)); return out; }
function conv(a, b) { const o = new Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => { o[i + j] += x * y; })); return o; }
const over = (d, line) => d.reduce((t, x, k) => t + (k > line ? x : 0), 0);
export const odd = (p, mg = MARGIN) => Math.min(60, Math.max(1.03, Math.floor(((1 - mg) / p) * 100) / 100));

export function markets(mt) {
  const { rt, home, away } = mt, gh = binom(rt.gh / 90), ga = binom(rt.ga / 90);
  let ph = 0, pd = 0;
  gh.forEach((x, i) => ga.forEach((y, j) => { if (i > j) ph += x * y; else if (i === j) pd += x * y; }));
  const goals = conv(gh, ga), corners = conv(binom(rt.ch / 90), binom(rt.ca / 90)), cards = conv(binom(rt.yh / 90), binom(rt.ya / 90));
  const ou = (d, line) => { const o = over(d, line); return [{ k: 'o', label: `mais de ${String(line).replace('.', ',')}`, p: o }, { k: 'u', label: `menos de ${String(line).replace('.', ',')}`, p: 1 - o }]; };
  const scores = [], hard = mt.slot >= HARD_FROM, top = hard ? 4 : 3;
  for (let i = 0; i <= top; i++) for (let j = 0; j <= top; j++) scores.push({ k: `${i}-${j}`, label: `${i} x ${j}`, p: gh[i] * ga[j] });
  if (!hard) scores.push({ k: 'outro', label: 'outro placar', p: 1 - scores.reduce((t, s) => t + s.p, 0) });
  const list = [
    { id: 'res', label: 'resultado final', opts: [{ k: 'h', label: home.n, p: ph }, { k: 'd', label: 'empate', p: pd }, { k: 'a', label: away.n, p: 1 - ph - pd }] },
    { id: 'kick', label: 'saída de bola', opts: [{ k: 'h', label: home.n, p: 0.5 }, { k: 'a', label: away.n, p: 0.5 }] },
    { id: 'gols', label: 'total de gols', opts: ou(goals, 2.5) },
    { id: 'esc', label: 'escanteios', opts: ou(corners, 9.5) },
    { id: 'cart', label: 'cartões amarelos', opts: ou(cards, 4.5) },
    { id: 'placar', label: 'placar exato', opts: scores },
  ];
  for (const m of list) for (const o of m.opts) o.odd = hard ? Math.min(m.id === 'placar' ? 40 : 3, odd(o.p, HARD_MARGIN)) : odd(o.p);   // teto: a zebra grande não vira mina
  return list;
}

// a aposta ganhou? (só depois do apito final)
export function wins(mt, mk, k) {
  const h = count(mt, 'gol', 'h'), a = count(mt, 'gol', 'a');
  if (mk === 'res') return k === (h > a ? 'h' : h < a ? 'a' : 'd');
  if (mk === 'kick') return k === mt.kick;
  if (mk === 'placar') return k === `${h}-${a}` || (k === 'outro' && (h > 3 || a > 3));
  const line = { gols: 2.5, esc: 9.5, cart: 4.5 }[mk], n = count(mt, { gols: 'gol', esc: 'esc', cart: 'cart' }[mk]);
  return k === (n > line ? 'o' : 'u');
}

export function place(s, now, slot, i, mk, k, stake) {
  stake = Math.floor(Number(stake) || 0);
  if (phase(slot, now) !== 'pre') return 'as apostas desse jogo já fecharam.';
  if (stake < MIN_BET) return `a aposta mínima é ${MIN_BET} fichas.`;
  if (stake > MAX_BET) return `a aposta máxima é ${MAX_BET.toLocaleString('pt-BR')} fichas.`;
  if (stake > (s.chips || 0)) return 'fichas insuficientes. Compre no caixa do cassino.';
  // o limite vale por jogo, não por aposta: antes dava para repetir 20 mil várias vezes no mesmo time
  const used = (s.fbets || []).filter(b => b.slot === slot && b.i === i).reduce((t, b) => t + b.stake, 0);
  if (used + stake > MAX_BET) return used >= MAX_BET ? `você já apostou o máximo nesse jogo (${MAX_BET.toLocaleString('pt-BR')} fichas).` : `o máximo por jogo é ${MAX_BET.toLocaleString('pt-BR')} fichas: ainda cabem ${(MAX_BET - used).toLocaleString('pt-BR')}.`;
  const mt = matches(slot)[i], m = markets(mt).find(x => x.id === mk), o = m?.opts.find(x => x.k === k);
  if (!o) return 'opção inválida.';
  s.chips -= stake;
  (s.fbets ??= []).push({ v: BET_V, id: Math.random().toString(36).slice(2, 9), slot, i, mk, k, odd: o.odd, stake, game: `${mt.home.n} x ${mt.away.n}`, label: `${m.label}: ${o.label}` });
  return null;
}

// paga as apostas cujo jogo terminou; devolve o que aconteceu para o livro-caixa
export function settle(s, now) {
  const out = [];
  s.fbets = (s.fbets || []).filter(b => {
    if (b.v !== BET_V) { s.chips = (s.chips || 0) + b.stake; out.push({ won: false, pay: b.stake, txt: `aposta antiga devolvida: ${b.stake} fichas` }); return false; }
    if (now < slotStart(b.slot) + PRE + LIVE) return true;
    const mt = matches(b.slot)[b.i], won = wins(mt, b.mk, b.k), pay = won ? Math.floor(b.stake * b.odd) : 0;
    s.chips = (s.chips || 0) + pay;
    (s.fhist ??= []).unshift({ ...b, won, pay, score: `${count(mt, 'gol', 'h')} x ${count(mt, 'gol', 'a')}` }); s.fhist.length = Math.min(s.fhist.length, 15);
    out.push({ won, pay, txt: `aposta futebol (${b.game}, ${b.label}): ${won ? `ganhou ${pay} fichas` : `perdeu ${b.stake} fichas`}` });
    return false;
  });
  return out;
}

// "últimos 5 jogos" do relatório: fixos por time e rodada, puxados pela força do time
export function form(team, slot) {
  const r = rng(slot * 3 + team.n.length * 977 + team.r);
  return Array.from({ length: 5 }, () => { const x = r() + (team.r - 72) / 40; return x > 0.62 ? 'V' : x > 0.36 ? 'E' : 'D'; });
}

// cota de TV: quem é dono de um clube recebe por jogo do clube no Brasileirão ao vivo (mais um bônus quando vence)
export const TV = [120000, 25000, 6000], TV_WIN = [60000, 12000, 3000], TV_MAX = 10;   // escala real (v151), ~8% da folha do mês
export function tvIncome(s, now) {
  const club = s.fut?.club; if (!club) return [];
  const done = slotOf(now) - (phase(slotOf(now), now) === 'post' ? 0 : 1);
  if (s.fbTv == null || s.fbTv > done) { s.fbTv = done; return []; }
  const out = [];
  for (let sl = Math.max(s.fbTv + 1, done - TV_MAX + 1); sl <= done; sl++) {
    const k = matches(sl).findIndex(m => m.home.n === club || m.away.n === club); if (k < 0) continue;
    const mt = matches(sl)[k], [h, a] = finals(sl)[k], home = mt.home.n === club, won = home ? h > a : a > h, d = mt.div;
    const val = Math.round((TV[d] + (won ? TV_WIN[d] : 0)) * CY.mult('futebol'));
    s.money += val; out.push({ txt: `cota de TV: ${mt.home.n} ${h} x ${a} ${mt.away.n} (${DIVS[d]}, rodada ${mt.round + 1})${won ? ' + bônus de vitória' : ''}`, val });
  }
  s.fbTv = done; return out;
}
