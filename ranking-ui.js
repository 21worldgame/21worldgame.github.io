// Aba ranking: pódio, sua posição e quanto falta para subir, categorias e destaques do mundo, tudo ao vivo.
import * as C from './casino.js';
import * as NPC from './npcs.js';
import * as Live from './live.js';
import * as W from './world.js';
import { G, $, esc, brl, int, profileOf, flagImg, foraOf, FX, hTxt } from './store.js';
import { COUNTRIES } from './emigra.js';
import { FX0 } from './paises.js';
import * as FO from './npc-fora.js';
import { avatarSVG } from './avatar.js';
import * as VIP from './vip.js';
import * as Auth from './auth.js';
const vk = r => (r.pid === 'me' ? Auth.account()?.id : String(r.pid || '').startsWith('u:') ? r.pid : null);   // selo VIP só de jogador de verdade

let cat = 'worth', last = new Map(), page = 0, onlyOn = false, query = '';
const PER = 25;
const money = v => new Intl.NumberFormat('pt-BR', { notation: v >= 1e6 ? 'compact' : 'standard', style: 'currency', currency: 'BRL', maximumFractionDigits: v >= 1e6 ? 2 : 0 }).format(v);
// quem mora fora aparece na moeda do país (com o valor em reais ao lado); o ranking "lá fora" compara todo mundo em dólar
const curOf = r => COUNTRIES[r?.look?.pais]?.cur;
const inCur = (v, c) => { const fx = FX[c] || FX0[c]; if (!fx) return money(v); try { const x = v / fx; return new Intl.NumberFormat('pt-BR', { notation: x >= 1e6 ? 'compact' : 'standard', style: 'currency', currency: c, maximumFractionDigits: x >= 1e6 ? 2 : 0 }).format(x); } catch { return money(v); } };
const usd = v => inCur(v, 'USD');
const both = (v, r) => (foraOf(r?.look) && curOf(r) ? `${inCur(v, curOf(r))} <small class="muted">≈ ${money(v)}</small>` : money(v));
const CATS = {
  worth: { label: 'patrimônio', val: r => r.worth, fmt: both },
  fora: { label: '🌍 lá fora', has: r => !!foraOf(r.look), val: r => r.worth, fmt: (v, r) => `${usd(v)}${curOf(r) && curOf(r) !== 'USD' ? ` <small class="muted">${inCur(v, curOf(r))}</small>` : ''}` },
  level: { label: 'nível', val: r => r.level, fmt: v => `nível ${v}` },
  farm: { label: 'fazendeiros', has: r => r.ha > 0, val: r => r.ha || 0, fmt: v => `${int(v)} ha` },
  casino: { label: 'cassino', has: r => r.best > 0, val: r => r.best || 0, fmt: v => `${int(v)} fichas` },
  clube: { label: 'clube dos 100 milhões', val: r => r.worth, fmt: money, min: 100e6 },   // só quem passou de R$ 100 mi
  horas: { label: '⏱️ horas jogadas', has: r => r.hrs > 0, val: r => r.hrs || 0, fmt: v => hTxt(v) },
  colls: { label: 'colecionadores', has: r => r.colls?.length > 0, val: r => (r.colls?.length || 0) * 1000 + (r.prestige || 0), fmt: v => `${Math.floor(v / 1000)} ${Math.floor(v / 1000) === 1 ? 'coleção' : 'coleções'} · ${v % 1000} prestígio` },
};
export const setCat = c => { if (CATS[c]) { cat = c; page = 0; render(); } };
export const setPage = p => { page = Math.max(0, Number(p) || 0); render(); document.getElementById('rk-count')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); };
export const toggleOnline = () => { onlyOn = !onlyOn; page = 0; render(); };
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export const search = q => { query = fold(q).trim(); page = 0; render(); };

// coleções dos jogadores do mundo: fixas por pessoa (a maioria tem poucas, alguns têm várias)
const COLL_FROM = 1440;   // bots só têm coleção depois de ~10 dias reais de mundo (carta é rara)
const npcColls = (pid, month) => { if (month < COLL_FROM) return []; let h = 0; for (const ch of String(pid)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return ['campeoes', 'pecuaria', 'prosperidade', 'fortuna'].slice(0, [0, 0, 0, 1, 1, 1, 2, 2, 3, 4][h % 10]); };
// junta os dados extras (hectares, maior prêmio) que cada fonte tem
function rows() {
  const w = Live.world(), t = Live.now(), month = W.current(w, t) + W.progress(w, t), me = profileOf();
  const base = C.rankingRows(500);
  // online alinhado: o mundo mostra de 68 a 159 jogadores online no total, contando os jogadores de verdade; os bots completam o resto
  const on = NPC.onlineSet(t);
  const out = base.map(r => {
    r = { ...r, online: r.pid === 'me' ? true : String(r.pid || '').startsWith('npc:') ? on.has(r.pid.slice(4)) : String(r.pid || '').startsWith('u:') ? Live.isOnline(r.pid.slice(2)) : !!r.pid };   // jogador de verdade: online se está com o jogo aberto agora (presença)
    if (String(r.pid).startsWith('npc:') && FO.isFora(r.pid.slice(4))) { const fs = FO.status({ id: r.pid.slice(4) }, t); if (fs?.gone) r.look = { ...r.look, pais: fs.pais }; }   // bot que embarcou mora lá fora
    if (String(r.pid).startsWith('npc:')) { const p = NPC.profile(NPC.byId(r.pid.slice(4)), month), c = npcColls(r.pid, month); return { ...r, hrs: p.hrs, ha: p.ha, best: p.stats.best, wins: p.stats.wins, colls: c, prestige: c.length * 10 }; }
    if (r.pid === 'me') return { ...r, hrs: me.hrs, ha: me.ha, best: me.stats?.best || 0, wins: me.stats?.wins || 0, colls: me.colls || [], prestige: me.prestige || 0 };
    return { ...r, hrs: Number(r.look?.hrs) || 0 };
  });
  // quem tem mais dinheiro joga mais: as horas dos bots são redistribuídas na ordem da fortuna (a maior hora para o mais rico)
  const bots = out.filter(isNpc).sort((a, b) => b.worth - a.worth), hs = bots.map(r => r.hrs).sort((a, b) => b - a);
  bots.forEach((r, i) => { r.hrs = hs[i]; });
  return out;
}

const isNpc = r => String(r.pid).startsWith('npc:');

export function render() {
  if ($('#p-ranking')?.hidden) return;
  const C1 = CATS[cat], every = rows().filter(r => (!C1.min || r.worth >= C1.min) && (!C1.has || C1.has(r))).sort((a, b) => C1.val(b) - C1.val(a)), all = every;
  const shown = every.filter(r => (!onlyOn || r.online) && (!query || fold(r.name).includes(query))), pages = Math.max(1, Math.ceil(shown.length / PER));
  page = Math.min(page, pages - 1);
  const top = every.slice(0, 3), pageRows = shown.slice(page * PER, page * PER + PER);
  const myIdx = all.findIndex(r => r.pid === 'me'), me = all[myIdx];
  document.querySelectorAll('[data-rkcat]').forEach(b => b.classList.toggle('is-on', b.dataset.rkcat === cat));
  // pódio
  const pod = [1, 0, 2].map(i => top[i]).map((r, k) => r ? `<button class="podium__p podium__p--${[2, 1, 3][k]}" data-profile="${esc(r.pid || '')}" ${r.pid ? '' : 'disabled'}>
      <span class="podium__frame">${[2, 1, 3][k] === 1 ? '<i class="podium__crown" aria-hidden="true">👑</i>' : `<i class="podium__medal" aria-hidden="true">${[2, 1, 3][k] === 2 ? '🥈' : '🥉'}</i>`}<i class="podium__spark" aria-hidden="true"></i><span class="podium__av">${avatarSVG(r.look || {}, { label: r.name })}</span></span><b class="${VIP.cls(vk(r))}">${flagImg(r.look)}${esc(r.name)}${VIP.tag(vk(r))}</b><small>${C1.fmt(C1.val(r), r)}</small><span class="podium__base">${[2, 1, 3][k]}º</span></button>` : '').join('');
  $('#rk-podium').innerHTML = pod;
  // você
  const next = myIdx > 0 ? all[myIdx - 1] : null, gap = next ? C1.val(next) - C1.val(me) : 0;
  const pct = next ? Math.max(0.03, Math.min(1, C1.val(me) / Math.max(1, C1.val(next)))) : 1;
  $('#rk-me').innerHTML = me ? `<span class="rk-me__pos">${myIdx + 1}º</span><span class="rk-me__av">${avatarSVG(me.look || {}, { label: me.name })}</span>
    <div class="rk-me__txt"><b>${esc(me.name)} <small>você</small></b><span>${C1.fmt(C1.val(me), me)}</span>
      ${next ? `<span class="small">faltam <b class="good">${cat === 'fora' ? usd(gap) : cat === 'worth' || cat === 'clube' ? brl(gap) : cat === 'level' ? `${gap} níveis` : cat === 'horas' ? hTxt(gap) : cat === 'farm' ? `${int(gap)} ha` : `${int(gap)} fichas`}</b> para passar ${esc(next.name)}</span><span class="bar"><i style="transform:scaleX(${pct.toFixed(3)})"></i></span>` : '<span class="small good">Você é o número 1!</span>'}</div>` : '';
  // lista
  const now = new Map(all.map((r, i) => [r.name, i]));
  $('#rk-list').innerHTML = pageRows.map(r => {
    const i = every.indexOf(r);
    const was = last.get(r.name), mv = was === undefined ? '' : was > i ? `<i class="rk__mv is-up">▲${was - i}</i>` : was < i ? `<i class="rk__mv is-down">▼${i - was}</i>` : '';
    return `<li><button class="rkrow${r.pid === 'me' ? ' is-me' : ''}${i < 3 ? ` is-top${i + 1}` : ''}" data-profile="${esc(r.pid || '')}" ${r.pid ? '' : 'disabled'}>
      <span class="rkrow__pos">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="rkrow__av">${r.online ? '<i class="rkrow__on" title="online agora"></i>' : ''}${avatarSVG(r.look || {}, { label: r.name })}</span>
      <span class="rkrow__name">${flagImg(r.look)}<span class="${VIP.cls(vk(r))}">${esc(r.name)}</span>${VIP.tag(vk(r))}${r.pid === 'me' ? ' <small>você</small>' : ''}${mv}<small>${VIP.title(vk(r)) ? `<i class="vtitle">${esc(VIP.title(vk(r)))}</i> · ` : ''}nível ${r.level} · ${esc(r.rank || '')}</small></span>
      <span class="rkrow__val">${C1.fmt(C1.val(r), r)}</span></button></li>`;
  }).join('');
  if (!me && cat === 'fora') $('#rk-me').innerHTML = `<div class="rk-me__txt"><b>🌍 Brasileiros pelo mundo</b><span class="small">Quem se muda para fora recomeça do zero e disputa este ranking em dólar. Junte o necessário na aba morar fora e entre na Copa das Nações.</span></div>`;
  else if (!me && !C1.min) $('#rk-me').innerHTML = '<div class="rk-me__txt"><b>Você ainda não está no ranking</b><span class="small">Quem está nos R$ 10 mil do começo não ganha posição. Passe disso para entrar.</span></div>';
  if (!me && C1.min) { const w = profileOf().worth; $('#rk-me').innerHTML = `<div class="rk-me__txt"><b>💎 Clube dos 100 milhões</b><span class="small">Só entra quem passa de ${money(C1.min)} de patrimônio. Faltam <b class="good">${money(Math.max(0, C1.min - w))}</b> para você.</span></div>`; }
  if (!pageRows.length) $('#rk-list').innerHTML = `<li class="muted rk-empty">${query ? 'Nenhum jogador com esse nome.' : C1.min ? 'Ninguém chegou aos R$ 100 milhões ainda. Seja o primeiro.' : C1.has ? 'Ninguém pontuou aqui ainda: o mundo acabou de recomeçar. Seja o primeiro.' : 'Ninguém online agora.'}</li>`;
  if (!pageRows.length && cat === 'fora' && !query) $('#rk-list').innerHTML = '<li class="muted rk-empty">Ninguém se mudou para fora ainda. Seja o primeiro a levantar a bandeira do Brasil lá fora.</li>';
  last = now;
  const onCount = NPC.onlineTotal(Live.now());   // o mesmo total do chat e do salão (bots online + jogadores de verdade)
  $('#rk-count').innerHTML = `<b>${every.length}</b> jogadores no ranking · <b class="good">${onCount}</b> online agora · <span class="muted">atualiza a cada 1 minuto</span> <button class="btn btn--glass btn--sm" data-act="rk-online" aria-pressed="${onlyOn}">${onlyOn ? 'mostrar todos' : 'só quem está online'}</button>`;
  const nums = Array.from({ length: pages }, (_, k) => k).filter(k => k === 0 || k === pages - 1 || Math.abs(k - page) <= 2);
  $('#rk-pages').innerHTML = pages > 1 ? `<button class="btn btn--glass btn--sm" data-act="rk-page" data-id="${page - 1}" ${page ? '' : 'disabled'}>‹ anterior</button>${nums.map((k, j) => `${j && k - nums[j - 1] > 1 ? '<span class="muted">…</span>' : ''}<button class="rk-pg${k === page ? ' is-on' : ''}" data-act="rk-page" data-id="${k}">${k + 1}</button>`).join('')}<button class="btn btn--glass btn--sm" data-act="rk-page" data-id="${page + 1}" ${page < pages - 1 ? '' : 'disabled'}>próxima ›</button>` : '';
  // destaques do mundo
  const w = Live.world(), t = Live.now(), m = W.current(w, t);
  const byWorth = [...all].sort((a, b) => b.worth - a.worth)[0], byHa = [...all].sort((a, b) => (b.ha || 0) - (a.ha || 0))[0], byBest = [...all].sort((a, b) => (b.best || 0) - (a.best || 0))[0], byLvl = [...all].sort((a, b) => b.level - a.level)[0];
  const total = all.reduce((s, r) => s + r.worth, 0);
  $('#rk-facts').innerHTML = [
    ['jogadores online agora', `${onCount}`], ['mês do mundo', W.dateLabel(m)],
    ['maior fortuna', byWorth ? `${esc(byWorth.name)} · ${money(byWorth.worth)}` : '—'], ['maior fazendeiro', byHa?.ha ? `${esc(byHa.name)} · ${int(byHa.ha)} ha` : '—'],
    ['maior prêmio no 21', byBest?.best ? `${esc(byBest.name)} · ${int(byBest.best)} fichas` : '—'], ['nível mais alto', byLvl ? `${esc(byLvl.name)} · nível ${byLvl.level}` : '—'],
    ['dinheiro no ranking', total ? money(total) : '—'], ['para entrar no top 10', all[9] ? C1.fmt(C1.val(all[9]), all[9]) : '—'],
  ].map(([k, v]) => `<div class="rk-fact"><span class="muted small">${k}</span><b>${v}</b></div>`).join('');
  if (cat === 'fora') $('#rk-facts').innerHTML = nations(every) + $('#rk-facts').innerHTML;
}
// Copa das Nações: soma, em dólar, a fortuna dos brasileiros que moram em cada país. Cada jogador lá fora puxa a bandeira dele para cima
function nations(list) {
  const by = new Map();
  for (const r of list) { const k = r.look.pais, g = by.get(k) || { k, n: 0, w: 0, top: r, me: false }; g.n++; g.w += r.worth; if (r.pid === 'me') g.me = true; by.set(k, g); }
  const rows = [...by.values()].sort((a, b) => b.w - a.w);
  if (!rows.length) return '';
  return `<div class="rk-nations"><b>🏆 Copa das Nações</b><span class="muted small">a fortuna dos brasileiros em cada país, somada em dólar</span><ol>${rows.slice(0, 8).map((g, i) => `<li class="${g.me ? 'is-me' : ''}"><span>${i < 3 ? ['🥇', '🥈', '🥉'][i] : `${i + 1}º`}</span>${flagImg({ pais: g.k })}<span class="rk-nations__n">${esc(COUNTRIES[g.k]?.name || g.k)}<small class="muted">${g.n} ${g.n === 1 ? 'brasileiro' : 'brasileiros'} · mais rico: ${esc(g.top.name)}</small></span><b>${usd(g.w)}</b></li>`).join('')}</ol></div>`;
}
setInterval(render, 4000);
document.addEventListener('input', e => { if (e.target.id === 'rk-search') search(e.target.value); });
