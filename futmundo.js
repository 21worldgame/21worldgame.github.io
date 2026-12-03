// Futebol do mundo: a história do Brasileirão ao vivo (aposta.js) a partir da temporada AP.DYN — quem subiu, quem caiu,
// campeões das Séries A, B e C, Copa do Brasil, Libertadores, Sul-Americana e estaduais — e o valor de mercado de cada clube,
// que sobe com títulos e acesso e cai com rebaixamento. Tudo sai das sementes: igual para todos os jogadores.
import * as AP from './aposta.js';
import * as FT from './futebol.js';
import { G, $, esc, brl, int, note, say, save, confetti } from './store.js';

// estado de cada clube (para os estaduais)
const UF = { SP: ['Palmeiras', 'São Paulo', 'Corinthians', 'Santos', 'Red Bull Bragantino', 'Mirassol', 'Novorizontino', 'Ponte Preta', 'Botafogo-SP', 'São Bernardo', 'Guarani', 'Ferroviária', 'Ituano'],
  RJ: ['Flamengo', 'Botafogo', 'Fluminense', 'Vasco', 'Volta Redonda'], MG: ['Cruzeiro', 'Atlético-MG', 'América-MG', 'Athletic'], RS: ['Internacional', 'Grêmio', 'Juventude', 'Ypiranga-RS', 'Caxias'],
  BA: ['Bahia', 'Vitória'], PR: ['Athletico-PR', 'Coritiba', 'Operário-PR', 'Londrina', 'Maringá'], SC: ['Chapecoense', 'Criciúma', 'Avaí', 'Figueirense', 'Brusque', 'Barra-SC'],
  PA: ['Remo', 'Paysandu'], CE: ['Fortaleza', 'Ceará', 'Floresta'], PE: ['Sport', 'Náutico', 'Santa Cruz'], GO: ['Goiás', 'Atlético-GO', 'Vila Nova', 'Anápolis'], AL: ['CRB', 'CSA'], SE: ['Confiança', 'Itabaiana'] };
const EST = { SP: 'Paulistão', RJ: 'Carioca', MG: 'Mineiro', RS: 'Gaúcho', BA: 'Baiano', PR: 'Paranaense', SC: 'Catarinense', PA: 'Paraense', CE: 'Cearense', PE: 'Pernambucano', GO: 'Goiano', AL: 'Alagoano', SE: 'Sergipano' };
export const COMPS = { mundial: ['⭐', 'Mundial de Clubes', 0.15], A: ['🏆', 'Brasileirão Série A', 0.12], liberta: ['🌎', 'Libertadores', 0.1], copa: ['🥇', 'Copa do Brasil', 0.06], B: ['🥈', 'Série B', 0.05], sula: ['🌐', 'Sul-Americana', 0.04], C: ['🥉', 'Série C', 0.03], est: ['🏅', 'estadual', 0.02] };
const BYN = new Map(FT.CLUBS.flat().map(c => [c.n, c]));
const ufOf = n => Object.keys(UF).find(k => UF[k].includes(n));

export const nowSeason = (now = Date.now()) => AP.seasonOf(AP.slotOf(now));
export const label = s => (s >= AP.DYN ? `temporada ${s - AP.DYN + 1}` : 'pré-temporada');
// sorteio com peso pela força (mesmo em todo aparelho)
const draw = (list, w, r) => { const ws = list.map(w), tot = ws.reduce((a, b) => a + b, 0); let x = r() * tot; for (let i = 0; i < list.length; i++) if ((x -= ws[i]) <= 0) return list[i]; return list.at(-1); };

// tudo o que aconteceu numa temporada encerrada
const resCache = new Map(); let resVer = -1;
const lastSlot = s => (s + 1) * AP.ROUNDS - 1;
// força de um clube brasileiro no fim da temporada, em campo neutro: com o elenco e as táticas do dono, se tiver
const neutral = (c, s) => { const h = AP.eff(c, lastSlot(s), true), a = AP.eff(c, lastSlot(s), false), att = ((h.att ?? h.r) + (a.att ?? a.r)) / 2, def = ((h.def ?? h.r) + (a.def ?? a.r)) / 2; return { n: c.n, c: c.c, att, def, r: (att + def) / 2, own: !!(h.own || a.own) }; };
export function results(s) {
  if (s < AP.DYN || s >= nowSeason()) return null;
  if (resVer !== AP.ownersVer()) { resCache.clear(); mundCache.clear(); resVer = AP.ownersVer(); }
  if (resCache.has(s)) return resCache.get(s);
  const tb = AP.seasonTables(s), dv = AP.divsOf(s), next = AP.divsOf(s + 1), r = AP.rng(s * 733 + 11), Z = AP.UPDOWN;
  const all = dv.flat(), A = tb[0];
  const out = { s, champ: tb.map(t => t[0].n), up: [tb[1].slice(0, Z).map(x => x.n), tb[2].slice(0, Z).map(x => x.n)], down: [A.slice(-Z).map(x => x.n), tb[1].slice(-Z).map(x => x.n)],
    pos: Object.fromEntries(tb.flatMap((t, d) => t.map((x, i) => [x.n, [d, i + 1, x.pts]]))) };
  // a partir do Mundial (temporada do jogo justo): Copa do Brasil pela força com o elenco do dono e Libertadores pela campanha
  // na Série A (quem soma mais pontos tem mais chance): o dono que monta time e ganha jogo chega lá. Antes, só a força de papel.
  const m = s >= MUND_FROM;
  out.copa = draw(all, c => Math.exp(((m ? neutral(c, s).r : c.r) - 62) / 6) * [1.6, 1, 0.6][dv.findIndex(l => l.includes(c))], r).n;
  out.liberta = r() < 0.7 ? draw(A.slice(0, 8), m ? x => Math.exp((x.pts - A[0].pts) / 5) : x => Math.exp((x.r - 74) / 3.5), r).n : null;   // 30% fica com clube de fora
  out.sula = r() < 0.45 ? draw([...A.slice(8, 16), ...tb[1].slice(0, 4)], x => Math.exp((x.r - 70) / 4), r).n : null;
  out.est = Object.fromEntries(Object.keys(EST).map(k => [k, draw(UF[k].map(n => BYN.get(n)).filter(Boolean), c => Math.exp((c.r - 60) / 5), r).n]));
  void next; resCache.set(s, out); return out;
}
// títulos de um clube (desde a temporada 1)
export function titles(name, upto = nowSeason()) {
  const t = []; for (let s = AP.DYN; s < upto; s++) { const R = results(s); if (!R) continue;
    if (R.champ[0] === name) t.push(['A', s]); if (R.champ[1] === name) t.push(['B', s]); if (R.champ[2] === name) t.push(['C', s]);
    if (R.copa === name) t.push(['copa', s]); if (mundial(s)?.champ.n === name) t.push(['mundial', s]); if (R.liberta === name) t.push(['liberta', s]); if (R.sula === name) t.push(['sula', s]);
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

// ---------- Mundial de Clubes: no fim de cada temporada (desde MUND_FROM), 8 clubes em mata-mata, campo neutro ----------
// Brasil: campeão da Libertadores (ou o clube de fora que ganhou) e o campeão da Série A como país-sede (se for o mesmo, o vice).
// Fora: 2 europeus, CONCACAF, Ásia, África e Oceania, sorteados por temporada. Empate vai para os pênaltis.
export const MUND_FROM = AP.seasonOf(AP.FAIR_FROM);
const X = (n, a, b, r, conf) => ({ n, c: [a, b], r, att: r, def: r, conf });
const FOREIGN = {
  sul: [X('River Plate', '#fff', '#e30613', 81, 'Argentina'), X('Boca Juniors', '#003da5', '#f7d117', 80, 'Argentina'), X('Racing', '#5bc2e7', '#fff', 77, 'Argentina'), X('Peñarol', '#f7d117', '#111', 76, 'Uruguai'), X('Nacional', '#fff', '#0033a0', 75, 'Uruguai'), X('LDU', '#fff', '#0033a0', 75, 'Equador')],
  eur: [X('Real Madrid', '#fff', '#febe10', 88, 'Espanha'), X('Manchester City', '#6cabdd', '#fff', 88, 'Inglaterra'), X('Bayern de Munique', '#dc052d', '#fff', 86, 'Alemanha'), X('Liverpool', '#c8102e', '#fff', 86, 'Inglaterra'),
    X('Barcelona', '#a50044', '#004d98', 85, 'Espanha'), X('Paris Saint-Germain', '#004170', '#da291c', 85, 'França'), X('Inter de Milão', '#0068a8', '#111', 84, 'Itália'), X('Chelsea', '#034694', '#fff', 83, 'Inglaterra')],
  cnc: [X('Monterrey', '#0b2a6f', '#fff', 75, 'México'), X('América', '#f7d117', '#0b2a6f', 75, 'México'), X('Tigres', '#f7d117', '#0057b8', 74, 'México'), X('Seattle Sounders', '#5d9741', '#0b2a6f', 71, 'EUA')],
  asia: [X('Al-Hilal', '#0054a6', '#fff', 79, 'Arábia Saudita'), X('Al-Ahli', '#00843d', '#fff', 76, 'Arábia Saudita'), X('Urawa Reds', '#e30613', '#111', 72, 'Japão'), X('Ulsan', '#0057b8', '#f7d117', 72, 'Coreia do Sul')],
  afr: [X('Al Ahly', '#c8102e', '#fff', 77, 'Egito'), X('Mamelodi Sundowns', '#f7d117', '#00843d', 73, 'África do Sul'), X('Wydad', '#c8102e', '#fff', 71, 'Marrocos'), X('Espérance', '#c8102e', '#f7d117', 71, 'Tunísia')],
  oce: [X('Auckland City', '#0057b8', '#fff', 60, 'Nova Zelândia'), X('Wellington Phoenix', '#f7d117', '#111', 62, 'Nova Zelândia')],
};
const FBYN = new Map(Object.values(FOREIGN).flat().map(c => [c.n, c]));
export const anyClub = n => BYN.get(n) || FBYN.get(n);
// prêmio para o dono (pago uma vez, a quem já era dono antes do fim da temporada)
export const MUND_PRIZE = { part: 20e6, win: 10e6, champ: 50e6 };
const mundCache = new Map();
export function mundial(s) {
  if (s < MUND_FROM) return null;
  const R = results(s); if (!R) return null;
  if (mundCache.has(s)) return mundCache.get(s);
  const r = AP.rng(s * 4099 + 77), A = AP.seasonTables(s)[0], dv = AP.divsOf(s).flat(), br = n => neutral(dv.find(c => c.n === n), s);
  const pickF = k => FOREIGN[k][Math.floor(r() * FOREIGN[k].length)];
  const lib = R.liberta ? { ...br(R.liberta), conf: 'Brasil', how: 'campeão da Libertadores' } : { ...pickF('sul'), how: 'campeão da Libertadores' };
  const hostN = A.find(x => x.n !== R.liberta).n, host = { ...br(hostN), conf: 'Brasil', how: hostN === A[0].n ? 'campeão brasileiro (país-sede)' : 'vice brasileiro (país-sede)' };
  const e1 = pickF('eur'); let e2 = pickF('eur'); while (e2.n === e1.n) e2 = pickF('eur');
  const teams = [lib, host, { ...e1, how: 'campeão da Europa' }, { ...e2, how: 'Europa' }, { ...pickF('cnc'), how: 'CONCACAF' }, { ...pickF('asia'), how: 'Ásia' }, { ...pickF('afr'), how: 'África' }, { ...pickF('oce'), how: 'Oceania' }];
  for (let i = teams.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [teams[i], teams[j]] = [teams[j], teams[i]]; }
  const day = () => Math.exp((r() - 0.5) * 2 * 0.5), pois = l => { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= r(); } while (p > L && k < 20); return k - 1; };
  const play = (a, b) => {
    const ga = pois(1.25 * Math.exp(AP.FB * (a.att - b.def) / AP.FK) * day()), gb = pois(1.25 * Math.exp(AP.FB * (b.att - a.def) / AP.FK) * day());
    if (ga !== gb) return { a, b, ga, gb, win: ga > gb ? a : b };
    const pa = Math.min(0.65, Math.max(0.35, 0.5 + (a.r - b.r) / 100)), aw = r() < pa, k = 3 + Math.floor(r() * 3);
    return { a, b, ga, gb, pen: aw ? [k, k - 1 - Math.floor(r() * 2)] : [k - 1 - Math.floor(r() * 2), k], win: aw ? a : b };
  };
  const rounds = []; let cur = teams;
  while (cur.length > 1) { const games = []; for (let i = 0; i < cur.length; i += 2) games.push(play(cur[i], cur[i + 1])); rounds.push(games); cur = games.map(g => g.win); }
  const out = { s, teams, rounds, champ: cur[0] };
  mundCache.set(s, out); return out;
}
const wins = (M, n) => M.rounds.flat().filter(g => g.win.n === n).length;
// paga o dono: participou (e quantos jogos ganhou, e se foi campeão) num Mundial de uma temporada em que já era dono
setInterval(() => {
  const S = G.S, f = S?.fut; if (!f?.club || !AP.ownersReady()) return;
  const slot = AP.slotOf(Date.now());
  f.sinceSlot ??= slot;
  const s = nowSeason() - 1, M = mundial(s); if (!M || (f.mundPaid || []).includes(s) || f.sinceSlot > lastSlot(s)) return;
  (f.mundPaid ??= []).push(s); if (f.mundPaid.length > 20) f.mundPaid.shift();
  if (!M.teams.some(t => t.n === f.club)) return save();
  const w = wins(M, f.club), champ = M.champ.n === f.club, val = Math.round(MUND_PRIZE.part + w * MUND_PRIZE.win + (champ ? MUND_PRIZE.champ : 0));
  S.money += val; f.earned = (f.earned || 0) + val; note(`Mundial de Clubes (${label(s)}): ${champ ? 'campeão' : `${w} vitória${w === 1 ? '' : 's'}`}`, val);
  if (champ) { f.trophies = (f.trophies || 0) + 1; confetti(150); }
  say(champ ? `⭐ O ${f.club} é CAMPEÃO DO MUNDO! Prêmio de ${brl(val)}.` : `O ${f.club} jogou o Mundial de Clubes e recebeu ${brl(val)}.`);
  save(); G.render?.();
}, 5000);

// ---------- tela: tabela do mundo, campeões e ficha de cada clube ----------
let wv = 'tabela', wdiv = 0, wclub = null;
const crest = c => `<span class="crest crest--sm" style="--c1:${c?.[0] || '#444'};--c2:${c?.[1] || '#ddd'}" aria-hidden="true"></span>`;
const pctTxt = x => `${x > 0 ? '▲' : x < 0 ? '▼' : '='} ${Math.abs(Math.round(x * 100))}%`;
export function render() {
  const el = $('#ft-world'); if (!el) return;
  const s = nowSeason(), pre = s < AP.DYN, rd = AP.roundOf(AP.slotOf(Date.now())) + 1;
  const head = `<div class="fw-head"><div><h3>⚽ Futebol do mundo</h3><p class="muted small">${pre ? `Acesso, rebaixamento e títulos começam na temporada 1 (daqui a ${Math.round((AP.DYN * AP.ROUNDS - AP.slotOf(Date.now())) * 4)} min).` : `${label(s)} · rodada ${rd} de ${AP.ROUNDS} · 4 sobem e 4 caem entre as séries`}</p></div>
    <div class="subtabs" role="tablist">${[['tabela', 'tabela'], ['mundial', '⭐ mundial'], ['titulos', 'campeões'], ['valores', 'valores']].map(([k, n]) => `<button class="subtab${wv === k ? ' is-on' : ''}" data-fw="${k}">${n}</button>`).join('')}</div></div>`;
  el.innerHTML = head + (wclub ? clubHTML(wclub) : wv === 'mundial' ? mundHTML() : wv === 'titulos' ? champsHTML() : wv === 'valores' ? valuesHTML() : tableHTML());
}
function tableHTML() {
  const t = AP.standings(wdiv, Date.now()), Z = AP.UPDOWN, n = t.length;
  return `<div class="subtabs">${AP.DIVS.map((d, i) => `<button class="subtab${wdiv === i ? ' is-on' : ''}" data-fwdiv="${i}">${d}</button>`).join('')}</div>
    <table class="fw-tb"><thead><tr><th>#</th><th>clube</th><th>P</th><th>J</th><th>V</th><th>E</th><th>D</th><th>SG</th><th>últimos</th></tr></thead><tbody>${t.map((x, i) => {
      const zone = wdiv > 0 && i < Z ? 'up' : wdiv < 2 && i >= n - Z ? 'down' : wdiv === 0 && i < 6 ? 'lib' : '';
      return `<tr class="${zone ? `is-${zone}` : ''}" data-fwclub="${esc(x.n)}"><td>${i + 1}</td><td>${crest(x.c)} <b>${esc(x.n)}</b>${titles(x.n).length ? ` <small class="muted">🏆${titles(x.n).length}</small>` : ''}</td><td><b>${x.pts}</b></td><td>${x.j}</td><td>${x.v}</td><td>${x.e}</td><td>${x.d}</td><td>${x.gp - x.gc}</td><td class="fw-last">${x.last.map(r => `<i class="fw-r fw-r--${r}">${r}</i>`).join('')}</td></tr>`; }).join('')}</tbody></table>
    <p class="muted small fw-leg"><span class="fw-k is-up"></span> sobe <span class="fw-k is-lib"></span> Libertadores <span class="fw-k is-down"></span> cai · toque num clube para ver a ficha</p>`;
}
function mundHTML() {
  const s = nowSeason(), last = s - 1, M = mundial(last), left = Math.max(0, Math.round((AP.slotStart((s + 1) * AP.ROUNDS) - Date.now()) / 60000));
  const how = `<p class="muted small">No fim de cada temporada: 8 clubes em mata-mata (quartas, semi e final) em campo neutro, empate nos pênaltis. Do Brasil vão o campeão da Libertadores e o campeão da Série A (país-sede; se for o mesmo clube, vai o vice). Os da Libertadores saem da campanha na Série A: quem soma mais pontos tem mais chance. O elenco e a tática do dono jogam o Mundial. Prêmio ao dono: ${brl(MUND_PRIZE.part)} por participar, ${brl(MUND_PRIZE.win)} por vitória e ${brl(MUND_PRIZE.champ)} pelo título.</p>`;
  if (!M) return `${how}<p class="ar-empty">O primeiro Mundial de Clubes é disputado no fim de ${label(Math.max(s, MUND_FROM))} (daqui a ~${s >= MUND_FROM ? left : Math.round((AP.slotStart((MUND_FROM + 1) * AP.ROUNDS) - Date.now()) / 60000)} min).</p>`;
  const tm = t => `<span class="mw-t${BYN.has(t.n) ? ' is-br' : ''}${t.n === G.S?.fut?.club ? ' is-mine' : ''}" ${BYN.has(t.n) ? `data-fwclub="${esc(t.n)}"` : ''}>${crest(t.c)} <b>${esc(t.n)}</b> <small class="muted">${esc(t.conf)}${t.own ? ' · elenco do dono' : ''}</small></span>`;
  const game = g => `<div class="mw-g">${[[g.a, g.ga, g.pen?.[0]], [g.b, g.gb, g.pen?.[1]]].map(([t, n, p]) => `<div class="mw-row${g.win === t ? ' is-win' : ''}">${tm(t)}<strong>${n}${p != null ? ` <small>(${p})</small>` : ''}</strong></div>`).join('')}</div>`;
  const past = []; for (let k = last - 1; k >= Math.max(MUND_FROM, last - 8); k--) past.push(mundial(k));
  return `<div class="mw"><h4>⭐ Mundial de Clubes · ${label(last)}</h4><p class="mw-champ">${crest(M.champ.c)} <b>${esc(M.champ.n)}</b> campeão do mundo <small class="muted">(${esc(M.champ.how)})</small></p>
    <div class="mw-br">${M.rounds.map((g, i) => `<div class="mw-col"><h5>${['quartas de final', 'semifinal', 'final'][i]}</h5>${g.map(game).join('')}</div>`).join('')}</div>
    <h5>classificados</h5><ul class="mw-list">${M.teams.map(t => `<li>${tm(t)} <small>${esc(t.how)}</small></li>`).join('')}</ul>
    ${past.length ? `<h5>campeões anteriores</h5><ul class="mw-list">${past.map(P => `<li>${label(P.s)}: ${tm(P.champ)}</li>`).join('')}</ul>` : ''}
    <p class="muted small">Próximo Mundial no fim de ${label(s)}, daqui a ~${left} min.</p>${how}</div>`;
}
function champsHTML() {
  const s = nowSeason(), seasons = []; for (let k = s - 1; k >= Math.max(AP.DYN, s - 12); k--) seasons.push(results(k));
  if (!seasons.length) return '<p class="ar-empty">Nenhuma temporada encerrada ainda. Os primeiros campeões saem no fim da temporada 1.</p>';
  const rank = new Map(); for (const c of FT.CLUBS.flat()) { const t = titles(c.n); if (t.length) rank.set(c.n, t); }
  return `<div class="fw-champ"><table class="fw-tb"><thead><tr><th>temporada</th><th>⭐ Mundial</th><th>🏆 Série A</th><th>🌎 Libertadores</th><th>🥇 Copa do Brasil</th><th>🥈 Série B</th><th>🥉 Série C</th></tr></thead><tbody>
    ${seasons.map(R => `<tr><td>${label(R.s)}</td><td>${(M => !M ? '<span class="muted">—</span>' : `${crest(M.champ.c)} ${esc(M.champ.n)}`)(mundial(R.s))}</td>${[R.champ[0], R.liberta || '—', R.copa, R.champ[1], R.champ[2]].map(n => `<td data-fwclub="${esc(n)}">${n === '—' ? '<span class="muted">clube de fora</span>' : `${crest(BYN.get(n)?.c)} ${esc(n)}`}</td>`).join('')}</tr>`).join('')}</tbody></table>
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
