// Sons de cassino (Kenney Casino Audio, CC0). Variações sorteadas para não soar repetitivo.
const SETS = {
  slide: ['card-slide-1', 'card-slide-2', 'card-slide-3', 'card-slide-4'],
  place: ['card-place-1', 'card-place-2'],
  shuffle: ['card-shuffle'],
  fan: ['card-fan-1'],
  chip: ['chip-lay-1', 'chip-lay-2', 'chip-lay-3'],
  chips: ['chips-collide-1', 'chips-collide-2'],
  stack: ['chips-stack-1', 'chips-stack-2'],
  handle: ['chips-handle-1'],
  ball: ['dice-throw-1'],
  // Artilharia 21 (Kenney Sci-fi Sounds e Impact Sounds, CC0)
  shot: ['thrusterFire_000', 'thrusterFire_002'], shotPow: ['laserLarge_001', 'laserLarge_003'],
  boom: ['explosionCrunch_000', 'explosionCrunch_002', 'explosionCrunch_004'], boomBig: ['lowFrequency_explosion_000', 'lowFrequency_explosion_001'],
  ice: ['impactGlass_heavy_000', 'impactGlass_heavy_002'], zap: ['forceField_000', 'laserRetro_002'], slime: ['slime_000', 'slime_001'], star: ['laserSmall_001', 'laserSmall_003'],
  void: ['spaceEngineLow_001'], metal: ['impactMetal_heavy_001', 'impactMetal_heavy_003'], punch: ['impactPunch_heavy_001'], power: ['forceField_002'],
};
const KEY = '21world.mute';
let muted = false;
try { muted = localStorage.getItem(KEY) === '1'; } catch {}
// toca pelo Web Audio (o mesmo contexto dos sons sintetizados): funciona fora do toque (explosão depois do tiro) e no iPhone,
// destravado no primeiro toque ou tecla. iPhone/Safari não tocam .ogg: usam a cópia .mp3 de cada arquivo.
const bufs = {};
const ac = () => { try { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; } };
// .mp3 primeiro (todo navegador decodifica); .ogg só se o .mp3 falhar. Antes ia .ogg onde o navegador dizia que tocava, mas em alguns
// aparelhos ele não decodifica e o som sumia sem erro (o ka-ching da compra, sintetizado, tocava normal)
const dec = url => fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then(b => new Promise((ok, no) => ac().decodeAudioData(b, ok, no)));
const load = file => (bufs[file] ??= dec(`assets/sfx/${file}.mp3`).catch(() => dec(`assets/sfx/${file}.ogg`)).catch(() => { delete bufs[file]; return null; }));
try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}   // iPhone: Web Audio toca mesmo com a chave de silencioso
// destrava o áudio no primeiro toque (iPhone exige tocar algo dentro do toque) e, no iPhone/iPad, deixa um áudio mudo em loop:
// assim o aparelho entra em modo "mídia" e o som do jogo sai mesmo com a chave de silencioso ligada (técnica do unmute.js)
const APPLE = typeof navigator !== 'undefined' && (/iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
let unlocked = false, keep = null;
function unlock() {
  const c = ac(); if (!c) return;
  if (c.state !== 'running') c.resume().catch(() => {});
  if (unlocked) return; unlocked = true;
  try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch {}
  if (APPLE && typeof Audio !== 'undefined') { try { keep = new Audio('assets/sfx/silence.mp3'); keep.loop = true; keep.setAttribute('playsinline', ''); keep.volume = 0.01; keep.play().catch(() => { unlocked = false; }); } catch {} }
}
if (typeof addEventListener !== 'undefined') {
  for (const ev of ['pointerdown', 'pointerup', 'keydown', 'touchstart', 'touchend', 'click']) addEventListener(ev, unlock, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { const c = ac(); if (c && c.state !== 'running') c.resume().catch(() => {}); if (keep?.paused) keep.play().catch(() => {}); } });
}
export const audioState = () => ({ ctx: ctx?.state || 'sem', unlocked, apple: APPLE, muted });

// ---------- som ambiente (sintetizado: ruído filtrado e pios), baixinho, um por mapa ----------
let amb = null, noiseBuf = null;
const noise = c => { if (noiseBuf) return noiseBuf; const n = c.sampleRate * 2, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let last = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = w * 0.6 + last * 3; } return (noiseBuf = b); };
function layer(c, out, type, freq, q, vol, lfo = 0, lfoF = 0.1) {
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = noise(c); s.loop = true;
  f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start();
  if (lfo) { const o = c.createOscillator(), og = c.createGain(); o.frequency.value = lfoF; og.gain.value = vol * lfo; o.connect(og).connect(g.gain); o.start(); return [s, o]; }
  return [s];
}
// kind: chuva, vento, lava, noite, ondas, passaros, cidade
export function ambient(kind) {
  const c = ac(); if (!c) return;
  if (amb) { const a = amb; amb = null; try { a.out.gain.setTargetAtTime(0, c.currentTime, 0.4); } catch {} setTimeout(() => { a.nodes.forEach(n => { try { n.stop(); } catch {} }); clearInterval(a.iv); a.out.disconnect(); }, 1500); }
  if (!kind || muted) return;
  const out = c.createGain(); out.gain.value = 0; out.connect(c.destination); out.gain.setTargetAtTime(1, c.currentTime, 0.8);
  const nodes = [], add = (...a) => nodes.push(...layer(c, out, ...a)); let iv = 0;
  const chirp = (f0, f1, dur, vol, at = c.currentTime) => { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, at + dur); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, at + dur); o.connect(g).connect(out); o.start(at); o.stop(at + dur + 0.02); };
  if (kind === 'chuva') { add('highpass', 1200, 0.4, 0.07); add('bandpass', 400, 0.6, 0.05, 0.3, 0.15); }
  else if (kind === 'vento') add('bandpass', 500, 0.8, 0.08, 0.7, 0.08);
  else if (kind === 'lava') { add('lowpass', 120, 0.8, 0.22, 0.5, 0.05); add('bandpass', 900, 2, 0.02, 1, 0.7); }
  else if (kind === 'ondas') add('lowpass', 700, 0.7, 0.12, 0.9, 0.12);
  else if (kind === 'cidade') { add('lowpass', 260, 0.7, 0.07); add('bandpass', 1500, 3, 0.012, 0.8, 0.2); }
  else if (kind === 'noite') { add('lowpass', 300, 0.7, 0.03); iv = setInterval(() => { if (muted) return; const t = c.currentTime; for (let k = 0; k < 3; k++) chirp(4200 + Math.random() * 300, 4100, 0.05, 0.025, t + k * 0.09); }, 700 + Math.random() * 500); }
  else if (kind === 'passaros') { add('bandpass', 500, 0.8, 0.035, 0.6, 0.07); iv = setInterval(() => { if (muted || Math.random() < 0.4) return; const t = c.currentTime, f = 2200 + Math.random() * 1600; chirp(f, f * 1.4, 0.09, 0.05, t); chirp(f * 1.2, f * 0.9, 0.12, 0.04, t + 0.13); }, 1300); }
  amb = { out, nodes, iv };
}
export function play(name, vol = 0.6) {
  if (muted) return;
  const list = SETS[name]; if (!list) return;
  const file = list[Math.floor(Math.random() * list.length)], c = ac(); if (!c) return;
  load(file).then(buf => { if (!buf || muted) return; const src = c.createBufferSource(), g = c.createGain(); g.gain.value = Math.min(1.6, vol * 1.6); src.buffer = buf; src.connect(g).connect(c.destination); src.start(); });
}
// carrega antes os sons da artilharia (a primeira explosão já sai na hora)
export const preload = (...names) => { for (const n of names) for (const f of SETS[n] || []) load(f); };
export const isMuted = () => muted;
export function toggleMute() {
  muted = !muted; if (muted) ambient(null);
  try { localStorage.setItem(KEY, muted ? '1' : '0'); } catch {}
  return muted;
}

// dinheiro entrando: "ka-ching" de registradora (dois toques de sino + moedas), sintetizado, ~0,6 s.
// big = versão mais cheia (mais moedas) para valores altos. Nunca toca duas vezes em 1,5 s (lançamentos em sequência).
let lastCash = 0;
export function cash(big = false) {
  if (muted || Date.now() - lastCash < 1500) return;
  lastCash = Date.now();
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.01, out = ctx.createGain(); out.gain.value = big ? 0.3 : 0.22; out.connect(ctx.destination);
    const bell = (f, at, dur, v) => { for (const [m, g] of [[1, 1], [2.76, 0.3], [5.4, 0.1]]) {
      const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m;
      e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(v * g, at + 0.005); e.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      o.connect(e).connect(out); o.start(at); o.stop(at + dur + 0.05); } };
    bell(1318.5, t0, 0.45, 0.45); bell(1975.5, t0 + 0.08, 0.85, 0.6);   // ka-ching (mi e si, quinta acima)
    const n = big ? 7 : 3;
    for (let i = 0; i < n; i++) bell(2500 + Math.random() * 1500, t0 + 0.15 + i * (big ? 0.05 : 0.07) + Math.random() * 0.02, 0.22, 0.16);   // moedas caindo
  } catch {}
}

// torcida do canódromo: ruído filtrado cujo volume sobe na reta final
let ctx, crowdSrc, crowdGain;
export function crowd(on, level = 0.5) {
  try {
    ctx ??= new AudioContext();
    if (on && !muted && !crowdSrc) {
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; d[i] = last * 3.5; }
      crowdSrc = ctx.createBufferSource(); crowdSrc.buffer = buf; crowdSrc.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.6;
      crowdGain = ctx.createGain(); crowdGain.gain.value = 0;
      crowdSrc.connect(f).connect(crowdGain).connect(ctx.destination); crowdSrc.start();
    }
    if (crowdGain) crowdGain.gain.linearRampToValueAtTime(on ? 0.12 * level : 0, ctx.currentTime + (on ? 0.8 : 1.2));
    if (!on && crowdSrc) { const s = crowdSrc; crowdSrc = null; setTimeout(() => { try { s.stop(); } catch {} }, 1400); }
  } catch {}
}

// zumbido do avião no Aviator, sintetizado (sem arquivo)
let osc, gain;
export function engine(on, pitch = 1) {
  if (muted && on) return;
  try {
    ctx ??= new AudioContext();
    if (on && !osc) {
      osc = ctx.createOscillator(); gain = ctx.createGain();
      osc.type = 'sawtooth'; gain.gain.value = 0.025;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      osc.connect(f).connect(gain).connect(ctx.destination); osc.start();
    }
    if (osc) osc.frequency.value = 70 + pitch * 30;
    if (!on && osc) { osc.stop(); osc = null; }
  } catch {}
}

// roleta: estalo de cada pino que passa pelo ponteiro (v = 0 a 1, mais forte quando a roda está rápida)
export function tick(v = 0.6) {
  if (muted) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(1300 + Math.random() * 500, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.03);
    g.gain.setValueAtTime(0.07 * v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.05);
  } catch {}
}
// a roleta estoura: estrondo grave com chiado
export function boom() {
  if (muted) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime, len = Math.floor(ctx.sampleRate * 0.7), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.2);
    const n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain();
    n.buffer = buf; f.type = 'lowpass'; f.frequency.setValueAtTime(3200, t); f.frequency.exponentialRampToValueAtTime(180, t + 0.6);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.65);
    o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(28, t + 0.5);
    og.gain.setValueAtTime(0.6, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.55);
    n.connect(f).connect(g).connect(ctx.destination); o.connect(og).connect(ctx.destination); n.start(t); o.start(t); o.stop(t + 0.6);
  } catch {}
}
// ganhou a carta: três notas subindo
export function fanfare() {
  if (muted) return;
  try {
    ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume();
    [523, 659, 784, 1047].forEach((hz, i) => {
      const t = ctx.currentTime + i * 0.11, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(hz, t);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.55);
    });
  } catch {}
}
