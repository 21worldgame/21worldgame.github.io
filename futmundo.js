// Futebol do mundo: a história do Brasileirão ao vivo (aposta.js) a partir da temporada AP.DYN — quem subiu, quem caiu,
// campeões das Séries A, B e C, Copa do Brasil, Libertadores, Sul-Americana e estaduais — e o valor de mercado de cada clube,
// que sobe com títulos e acesso e cai com rebaixamento. Tudo sai das sementes: igual para todos os jogadores.
import * as AP from './aposta.js';
import * as FT from './futebol.js';
import { G, $, esc, brl, int } from './store.js';

// estado de cada clube (para os estaduais)
const UF = { SP: ['Palmeiras', 'São Paulo', 'Corinthians', 'Santos', 'Red Bull Bragantino', 'Mirassol', 'Novorizontino', 'Ponte Preta', 'Botafogo-SP', 'São Bernardo', 'Guarani', 'Ferroviária', 'Ituano'],
  RJ: ['Flamengo', 'Botafogo', 'Fluminense', 'Vasco', 'Volta Redonda'], MG: ['Cruzeiro', 'Atlético-MG', 'América-MG', 'Athletic'], RS: ['Internacional', 'Grêmio', 'Juventude', 'Ypiranga-RS', 'Caxias'],
  BA: ['Bahia', 'Vitória'], PR: ['Athletico-PR', 'Coritiba', 'Operário-PR', 'Londrina', 'Maringá'], SC: ['Chapecoense', 'Criciúma', 'Avaí', 'Figueirense', 'Brusque', 'Barra-SC'],
  PA: ['Remo', 'Paysandu'], CE: ['Fortaleza', 'Ceará', 'Floresta'], PE: ['Sport', 'Náutico', 'Santa Cruz'], GO: ['Goiás', 'Atlético-GO', 'Vila Nova', 'Anápolis'], AL: ['CRB', 'CSA'], SE: ['Confiança', 'Itabaiana'] };
const EST = { SP: 'Paulistão', RJ: 'Carioca', MG: 'Mineiro', RS: 'Gaúcho', BA: 'Baiano', PR: 'Paranaense', SC: 'Catarinense', PA: 'Paraense', CE: 'Cearense', PE: 'Pernambucano', GO: 'Goiano', AL: 'Alagoano', SE: 'Sergipano' };
export const COMPS = { A: ['🏆', 'Brasileirão Série A', 0.12], liberta: ['🌎', 'Libertadores', 0.1], copa: ['🥇', 'Copa do Brasil', 0.06], B: ['🥈', 'Série B', 0.05], sula: ['🌐', 'Sul-Americana', 0.04], C: ['🥉', 'Série C', 0.03], est: ['🏅', 'estadual', 0.02] };
const BYN = new Map(FT.CLUBS.flat().map(c => [c.n, c]));
const ufOf = n => Object.keys(UF).find(k => UF[k].includes(n));

export const nowSeason = (now = Date.now()) => AP.seasonOf(AP.slotOf(now));
export const label = s => (s >= AP.DYN ? `temporada ${s - AP.DYN + 1}` : 'pré-temporada');
// sorteio com peso pela força (mesmo em todo aparelho)
const draw = (list, w, r) => { const ws = list.map(w), tot = ws.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < list.length; i++) if ((x -= ws[i]) <= 0) return list[i]; return list.at(-1); };

// tudo o que aconteceu numa temporada encerrada
const resCache = new Map();
export function results(s) {
  if (s < AP.DYN || s >= nowSeason()) return null;
  if (resCache.has(s)) return resCache.get(s);
  const tb = AP.seasonTables(s), dv = AP.divsOf(s), next = AP.divsOf(s + 1), r = AP.rng(s * 733 + 11), Z = AP.UPDOWN;
  const all = dv.flat(), A = tb[0];
  const out = { s, champ: tb.map(t => t[0].n), up: [tb[1].slice(0, Z).map(x => x.n), tb[2].slice(0, Z).map(x => x.n)], down: [A.slice(-Z).map(x => x.n), tb[1].slice(-Z).map(x => x.n)],
    pos: Object.fromEntries(tb.flatMap((t, d) => t.map((x, i) => [x.n, [d, i + 1, x.pts]]))) };
  out.copa = draw(all, c => Math.exp((c.r - 62) / 6) * [1.6, 1, 0.6][dv.findIndex(l => l.includes(c))], r).n;
  out.liberta = r() < 0.7 ? draw(A.slice(0, 8), x => Math.exp((x.r - 74) / 3.5), r).n : null;   // 30% fica com clube de fora
  out.sula = r() < 0.45 ? draw([...A.slice(8, 16), ...tb[1].slice(0, 4)], x => Math.exp((x.r - 70) / 4), r).n : null;
  out.est = Object.fromEntries(Object.keys(EST).map(k => [k, draw(UF[k].map(n => BYN.get(n)).filter(Boolean), c => Math.exp((c.r - 60) / 5), r).n]));
  void next; resCache.set(s, out); return out;
}
// títulos de um clube (desde a temporada 1)
export function titles(name, upto = nowSeason()) {
  const t = []; for (let s = AP.DYN; s < upto; s++) { const R = results(s); if (!R) continue;
    if (R.champ[0] === name) t.push(['A', s]); if (R.champ[1] === name) t.push(['B', s]); if (R.champ[2] === name) t.push(['C', s]);
    if (R.copa === name) t.push(['copa', s]); if (R.liberta === name) t.push(['liberta', s]); if (R.sula === name) t.push(['sula', s]);
    const uf = ufOf(name); if (uf && R.est[uf] === name) t.push(['est', s, EST[uf]]); }
  return t;
}
export const divNow = name => AP.divsOf(nowSeason()).findIndex(l => l.some(c => c.n === name));
// valor de mercado: divisão de agora, tamanho do clube nela, títulos recentes (últimas 8 temporadas) e a última campanha
export function value(name, s = nowSeason()) {
  const c = BYN.get(name); if (!c) return FT.PRICE[2];
  const dv = AP.divsOf(s), d = dv.findIndex(l => l.some(x => x.n === name)), avg = dv[d].reduce((t, x) => t + x.r, 0) / dv[d].length;
  let m = FT.PRICE[d] * 1.07 ** (c.r - avg);
  const tit = titles(name, s).filter(([, ss]) => ss >= s - 8).reduce((t, [k]) => t + COMPS[k][2], 0); m *= Math.min(1.7, 1 + tit);
  const R = results(s - 1);
  if (R) { const [pd, pp] = R.pos[name] || []; if (pd > d) m *= 1.08; else if (pd < d) m *= 0.92; else if (pp <= 4) m *= 1.06; else if (pp <= 10) m *= 1.02; else if (pp > 16) m *= 0.96; }
  return Math.round(m / 1000) * 1000;
}
export const trend = name => { const s = nowSeason(); if (s <= AP.DYN) return 0; const a = value(name, s - 1), b = value(name, s); return a ? (b - a) / a : 0; };
// o jogo usa o valor e a divisão do mundo para comprar clube, revender e patrocinar
FT.setHooks({ price: value, div: name => { const d = divNow(name); return d < 0 ? undefined : d; } });

// ---------- tela: tabela do mundo, campeões e ficha de cada clube ----------
let wv = 'tabela', wdiv = 0, wclub = null;
const crest = c => `<span class="crest crest--sm" style="--c1:${c?.[0] || '#444'};--c2:${c?.[1] || '#ddd'}" aria-hidden="true"></span>`;
const pctTxt = x => `${x > 0 ? '▲' : x < 0 ? '▼' : '='} ${Math.abs(Math.round(x * 100))}%`;
export function render() {
  const el = $('#ft-world'); if (!el) return;
  const s = nowSeason(), pre = s < AP.DYN, rd = AP.roundOf(AP.slotOf(Date.now())) + 1;
  const head = `<div class="fw-head"><div><h3>⚽ Futebol do mundo</h3><p class="muted small">${pre ? `Acesso, rebaixamento e títulos começam na temporada 1 (daqui a ${Math.round((AP.DYN * AP.ROUNDS - AP.slotOf(Date.now())) * 4)} min).` : `${label(s)} · rodada ${rd} de ${AP.ROUNDS} · 4 sobem e 4 caem entre as séries`}</p></div>
    <div class="subtabs" role="tablist">${[['tabela', 'tabela'], ['titulos', 'campeões'], ['valores', 'valores']].map(([k, n]) => `<button class="subtab${wv === k ? ' is-on' : ''}" data-fw="${k}">${n}</button>`).join('')}</div></div>`;
  el.innerHTML = head + (wclub ? clubHTML(wclub) : wv === 'titulos' ? champsHTML() : wv === 'valores' ? valuesHTML() : tableHTML());
}
function tableHTML() {
  const t = AP.standings(wdiv, Date.now()), Z = AP.UPDOWN, n = t.length;
  return `<div class="subtabs">${AP.DIVS.map((d, i) => `<button class="subtab${wdiv === i ? ' is-on' : ''}" data-fwdiv="${i}">${d}</button>`).join('')}</div>
    <table class="fw-tb"><thead><tr><th>#</th><th>clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>últimos</th></tr></thead><tbody>${t.map((x, i) => {
      const zone = wdiv > 0 && i < Z ? 'up' : wdiv < 2 && i >= n - Z ? 'down' : wdiv === 0 && i < 6 ? 'lib' : '';
      return `<tr class="${zone ? `is-${zone}` : ''}" data-fwclub="${esc(x.n)}"><td>${i + 1}</td><td>${crest(x.c)} <b>${esc(x.n)}</b>${titles(x.n).length ? ` <small class="muted">🏆${titles(x.n).length}</small>` : ''}</td><td><b>${x.pts}</b></td><td>${x.j}</td><td>${x.v}</td><td>${x.e}</td><td>${x.d}</td><td>${x.gp - x.gc}</td><td class="fw-last">${x.last.map(r => `<i class="fw-r fw-r--${r}">${r}</i>`).join('')}</td></tr>`; }).join('')}</tbody></table>
    <p class="muted small fw-leg"><span class="fw-k is-up"></span> sobe <span class="fw-k is-lib"></span> Libertadores <span class="fw-k is-down"></span> cai · toque num clube para ver a ficha</p>`;
}
function champsHTML() {
  const s = nowSeason(), seasons = []; for (let k = s - 1; k >= Math.max(AP.DYN, s - 12); k--) seasons.push(results(k));
  if (!seasons.length) return '<p class="ar-empty">Nenhuma temporada encerrada ainda. Os primeiros campeões saem no fim da temporada 1.</p>';
  const rank = new Map(); for (const c of FT.CLUBS.flat()) { const t = titles(c.n); if (t.length) rank.set(c.n, t); }
  return `<div class="fw-champ"><table class="fw-tb"><thead><tr><th>temporada</th><th>🏆 Série A</th><th>🌎 Libertadores</th><th>🥇 Copa do Brasil</th><th>🥈 Série B</th><th>🥉 Série C</th></tr></thead><tbody>
    ${seasons.map(R => `<tr><td>${label(R.s)}</td>${[R.champ[0], R.liberta || '—', R.copa, R.champ[1], R.champ[2]].map(n => `<td data-fwclub="${esc(n)}">${n === '—' ? '<span class="muted">clube de fora</span>' : `${crest(BYN.get(n)?.c)} ${esc(n)}`}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <h4>maiores campeões</h4><ol class="fw-rank">${[...rank].sort((a, b) => b[1].reduce((t, [k]) => t + COMPS[k][2], 0) - a[1].reduce((t, [k]) => t + COMPS[k][2], 0)).slice(0, 12).map(([n, t]) => `<li data-fwclub="${esc(n)}">${crest(BYN.get(n)?.c)} <b>${esc(n)}</b> <span>${Object.entries(t.reduce((o, [k]) => (o[k] = (o[k] || 0) + 1, o), {})).map(([k, q]) => `${COMPS[k][0]}${q}`).join(' ')}</span></li>`).join('')}</ol></div>`;
}
function valuesHTML() {
  const s = nowSeason(), rows = AP.divsOf(s).flatMap((l, d) => l.map(c => ({ c, d, v: value(c.n), t: trend(c.n) }))).sort((a, b) => b.v - a.v);
  return `<table class="fw-tb"><thead><tr><th>#</th><th>clube</th><th>série</th><th>valor de mercado</th><th>na temporada</th></tr></thead><tbody>${rows.map((x, i) => `<tr data-fwclub="${esc(x.c.n)}"><td>${i + 1}</td><td>${crest(x.c.c)} <b>${esc(x.c.n)}</b></td><td>${'ABC'[x.d]}</td><td><b>${brl(x.v)}</b></td><td class="${x.t > 0 ? 'good' : x.t < 0 ? 'bad' : 'muted'}">${pctTxt(x.t)}</td></tr>`).join('')}</tbody></table>
    <p class="muted small">O valor sobe com títulos (Série A e Libertadores pesam mais), com o acesso e com boa campanha; cai com o rebaixamento e com campanha ruim. É o preço para assumir o clube e a base da revenda.</p>`;
}
function clubHTML(n) {
  const c = BYN.get(n), s = nowSeason(), d = divNow(n), t = titles(n), hist = [];
  for (let k = s - 1; k >= Math.max(AP.DYN, s - 10); k--) { const R = results(k), p = R?.pos[n]; if (p) hist.push({ s: k, d: p[0], pos: p[1], pts: p[2], up: R.up.flat().includes(n), down: R.down.flat().includes(n), champ: R.champ[p[0]] === n }); }
  const cur = AP.standings(d, Date.now()), pos = cur.findIndex(x => x.n === n) + 1, me = cur[pos - 1];
  const by = t.reduce((o, [k]) => (o[k] = (o[k] || 0) + 1, o), {});
  return `<div class="fw-club" style="--c1:${c.c[0]};--c2:${c.c[1]}">
    <button class="btn btn--glass btn--sm" data-fwclub="">← voltar</button>
    <header><span class="crest crest--lg" style="--c1:${c.c[0]};--c2:${c.c[1]}"></span><div><h3>${esc(n)}</h3><p class="muted small">${AP.DIVS[d]} · ${ufOf(n) ? EST[ufOf(n)] : ''} · força ${c.r}</p></div>
      <div class="fw-val"><small>valor de mercado</small><b>${brl(value(n))}</b><span class="${trend(n) > 0 ? 'good' : trend(n) < 0 ? 'bad' : 'muted'}">${pctTxt(trend(n))} na temporada</span></div></header>
    <div class="fw-tiles"><span><b>${pos}º</b><small>agora na ${AP.DIVS[d]}</small></span><span><b>${me?.pts ?? 0} pts</b><small>${me ? `${me.v}V ${me.e}E ${me.d}D` : ''}</small></span><span><b>${t.length}</b><small>títulos</small></span><span><b>${hist.filter(h => h.up).length}↑ ${hist.filter(h => h.down).length}↓</b><small>acessos e quedas</small></span></div>
    <h4>sala de troféus</h4>${t.length ? `<div class="fw-troph">${Object.entries(by).map(([k, q]) => `<span><i>${COMPS[k][0]}</i><b>${q}×</b><small>${k === 'est' ? EST[ufOf(n)] : COMPS[k][1]}</small></span>`).join('')}</div>` : '<p class="muted small">Nenhum título ainda.</p>'}
    <h4>campanhas</h4>${hist.length ? `<ol class="fw-hist">${hist.map(h => `<li><span>${label(h.s)}</span><b>${h.pos}º na ${AP.DIVS[h.d]}</b><small>${h.pts} pts</small>${h.champ ? '<em class="good">🏆 campeão</em>' : h.up ? '<em class="good">▲ subiu</em>' : h.down ? '<em class="bad">▼ caiu</em>' : ''}</li>`).join('')}</ol>` : '<p class="muted small">A primeira campanha fecha no fim desta temporada.</p>'}
  </div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-fw],[data-fwdiv],[data-fwclub]'); if (!b || !b.closest('#ft-world')) return;
  if (b.dataset.fw) { wv = b.dataset.fw; wclub = null; }
  else if (b.dataset.fwdiv) wdiv = +b.dataset.fwdiv;
  else if ('fwclub' in b.dataset) { const n = b.dataset.fwclub; wclub = n && BYN.has(n) ? n : null; }
  render(); if (wclub) $('#ft-world')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
