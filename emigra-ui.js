// Aba "✈️ morar fora": no Brasil, o processo (passaporte, jato, navio, carta do prefeito, visto e a Declaração de Saída Definitiva);
// lá fora, a vida do zero: o trabalho com o mini-jogo (espaço ou toque no tempo certo), o mural de empregos e o custo de vida.
import * as EM from './emigra.js';
import * as L from './logic.js';
import * as Auth from './auth.js';
import * as CR from './carreira.js';
import { ramosDe } from './empresas-pais.js';
import { G, $, esc, brl, reais, int, say, save, note, adopt, blankState, profileOf, FX, CUR, confetti, every } from './store.js';
import { FX0 } from './paises.js';
import { avatarSVG } from './avatar.js';
import * as NPC from './npcs.js';
import * as FO from './npc-fora.js';   // os jogadores do mundo que estão de mudança
for (const [k, v] of Object.entries(FX0)) if (!FX[k]) FX[k] = v;   // todas as moedas (reserva); o câmbio ao vivo atualiza abaixo

const flag = (p, cls = 'em-flag') => `<img class="${cls}" src="assets/flags/${p}.png" alt="" width="20" height="14" loading="lazy">`;
export const flagOf = look => flag(EM.COUNTRIES[look?.pais] ? look.pais : 'br', 'rk-flag');
const C = () => EM.COUNTRIES[G.S.exterior?.pais];
const usd = v => brl(v * FX.USD);   // valor em dólar da tabela mostrado na moeda do país

// ---------- moeda: quem mora fora vê tudo na moeda do país (câmbio ao vivo de 10 em 10 min) ----------
// ---------- cara do país: lá fora o dourado do Brasil vira as cores da bandeira (lidas da própria imagem, vale para os 193 países) ----------
const TEMA_K = '21world.emTema', temas = (() => { try { return JSON.parse(localStorage.getItem(TEMA_K) || '{}'); } catch { return {}; } })();
let temaOn = null;
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1)), h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, s, l]; };
// as duas cores mais fortes da bandeira (a 2ª pelo menos 60° de matiz longe da 1ª; bandeira de uma cor só: a mesma, mais clara)
export function coresDe(d) {
  const bins = Array.from({ length: 12 }, () => ({ n: 0, h: 0 }));
  for (let i = 0; i < d.length; i += 4) { const [h, s, l] = hsl(d[i], d[i + 1], d[i + 2]); if (s < 0.3 || l < 0.15 || l > 0.9) continue; const b = bins[Math.floor(h / 30) % 12]; b.n++; b.h += h; }
  const top = bins.map((b, k) => ({ n: b.n, h: b.n ? b.h / b.n : k * 30 })).filter(b => b.n > 8).sort((a, b) => b.n - a.n);
  if (!top.length) return null;
  const a = top[0].h, far = top.find(b => { const dh = Math.abs(b.h - a) % 360; return Math.min(dh, 360 - dh) >= 60; });
  return { a: Math.round(a), b: Math.round(far ? far.h : a), one: !far };
}
function lerBandeira(cc) {
  return new Promise(ok => { const im = new Image(); im.onerror = () => ok(null); im.onload = () => { try {
    const cv = document.createElement('canvas'); cv.width = 40; cv.height = 28; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, 40, 28);
    ok(coresDe(x.getImageData(0, 0, 40, 28).data));
  } catch { ok(null); } }; im.src = `assets/flags/${cc}.png`; });
}
function theme(cc) {
  if (cc === temaOn) return; temaOn = cc;
  const st = document.documentElement.style, put = t => {
    if (temaOn !== cc) return;
    for (const k of ['--hud-accent', '--hud-accent-2', '--hud-accent-ink', '--violet', '--em-a', '--em-b']) st.removeProperty(k);
    if (!cc || !t) return;
    st.setProperty('--hud-accent', `hsl(${t.a} 78% 62%)`); st.setProperty('--hud-accent-2', `hsl(${t.a} 85% 74%)`); st.setProperty('--hud-accent-ink', `hsl(${t.a} 60% 12%)`);
    st.setProperty('--violet', `hsl(${t.b} 70% ${t.one ? 72 : 58}%)`); st.setProperty('--em-a', `hsl(${t.a} 78% 58%)`); st.setProperty('--em-b', `hsl(${t.b} 72% ${t.one ? 76 : 56}%)`);
  };
  if (!cc) return put(null);
  if (temas[cc]) return put(temas[cc]);
  lerBandeira(cc).then(t => { if (t) { temas[cc] = t; try { localStorage.setItem(TEMA_K, JSON.stringify(temas)); } catch {} } put(t); });
}
// horizonte da cidade: prédios com alturas fixas por país (o mesmo desenho sempre), nas cores da bandeira
function skyline(cc) {
  let h = [...cc].reduce((t, ch) => t * 31 + ch.charCodeAt(0), 7); const rnd = () => ((h = (h * 1103515245 + 12345) % 2147483648) / 2147483648);
  let x = 0, out = '';
  while (x < 400) { const w = 10 + rnd() * 22, ht = (18 + rnd() * 62) * (rnd() < 0.18 ? 1.4 : 1), y = Math.max(4, 100 - ht);
    out += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(100 - y).toFixed(1)}" rx="1.5"/>`;
    if (rnd() < 0.3) out += `<rect x="${(x + w / 2 - 1).toFixed(1)}" y="${Math.max(0, y - 10).toFixed(1)}" width="2" height="10"/>`;
    x += w + 1 + rnd() * 4; }
  return `<svg class="em-sky" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">${out}</svg>`;
}
// hora local aproximada pela longitude do país (fuso de 15 em 15 graus)
const horaLocal = P => new Date(Date.now() + Math.round((P.ll?.[1] || 0) / 15) * 36e5).toISOString().slice(11, 16);
// barra de cansaço: em 100% o turno acaba; a linha marca o ponto em que dá para voltar a trabalhar (EM.REST)
function fatPaint() {
  const e = G.S?.exterior, b = $('#em-fatb'); if (!e || !b) return;
  const f = EM.fatNow(e), t = EM.tired(e), box = b.closest('.em-fat');
  b.style.width = `${f.toFixed(1)}%`; $('#em-fat').textContent = `${Math.round(f)}%`;
  box.classList.toggle('is-tired', t); box.classList.toggle('is-high', !t && f >= 70);
  $('#em-fatmsg').textContent = t ? `Exausto: volta a trabalhar quando baixar para ${EM.REST}% (faltam uns ${Math.ceil((f - EM.REST) / EM.FAT_REC)} min).` : f >= 70 ? 'Quase no limite: em 100% o turno acaba e você precisa descansar.' : f > 0 ? `Descansando: baixa ${EM.FAT_REC}% por minuto.` : 'Descansado: pode trabalhar à vontade.';
  const hit = document.querySelector('[data-em="hit"]'); if (hit) hit.disabled = t;
}
setInterval(() => { if (EM.abroad(G.S)) { fatPaint(); const c = $('#em-clock'); if (c) c.textContent = horaLocal(C()); } }, 1000);
export function syncCur() {
  const on = EM.abroad(G.S); CUR.code = on ? C().cur : null;
  document.body.classList.toggle('is-abroad', on);
  theme(null);   // as cores do site são as mesmas no Brasil e lá fora: só a bandeira no menu mostra onde o jogador está
  const h = document.getElementById('em-hud'); if (h) h.hidden = true;
  const cc = on ? G.S.exterior.pais : 'br', where = on ? `${C().city}, ${C().name}` : 'Brasil';
  const fl = document.getElementById('hud-flag'); if (fl && fl.dataset.cc !== cc) { fl.dataset.cc = cc; fl.innerHTML = flag(cc, 'me__flagimg'); fl.title = on ? `Você mora em ${where}` : 'Você está no Brasil'; }
  const lc = document.getElementById('hud-loc'); if (lc && lc.dataset.cc !== cc) { lc.dataset.cc = cc; lc.innerHTML = `${flag(cc, 'me__locimg')}<span>${esc(on ? where : 'Brasil')}</span>`; }
}
async function refreshFx() {
  if (!EM.abroad(G.S)) return;
  try {
    const r = await fetch('https://open.er-api.com/v6/latest/BRL', { cache: 'no-store' }); if (!r.ok) return;   // todas as moedas de uma vez (unidades por 1 real)
    const d = await r.json();
    for (const [k, v] of Object.entries(d?.rates || {})) { const x = 1 / Number(v); if (x > 0 && x < 100 && FX[k] && x / FX[k] > 0.5 && x / FX[k] < 2) FX[k] = x; }   // número absurdo da internet é ignorado
    G.render?.();
  } catch {}
}
every(600000, refreshFx); setTimeout(refreshFx, 4000);

// ---------- processo no servidor (supabase/emigra.sql) ----------
let row = null, rowAt = 0;
async function loadRow(force = false) {
  const sb = Auth.sbClient(), me = Auth.account()?.id; if (!sb || !me) return row;
  if (!force && Date.now() - rowAt < 60000) return row;
  try { const { data, error } = await sb.from('emigra').select('*').eq('user_id', me).maybeSingle(); if (!error) { row = data; rowAt = Date.now(); } } catch {}
  return row;
}
const ask = async (kind, pais = null) => {
  const { data, error } = await Auth.sbClient().rpc('emigra_pedir', { p_kind: kind, p_pais: pais, p_name: profileOf().name, p_worth: Math.round(L.netWorth(G.S)), p_flags: EM.flagged(G.S) });
  return error ? 'erro' : data;
};

// ---------- Brasil: o processo ----------
const STEP = {
  pass: ['🛂', 'Passaporte', `Agendamento na Polícia Federal, taxa de ${reais(EM.PASS.price)}. A emissão leva ${EM.PASS.days} dias.`],
  jato: ['✈️', 'Jato próprio', 'Um jato executivo no seu nome: compre uma empresa de aviação e o jato na aba negócios.'],
  navio: ['🚢', 'Navio próprio', `Encomenda no Estaleiro Atlântico: ${reais(EM.NAVIO)}. Ele leva você, mas a mudança não: os bens ficam.`],
  carta: ['📜', 'Carta do prefeito', `Atestado de boa conduta assinado pelo prefeito. Taxas do cartório: ${reais(EM.CARTA)}.`],
  visto: ['🪪', 'Visto do consulado', 'O consulado lê o seu livro-caixa inteiro antes de assinar. Cada país cobra a sua taxa e pede um patrimônio mínimo.'],
};
function stepHTML(x) {
  const [ico, t, d] = STEP[x.k], r = row || {};
  let st = x.ok ? '<span class="tag tag--green">pronto</span>' : x.wait ? '<span class="tag tag--gold">aguardando</span>' : x.no ? '<span class="tag tag--red">negado</span>' : '<span class="tag">falta</span>';
  let act = '';
  if (x.k === 'pass') act = x.ok ? '' : r.pass_at ? `<p class="small">Em emissão. Pronto em <b>${new Date(Date.parse(r.pass_at) + EM.PASS.days * 864e5).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</b>.</p>` : `<button class="btn btn--gold btn--sm" data-em="pass">agendar e pagar ${reais(EM.PASS.price)}</button>`;
  if (x.k === 'jato' && !x.ok) act = '<button class="btn btn--glass btn--sm" data-tab-go="negocios">ir à aba negócios</button>';
  if (x.k === 'navio' && !x.ok) act = `<button class="btn btn--gold btn--sm" data-em="navio">encomendar por ${reais(EM.NAVIO)}</button>`;
  if (x.k === 'carta') act = x.ok ? '' : x.wait ? '<p class="small">O gabinete do prefeito está analisando o seu pedido.</p>' : `${x.no && r.motivo ? `<p class="small bad">${esc(r.motivo)}</p>` : ''}<button class="btn btn--gold btn--sm" data-em="carta">pedir a carta (${reais(EM.CARTA)})</button>`;
  if (x.k === 'visto') {
    const P = EM.COUNTRIES[r.pais];
    act = x.ok ? `<p class="small good">Visto de residência para ${flag(r.pais)} <b>${esc(P.name)}</b> assinado.</p>` : x.wait ? `<p class="small">Pedido para ${flag(r.pais)} <b>${esc(P?.name || '')}</b> em análise no consulado.</p>` : `${x.no && r.motivo ? `<p class="small bad">${esc(r.motivo)}</p>` : ''}<p class="small muted">Escolha o país abaixo, depois da carta do prefeito.</p>`;
  }
  return `<li class="em-step${x.ok ? ' is-ok' : ''}"><span class="em-step__i">${ico}</span><div><h4>${t} ${st}</h4><p class="small muted">${d}</p>${act}</div></li>`;
}
// buscador de países: busca (sem acento) por país, cidade ou moeda, abas por continente, ordem, 12 por página e a ficha do país escolhido
const REG = { Africa: 'África', Americas: 'Américas', Asia: 'Ásia', Europe: 'Europa', Oceania: 'Oceania' };
const TIER_TXT = { A: 'país rico', B: 'renda média', C: 'renda média-baixa', D: 'país pobre' };
const SORTS = { nome: 'nome (A a Z)', facil: 'mais fácil primeiro', barato: 'visto mais barato', salario: 'maior salário', alcance: 'cabe no meu patrimônio primeiro' };
const PER = 12;
// índice da busca (montado uma vez): país, cidade, código e nome da moeda em português ("euro", "iene", "peso argentino")
const CUR_PT = (() => { try { return new Intl.DisplayNames('pt-BR', { type: 'currency' }); } catch { return null; } })(), IDX = {};
const idx = (k, P) => (IDX[k] ??= fold(`${P.name} ${P.city} ${P.cur} ${CUR_PT?.of(P.cur) || ''} ${k}`));
const pf = { q: '', reg: '', ok: false, sort: 'nome', page: 0, sel: null };
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const moneyIn = (v, cur) => { try { const x = v / (FX[cur] || 1); return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: Math.abs(x) < 100 && (FX[cur] || 1) >= 0.1 ? 2 : 0 }).format(x); } catch { return reais(v); } };
function found() {
  const worth = L.netWorth(G.S), q = fold(pf.q).trim();
  let list = Object.entries(EM.COUNTRIES).filter(([k, P]) => (!pf.reg || P.region === pf.reg) && (!pf.ok || worth >= P.min)
    && (!q || idx(k, P).includes(q)));
  const by = { nome: (a, b) => a[1].name.localeCompare(b[1].name, 'pt'), facil: (a, b) => a[1].diff - b[1].diff || b[1].pay / b[1].life - a[1].pay / a[1].life,
    barato: (a, b) => a[1].visa - b[1].visa || a[1].min - b[1].min, salario: (a, b) => b[1].pay - a[1].pay, alcance: (a, b) => (worth >= b[1].min) - (worth >= a[1].min) || a[1].min - b[1].min }[pf.sort];
  if (q) list.sort((a, b) => (fold(b[1].name).startsWith(q) - fold(a[1].name).startsWith(q)) || by(a, b)); else list.sort(by);   // quem começa com o que foi digitado vem primeiro
  return list;
}
// a conta completa para morar no país: cada gasto, o total e o patrimônio mínimo que precisa ter na hora do visto
function custoHTML(P) {
  const c = EM.custo(P);
  return `<table class="em-dre em-custo"><caption class="small"><b>💰 quanto custa ir para ${esc(P.name)}</b></caption>${c.it.map(([t, v]) => `<tr><td>${t}</td><td>${reais(v)}</td></tr>`).join('')}
    <tr class="is-tot"><td><b>total gasto para sair</b></td><td><b>${reais(c.gasto)}</b></td></tr>
    <tr><td>patrimônio mínimo na hora do visto</td><td>${reais(c.min)}</td></tr></table>
    <p class="small muted">Na saída o resto dos bens é leiloado: 30% fica bloqueado no Brasil e lá fora você começa do zero.</p>`;
}
function ficha(k) {
  const P = EM.COUNTRIES[k]; if (!P) return '<div class="em-ficha is-empty"><p class="muted">Escolha um país na lista para ver a ficha.</p></div>';
  const worth = L.netWorth(G.S), okW = worth >= P.min, cartaOk = row?.carta === 'assinada', busy = row?.visto === 'pedido' || row?.visto === 'assinada', can = cartaOk && okW && !busy;
  const prato = EM.JOBS.lavador.usd * P.pay * FX.USD, life = EM.LIFE_USD * P.life * FX.USD;
  const why = !cartaOk ? 'Peça antes a carta do prefeito (passo 4).' : !okW ? `Falta ${reais(P.min - worth)} de patrimônio para o consulado aceitar o pedido.` : row?.pais === k && busy ? 'O seu pedido de visto é para este país.' : 'Já existe um pedido de visto em andamento.';
  return `<div class="em-ficha">${flag(k, 'em-flag em-flag--big')}<h4>${esc(P.name)}</h4><p class="small muted">chegada em <b>${esc(P.city)}</b> · ${esc(REG[P.region] || P.region || '')} · ${TIER_TXT[P.tier] || ''}</p>
    <p class="small">${esc(P.look)}</p>
    <dl class="em-dl"><dt>moeda</dt><dd>${esc(P.cur)} <small class="muted">1 = R$ ${FX[P.cur] >= 0.1 ? FX[P.cur].toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : FX[P.cur].toLocaleString('pt-BR', { maximumSignificantDigits: 3 })}</small></dd>
      <dt>dificuldade</dt><dd>${'⭐'.repeat(P.diff)}</dd>
      <dt>1º emprego</dt><dd>${moneyIn(prato, P.cur)} por prato lavado</dd>
      <dt>albergue e comida</dt><dd>${moneyIn(life, P.cur)} por mês</dd>
      <dt>taxa consular</dt><dd>${reais(P.visa)}</dd>
      <dt>patrimônio mínimo</dt><dd class="${okW ? 'good' : 'bad'}">${reais(P.min)}</dd></dl>
    ${custoHTML(P)}
    ${can ? `<button class="btn btn--gold" data-em="visto" data-pais="${k}">pedir visto para ${esc(P.name)}</button>` : `<p class="small ${row?.pais === k && busy ? 'good' : 'muted'}">${why}</p>`}</div>`;
}
function results() {
  const list = found(), pages = Math.max(1, Math.ceil(list.length / PER)); pf.page = Math.min(pf.page, pages - 1);
  const worth = L.netWorth(G.S), page = list.slice(pf.page * PER, pf.page * PER + PER);
  if (!pf.sel || !EM.COUNTRIES[pf.sel]) pf.sel = page[0]?.[0] || null;   // sem escolha: o primeiro da página
  const nums = Array.from({ length: pages }, (_, i) => i).filter(i => i === 0 || i === pages - 1 || Math.abs(i - pf.page) <= 1);
  const pager = pages < 2 ? '' : `<nav class="em-pager"><button class="btn btn--glass btn--xs" data-emp="${pf.page - 1}" ${pf.page ? '' : 'disabled'}>‹</button>${nums.map((i, j) => `${j && i - nums[j - 1] > 1 ? '<span class="muted">…</span>' : ''}<button class="btn btn--xs ${i === pf.page ? 'btn--gold' : 'btn--glass'}" data-emp="${i}">${i + 1}</button>`).join('')}<button class="btn btn--glass btn--xs" data-emp="${pf.page + 1}" ${pf.page < pages - 1 ? '' : 'disabled'}>›</button></nav>`;
  return `<div class="em-find__list"><p class="small muted">${list.length ? `${list.length} ${list.length === 1 ? 'país' : 'países'}${pages > 1 ? ` · página ${pf.page + 1} de ${pages}` : ''}` : 'Nenhum país encontrado. Tente outro nome, cidade ou moeda.'}</p>
      <ul class="em-plist" role="listbox" aria-label="países">${page.map(([k, P]) => `<li role="option" aria-selected="${pf.sel === k}"><button type="button" class="em-pi${pf.sel === k ? ' is-on' : ''}" data-emsel="${k}">${flag(k)}<span><b>${esc(P.name)}</b><small>${esc(P.city)} · ${esc(P.cur)}</small></span><i class="${worth >= P.min ? 'good' : 'bad'}">${'⭐'.repeat(P.diff)}</i></button></li>`).join('')}</ul>${pager}</div>
    ${ficha(pf.sel)}`;
}
const busyPais = () => ((row?.visto === 'pedido' || row?.visto === 'assinada') && EM.COUNTRIES[row?.pais] ? row.pais : null);
function countriesHTML() {
  const all = Object.values(EM.COUNTRIES), cnt = r => all.filter(P => P.region === r).length;
  if (!pf.sel && busyPais()) pf.sel = busyPais();   // com pedido de visto: abre na ficha do país pedido
  return `<section class="glass em-find"><div class="em-find__h"><h3>🌎 para onde você quer ir?</h3><small class="muted">${all.length} países, cada um com a sua moeda. Salário e custo de vida comparados com os Estados Unidos.</small></div>
    <div class="em-find__bar"><label class="em-search"><span aria-hidden="true">🔎</span><input id="em-q" type="search" autocomplete="off" placeholder="buscar país, cidade ou moeda" value="${esc(pf.q)}" aria-label="buscar país"></label>
      <select class="input input--s" id="em-sort" aria-label="ordem">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}"${pf.sort === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <label class="small em-okw"><input type="checkbox" id="em-okw"${pf.ok ? ' checked' : ''}> só onde o meu patrimônio alcança</label></div>
    <div class="em-chips" role="tablist">${[['', `todos (${all.length})`], ...Object.entries(REG).map(([k, v]) => [k, `${v} (${cnt(k)})`])].map(([k, v]) => `<button type="button" role="tab" aria-selected="${pf.reg === k}" class="em-chip${pf.reg === k ? ' is-on' : ''}" data-emreg="${k}">${v}</button>`).join('')}</div>
    <div class="em-find__body" id="em-res">${results()}</div></section>`;
}
const redraw = () => { const el = document.getElementById('em-res'); if (el) el.innerHTML = results(); };
document.addEventListener('input', e => {
  if (e.target.id === 'em-q') { pf.q = e.target.value; pf.page = 0; pf.sel = null; }
  else if (e.target.id === 'em-sort') { pf.sort = e.target.value; pf.page = 0; }
  else if (e.target.id === 'em-okw') { pf.ok = e.target.checked; pf.page = 0; pf.sel = null; }
  else return;
  redraw();
});
document.addEventListener('click', e => {
  const r = e.target.closest('[data-emreg]'); if (r) { pf.reg = r.dataset.emreg; pf.page = 0; pf.sel = null; document.querySelectorAll('[data-emreg]').forEach(b => { const on = b === r; b.classList.toggle('is-on', on); b.setAttribute('aria-selected', on); }); return redraw(); }
  const p = e.target.closest('[data-emp]'); if (p) { pf.page = Math.max(0, Number(p.dataset.emp) || 0); pf.sel = null; return redraw(); }
  const s = e.target.closest('[data-emsel]'); if (s) { pf.sel = s.dataset.emsel; redraw(); if (matchMedia('(max-width: 760px)').matches) document.querySelector('.em-ficha')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
});
// teclado na busca: setas escolhem o país, Enter abre a ficha
document.addEventListener('keydown', e => {
  if (e.target.id !== 'em-q' || !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
  const list = found(), i = Math.max(0, list.findIndex(([k]) => k === pf.sel));
  if (e.key === 'Enter') { e.preventDefault(); return; }
  e.preventDefault(); const j = Math.min(list.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1)));
  if (!list[j]) return; pf.sel = list[j][0]; pf.page = Math.floor(j / PER); redraw();
});
function declHTML(st) {
  const ok = st.every(x => x.ok), worth = L.netWorth(G.S), P = EM.COUNTRIES[row?.pais];
  if (!ok) return `<section class="glass em-decl is-off"><h3>📦 entregar os bens e embarcar</h3><p class="small muted">Libera quando os cinco requisitos acima estiverem prontos.</p></section>`;
  return `<section class="glass em-decl"><h3>📦 Receita Federal: Declaração de Saída Definitiva do País</h3>
    <p>Todos os seus bens no Brasil serão leiloados pelo Leiloeiro Oficial da União: dinheiro, terras, gado, empresas, carros, máquinas, cartas, animais, investimentos, o jato e o navio.</p>
    <table class="em-dre"><tr><td>patrimônio declarado</td><td>${reais(worth)}</td></tr><tr><td>taxa de saída definitiva</td><td class="bad">−${reais(EM.TAXA)}</td></tr>
      <tr><td>leilão, custas e impostos de saída</td><td class="bad">−${reais(Math.max(0, worth - EM.TAXA) * (1 - EM.KEEP))}</td></tr>
      <tr class="is-tot"><td><b>fica bloqueado no Banco Central do Brasil (30%)</b></td><td><b>${reais(EM.leilao(worth))}</b></td></tr></table>
    <p class="small">Esse dinheiro <b>não vai com você</b> e não conta no ranking. Em ${flag(row.pais)} <b>${esc(P.city)}</b> você começa com <b>${esc(P.cur)} 0</b>, sem conta no banco e sem crédito, e o primeiro emprego é lavar pratos. Não tem volta por enquanto.</p>
    <label class="em-chk"><input type="checkbox" id="em-ok"> Entendo que vou perder todos os meus bens no Brasil.</label>
    <button class="btn btn--danger" data-em="partir" disabled id="em-go">assinar, entregar os bens e embarcar</button></section>`;
}
function brHTML() {
  const st = EM.steps(G.S, row), fl = EM.flagged(G.S);
  return `<div class="em-hero glass"><div><h2>✈️ morar fora</h2><p class="muted">Recomeçar a vida em outro país. Precisa de passaporte, jato e navio próprios, carta do prefeito e visto do consulado. O preço é alto: na saída você <b>entrega todos os bens</b> e começa do zero lá fora.</p><p class="small">💰 <b>Quanto custa:</b> passaporte ${reais(EM.PASS.price)} + empresa aérea com jato ${reais(EM.JATO_MIN)} + navio ${reais(EM.NAVIO)} + carta ${reais(EM.CARTA)} + taxa do visto (depende do país) + taxa de saída ${reais(EM.TAXA)}. No mais barato dá <b>${reais(Math.min(...Object.values(EM.COUNTRIES).map(P => EM.custo(P).gasto)))}</b> gastos, e o consulado ainda pede um patrimônio mínimo (a partir de ${reais(Math.min(...Object.values(EM.COUNTRIES).map(P => P.min)))}). Escolha o país abaixo para ver a conta completa.</p></div>${flag('br', 'em-flag em-flag--big')}</div>
    <div class="biz-risk small">🧾 <b>Quarentena fiscal:</b> o consulado lê o seu livro-caixa. Pix, presente, troca ou empréstimo para outra pessoa nos últimos ${EM.QUARENTENA} dias <b>nega o visto na hora</b> (suspeita de esconder patrimônio). Visto negado não cobra: a taxa consular volta para a carteira.
      ${fl.length ? `<p class="bad">O seu livro-caixa tem ${fl.length} lançamento(s) desse tipo: ${fl.slice(0, 3).map(e => esc(e.txt)).join(' · ')}</p>` : '<p class="good">Nada desse tipo no seu livro-caixa nos últimos 30 dias.</p>'}</div>
    <ol class="em-steps">${st.map(stepHTML).join('')}</ol>${countriesHTML()}${declHTML(st)}${mudancaHTML()}`;
}
// quem do mundo está de mudança: juntando (com o próximo passo) e quem já embarcou
const dataBR = t => new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
function mudancaHTML(now = Date.now()) {
  const list = [...FO.FORA.values()].map(f => ({ f, n: NPC.byId(f.id), s: FO.status(f, now) })).filter(x => x.n && x.s).sort((a, b) => b.s.gone - a.s.gone || b.s.prog - a.s.prog);
  if (!list.length) return '';
  return `<section class="glass em-mud"><h3>🧳 de mudança</h3><p class="small muted">Jogadores do mundo que estão juntando para morar fora e os que já embarcaram. Cada um cumpre os mesmos requisitos que você: passaporte, jato, navio, carta, visto e o patrimônio mínimo do país.</p>
    <ul class="em-mud__l">${list.map(({ f, n, s }) => `<li class="${s.gone ? 'is-gone' : ''}"><button type="button" class="em-mud__p" data-profile="npc:${n.id}"><span class="em-mud__av">${avatarSVG(n.look, { label: n.nick })}</span><b>${esc(n.nick)}</b></button>
      <span class="em-mud__to">${flag(f.pais)} ${esc(f.P.name)}</span>
      ${s.gone ? `<span class="good small">embarcou em ${dataBR(s.go)} · mora em ${esc(f.P.city)}</span>` : `<span class="em-mud__bar" title="${Math.round(s.prog * 100)}%"><i style="width:${Math.round(s.prog * 100)}%"></i></span><small class="muted">${esc(s.done.at(-1).txt)}${s.next ? ` · próximo: ${esc(s.next.txt)}` : ''}</small>`}</li>`).join('')}</ul></section>`;
}
// aviso para quem está jogando: passos grandes de quem está de mudança (visto aprovado e embarque)
const foraSeen = new Set();
setInterval(() => {
  if (!G.S) return;
  for (const e of FO.recent(Date.now(), 90000, id => NPC.byId(id)?.nick || 'alguém')) {
    const k = `${e.nick}|${e.k}`; if (foraSeen.has(k) || !['go', 'vistoOk', 'junta', 'diretor', 'emp'].includes(e.k)) continue; foraSeen.add(k);
    say(e.k === 'emp' || e.k === 'diretor' ? `💼 ${e.nick} ${e.txt}.` : e.k === 'go' ? `✈️ ${e.nick} entregou todos os bens e embarcou para ${e.P.city}, ${e.P.name}.` : e.k === 'vistoOk' ? `🛂 ${e.nick}: ${e.txt}, embarca nos próximos dias.` : `🧳 ${e.nick} ${e.txt}.`);
  }
}, 30000);

// ---------- lá fora: o trabalho ----------
const gm = { z: 0.4, w: 0.2, t0: 0, sp: 1.1, raf: 0, msg: '', cls: '', ev: null };
// imprevistos do turno: aparecem do nada e duram alguns acertos (velocidade, faixa e pagamento mudam)
const IMPREVISTOS = [
  { k: 'rush', icon: '🔥', t: 'hora do rush', d: 'tudo mais rápido, pagando 50% a mais', n: 8, sp: 1.35, m: 1.5 },
  { k: 'vip', icon: '⭐', t: 'cliente VIP', d: 'o próximo acerto perfeito vale 5 vezes', n: 1, vip: 5 },
  { k: 'chefe', icon: '👀', t: 'o chefe está olhando', d: 'acerto vale 30% a mais, erro desconta em dobro', n: 6, m: 1.3, miss: 2 },
  { k: 'gorjeta', icon: '💸', t: 'chuva de gorjeta', d: 'cada acerto vale o dobro', n: 5, m: 2 },
  { k: 'chuva', icon: '🌧️', t: 'tempo fechou', d: 'faixa menor, pagando 80% a mais', n: 6, zw: 0.75, m: 1.8, rua: true },
];
const cidadeEv = () => { const e = G.S.exterior; return EM.eventoCidade(e.pais, G.S.month || 0, ramosDe(e.pais)); };
function evHTML(ev, J, k) {
  if (!ev) return '';
  const meu = ev.m > 1 && ev.jobs.includes(k);
  return `<div class="em-cidade${meu ? ' is-meu' : ''}"><span>${ev.icon}</span><div><small>acontece em ${esc(C().city)} este mês</small><b>${esc(ev.t)}</b><p>${esc(ev.d)}${ev.m > 1 ? ` <b class="good">+${Math.round((ev.m - 1) * 100)}% para ${ev.jobs.map(j => EM.JOBS[j]?.name).filter(Boolean).slice(0, 3).join(', ')}</b>` : ''}${meu ? ' · <b>vale para o seu trabalho!</b>' : ''}</p></div></div>`;
}
function newRound() { const e = G.S.exterior; gm.w = EM.zoneW(e.streak || 0) * (gm.ev?.zw || 1); gm.z = Math.random() * (1 - gm.w); gm.sp = EM.speedOf(G.S, e.streak || 0) * (0.85 + Math.random() * 0.3) * (gm.ev?.sp || 1); gm.t0 = performance.now() - Math.random() * 1000; }
const pos = now => { const f = (((now - gm.t0) / 1000) * gm.sp) % 2; return f < 1 ? f : 2 - f; };
// regras de quem mora fora: o que mudou depois da migração (aberto nos primeiros 3 dias, depois fica fechado à mão)
function regrasHTML(s, P) {
  const e = s.exterior, dias = (Date.now() - (e.since || Date.now())) / 864e5, open = (e.total || 0) >= 50000;
  const R = [
    ['💱', 'Dinheiro', `Tudo aparece em ${esc(P.cur)}, a moeda de ${esc(P.name)}, pelo câmbio do dia. O que ficou no Brasil (${reais(s.brFrozen?.val || 0)}) está bloqueado no Banco Central do Brasil e não entra na sua carteira.`],
    ['🚫', 'Pix', 'O Pix é do Brasil: você não manda nem recebe Pix de ninguém enquanto morar fora, nem de quem está no Brasil.'],
    ['🧺', 'Trabalho e cansaço', `Você começa lavando pratos. Cada tentativa cansa; em 100% o turno acaba e só volta abaixo de ${EM.REST}% (baixa ${EM.FAT_REC}% por minuto). Com US$ 10 mil ganhos abre o mural de empregos, com vagas do que o país tem de mais famoso. No turno aparecem imprevistos (hora do rush, cliente VIP, o chefe olhando) e 10 acertos seguidos viram combo (+10% a cada 10, até +30%).`],
    ['📰', 'Acontece na cidade', 'Todo mês do mundo a cidade tem um acontecimento (feriado, greve, festival, nevasca, semana de moda) que paga mais em certos trabalhos.'],
    ['🛏️', 'Custo de vida', `Albergue e comida saem todo mês: ${usd(EM.LIFE_USD * P.life)}. Sem dinheiro, você dorme na rua.`],
    ['🏢', 'Empresas locais', open ? `Liberadas: os bancos, mercados, lojas, hotéis e as outras marcas de ${esc(P.city)} estão à venda na aba negócios, com as mesmas regras do Brasil.` : `Imigrante sem histórico não compra empresa: as marcas de ${esc(P.city)} abrem quando você juntar US$ 50 mil trabalhando (já tem ${usd(e.total || 0)}).`],
    ['🌾', 'O que ficou para trás', 'Fazenda, gado, granja, haras, mina, frigorífico, armazém, banco, mesa de operações, loja, equipe e as coleções de cartas são do Brasil: essas abas não abrem lá fora.'],
    ['📚', 'Estudo e carreira', 'No lugar das cartas, a aba estudar e carreira: cursos com prova, carreira de motoboy a diretor (o salário cai todo mês) e, quando chegar a diretor (12 anos de carreira) com os diplomas, a sua própria empresa, que começa com 0 clientes.'],
    ['🧺', 'Aba trabalho', 'O turno, a barra de cansaço e o mural de empregos ficam na aba trabalho.'],
    ['🎮', 'Jogos online', 'Você continua jogando com quem está no Brasil (cassino, pôquer, artilharia). No seu perfil e nas mesas aparece a bandeira do país onde você mora.'],
    ['🏆', 'Ranking e perfil', 'O seu patrimônio lá fora continua no ranking do 21 World, com a sua bandeira.'],
  ];
  return `<details class="glass em-regras"${dias < 3 ? ' open' : ''}><summary>📜 <b>regras de quem mora fora</b> <small class="muted">o que mudou depois da migração</small></summary>
    <ul>${R.map(([i, t, x]) => `<li><span>${i}</span><p><b>${t}.</b> ${x}</p></li>`).join('')}</ul></details>`;
}
function lifeHTML(part) {
  const s = G.S, e = s.exterior, P = C(), J = EM.JOBS[e.job], f = EM.fatNow(e), fr = s.brFrozen;
  const dias = Math.floor((Date.now() - (e.since || Date.now())) / 864e5);
  const head = `<div class="em-hero em-hero--fora glass" style="--fl:url(assets/flags/${e.pais}.png)"><i class="em-hero__fl" aria-hidden="true"></i>${skyline(e.pais)}<span class="em-hero__me" aria-hidden="true">${avatarSVG(s.avatar, { full: true })}</span><div class="em-hero__in">
    <div class="em-hero__top"><span class="em-pass">${flag(e.pais)} ✈️ ${esc(P.air || '')} · visto de imigrante</span><span class="em-clock"><small>hora local</small><b id="em-clock">${horaLocal(P)}</b></span></div>
    <h2 class="em-city">${esc(P.city)}</h2><p class="em-sub">${esc(P.name)} · ${dias < 1 ? 'primeiro dia aqui' : dias === 1 ? '1 dia aqui' : `${dias} dias aqui`} · ${esc(P.look || '')}</p>
    <p class="small muted">Você chegou com uma mala e nenhum ${esc(P.cur)}. Aqui ninguém sabe quem você era no Brasil.</p>
    <div class="biz-kpis"><span><small>carteira</small><b>${brl(s.money)}</b></span><span><small>já ganhou aqui</small><b>${usd(e.total || 0)}</b></span>
      <span><small>albergue e comida</small><b class="bad">${usd(EM.LIFE_USD * P.life)}/mês</b></span><span><small>bloqueado no Brasil</small><b>${reais(fr?.val || 0)}</b></span>
      <span><small>câmbio</small><b>1 ${esc(P.cur)} = R$ ${FX[P.cur] >= 0.1 ? FX[P.cur].toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : FX[P.cur].toLocaleString('pt-BR', { maximumSignificantDigits: 3 })}</b></span></div></div></div>`;
  const job = J ? `<section class="glass em-job"><h3>${J.icon} ${esc(J.name)} <small class="muted">${esc(J.place)}</small></h3>
    ${J.goal ? `<p class="small">Meta antes de ser despedido: <b id="em-prog">${usd(Math.min(J.goal, (e.earned[e.job] || 0) + Math.max(0, e.shift || 0)))}</b> de ${usd(J.goal)}</p><span class="bar"><i id="em-progb" style="transform:scaleX(${Math.min(1, ((e.earned[e.job] || 0) + Math.max(0, e.shift || 0)) / J.goal).toFixed(3)})"></i></span>` : ''}
    <p class="small muted">Aperte <kbd>espaço</kbd> (ou toque no botão) quando a marca passar na <b class="good">faixa verde</b>: ${usd(J.usd * P.pay)} por ${esc(J.item)} perfeito, ${usd(J.ok * P.pay)} na beirada, e errar desconta ${usd(-J.miss * P.pay)} (${esc(J.missTxt)}). O gerente paga no fim do turno.</p>
    ${evHTML(cidadeEv(), J, e.job)}<div class="em-ev" id="em-ev" ${gm.ev ? '' : 'hidden'}>${gm.ev ? `${gm.ev.icon} <b>${esc(gm.ev.t)}</b> · ${esc(gm.ev.d)}` : ''}</div>
    <div class="em-track em-track--${EM.pista(e.job)[1]}" id="em-track"><i class="em-zone" id="em-zone"></i><b class="em-mark" id="em-mark">${EM.pista(e.job)[0]}</b><span class="em-combo" id="em-combo" ${EM.combo(e.streak) ? '' : 'hidden'}>🔥 combo +${Math.round(EM.combo(e.streak) * 100)}%</span></div>
    <p class="em-msg" id="em-msg" aria-live="polite">${esc(gm.msg)}</p>
    <button class="btn btn--gold em-hit" type="button" data-em="hit" ${EM.tired(e) ? 'disabled' : ''}>${J.icon} ${esc(J.verb)} <small>(espaço)</small></button>
    <div class="biz-kpis"><span><small>turno de hoje</small><b id="em-shift">${usd(e.shift || 0)}</b></span><span><small>sequência</small><b id="em-streak">${e.streak || 0}</b></span><span><small>melhor sequência</small><b>${e.best || 0}</b></span></div>
    <div class="em-fat${EM.tired(e) ? ' is-tired' : f >= 70 ? ' is-high' : ''}"><div class="em-fat__h"><span>😮‍💨 cansaço</span><b id="em-fat">${Math.round(f)}%</b></div><span class="em-fat__t"><i id="em-fatb" style="width:${f.toFixed(1)}%"></i><em style="left:${EM.REST}%" title="volta a trabalhar abaixo de ${EM.REST}%"></em></span><small id="em-fatmsg" class="muted"></small></div>
    <button class="btn btn--glass btn--sm" data-em="pagar" ${(e.shift || 0) === 0 ? 'disabled' : ''}>encerrar o turno e receber</button></section>` : '';
  const mural = (e.total || 0) >= 10000 ? `<section class="glass"><h3>📌 mural de empregos</h3><div class="em-mural">${EM.muralDe(ramosDe(e.pais)).map(k => { const M = EM.JOBS[k], open = EM.jobOpen(e, k);
    return `<article class="em-vaga${e.job === k ? ' is-on' : ''}"><h4>${M.icon} ${esc(M.name)}</h4><p class="small muted">${esc(M.place)} · ${usd(M.usd * P.pay)} por ${esc(M.item)}</p>${e.job === k ? '<span class="tag tag--green">seu emprego</span>' : open ? `<button class="btn btn--glass btn--sm" data-em="job" data-job="${k}">aceitar a vaga</button>` : `<p class="small muted">exige ${usd(M.need)} ganhos aqui</p>`}</article>`; }).join('')}</div></section>` : '';
  const open = (e.total || 0) >= 50000 || Auth.HIDDEN.on;
  const prox = `<section class="glass em-lock"><h3>🏦 bancos e 🏢 empresas locais</h3><p class="small muted">${open ? `Você já tem histórico aqui: os bancos, supermercados, lojas, hotéis e as outras marcas de ${esc(P.city)} estão à venda na aba negócios.` : `Quem é imigrante sem histórico não abre conta nem compra empresa. Os bancos e as marcas locais abrem quando você juntar ${usd(50000)} trabalhando. Já dá para conhecer as empresas da praça na aba negócios.`}</p><button class="btn ${open ? 'btn--gold' : 'btn--glass'} btn--sm" data-em="empresas">🏢 ver as empresas locais</button></section>`;
  if (part === 'trabalho') return job + mural || '<p class="empty glass">Sem emprego agora: escolha uma vaga no mural.</p>';
  const atalho = `<section class="glass em-atalhos"><button class="em-atalho" data-em="trabalho"><span>${J?.icon || '🧺'}</span><b>trabalho</b><small>${J ? esc(J.name) : 'mural de empregos'} · cansaço ${Math.round(f)}%</small></button>
    <button class="em-atalho" data-em="estudo"><span>📚</span><b>estudar e carreira</b><small>cursos com prova, promoções e a sua empresa</small></button>
    <button class="em-atalho" data-em="empresas"><span>🏢</span><b>empresas locais</b><small>marcas de ${esc(P.city)} à venda</small></button></section>`;
  return head + evHTML(cidadeEv(), J, e.job) + atalho + regrasHTML(s, P) + prox;
}
function loop(now) {
  gm.raf = 0;
  const m = $('#em-mark'); if (!m || document.getElementById('p-trabalho')?.hidden || !G.S.exterior?.job) return;
  m.style.left = `${pos(now) * 100}%`; gm.raf = requestAnimationFrame(loop);
}
function startLoop() { const z = $('#em-zone'); if (!z) return; z.style.left = `${gm.z * 100}%`; z.style.width = `${gm.w * 100}%`; if (!gm.raf) gm.raf = requestAnimationFrame(loop); }
let unsaved = 0;
// o valor do acerto sobe da pista e some
function pop(v, q) {
  const t = $('#em-track'), mk = $('#em-mark'); if (!t || !mk) return;
  const p = document.createElement('span'); p.className = `em-pop is-${q}`; p.textContent = `${v >= 0 ? '+' : ''}${usd(v)}`; p.style.left = mk.style.left;
  t.append(p); setTimeout(() => p.remove(), 900);
  t.classList.remove('is-perfeito', 'is-ok', 'is-erro'); void t.offsetWidth; t.classList.add(`is-${q}`);
}
function hit() {
  const s = G.S, e = s.exterior; if (!e?.job) return;
  const q = EM.judge(pos(performance.now()), gm.z, gm.w), ev = gm.ev, cid = cidadeEv();
  let m = (1 + EM.combo(e.streak)) * (cid?.jobs.includes(e.job) ? cid.m : 1);
  if (ev) m *= q === 'erro' ? ev.miss || 1 : ev.vip ? (q === 'perfeito' ? ev.vip : 1) : ev.m || 1;
  const r = EM.work(s, q, Date.now(), m);
  if (r.err === 'rapido') return;
  if (r.err === 'cansado') { if (e.shift) pagar('turno encerrado pelo cansaço'); else say(`😮‍💨 Exausto: descanse até o cansaço baixar para ${EM.REST}%.`, true); return; }
  const J = EM.JOBS[e.job];
  pop(r.usd, q);
  if (ev && --ev.left <= 0) gm.ev = null;
  else if (!ev && (e.n || 0) > 5 && Math.random() < 0.05) { const op = IMPREVISTOS.filter(x => !x.rua || ['rua', 'neve', 'savana', 'mar'].includes(EM.pista(e.job)[1])); gm.ev = { ...op[Math.floor(Math.random() * op.length)] }; gm.ev.left = gm.ev.n; }
  { const b = $('#em-ev'); if (b) { b.hidden = !gm.ev; b.innerHTML = gm.ev ? `${gm.ev.icon} <b>${esc(gm.ev.t)}</b> · ${esc(gm.ev.d)}${gm.ev.n > 1 ? ` <small>(${gm.ev.left} acertos)</small>` : ''}` : ''; if (gm.ev && gm.ev.left === gm.ev.n) { b.classList.remove('is-new'); void b.offsetWidth; b.classList.add('is-new'); } } }
  { const c = $('#em-combo'), v = EM.combo(e.streak); if (c) { c.hidden = !v; c.textContent = `🔥 combo +${Math.round(v * 100)}%`; } }
  gm.msg = q === 'perfeito' ? `✨ ${J.item} perfeito! +${usd(r.usd)}` : q === 'ok' ? `👍 quase: +${usd(r.usd)}` : `💥 ${J.missTxt}: ${usd(r.usd)}`;
  const msg = $('#em-msg'); if (msg) { msg.textContent = gm.msg; msg.className = `em-msg is-${q}`; }
  if ($('#em-shift')) $('#em-shift').textContent = usd(e.shift);
  if ($('#em-streak')) $('#em-streak').textContent = e.streak;
  fatPaint();
  if (J.goal && $('#em-prog')) { const got = Math.min(J.goal, (e.earned[e.job] || 0) + Math.max(0, e.shift)); $('#em-prog').textContent = usd(got); $('#em-progb').style.transform = `scaleX(${(got / J.goal).toFixed(3)})`; }
  newRound(); startLoop();
  if (r.fired) return pagar('acerto final');
  if (EM.tired(e)) return pagar('turno encerrado pelo cansaço');
  if (++unsaved >= 20) { unsaved = 0; save(); }
}
function pagar(why) {
  const s = G.S, r = EM.pagar(s, FX, why); if (!r) return; unsaved = 0;
  if (r.val) note(r.txt, r.val);
  if (r.fired) { say(`📄 ${r.fired}`, true); gm.msg = r.fired; }
  else say(r.val > 0 ? `${r.txt}: o gerente pagou ${brl(r.val)}.` : `${r.txt}: nada a receber.`);
  save(); G.render();
}

// ---------- tela ----------
export function render() {
  const el = $('#p-exterior'); if (!el) return;
  syncCur();
  if (EM.abroad(G.S)) { el.innerHTML = lifeHTML(); return; }
  el.innerHTML = brHTML();
  if (Auth.account() && Date.now() - rowAt > 60000) loadRow().then(() => { if (!el.hidden) el.innerHTML = brHTML(); });
}
// aba trabalho (só lá fora): o emprego com o mini-jogo, a barra de cansaço e o mural
export function renderWork() {
  const el = $('#p-trabalho'); if (!el) return; syncCur();
  if (!EM.abroad(G.S)) { el.innerHTML = ''; return; }
  el.innerHTML = `<div class="listhead"><h2>trabalho</h2><span class="muted small">${esc(C().city)}: o turno, o cansaço e o mural de empregos.</span></div>${lifeHTML('trabalho')}`;
  fatPaint(); if (!gm.t0) newRound(); startLoop();
}
export const monthly = s => [...EM.monthly(s, FX), ...CR.monthly(s, FX)];

async function partir() {
  const s = G.S, r = await loadRow(true), P = EM.COUNTRIES[r?.pais];
  if (!EM.ready(s, r) || !P) return say('Ainda falta algum requisito para embarcar.', true);
  if (!r.isento && s.money < EM.TAXA) return say(`A taxa de saída definitiva é de ${reais(EM.TAXA)} em dinheiro na carteira.`, true);
  if (!confirm(`Última confirmação: entregar TODOS os seus bens no Brasil e embarcar para ${P.name}? Fica bloqueado no Brasil só ${reais(EM.leilao(L.netWorth(s)))}. Não tem volta.`)) return;
  const sb = Auth.sbClient();
  const { data } = await sb.rpc('emigra_embarcou', { p_pais: r.pais });
  if (data !== 'ok') return say('O consulado não confirmou o seu visto agora. Tente de novo em instantes.', true);
  const worth = L.netWorth(s);
  for (const cat of Object.keys(s.biz || {})) for (const b of Array.isArray(s.biz[cat]) ? s.biz[cat] : []) if (b?.brand) { try { await sb.rpc('release_company', { p_brand: b.brand }); } catch {} }   // as marcas voltam à venda
  if (s.mina) { try { await sb.rpc('release_gold_mine'); } catch {} }
  const n = EM.partir(s, blankState(profileOf().name), r.pais, worth);
  adopt(n); G.S.log.unshift({ m: G.S.month, txt: `Declaração de Saída Definitiva: bens leiloados, ${reais(n.brFrozen.val)} bloqueados no Banco Central do Brasil. Embarque para ${P.city}.`, val: 0, at: Date.now() });
  save(); try { await Auth.push(); } catch {}
  try { localStorage.setItem('21world.embarque', JSON.stringify({ name: profileOf().name, pais: r.pais, city: P.city, country: P.name, air: P.air, ll: P.ll, cur: P.cur, frozen: n.brFrozen.val, worth, look: G.S.avatar, at: Date.now() })); } catch {}
  location.href = 'embarque/';
}
async function pedir(kind, pais) {
  const s = G.S, P = EM.COUNTRIES[pais], fee = kind === 'pass' ? EM.PASS.price : kind === 'carta' ? EM.CARTA : P?.visa;
  if (!Auth.account()) return say('Entre com uma conta para pedir documentos.', true);
  if (!fee || s.money < fee) return say(`Você precisa de ${reais(fee || 0)} na carteira.`, true);
  if (kind === 'visto' && !confirm(`Pedir visto de residência para ${P.name}? Taxa consular de ${reais(fee)} (devolvida se o visto for negado). O consulado vai ler o seu livro-caixa.`)) return;
  const res = await ask(kind, pais || null);
  if (res === 'negada') say('🪪 Visto negado na hora: o consulado encontrou Pix ou bens passados a outra pessoa nos últimos 30 dias. A taxa consular não foi cobrada.', true);
  else if (res === 'ok') {
    s.money -= fee; note(kind === 'pass' ? 'Polícia Federal: emissão do passaporte' : kind === 'carta' ? 'cartório: taxas da carta do prefeito' : `consulado: taxa do visto para ${P.name}`, -fee); save();
    say(kind === 'pass' ? `🛂 Passaporte em emissão: pronto em ${EM.PASS.days} dias.` : kind === 'carta' ? '📜 Pedido enviado ao gabinete do prefeito.' : '🪪 Pedido de visto enviado ao consulado.');
  } else say(res === 'ja' ? 'Esse pedido já foi feito.' : res === 'carta' ? 'O consulado só recebe o pedido com a carta do prefeito assinada.' : res === 'embarcou' ? 'Você já embarcou.' : 'Não deu para enviar o pedido agora. Tente de novo.', true);
  await loadRow(true); G.render();
}
document.addEventListener('change', e => { if (e.target.id === 'em-ok') { const b = $('#em-go'); if (b) b.disabled = !e.target.checked; } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-em]'); if (!b) return;
  const a = b.dataset.em;
  if (a === 'hit') return;   // pointerdown cuida
  if (a === 'empresas') return G.goto('negocios');
  if (a === 'trabalho' || a === 'estudo') return G.goto(a);
  if (a === 'navio') { const err = EM.buyNavio(G.S); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note('Estaleiro Atlântico: navio próprio', -EM.NAVIO); confetti(80); say('🚢 Navio próprio entregue no porto de Santos.'); save(); G.render(); return; }
  if (a === 'pass' || a === 'carta') return pedir(a);
  if (a === 'visto') return pedir('visto', b.dataset.pais);
  if (a === 'partir') { b.disabled = true; return partir().finally(() => { b.disabled = false; }); }
  if (a === 'pagar') return pagar('fim do turno');
  if (a === 'job') { const err = EM.trocar(G.S, b.dataset.job, EM.muralDe(ramosDe(G.S.exterior.pais))); if (err) return say(err[0].toUpperCase() + err.slice(1), true); save(); say(`Você começou como ${EM.JOBS[b.dataset.job].name}.`); G.render(); }
});
document.addEventListener('pointerdown', e => { if (e.target.closest('[data-em="hit"]') && e.isTrusted) { e.preventDefault(); hit(); } });
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || !e.isTrusted || !EM.abroad(G.S) || document.getElementById('p-trabalho')?.hidden) return;
  if (/^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName) && !e.target.closest('[data-em="hit"]') || e.target.isContentEditable) return;
  e.preventDefault(); hit();
});
// chegada: vindo da página de embarque, a imigração carimba o passaporte
export function arrival() {
  if (!/[?&]chegada=1/.test(location.search) || !EM.abroad(G.S)) return false;
  history.replaceState(null, '', location.pathname + '#exterior');
  const P = C(), d = document.createElement('div'); d.className = 'em-arrive';
  d.innerHTML = `<div class="glass em-arrive__b">${flag(G.S.exterior.pais, 'em-flag em-flag--big')}<p class="em-stamp">ADMITIDO · ${esc(P.air)} · ${new Date().toLocaleDateString('pt-BR')}</p>
    <h2>Bem-vindo a ${esc(P.city)}</h2><p>O agente da imigração carimba o seu passaporte e aponta a saída. Você tem uma mala, ${esc(P.cur)} 0 no bolso e o endereço de um albergue.</p>
    <p class="small muted">O restaurante da esquina procura lavador de pratos. É por aí que começa. As regras de quem mora fora (Pix, dinheiro, empresas, jogos) estão no topo da tela.</p><button class="btn btn--gold" type="button">ir trabalhar</button></div>`;
  d.querySelector('button').onclick = () => { d.remove(); G.goto('trabalho'); };
  document.body.append(d); return true;
}
