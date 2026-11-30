// Artilharia 21 (jogos > artilharia): duelo de artilharia por turnos contra bots. Original do 21 World (gênero artilharia:
// ângulo, força, vento, terreno que se destrói). Veículos da fazenda e da frota armados; cada vitória em arena paga dinheiro.
// Economia: entrada sai da carteira antes da partida (sair, recarregar ou perder = perde a entrada); vitória paga 1,8x.
// Treino é de graça e paga pouco. Teto de lucro e de partidas por dia (s.art), dificuldade do bot sobe com a entrada.
// Duelo online (1x1 entre jogadores): mesma semente nos dois aparelhos (terreno, vento, quem começa) e cada um manda só
// o que faz na sua vez (posição, ângulo, tiro); a física roda igual nos dois. Vitória online paga um prêmio fixo da casa.
import * as sfx from './sfx.js';
import { G, $, esc, brl, int, say, save, note, today } from './store.js';
import { avatarSVG, NPC_LOOKS } from './avatar.js';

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
  canavial: { label: 'Canavial ao pôr do sol', sky: ['#1e1b4b', '#9a3412', '#fdba74'], hill: '#3b2a4a', grass: [132, 204, 22], dirt: [120, 72, 40], shape: 'serra', deco: 'farm', sun: '#fb923c' },
  mina:     { label: 'Mina a céu aberto', sky: ['#0c4a6e', '#38bdf8', '#e0f2fe'], hill: '#57534e', grass: [168, 162, 158], dirt: [146, 84, 52], shape: 'canyon', deco: 'mine' },
  cafe:     { label: 'Serra do café', sky: ['#052e16', '#166534', '#bbf7d0'], hill: '#14532d', grass: [74, 222, 128], dirt: [92, 52, 32], shape: 'ilhas', deco: 'mountain', sun: '#fef9c3' },
  salina:   { label: 'Salina de noite', sky: ['#020617', '#1e293b', '#475569'], hill: '#1e293b', grass: [226, 232, 240], dirt: [100, 116, 139], shape: 'serra', deco: 'night' },
  avenida:  { label: 'Avenida 21 ao entardecer', sky: ['#0f172a', '#6d28d9', '#f472b6'], hill: '#1e1b4b', grass: [148, 163, 184], dirt: [71, 85, 105], shape: 'canyon', deco: 'city', sun: '#fda4af' },
};

// ---------- conta (s.art) ----------
export function ensure(s) {
  const a = (s.art ??= { day: '', paid: 0, net: 0, free: 0, w: 0, l: 0, earned: 0, streak: 0, best: 0 });
  if (a.day !== today()) Object.assign(a, { day: today(), paid: 0, net: 0, free: 0, onl: 0 });
  if (a.pts == null) a.pts = Math.max(0, (a.ow || 0) * 25 - (a.ol || 0) * 10 + Math.max(0, (a.w || 0) - (a.ow || 0)) * 2);   // quem jogou antes do ranking começa com o que já ganhou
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
  a.pts = Math.max(0, (a.pts || 0) + (won ? (A.online ? PTS.online : PTS[k] || 0) : A.online ? PTS.onlineLoss : 0));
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
  begin(arena, (Math.random() * 2 ** 31) | 0, 0, [{ name: myName(), veh, look: G.S.avatar }, { name: A.bot, veh: Object.keys(VEH)[Math.random() * 4 | 0], bot: true, look: Object.values(NPC_LOOKS)[Math.random() * Object.keys(NPC_LOOKS).length | 0] }]);
}
// seats[0] fica à esquerda, seats[1] à direita; me = qual deles é este aparelho
function begin(arena, seed, me, seats, room = null, mapKey = null) {
  SR = seeded(seed);
  const keys = Object.keys(MAPS), rk = keys[SR() * keys.length | 0], mk = MAPS[mapKey] ? mapKey : rk, map = MAPS[mk];
  setup();
  genTerrain(map); buildBg(map);
  const L = tank(0, seats[0].name, seats[0].veh, srnd(180, 330), !!seats[0].bot), R = tank(1, seats[1].name, seats[1].veh, srnd(W - 330, W - 180), !!seats[1].bot);
  L.dir = 1; R.dir = -1; R.ang = 50;
  if (room) (me === 0 ? R : L).remote = true;
  [L, R].forEach((t, i) => { t.look = seats[i].look || Object.values(NPC_LOOKS)[i * 3 % Object.keys(NPC_LOOKS).length]; t.img = face(t.look); });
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
  pushRank();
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
// ---------- arte: piloto (o boneco do jogador, avatar.js) e os veículos desenhados à mão ----------
const faces = new Map();
function face(look) {
  if (typeof Image === 'undefined' || !look) return null;
  const k = JSON.stringify(look); if (faces.has(k)) return faces.get(k);
  // o boneco usa as cores do tema (var(--skin-3)...): numa imagem elas não existem, então entram as cores de verdade
  const css = getComputedStyle(document.documentElement);
  let svg = avatarSVG(look, {}).replace(/var\((--[\w-]+)\)/g, (m, v) => css.getPropertyValue(v).trim() || '#999');
  if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  faces.set(k, img); return img;
}
const mix = (hex, to, a) => { const n = parseInt(hex.slice(1), 16), t = to ? 255 : 0, ch = v => Math.round(v + (t - v) * a); return `rgb(${ch(n >> 16 & 255)},${ch(n >> 8 & 255)},${ch(n & 255)})`; };
const shade = (c, hex, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mix(hex, 1, 0.3)); g.addColorStop(1, mix(hex, 0, 0.35)); return g; };
function wheel(c, x, y, r, rim = '#9ca3af') {
  c.fillStyle = '#111827'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = '#374151'; c.lineWidth = Math.max(1, r / 5); c.beginPath(); c.arc(x, y, r - r / 6, 0, 7); c.stroke();
  c.fillStyle = rim; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); c.stroke(); }
  c.fillStyle = '#e5e7eb'; c.beginPath(); c.arc(x, y, r * 0.14, 0, 7); c.fill();
}
// cabeça do piloto num círculo (sem imagem pronta: bolinha com a cor da pele)
function pilot(c, x, y, r, img) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  if (img?.complete && img.naturalWidth) c.drawImage(img, x - r * 1.5, y - r * 1.25, r * 3, r * 3.4);
  else { c.fillStyle = '#d4a373'; c.fill(); }
  c.restore(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
// corpo do veículo virado para a direita, chão em y = 0 (cabe em x -30..32, y -48..0)
function body(c, veh, img) {
  const col = VEH[veh].col; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
  if (veh === 'trator') {
    c.fillStyle = shade(c, col, -26, -10); c.beginPath(); c.roundRect(-4, -26, 26, 14, [3, 6, 3, 3]); c.fill(); c.stroke();   // capô
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.fillRect(8 + i * 3.4, -23, 1.6, 8);   // grade
    c.fillStyle = '#4b5563'; c.fillRect(13, -36, 3, 11); c.fillStyle = '#1f2937'; c.fillRect(12, -38, 5, 3);   // escapamento
    c.fillStyle = shade(c, col, -46, -12); c.beginPath(); c.roundRect(-22, -44, 20, 32, 3); c.fill(); c.stroke();   // cabine
    c.fillStyle = 'rgba(186,230,253,.55)'; c.beginPath(); c.roundRect(-19, -41, 14, 14, 2); c.fill();
    pilot(c, -12, -34, 6.5, img);
    c.fillStyle = '#111827'; c.fillRect(-24, -47, 24, 4);   // teto
    wheel(c, -12, -13, 13, '#f59e0b'); wheel(c, 16, -8, 8, '#f59e0b');
  } else if (veh === 'jipe') {
    c.fillStyle = '#1f2937'; c.beginPath(); c.arc(-27, -18, 7, 0, 7); c.fill();   // estepe
    c.fillStyle = shade(c, col, -28, -8); c.beginPath(); c.moveTo(-25, -10); c.lineTo(-25, -24); c.lineTo(4, -24); c.lineTo(10, -20); c.lineTo(26, -18); c.lineTo(27, -10); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#111827'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, -24); c.lineTo(-16, -40); c.lineTo(2, -40); c.lineTo(4, -24); c.stroke();   // santantônio
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    pilot(c, -7, -31, 6.5, img);
    c.fillStyle = 'rgba(186,230,253,.6)'; c.beginPath(); c.moveTo(4, -24); c.lineTo(8, -34); c.lineTo(10, -34); c.lineTo(8, -24); c.fill();   // para-brisa
    c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.fillText('★', -16, -13);
    c.fillStyle = '#fde68a'; c.beginPath(); c.arc(25, -16, 2.2, 0, 7); c.fill();   // farol
    wheel(c, -14, -8, 8.5); wheel(c, 16, -8, 8.5);
  } else if (veh === 'blindado') {
    c.fillStyle = '#1f2937'; c.beginPath(); c.roundRect(-28, -13, 56, 13, 6.5); c.fill(); c.stroke();   // esteira
    for (let i = -22; i <= 22; i += 9) wheel(c, i, -6.5, 4.6, '#6b7280');
    c.fillStyle = shade(c, col, -28, -12); c.beginPath(); c.moveTo(-26, -13); c.lineTo(-20, -27); c.lineTo(20, -27); c.lineTo(28, -13); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = -14; i <= 14; i += 7) { c.beginPath(); c.arc(i, -20, 1.3, 0, 7); c.fill(); }   // rebites
    c.fillStyle = shade(c, col, -40, -26); c.beginPath(); c.ellipse(0, -28, 14, 11, 0, Math.PI, 0); c.fill(); c.stroke();   // torre
    pilot(c, -2, -42, 6.5, img);
    c.fillStyle = '#374151'; c.beginPath(); c.ellipse(-2, -36, 9, 3, 0, 0, 7); c.fill();   // escotilha
  } else {
    c.fillStyle = '#a16207'; c.beginPath(); c.roundRect(14, -20, 18, 14, 3); c.fill(); c.stroke();   // plataforma de corte
    c.strokeStyle = '#78350f'; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(16 + i * 3.5, -20); c.lineTo(16 + i * 3.5, -6); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    c.fillStyle = shade(c, col, -36, -10); c.beginPath(); c.roundRect(-26, -36, 40, 26, 4); c.fill(); c.stroke();   // corpo
    c.fillStyle = '#4b5563'; c.beginPath(); c.moveTo(-22, -36); c.lineTo(-30, -46); c.lineTo(-27, -48); c.lineTo(-18, -36); c.fill();   // tubo de descarga
    c.fillStyle = shade(c, col, -50, -34); c.beginPath(); c.roundRect(0, -50, 16, 16, 3); c.fill(); c.stroke();   // cabine
    c.fillStyle = 'rgba(186,230,253,.55)'; c.fillRect(3, -47, 11, 10);
    pilot(c, 8, -42, 5.5, img);
    c.fillStyle = '#111827'; c.fillRect(-22, -22, 30, 2);   // faixa
    wheel(c, 6, -11, 11, '#facc15'); wheel(c, -18, -7, 7, '#facc15');
  }
}
// retrato do veículo com o piloto (cartões do lobby e das salas)
const pics = new Map();
export function vehPic(veh, look) {
  if (typeof document === 'undefined') return '';
  const k = veh + JSON.stringify(look || {}); if (pics.has(k)) return pics.get(k);
  const img = face(look), make = () => {
    const c = document.createElement('canvas'); c.width = 170; c.height = 118; const x = c.getContext('2d');
    x.translate(82, 110); x.scale(1.85, 1.85);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 0, 30, 3.5, 0, 0, 7); x.fill();
    x.save(); x.translate(4, -24); x.rotate(-0.6); x.fillStyle = '#1f2937'; x.fillRect(0, -2.5, 26, 5); x.fillStyle = '#9ca3af'; x.fillRect(22, -3.5, 6, 7); x.restore();
    body(x, veh, img); return c.toDataURL();
  };
  let url = make(); pics.set(k, url);
  if (img && !img.complete) img.onload = () => { pics.set(k, make()); paintOnline(); paintRoom(); };
  return url;
}
function drawVeh(t) {
  ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.tilt);
  if (t.flash > 0) ctx.filter = 'brightness(2)';
  ctx.scale(t.dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 1, 28, 3, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.translate(4, -24); ctx.rotate(-t.ang * Math.PI / 180 - t.tilt * t.dir);   // canhão no ângulo do mundo, como sai o tiro
  ctx.fillStyle = '#1f2937'; ctx.fillRect(0, -3, 27, 6); ctx.fillStyle = '#9ca3af'; ctx.fillRect(23, -4, 6, 8); ctx.restore();
  body(ctx, t.veh, t.img);
  ctx.restore();
  // nome e vida em cima do veículo
  const bw = 74, f = t.hp / t.max;
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(t.x - bw / 2 - 1, t.y - 64, bw + 2, 10);
  ctx.fillStyle = f > 0.5 ? '#22c55e' : f > 0.25 ? '#eab308' : '#ef4444'; ctx.fillRect(t.x - bw / 2, t.y - 63, bw * f, 8);
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = t !== M.t[M.me] ? '#fecaca' : '#bbf7d0';
  ctx.fillText(t.name.slice(0, 16), t.x, t.y - 70);
  if (M.t[M.turn] === t && !M.over) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(t.x - 7, t.y - 104); ctx.lineTo(t.x + 7, t.y - 104); ctx.lineTo(t.x, t.y - 94); ctx.fill(); }
}
// cenário de fundo de cada mapa: desenhado uma vez por partida
let bgc = null;
function buildBg(m) {
  bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; const c = bgc.getContext('2d'), R = seeded(7);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, m.sky[0]); g.addColorStop(0.62, m.sky[1]); g.addColorStop(1, m.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (m.deco === 'night') {
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.fillRect(R() * W, R() * H * 0.55, R() < 0.1 ? 2.5 : 1.5, R() < 0.1 ? 2.5 : 1.5); }
    c.fillStyle = '#f8fafc'; c.shadowColor = '#e2e8f0'; c.shadowBlur = 40; c.beginPath(); c.arc(W * 0.78, 170, 46, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = m.sky[0]; c.beginPath(); c.arc(W * 0.78 + 18, 160, 42, 0, 7); c.fill();
  } else {
    c.fillStyle = m.sun || '#fde68a'; c.shadowColor = m.sun || '#fde68a'; c.shadowBlur = 60; c.globalAlpha = 0.9; c.beginPath(); c.arc(W * 0.72, m.deco === 'farm' ? 400 : 190, 70, 0, 7); c.fill(); c.shadowBlur = 0; c.globalAlpha = 1;
    c.fillStyle = 'rgba(255,255,255,.25)'; for (let i = 0; i < 6; i++) { const x = R() * W, y = 90 + R() * 200, s = 40 + R() * 50; c.beginPath(); c.ellipse(x, y, s * 1.8, s * 0.45, 0, 0, 7); c.ellipse(x + s, y - s * 0.25, s, s * 0.5, 0, 0, 7); c.fill(); }
  }
  // morros ao longe (duas camadas)
  for (const [a, base, amp, f] of [[0.35, 0.5, 70, 0.003], [0.6, 0.58, 45, 0.006]]) {
    c.globalAlpha = a; c.fillStyle = m.hill; c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) c.lineTo(x, H * base + amp * Math.sin(x * f + base * 9) + amp * 0.4 * Math.sin(x * f * 3.1));
    c.lineTo(W, H); c.fill();
  }
  c.globalAlpha = 0.55; c.fillStyle = m.hill;
  const sil = (fn) => { c.beginPath(); fn(); c.fill(); };
  if (m.deco === 'farm') {   // silos, celeiro e cata-vento
    for (const [x, h] of [[220, 160], [262, 130]]) sil(() => { c.rect(x, H * 0.5 - h, 34, h); c.ellipse(x + 17, H * 0.5 - h, 17, 12, 0, Math.PI, 0); });
    sil(() => { c.moveTo(1180, H * 0.53); c.lineTo(1180, H * 0.45); c.lineTo(1230, H * 0.4); c.lineTo(1280, H * 0.45); c.lineTo(1280, H * 0.53); });
    sil(() => { c.rect(1400, H * 0.36, 6, H * 0.18); }); c.strokeStyle = m.hill; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; c.beginPath(); c.moveTo(1403, H * 0.36); c.lineTo(1403 + Math.cos(a) * 46, H * 0.36 + Math.sin(a) * 46); c.stroke(); }
  } else if (m.deco === 'mine') {   // escavadeira e torre de mina
    sil(() => { c.rect(300, H * 0.3, 14, H * 0.25); c.moveTo(270, H * 0.3); c.lineTo(345, H * 0.3); c.lineTo(307, H * 0.22); });
    sil(() => { c.rect(1150, H * 0.47, 120, 36); c.moveTo(1240, H * 0.47); c.lineTo(1330, H * 0.33); c.lineTo(1345, H * 0.35); c.lineTo(1262, H * 0.47); c.rect(1325, H * 0.33, 34, 34); });
  } else if (m.deco === 'mountain') {   // picos com neve
    for (const [x, h, w2] of [[260, 300, 260], [620, 360, 300], [1250, 330, 280]]) { c.globalAlpha = 0.85; c.fillStyle = mix(m.hill, 0, 0.25); sil(() => { c.moveTo(x - w2, H * 0.6); c.lineTo(x, H * 0.6 - h); c.lineTo(x + w2, H * 0.6); }); c.globalAlpha = 0.7; c.fillStyle = '#f1f5f9'; sil(() => { c.moveTo(x - 50, H * 0.6 - h + 60); c.lineTo(x, H * 0.6 - h); c.lineTo(x + 50, H * 0.6 - h + 60); }); c.fillStyle = m.hill; }
  } else if (m.deco === 'city') {   // prédios com janelas acesas
    for (let x = 0; x < W; x += 52 + R() * 40) { const w2 = 40 + R() * 46, h = 120 + R() * 260; c.globalAlpha = 0.75; c.fillStyle = m.hill; c.fillRect(x, H * 0.6 - h, w2, h);
      c.globalAlpha = 0.6; c.fillStyle = '#fde68a'; for (let y = H * 0.6 - h + 12; y < H * 0.6 - 10; y += 16) for (let xx = x + 6; xx < x + w2 - 8; xx += 12) if (R() < 0.35) c.fillRect(xx, y, 5, 7); }
  } else if (m.deco === 'night') {   // salinas: montes de sal
    for (let i = 0; i < 7; i++) { const x = 120 + i * 220, h = 40 + R() * 50; c.globalAlpha = 0.45; c.fillStyle = '#cbd5e1'; sil(() => { c.moveTo(x - 60, H * 0.56); c.lineTo(x, H * 0.56 - h); c.lineTo(x + 60, H * 0.56); }); }
  }
  c.globalAlpha = 1;
}
function draw() {
  const k = cv._k || 1, m = M.map;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  if (bgc) ctx.drawImage(bgc, 0, 0); else { ctx.fillStyle = m.sky[1]; ctx.fillRect(0, 0, W, H); }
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
  ctx.textAlign = 'left';
  const w = 380, h = 96, V = VEH[p.veh], f = Math.max(0, p.hp / p.max);
  ctx.fillStyle = 'rgba(2,6,23,.78)'; ctx.beginPath(); ctx.roundRect(x, 14, w, h, 16); ctx.fill();
  ctx.strokeStyle = turn ? '#fde047' : mine ? 'rgba(74,222,128,.45)' : 'rgba(248,113,113,.45)'; ctx.lineWidth = turn ? 4 : 2; ctx.stroke();
  ctx.fillStyle = V.col; ctx.beginPath(); ctx.arc(x + 46, 62, 32, 0, 7); ctx.fill();
  pilot(ctx, x + 46, 62, 29, p.img);
  ctx.strokeStyle = V.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 46, 62, 31, 0, 7); ctx.stroke();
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
  if (M && !M.over) { finish(G.S, M.arena, false); if (M.room) { const o = ensure(G.S); o.ol = (o.ol || 0) + 1; } save(); pushRank(); }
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
  if (!pushedOnce && visible() && (ensure(G.S).w + ensure(G.S).l)) { pushedOnce = true; pushRank(); }   // quem já jogou entra no ranking sem precisar de outra partida
  if (room) { el.innerHTML = roomHTML(); return; }
  const s = G.S, a = ensure(s), on = pick.mode === 'online', rk = pick.mode === 'rank';
  el.innerHTML = `<header class="ar-hero">
      <div class="ar-me"><span class="ar-me__pic"><img src="${vehPic(pick.veh, G.S.avatar)}" alt=""></span><div><b>${esc(myName())}</b><small>nível ${int(s.level || 1)} · ${int(a.w)}V ${int(a.l)}D · ${pct(a.w, a.l)}% de vitórias</small>
        <small>online: <b>${int(a.ow || 0)}V ${int(a.ol || 0)}D</b> · ganhou <b class="good">${brl(a.earned)}</b> no total</small></div></div>
      <div class="ar-live"><span class="ar-dot"></span><b id="ar-count">${lobby ? peers.size + 1 : '…'}</b> online na artilharia</div>
    </header>
    <div class="ar-modes" role="tablist">
      <button role="tab" class="ar-mode${on ? ' is-on' : ''}" aria-selected="${on}" data-ar="mode" data-id="online">⚔️ jogar online<small>salas, partida rápida e desafios</small></button>
      <button role="tab" class="ar-mode${pick.mode === 'bots' ? ' is-on' : ''}" aria-selected="${pick.mode === 'bots'}" data-ar="mode" data-id="bots">🤖 contra bots<small>treino e arenas com aposta</small></button>
      <button role="tab" class="ar-mode${rk ? ' is-on' : ''}" aria-selected="${rk}" data-ar="mode" data-id="rank">🏆 ranking<small>os melhores artilheiros</small></button>
    </div>
    ${rk ? rankHTML() : `<section class="ar-sec"><h3 class="ar-h">seu veículo</h3>${vehsHTML()}</section>`}
    ${rk ? '' : on ? `<div class="ar-lob">
      <section class="ar-lob__main">
        <div class="ar-quick" id="ar-quick">${quickHTML()}</div>
        <div class="ar-rhead"><h3 class="ar-h">salas abertas</h3><button class="btn btn--gold btn--sm" data-ar="room-new">＋ criar sala</button></div>
        <div id="ar-rooms">${roomsHTML()}</div>
      </section>
      <aside class="ar-lob__side"><h3 class="ar-h">jogadores online</h3><div id="ar-online">${onlineHTML()}</div>
        <p class="muted small">Vitória online paga ${brl(ARENAS.online.prize)} (${Math.max(0, FREE_WINS - (a.onl || 0))} prêmios hoje).</p></aside>
    </div>`
    : `<section class="ar-sec"><h3 class="ar-h">arena</h3>
      <div class="ar-arenas">${Object.entries(ARENAS).filter(([, A]) => !A.online).map(([k, A]) => { const e = canEnter(s, k); return `<button class="ar-arena${pick.arena === k ? ' is-on' : ''}" data-ar="arena" data-id="${k}" ${e && A.entry ? 'aria-disabled="true"' : ''}>
        <b>${esc(A.label)}</b><span class="ar-arena__in">${A.entry ? `entrada ${brl(A.entry)}` : 'grátis'}</span><span class="good">${A.entry ? `vitória paga ${brl(A.entry * A.pay)}` : `vitória: ${brl(A.prize)} (${Math.max(0, FREE_WINS - a.free)} hoje)`}</span>
        <small class="muted">${esc(A.txt)} · contra ${esc(A.bot)}</small>${e && A.entry ? `<small class="bad">${esc(e)}</small>` : ''}</button>`; }).join('')}</div>
      <div class="ar-stats"><span>lucro hoje <b class="${a.net >= 0 ? 'good' : 'bad'}">${brl(a.net)}</b> <small class="muted">(teto ${brl(DAY_CAP)})</small></span><span><b>${a.paid}/${DAY_PAID}</b> partidas pagas hoje</span></div>
      <button class="btn btn--gold btn--lg ar-go" data-ar="go">${ARENAS[pick.arena].entry ? `pagar ${brl(ARENAS[pick.arena].entry)} e lutar` : 'treinar'}</button></section>`}
    <p class="muted small ar-keys">⌨️ ← → anda · ↑ ↓ ângulo · segure ESPAÇO e solte para atirar · 1, 2, 3 trocam o tiro · no celular, botões embaixo do campo. Sair no meio conta como derrota.</p>`;
}
function vehsHTML() {
  return `<div class="ar-vehs">${Object.entries(VEH).map(([k, V]) => `<button class="ar-veh${pick.veh === k ? ' is-on' : ''}" data-ar="veh" data-id="${k}" style="--c:${V.col}">
    <span class="ar-veh__pic"><img src="${vehPic(k, G.S.avatar)}" alt=""></span>
    <span class="ar-veh__top"><b>${esc(V.label)}</b><small class="muted">${esc(V.txt)}</small></span>
    <span class="ar-bars">${bars(V).map(([n, v]) => `<span><em>${n}</em><i><u style="width:${Math.round(Math.min(1, v) * 100)}%"></u></i></span>`).join('')}</span>
    <span class="ar-veh__sh">${V.shots.map((S, i) => `<em class="${i === 2 ? 'ss' : ''}">${i === 2 ? '★' : i + 1} ${esc(S.n)} <small>${S.kind === 'triple' ? `3×${S.dmg}` : S.kind === 'five' ? `5×${S.dmg}` : S.dmg}</small></em>`).join('')}</span></button>`).join('')}</div>`;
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
  else if (a === 'veh') { pick.veh = id; if (room) roomSet({ veh: id }); else render(); lobby?.hi.send(hello()); }
  else if (a === 'room-new') roomNew();
  else if (a === 'room-join') roomJoin(id);
  else if (a === 'room-leave') roomLeave();
  else if (a === 'room-ready') { const me = isHost() ? room?.h : room?.g; if (me) roomSet({ ready: !me.ready }); }
  else if (a === 'room-map' && isHost()) { room.map = id; pushRoom(); lobby?.hi.send(hello()); }
  else if (a === 'room-go') roomGo();
  else if (a === 'go') start(pick.arena, pick.veh);
  else if (a === 'again') { M = null; start(pick.arena, pick.veh); if (!M) { show(false); render(); } }
  else if (a === 'leave') leave();
  else if (a === 'inv') invite(id);
  else if (a === 'acc') accept(id);
  else if (a === 'rej') { const d = invites.get(id); invites.delete(id); if (d) lobby?.no.send({ id: d.id, why: 'recusou' }, { target: id }); paintOnline(); }
  else if (a === 'fs') fsToggle();
  else if (a === 'shot' && myTurn()) { const i = +id, me = M.t[M.me]; if (i < 2 || me.ss >= 100) me.shot = i; }
});

// ---------- duelo online: sala de espera (quem está nesta tela), salas, partida rápida, convites e a partida ----------
// Tudo passa pelo canal art-lobby (net.js). Sala: quem cria é o dono e manda no estado (vagas, pronto, mapa); o outro só pede.
const peers = new Map(), invites = new Map(), sentInv = new Map();
let lobby = null, lobbyP = null, quick = 0, inviteTick = 0, room = null;
function send(d) { try { M?.room?.g?.send(d); } catch {} }
const meSeat = () => ({ name: myName(), veh: pick.veh, look: G.S.avatar, lv: G.S.level || 1 });
const hello = () => { const a = ensure(G.S); return { name: myName(), veh: pick.veh, look: G.S.avatar, busy: !!M && !M.over, q: !!quick && !M, inRoom: !!room, lv: G.S.level || 1, w: a.ow || 0, l: a.ol || 0, at: Date.now(),
  room: room && room.host === lobby?.selfId && !M ? { id: room.id, name: room.name, map: room.map, n: room.g ? 2 : 1, h: room.h.name } : null }; };
const EMO = ['👍', '😂', '😮', '😡', 'boa!', 'gg'];
function emote(seat, e) { if (!M || !EMO.includes(e)) return; const t = M.t[seat]; t.emo = e; t.emoT = 2.6; }
const isHost = () => room && lobby && room.host === lobby.selfId;
const other = () => (room ? (isHost() ? room.g?.id : room.host) : null);
function openLobby() {
  lobbyP ??= (async () => {
    const { openTableRoom } = await import('./net.js');
    const r = await openTableRoom(/^(localhost|127\.)/.test(location.hostname) ? 'art-lobby-dev' : 'art-lobby'); if (!r) return null;   // teste no computador não cai na sala de verdade
    const A = n => r.room.makeAction(n);
    const hi = A('hi'), inv = A('inv'), acc = A('acc'), no = A('no'), rj = A('rj'), rs = A('rs'), rset = A('rset'), rchat = A('rchat'), rbye = A('rbye'), rgo = A('rgo');
    hi.onMessage = (d, { peerId }) => { if (!d?.name) return; peers.set(peerId, { ...d, seen: Date.now() }); paintOnline(); quickTry(); };
    inv.onMessage = (d, { peerId }) => {
      if (!d?.id || (M && !M.over) || room) return no.send({ id: d?.id, why: 'jogando' }, { target: peerId });
      invites.set(peerId, { ...d, at: Date.now() });
      if (d.auto && quick) return accept(peerId);   // partida rápida dos dois lados: entra direto
      if (M?.over) paintRematch(); else { paintOnline(); say(`⚔️ ${d.name} te desafiou na artilharia!`); sfx.tick?.(0.7); }
      ensureTick();
    };
    acc.onMessage = (d, { peerId }) => {
      const mine = sentInv.get(peerId); if (!mine || mine.id !== d?.id || (M && !M.over)) return;
      sentInv.clear(); quick = 0;
      match(mine.id, mine.seed, 0, [{ ...meSeat(), veh: mine.veh }, { name: d.name, veh: d.veh, look: d.look }], peerId);
    };
    no.onMessage = (d, { peerId }) => {
      if (d?.why === 'cheia' || d?.why === 'fechada') { joining = null; paintOnline(); return say(d.why === 'cheia' ? 'Essa sala acabou de encher.' : 'Essa sala fechou.'); }
      const mine = sentInv.get(peerId); if (!mine || mine.id !== d?.id) return; sentInv.delete(peerId); paintOnline(); if (!mine.auto) say(d.why === 'jogando' ? 'Esse jogador está numa partida agora.' : 'Desafio recusado.');
    };
    // salas: o dono recebe os pedidos e manda o estado inteiro (rs) para o convidado
    rj.onMessage = (d, { peerId }) => {
      if (!isHost() || room.id !== d?.rid) return no.send({ why: 'fechada' }, { target: peerId });
      if (room.g && room.g.id !== peerId) return no.send({ why: 'cheia' }, { target: peerId });
      room.g = { id: peerId, name: String(d.name || '?').slice(0, 18), veh: VEH[d.veh] ? d.veh : 'trator', look: d.look, lv: d.lv || 1, ready: false };
      room.h.ready = false; chatSys(`${room.g.name} entrou na sala.`); pushRoom(); hi.send(hello()); sfx.tick?.(0.6);
    };
    rs.onMessage = (d, { peerId }) => {
      if (!d?.id || (room && room.id !== d.id) || (!room && joining !== d.id)) return;
      const chat = room?.chat || []; joining = null;
      room = { ...d, host: peerId, chat }; paintRoom(true);
    };
    rset.onMessage = (d, { peerId }) => { if (!isHost() || room.g?.id !== peerId) return; if (VEH[d.veh]) room.g.veh = d.veh; room.g.ready = !!d.ready; pushRoom(); };
    rchat.onMessage = (d, { peerId }) => { if (!room || other() !== peerId || !d?.t) return; room.chat.push({ n: d.n, t: String(d.t).slice(0, 140) }); room.chat = room.chat.slice(-40); paintRoom(); };
    rbye.onMessage = (d, { peerId }) => {
      if (!room) return;
      if (isHost() && room.g?.id === peerId) { chatSys(`${room.g.name} saiu da sala.`); room.g = null; room.h.ready = false; pushRoom(); hi.send(hello()); }
      else if (!isHost() && room.host === peerId) { room = null; say('O dono fechou a sala.'); render(); }
    };
    rgo.onMessage = (d, { peerId }) => {
      if (!room || isHost() || room.host !== peerId || !d?.id) return;
      const h = room.h, g = room.g; room = null;
      match(d.id, d.seed, 1, [{ name: h.name, veh: h.veh, look: h.look }, { ...meSeat() }], peerId, d.map);
    };
    r.room.onPeerJoin = id => hi.send(hello(), { target: id });
    r.room.onPeerLeave = id => {
      peers.delete(id); invites.delete(id); sentInv.delete(id);
      if (room && isHost() && room.g?.id === id) { chatSys(`${room.g.name} caiu.`); room.g = null; room.h.ready = false; pushRoom(); }
      else if (room && !isHost() && room.host === id) { room = null; say('O dono da sala caiu.'); render(); }
      paintOnline();
    };
    setInterval(() => { hi.send(hello()); const old = Date.now() - 16000; for (const [k, p] of peers) if (p.seen < old) peers.delete(k); paintOnline(); quickTry(); }, 5000);
    hi.send(hello());
    return (lobby = { ...r, hi, inv, acc, no, rj, rs, rset, rchat, rbye, rgo });
  })().catch(() => null);
  return lobbyP;
}
let joining = null;
// ---------- salas ----------
const MAP_KEYS = () => Object.keys(MAPS);
function mapThumb(k) { const m = MAPS[k] || MAPS.canavial; return `background:linear-gradient(180deg, ${m.sky[0]}, ${m.sky[1]} 55%, ${m.sky[2]} 70%, rgb(${m.dirt.join(',')}) 71%, rgb(${m.dirt.map(v => v * 0.6 | 0).join(',')}))`; }
function roomsHTML() {
  if (!lobby) return '<p class="ar-empty">conectando…</p>';
  const list = [...peers].filter(([, p]) => p.room);
  if (!list.length) return '<p class="ar-empty">Nenhuma sala aberta. Crie a sua: quem estiver online vê na hora e entra com um toque.</p>';
  return `<div class="ar-rooms">${list.map(([id, p]) => { const full = p.room.n >= 2 || p.busy; return `<div class="ar-room${full ? ' is-full' : ''}">
    <span class="ar-room__map" style="${mapThumb(p.room.map)}"><small>${esc(MAPS[p.room.map]?.label || 'mapa aleatório')}</small></span>
    <div class="ar-room__info"><b>${esc(p.room.name)}</b><small>dono: ${esc(p.room.h)} · nível ${int(p.lv || 1)}</small><span class="ar-room__slots"><i class="on"></i><i class="${p.room.n >= 2 ? 'on' : ''}"></i> ${p.room.n}/2</span></div>
    ${full ? '<span class="ar-wait">cheia</span>' : `<button class="btn btn--gold btn--sm" data-ar="room-join" data-id="${esc(id)}" ${joining ? 'disabled' : ''}>${joining === p.room.id ? 'entrando…' : 'entrar'}</button>`}</div>`; }).join('')}</div>`;
}
async function roomNew() {
  if (!(await openLobby())) return say('sem conexão com a sala online.', true);
  const nm = (prompt('Nome da sala:', `sala de ${myName()}`) || '').trim().slice(0, 28); if (!nm) return;
  quickStop();
  room = { id: Math.random().toString(36).slice(2, 10), name: nm, map: 'aleatorio', host: lobby.selfId, h: { ...meSeat(), ready: false }, g: null, chat: [] };
  chatSys('Sala criada. Espere alguém entrar, escolha o mapa e aperte começar quando os dois estiverem prontos.');
  lobby.hi.send(hello()); render();
}
function roomJoin(hostId) {
  const p = peers.get(hostId); if (!p?.room || !lobby) return;
  quickStop(); joining = p.room.id; paintOnline();
  lobby.rj.send({ rid: p.room.id, ...meSeat() }, { target: hostId });
  setTimeout(() => { if (joining === p.room.id) { joining = null; paintOnline(); say('A sala não respondeu.'); } }, 8000);
}
function pushRoom() { if (!isHost()) return; const { chat, host, ...st } = room; if (room.g) lobby.rs.send(st, { target: room.g.id }); paintRoom(); }
function chatSys(t) { if (!room) return; room.chat.push({ sys: true, t }); room.chat = room.chat.slice(-40); }
function roomLeave() {
  if (!room) return;
  const o = other(); if (o) lobby?.rbye.send({ rid: room.id }, { target: o });
  room = null; lobby?.hi.send(hello()); render();
}
function roomSet(patch) {
  if (!room) return;
  const mine = isHost() ? room.h : room.g; if (!mine) return;
  Object.assign(mine, patch);
  if (isHost()) pushRoom(); else { lobby.rset.send({ ready: mine.ready, veh: mine.veh }, { target: room.host }); paintRoom(); }
}
function roomGo() {
  if (!isHost() || !room.g || !room.g.ready || !room.h.ready) return;
  const id = Math.random().toString(36).slice(2, 10), seed = (Math.random() * 2 ** 31) | 0, map = room.map === 'aleatorio' ? null : room.map, g = room.g;
  lobby.rgo.send({ id, seed, map }, { target: g.id });
  room = null;
  match(id, seed, 0, [{ ...meSeat() }, { name: g.name, veh: g.veh, look: g.look }], g.id, map);
}
function slotHTML(s, mine, hostSlot) {
  if (!s) return `<div class="ar-slot is-empty"><span class="ar-slot__pic">?</span><b>vaga livre</b><small>esperando adversário…</small></div>`;
  return `<div class="ar-slot${s.ready ? ' is-ready' : ''}${mine ? ' is-me' : ''}" style="--c:${VEH[s.veh].col}">
    <span class="ar-slot__badge">${hostSlot ? '👑 dono' : 'convidado'}</span>
    <span class="ar-slot__pic"><img src="${vehPic(s.veh, s.look)}" alt=""></span>
    <b>${esc(s.name)}${mine ? ' <small>(você)</small>' : ''}</b><small>nível ${int(s.lv || 1)} · ${esc(VEH[s.veh].label)}</small>
    <span class="ar-slot__st">${s.ready ? '✔ PRONTO' : 'escolhendo…'}</span></div>`;
}
function roomHTML() {
  const host = isHost(), me = host ? room.h : room.g, both = room.h?.ready && room.g?.ready;
  return `<div class="ar-roomv">
    <header class="ar-roomv__top"><div><small class="muted">sala online</small><h3>${esc(room.name)}</h3></div><button class="btn btn--glass btn--sm" data-ar="room-leave">sair da sala</button></header>
    <div class="ar-roomv__grid">
      <div class="ar-vs">${slotHTML(room.h, host, true)}<span class="ar-vs__x">VS</span>${slotHTML(room.g, !host && !!room.g, false)}</div>
      <aside class="ar-roomv__side">
        <h4>mapa ${host ? '' : '<small class="muted">(o dono escolhe)</small>'}</h4>
        <div class="ar-maps">${['aleatorio', ...MAP_KEYS()].map(k => `<button class="ar-mapb${room.map === k ? ' is-on' : ''}" ${host ? `data-ar="room-map" data-id="${k}"` : 'disabled'} style="${k === 'aleatorio' ? 'background:linear-gradient(135deg,#334155,#0f172a)' : mapThumb(k)}"><span>${k === 'aleatorio' ? '🎲 aleatório' : esc(MAPS[k].label)}</span></button>`).join('')}</div>
        <h4>chat da sala</h4>
        <div class="ar-chat" id="ar-chat">${room.chat.map(c => (c.sys ? `<p class="sys">${esc(c.t)}</p>` : `<p><b>${esc(c.n)}:</b> ${esc(c.t)}</p>`)).join('')}</div>
        <form class="ar-chatf" data-ar-chat><input class="input" name="t" maxlength="140" placeholder="mensagem…" autocomplete="off"><button class="btn btn--glass btn--sm">enviar</button></form>
      </aside>
    </div>
    <h4 class="ar-h">seu veículo</h4>${vehsHTML()}
    <div class="ar-roomv__act">
      <button class="btn ${me?.ready ? 'btn--glass' : 'btn--gold'} btn--lg" data-ar="room-ready">${me?.ready ? 'cancelar pronto' : '✔ estou pronto'}</button>
      ${host ? `<button class="btn btn--gold btn--lg" data-ar="room-go" ${both ? '' : 'disabled'}>⚔️ começar partida</button><small class="muted">${room.g ? (both ? 'os dois prontos: pode começar!' : 'esperando os dois ficarem prontos') : 'esperando alguém entrar'}</small>` : `<small class="muted">${both ? 'esperando o dono começar…' : 'marque pronto; o dono começa a partida'}</small>`}
    </div></div>`;
}
function paintRoom(force) {
  if (M && !M.over) return;
  const el = $('#ar-lobby'); if (!el || (!room && !force)) return;
  const chat = $('#ar-chat'), typing = document.activeElement?.closest?.('[data-ar-chat]') ? document.activeElement.value : null;
  el.innerHTML = room ? roomHTML() : el.innerHTML;
  const c2 = $('#ar-chat'); if (c2) c2.scrollTop = c2.scrollHeight;
  if (typing !== null) { const i = $('[data-ar-chat] input'); if (i) { i.value = typing; i.focus(); } }
  void chat;
}
document.addEventListener('submit', e => {
  const f = e.target.closest?.('[data-ar-chat]'); if (!f) return; e.preventDefault();
  const t = f.t.value.trim().slice(0, 140); if (!t || !room) return;
  room.chat.push({ n: myName(), t }); room.chat = room.chat.slice(-40);
  const o = other(); if (o) lobby?.rchat.send({ n: myName(), t }, { target: o });
  f.t.value = ''; paintRoom();
});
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
  return `<div><b><span class="ar-spin"></span> procurando adversário… <span class="muted">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</span></b><small>${n ? `${n} ${n === 1 ? 'jogador procurando' : 'jogadores procurando'}: conectando…` : 'ninguém mais na fila agora. Você também pode entrar numa sala ou desafiar alguém.'}</small></div><button class="btn btn--glass" data-ar="quick-x">cancelar</button>`;
}
function onlineHTML() {
  if (!lobby) return '<p class="ar-empty">conectando à sala…</p>';
  const inc = [...invites].map(([id, d]) => `<div class="ar-inv">${ava(d.name)}<span><b>${esc(d.name)}</b> te desafiou<small>${esc(VEH[d.veh]?.label || '')} · ${left(d)} s para responder</small></span><i class="ar-inv__bar" style="--p:${left(d) / 30}"></i><button class="btn btn--gold btn--sm" data-ar="acc" data-id="${esc(id)}">aceitar</button><button class="btn btn--glass btn--sm" data-ar="rej" data-id="${esc(id)}">recusar</button></div>`).join('');
  const list = [...peers].sort(([, x], [, y]) => (x.busy - y.busy) || (y.q - x.q) || x.name.localeCompare(y.name));
  return inc + (list.length ? `<div class="ar-players">${list.map(([id, p]) => { const st = p.busy ? ['jogando', 'busy'] : p.inRoom ? ['numa sala', 'busy'] : p.q ? ['procurando', 'q'] : ['disponível', 'ok'], sent = sentInv.get(id);
    return `<div class="ar-pl"><span class="ar-pl__pic"><img src="${vehPic(VEH[p.veh] ? p.veh : 'trator', p.look)}" alt=""></span><div class="ar-pl__info"><b>${esc(p.name)}</b><small>nível ${int(p.lv || 1)} · ${int(p.w || 0)}V ${int(p.l || 0)}D online</small><small><span class="ar-st ar-st--${st[1]}">${st[0]}</span></small></div>
      ${sent ? `<span class="ar-wait">${left(sent)} s…</span>` : `<button class="btn btn--glass btn--sm" data-ar="inv" data-id="${esc(id)}" ${p.busy || p.inRoom ? 'disabled' : ''} title="desafiar">⚔️</button>`}</div>`; }).join('')}</div>`
    : '<p class="ar-empty">Só você por aqui agora. Crie uma sala ou entre na partida rápida: quem abrir a artilharia aparece aqui na hora.</p>');
}
function paintOnline() {
  if ((M && !M.over) || room) return;
  const el = $('#ar-online'); if (el) el.innerHTML = onlineHTML();
  const q = $('#ar-quick'); if (q) q.innerHTML = quickHTML();
  const rr = $('#ar-rooms'); if (rr) rr.innerHTML = roomsHTML();
  const c = $('#ar-count'); if (c) c.textContent = lobby ? peers.size + 1 : '…';
}
function paintRematch() {
  const el = $('#ar-rm'); if (!el || !M?.over) return;
  const d = M.peer && invites.get(M.peer), mine = M.peer && sentInv.get(M.peer);
  el.innerHTML = d ? `<p><b>${esc(d.name)}</b> quer revanche (${left(d)} s)</p><button class="btn btn--gold" data-ar="acc" data-id="${esc(M.peer)}">aceitar revanche</button>` : mine ? `<p class="muted small">revanche pedida… ${left(mine)} s</p>` : '';
}
async function invite(id, auto = false) {
  const l = await openLobby(); if (!l) return say('sem conexão com a sala online.', true);
  const d = { id: Math.random().toString(36).slice(2, 10), seed: (Math.random() * 2 ** 31) | 0, name: myName(), veh: pick.veh, look: G.S.avatar, auto, at: Date.now() };
  sentInv.set(id, d); l.inv.send(d, { target: id }); paintOnline(); ensureTick();
}
function rematch() { if (!M?.peer) return; const p = M.peer; if (invites.has(p)) return accept(p); invite(p); paintRematch(); }
async function accept(id) {
  const d = invites.get(id), l = await openLobby(); if (!d || !l) return;
  invites.clear(); sentInv.clear(); quick = 0;
  l.acc.send({ id: d.id, name: myName(), veh: pick.veh, look: G.S.avatar }, { target: id });
  match(d.id, d.seed, 1, [{ name: d.name, veh: d.veh, look: d.look }, { ...meSeat() }], id);
}
// partida rápida: quem está na fila chama o outro da fila; só o de id menor chama, para os dois não se chamarem juntos
function quickGo() { quick = Date.now(); lobby?.hi.send(hello()); ensureTick(); paintOnline(); quickTry(); }
function quickStop() { if (!quick) return; quick = 0; lobby?.hi.send(hello()); paintOnline(); }
function quickTry() {
  if (!quick || !lobby || (M && !M.over) || room || [...sentInv.values()].some(d => d.auto)) return;
  const o = [...peers].find(([id, p]) => p.q && !p.busy && lobby.selfId < id);
  if (o) invite(o[0], true);
}
async function match(id, seed, me, seats, peer, map = null) {
  const { openTableRoom } = await import('./net.js');
  const r = await openTableRoom(`art-${id}`); if (!r) return say('não deu para abrir a partida online.', true);
  const g = r.room.makeAction('g'), rm = { g, leave: () => r.room.leave() };
  M = null;
  begin('online', seed, me, seats, rm, map); M.peer = peer;
  show(true); if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
  lobby?.hi.send(hello());
  g.onMessage = d => {
    if (!M || M.room !== rm || M.over) return;
    if (d?.k === 'bye') { banner('o adversário saiu'); return end(true); }
    if (d?.k === 'emo') return emote(1 - M.me, d.e);
    M.inbox.push(d);
  };
  r.room.onPeerJoin = () => { if (M?.room === rm && M.phase === 'wait') { M.phase = 'aim'; M.left = TURN_S; banner(M.turn === M.me ? 'sua vez!' : `vez de ${M.t[M.turn].name}`); } };
  r.room.onPeerLeave = () => { if (M?.room === rm && !M.over) { banner('o adversário caiu'); setTimeout(() => { if (M?.room === rm && !M.over) end(true); }, 8000); } };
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

// ---------- ranking da artilharia (supabase/artilharia.sql: art_rank) ----------
// Pontos: vitória online 25, derrota online -10; contra bots: treino 1, várzea 2, arena 21 5, coliseu 10.
export const PTS = { online: 25, onlineLoss: -10, treino: 1, varzea: 2, arena: 5, coliseu: 10 };
let pushedOnce = false, rankRows = null, rankAt = 0, rankMine = null, rankBusy = false, rankMeId = null;
async function pushRank() {
  try {
    const Auth = await import('./auth.js'), sb = Auth.sbClient(), me = Auth.account(); if (!sb || !me) return;
    const a = ensure(G.S);
    await sb.from('art_rank').upsert({ user_id: me.id, name: myName().slice(0, 24), look: G.S.avatar, veh: pick.veh, pts: Math.max(0, Math.round(a.pts || 0)), w: a.w, l: a.l, ow: a.ow || 0, ol: a.ol || 0, earned: Math.round(a.earned || 0), updated_at: new Date().toISOString() });
    rankAt = 0;
  } catch {}
}
async function loadRank(force) {
  if (rankBusy || (!force && rankRows && Date.now() - rankAt < 30000)) return;
  rankBusy = true;
  try {
    const Auth = await import('./auth.js'), sb = Auth.sbClient(); if (!sb) return;
    const { data } = await sb.from('art_rank').select('user_id,name,look,veh,pts,w,l,ow,ol,earned').order('pts', { ascending: false }).order('ow', { ascending: false }).limit(100);
    rankRows = data || []; rankAt = Date.now();
    const me = Auth.account(), mine = me ? rankRows.findIndex(r => r.user_id === me.id) : -1; rankMeId = me?.id || null;
    if (me && mine < 0) {   // fora do top 100: conta quantos estão na frente
      const pts = Math.round(ensure(G.S).pts || 0), { count } = await sb.from('art_rank').select('user_id', { count: 'exact', head: true }).gt('pts', pts);
      rankMine = count != null ? count + 1 : null;
    } else rankMine = me && mine >= 0 ? mine + 1 : null;
  } catch {} finally { rankBusy = false; if (pick.mode === 'rank' && !M && !room) render(); }
}
function rankHTML() {
  loadRank();
  if (!rankRows) return '<p class="ar-empty">carregando o ranking…</p>';
  const a = ensure(G.S), myId = rankMeId;
  if (!rankRows.length) return '<p class="ar-empty">Ninguém pontuou ainda. Ganhe uma partida e seja o primeiro do ranking!</p>';
  const winp = r => pct(r.w, r.l), top = rankRows.slice(0, 3), order = [1, 0, 2];
  return `<div class="ar-rank">
    <div class="ar-pod">${order.map(i => top[i] ? `<div class="ar-pod__p ar-pod__p--${i + 1}" style="--c:${VEH[top[i].veh]?.col || '#64748b'}">
      <span class="ar-pod__medal">${['🥇', '🥈', '🥉'][i]}</span><span class="ar-pod__pic"><img src="${vehPic(VEH[top[i].veh] ? top[i].veh : 'trator', top[i].look)}" alt=""></span>
      <b>${esc(top[i].name)}</b><span class="ar-pod__pts">${int(top[i].pts)} pts</span><small>${int(top[i].ow)}V ${int(top[i].ol)}D online · ${winp(top[i])}%</small><i class="ar-pod__base">${i + 1}</i></div>` : '<div></div>').join('')}</div>
    <div class="ar-me-rank">sua posição: <b>${rankMine ? `${int(rankMine)}º` : '—'}</b> · <b>${int(a.pts || 0)} pts</b> · online ${int(a.ow || 0)}V ${int(a.ol || 0)}D · contra bots ${int(Math.max(0, a.w - (a.ow || 0)))}V</div>
    <ol class="ar-rlist">${rankRows.map((r, i) => `<li class="${r.user_id === myId ? 'is-me' : ''}"><span class="ar-rlist__pos">${i + 1}</span><span class="ar-pl__pic"><img src="${vehPic(VEH[r.veh] ? r.veh : 'trator', r.look)}" alt=""></span>
      <span class="ar-rlist__name"><b>${esc(r.name)}</b><small>${esc(VEH[r.veh]?.label || '')} · ${int(r.w)}V ${int(r.l)}D (${winp(r)}%)</small></span>
      <span class="ar-rlist__on"><small>online</small>${int(r.ow)}V ${int(r.ol)}D</span><span class="ar-rlist__pts">${int(r.pts)}<small>pts</small></span></li>`).join('')}</ol>
    <p class="muted small">Pontos: vitória online +${PTS.online}, derrota online ${PTS.onlineLoss}; contra bots: treino +${PTS.treino}, várzea +${PTS.varzea}, arena 21 +${PTS.arena}, coliseu +${PTS.coliseu}. Só jogadores de verdade. Atualiza a cada partida.</p></div>`;
}
