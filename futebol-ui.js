// Tela do futebol: escolher clube real, elenco, escalação, mercado com negociação, propostas, estádio, tabela e jogo ao vivo.
import * as FT from './futebol.js';
import { G, $, esc, brl, int, say, save, note, award, confetti, ms, every } from './store.js';
import * as Live from './live.js';
import * as sfx from './sfx.js';
import { openDeal } from './deal-ui.js';
import * as FM from './futmundo.js';
import * as AP from './aposta.js';
import * as Auth from './auth.js';

let view = 'jogo', playing = false, pickDiv = 2, side = null, mkMode = 'lista', mkClub = null;   // side: tática em edição (null = a do próximo jogo)
const POS_SHORT = { GOL: 'GOL', ZAG: 'ZAG', LAT: 'LAT', VOL: 'VOL', MEI: 'MEI', ATA: 'ATA' };
const f = () => G.S.fut;
const crest = (c, size = 'md') => `<span class="crest crest--${size}" style="--c1:${c?.[0] || '#444'};--c2:${c?.[1] || '#ddd'}" aria-hidden="true"></span>`;
const colorsOf = name => FT.club(name)?.c;

export function render() {
  FM.render();
  const has = !!f()?.club;
  $('#ft-found').hidden = has; $('#ft-club').hidden = !has;
  if (!has) return renderPick();
  const c = f(), st = FT.standings(c.league), me = st.findIndex(t => t.user) + 1, lg = c.league;
  const str = FT.strength(c.squad, c.formation, c.style, c.morale || 0, c.xi);
  $('#ft-name').innerHTML = `${crest(c.colors || colorsOf(c.club), 'lg')}${esc(c.club)}`;
  $('#ft-sub').textContent = `${FT.DIVS[c.div]}, temporada ${c.season}, rodada ${Math.min(lg.round + 1, lg.fixtures.length)} de ${lg.fixtures.length}, ${me}º lugar`;
  const mor = c.morale || 0;
  $('#ft-kpis').innerHTML = [['força do time', Math.round(str.ovr)], ['ataque', Math.round(str.att)], ['defesa', Math.round(str.def)], ['moral', mor > 0 ? `+${mor} em alta` : mor < 0 ? `${mor} em baixa` : 'normal'],
    ['folha mensal', brl(FT.payroll(c))], ['estádio', `nível ${c.stadium || 1}`], ['ganho no clube', brl(c.earned)], ['títulos', c.trophies]]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  const offers = (c.offers || []).length;
  document.querySelectorAll('[data-ftv]').forEach(b => { b.classList.toggle('is-on', b.dataset.ftv === view); if (b.dataset.ftv === 'propostas') b.dataset.badge = offers || ''; });
  document.querySelectorAll('[data-ftpanel]').forEach(p => { p.hidden = p.dataset.ftpanel !== view; });
  ({ jogo: renderNext, elenco: renderSquad, tabela: renderTable, mercado: renderMarket, propostas: renderOffers })[view]?.();
}
export function setView(v) { view = v; render(); }
export function setPickDiv(d) { pickDiv = Number(d); renderPick(); }

function renderPick() {
  document.querySelectorAll('[data-ftdiv]').forEach(b => b.classList.toggle('is-on', Number(b.dataset.ftdiv) === pickDiv));
  $('#ft-clubs').innerHTML = AP.divsOf(FM.nowSeason())[pickDiv].map(c => {
    const price = FT.clubPrice(c.n), ok = G.S.money >= price, tr = FM.trend(c.n), tt = FM.titles(c.n).length;
    return `<button class="clubcard glass${ok ? '' : ' is-locked'}" data-act="ft-take" data-id="${esc(c.n)}" style="--c1:${c.c[0]};--c2:${c.c[1]}">
      ${crest(c.c)}<span class="clubcard__name">${esc(c.n)}</span><span class="clubcard__r">força ${c.r}${tt ? ` · 🏆${tt}` : ''}</span><b>${brl(price)}</b>${tr ? `<small class="${tr > 0 ? 'good' : 'bad'}">${tr > 0 ? '▲' : '▼'} ${Math.abs(Math.round(tr * 100))}% na temporada</small>` : ''}</button>`;
  }).join('');
}

function renderNext() {
  const c = f(), lg = c.league;
  const done = lg.round >= lg.fixtures.length;
  $('#ft-next').innerHTML = done
    ? `<p class="big-line">Temporada encerrada.</p><button class="btn btn--gold btn--lg" data-act="ft-season">fechar a temporada e receber o prêmio</button>`
    : (() => {
      const [h, a] = lg.fixtures[lg.round].find(g => g.includes('user'));
      const t = id => lg.teams.find(x => x.id === id);
      const col = id => (id === 'user' ? c.colors || colorsOf(c.club) : t(id).colors);
      const out = c.squad.filter(p => p.inj || p.sus);
      return `<div class="fx"><span>${crest(col(h))}${esc(t(h).name)}</span><b>x</b><span>${crest(col(a))}${esc(t(a).name)}</span></div>
        <p class="muted small">${h === 'user' ? 'Jogo em casa: a bilheteria entra para você.' : 'Jogo fora de casa.'}${out.length ? ` Desfalques: ${out.map(p => `${esc(p.name)} (${p.sus ? 'suspenso' : 'lesionado'})`).join(', ')}.` : ''}</p>
        ${tacticsHTML(c, h === 'user')}
        <p class="muted small">Jogos restantes neste mês do mundo: ${FT.roundsLeft(G.S)} de ${FT.ROUNDS_PER_MONTH}.</p>
        <div class="row"><button class="btn btn--gold btn--lg" data-act="ft-play" ${playing || !FT.roundsLeft(G.S) ? 'disabled' : ''}>assistir ao jogo</button>
          <button class="btn btn--glass" data-act="ft-quick" ${playing || !FT.roundsLeft(G.S) ? 'disabled' : ''}>simular rápido</button></div>
        <div class="ft-stadium"><div><b>🏟️ ${esc(FT.stadName(c))}</b> <button class="btn btn--glass btn--sm" data-act="ft-stadname">dar nome</button><br><span>nível ${c.stadium || 1} de ${FT.STADIUM_MAX} · ${int(FT.CAPACITY[c.stadium || 1])} lugares · cada nível aumenta a bilheteria em 20%</span>
          ${c.gate ? `<br><span class="muted small">último jogo em casa: ${int(c.gate.pub)} torcedores (${Math.round(c.gate.pub / c.gate.cap * 100)}% de ocupação) contra ${esc(c.gate.opp)}, renda de <b class="good">${brl(c.gate.val)}</b> · na temporada: ${brl(c.gate.tot || 0)} em ${c.gate.n || 0} jogos · recorde de público ${int(c.gate.best || 0)}</span>` : ''}</div>
          ${(c.stadium || 1) < FT.STADIUM_MAX ? `<button class="btn btn--glass btn--sm" data-act="ft-stadium">ampliar por ${brl(FT.stadiumCost(c))}</button>` : ''}</div>`;
    })();
  $('#ft-pitch').innerHTML = pitch(c, editHome());
  $('#ft-last').innerHTML = lg.results?.length ? `<h3>resultados da última rodada</h3><ul class="ft-res">${lg.results.map(g => `<li class="${g.h === 'user' || g.a === 'user' ? 'is-mine' : ''}"><span>${esc(g.hn)}</span><b>${g.hg} x ${g.ag}</b><span>${esc(g.an)}</span></li>`).join('')}</ul>` : '';
}

// tática em edição: a escolhida no botão, senão a do próximo jogo
function nextHome() { const lg = f().league, g = lg.fixtures[lg.round]?.find(x => x.includes('user')); return g ? g[0] === 'user' : true; }
const editHome = () => (side ? side === 'home' : nextHome());
const styleName = x => (x === 'contra' ? 'contra-ataque' : x);
function tacticsHTML(c, homeNext) {
  const home = editHome(), t = FT.tac(c, home), custom = !FT.FORMATIONS[t.formation];
  const other = FT.tac(c, !home), str = FT.strength(c.squad, t.formation, t.style, 0, t.xi, home);
  return `<div class="ft-tac"><div class="subtabs" role="group" aria-label="tática">${[['home', 'em casa'], ['away', 'fora de casa']].map(([k, n]) => `<button class="subtab${(k === 'home') === home ? ' is-on' : ''}" data-act="ft-side" data-id="${k}">${n}${(k === 'home') === homeNext ? ' <small>próximo jogo</small>' : ''}</button>`).join('')}</div>
    <div class="row"><label class="field"><span>formação</span><select class="input" id="ft-form">${Object.keys(FT.FORMATIONS).map(x => `<option ${x === t.formation ? 'selected' : ''}>${x}</option>`).join('')}${custom ? `<option selected>${esc(t.formation)}</option>` : ''}<option value="__mine">montar a minha…</option></select></label>
      <label class="field"><span>estilo</span><select class="input" id="ft-style">${Object.keys(FT.STYLES).map(x => `<option value="${x}" ${x === t.style ? 'selected' : ''}>${styleName(x)}</option>`).join('')}</select></label></div>
    <p class="muted small">${home ? 'Em casa' : 'Fora de casa'}: ataque <b>${Math.round(str.att)}</b>, defesa <b>${Math.round(str.def)}</b>. ${home ? 'Fora' : 'Em casa'} o time joga no ${esc(other.formation)} ${styleName(other.style)}. O time usa sozinho a tática certa em cada jogo, aqui e no Brasileirão ao vivo, mesmo com você fora do jogo.${t.style === 'contra' && home ? ' <span class="bad">Contra-ataque em casa rende menos: o mandante precisa propor o jogo.</span>' : ''}</p>
    <p class="muted small">${liveTxt()}</p></div>`;
}
function liveTxt() {
  const p = G.S.ftPub, now = Live.now ? Live.now() : Date.now();
  if (!Auth.account()) return 'Entre na sua conta para o seu elenco jogar o Brasileirão ao vivo.';
  if (!p || p.club !== f().club) return 'Brasileirão ao vivo: enviando o seu elenco e a tática…';
  const rd = AP.roundOf(p.slot) + 1, ok = AP.slotOf(now) >= p.slot;
  return `Brasileirão ao vivo: ${p.sig === pubSig(f()) ? '' : 'mudança sendo enviada; '}${ok ? 'o seu elenco e a sua tática já estão jogando' : `a tática nova vale a partir da rodada ${rd} (antes das apostas abrirem)`}.`;
}
function pitch(c, home) {
  const t = FT.tac(c, home), l = FT.lineup(c.squad, t.formation, t.xi), col = c.colors || colorsOf(c.club) || ['#c8102e', '#fff'], ln = FT.lines(t.formation);
  const btn = (sec, i, x, y) => { const p = l[sec][i], pos = p ? p.pos : { gk: 'GOL', def: 'ZAG', mid: 'MEI', att: 'ATA' }[sec];
    return `<button class="ply ply--${pos}${p ? '' : ' is-empty'}${p?.off ? ' is-off' : ''}${t.xi?.[sec + i] ? ' is-fixed' : ''}" type="button" data-act="ft-slot" data-id="${sec}${i}" style="left:${x}%;top:${y}%;--c1:${col[0]};--c2:${col[1]}" title="${p ? `${esc(p.name)}, ${FT.POS[p.pos]}` : 'vaga'}: trocar">
    <i>${POS_SHORT[pos]}</i><b>${p ? Math.round(p.ovr) : '?'}</b><small>${p ? esc(p.name.split(' ')[0]) : 'vazio'}</small></button>`; };
  const row = (sec, from, n, y) => Array.from({ length: n }, (_, k) => btn(sec, from + k, ((k + 1) / (n + 1)) * 100, y)).join('');
  const mids = ln.slice(1, -1); let off = 0;
  const midRows = mids.map((n, k) => { const y = 64 - (k + 0.5) * (36 / mids.length), h = row('mid', off, n, y); off += n; return h; }).join('');
  return `<div class="pitch${mids.length > 2 ? ' pitch--dense' : ''}">${row('att', 0, ln.at(-1), 13)}${midRows}${row('def', 0, ln[0], 76)}${row('gk', 0, 1, 92)}</div>
    <p class="muted small ft-pitch-tip">${home ? 'Escalação em casa' : 'Escalação fora de casa'} (${esc(t.formation)}). Toque num jogador para trocar. Fora da posição ele rende 85%. ${t.xi && Object.keys(t.xi).length ? '<button class="btn btn--glass btn--sm" data-act="ft-auto">escalação automática</button>' : ''}</p>`;
}
export function setSide(k) { side = k === 'away' ? 'away' : 'home'; render(); }
function onTactic(e) {
  const id = e.target?.id; if (id !== 'ft-form' && id !== 'ft-style' || !f()?.club) return;
  let v = e.target.value;
  if (id === 'ft-form' && v === '__mine') {
    v = prompt('Monte a formação, da defesa para o ataque (soma 10, o goleiro já está). Ex.: 4-2-3-1, 3-4-1-2, 4-1-2-1-2', FT.tac(f(), editHome()).formation);
    if (v == null) return render();
  }
  const err = id === 'ft-form' ? FT.setTactic(f(), editHome(), v, null) : FT.setTactic(f(), editHome(), null, v);
  if (err) { say(err[0].toUpperCase() + err.slice(1), true); return render(); }
  save(); render(); publish();
}
document.addEventListener('change', onTactic);
let pickSlot = null;
export function openSlot(slot) {
  const c = f(), sec = slot.replace(/\d+$/, ''), t = FT.tac(c, editHome()), cur = FT.lineup(c.squad, t.formation, t.xi);
  const inXI = new Set([...cur.gk, ...cur.def, ...cur.mid, ...cur.att].filter(Boolean).map(p => p.id));
  const fit = p => ({ gk: ['GOL'], def: ['ZAG', 'LAT'], mid: ['VOL', 'MEI'], att: ['ATA'] }[sec].includes(p.pos));
  pickSlot = slot;
  $('#sl-title').textContent = `escolher ${FT.SECTOR_LABEL[sec]}`;
  $('#sl-list').innerHTML = [...c.squad].sort((a, b) => fit(b) - fit(a) || b.ovr - a.ovr).map(p => {
    const outp = p.inj || p.sus;
    return `<li><button class="sl-p${fit(p) ? '' : ' is-off'}" data-act="ft-pick" data-id="${p.id}" ${outp ? 'disabled' : ''}>
      <span class="posb posb--${p.pos}">${p.pos}</span><span>${esc(p.name)}${inXI.has(p.id) ? ' <small class="muted">(titular)</small>' : ''}${outp ? ` <small class="bad">${p.sus ? 'suspenso' : 'lesionado'}</small>` : ''}</span>
      <b>${fit(p) ? p.ovr : Math.round(p.ovr * 0.85)}</b></button></li>`;
  }).join('');
  $('#dlg-slot').showModal();
}
export function pick(id) {
  const err = FT.setSlot(f(), pickSlot, id, editHome());
  if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  $('#dlg-slot').close(); save(); render(); publish();
}
export function autoXI() { const c = f(); if (editHome()) c.xi = {}; else if (c.away) c.away.xi = {}; save(); render(); publish(); say('Escalação automática: os melhores de cada posição.'); }
function renderSquad() {
  const c = f(), order = Object.keys(FT.POS);
  $('#ft-squad').innerHTML = [...c.squad].sort((a, b) => order.indexOf(a.pos) - order.indexOf(b.pos) || b.ovr - a.ovr).map(p => `<tr>
    <td><span class="posb posb--${p.pos}">${p.pos}</span></td><td>${esc(p.name)}${p.trait ? ` <span class="muted small">${esc(p.trait)}</span>` : ''}${p.inj ? ' <span class="tag tag--red">lesionado</span>' : ''}${p.sus ? ' <span class="tag tag--red">suspenso</span>' : ''}</td><td class="num">${p.age}</td>
    <td class="num"><strong>${p.ovr}</strong></td><td class="num">${p.pot}</td><td class="num">${brl(FT.salary(p.ovr))}</td><td class="num">${brl(FT.value(p))}</td>
    <td class="acts">${trainBtn(p)}${FT.lockedPlayer(G.S, p) ? `<span class="tag" title="${esc(FT.lockMsg(G.S))}">contrato: ${FT.contractLeft(G.S)} m</span>` : `<button class="btn btn--glass btn--sm" data-act="ft-sell" data-id="${p.id}">vender ${brl(Math.round(FT.value(p) * 0.8))}</button>`}</td></tr>`).join('');
}
function trainBtn(p) {
  if (p.ovr >= p.pot) return '<span class="tag" title="já chegou no potencial">no teto</span> ';
  if (p.tr === (G.S.month || 1)) return '<span class="tag">treinou no mês</span> ';
  return `<button class="btn btn--glass btn--sm" data-act="ft-train" data-id="${p.id}" title="${Math.round(FT.trainChance(p) * 100)}% de chance de +1 na nota; 1 treino por mês do mundo"${p.inj ? ' disabled' : ''}>treinar ${brl(FT.trainCost(p))}</button> `;
}
export function train(id) {
  const p = f().squad.find(x => x.id === id), r = FT.train(G.S, id);
  if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
  note(`treino de ${p.name}`, -r.cost);
  say(r.up ? `${p.name} evoluiu: nota ${p.ovr}.` : r.hurt ? `${p.name} sentiu no treino puxado e está lesionado por 1 rodada.` : `${p.name} treinou, mas não evoluiu desta vez.`, !r.up);
  if (r.up) sfx.play('stack', 0.4);
  save(); G.render(); publish();
}
function renderTable() {
  const lg = f().league, st = FT.standings(lg), z = FT.zone(lg), n = st.length;
  $('#ft-table').innerHTML = st.map((t, i) => `<tr class="${t.user ? 'is-mine' : ''} ${i < z ? 'is-up' : i >= n - z ? 'is-down' : ''}"><td class="num">${i + 1}</td><td>${crest(t.user ? f().colors || colorsOf(f().club) : t.colors, 'sm')}${esc(t.name)}</td>
    <td class="num">${t.p}</td><td class="num">${t.w}</td><td class="num">${t.d}</td><td class="num">${t.l}</td><td class="num">${t.gf}:${t.ga}</td><td class="num"><strong>${t.pts}</strong></td></tr>`).join('');
  $('#ft-hist').innerHTML = f().history.length ? f().history.map(h => `<li>Temporada ${h.season}, ${FT.DIVS[h.div]}: ${h.pos}º lugar, ${h.pts} pontos, prêmio ${brl(h.prize)}</li>`).join('') : '<li class="muted">Primeira temporada.</li>';
}
function renderMarket() {
  const season = FM.nowSeason(), all = AP.divsOf(season);
  $('#ft-mkhead').innerHTML = `<div class="subtabs" role="group" aria-label="mercado"><button class="subtab${mkMode === 'lista' ? ' is-on' : ''}" data-act="ft-mk" data-id="lista">à venda</button><button class="subtab${mkMode === 'clubes' ? ' is-on' : ''}" data-act="ft-mk" data-id="clubes">qualquer clube</button></div>
    ${mkMode === 'clubes' ? `<label class="field"><span>clube</span><select class="input" id="ft-mkclub"><option value="">escolha o clube</option>${all.map((l, d) => `<optgroup label="${AP.DIVS[d]}">${l.filter(x => x.n !== f().club).map(x => `<option ${x.n === mkClub ? 'selected' : ''}>${esc(x.n)}</option>`).join('')}</optgroup>`).join('')}</select></label>
      <p class="muted small">Faça proposta por qualquer jogador de qualquer clube. O clube não quer vender: titular custa 40% acima do valor de mercado, reserva 15%. Negocie, mas oferta baixa demais faz o clube desistir.</p>` : '<p class="muted small">Jogadores que os clubes colocaram à venda. O mercado renova a cada temporada.</p>'}`;
  if (mkMode === 'clubes') {
    const sq = mkClub ? FT.clubSquad(mkClub, season, f()) : [], order = Object.keys(FT.POS);
    $('#ft-market').innerHTML = mkClub ? sq.sort((a, b) => order.indexOf(a.pos) - order.indexOf(b.pos) || b.ovr - a.ovr).map(p => `<tr><td><span class="posb posb--${p.pos}">${p.pos}</span></td><td>${esc(p.name)} <span class="muted small">${p.starter ? 'titular' : 'reserva'}${p.trait ? `, ${esc(p.trait)}` : ''}</span></td><td class="num">${p.age}</td>
      <td class="num"><strong>${p.ovr}</strong></td><td class="num">${p.pot}</td><td class="num">${brl(FT.salary(p.ovr))}</td>
      <td class="acts"><button class="btn btn--gold btn--sm" data-act="ft-poach" data-id="${p.id}">fazer proposta (${brl(p.price)})</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">Esse clube não tem mais ninguém para vender.</td></tr>'
      : '<tr><td colspan="7" class="muted">Escolha um clube para ver o elenco.</td></tr>';
    return;
  }
  $('#ft-market').innerHTML = f().market.map(p => `<tr><td><span class="posb posb--${p.pos}">${p.pos}</span></td><td>${esc(p.name)} <span class="muted small">${esc(p.club || '')}${p.trait ? `, ${esc(p.trait)}` : ''}</span></td><td class="num">${p.age}</td>
    <td class="num"><strong>${p.ovr}</strong></td><td class="num">${p.pot}</td><td class="num">${brl(FT.salary(p.ovr))}</td>
    <td class="acts"><button class="btn btn--glass btn--sm" data-act="ft-haggle" data-id="${p.id}">negociar</button><button class="btn btn--gold btn--sm" data-act="ft-buy" data-id="${p.id}">pagar ${brl(p.price)}</button></td></tr>`).join('') || '<tr><td colspan="7" class="muted">Mercado vazio até a próxima temporada.</td></tr>';
}
function renderOffers() {
  const c = f(), os = c.offers || [];
  $('#ft-offers').innerHTML = os.length ? os.map(o => {
    const p = c.squad.find(x => x.id === o.pid);
    return `<article class="glass offer"><div>${crest(colorsOf(o.club))}<strong>${esc(o.club)}</strong> quer <strong>${esc(o.name)}</strong>${p ? ` (${p.pos}, nota ${p.ovr})` : ''}</div>
      <p>Oferta: <b class="good">${brl(o.amount)}</b> <span class="muted small">valor de mercado ${p ? brl(FT.value(p)) : '?'}. Vale até a rodada ${o.until}.</span></p>
      <div class="row"><button class="btn btn--gold btn--sm" data-act="ft-offer-yes" data-id="${o.id}">aceitar</button><button class="btn btn--glass btn--sm" data-act="ft-offer-no" data-id="${o.id}">recusar</button></div></article>`;
  }).join('') : '<p class="empty glass">Nenhuma proposta agora. Clubes fazem ofertas pelos seus melhores jogadores durante a temporada. Para negociar com outros jogadores, use a aba inventário (troca ao vivo).</p>';
}

export function take(name) {
  const err = FT.takeClub(G.S, name);
  if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  note(`assumiu o ${name}`, -FT.clubPrice(name));
  note(`patrocínio da temporada`, FT.sponsorOf(G.S.fut));
  award('ftFound'); confetti(80); sfx.play('stack', 0.7);
  say(`Você é o novo presidente do ${name}! O patrocínio de ${brl(FT.sponsorOf(G.S.fut))} já entrou. Contrato de ${FT.CONTRACT} meses: o clube e o elenco só podem ser vendidos depois disso.`);
  view = 'jogo';
}
export function buy(id, price) {
  const p = f().market.find(x => x.id === id); if (!p) return;
  const err = FT.buy(G.S, id, price);
  if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  note(`contratação de ${p.name}`, -(price ?? p.price)); say(`${p.name} contratado.`); sfx.play('stack', 0.5);
}
export function haggle(id) {
  const c = f(), p = c.market.find(x => x.id === id); if (!p) return;
  openDeal({ title: `${p.name}, ${FT.POS[p.pos]} nota ${p.ovr}`, sub: `Dono do passe: ${p.club}. Preço pedido ${brl(p.price)}.`, who: p.club, deal: FT.dealFor(c, id),
    onDone: price => { if (price) { buy(id, price); save(); G.render(); } } });
}
export function setMk(k) { mkMode = k === 'clubes' ? 'clubes' : 'lista'; renderMarket(); }
document.addEventListener('change', e => { if (e.target?.id === 'ft-mkclub') { mkClub = e.target.value || null; renderMarket(); } });
export function poach(id) {
  const season = FM.nowSeason(), p = mkClub && FT.clubSquad(mkClub, season, f()).find(x => x.id === id); if (!p) return;
  openDeal({ title: `${p.name}, ${FT.POS[p.pos]} nota ${p.ovr}`, sub: `Jogador do ${p.club} (${p.starter ? 'titular' : 'reserva'}). O clube pede ${brl(p.price)}.`, who: p.club, deal: FT.poachDeal(p),
    onDone: price => { if (!price) return; const err = FT.poach(G.S, p.club, season, id, price);
      if (err) return say(err[0].toUpperCase() + err.slice(1), true);
      note(`contratação de ${p.name} (do ${p.club})`, -price); say(`${p.name} deixou o ${p.club} e é seu por ${brl(price)}.`); sfx.play('stack', 0.5); save(); G.render(); publish(); } });
}
export function sell(id) {
  const p = f().squad.find(x => x.id === id);
  if (!confirm(`Vender ${p.name} por ${brl(Math.round(FT.value(p) * 0.8))}? Propostas de clubes costumam pagar mais.`)) return;
  const v = FT.sell(G.S, id);
  if (v === -2) return say(FT.lockMsg(G.S)[0].toUpperCase() + FT.lockMsg(G.S).slice(1), true);
  if (v < 0) return say('O clube precisa de pelo menos 14 jogadores. Para vender todos, venda o clube inteiro no inventário.', true);
  note(`venda de ${p.name}`, v); say(`${p.name} vendido.`); publish();
}
export function answer(id, yes) {
  const r = FT.answerOffer(G.S, id, yes);
  if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
  if (yes) { note(`venda de ${r.offer.name} ao ${r.offer.club}`, r.amount); say(`${r.offer.name} vendido ao ${r.offer.club} por ${brl(r.amount)}.`); publish(); }
}
export function stadium() {
  const cost = FT.stadiumCost(f()), err = FT.upgradeStadium(G.S);
  if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  note('ampliação do estádio', -cost); confetti(40); say(`Estádio ampliado para o nível ${f().stadium}.`);
}
export function seasonEnd() {
  const r = FT.endSeason(G.S, Math.random, Live.CFG.prize_mult || 1);
  note(`fim da temporada: ${r.pos}º lugar`, r.prize);
  note('patrocínio da temporada', r.sponsor);
  if (r.pos === 1) { award('ftTitle'); confetti(120); }
  say(r.move < 0 ? `${r.pos}º lugar: acesso para a ${FT.DIVS[G.S.fut.div]}! Prêmio ${brl(r.prize)}.` : r.move > 0 ? `${r.pos}º lugar: rebaixado para a ${FT.DIVS[G.S.fut.div]}.` : `${r.pos}º lugar. Prêmio ${brl(r.prize)}.`, r.move > 0);
}

function bookkeep(res) {
  const g = res.mine, home = g.h === 'user', my = home ? g.hg : g.ag, their = home ? g.ag : g.hg;
  note(`futebol: ${g.hn} ${g.hg} x ${g.ag} ${g.an}`, res.cash);
  award('ftMatch'); if (my > their) award('ftWin');
  return { my, their };
}
export function quick() {
  if (playing) return;
  const res = FT.playRound(G.S, Math.random, Live.CFG.prize_mult || 1);
  if (!res) return;
  if (res.err) return say(res.err[0].toUpperCase() + res.err.slice(1), true);
  side = null;
  const { my, their } = bookkeep(res), g = res.mine;
  say(`${g.hn} ${g.hg} x ${g.ag} ${g.an}: ${my > their ? 'vitória' : my < their ? 'derrota' : 'empate'}. Caixa da rodada ${brl(res.cash)}.`, my < their);
  if (my > their) sfx.play('stack', 0.5);
  save(); G.render();
}

// partida ao vivo: 90 minutos em ~14 s, com quem marcou e expulsões
export async function play() {
  if (playing) return;
  const res = FT.playRound(G.S, Math.random, Live.CFG.prize_mult || 1);
  if (!res) return;
  if (res.err) return say(res.err[0].toUpperCase() + res.err.slice(1), true);
  side = null; save();
  playing = true;
  const g = res.mine, home = g.h === 'user', d = $('#dlg-match');
  $('#mt-home').textContent = g.hn; $('#mt-away').textContent = g.an;
  $('#mt-score').textContent = '0 x 0'; $('#mt-min').textContent = "0'"; $('#mt-feed').innerHTML = ''; $('#mt-end').hidden = true;
  d.showModal();
  let hs = 0, as = 0;
  const total = ms(14000), t0 = performance.now(), queue = [...g.events];
  sfx.crowd(true, 0.4);
  await new Promise(done => {
    const tick = now => {
      const min = Math.min(90, Math.floor(((now - t0) / (total || 1)) * 90));
      $('#mt-min').textContent = `${min}'`;
      $('#mt-bar').style.transform = `scaleX(${min / 90})`;
      while (queue.length && queue[0].min <= min) {
        const e = queue.shift(), mine = (e.side === 'h') === home, team = e.side === 'h' ? g.hn : g.an;
        if (e.kind === 'gol') { e.side === 'h' ? hs++ : as++; $('#mt-score').textContent = `${hs} x ${as}`; $('#mt-score').animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], 500); sfx.play('stack', 0.7); sfx.crowd(true, 1); if (mine) confetti(25); }
        const txt = e.kind === 'gol' ? `GOL do ${esc(team)}!${e.who ? ` ${esc(e.who)} marca.` : ''}` : e.kind === 'cartão' ? `cartão amarelo para o ${esc(team)}` : e.kind === 'vermelho' ? `cartão VERMELHO para o ${esc(team)}${e.who ? `: ${esc(e.who)} está fora dos próximos jogos` : ''}` : `chance perigosa do ${esc(team)}`;
        $('#mt-feed').insertAdjacentHTML('afterbegin', `<li class="ev ev--${e.kind} ${mine ? 'is-mine' : ''}"><b>${e.min}'</b> ${txt}</li>`);
      }
      if (min >= 90 || !total) return done();
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
  sfx.crowd(false);
  $('#mt-score').textContent = `${g.hg} x ${g.ag}`;
  const { my, their } = bookkeep(res);
  const end = $('#mt-end'); end.hidden = false;
  end.innerHTML = `<p class="${my > their ? 'good' : my < their ? 'bad' : ''}"><strong>${my > their ? 'Vitória!' : my < their ? 'Derrota.' : 'Empate.'}</strong></p>
    <ul class="ft-cash">${res.lines.map(l => `<li><span>${esc(l.txt)}</span><b class="${l.val < 0 ? 'bad' : 'good'}">${brl(l.val)}</b></li>`).join('')}</ul>
    ${(f().offers || []).some(o => o.until === f().league.round + 2) ? '<p class="small good">Chegou proposta por um jogador seu: veja na aba propostas.</p>' : ''}
    <button class="btn btn--gold" data-act="ft-close">continuar</button>`;
  playing = false;
  save(); G.render();
}
export function closeMatch() { $('#dlg-match').close(); render(); }

document.getElementById('dlg-match')?.addEventListener('cancel', e => { if (playing) e.preventDefault(); });

// ---------- o elenco do dono no Brasileirão ao vivo (fut_escala no servidor; aposta.js eff) ----------
// Envia ataque/defesa de casa e de fora quando mudam (escalação, tática, compra, venda, treino, lesão) e renova 1 vez por dia.
const pubSig = c => { const h = FT.liveSide(c, true), a = FT.liveSide(c, false); return [c.club, h.att, h.def, h.form, h.style, a.att, a.def, a.form, a.style].join('|'); };
let pubBusy = false;
export async function publish() {
  const s = G.S; if (!s || pubBusy || !Auth.account()) return;
  const sb = Auth.sbClient(); if (!sb) return;
  const c = s.fut?.club ? s.fut : null, p = s.ftPub, now = Live.now ? Live.now() : Date.now();
  pubBusy = true;
  try {
    if (p && (!c || p.club !== c.club) && !p.freed) {   // saiu do clube: o clube volta a jogar com a força de papel
      const { data } = await sb.rpc('fut_escalar', { p_club: p.club, p_free: true, p_h_att: null, p_h_def: null, p_a_att: null, p_a_def: null, p_h_form: null, p_h_style: null, p_a_form: null, p_a_style: null });
      if (String(data || '').startsWith('ok')) { s.ftPub = { ...p, freed: true }; save(); }
    }
    if (!c) return;
    const sig = pubSig(c), cur = s.ftPub;
    if (cur && !cur.freed && cur.club === c.club && cur.sig === sig && AP.slotOf(now) - cur.slot < AP.OWN_TTL / 2) return;
    const h = FT.liveSide(c, true), a = FT.liveSide(c, false);
    const { data } = await sb.rpc('fut_escalar', { p_club: c.club, p_free: false, p_h_att: h.att, p_h_def: h.def, p_a_att: a.att, p_a_def: a.def, p_h_form: h.form, p_h_style: h.style, p_a_form: a.form, p_a_style: a.style });
    const m = /^ok:(\d+)$/.exec(String(data || ''));
    if (m) { s.ftPub = { club: c.club, sig, slot: +m[1] }; save(); if (view === 'jogo' && !$('#ft-club')?.hidden) render(); }
  } catch {} finally { pubBusy = false; }
}
every(60000, publish); setTimeout(publish, 8000);
