// Mundo 21: quartos isométricos com os personagens do 21 World. Tempo real pelo mesmo servidor do jogo
// (presença + mensagens de canal: nada é gravado no banco).
import { SRV } from '../cfg.js';
import { avatarSVG, DEFAULT } from '../avatar.js';
import { ROOMS, path, walkable } from './rooms.js';

const LIB = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.118.0/+esm';
const TW = 64, TH = 32, WALL = 96, PAD = 24, STEP = 260;
const $ = id => document.getElementById(id);
const cv = $('room'), ctx = cv.getContext('2d'), stage = $('stage'), bubbles = $('bubbles');

// ---------- quem sou eu (mesma sessão do 21 World: mesmo endereço, mesmo login) ----------
// o visual de outros jogadores vira SVG: só passa número e texto simples (sem aspas nem < >)
const SAFE = /^[\p{L}\p{N} -]{0,30}$/u;
function clean(l) {
  const o = {};
  for (const [k, v] of Object.entries(l && typeof l === 'object' ? l : {})) {
    if (typeof v === 'number' && Number.isFinite(v)) o[k] = Math.round(v);
    else if (typeof v === 'string' && SAFE.test(v)) o[k] = v;
    else if (Array.isArray(v)) o[k] = v.filter(s => typeof s === 'string' && SAFE.test(s)).slice(0, 12);
  }
  return o;
}
const sb = await import(LIB).then(l => l.createClient(SRV.url, SRV.anonKey, { auth: { persistSession: true, autoRefreshToken: true } })).catch(() => null);
const { data: { session } = {} } = sb ? await sb.auth.getSession().catch(() => ({})) : {};
const uid = session?.user?.id || null;
const saved = k => { try { return JSON.parse(localStorage.getItem(k))?.avatar; } catch { return null; } };
let look = saved(uid ? `21world.save.v1:${uid}` : '21world.save.v1');
if (uid && !look) look = (await sb.from('public_profiles').select('look').eq('user_id', uid).maybeSingle()).data?.look;
const me = { key: uid || `g${Math.random().toString(36).slice(2, 10)}`, look: clean(look || DEFAULT) };
me.name = String(me.look.name && me.look.name !== 'você' ? me.look.name : `visitante ${100 + Math.floor(Math.random() * 900)}`).slice(0, 24);
$('me').textContent = me.name + ' ';
if (!uid) {
  const a = document.createElement('a'); a.href = '../'; a.textContent = 'entre no 21 World para falar'; $('me').append(a);
  $('msg').disabled = $('chat').querySelector('button').disabled = true;
  $('msg').placeholder = 'Clique no chão para andar. Para falar, entre com sua conta do 21 World.';
}

// ---------- desenho ----------
let room, roomId, ch, ox, oy;
const scr = (wx, wy) => [ox + (wx - wy) * TW / 2, oy + (wx + wy) * TH / 2];
function poly(pts, fill) { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
const up = (p, k) => [p[0], p[1] - k];
function prism(x0, y0, x1, y1, h, color, z = 0) {
  const a = scr(x0, y0), b = scr(x1, y0), c = scr(x1, y1), d = scr(x0, y1);
  for (const [p, q, dark] of [[d, c, 0.18], [b, c, 0.34]]) {
    const f = [up(p, z), up(q, z), up(q, z + h), up(p, z + h)]; poly(f, color); poly(f, `rgba(0,0,0,${dark})`);
  }
  poly([a, b, c, d].map(p => up(p, z + h)), color);
}
const box = (x, y, i, h, color, z) => prism(x + i, y + i, x + 1 - i, y + 1 - i, h, color, z);
function blob(x, y, z, rx, ry, color) { const [cx, cy] = scr(x + 0.5, y + 0.5); ctx.beginPath(); ctx.ellipse(cx, cy - z, rx, ry, 0, 0, 7); ctx.fillStyle = color; ctx.fill(); }
const FURNI = {
  arvore: (x, y) => { box(x, y, 0.42, 26, '#7a5230'); blob(x, y, 48, 24, 22, '#3f8f3a'); blob(x, y, 56, 12, 10, '#56a84d'); },
  coqueiro: (x, y) => { box(x, y, 0.44, 62, '#8a6a3a'); blob(x, y, 66, 30, 12, '#3c9a48'); },
  banco: (x, y) => { box(x, y, 0.12, 10, '#8b5a2b'); prism(x + 0.12, y + 0.12, x + 0.88, y + 0.3, 12, '#7a4e25', 10); },
  fonte: (x, y) => { box(x, y, 0.04, 12, '#9aa3ad'); box(x, y, 0.14, 1, '#5fb4e6', 12); box(x, y, 0.42, 16, '#c3ccd6', 12); },
  poste: (x, y) => { box(x, y, 0.46, 64, '#3a3d4a'); blob(x, y, 70, 8, 8, '#ffe38a'); },
  balcao: (x, y) => box(x, y, 0.02, 30, '#5b3a22'),
  mesa: (x, y) => { box(x, y, 0.44, 16, '#6b4a2e'); box(x, y, 0.12, 4, '#8a6240', 16); },
  sofa: (x, y) => { box(x, y, 0.06, 12, '#b2473e'); prism(x + 0.06, y + 0.06, x + 0.94, y + 0.3, 16, '#9c3d35', 12); },
  planta: (x, y) => { box(x, y, 0.36, 12, '#b5653a'); blob(x, y, 28, 15, 13, '#3f8f3a'); },
  som: (x, y) => { box(x, y, 0.2, 36, '#22232b'); blob(x, y, 30, 7, 7, '#555'); },
  guardasol: (x, y) => { box(x, y, 0.47, 50, '#ddd'); blob(x, y, 52, 34, 15, '#e0453a'); blob(x, y, 55, 12, 5, '#fff'); },
  toalha: (x, y) => box(x, y, 0.1, 1, '#e0607e'),
  tv21: (x, y) => {
    box(x, y, 0.15, 14, '#2d2d36'); box(x, y, 0.28, 30, '#15151c', 14);
    const [cx, cy] = scr(x + 0.5, y + 0.5); ctx.fillStyle = '#f2b63c'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('TV 21', cx, cy - 38);
  },
};
function draw() {
  const W = Math.max(...room.map.map(r => r.length)), H = room.map.length;
  ox = H * TW / 2 + PAD; oy = WALL + PAD;
  cv.width = (W + H) * TW / 2 + PAD * 2; cv.height = (W + H) * TH / 2 + WALL + PAD * 2;
  stage.style.width = `${cv.width}px`;
  const tile = (x, y) => (room.map[y]?.[x] || ' ') !== ' ';
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!tile(x, y)) continue;
    if (room.wall && ![...Array(y).keys()].some(v => tile(x, v))) { const f = [scr(x, y), scr(x + 1, y), up(scr(x + 1, y), WALL), up(scr(x, y), WALL)]; poly(f, room.wall); poly(f, 'rgba(0,0,0,.06)'); }
    if (room.wall && ![...Array(x).keys()].some(v => tile(v, y))) { const f = [scr(x, y), scr(x, y + 1), up(scr(x, y + 1), WALL), up(scr(x, y), WALL)]; poly(f, room.wall); poly(f, 'rgba(0,0,0,.2)'); }
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const t = room.map[y][x];
    if (t === '.' || t === '~') poly([scr(x, y), scr(x + 1, y), scr(x + 1, y + 1), scr(x, y + 1)], t === '~' ? ((x + y) % 2 ? '#3d8fd1' : '#4597d8') : (x + y) % 2 ? room.floor : room.floor2);
  }
  // ponytail: móveis no fundo, personagens sempre por cima (só fica estranho atrás de móvel alto)
  [...room.furni].sort((a, b) => a[1] + a[2] - b[1] - b[2]).forEach(([t, x, y]) => FURNI[t](x, y));
}

// ---------- personagens ----------
const avs = new Map();   // chave -> { el, x, y, queue, name }
function place(a) {
  const [cx, cy] = scr(a.x + 0.5, a.y + 0.5);
  a.el.style.left = `${cx - 20}px`; a.el.style.top = `${cy - 76}px`; a.el.style.zIndex = 10 + a.x + a.y;
}
function addAv(key, name, lk, x, y) {
  const a = { el: document.createElement('div'), queue: [], x, y, name };
  a.el.className = `av${key === me.key ? ' mine' : ''}`;
  a.el.innerHTML = avatarSVG(lk, { full: true });
  const b = document.createElement('b'); b.textContent = name; a.el.append(b);
  stage.append(a.el); avs.set(key, a); place(a);
  return a;
}
setInterval(() => {
  for (const [key, a] of avs) {
    const n = a.queue.shift(); if (!n) continue;
    const dir = (n[0] - a.x) - (n[1] - a.y); if (dir) a.el.classList.toggle('left', dir < 0);
    a.x = n[0]; a.y = n[1]; place(a);
    if (key === me.key && !a.queue.length) track();
  }
}, STEP);
function bubble(a, t) {
  const d = document.createElement('div'), s = document.createElement('strong');
  d.className = 'bub'; s.textContent = `${a.name}:`; d.append(s, t);
  d.style.marginLeft = `${Math.max(0, Math.min(scr(a.x + 0.5, a.y + 0.5)[0] - 40, cv.width - 220))}px`;
  bubbles.append(d); setTimeout(() => d.remove(), 20000);
}

// ---------- quartos e tempo real ----------
const track = () => { const a = avs.get(me.key); if (a) ch?.track({ name: me.name, look: me.look, x: a.x, y: a.y }); };
const okTile = c => Array.isArray(c) && walkable(room, c[0], c[1]);
// ponytail: o canal confia no aparelho (qualquer um pode mandar em nome de outro); canal privado + regra no servidor se virar problema
function join(id) {
  if (ch) sb.removeChannel(ch);
  for (const a of avs.values()) a.el.remove();
  avs.clear(); bubbles.replaceChildren();
  roomId = ROOMS[id] ? id : 'praca'; room = ROOMS[roomId];
  history.replaceState(null, '', `#${roomId}`);
  for (const b of $('nav').children) b.setAttribute('aria-current', String(b.dataset.id === roomId));
  draw();
  addAv(me.key, me.name, me.look, ...room.door);
  if (!sb) { $('status').textContent = 'sem conexão: só você aqui'; return; }
  $('status').textContent = 'conectando…';
  ch = sb.channel(`mundo21:${roomId}`, { config: { presence: { key: me.key }, broadcast: { self: false } } });
  ch.on('presence', { event: 'sync' }, () => {
    const here = new Set([me.key]);
    for (const [k, [m]] of Object.entries(ch.presenceState())) {
      if (k === me.key || !m) continue;
      here.add(k);
      if (!avs.has(k)) { const at = okTile([m.x, m.y]) ? [m.x, m.y] : room.door; addAv(k, String(m.name || 'jogador').slice(0, 24), clean(m.look), ...at); }
    }
    for (const [k, a] of avs) if (!here.has(k)) { a.el.remove(); avs.delete(k); }
    $('status').textContent = here.size === 1 ? 'só você aqui' : `${here.size} pessoas aqui`;
  });
  ch.on('broadcast', { event: 'walk' }, ({ payload: { k, from, p } = {} }) => {
    const a = avs.get(k); if (!a || !Array.isArray(p) || k === me.key) return;
    if (okTile(from)) { a.x = from[0]; a.y = from[1]; }
    a.queue = p.filter(okTile).slice(0, 80);
  });
  ch.on('broadcast', { event: 'say' }, ({ payload: { k, t } = {} }) => {
    const a = avs.get(k); if (a && k !== me.key && typeof t === 'string') bubble(a, t.slice(0, 100));
  });
  ch.subscribe(s => { if (s === 'SUBSCRIBED') track(); else if (s !== 'CLOSED') $('status').textContent = 'sem conexão'; });
}

cv.onclick = e => {
  const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * cv.width / r.width, sy = (e.clientY - r.top) * cv.height / r.height;
  const a = (sx - ox) / (TW / 2), b = (sy - oy) / (TH / 2), to = [Math.floor((a + b) / 2), Math.floor((b - a) / 2)];
  const mine = avs.get(me.key), p = path(room, [mine.x, mine.y], to);
  if (!p.length) return;
  mine.queue = p;
  ch?.send({ type: 'broadcast', event: 'walk', payload: { k: me.key, from: [mine.x, mine.y], p } });
};
let lastSay = 0;
$('chat').onsubmit = e => {
  e.preventDefault();
  const t = $('msg').value.trim().slice(0, 100);
  if (!t || !uid || Date.now() - lastSay < 1500) return;
  lastSay = Date.now(); $('msg').value = '';
  bubble(avs.get(me.key), t);
  ch?.send({ type: 'broadcast', event: 'say', payload: { k: me.key, t } });
};
$('nav').append(...Object.entries(ROOMS).map(([id, r]) => {
  const b = document.createElement('button'); b.textContent = r.name; b.dataset.id = id; b.onclick = () => join(id); return b;
}));
join(location.hash.slice(1));
