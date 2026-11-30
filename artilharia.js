// Artilharia 21 (jogos > artilharia): duelo de artilharia por turnos contra bots. Original do 21 World (gênero artilharia:
// ângulo, força, vento, terreno que se destrói). Veículos da fazenda e da frota armados; cada vitória em arena paga dinheiro.
// Economia: entrada sai da carteira antes da partida (sair, recarregar ou perder = perde a entrada); vitória paga 1,8x.
// Treino é de graça e paga pouco. Teto de lucro e de partidas por dia (s.art), dificuldade do bot sobe com a entrada.
// Duelo online (1x1 entre jogadores): mesma semente nos dois aparelhos (terreno, vento, quem começa) e cada um manda só
// o que faz na sua vez (posição, ângulo, tiro); a física roda igual nos dois. Vitória online paga um prêmio fixo da casa.
import * as sfx from './sfx.js';
import { G, $, esc, brl, int, say, save, note, today } from './store.js';

// ---------- regras ----------
export const ARENAS = {
  treino:  { label: 'campo de treino', entry: 0,    pay: 0,   prize: 2000, err: 9,   txt: 'para pegar o jeito', bot: 'Peão Zé' },
  varzea:  { label: 'várzea',          entry: 20e3, pay: 1.8, err: 5.5, txt: 'bot fácil', bot: 'Cabo Tonho' },
  arena:   { label: 'arena 21',        entry: 200e3, pay: 1.8, err: 3,  txt: 'bot bom de mira', bot: 'Sargento Bigode' },
  coliseu: { label: 'coliseu',         entry: 2e6,  pay: 1.8, err: 1.4, txt: 'bot de elite: erra pouco', bot: 'Coronel Ferraz' },
  online:  { label: 'duelo online',    entry: 0,    pay: 0,   prize: 10000, online: true },
};
export const DAY_PAID = 20, DAY_CAP = 2e6, FREE_WINS = 10;
// tiros: dmg = dano no centro; r = raio da cratera; kind: single, triple, five, bounce, drill; nowind = vento não pega
export const VEH = {
  trator:   { label: 'Trator Bombarda', hp: 1000, fuel: 100, col: '#dc2626', txt: 'equilibrado',
    shots: [{ n: 'bala', dmg: 260, r: 34, kind: 'single' }, { n: 'tripla', dmg: 115, r: 22, kind: 'triple' }, { n: 'SAFRA EXPLOSIVA', dmg: 520, r: 66, kind: 'single' }] },
  jipe:     { label: 'Jipe Morteiro', hp: 820, fuel: 160, col: '#4d7c0f', txt: 'leve e rápido, anda muito',
    shots: [{ n: 'morteiro', dmg: 235, r: 30, kind: 'single' }, { n: 'quicante', dmg: 270, r: 34, kind: 'bounce' }, { n: 'RAJADA DE 5', dmg: 125, r: 26, kind: 'five' }] },
  blindado: { label: 'Blindado Rural', hp: 1280, fuel: 70, col: '#64748b', txt: 'muita vida, anda pouco',
    shots: [{ n: 'obus', dmg: 300, r: 40, kind: 'single' }, { n: 'perfurante', dmg: 320, r: 36, kind: 'drill' }, { n: 'BOMBA DE SILO', dmg: 600, r: 82, kind: 'single' }] },
  colhe:    { label: 'Colheitadeira de Guerra', hp: 950, fuel: 100, col: '#eab308', txt: 'tiro que ignora o vento',
    shots: [{ n: 'grão', dmg: 245, r: 32, kind: 'single' }, { n: 'reta (sem vento)', dmg: 215, r: 28, kind: 'single', nowind: true }, { n: 'BROCA GIGANTE', dmg: 540, r: 62, kind: 'drill' }] },
};
const MAPS = {
  canavial: { label: 'Canavial ao pôr do sol', sky: ['#1e1b4b', '#9a3412', '#fdba74'], hill: '#3b2a4a', grass: [132, 204, 22], dirt: [120, 72, 40], shape: 'serra' },
  mina:     { label: 'Mina a céu aberto', sky: ['#0c4a6e', '#38bdf8', '#e0f2fe'], hill: '#57534e', grass: [168, 162, 158], dirt: [146, 84, 52], shape: 'canyon' },
  cafe:     { label: 'Serra do café', sky: ['#052e16', '#166534', '#bbf7d0'], hill: '#14532d', grass: [74, 222, 128], dirt: [92, 52, 32], shape: 'ilhas' },
  salina:   { label: 'Salina de noite', sky: ['#020617', '#1e293b', '#475569'], hill: '#1e293b', grass: [226, 232, 240], dirt: [100, 116, 139], shape: 'serra' },
};

// ---------- conta (s.art) ----------
export function ensure(s) {
  const a = (s.art ??= { day: '', paid: 0, net: 0, free: 0, w: 0, l: 0, earned: 0, streak: 0, best: 0 });
  if (a.day !== today()) Object.assign(a, { day: today(), paid: 0, net: 0, free: 0, onl: 0 });
  return a;
}
// pode entrar? devolve o motivo do não
export function canEnter(s, k) {
  const A = ARENAS[k], a = ensure(s); if (!A) return 'arena inválida.';
  if (!A.entry) return null;
  if (a.paid >= DAY_PAID) return `limite de ${DAY_PAID} partidas pagas por dia: volte amanhã.`;
  if (a.net >= DAY_CAP) return `você já lucrou ${brl(a.net)} hoje (teto de ${brl(DAY_CAP)}): as arenas pagas abrem amanhã.`;
  if (s.money < A.entry) return `dinheiro insuficiente: a entrada é ${brl(A.entry)}.`;
  return null;
}
// cobra a entrada (antes da partida)
export function enter(s, k) {
  const e = canEnter(s, k); if (e) return e;
  const A = ARENAS[k], a = ensure(s);
  if (A.entry) { s.money -= A.entry; a.paid++; a.net -= A.entry; }
  return null;
}
// fim da partida: paga a vitória
export function finish(s, k, won) {
  const A = ARENAS[k], a = ensure(s); let v = 0;
  if (won) { a.w++; a.streak++; if (A.entry) v = Math.floor(A.entry * A.pay); else if (A.online ? (a.onl || 0) < FREE_WINS : a.free < FREE_WINS) { v = A.prize; if (A.online) a.onl = (a.onl || 0) + 1; else a.free++; } }
  else { a.l++; a.streak = 0; }
  if (v) { s.money += v; a.net += v; a.earned += v; a.best = Math.max(a.best, v - A.entry); }
  return v;
}

// ---------- mundo ----------
const W = 1600, H = 900, GRAV = 0.2, VMAX = 18.5, WIND_K = 0.0032, TURN_S = 20;
let M = null;                       // partida em andamento
let cv, ctx, terr, tctx, solid, raf = 0, last = 0, acc = 0;
const keys = {};
const rnd = (a, b) => a + Math.random() * (b - a);   // só efeito visual
// sorteios que mudam a partida saem da semente (igual nos dois aparelhos no duelo online)
let SR = Math.random;
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const srnd = (a, b) => a + SR() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const isSolid = (x, y) => { x |= 0; y |= 0; return x >= 0 && x < W && y >= 0 && y < H && solid[y * W + x] === 1; };

function genTerrain(map) {
  solid = new Uint8Array(W * H);
  const p = [srnd(0, 6), srnd(0, 6), srnd(0, 6)], amp = map.shape === 'serra' ? [90, 45, 18] : [60, 35, 14];
  const top = x => Math.max(H * 0.3, Math.min(H * 0.86, H * 0.6 + amp[0] * Math.sin(x * 0.0045 + p[0]) + amp[1] * Math.sin(x * 0.011 + p[1]) + amp[2] * Math.sin(x * 0.031 + p[2])));
  for (let x = 0; x < W; x++) {
    let t = top(x);
    if (map.shape === 'canyon' && Math.abs(x - W / 2) < 45) continue;   // fenda: cair aqui é morte
    if (map.shape === 'canyon' && Math.abs(x - W / 2) < 160) t += (160 - Math.abs(x - W / 2)) * 0.9;
    for (let y = t | 0; y < H; y++) solid[y * W + x] = 1;
  }
  if (map.shape === 'ilhas') {   // ilha flutuante no meio e um buraco embaixo
    for (let x = W / 2 - 150; x < W / 2 + 150; x++) { const th = 40 + 20 * Math.sin((x - W / 2 + 150) / 300 * Math.PI); for (let y = H * 0.36; y < H * 0.36 + th; y++) solid[(y | 0) * W + (x | 0)] = 1; }
    for (let x = W / 2 - 70; x < W / 2 + 70; x++) for (let y = 0; y < H; y++) solid[y * W + x] = 0;
  }
  // textura: grama no alto, terra com faixas e ruído
  const img = tctx.createImageData(W, H), d = img.data, [gr, gg, gb] = map.grass, [dr, dg, db] = map.dirt;
  for (let x = 0; x < W; x++) {
    let air = -1;
    for (let y = 0; y < H; y++) {
      const i = y * W + x; if (!solid[i]) { air = y; continue; }
      const dep = y - air, n = (Math.sin(x * 0.7 + y * 1.3) + Math.sin(x * 0.13 - y * 0.21)) * 8 + rnd(-6, 6), o = i * 4;
      if (dep < 7) { d[o] = gr + n; d[o + 1] = gg + n; d[o + 2] = gb + n; }
      else if (dep < 11) { d[o] = gr * 0.55 + n; d[o + 1] = gg * 0.55 + n; d[o + 2] = gb * 0.5 + n; }
      else { const band = Math.sin(dep * 0.08) * 10 - Math.min(40, dep * 0.08); d[o] = dr + band + n; d[o + 1] = dg + band + n; d[o + 2] = db + band + n; }
      d[o + 3] = 255;
    }
  }
  tctx.putImageData(img, 0, 0);
}
// buraco da explosão: tira o chão e queima a borda
function crater(x, y, r) {
  const r2 = r * r;
  for (let yy = Math.max(0, y - r | 0); yy < Math.min(H, y + r + 1); yy++) for (let xx = Math.max(0, x - r | 0); xx < Math.min(W, x + r + 1); xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= r2) solid[yy * W + xx] = 0;
  tctx.save(); tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = 'rgba(20,12,8,.55)'; tctx.beginPath(); tctx.arc(x, y, r + 6, 0, 7); tctx.fill();
  tctx.globalCompositeOperation = 'destination-out'; tctx.beginPath(); tctx.arc(x, y, r, 0, 7); tctx.fill(); tctx.restore();
}
const groundY = (x, from) => { for (let y = Math.max(0, from | 0); y < H; y++) if (isSolid(x, y)) return y; return null; };

// ---------- partida ----------
function tank(id, name, veh, x, bot) {
  const V = VEH[veh]; return { id, name, veh, x, y: (groundY(x, 0) ?? H) - 1, vy: 0, hp: V.hp, max: V.hp, fuel: V.fuel, ang: 45, dir: 1, ss: 0, bot, dead: false, shot: 0, tilt: 0, lastPow: null, flash: 0 };
}
const myName = () => G.S.avatar?.name || 'você';
export function start(arena, veh) {
  const s = G.S, err = enter(s, arena); if (err) return say(err, true);
  const A = ARENAS[arena];
  if (A.entry) note(`artilharia: entrada na ${A.label}`, -A.entry);
  save(); G.render?.();
  begin(arena, (Math.random() * 2 ** 31) | 0, 0, [{ name: myName(), veh }, { name: A.bot, veh: Object.keys(VEH)[Math.random() * 4 | 0], bot: true }]);
}
// seats[0] fica à esquerda, seats[1] à direita; me = qual deles é este aparelho
function begin(arena, seed, me, seats, room = null) {
  SR = seeded(seed);
  const mk = Object.keys(MAPS)[SR() * 4 | 0], map = MAPS[mk];
  setup();
  genTerrain(map);
  const L = tank(0, seats[0].name, seats[0].veh, srnd(180, 330), !!seats[0].bot), R = tank(1, seats[1].name, seats[1].veh, srnd(W - 330, W - 180), !!seats[1].bot);
  L.dir = 1; R.dir = -1; R.ang = 50;
  if (room) (me === 0 ? R : L).remote = true;
  M = { arena, map, mk, me, room, inbox: [], t: [L, R], turn: SR() < 0.5 ? 0 : 1, wind: 0, proj: [], parts: [], nums: [], shake: 0, phase: 'aim', left: TURN_S, pow: 0, charging: false, settle: 0, over: false, ai: null, msg: '', msgT: 0, round: 0, sent: 0 };
  newTurn(true);
  if (room) { M.phase = 'wait'; banner('esperando o adversário…'); }
  $('#ar-stage')?.classList.toggle('is-online', !!room);
  show(true);
  if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
}
function newTurn(first) {
  if (!first) M.turn = 1 - M.turn;
  const t = M.t[M.turn]; t.fuel = VEH[t.veh].fuel; t.shot = 0; M.round++;
  M.wind = Math.round(srnd(-10, 10)); M.left = TURN_S; M.pow = 0; M.charging = false; M.phase = 'aim'; M.ai = t.bot ? planAI(t) : null;
  banner(t === M.t[M.me] ? 'sua vez!' : `vez de ${t.name}`);
}
const banner = txt => { M.msg = txt; M.msgT = 1.6; };

// tiro: ângulo em graus (0 = horizontal), força 0..100
function fire(t, pow) {
  if (M.room && t === M.t[M.me]) send({ k: 'fire', x: t.x, y: t.y, ang: t.ang, dir: t.dir, shot: t.shot, pow });
  const S = VEH[t.veh].shots[t.shot], v = Math.max(0.05, pow / 100) * VMAX;
  const angs = S.kind === 'triple' ? [-4, 0, 4] : S.kind === 'five' ? [-6, -3, 0, 3, 6] : [0];
  for (const da of angs) { const a = (t.ang + da) * Math.PI / 180; M.proj.push({ x: t.x + t.dir * 14 * Math.cos(a), y: t.y - 16 - 14 * Math.sin(a), vx: t.dir * Math.cos(a) * v, vy: -Math.sin(a) * v, S, from: t, bounced: false, drill: 0, trail: [] }); }
  if (t.shot === 2) t.ss = 0;
  t.lastPow = pow; M.phase = 'fly'; M.charging = false; sfx.tick?.(0.4);
}
function explode(p, x, y) {
  const S = p.S; crater(x, y, S.r); M.shake = Math.min(18, S.r / 4); sfx.boom?.();
  for (let i = 0; i < 26; i++) M.parts.push({ x, y, vx: rnd(-4, 4), vy: rnd(-6, 1), life: rnd(0.5, 1.2), c: i % 3 ? `rgb(${M.map.dirt.join(',')})` : '#f97316', s: rnd(2, 5) });
  M.parts.push({ x, y, ring: true, life: 0.35, r: S.r });
  for (const t of M.t) {
    if (t.dead) continue;
    const d = Math.hypot(t.x - x, t.y - 12 - y), reach = S.r + 22;
    if (d >= reach) continue;
    const dmg = Math.round(S.dmg * Math.pow(1 - d / reach, 0.6));
    if (dmg <= 0) continue;
    t.hp = Math.max(0, t.hp - dmg); t.flash = 0.3;
    M.nums.push({ x: t.x, y: t.y - 40, v: dmg, life: 1.2, self: t === p.from });
    if (t !== p.from) { p.from.ss = Math.min(100, p.from.ss + dmg / 5); t.ss = Math.min(100, t.ss + dmg / 4); }
  }
}
function stepProj(p) {
  const wind = p.S.nowind ? 0 : M.wind * WIND_K;
  for (let k = 0; k < 2; k++) {
    p.vx += wind / 2; p.vy += GRAV / 2; p.x += p.vx / 2; p.y += p.vy / 2;
    if (p.x < -300 || p.x > W + 300 || p.y > H + 20) return true;
    // acertou um veículo
    for (const t of M.t) if (!t.dead && (t !== p.from || p.trail.length > 12) && Math.hypot(t.x - p.x, t.y - 12 - p.y) < 18) { explode(p, p.x, p.y); return true; }
    if (isSolid(p.x, p.y)) {
      if (p.S.kind === 'bounce' && !p.bounced) { p.bounced = true; p.vy = -Math.abs(p.vy) * 0.55; p.vx *= 0.7; p.y -= 3; continue; }
      if (p.S.kind === 'drill' && p.drill < 46) { p.drill += 1; crater(p.x, p.y, 7); continue; }
      explode(p, p.x, p.y); return true;
    }
  }
  if (p.trail.push({ x: p.x, y: p.y }) > 40) p.trail.shift();
  return false;
}
// veículo cai quando o chão some; fora da tela = destruído
function physics(t) {
  if (t.dead) return;
  if (!isSolid(t.x, t.y + 1)) { t.vy = Math.min(9, t.vy + GRAV * 1.4); t.y += t.vy; const gy = groundY(t.x, t.y - t.vy); if (gy !== null && gy <= t.y + 1) { t.y = gy - 1; t.vy = 0; } }
  else { t.vy = 0; while (isSolid(t.x, t.y) && t.y > 0) t.y--; }
  if (t.y > H + 30) { t.dead = true; t.hp = 0; banner(`${t.name} caiu no buraco!`); }
  if (t.hp <= 0) t.dead = true;
  const a = groundY(t.x - 12, t.y - 25) ?? t.y, b = groundY(t.x + 12, t.y - 25) ?? t.y;
  t.tilt += (Math.atan2(b - a, 24) - t.tilt) * 0.3;
}
function move(t, dir) {
  if (t.fuel <= 0) return;
  t.dir = dir; const nx = t.x + dir * 1.1; if (nx < 12 || nx > W - 12) return;
  let ny = t.y; if (isSolid(nx, ny)) { let k = 1; while (k <= 5 && isSolid(nx, ny - k)) k++; if (k > 5) return; ny -= k; }
  t.x = nx; t.y = ny; t.fuel = Math.max(0, t.fuel - 0.55);
}

// ---------- bot: simula o tiro com o vento e o terreno de agora e erra conforme a arena ----------
function simulate(t, ang, pow, S) {
  const a = ang * Math.PI / 180, v = pow / 100 * VMAX, wind = S.nowind ? 0 : M.wind * WIND_K;
  let x = t.x + t.dir * 14 * Math.cos(a), y = t.y - 16 - 14 * Math.sin(a), vx = t.dir * Math.cos(a) * v, vy = -Math.sin(a) * v;
  for (let i = 0; i < 1600; i++) { vx += wind; vy += GRAV; x += vx; y += vy; if (x < -300 || x > W + 300 || y > H) return { x, y }; if (isSolid(x, y) && i > 4) return { x, y }; }
  return { x, y };
}
function planAI(t) {
  const foe = M.t.find(o => o !== t && !o.dead); if (!foe) return null;
  const err = ARENAS[M.arena].err;
  t.dir = foe.x > t.x ? 1 : -1;
  t.shot = t.ss >= 100 ? 2 : Math.random() < 0.35 ? 1 : 0;
  const S = VEH[t.veh].shots[t.shot];
  let best = null;
  for (const ang of [30, 40, 48, 55, 62, 70]) for (let pow = 25; pow <= 100; pow += 1) {
    const h = simulate(t, ang, pow, S), c = Math.hypot(h.x - foe.x, h.y - foe.y + 10);
    if (!best || c < best.c) best = { ang, pow, c };
  }
  const ang = Math.round(best.ang + gauss() * err * 0.6), pow = Math.max(10, Math.min(100, best.pow + gauss() * err));
  return { ang: Math.max(5, Math.min(85, ang)), pow, wait: rnd(0.8, 1.6), walk: Math.random() < 0.3 ? rnd(-30, 30) : 0 };
}
function runAI(t, dt) {
  const ai = M.ai; if (!ai) return fire(t, 50);
  if (ai.wait > 0) { ai.wait -= dt; return; }
  if (Math.abs(ai.walk) > 1 && t.fuel > 0) { const d = Math.sign(ai.walk); move(t, d); ai.walk -= d * 1.1; t.dir = M.t[1 - M.turn].x > t.x ? 1 : -1; if (Math.abs(ai.walk) <= 1) M.ai = { ...planAI(t), wait: 0.4, walk: 0 }; return; }
  if (Math.abs(t.ang - ai.ang) > 0.5) { t.ang += Math.sign(ai.ang - t.ang) * 1.2; return; }
  M.charging = true; M.pow = Math.min(100, M.pow + 70 * dt);
  if (M.pow >= ai.pow) fire(t, M.pow);
}

// ---------- ciclo ----------
function update(dt) {
  if (!M) return;
  if (M.msgT > 0) M.msgT -= dt;
  M.shake = Math.max(0, M.shake - dt * 30);
  for (const t of M.t) { physics(t); t.flash = Math.max(0, t.flash - dt); if (t.emoT > 0) t.emoT -= dt; }
  M.parts = M.parts.filter(p => { p.life -= dt; if (!p.ring) { p.vy += 0.25; p.x += p.vx; p.y += p.vy; } return p.life > 0; });
  M.nums = M.nums.filter(n => { n.life -= dt; n.y -= 0.6; return n.life > 0; });
  if (M.over) return;
  if (M.phase === 'wait') return;
  const t = M.t[M.turn];
  if (M.phase === 'aim') {
    M.left -= dt;
    if (t.bot) runAI(t, dt);
    else if (t.remote) { inbox(t); if (M.left < -25) { banner('o adversário sumiu'); return end(true); } return; }
    else {
      if (keys.left) move(t, -1);
      if (keys.right) move(t, 1);
      if (keys.up) t.ang = Math.min(90, t.ang + 40 * dt);
      if (keys.down) t.ang = Math.max(0, t.ang - 40 * dt);
      if (M.charging) { M.pow = Math.min(100, M.pow + 62 * dt); if (M.pow >= 100) fire(t, 100); }
      if (M.room && M.phase === 'aim' && performance.now() - M.sent > 120) { M.sent = performance.now(); send({ k: 'mv', x: t.x, ang: t.ang, dir: t.dir, shot: t.shot }); }
    }
    if (M.left <= 0 && M.phase === 'aim') { if (M.charging) fire(t, M.pow); else { if (M.room) send({ k: 'skip', x: t.x, y: t.y, ang: t.ang, dir: t.dir, shot: t.shot }); banner('tempo esgotado'); M.phase = 'settle'; M.settle = 0.6; } }
  } else if (M.phase === 'fly') {
    M.proj = M.proj.filter(p => !stepProj(p));
    if (!M.proj.length) { M.phase = 'settle'; M.settle = 1; }
  } else if (M.phase === 'settle') {
    M.settle -= dt;
    if (M.settle <= 0 && M.t.every(x => x.dead || x.vy === 0)) {
      const alive = M.t.filter(x => !x.dead);
      if (alive.length <= 1) return end(alive[0] === M.t[M.me]);
      newTurn(false);
    }
  }
}
function end(won) {
  M.over = true;
  const s = G.S, A = ARENAS[M.arena], v = finish(s, M.arena, won);
  if (v) note(`artilharia: vitória ${A.online ? `no duelo online contra ${M.t[1 - M.me].name}` : `na ${A.label}`}`, v);
  if (M.room) { send({ k: 'bye' }); const rm = M.room; setTimeout(() => rm.leave?.(), 1500); }
  save(); G.render?.();
  if (won) { sfx.cash?.(v > 1e5); sfx.fanfare?.(); }
  if (A.online) { const o = ensure(s); o.ow = (o.ow || 0) + (won ? 1 : 0); o.ol = (o.ol || 0) + (won ? 0 : 1); save(); }
  const a = ensure(s), el = $('#ar-end');
  el.innerHTML = `<div class="ar-end__box glass"><h3>${won ? '🏆 vitória!' : '💥 derrota'}</h3>
    <p>${won ? (v ? `Você recebeu <b class="good">${brl(v)}</b>${A.entry ? ` (entrada de ${brl(A.entry)})` : ''}.` : (A.online ? 'Vitória! Os prêmios dos duelos de hoje já acabaram.' : 'Treino vencido. Os prêmios do treino de hoje já acabaram.')) : A.entry ? `A entrada de ${brl(A.entry)} ficou com a arena.` : 'Faz parte do treino: ajuste a força com o vento.'}</p>
    <p class="muted small">${a.w} vitórias · ${a.l} derrotas${a.streak > 1 ? ` · ${a.streak} seguidas` : ''} · lucro de hoje ${brl(a.net)}</p>
    <div class="ar-end__btns">${A.online ? (M.peer ? '<button class="btn btn--gold" data-ar="rematch">⚔️ pedir revanche</button>' : '') : '<button class="btn btn--gold" data-ar="again">jogar de novo</button>'}<button class="btn btn--glass" data-ar="leave">voltar à sala</button></div><div class="ar-end__rm" id="ar-rm"></div></div>`;
  el.hidden = false;
}

// ---------- desenho ----------
function setup() {
  cv = $('#ar-cv'); ctx = cv.getContext('2d');
  terr = document.createElement('canvas'); terr.width = W; terr.height = H; tctx = terr.getContext('2d');
  resize();
}
function resize() {
  if (!cv) return;
  const box = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  const full = !!document.fullscreenElement || cv.closest('.is-fs'), sc = Math.min(box.width / W, (full ? box.height : Math.max(240, innerHeight - 150)) / H);   // fora da tela cheia: cabe na altura da janela (celular deitado)
  cv.width = W * sc * dpr; cv.height = H * sc * dpr; cv.style.width = `${W * sc}px`; cv.style.height = `${H * sc}px`;
  cv._k = sc * dpr;
}
function drawVeh(t) {
  const V = VEH[t.veh];
  ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.tilt);
  if (t.flash > 0) ctx.filter = 'brightness(2)';
  ctx.scale(t.dir, 1);
  ctx.save(); ctx.translate(0, -18); ctx.rotate(-t.ang * Math.PI / 180 - t.tilt * t.dir);   // canhão no ângulo do mundo, como sai o tiro
  ctx.fillStyle = '#1f2937'; ctx.fillRect(0, -3, 24, 6); ctx.fillStyle = '#9ca3af'; ctx.fillRect(20, -4, 5, 8); ctx.restore();
  ctx.fillStyle = V.col; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 2;
  if (t.veh === 'trator') {
    ctx.beginPath(); ctx.roundRect(-16, -22, 30, 14, 3); ctx.fill(); ctx.stroke(); ctx.fillRect(-14, -32, 12, 11); ctx.fillStyle = '#bae6fd'; ctx.fillRect(-12, -30, 8, 6);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-9, -9, 10, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(11, -5, 6, 0, 7); ctx.fill(); ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(-9, -9, 4, 0, 7); ctx.arc(11, -5, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = '#374151'; ctx.fillRect(6, -30, 3, 9);
  } else if (t.veh === 'jipe') {
    ctx.beginPath(); ctx.roundRect(-18, -20, 36, 12, 4); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(-8, -20); ctx.lineTo(-4, -28); ctx.lineTo(8, -28); ctx.lineTo(10, -20); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#111'; for (const wx of [-11, 11]) { ctx.beginPath(); ctx.arc(wx, -6, 6, 0, 7); ctx.fill(); } ctx.fillStyle = '#d6d3d1'; for (const wx of [-11, 11]) { ctx.beginPath(); ctx.arc(wx, -6, 2, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#fff'; ctx.font = 'bold 7px sans-serif'; ctx.fillText('★', -15, -11);
  } else if (t.veh === 'blindado') {
    ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.roundRect(-20, -11, 40, 11, 5); ctx.fill(); ctx.fillStyle = '#4b5563'; for (let i = -16; i <= 16; i += 8) { ctx.beginPath(); ctx.arc(i, -5.5, 3.5, 0, 7); ctx.fill(); }
    ctx.fillStyle = V.col; ctx.beginPath(); ctx.moveTo(-18, -11); ctx.lineTo(-14, -20); ctx.lineTo(16, -20); ctx.lineTo(19, -11); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.roundRect(-8, -28, 16, 9, 4); ctx.fill(); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.roundRect(-18, -24, 32, 16, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#bae6fd'; ctx.fillRect(-14, -32, 10, 9); ctx.strokeRect(-14, -32, 10, 9);
    ctx.fillStyle = '#a16207'; ctx.fillRect(12, -14, 10, 6); for (let i = 0; i < 4; i++) ctx.fillRect(13 + i * 2.6, -16, 1.4, 10);
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-8, -8, 8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(8, -6, 6, 0, 7); ctx.fill();
  }
  ctx.restore();
  // nome e vida
  const bw = 74, f = t.hp / t.max;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(t.x - bw / 2 - 1, t.y - 54, bw + 2, 10);
  ctx.fillStyle = f > 0.5 ? '#22c55e' : f > 0.25 ? '#eab308' : '#ef4444'; ctx.fillRect(t.x - bw / 2, t.y - 53, bw * f, 8);
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = t !== M.t[M.me] ? '#fecaca' : '#bbf7d0';
  ctx.fillText(t.name.slice(0, 16), t.x, t.y - 60);
  if (M.t[M.turn] === t && !M.over) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(t.x - 6, t.y - 96); ctx.lineTo(t.x + 6, t.y - 96); ctx.lineTo(t.x, t.y - 86); ctx.fill(); }
}
function draw() {
  const k = cv._k || 1, m = M.map;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, m.sky[0]); g.addColorStop(0.6, m.sky[1]); g.addColorStop(1, m.sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = m.hill; ctx.globalAlpha = 0.6; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 20) ctx.lineTo(x, H * 0.5 + 60 * Math.sin(x * 0.004 + 1) + 30 * Math.sin(x * 0.013)); ctx.lineTo(W, H); ctx.fill(); ctx.globalAlpha = 1;
  if (M.shake) ctx.translate(rnd(-M.shake, M.shake), rnd(-M.shake, M.shake));
  ctx.drawImage(terr, 0, 0);
  for (const t of M.t) if (!t.dead) drawVeh(t);
  for (const p of M.proj) {
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); p.trail.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke();
    if (p.y < 0) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(p.x, 6); ctx.lineTo(p.x - 8, 20); ctx.lineTo(p.x + 8, 20); ctx.fill(); }
    ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(p.x, p.y, p.S.r > 50 ? 7 : 5, 0, 7); ctx.fill(); ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 7); ctx.fill();
  }
  for (const p of M.parts) {
    if (p.ring) { ctx.strokeStyle = `rgba(253,224,71,${p.life * 2.5})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - p.life), 0, 7); ctx.stroke(); continue; }
    ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); ctx.globalAlpha = 1;
  }
  ctx.textAlign = 'center';
  for (const n of M.nums) { ctx.font = '900 22px system-ui, sans-serif'; ctx.lineWidth = 4; ctx.strokeStyle = '#000'; ctx.strokeText(`-${n.v}`, n.x, n.y); ctx.fillStyle = n.self ? '#fca5a5' : '#fde047'; ctx.fillText(`-${n.v}`, n.x, n.y); }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  hud();
}
// placa de jogador: nome, veículo, vida em número e barra, especial; brilha na vez dele
function plate(p, x, turn, mine) {
  const w = 380, h = 96, V = VEH[p.veh], f = Math.max(0, p.hp / p.max);
  ctx.fillStyle = 'rgba(2,6,23,.78)'; ctx.beginPath(); ctx.roundRect(x, 14, w, h, 16); ctx.fill();
  ctx.strokeStyle = turn ? '#fde047' : mine ? 'rgba(74,222,128,.45)' : 'rgba(248,113,113,.45)'; ctx.lineWidth = turn ? 4 : 2; ctx.stroke();
  ctx.fillStyle = V.col; ctx.beginPath(); ctx.arc(x + 46, 62, 30, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.beginPath(); ctx.arc(x + 46, 62, 30, 0, 7); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.stroke();
  ctx.fillStyle = '#fff'; ctx.font = '900 26px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillText((p.name[0] || '?').toUpperCase(), x + 46, 72); ctx.textAlign = 'left';
  ctx.fillStyle = mine ? '#bbf7d0' : '#fecaca'; ctx.font = '900 21px system-ui, sans-serif'; ctx.fillText(p.name.slice(0, 16) + (mine ? '  (você)' : ''), x + 88, 42);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 14px system-ui, sans-serif'; ctx.fillText(V.label + (turn ? '  · na vez' : ''), x + 88, 62);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(x + 88, 72, 230, 14);
  ctx.fillStyle = f > 0.5 ? '#22c55e' : f > 0.25 ? '#eab308' : '#ef4444'; ctx.fillRect(x + 88, 72, 230 * f, 14);
  ctx.fillStyle = '#a855f7'; ctx.fillRect(x + 88, 90, 230 * p.ss / 100, 5);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 14px system-ui, sans-serif'; ctx.fillText(`${Math.ceil(p.hp)}`, x + 326, 85);
}
function hud() {
  const t = M.t[M.turn], me = M.t[M.me];
  // placas dos jogadores (esquerda e direita) e, no meio, vento e tempo
  M.t.forEach((p, i) => plate(p, i === 0 ? 18 : W - 18 - 380, i === M.turn && !M.over, p === me));
  ctx.fillStyle = 'rgba(2,6,23,.78)'; ctx.beginPath(); ctx.roundRect(W / 2 - 150, 14, 300, 96, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.08)'; ctx.lineWidth = 2; ctx.stroke();
  ctx.textAlign = 'center'; ctx.fillStyle = '#94a3b8'; ctx.font = '800 15px system-ui, sans-serif'; ctx.fillText(`VENTO ${Math.abs(M.wind)}`, W / 2 - 70, 40);
  const wl = M.wind * 5.5, wx = W / 2 - 70; ctx.strokeStyle = '#38bdf8'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(wx - wl, 66); ctx.lineTo(wx + wl, 66); ctx.stroke(); ctx.lineCap = 'butt';
  if (M.wind) { ctx.fillStyle = '#38bdf8'; const s = Math.sign(M.wind); ctx.beginPath(); ctx.moveTo(wx + wl + s * 12, 66); ctx.lineTo(wx + wl, 57); ctx.lineTo(wx + wl, 75); ctx.fill(); }
  ctx.fillStyle = '#94a3b8'; ctx.font = '800 15px system-ui, sans-serif'; ctx.fillText('TEMPO', W / 2 + 75, 40);
  ctx.font = '900 42px system-ui, sans-serif'; ctx.fillStyle = M.phase !== 'aim' || M.over ? '#475569' : M.left < 6 ? '#ef4444' : '#f8fafc'; ctx.fillText(M.phase === 'aim' && !M.over ? Math.max(0, Math.ceil(M.left)) : '–', W / 2 + 75, 84);
  ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(148,163,184,.9)'; ctx.fillText(`${M.map.label} · ${ARENAS[M.arena].label}`, W / 2, 104);
  ctx.textAlign = 'left';
  // balões de emote em cima dos veículos
  for (const p of M.t) if (p.emo && p.emoT > 0 && !p.dead) {
    ctx.globalAlpha = Math.min(1, p.emoT * 2); ctx.font = '800 26px system-ui, sans-serif'; const w = ctx.measureText(p.emo).width + 28, bx = p.x - w / 2, byy = p.y - 150;
    ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(bx, byy, w, 44, 14); ctx.fill(); ctx.beginPath(); ctx.moveTo(p.x - 8, byy + 44); ctx.lineTo(p.x + 8, byy + 44); ctx.lineTo(p.x, byy + 56); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.fillText(p.emo, p.x, byy + 31); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }
  // painel de baixo: o seu veículo
  const by = H - 104; ctx.fillStyle = 'rgba(2,6,23,.72)'; ctx.beginPath(); ctx.roundRect(14, by, W - 28, 92, 14); ctx.fill();
  ctx.fillStyle = '#f8fafc'; ctx.font = '900 24px system-ui, sans-serif'; ctx.fillText(`ÂNGULO ${Math.round(me.ang)}°`, 32, by + 36);
  ctx.font = '700 17px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.fillText('COMBUSTÍVEL', 32, by + 72);
  ctx.fillStyle = '#334155'; ctx.fillRect(160, by + 60, 120, 14); ctx.fillStyle = '#f59e0b'; ctx.fillRect(160, by + 60, 120 * me.fuel / VEH[me.veh].fuel, 14);
  // força
  const px = 300, pw = W - 640;
  ctx.fillStyle = '#94a3b8'; ctx.fillText('FORÇA', px, by + 26);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(px, by + 38, pw, 30);
  const pg = ctx.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#22c55e'); pg.addColorStop(0.6, '#eab308'); pg.addColorStop(1, '#ef4444');
  const pv = t === me || M.charging ? M.pow : 0; ctx.fillStyle = pg; ctx.fillRect(px, by + 38, pw * pv / 100, 30);
  for (let i = 1; i < 10; i++) { ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(px + pw * i / 10, by + 38, 1, 30); }
  if (me.lastPow != null) { ctx.fillStyle = '#f8fafc'; ctx.fillRect(px + pw * me.lastPow / 100 - 1, by + 32, 3, 40); }
  // especial
  const sx = W - 320; ctx.fillStyle = '#94a3b8'; ctx.fillText(`ESPECIAL ${Math.floor(me.ss)}%`, sx, by + 26);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(sx, by + 38, 290, 30); ctx.fillStyle = me.ss >= 100 ? '#e879f9' : '#a855f7'; ctx.fillRect(sx, by + 38, 290 * me.ss / 100, 30);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 17px system-ui, sans-serif'; ctx.fillText(`tiro: ${VEH[me.veh].shots[me.shot].n}`, sx + 8, by + 59);
  // aviso no meio
  if (M.msgT > 0) { ctx.globalAlpha = Math.min(1, M.msgT * 2); ctx.textAlign = 'center'; ctx.font = '900 44px system-ui, sans-serif'; ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(M.msg.toUpperCase(), W / 2, H * 0.3); ctx.fillStyle = '#fde047'; ctx.fillText(M.msg.toUpperCase(), W / 2, H * 0.3); ctx.globalAlpha = 1; }
  // botões de tiro (HTML) acompanham
  document.querySelectorAll('[data-ar="shot"]').forEach(b => { const i = +b.dataset.id; b.classList.toggle('is-on', me.shot === i); b.disabled = i === 2 && me.ss < 100; });
}
function visible() { const p = $('#p-artilharia'); return p && !p.hidden; }
function loop(ts) {
  raf = 0; if (!M) return;
  if (visible()) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; acc += dt;
    while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; }
    draw();
  } else last = 0;
  raf = requestAnimationFrame(loop);
}

// ---------- tela ----------
function show(play) { $('#ar-lobby').hidden = play; $('#ar-stage').hidden = !play; $('#ar-end').hidden = true; if (play) requestAnimationFrame(resize); }
function leave() {
  if (M && !M.over && !confirm(ARENAS[M.arena].entry ? 'Sair agora conta como derrota e a entrada fica com a arena. Sair?' : M.room ? 'Sair do duelo conta como derrota. Sair?' : 'Sair do treino?')) return;
  if (M && !M.over) { finish(G.S, M.arena, false); save(); }
  if (M?.room && !M.over) { send({ k: 'bye' }); M.room.leave?.(); }
  M = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('#ar-stage').classList.remove('is-fs'); show(false); render(); G.render?.(); lobby?.hi.send(hello());
}
let pick = { arena: 'treino', veh: 'trator', mode: 'online' };
const hue = t => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
const ava = (name, cls = '') => `<i class="ar-ava ${cls}" style="--h:${hue(name)}" aria-hidden="true">${esc((name || '?')[0].toUpperCase())}</i>`;
const pct = (w, l) => (w + l ? Math.round(w / (w + l) * 100) : 0);
// barras de atributo do veículo (0 a 1)
const bars = V => { const dmg = Math.max(...V.shots.map(S => S.dmg * (S.kind === 'triple' ? 3 : S.kind === 'five' ? 5 : 1))); return [['vida', V.hp / 1300], ['mobilidade', V.fuel / 160], ['poder', dmg / 700]]; };
export function render() {
  const el = $('#ar-lobby'); if (!el || M) return;
  if (!lobbyP && visible()) openLobby().then(paintOnline);
  const s = G.S, a = ensure(s), on = pick.mode === 'online';
  el.innerHTML = `<header class="ar-hero">
      <div class="ar-me">${ava(myName(), 'ar-ava--lg')}<div><b>${esc(myName())}</b><small>nível ${int(s.level || 1)} · ${int(a.w)}V ${int(a.l)}D · ${pct(a.w, a.l)}% de vitórias</small>
        <small>online: <b>${int(a.ow || 0)}V ${int(a.ol || 0)}D</b> · ganhou <b class="good">${brl(a.earned)}</b> no total</small></div></div>
      <div class="ar-live"><span class="ar-dot"></span><b id="ar-count">${lobby ? peers.size + 1 : '…'}</b> na sala agora</div>
    </header>
    <div class="ar-modes" role="tablist">
      <button role="tab" class="ar-mode${on ? ' is-on' : ''}" aria-selected="${on}" data-ar="mode" data-id="online">⚔️ jogar online<small>contra jogadores de verdade</small></button>
      <button role="tab" class="ar-mode${on ? '' : ' is-on'}" aria-selected="${!on}" data-ar="mode" data-id="bots">🤖 contra bots<small>treino e arenas com aposta</small></button>
    </div>
    <section class="ar-sec"><h3 class="ar-h">seu veículo</h3>
      <div class="ar-vehs">${Object.entries(VEH).map(([k, V]) => `<button class="ar-veh${pick.veh === k ? ' is-on' : ''}" data-ar="veh" data-id="${k}" style="--c:${V.col}">
        <span class="ar-veh__top"><i class="ar-veh__ico"></i><b>${esc(V.label)}</b></span><small class="muted">${esc(V.txt)}</small>
        <span class="ar-bars">${bars(V).map(([n, v]) => `<span><em>${n}</em><i><u style="width:${Math.round(Math.min(1, v) * 100)}%"></u></i></span>`).join('')}</span>
        <span class="ar-veh__sh">${V.shots.map((S, i) => `<em class="${i === 2 ? 'ss' : ''}">${i === 2 ? '★' : i + 1} ${esc(S.n)} <small>${S.kind === 'triple' ? `3×${S.dmg}` : S.kind === 'five' ? `5×${S.dmg}` : S.dmg}</small></em>`).join('')}</span></button>`).join('')}</div></section>
    ${on ? `<section class="ar-sec">
      <div class="ar-quick" id="ar-quick">${quickHTML()}</div>
      <h3 class="ar-h">jogadores na sala <small class="muted">desafie quem estiver livre · vitória paga ${brl(ARENAS.online.prize)} (${Math.max(0, FREE_WINS - (a.onl || 0))} prêmios hoje)</small></h3>
      <div id="ar-online">${onlineHTML()}</div></section>`
    : `<section class="ar-sec"><h3 class="ar-h">arena</h3>
      <div class="ar-arenas">${Object.entries(ARENAS).filter(([, A]) => !A.online).map(([k, A]) => { const e = canEnter(s, k); return `<button class="ar-arena${pick.arena === k ? ' is-on' : ''}" data-ar="arena" data-id="${k}" ${e && A.entry ? 'aria-disabled="true"' : ''}>
        <b>${esc(A.label)}</b><span class="ar-arena__in">${A.entry ? `entrada ${brl(A.entry)}` : 'grátis'}</span><span class="good">${A.entry ? `vitória paga ${brl(A.entry * A.pay)}` : `vitória: ${brl(A.prize)} (${Math.max(0, FREE_WINS - a.free)} hoje)`}</span>
        <small class="muted">${esc(A.txt)} · contra ${esc(A.bot)}</small>${e && A.entry ? `<small class="bad">${esc(e)}</small>` : ''}</button>`; }).join('')}</div>
      <div class="ar-stats"><span>lucro hoje <b class="${a.net >= 0 ? 'good' : 'bad'}">${brl(a.net)}</b> <small class="muted">(teto ${brl(DAY_CAP)})</small></span><span><b>${a.paid}/${DAY_PAID}</b> partidas pagas hoje</span></div>
      <button class="btn btn--gold btn--lg ar-go" data-ar="go">${ARENAS[pick.arena].entry ? `pagar ${brl(ARENAS[pick.arena].entry)} e lutar` : 'treinar'}</button></section>`}
    <p class="muted small ar-keys">⌨️ ← → anda · ↑ ↓ ângulo · segure ESPAÇO e solte para atirar · 1, 2, 3 trocam o tiro · no celular, botões embaixo do campo. Sair no meio conta como derrota.</p>`;
}
function fsToggle() {
  const el = $('#ar-stage');
  if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
  if (el.classList.contains('is-fs')) { el.classList.remove('is-fs'); return setTimeout(resize, 50); }
  if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => { el.classList.add('is-fs'); setTimeout(resize, 50); });
  else { el.classList.add('is-fs'); setTimeout(resize, 50); }
}
document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
addEventListener('resize', () => { if (M) resize(); });

const myTurn = () => M && !M.over && M.phase === 'aim' && M.turn === M.me;
function chargeOn() { if (myTurn() && !M.charging) { M.charging = true; M.pow = 0; } }
function chargeOff() { if (myTurn() && M.charging) fire(M.t[M.turn], M.pow); }
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
addEventListener('keydown', e => {
  if (!M || !visible() || /input|textarea|select/i.test(e.target.tagName)) return;
  if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = myTurn(); e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) chargeOn(); }
  if (['1', '2', '3'].includes(e.key) && myTurn()) { const i = +e.key - 1, me = M.t[M.me]; if (i < 2 || me.ss >= 100) me.shot = i; }
});
addEventListener('keyup', e => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = false; if (e.code === 'Space' && M && visible()) { e.preventDefault(); chargeOff(); } });
// botões de toque: segurar = repetir
const holdKey = { 'mv-l': 'left', 'mv-r': 'right', 'an-u': 'up', 'an-d': 'down' };
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-arh]'); if (!b || !M) return; e.preventDefault();
  const k = b.dataset.arh; if (k === 'fire') chargeOn(); else if (myTurn()) keys[holdKey[k]] = true;
  b.setPointerCapture?.(e.pointerId);
});
const release = e => { const b = e.target.closest?.('[data-arh]'); if (!b || !M) return; const k = b.dataset.arh; if (k === 'fire') chargeOff(); else keys[holdKey[k]] = false; };
document.addEventListener('pointerup', release); document.addEventListener('pointercancel', release);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ar]'); if (!b) return;
  const a = b.dataset.ar, id = b.dataset.id;
  if (a === 'arena') { pick.arena = id; render(); }
  else if (a === 'mode') { pick.mode = id; if (id !== 'online') quickStop(); render(); }
  else if (a === 'quick') quickGo();
  else if (a === 'quick-x') { quickStop(); }
  else if (a === 'rematch') rematch();
  else if (a === 'emo' && M?.room && !M.over) { emote(M.me, b.dataset.e); send({ k: 'emo', e: b.dataset.e }); }
  else if (a === 'veh') { pick.veh = id; render(); lobby?.hi.send(hello()); }
  else if (a === 'go') start(pick.arena, pick.veh);
  else if (a === 'again') { M = null; start(pick.arena, pick.veh); if (!M) { show(false); render(); } }
  else if (a === 'leave') leave();
  else if (a === 'inv') invite(id);
  else if (a === 'acc') accept(id);
  else if (a === 'rej') { const d = invites.get(id); invites.delete(id); if (d) lobby?.no.send({ id: d.id, why: 'recusou' }, { target: id }); paintOnline(); }
  else if (a === 'fs') fsToggle();
  else if (a === 'shot' && myTurn()) { const i = +id, me = M.t[M.me]; if (i < 2 || me.ss >= 100) me.shot = i; }
});

// ---------- duelo online: sala de espera (quem está nesta tela), partida rápida, convites e a partida ----------
const peers = new Map(), invites = new Map(), sentInv = new Map();
let lobby = null, lobbyP = null, quick = 0, inviteTick = 0;
function send(d) { try { M?.room?.g?.send(d); } catch {} }
const hello = () => { const a = ensure(G.S); return { name: myName(), veh: pick.veh, busy: !!M && !M.over, q: !!quick && !M, lv: G.S.level || 1, w: a.ow || 0, l: a.ol || 0, at: Date.now() }; };
const EMO = ['👍', '😂', '😮', '😡', 'boa!', 'gg'];
function emote(seat, e) { if (!M || !EMO.includes(e)) return; const t = M.t[seat]; t.emo = e; t.emoT = 2.6; }
function openLobby() {
  lobbyP ??= (async () => {
    const { openTableRoom } = await import('./net.js');
    const r = await openTableRoom(/^(localhost|127\.)/.test(location.hostname) ? 'art-lobby-dev' : 'art-lobby'); if (!r) return null;   // teste no computador não cai na sala de verdade
    const hi = r.room.makeAction('hi'), inv = r.room.makeAction('inv'), acc = r.room.makeAction('acc'), no = r.room.makeAction('no');
    hi.onMessage = (d, { peerId }) => { if (!d?.name) return; peers.set(peerId, { ...d, seen: Date.now() }); paintOnline(); quickTry(); };
    inv.onMessage = (d, { peerId }) => {
      if (!d?.id || (M && !M.over)) return no.send({ id: d?.id, why: 'jogando' }, { target: peerId });
      invites.set(peerId, { ...d, at: Date.now() });
      if (d.auto && quick) return accept(peerId);   // partida rápida dos dois lados: entra direto
      if (M?.over) paintRematch(); else { paintOnline(); say(`⚔️ ${d.name} te desafiou na artilharia!`); sfx.tick?.(0.7); }
      ensureTick();
    };
    acc.onMessage = (d, { peerId }) => {
      const mine = sentInv.get(peerId); if (!mine || mine.id !== d?.id || (M && !M.over)) return;
      sentInv.clear(); quick = 0;
      match(mine.id, mine.seed, 0, [{ name: myName(), veh: mine.veh }, { name: d.name, veh: d.veh }], peerId);
    };
    no.onMessage = (d, { peerId }) => { const mine = sentInv.get(peerId); if (!mine || mine.id !== d?.id) return; sentInv.delete(peerId); paintOnline(); if (!mine.auto) say(d.why === 'jogando' ? 'Esse jogador está numa partida agora.' : 'Desafio recusado.'); };
    r.room.onPeerJoin = id => hi.send(hello(), { target: id });
    r.room.onPeerLeave = id => { peers.delete(id); invites.delete(id); sentInv.delete(id); paintOnline(); };
    setInterval(() => { hi.send(hello()); const old = Date.now() - 16000; for (const [k, p] of peers) if (p.seen < old) peers.delete(k); paintOnline(); quickTry(); }, 5000);
    hi.send(hello());
    return (lobby = { ...r, hi, inv, acc, no });
  })().catch(() => null);
  return lobbyP;
}
// convites vencem em 30 s: um relógio só, que repinta as contagens
function ensureTick() {
  if (inviteTick) return;
  inviteTick = setInterval(() => {
    const now = Date.now();
    for (const [k, d] of invites) if (now - d.at > 30000) invites.delete(k);
    for (const [k, d] of sentInv) if (now - d.at > 30000) sentInv.delete(k);
    paintOnline(); if (M?.over) paintRematch();
    if (!invites.size && !sentInv.size && !quick) { clearInterval(inviteTick); inviteTick = 0; }
  }, 1000);
}
const left = d => Math.max(0, 30 - Math.floor((Date.now() - d.at) / 1000));
function quickHTML() {
  if (!quick) return `<div><b>⚡ partida rápida</b><small>entra na fila e começa sozinho com o primeiro jogador que também estiver procurando</small></div><button class="btn btn--gold btn--lg" data-ar="quick" ${lobby ? '' : 'disabled'}>procurar adversário</button>`;
  const secs = Math.floor((Date.now() - quick) / 1000), n = [...peers.values()].filter(p => p.q).length;
  return `<div><b><span class="ar-spin"></span> procurando adversário… <span class="muted">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</span></b><small>${n ? `${n} ${n === 1 ? 'jogador procurando' : 'jogadores procurando'}: conectando…` : 'ninguém mais na fila agora. Você também pode desafiar alguém da lista abaixo.'}</small></div><button class="btn btn--glass" data-ar="quick-x">cancelar</button>`;
}
function onlineHTML() {
  if (!lobby) return '<p class="ar-empty">conectando à sala…</p>';
  const inc = [...invites].map(([id, d]) => `<div class="ar-inv">${ava(d.name)}<span><b>${esc(d.name)}</b> te desafiou<small>${esc(VEH[d.veh]?.label || '')} · ${left(d)} s para responder</small></span><i class="ar-inv__bar" style="--p:${left(d) / 30}"></i><button class="btn btn--gold btn--sm" data-ar="acc" data-id="${esc(id)}">aceitar</button><button class="btn btn--glass btn--sm" data-ar="rej" data-id="${esc(id)}">recusar</button></div>`).join('');
  const list = [...peers].sort(([, x], [, y]) => (x.busy - y.busy) || (y.q - x.q) || x.name.localeCompare(y.name));
  return inc + (list.length ? `<div class="ar-players">${list.map(([id, p]) => { const st = p.busy ? ['jogando', 'busy'] : p.q ? ['procurando partida', 'q'] : ['disponível', 'ok'], sent = sentInv.get(id);
    return `<div class="ar-pl">${ava(p.name)}<div class="ar-pl__info"><b>${esc(p.name)}</b><small>nível ${int(p.lv || 1)} · ${int(p.w || 0)}V ${int(p.l || 0)}D online</small><small><span class="ar-st ar-st--${st[1]}">${st[0]}</span> ${esc(VEH[p.veh]?.label || '')}</small></div>
      ${sent ? `<span class="ar-wait">aguardando… ${left(sent)} s</span>` : `<button class="btn btn--glass btn--sm" data-ar="inv" data-id="${esc(id)}" ${p.busy ? 'disabled' : ''}>⚔️ desafiar</button>`}</div>`; }).join('')}</div>`
    : '<p class="ar-empty">Ninguém na sala agora. Fique nesta tela ou entre na partida rápida: quem abrir a artilharia aparece aqui na hora.</p>');
}
function paintOnline() {
  if (M && !M.over) return;
  const el = $('#ar-online'); if (el) el.innerHTML = onlineHTML();
  const q = $('#ar-quick'); if (q) q.innerHTML = quickHTML();
  const c = $('#ar-count'); if (c) c.textContent = lobby ? peers.size + 1 : '…';
}
function paintRematch() {
  const el = $('#ar-rm'); if (!el || !M?.over) return;
  const d = M.peer && invites.get(M.peer), mine = M.peer && sentInv.get(M.peer);
  el.innerHTML = d ? `<p><b>${esc(d.name)}</b> quer revanche (${left(d)} s)</p><button class="btn btn--gold" data-ar="acc" data-id="${esc(M.peer)}">aceitar revanche</button>` : mine ? `<p class="muted small">revanche pedida… ${left(mine)} s</p>` : '';
}
async function invite(id, auto = false) {
  const l = await openLobby(); if (!l) return say('sem conexão com a sala online.', true);
  const d = { id: Math.random().toString(36).slice(2, 10), seed: (Math.random() * 2 ** 31) | 0, name: myName(), veh: pick.veh, auto, at: Date.now() };
  sentInv.set(id, d); l.inv.send(d, { target: id }); paintOnline(); ensureTick();
}
function rematch() { if (!M?.peer) return; const p = M.peer; if (invites.has(p)) return accept(p); invite(p); paintRematch(); }
async function accept(id) {
  const d = invites.get(id), l = await openLobby(); if (!d || !l) return;
  invites.clear(); sentInv.clear(); quick = 0;
  l.acc.send({ id: d.id, name: myName(), veh: pick.veh }, { target: id });
  match(d.id, d.seed, 1, [{ name: d.name, veh: d.veh }, { name: myName(), veh: pick.veh }], id);
}
// partida rápida: quem está na fila chama o outro da fila; só o de id menor chama, para os dois não se chamarem juntos
function quickGo() { quick = Date.now(); lobby?.hi.send(hello()); ensureTick(); paintOnline(); quickTry(); }
function quickStop() { if (!quick) return; quick = 0; lobby?.hi.send(hello()); paintOnline(); }
function quickTry() {
  if (!quick || !lobby || (M && !M.over) || [...sentInv.values()].some(d => d.auto)) return;
  const other = [...peers].find(([id, p]) => p.q && !p.busy && lobby.selfId < id);
  if (other) invite(other[0], true);
}
async function match(id, seed, me, seats, peer) {
  const { openTableRoom } = await import('./net.js');
  const r = await openTableRoom(`art-${id}`); if (!r) return say('não deu para abrir a partida online.', true);
  const g = r.room.makeAction('g'), room = { g, leave: () => r.room.leave() };
  M = null;
  begin('online', seed, me, seats, room); M.peer = peer;
  show(true); if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
  lobby?.hi.send(hello());
  g.onMessage = d => {
    if (!M || M.room !== room || M.over) return;
    if (d?.k === 'bye') { banner('o adversário saiu'); return end(true); }
    if (d?.k === 'emo') return emote(1 - M.me, d.e);
    M.inbox.push(d);
  };
  r.room.onPeerJoin = () => { if (M?.room === room && M.phase === 'wait') { M.phase = 'aim'; M.left = TURN_S; banner(M.turn === M.me ? 'sua vez!' : `vez de ${M.t[M.turn].name}`); } };
  r.room.onPeerLeave = () => { if (M?.room === room && !M.over) { banner('o adversário caiu'); setTimeout(() => { if (M?.room === room && !M.over) end(true); }, 8000); } };
}
// vez do adversário: aplica o que ele mandou (movimento, tiro ou tempo esgotado)
function inbox(t) {
  while (M.inbox.length && M.phase === 'aim') {
    const d = M.inbox.shift();
    if (!['mv', 'fire', 'skip'].includes(d?.k)) continue;
    t.x = d.x; t.ang = d.ang; t.dir = d.dir; t.shot = d.shot;
    if (d.k === 'mv') t.y = (groundY(t.x, t.y - 8) ?? t.y + 1) - 1;
    if (d.k === 'fire') { t.y = d.y; fire(t, d.pow); }
    if (d.k === 'skip') { t.y = d.y; banner('tempo esgotado'); M.phase = 'settle'; M.settle = 0.6; }
  }
}
