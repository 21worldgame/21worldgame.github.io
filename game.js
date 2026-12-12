import * as L from './logic.js';
import * as P from './progress.js';
import { CATALOG, SLOT, avatarSVG, accsOf, toggleAcc } from './avatar.js';
import { G, $, esc, brl, int, dots, RM, say, save, note, pay, award, checkAch, confetti, today, yesterday, reset, profileOf, levelUp, ntOff, ntSet, badge, blockKey, isBlocked, setBlocked, every, privOn, foraOf, hTxt } from './store.js';
import * as C from './casino.js';
import * as RC from './racing.js';
import * as sfx from './sfx.js';
import * as GM from './games.js';
import * as SO from './sorte-ui.js';
import { spinWheel, landAt } from './wheel.js';
import * as AV from './aviator.js';
import * as FB from './aposta-ui.js';
import * as TRU from './truco-ui.js';
import * as SNU from './sinuca-ui.js';
import * as PKU from './poker-ui.js';
import * as CT from './contador.js';
import * as CTU from './contador-ui.js';
import * as SFU from './staff-ui.js';
import * as SF from './staff.js';
import * as AD from './advogado.js';
import { sitting as BOTS } from './botpool.js';
import * as NG from './negocios.js';
import * as EC from './econ.js';
import * as INV from './invest.js';
import * as DJ from './diario.js';
import * as INVU from './invest-ui.js';
import * as SH from './shop.js';
import * as NGU from './negocios-ui.js';
import * as SU from './suinos.js';
import * as SUU from './suinos-ui.js';
import * as PE from './pesca.js';
import * as PEU from './pesca-ui.js';
import * as ARU from './artilharia.js';
import * as MEC from './mecanico.js';
import * as LEU from './leilao-ui.js';
import * as MI from './mina.js';
import * as MIU from './mina-ui.js';
import * as LB from './lab.js';
import * as RLD from './reload.js';
import './aba.js';   // uma aba só: as outras abas deste aparelho encerram a sessão
import * as LBU from './lab-ui.js';
import * as EM from './emigra.js';
import * as EMU from './emigra-ui.js';
import * as CRU from './carreira-ui.js';
import './bolao-ui.js';   // Bolão 21: botão no alto, entrar e roleta ao vivo
import * as RL from './roulette.js';
import * as TR from './trader.js';
import * as Auth from './auth.js';
import * as PK from './perks.js';
import * as FE from './feira.js';
import * as W from './world.js';
import * as TP from './tempestade.js';
import * as CB from './ciber.js';
import { on as gearOn, GEAR } from './gear.js';
import * as RV from './rivals.js';
import * as NPC from './npcs.js';
import * as GR from './granja.js';
import * as PM from './pomar.js';
import * as CN from './cana.js';
import * as MK from './market.js';
import * as AB from './abate.js';
import * as FN from './frig-net.js';
import * as FAL from './falencia.js';
import * as ACS from './acc-stock.js';
import * as HOME from './home-ui.js';
import * as CD from './cards.js';
import * as CHUI from './chat-ui.js';
import './news-ui.js';
import './avisos.js';
import './econ-ui.js';
import * as SHUI from './shop-ui.js';
import * as RKUI from './ranking-ui.js';
import * as VIP from './vip.js';
import { openDeal } from './deal-ui.js';
import * as BO from './bot-offers.js';
import * as Live from './live.js';
G.now = Live.now;   // hora do servidor para a sincronização (auth.js)
// 17:00 de 24/11: aperto do crédito (logic.js). Avisa uma vez cada jogador, na hora para quem está online e ao abrir para quem chegar depois.
function creditSqueeze() {
  const s = G.S; if (!s || s.sq216 || !L.squeezed(Live.now())) return;
  const n = L.squeezeLoans(s, Live.now()); s.sq216 = 1;
  badge('Aviso importante do banco', `Banco Central subiu os juros: empréstimo do banco passa de 1,8% para 3,2% ao mês${n ? `, inclusive ${n === 1 ? 'no seu contrato' : `nos seus ${n} contratos`}` : ''}. A garantia vale menos (terra 30%, gado 10%) e o limite de crédito caiu. Leia no Jornal 21.`, 'mission');
  say('Banco Central subiu os juros: o crédito ficou mais caro em todos os bancos.', true);
  save(); G.render?.();
}
setInterval(creditSqueeze, 10000); setTimeout(creditSqueeze, 4000);
// horas jogadas (s.playMs): conta 30 s a cada 30 s com a tela aberta e mexida nos últimos 5 min (parado não conta). Base de bônus futuros.
// ponytail: duas abas abertas contam em dobro; trava por aparelho se o bônus de horas valer dinheiro
let lastAct = Date.now();
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true });
setInterval(() => { const s = G.S; if (s && document.visibilityState === 'visible' && Date.now() - lastAct < 3e5) s.playMs = (s.playMs || 0) + 3e4; if (s) checkAch(); }, 3e4);   // conquistas de horas, patrimônio e terras valem na hora
import * as ST from './stable.js';
import * as SUI from './stable-ui.js';
import * as FUI from './futebol-ui.js';
import { T } from './tune.js';
import * as FT from './futebol.js';
import * as CTR from './contratos.js';
import './eventos-ui.js';   // eventos ao vivo da TV 21: aviso, presença e prêmio automático
import * as TUI from './trade-ui.js';
import * as TD from './trade.js';
import * as AM from './amigos.js';
import * as AMU from './amigos-ui.js';
import './bo.js';
import './juridico.js';
import './devguard.js';
import './guarda.js';   // script injetado (Tampermonkey e afins)

const S = () => G.S;

// saves antigos: completa os campos novos das terras
for (const l of [...G.S.lands, ...G.S.offers]) {
  const r = L.region(l.region);
  l.uf ??= r.uf; l.use ??= r.use; l.water ??= 'rio'; l.improv ??= [];
  if (l.water === 'sem água' && l.improv.some(n => n === 'casa sede' || n === 'curral')) { l.water = 'poço artesiano'; if (l.cap) l.cap = +(l.cap / 0.5 * 0.9).toFixed(2); }   // casa sede sem água não existe: ganha o poço
  if (l.lat == null) { let k = l.id * 9301 + 49297; Object.assign(l, L.placeLot(r, () => ((k = (k * 9301 + 49297) % 233280) / 233280))); }
}

// ---------- números do topo rolando ----------
const shownNum = new Map();
function rollTo(el, to, fmt) {
  const from = shownNum.has(el) ? shownNum.get(el) : to;
  shownNum.set(el, to);
  if (from === to || RM.matches) { el.textContent = fmt(to); return; }
  el.classList.remove('up', 'down'); void el.offsetWidth;
  el.classList.add(to > from ? 'up' : 'down');
  const t0 = performance.now();
  const step = t => {
    const k = Math.min(1, (t - t0) / 700), e = 1 - (1 - k) ** 3;
    el.textContent = fmt(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function renderPass() {
  const s = S(), tier = P.passTier(s), into = (s.pass.xp % P.PASS_XP) / P.PASS_XP;
  const end = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  $('#ps-sub').textContent = `Temporada de ${new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}. Termina em ${Math.ceil((end - Date.now()) / 864e5)} dias. Todo XP ganho no jogo avança o passe (no 21, só 2% das vitórias dão XP). Cada nível paga ${P.PASS_CHIPS} fichas.`;
  $('#ps-bar').style.transform = `scaleX(${tier >= P.PASS_TIERS ? 1 : into})`;
  $('#ps-xp').textContent = tier >= P.PASS_TIERS ? 'Passe completo!' : `nível ${tier}, faltam ${P.PASS_XP - (s.pass.xp % P.PASS_XP)} XP para o ${tier + 1}`;
  $('#ps-track').innerHTML = Array.from({ length: P.PASS_TIERS }, (_, k) => {
    const t = k + 1, r = P.passReward(t), got = s.pass.claimed.includes(t), open = t <= tier;
    return `<li class="ps-t${got ? ' is-got' : open ? ' is-open' : ''}${t % 10 === 0 ? ' is-big' : ''}"><small>${t}</small><b>${r.kind === 'chips' ? `${int(r.amount)} fichas` : brl(r.amount)}</b>
      ${got ? '<span class="tag tag--dark">resgatado</span>' : open ? `<button class="btn btn--gold btn--sm" data-act="pass-claim" data-id="${t}">resgatar</button>` : ''}</li>`;
  }).join('');
}

function renderHud() {
  const s = S(), worth = L.netWorth(s);
  rollTo($('#r-money'), s.money, brl);
  rollTo($('#r-chips'), s.chips, int);
  rollTo($('#r-worth'), worth, brl);
  rollTo($('#chips-now'), s.chips, v => `${int(v)} fichas`);
  rollTo($('#table-chips'), s.chips, int);
  $('#chips-val').textContent = `valem ${brl(s.chips * L.CHIP)}`;
  $('#hud-avatar').innerHTML = avatarSVG(s.avatar, { label: 'seu personagem' });
  $('#hud-name').textContent = s.avatar.name || 'você';
  const prTop = PK.prestigeTop(s.trophies);
  $('#hud-rank').textContent = $('#char-rank').textContent = prTop ? `${prTop.icon} ${prTop.title}` : L.rank(worth);
  $('#hud-ring').dataset.prest = prTop?.id || '';
  $('#hud-level').textContent = s.level;
  VIP.hud();   // coroa e faixa VIP no anel do nível
  $('#hud-ring').style.setProperty('--p', s.xp / P.xpNeed(s.level));
  P.passEnsure(s, today().slice(0, 7));
  const ptier = P.passTier(s);
  $('#pass-tier').textContent = ptier;
  $('#pass-badge').hidden = !Array.from({ length: ptier }, (_, k) => k + 1).some(t => !s.pass.claimed.includes(t));
  const ready = s.missions.list.filter(m => !m.claimed && m.prog >= P.MISSIONS.find(x => x.id === m.id).goal).length;
  $('#missions-badge').hidden = !ready;
  $('#missions-badge').textContent = ready;
}

// ---------- missões e bônus ----------
function missionsHTML() {
  return S().missions.list.map(m => {
    const d = P.MISSIONS.find(x => x.id === m.id), done = m.prog >= d.goal;
    return `<li class="mi${done ? ' is-done' : ''}${m.claimed ? ' is-claimed' : ''}">
      <div class="mi__txt"><strong>${esc(d.txt)}</strong><span class="muted small">${m.prog} de ${d.goal}, prêmio ${int(d.reward)} fichas</span>
      <span class="bar"><i style="transform:scaleX(${m.prog / d.goal})"></i></span></div>
      ${m.claimed ? '<span class="tag tag--dark">resgatado</span>' : done ? `<button class="btn btn--gold btn--sm" data-act="claim-mission" data-id="${m.id}">resgatar</button>` : ''}</li>`;
  }).join('');
}
function streakHTML(streak, claimedToday) {
  const cur = ((Math.max(1, streak) - 1) % 7) + 1;
  return Array.from({ length: 7 }, (_, i) => {
    const d = i + 1, state = d < cur || (d === cur && claimedToday) ? 'is-got' : d === cur ? 'is-now' : '';
    return `<div class="day ${state}"><small>dia ${d}</small><strong>+${(d - 1) * 5}%</strong></div>`;
  }).join('');
}
const streakBonus = streak => 1 + Math.min(6, ((Math.max(1, streak) - 1) % 7)) * 0.05;   // v235: até +30% (era +60%)
function renderMissions() {
  $('#missions-mini').innerHTML = missionsHTML();
  $('#missions-full').innerHTML = missionsHTML();
  $('#streak-mini').innerHTML = streakHTML(S().daily.streak || 1, S().daily.last === today());
}
let dwAngle = 0;
function drawDailyWheel() {
  const n = GM.DAILY_WHEEL.length, seg = 360 / n, pt = (a, r) => [150 + r * Math.sin((a * Math.PI) / 180), 150 - r * Math.cos((a * Math.PI) / 180)];
  $('#dw-wheel').innerHTML = `<svg viewBox="0 0 300 300" aria-label="roda de prêmios"><g id="dw-rot">${GM.DAILY_WHEEL.map((s, i) => {
    const [x1, y1] = pt(i * seg - seg / 2, 140), [x2, y2] = pt(i * seg + seg / 2, 140), [tx, ty] = pt(i * seg, 92);
    return `<path d="M150 150 L${x1} ${y1} A140 140 0 0 1 ${x2} ${y2} Z" class="dw-seg dw-seg--${i % 4}"/>
      <text x="${tx}" y="${ty}" transform="rotate(${i * seg} ${tx} ${ty})" class="dw-txt">${s.label}</text>`;
  }).join('')}<circle cx="150" cy="150" r="140" class="dw-rim"/>${Array.from({ length: n }, (_, i) => { const [x, y] = pt(i * seg - seg / 2, 140); return `<circle cx="${x}" cy="${y}" r="4" class="dw-bulb"/>`; }).join('')}</g>
    <circle cx="150" cy="150" r="26" class="dw-hub"/><text x="150" y="155" class="dw-hubtxt">21</text></svg>`;
}
function maybeDaily() {
  const st = P.dailyStatus(S(), today(), yesterday());
  if (!st) return;
  drawDailyWheel();
  $('#streak').innerHTML = streakHTML(st.streak, false);
  $('#dl-sub').textContent = st.streak > 1 ? `${st.streak} dias seguidos: prêmio +${Math.round((streakBonus(st.streak) - 1) * 100)}%. Um giro por dia, todo prêmio é bom.` : 'Um giro por dia, todo prêmio é bom. Volte amanhã e o prêmio cresce.';
  $('#dw-btn').textContent = 'girar'; $('#dw-btn').disabled = false; $('#dw-btn').dataset.act = 'spin-daily';
  $('#dlg-daily').showModal();
}
async function spinDaily() {
  const st = P.dailyStatus(S(), today(), yesterday());
  if (!st) return;
  const btn = $('#dw-btn'); btn.disabled = true;
  const i = GM.spinDaily(), seg = 360 / GM.DAILY_WHEEL.length;
  const target = landAt(dwAngle, i, GM.DAILY_WHEEL.length, 6, Math.random());
  // v235: o giro do dia é gravado e pago ANTES da animação (antes, recarregar a página no meio do giro dava outro giro até sair o prêmio grande)
  P.claimDaily(S(), today(), yesterday(), false);   // só registra a sequência; o prêmio vem da roda
  const prize = GM.DAILY_WHEEL[i], mult = streakBonus(S().daily.streak) * Live.CFG.daily_mult * PK.mult(S(), 'daily'), amt = Math.round(prize.amount * mult);
  let txt;
  if (prize.kind === 'chips') { S().chips += amt; txt = `${int(amt)} fichas`; }
  if (prize.kind === 'money') { S().money += amt; note('roleta de prêmios do dia', amt); txt = brl(amt); }
  if (prize.kind === 'calves') { S().herd.push({ id: S().nextId++, heads: amt, kg: 180 }); txt = `${amt} bezerros no seu rebanho`; }
  if (prize.kind === 'xp') { P.addXp(S(), amt).forEach(levelUp); txt = `${int(amt)} XP`; }
  let cards = null; if (prize.kind === 'card') { const id = S().daily.streak >= 5 ? 'ouro' : 'simples', r = CD.openPack(S(), id, Math.random, Live.now(), true); txt = `um ${CD.packInfo(id).label}`; cards = r.cards; }
  save();
  // gira sempre (com "reduzir animações" do sistema o giro só fica mais curto; antes pulava direto para o resultado e parecia parado)
  sfx.play('ball', 0.3);
  await spinWheel($('#dw-rot'), { from: dwAngle, to: target, ms: RM.matches ? 2500 : 5600, pin: document.querySelector('.dw__pin'), seg });
  dwAngle = target;
  if (cards) setTimeout(() => showCard(cards), 600);
  sfx.play('stack', 0.7); confetti(110);
  $('#dl-sub').innerHTML = `<strong class="dw-win">Você ganhou ${txt}!</strong>${mult > 1 ? ` Bônus de sequência +${Math.round((mult - 1) * 100)}%.` : ''} Volte amanhã.`;
  $('#streak').innerHTML = streakHTML(S().daily.streak, true);
  btn.textContent = 'resgatar'; btn.disabled = false; btn.dataset.act = 'close-daily';
  checkAch(); save(); render();
}

// ---------- personagem ----------
let charTab = 'identidade';
const SLOT_ORDER = ['cabeça', 'olhos', 'orelha', 'boca', 'pescoço', 'peito', 'pulso', 'mão', 'luvas', 'cintura', 'pés'];
const SLOT_ICON = { cabeça: '🧢', olhos: '🕶️', orelha: '👂', boca: '😁', pescoço: '📿', peito: '👔', pulso: '⌚', mão: '💍', luvas: '🧤', cintura: '🪢', pés: '👟' };
const pctTxt = v => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(Math.round(v * 1000) / 10).toString().replace('.', ',')}%`;
function renderChar() {
  const s = S(), a = s.avatar, p = profileOf(s), locked = nameLocked(), top = PK.prestigeTop(s.trophies);
  $('#char-preview').innerHTML = avatarSVG(a, { label: 'seu personagem', full: true });
  $('#char-name-show').textContent = a.name || 'você';
  if (document.activeElement !== $('#char-name')) $('#char-name').value = a.name || '';
  $('#char-name').disabled = locked;
  $('#char-name-hint').textContent = !VIP.isOn() ? '🔒 Trocar o nick é exclusivo do VIP (aba VIP).' : locked ? `Nome trocado no mês ${s.nameAt}. Próxima troca no mês ${s.nameAt + 10} do mundo (faltam ${s.nameAt + 10 - s.month}).` : 'VIP: você pode trocar o nick a cada 10 meses do mundo. Ele fica salvo quando você sair do campo.';
  document.querySelectorAll('[data-char]').forEach(b => { const on = b.dataset.char === charTab; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); });
  document.querySelectorAll('.char-sec').forEach(x => { x.hidden = x.id !== `cs-${charTab}`; });
  if (charTab === 'identidade') {
    const rows = G.rankRows?.(500) || [], pos = rows.findIndex(r => r.pid === 'me'), own = s.lands.filter(l => l.own), accN = (s.owned || []).filter(t => t.startsWith('acc:')).length;
    const tile = (k, v, sub = '') => `<div class="ctile"><small>${k}</small><b>${v}</b>${sub ? `<span>${sub}</span>` : ''}</div>`;
    $('#char-tiles').innerHTML = [
      tile('patrimônio', brl(p.worth), esc(top ? top.title : p.rank)),
      tile('nível', `${s.level} <span class="muted small">${int(s.xp)} / ${int(P.xpNeed(s.level))} XP</span>`, `<span class="bar"><i style="transform:scaleX(${Math.min(1, s.xp / P.xpNeed(s.level)).toFixed(3)})"></i></span>`),
      tile('ranking', pos >= 0 ? `${pos + 1}º` : '—', pos >= 0 ? `de ${rows.length}` : 'passe de R$ 10 mil'),
      tile('terras', own.length ? `${own.length}` : '—', own.length ? `${int(own.reduce((t, l) => t + l.ha, 0))} ha` : ''),
      tile('carros e máquinas', `${(s.cars || []).length}`),
      tile('cartas', `${(s.cards || []).length}`, `${(p.colls || []).length} ${(p.colls || []).length === 1 ? 'coleção completa' : 'coleções completas'}`),
      tile('acessórios', `${accN} de ${CATALOG.acc.opts.length - 1}`),
      tile('conquistas', `${(s.ach || []).length} de ${P.ACHIEVEMENTS.length}`),
      s.pioneer ? tile('selo', '🌱 pioneiro', 'jogou no começo do 21 World') : '',
    ].join('');
  }
  const wornBar = () => { const w = accsOf(a); return w.length ? `<div class="acc-worn"><span class="muted small">usando agora (toque para tirar):</span>${w.map(x => `<button type="button" class="acc-chip" data-act="look" data-k="acc" data-id="${esc(x)}">${SLOT_ICON[SLOT[x]] || '✨'} ${esc(x)} <b aria-hidden="true">✕</b></button>`).join('')}<button type="button" class="acc-chip acc-chip--all" data-act="look" data-k="acc" data-id="nenhum">tirar tudo</button></div>` : ''; };
  if (charTab === 'aparencia') {
    $('#wardrobe').innerHTML = wornBar() + Object.entries(CATALOG).filter(([k]) => k !== 'acc' && !(k === 'beard' && a.sex === 'menina')).map(([k, g]) => `
      <fieldset class="opts"><legend>${g.label}</legend>
        ${g.opts.map(o => {
          const on = String(a[k]) === String(o.id), lk = o.price && !s.owned.includes(`${k}:${o.id}`);
          return `<button class="opt${o.swatch ? ' opt--sw' : ''}${on ? ' is-on' : ''}" aria-pressed="${on}" data-act="look" data-k="${k}" data-id="${o.id}"
            ${o.swatch ? `style="--sw:${o.swatch}" aria-label="${g.label} ${o.id}"` : ''}>${o.swatch ? '' : esc(o.id)}${lk ? `<small>${brl(o.price)}</small>` : ''}</button>`;
        }).join('')}
      </fieldset>`).join('');
  }
  if (charTab === 'acessorios') {
    ACS.refresh(() => { if (currentTab === 'personagem') renderChar(); });
    const stockTag = o => { const n = ACS.leftOf(o.id); return n == null ? '' : `<small class="${n ? 'muted' : 'bad'}">${n ? `restam ${n} de ${ACS.MAX}` : 'esgotado: só de jogadores no Feirão'}</small>`; };
    const worn = accsOf(a), bySlot = {};
    for (const o of CATALOG.acc.opts) if (o.id !== 'nenhum') (bySlot[SLOT[o.id] || 'outros'] ??= []).push(o);
    const card = o => { const own = s.owned.includes(`acc:${o.id}`), on = worn.includes(o.id), perk = PK.ACC_PERKS[o.id];
      return `<button class="acc-card${on ? ' is-on' : ''}${own ? ' is-own' : ''}" aria-pressed="${on}" data-act="look" data-k="acc" data-id="${esc(o.id)}">
        <b>${esc(o.id)}</b>${perk ? `<span class="good">${esc(PK.label(perk))}</span>` : ''}
        <small>${on ? '✔ equipado' : own ? 'seu: toque para usar' : `${brl(o.price)} ${stockTag(o)}`}</small></button>`; };
    $('#wardrobe-acc').innerHTML = wornBar() + `<div class="acc-head"><p class="small muted">Use um por lugar do corpo. A vantagem vale para todos que você possui, usando ou não, até o teto de cada efeito.</p>
      <button type="button" class="btn btn--glass btn--sm" data-act="look" data-k="acc" data-id="nenhum" ${worn.length ? '' : 'disabled'}>tirar todos</button></div>`
      + [...SLOT_ORDER, ...Object.keys(bySlot).filter(k => !SLOT_ORDER.includes(k))].filter(k => bySlot[k]).map(k => `<fieldset class="accslot"><legend>${SLOT_ICON[k] || '✨'} ${k}</legend><div class="accgrid">${bySlot[k].map(card).join('')}</div></fieldset>`).join('');
  }
  $('#p-personagem').classList.toggle('is-wide', charTab === 'vantagens');
  if (charTab === 'vantagens') {
    // todos os efeitos que têm teto: barra até o teto, de onde vem o que você tem e, aberto, todas as fontes do jogo (✔ = já é seu)
    const bd = PK.breakdown(s), cars = new Set((s.cars || []).map(c => c.model)), done = new Set(CD.completed(s)), trophies = new Set(s.trophies || []);
    const fora = !!s.exterior?.pais, keys = (fora ? PK.FORA_KEYS : Object.keys(PK.EFFECTS).filter(k => !PK.FORA_KEYS.includes(k) || ['biz', 'xp', 'daily'].includes(k))).filter(k => PK.CAPS[k] != null || bd[k]).sort((x, y) => (bd[y] ? 1 : 0) - (bd[x] ? 1 : 0));
    const has = p => p.src === 'car' ? cars.has(p.id) : p.src === 'acc' ? s.owned.includes(`acc:${p.id}`) : p.src === 'coll' ? done.has(p.id) : p.src === 'prest' ? trophies.has(p.id) : p.src === 'dipl' ? !!s.exterior?.car?.dipl?.[p.id] : null;
    const pathTxt = p => p.src === 'car' ? `${L.CARS[p.id]?.name || p.id} (concessionária) ${pctTxt(p.v)}` : p.src === 'acc' ? `${p.id} (acessório) ${pctTxt(p.v)}`
      : p.src === 'land' ? `terras: ${p.txt}` : p.src === 'scale' ? `escala: ${p.txt}` : `${p.txt} ${pctTxt(p.v)}`;
    let full = 0;
    const row = k => { const r = bd[k] || { total: 0, raw: 0, cap: PK.CAPS[k] ?? null, parts: {} }, neg = ['loan', 'plant', 'animais', 'perda', 'cansaco', 'estudo', 'vida'].includes(k), cap = r.cap;
      const fill = cap ? Math.min(1, Math.abs(r.total) / Math.abs(cap)) : 0, top = cap && fill >= 1 - 1e-9; if (top) full++;
      const ps = PK.paths(k).map(p => { const h = has(p); return `<li class="${h ? 'is-have' : ''}">${h ? '✔' : h === false ? '○' : '•'} ${esc(pathTxt(p))}</li>`; }).join('');
      return `<li class="perk-row${r.total ? '' : ' is-zero'}${top ? ' is-top' : ''}"><div class="perk-row__top"><span>${esc(PK.EFFECTS[k])}</span><b class="${r.total ? (neg ? r.total < 0 : r.total > 0) ? 'good' : 'bad' : 'muted'}">${pctTxt(r.total)}${cap ? `<small> / ${pctTxt(cap)}</small>` : ''}</b></div>
        ${cap ? `<span class="bar perk-bar"><i style="transform:scaleX(${fill.toFixed(3)})"></i></span>` : ''}
        ${Object.keys(r.parts).length ? `<div class="perk-src">${Object.entries(r.parts).map(([n, v]) => `<span class="tag tag--dark">${esc(PK.SOURCES[n])} ${pctTxt(v)}</span>`).join('')}</div>` : ''}
        ${ps ? `<details class="perk-how"><summary>${top ? 'no teto ✔ · ver fontes' : 'como chegar ao teto'}</summary><ul>${ps}</ul></details>` : ''}</li>`; };
    const list = keys.map(row).join(''), on = keys.filter(k => bd[k]?.total).length;
    $('#char-perks').innerHTML = `<div class="perk-sum"><div><b>${on}</b><small>vantagens ativas</small></div><div><b>${full}</b><small>no teto</small></div><div><b>${keys.length}</b><small>no jogo</small></div></div>
      <p class="small muted">${fora ? `Lá fora as vantagens do Brasil (gado, lavoura, cana) não valem: contam o país onde você mora (${esc(EM.COUNTRIES[s.exterior.pais]?.name || '')}), os seus diplomas e os troféus. Abra "como chegar ao teto" para ver as fontes: ✔ você já tem, ○ falta.` : 'Cada vantagem soma carros, terras, escala da produção, acessórios, coleções e troféus, até o teto. Abra "como chegar ao teto" para ver todas as fontes: ✔ você já tem, ○ falta.'}</p>
      <ul class="perk-list">${list}</ul>`;
  }
}

// guia público das vantagens (aba "vantagens" em regras e informações, juridico.js): todas as fontes e o teto de cada efeito, das regras em vigor
G.vguiaHTML = () => {
  const txt = p => p.src === 'car' ? `${L.CARS[p.id]?.name || p.id} (concessionária) ${pctTxt(p.v)}` : p.src === 'acc' ? `${p.id} (acessório) ${pctTxt(p.v)}`
    : p.src === 'land' ? `terras: ${p.txt}` : p.src === 'scale' ? `escala da produção: ${p.txt}` : `${p.txt} ${pctTxt(p.v)}`;
  const keys = Object.keys(PK.EFFECTS).filter(k => PK.paths(k).length);
  const maq = Object.entries(L.MACH_PLANT).sort((a, b) => b[1] - a[1]).map(([m, v]) => `<li>${esc(L.CARS[m]?.name || m)} −${Math.round(v * 100)}%</li>`).join('');
  return `<p class="ct__lead">Vantagens são pequenas e para sempre. Cada uma soma tudo o que você possui, até o <b>teto</b>. Carro repetido não soma. As suas estão em <b>você › personagem › vantagens</b>.</p>
    <div class="vg-list">${keys.map(k => { const c = PK.CAPS[k]; return `<section class="vg-item"><h3>${esc(PK.EFFECTS[k])}${c != null ? ` <span>teto ${pctTxt(c)}</span>` : ''}</h3>
      <ul>${PK.paths(k).map(p => `<li>${esc(txt(p))}</li>`).join('')}</ul></section>`; }).join('')}
      <section class="vg-item"><h3>máquinas da lavoura <span>teto −${Math.round(L.MACH_MAX * 100)}%</span></h3><p>Desconto no plantio de soja, milho e café, fora dos tetos acima. Só vale o maior trator.</p><ul>${maq}</ul></section></div>`;
};

// ---------- terras: satélite real (Esri World Imagery) ----------
const SAT = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer';
const LABELS = 'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer';
// metade do lado do lote em graus (lote quadrado com a área em hectares)
function lotHalf(l) { const m = Math.sqrt(l.ha * 1e4) / 2; return { dLat: m / 111320, dLon: m / (111320 * Math.cos((l.lat * Math.PI) / 180)) }; }
const lotBounds = l => { const { dLat, dLon } = lotHalf(l); return [[l.lat - dLat, l.lon - dLon], [l.lat + dLat, l.lon + dLon]]; };
// foto de satélite do próprio lote: recorte 1,6:1 com o lote ocupando ~40% da altura
function satThumb(l) {
  const { dLat, dLon } = lotHalf(l), k = 2.5, hLat = dLat * k, hLon = dLon * k * 1.6;
  const url = `${SAT}/export?bbox=${l.lon - hLon},${l.lat - hLat},${l.lon + hLon},${l.lat + hLat}&bboxSR=4326&imageSR=3857&size=480,300&format=jpg&f=image`;
  return { url, w: 100 / (k * 1.6), h: 100 / k };
}
const KIND_COLOR = { offer: '--print-gold', own: '--money', rent: '--violet' };

// ---------- quanto falta (todos os processos): dias do mundo (30 por mês) + tempo real, contando o que resta do mês atual ----------
const monthFrac = () => { try { return W.progress(Live.world(), Live.now()); } catch { return 0; } };   // quanto do mês atual já passou (barra anda sozinha)
function eta(monthsLeft, done = '') {
  if (!(monthsLeft > 0)) return done ? `<span class="eta is-done">✅ ${done}</span>` : '';
  let ms = 0; try { const w = Live.world(); ms = W.msUntil(w, Live.now(), monthsLeft); } catch { return ''; }
  return `<span class="eta" data-until="${Math.round(Live.now() + ms)}">⏳ ${etaTxt(ms)}</span>`;
}
// quanto falta, no calendário da cidade (imersivo: nada de hora real). Ex.: "faltam 1 ano e 2 meses na cidade · até janeiro do ano 55"
function etaTxt(ms) {
  let mo = ms / 300000, label = ''; try { const n = Live.now(), w = Live.world(); mo = W.monthsIn(w, n, n + ms); label = W.dateLabel(W.current(w, n + ms)); } catch {}
  const d = Math.max(1, Math.ceil(mo * 30 - 1e-6)), m = Math.round(d / 30), a = Math.floor(m / 12), r = m % 12;
  const txt = d < 45 ? `${d} ${d === 1 ? 'dia' : 'dias'}` : a ? `${a} ${a === 1 ? 'ano' : 'anos'}${r ? ` e ${r} ${r === 1 ? 'mês' : 'meses'}` : ''}` : `${m} meses`;
  return `faltam ${txt} na cidade${label && d >= 45 ? ` · até ${label}` : ''}`; }
G.eta = eta; G.monthFrac = monthFrac;
setInterval(() => { for (const el of document.querySelectorAll('.eta[data-until]')) { const ms = Number(el.dataset.until) - Live.now(); el.textContent = ms > 0 ? `⏳ ${etaTxt(ms)}` : '✅ pronto na virada do mês'; } }, 5000);
function orchardBox(l) {
  const o = l.orchard, pr = Math.min(1, (o.age + monthFrac()) / PM.ORANGE.grow), nh = PM.nextHarvest(o);
  return `<div class="orchard${o.pest >= 3 ? ' is-sick' : ''}"><img src="assets/farm-laranja.webp" alt="" loading="lazy">
    <div><b>pomar de laranja · ${l.ha} ha</b> <span class="small muted">${o.age < PM.ORANGE.grow ? `em formação (${o.age} de ${PM.ORANGE.grow} meses)` : `produzindo · ${o.harvests} colheitas`}</span>
    ${o.age < PM.ORANGE.grow ? `<span class="bar"><i style="transform:scaleX(${pr})"></i></span>` : ''}${eta(nh)}
    <span class="small">próxima colheita em ${nh} ${nh === 1 ? 'mês' : 'meses'}: ~${int(PM.expectedWith(S(), l))} caixas${PM.coverage(S(), 'plataforma') ? ' (com plataforma)' : ''} · saúde ${Math.round(o.health * 100)}% · praga ${PM.PEST_LABEL[Math.min(6, o.pest)]}</span>
    <div class="row"><button class="btn btn--sm ${o.spray ? 'btn--gold' : 'btn--glass'}" data-act="pm-spray" data-id="${l.id}" aria-pressed="${o.spray}">${o.spray ? 'defensivo ligado' : 'defensivo desligado'} (${brl(PM.sprayCost(S(), l))}/mês${PM.coverage(S(), 'pulv') ? `, era ${brl(l.ha * PM.ORANGE.spray)}` : ''})</button>
      <button class="btn btn--glass btn--sm" data-act="pm-uproot" data-id="${l.id}">arrancar pomar</button></div></div></div>`;
}
function caneBox(l) {
  const c = l.cane, nc = CN.nextCut(c), lg = CN.logistics(S(), l), first = c.cuts === 0, pr = first ? Math.min(1, (c.age + monthFrac()) / CN.CANE.first) : Math.min(1, 1 - (nc - monthFrac()) / CN.CANE.cycle);
  return `<div class="orchard cane${c.pest >= 3 ? ' is-sick' : ''}"><img src="assets/farm-cana.webp" alt="" loading="lazy">
    <div><b>canavial · ${l.ha} ha</b> <span class="small muted">${first ? `cana-planta (${c.age} de ${CN.CANE.first} meses)` : `soca · ${c.cuts} ${c.cuts === 1 ? 'corte' : 'cortes'}`}${c.cuts >= CN.CANE.reform ? ' · hora de reformar' : ''}</span>
    <span class="bar"><i style="transform:scaleX(${Math.max(0, pr).toFixed(2)})"></i></span>${eta(nc)}
    <span class="small">próximo corte em ${nc} ${nc === 1 ? 'mês' : 'meses'}: ~${int(CN.expectedTons(l))} t · vigor ${Math.round(c.health * 100)}% · broca ${CN.PEST_LABEL[Math.min(6, c.pest)]}</span>
    <span class="small muted">usina a ${lg.km} km · logística ${brl(lg.total)}/t (corte ${brl(lg.cut)}${lg.own ? ' com colhedora própria' : ''}, carregamento ${brl(lg.load)}, frete ${brl(lg.freight)}${lg.truck ? ' com seu caminhão' : ''})</span>
    <div class="row"><button class="btn btn--sm ${c.care ? 'btn--gold' : 'btn--glass'}" data-act="cn-care" data-id="${l.id}" aria-pressed="${c.care}">${c.care ? 'tratos ligados' : 'tratos desligados'} (${brl(l.ha * CN.CANE.care)}/mês)</button>
      <button class="btn btn--glass btn--sm" data-act="cn-uproot" data-id="${l.id}">${c.cuts >= CN.CANE.reform ? 'reformar canavial' : 'arrancar canavial'}</button></div></div></div>`;
}
let REG_COUNTS = {}, REG_INFO = {};   // economia por região (econ.js): preenchido pelo econSync
G.regInfo = () => REG_INFO; G.rankRows = n => C.rankingRows(n);   // página inicial (home-ui)
// posição no ranking no topo (sem precisar abrir o ranking): medalha no top 3, dourado no top 10, seta quando sobe ou desce
let rkLast = null; try { rkLast = Number(localStorage.getItem('21world.rkPos')) || null; } catch {}
function paintRankPill() {
  const el = document.getElementById('rkpill'); if (!el) return;
  let rows = []; try { rows = C.rankingRows(500); } catch {}
  const i = rows.findIndex(r => r.pid === 'me'); if (i < 0) { el.hidden = true; return; }
  const pos = i + 1, mv = rkLast ? rkLast - pos : 0;
  el.hidden = false; el.dataset.tier = pos <= 3 ? `top${pos}` : pos <= 10 ? 'top10' : pos <= 50 ? 'top50' : '';
  document.getElementById('rkpill-pos').textContent = `${pos}º`;
  document.getElementById('rkpill-of').textContent = `de ${rows.length}`;
  el.querySelector('.rkpill__ico').textContent = ['🥇', '🥈', '🥉'][pos - 1] || '🏆';
  el.title = `Você está em ${pos}º lugar no ranking de patrimônio, entre ${rows.length} jogadores. Toque para ver o ranking.`;
  if (mv) { const m = document.getElementById('rkpill-mv'); m.textContent = mv > 0 ? `▲${mv}` : `▼${-mv}`; m.className = `rkpill__mv ${mv > 0 ? 'is-up' : 'is-down'}`; el.classList.remove('is-moved'); void el.offsetWidth; el.classList.add('is-moved'); setTimeout(() => { m.textContent = ''; m.className = 'rkpill__mv'; }, 8000); }
  rkLast = pos; try { localStorage.setItem('21world.rkPos', String(pos)); } catch {}
}
setTimeout(paintRankPill, 3000); setInterval(paintRankPill, 15000);
// para que serve a terra (aptidão real): pasto com água leva gado; lavoura planta; café só café
const USE_ICON = { pasto: '🐂', lavoura: '🌱', 'café': '☕' };
function useTxt(l) {
  if (l.use === 'pasto') return l.water === 'sem água' ? `pasto sem água: não leva gado até furar um poço (${brl(L.WELL_COST)})` : `pasto para ${L.landCap(l)} bois (não serve para lavoura)`;
  return l.use === 'café' ? 'café arábica (não leva gado nem grãos)' : 'lavoura de soja, milho, laranja e cana (não leva gado)';
}
// avisos antes de comprar ou arrendar: o que a terra NÃO aceita e se ela resolve o que o jogador precisa
function landWarn(s, l) {
  const over = Math.max(0, L.heads(s) - L.capacity(s)), out = [];
  if (l.use === 'pasto') {
    if (l.water === 'sem água') out.push(`⚠️ Pasto SEM ÁGUA: não leva nenhum boi até você furar um poço artesiano (${brl(L.WELL_COST)}).`);
    out.push('⚠️ Pasto não aceita lavoura: aqui não se planta soja, milho, café, laranja nem cana.');
  } else {
    out.push(`⚠️ Terra de ${l.use}: NÃO leva gado${l.use === 'café' ? ' e só aceita café (nada de soja, milho, laranja ou cana)' : ' e não aceita café'}.`);
    if (over) out.push(`⚠️ Você tem ${int(over)} bois sem pasto (no boitel). Esta terra não resolve isso: procure uma oferta de pasto com água.`);
  }
  return out;
}
// selo da oferta: bate com o que você precisa?
function landMatch(s, l) {
  const over = Math.max(0, L.heads(s) - L.capacity(s));
  if (over && l.use === 'pasto' && l.water !== 'sem água') return `<p class="small good">✅ resolve ${int(Math.min(over, L.landCap(l)))} dos seus ${int(over)} bois no boitel</p>`;
  if (over && l.use !== 'pasto') return `<p class="small bad">❌ não leva gado: seus ${int(over)} bois no boitel continuam lá</p>`;
  return '';
}
// terra recém-comprada sem água: oferece furar o poço na hora, explicando o porquê (mesmo ato 'well' da lista de terras)
const offerWell = l => {
  if (!l || l.water !== 'sem água') return;
  if (!confirm(`💧 A terra é sua! Mas ela está SEM ÁGUA.

Sem água o gado não vive: o pasto de ${int(Math.round(l.ha))} ha não leva nenhum boi até furar um poço artesiano (bomba e caixa d'água inclusas).

Furar o poço agora por ${brl(L.WELL_COST)}? Com ele o pasto passa a levar ${int(Math.round(l.ha))} bois.

(Se preferir, fure depois em Terras → furar poço, pelo mesmo preço.)`)) return;
  const err = L.drillWell(S(), l); if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  note(`poço artesiano, ${l.region}`, -L.WELL_COST); confetti(40); say('💧 Poço furado: a terra agora tem água e o pasto leva gado.');
};
const landAsk = (s, l, head) => [head, `Serve para: ${useTxt(l)}.`, ...landWarn(s, l)].join('\n\n');
let offerUse = '';   // filtro das ofertas: '' (todas), pasto, lavoura ou café
function landCard(l, kind) {
  const s = S();
  const badge = { offer: ['à venda', 'gold'], own: [l.leasedOut ? 'arrendada a terceiros' : 'sua', l.leasedOut ? 'violet' : 'green'], rent: ['arrendada de terceiros', 'violet'] }[kind];
  const benefit = kind === 'own' && !l.leasedOut ? `<p class="small good">dá: ${esc(PK.label(PK.landPerk(l)))}</p>` : kind === 'offer' ? `<p class="small good">ao comprar: ${esc(PK.label(PK.landPerk(l)))}</p>` : '';
  const ri = kind === 'offer' ? REG_INFO[l.region] : null;
  const facts = [`${USE_ICON[l.use] || ''} ${l.use}`.trim(), l.water, ...(l.improv || [])].map(t => `<span class="tag tag--dark">${esc(t)}</span>`).join('')
    + (ri?.tag ? `<span class="tag ${ri.tag === 'saturada' ? 'tag--red' : 'tag--green'}" title="${ri.tag === 'saturada' ? 'muitos produtores aqui: risco de desvalorização' : ri.tag === 'pouco explorada' ? 'poucos jogadores nesta região: terra mais barata' : 'produto da região com pouca oferta'}">${ri.tag === 'saturada' ? '⚠️ região saturada' : ri.tag === 'pouco explorada' ? '🧭 pouco explorada' : '📈 produto em falta'}</span>` : '');
  let crop = '';
  if (kind !== 'offer' && !l.leasedOut && l.cane) {
    crop = caneBox(l);
  } else if (kind !== 'offer' && !l.leasedOut && l.orchard) {
    crop = orchardBox(l);
  } else if (kind !== 'offer' && !l.leasedOut && !l.crop && l.use === 'pasto') {
    crop = l.water === 'sem água'
      ? `<div class="crop"><span class="small bad">Pasto sem água: boi não fica aqui. ${kind === 'own' ? `Fure um poço artesiano para liberar ${int(Math.round(l.ha))} cabeças.` : 'O dono precisa furar um poço.'}</span>${kind === 'own' ? `<button class="btn btn--glass btn--sm" data-act="well" data-id="${l.id}">furar poço (${brl(L.WELL_COST)})</button>` : ''}</div>`
      : `<div class="crop"><span class="small">🐂 Pasto: aqui se cria gado, não se planta.</span></div>`;
  } else if (kind !== 'offer' && !l.leasedOut) {
    if (l.crop) {
      const c = L.CROPS[l.crop.type], k = Math.min(1, (c.months - l.crop.left + monthFrac()) / c.months);
      crop = `<div class="crop"><span class="small">${l.crop.seg ? '🛡️ ' : ''}${c.label} plantada${l.crop.seg ? ' com seguro' : ''}, colhe em ${l.crop.left} ${l.crop.left === 1 ? 'mês' : 'meses'} · previsão <b>≈ ${int(CTR.expect(l))} sacas</b> <span class="muted">(${int(CTR.expect(l) * CTR.LO)} a ${int(CTR.expect(l) * CTR.HI)})</span></span><span class="bar"><i style="transform:scaleX(${k.toFixed(3)})"></i></span>${eta(l.crop.left)}</div>`;
    } else {
      crop = `<div class="crop row"><label class="visually-hidden" for="crop-${l.id}">lavoura</label>
        ${kind === 'rent' && !L.hasVehicle(s, 'trator') ? '<span class="small muted">Terra arrendada: para plantar aqui você precisa de um trator (loja 21).</span>' : `<select class="input input--crop" id="crop-${l.id}">${Object.entries(L.CROPS).filter(([k]) => L.fits(l, k)).map(([k, c]) => { const w = L.sowWait(k, s.month); return `<option value="${k}"${w ? ' disabled' : ''}>${c.label}: ${w ? `fora da época, planta ${c.short} (abre em ${w} ${w === 1 ? 'mês' : 'meses'})` : `${brl(L.plantCost(s, k, l.ha, kind === 'rent'))} → ≈ ${int(Math.round(l.ha * c.yield * (kind === 'rent' ? 1 - L.RENT_SHARE : 1)))} sacas em ${c.months} meses`}</option>`; }).join('')}</select>
        <label class="check small" title="Seguro agrícola: +${Math.round(L.INSURE.premium * 100)}% no custo; se o clima derrubar a safra, cobre até ${Math.round(L.INSURE.cover * 100)}% da produção esperada"><input type="checkbox" id="seg-${l.id}"> seguro (+${Math.round(L.INSURE.premium * 100)}%)</label>${LBU.plantHint(s)}
        <button class="btn btn--glass btn--sm" data-act="plant" data-id="${l.id}">plantar</button>`}</div>${kind === 'own' && L.fits(l, 'laranja') ? `<button class="btn btn--glass btn--sm btn--orange" data-act="pm-plant" data-id="${l.id}">plantar pomar de laranja (${brl(l.ha * PM.ORANGE.plant)})</button><button class="btn btn--glass btn--sm btn--cane" data-act="cn-plant" data-id="${l.id}">plantar cana (${brl(l.ha * CN.CANE.plant)})</button>` : ''}`;
    }
  }
  const acts = kind === 'offer'
    ? `<button class="btn btn--gold" data-act="buy-land" data-id="${l.id}">comprar</button><button class="btn btn--glass" data-act="rent-land" data-id="${l.id}">arrendar</button>${(S().cards || []).length ? `<button class="btn btn--glass btn--sm" data-act="buy-land-cards" data-id="${l.id}">pagar com cartas</button>` : ''}`
    : kind === 'own'
      ? `<button class="btn btn--glass" data-act="lease" data-id="${l.id}" ${l.crop || l.orchard || l.cane ? 'disabled' : ''}>${l.leasedOut ? 'retomar' : 'arrendar a terceiros'}</button><button class="btn btn--glass" data-act="sell-land" data-id="${l.id}">vender</button>`
      : `<button class="btn btn--gold" data-act="buy-rented" data-id="${l.id}">comprar por ${brl(L.buyRentedPrice(l))}</button><button class="btn btn--glass" data-act="return-land" data-id="${l.id}" ${l.crop ? 'disabled' : ''}>devolver</button>`;
  const money = kind === 'rent' ? `${brl(l.value * L.RENT_PAY)}<small>/mês</small>` : brl(l.value);
  const sub = kind === 'own' && l.leasedOut ? `recebe ${brl(l.value * L.RENT_GET)}/mês` : kind === 'own' ? (l.cane ? 'canavial' : l.orchard ? 'pomar de laranja' : l.crop ? 'lavoura plantada' : useTxt(l)) : kind === 'offer' ? `arrendamento ${brl(l.value * L.RENT_PAY)}/mês, ${brl(l.value / l.ha)}/ha` : `aluguel ${brl(L.rentNow(l))}/mês (+${Math.round(L.RENT_RAISE * 100)}% a cada ano), já pagou ${brl(l.paid || 0)}, abate ${brl(L.rentCredit(l))} se comprar. Lavoura: só com trator, +20% de custo e ${Math.round(L.RENT_SHARE * 100)}% da safra vai para o dono.`;
  const t = satThumb(l), reg = L.region(l.region);
  return `<article class="lcard" data-pin="${l.id}">
    <button class="scene sat" data-act="map-lot" data-id="${l.id}" aria-label="ver o lote no mapa" style="background-image:url('${t.url}')">
      <span class="lotbox lotbox--${kind}" style="left:${50 - t.w / 2}%;top:${50 - t.h / 2}%;width:${t.w}%;height:${t.h}%"></span>
      <span class="tag tag--${badge[1]}">${badge[0]}</span><span class="tag tag--dark">${l.ha} ha</span>
      <span class="sat__coord">${l.lat.toFixed(4)}, ${l.lon.toFixed(4)}</span></button>
    <div class="lcard__body">
      <h4>${esc(l.region)}</h4><p class="muted small">perto de ${esc(reg.city)}</p>${reg.desc ? `<p class="small">${esc(reg.desc)}</p>` : ''}${kind !== 'own' ? `<p class="small land-use land-use--${l.use === 'café' ? 'cafe' : l.use}${l.use === 'pasto' && l.water === 'sem água' ? ' is-dry' : ''}"><b>${USE_ICON[l.use] || ''} serve para:</b> ${esc(useTxt(l))}</p>${kind === 'offer' ? landMatch(s, l) : ''}` : ''}
      <p class="price">${money}</p>
      <p class="muted small">${sub}</p>
      ${benefit}
      ${kind === 'own' && ['pivo', 'geada', 'brigada', 'greening'].some(k => gearOn(l, k)) ? `<div class="wm-seals">${['pivo', 'geada', 'brigada', 'greening'].filter(k => gearOn(l, k)).map(k => `<span class="wm-seal is-on">🛡️ ${GEAR[k].icon} ${GEAR[k].name}</span>`).join('')}</div>` : ''}
      <div class="facts">${facts}</div>
      ${crop}
      <div class="lcard__acts">${acts}</div>
    </div></article>`;
}

function renderTerras() {
  const s = S(), own = s.lands.filter(l => l.own), rent = s.lands.filter(l => !l.own);
  $('#lands').innerHTML = s.lands.length ? [...own.map(l => landCard(l, 'own')), ...rent.map(l => landCard(l, 'rent'))].join('')
    : '<p class="empty glass">Nenhuma terra ainda. Compre ou arrende uma das ofertas abaixo.</p>';
  $('#lands-sum').textContent = own.length ? `${own.reduce((a, l) => a + l.ha, 0)} ha próprios, valem ${brl(own.reduce((a, l) => a + l.value, 0))}` : '';
  const offs = s.offers.filter(o => !offerUse || o.use === offerUse);
  $('#offer-use').innerHTML = [['', 'todas'], ['pasto', '🐂 pasto (gado)'], ['lavoura', '🌱 lavoura'], ['café', '☕ café']].map(([k, n]) => `<button class="subtab${offerUse === k ? ' is-on' : ''}" data-act="of-use" data-id="${k}">${n} <small>${k ? s.offers.filter(o => o.use === k).length : s.offers.length}</small></button>`).join('');
  $('#offers').innerHTML = offs.length ? [...offs].sort((a, b) => a.value - b.value).map(o => landCard(o, 'offer')).join('') : `<p class="empty glass">${s.offers.length ? 'Nenhuma oferta desse tipo neste mês. Veja as outras ou espere o próximo mês.' : 'Sem ofertas neste mês.'}</p>`;
  drawLots();
}

let lmap, lots;
function initMap() {
  const LF = window.L;
  if (lmap || !LF) { lmap?.invalidateSize(); return; }
  lmap = LF.map('map', { zoomControl: true, worldCopyJump: true }).setView([-14, -51], 4);
  LF.tileLayer(`${SAT}/tile/{z}/{y}/{x}`, { maxZoom: 18, attribution: 'Imagens © Esri, Maxar, Earthstar Geographics' }).addTo(lmap);
  LF.tileLayer(`${LABELS}/tile/{z}/{y}/{x}`, { maxZoom: 18, opacity: 0.85 }).addTo(lmap);
  lots = LF.layerGroup().addTo(lmap);
  drawLots();
}
const LOT_ICON = { offer: '💰', own: '⭐', rent: '📜', pasto: '🐂', lavoura: '🌾', 'café': '☕', sede: '🏡' };
// cada produtor tem o seu emblema (figura + cor), igual em todo aparelho: dá para achar a pessoa no mapa
const EMB = ['🐂', '🌽', '🚜', '🐎', '☕', '🍊', '🐓', '🐖', '🌻', '🦅', '🐺', '🦁', '🐻', '🦊', '🐝', '🌵', '⛰️', '🌲', '💎', '👑', '⚓', '🔥', '🍇', '🥥', '🦬', '🐑', '🦚', '🐊', '🌙', '⚡', '🍀', '🎯'];
const hashS = t => [...String(t)].reduce((h, c) => (Math.imul(h, 31) + c.codePointAt(0)) >>> 0, 7);
const emblem = name => { const h = hashS(name); return { icon: EMB[h % EMB.length], bg: `hsl(${(h >>> 7) % 360} 65% 40%)` }; };
function lotPin(LF, lat, lon, icon, cls, tip, pop, bg) {
  const m = LF.marker([lat, lon], { icon: LF.divIcon({ className: '', html: `<span class="lpin ${cls}"${bg ? ` style="background:${bg}"` : ''}>${icon}</span>`, iconSize: [30, 30], iconAnchor: [15, 15] }) });
  m.bindTooltip(tip, tip.includes('atip') ? { direction: 'auto', offset: [14, 0], className: 'atip-wrap', opacity: 1 } : { direction: 'top', offset: [0, -14] });   // com foto: lado que couber
  if (pop) m.bindPopup(pop);
  return m;
}
// passar o mouse num lote: foto de satélite do lugar com a área inteira desenhada no tamanho real + comparação de tamanho
const sizeTxt = ha => { const f = Math.round(ha / 0.714), side = Math.sqrt(ha / 100); return `${int(ha)} ha · ${f >= 1 ? `${int(f)} ${f === 1 ? 'campo' : 'campos'} de futebol` : 'menos de um campo de futebol'} · ~${side >= 1 ? `${side.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km` : `${Math.round(side * 1000)} m`} de lado`; };
function areaTip(l, head) {
  if (!Number.isFinite(l.lat) || !(l.ha > 0)) return head;
  const t = satThumb(l);
  return `<div class="atip"><div class="atip__img" style="background-image:url('${t.url}')"><i style="width:${t.w}%;height:${t.h}%"></i></div><div class="atip__txt">${head}<br><span class="atip__size">${sizeTxt(l.ha)}</span></div></div>`;
}
// realça o lote no mapa enquanto o mouse está em cima (some ao sair)
let hoverArea = null;
function hoverOn(LF, l, color) { hoverOff(); if (!Number.isFinite(l.lat) || !(l.ha > 0)) return; hoverArea = LF.rectangle(lotBounds(l), { color: color || '#facc15', weight: 3, dashArray: '6 4', fillOpacity: 0.3, interactive: false }).addTo(lmap); }
function hoverOff() { if (hoverArea) { hoverArea.remove(); hoverArea = null; } }
function withArea(LF, m, l, color) { m.on('mouseover', () => hoverOn(LF, l, color)); m.on('mouseout', hoverOff); return m; }
let playerLands = [], playerLandsAt = 0, focusOwner = '';
function producers() {
  const out = new Map(), rows = G.rankRows?.(500) || [];
  for (const r of [...playerLands, ...RV.rivalLands()]) {
    if (!out.has(r.owner)) out.set(r.owner, { e: emblem(r.owner), lands: [], ha: 0, pid: r.pid || rows.find(x => x.name === r.owner)?.pid || '' });
    const P = out.get(r.owner); P.lands.push(r); P.ha += r.ha || 0;
  }
  return out;
}
// mostra no mapa todas as terras de um produtor
function showOwner(owner) {
  const LF = window.L, P = producers().get(owner); if (!lmap || !LF || !P) return;
  focusOwner = owner; drawLots();
  lmap.fitBounds(LF.latLngBounds(P.lands.map(l => [l.lat, l.lon])).pad(0.4), { maxZoom: 9 });
  const t = document.getElementById('map-title'); if (t) t.textContent = `terras de ${owner}`;
}
document.addEventListener('change', e => { if (e.target.id === 'map-find' && e.target.value) { showOwner(e.target.value); e.target.blur(); } });
function drawLots() {
  const LF = window.L;
  if (!lmap || !LF) return;
  lots.clearLayers();
  const css = getComputedStyle(document.documentElement);
  // fazendas dos outros produtores (jogadores de verdade, buscados na nuvem a cada 60 s, e os do mundo): cada um com o seu emblema
  const byOwner = producers();
  for (const [owner, P] of byOwner) {
    const pop = `<strong>${P.e.icon} ${esc(owner)}</strong><br>${P.lands.length} ${P.lands.length === 1 ? 'terra' : 'terras'} · ${int(P.ha)} ha<br><small>${P.lands.slice(0, 5).map(l => `${esc(l.use)}, ${esc(l.city || l.region)}`).join('<br>')}</small><br>
      <button class="btn btn--glass btn--sm" data-act="map-owner" data-id="${esc(owner)}">ver todas no mapa</button>${P.pid ? ` <button class="btn btn--gold btn--sm" data-profile="${esc(P.pid)}">ver perfil</button>` : ''}`;
    const fc = focusOwner ? (owner === focusOwner ? ' is-focus' : ' is-dim') : '';
    for (const r of P.lands) lots.addLayer(withArea(LF, lotPin(LF, r.lat, r.lon, P.e.icon, `lpin--prod${r.sede ? ' lpin--sede' : ''}${fc}`, areaTip(r, `<strong>${P.e.icon} ${esc(owner)}</strong><br>${r.ha} ha de ${esc(r.use)}${r.city ? `, perto de ${esc(r.city)}` : ''}<br><small>clique para ver as terras dele</small>`), pop, P.e.bg), r, P.e.bg));
  }
  const fd = document.getElementById('map-find');
  if (fd && !fd.matches(':focus')) fd.innerHTML = `<option value="">🔎 encontrar produtor (${byOwner.size})</option>` + [...byOwner].sort((a, b) => b[1].ha - a[1].ha).map(([o, P]) => `<option value="${esc(o)}">${P.e.icon} ${esc(o)} · ${P.lands.length} ${P.lands.length === 1 ? 'terra' : 'terras'}</option>`).join('');
  if (fd && !fd.matches(':focus')) fd.value = focusOwner;
  if (Date.now() - playerLandsAt > 60000) { playerLandsAt = Date.now(); Auth.mapLands?.().then(rows => { if (JSON.stringify(rows) !== JSON.stringify(playerLands)) { playerLands = rows; drawLots(); } }).catch(() => {}); }
  const me = esc(S().avatar?.name || 'você');
  const all = [...S().offers.map(l => [l, 'offer']), ...S().lands.map(l => [l, l.own ? 'own' : 'rent'])];
  for (const [l, kind] of all) {
    const color = css.getPropertyValue(KIND_COLOR[kind]).trim();
    const pop = `<strong>${esc(l.region)}</strong><br>${l.ha} ha, ${kind === 'offer' ? brl(l.value) : kind === 'own' ? 'sua' : 'arrendada'}<br><button class="btn btn--gold btn--sm" data-act="show-card" data-id="${l.id}">ver ficha</button>`;
    const tip = kind === 'offer' ? `<strong>À venda: ${brl(l.value)}</strong><br>${l.ha} ha de ${esc(l.use)}, ${esc(l.region)}` : `<strong>Dono: ${kind === 'own' ? me + ' (você)' : 'arrendada por você'}</strong><br>${l.ha} ha, ${esc(l.region)}`;
    const rect = LF.rectangle(lotBounds(l), { color, weight: 2, fillOpacity: 0.18 }).bindPopup(pop).bindTooltip(areaTip(l, tip), { sticky: true, direction: 'auto', className: 'atip-wrap', opacity: 1 });
    rect.on('mouseover', () => rect.setStyle({ weight: 4, fillOpacity: 0.38 })); rect.on('mouseout', () => rect.setStyle({ weight: 2, fillOpacity: 0.18 }));
    const pin = withArea(LF, lotPin(LF, l.lat, l.lon, LOT_ICON[kind], `lpin--${kind}`, areaTip(l, tip), pop), l, color);
    pin.on('click', () => lmap.flyToBounds(lotBounds(l), { padding: [80, 80], maxZoom: 16, duration: 1.6 }));
    rect.on('click', () => lmap.flyToBounds(lotBounds(l), { padding: [80, 80], maxZoom: 16, duration: 1.6 }));
    lots.addLayer(rect).addLayer(pin);
  }
}
function flyToLot(id) {
  const l = [...S().offers, ...S().lands].find(x => String(x.id) === String(id));
  if (!l) return;
  $('#p-terras').scrollIntoView({ behavior: RM.matches ? 'auto' : 'smooth' });
  initMap();
  lmap?.flyToBounds(lotBounds(l), { padding: [80, 80], maxZoom: 16, duration: RM.matches ? 0 : 1.8 });
  $('#map-title').textContent = `${l.region}, ${l.ha} ha`;
}

// ---------- gado ----------
// frigorífico de jogador escolhido em cada lote (a tela redesenha sem perder a escolha)
const abpPick = {};
document.addEventListener('change', e => { const t = e.target.closest?.('.abp__sel'); if (t) abpPick[t.id.slice(4)] = t.value; });
// o frigorífico mora na aba negócios (antes ficava no fim da aba gado)
function renderAbate() {
  const s = S(), ab = AB.ensure(s);
  $('#abate-box').innerHTML = ab.owned
    ? `<img src="assets/farm-frigorifico.webp" alt="" loading="lazy"><div><h3>seu frigorífico</h3>
      <p class="small">Abatidos este mês: <b>${ab.used} de ${AB.OWN.cap}</b> · paga ${Math.round(AB.OWN.premium * 100)}% a mais na arroba + couro ${brl(AB.OWN.hide)}/cabeça · custo fixo ${brl(AB.OWN.fixed)}/mês</p>
      <div class="row"><label class="field"><span>comprar boi gordo (480 kg) a ${brl(AB.fatPrice(s))} e abater</span><input class="input input--s" name="fat" type="number" min="1" max="${AB.capLeft(s)}" value="${Math.min(50, AB.capLeft(s))}" inputmode="numeric"></label>
        <button class="btn btn--gold btn--sm" data-act="ab-buyfat" ${AB.capLeft(s) ? '' : 'disabled'}>comprar e abater</button>
        <button class="btn btn--glass btn--sm" data-act="ab-sellplant">vender frigorífico ${brl(ab.value * 0.85)}</button></div>
      <div class="row ab-third"><label class="check"><input type="checkbox" data-ab-open ${ab.open === false ? '' : 'checked'}><span>abater gado de outros jogadores (terceirizar)</span></label>
        <label class="field"><span>sua taxa por cabeça</span><select class="input" data-ab-fee>${AB.FEES.map(f => `<option value="${f}" ${(ab.fee ?? AB.PLAYER.fee) === f ? 'selected' : ''}>${brl(f)}${f <= 35 ? ' (atrai mais)' : f >= 80 ? ' (só quem tem pressa)' : ''}</option>`).join('')}</select></label></div>
      <p class="small muted">Aberto, os outros jogadores abatem aqui (até ${AB.OWN.cap} cabeças deles por mês, separado do seu limite). Você recebe a taxa + o couro (${brl(AB.OWN.hide)}) de cada boi, mesmo desligado: o dinheiro entra quando você abrir o jogo. Precisa estar com a conta conectada.</p></div>`
    : `<img src="assets/farm-frigorifico.webp" alt="" loading="lazy"><div><h3>frigorífico próprio</h3>
      <p class="small">Sem frigorífico, o abate é em terceiros: ${Math.round(AB.THIRD.premium * 100)}% a mais que vender vivo, menos ${brl(AB.THIRD.cost)} por cabeça. Com o seu: ${Math.round(AB.OWN.premium * 100)}% a mais + couro, até ${AB.OWN.cap} bois por mês, dá para comprar boi gordo pronto para abater e ainda terceirizar o abate para outros jogadores, cobrando taxa por cabeça.</p>
      <button class="btn btn--gold" data-act="ab-build">construir frigorífico (${brl(AB.OWN.price)})</button></div>`;
}
function renderGado() {
  const s = S(), n = L.heads(s), cap = L.capacity(s); AB.ensure(s);
  const avg = n ? s.herd.reduce((a, h) => a + h.heads * h.kg, 0) / n : 0;
  $('#herd-stats').innerHTML = [
    ['cabeças', int(n)], ['pasto livre', `${int(Math.max(0, cap - n))} de ${int(cap)}`], ['peso médio', n ? `${int(avg)} kg` : '—'], ['valor do rebanho', brl(L.herdValue(s))],
  ].map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  $('#herd-warn').hidden = n <= cap;
  $('#herd-warn').textContent = `${int(n - cap)} bois estão num hotel de gado, porque seu pasto não tem lugar para todos. Você paga R$ ${L.BOITEL_COST} por boi por mês e eles engordam só ${L.BOITEL_GAIN} kg. Compre ou arrende mais terra de pasto para parar de pagar.`;
  $('#herd-now').textContent = cap <= 0
    ? (n ? 'Agora: você não tem pasto, então seus bois estão no hotel de gado (pago). Passo 1: consiga uma terra de pasto.' : 'Agora: você não tem pasto nem bois. Comece pelo passo 1, ou compre bezerros já (vão para o hotel de gado).')
    : n > cap ? `Agora: seu pasto tem ${int(cap)} lugares e você tem ${int(n)} bois. Faltam ${int(n - cap)} lugares, compre mais terra de pasto.`
    : `Agora: seu pasto tem ${int(cap)} lugares e ${int(cap - n)} estão livres. Pode comprar até ${int(cap - n)} bezerros sem pagar hotel.`;
  $('#calf-price').textContent = `${brl(s.prices.bezerro)} por bezerro de 180 kg${L.hasVehicle(s, 'caminhao') ? '. Seu caminhão leva o gado sem taxa.' : ''}`;
  $('#herd').innerHTML = s.herd.length ? s.herd.map((h, i) => {
    const val = h.heads * L.arrobas(h.kg) * s.prices.arroba, k = Math.min(1, (h.kg - 180) / (450 - 180));
    const own = Math.min(h.heads, AB.capLeft(s)), third = h.heads - own;   // o que passa das vagas do mês vai para terceiros
    return `<article class="glass hcard">
      <img class="hcard__photo" src="assets/${k >= 1 ? 'farm-pasto2' : 'farm-pasto'}.webp" alt="" loading="lazy">
      <div class="hcard__top"><h4>lote ${i + 1}</h4><span class="tag ${k >= 1 ? 'tag--green' : 'tag--dark'}">${k >= 1 ? (h.kg >= L.KG_MAX ? `parou de engordar (${L.KG_MAX} kg)` : `pronto para abate, ${int(h.kg)} kg`) : `${int(h.kg)} kg`}</span></div>
      <p class="price">${brl(val)}</p>
      <p class="muted small">${h.heads} cabeças, ${L.arrobas(h.kg).toFixed(1)} @ cada</p>
      <div class="bar" role="img" aria-label="${Math.round(k * 100)}% do peso de abate"><i style="transform:scaleX(${k})"></i></div>${eta(k >= 1 ? 0 : Math.ceil((450 - h.kg) / (L.capacity(s) >= L.heads(s) ? 18 : 22)), 'pronto para abate')}
      <div class="herd-acts"><button class="btn btn--glass btn--sm" data-act="sell-herd" data-id="${h.id}">revender vivo ${brl(h.heads * AB.perHead(s, h.kg, 'vivo', L.cattleFee(s)) * PK.mult(s, 'cattle'))}</button>
        <button class="btn btn--gold btn--sm" data-act="ab-kill" data-id="${h.id}">abater ${brl(own * AB.perHead(s, h.kg, 'proprio') + third * AB.perHead(s, h.kg, 'terceiros'))}</button>
        ${own && third ? `<button class="btn btn--gold btn--sm" data-act="ab-killown" data-id="${h.id}">abater só ${int(own)} no seu frigorífico ${brl(own * AB.perHead(s, h.kg, 'proprio'))}</button>` : ''}
        ${(() => { const ps = FN.options(h.heads); if (!ps.length) return ''; const pay = p => brl(h.heads * AB.perHead(s, h.kg, 'jogador', p.fee));
          return ps.length === 1 ? `<button class="btn btn--gold btn--sm" data-act="ab-killp" data-id="${h.id}" data-owner="${esc(ps[0].owner)}">abater no frigorífico de ${esc(ps[0].owner_name)} ${pay(ps[0])}</button>`
            : `<span class="abp"><label class="visually-hidden" for="abp-${h.id}">frigorífico de jogador</label><select class="input abp__sel" id="abp-${h.id}">${ps.map(p => `<option value="${esc(p.owner)}"${abpPick[h.id] === p.owner ? ' selected' : ''}>${esc(p.owner_name)} · taxa ${brl(p.fee)}/cab. · você recebe ${pay(p)} · ${int(p.left)} vagas</option>`).join('')}</select><button class="btn btn--gold btn--sm" data-act="ab-killp" data-id="${h.id}">abater no frigorífico escolhido</button></span>`; })()}</div>
      <p class="small muted">${!third ? 'abate no seu frigorífico (com couro)' : own ? `${int(own)} no seu frigorífico (com couro) e ${int(third)} em terceiros: o seu abate ${AB.OWN.cap} por mês` : s.abate?.owned ? 'seu frigorífico lotou este mês: abate em terceiros' : 'abate em frigorífico de terceiros'}</p></article>`;
  }).join('') : '<p class="empty glass">Você ainda não tem bois. Compre bezerros no leilão acima: se tiver pasto, eles vão para lá sozinhos.</p>';
}

// ---------- canavial ----------
function renderCana() {
  const s = S(); CN.ensure(s);
  const own = s.lands.filter(l => l.own), cn = own.filter(l => l.cane), free = own.filter(l => CN.canPlant(l));
  const ha = cn.reduce((t, l) => t + l.ha, 0), care = cn.filter(l => l.cane.care).reduce((t, l) => t + l.ha * CN.CANE.care, 0);
  const next = cn.length ? Math.min(...cn.map(l => CN.nextCut(l.cane))) : 0;
  $('#cn-stats').innerHTML = [['canaviais', cn.length], ['hectares', `${int(ha)} ha`], ['tratos por mês', brl(care)], ['próximo corte', cn.length ? `em ${next} ${next === 1 ? 'mês' : 'meses'}` : '—']]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  const p = s.prices.cana, pv = s.prev?.cana ?? p, ch = pv ? (p / pv - 1) * 100 : 0, hv = s.caneHarvester;
  $('#cn-logi').innerHTML = `<div><span class="muted small">usina paga pela tonelada</span><strong>${brl(p)} <small class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(1)}%</small></strong></div>
    <div><span class="muted small">corte</span><strong>${hv ? `colhedora própria ${brl(CN.LOGI.cutOwn)}/t` : `terceirizado ${brl(CN.LOGI.cutThird)}/t`}</strong></div>
    <div><span class="muted small">frete</span><strong>R$ ${CN.LOGI.freightKm.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/t por km${(s.cars || []).some(c => c.model === 'scania') ? ' · seu caminhão: −35%' : ''}</strong></div>
    ${hv ? `<button class="btn btn--glass btn--sm" data-act="cn-sellharv">vender colhedora ${brl(hv.value * 0.85)}</button>` : `<button class="btn btn--gold btn--sm" data-act="cn-buyharv">comprar colhedora (${brl(CN.HARVESTER.price)})</button>`}`;
  $('#cn-list').innerHTML = cn.length ? cn.map(l => `<article class="glass pm-card"><p class="small muted">${esc(l.region)} · perto de ${esc(L.region(l.region).city)}</p>${caneBox(l)}</article>`).join('')
    : '<p class="empty glass">Nenhum canavial ainda. Plante numa das suas terras abaixo.</p>';
  $('#cn-free').innerHTML = free.length ? free.map(l => { const lg = CN.logistics(s, l); return `<article class="glass pm-freecard"><div><b>${esc(l.region)}</b><span class="small muted">${l.ha} ha · usina a ${lg.km} km · logística ${brl(lg.total)}/t</span></div>
      <button class="btn btn--glass btn--cane btn--sm" data-act="cn-plant" data-id="${l.id}">plantar cana (${brl(l.ha * CN.CANE.plant)})</button></article>`; }).join('')
    : `<p class="empty glass">${own.length ? 'Nenhuma terra de lavoura livre: pasto e terra de café não levam cana, e as de lavoura já estão ocupadas ou arrendadas.' : 'Você ainda não tem terra própria. Compre uma na aba terras: canavial só na terra própria.'} <button class="btn btn--glass btn--sm" data-tab-go="terras">ir para terras</button></p>`;
}

// ---------- pomar de laranja ----------
function renderPomar() {
  const s = S(); PM.ensure(s);
  const own = s.lands.filter(l => l.own), orch = own.filter(l => l.orchard), free = own.filter(l => PM.canPlant(l));
  const ha = orch.reduce((t, l) => t + l.ha, 0), spray = orch.filter(l => l.orchard.spray).reduce((t, l) => t + PM.sprayCost(s, l), 0);
  const next = orch.length ? Math.min(...orch.map(l => PM.nextHarvest(l.orchard))) : 0;
  $('#pm-stats').innerHTML = [['pomares', orch.length], ['hectares', `${int(ha)} ha`], ['defensivo por mês', brl(spray)], ['próxima colheita', orch.length ? `em ${next} ${next === 1 ? 'mês' : 'meses'}` : '—'],
    ...['pulv', 'plataforma'].map(m => { const n = PM.machines(s, m), need = PM.need(s, m), cov = PM.coverage(s, m); return [m === 'pulv' ? 'pulverizadores' : 'plataformas', `${n} de ${need} · ${m === 'pulv' ? `−${Math.round(PM.SPRAY_CUT * cov * 100)}% defensivo` : `+${Math.round(PM.HARVEST_PLUS * cov * 100)}% laranja`}`]; })]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  const p = s.prices.laranja, pv = s.prev?.laranja ?? p, ch = pv ? (p / pv - 1) * 100 : 0, stock = s.stock.laranja || 0;
  $('#pm-sell').innerHTML = `<div><span class="muted small">no armazém</span><strong>${int(stock)} caixas</strong></div>
    <div><span class="muted small">preço da caixa (40,8 kg)</span><strong>${brl(p)} <small class="${ch >= 0 ? 'good' : 'bad'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(1)}%</small></strong></div>
    <button class="btn btn--gold" data-act="pm-sellall" ${stock ? '' : 'disabled'}>vender tudo por ${brl(p * (1 - L.MARKET_FEE) * (Math.min(stock, Math.floor(s.colhido?.laranja || 0)) * PK.mult(s, 'laranja') + Math.max(0, stock - Math.floor(s.colhido?.laranja || 0))))}</button>`;
  $('#pm-list').innerHTML = orch.length ? orch.map(l => `<article class="glass pm-card"><p class="small muted">${esc(l.region)} · perto de ${esc(L.region(l.region).city)}</p>${orchardBox(l)}</article>`).join('')
    : '<p class="empty glass">Nenhum pomar ainda. Plante numa das suas terras abaixo.</p>';
  $('#pm-free').innerHTML = free.length ? free.map(l => `<article class="glass pm-freecard"><div><b>${esc(l.region)}</b><span class="small muted">${l.ha} ha · ${esc(l.use)}</span></div>
      <button class="btn btn--glass btn--orange btn--sm" data-act="pm-plant" data-id="${l.id}">plantar pomar (${brl(l.ha * PM.ORANGE.plant)})</button></article>`).join('')
    : `<p class="empty glass">${own.length ? 'Nenhuma terra de lavoura livre: pasto e terra de café não levam laranja, e as de lavoura já estão ocupadas ou arrendadas.' : 'Você ainda não tem terra própria. Compre uma na aba terras: pomar só na terra própria.'} <button class="btn btn--glass btn--sm" data-tab-go="terras">ir para terras</button></p>`;
}

// ---------- granja ----------
const grStage = age => age < 1 ? ['pintinhos', 'granja-pintinhos'] : age === 1 ? ['crescendo', 'granja-galpao'] : age === 2 ? ['no ponto de abate', 'granja-frangos'] : ['passou do ponto', 'granja-frangos'];
function renderGranja() {
  const s = S(), g = GR.ensure(s), lots = g.lots, birds = lots.reduce((t, l) => t + l.birds, 0);
  $('#gr-stats').innerHTML = [['galpões', g.houses.length], ['aves alojadas', int(birds)], ['valor dos lotes', brl(lots.reduce((t, l) => t + GR.lotValue(s, l), 0))], ['valor dos galpões', brl(g.houses.reduce((t, x) => t + x.value, 0))]]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  const pr = (k, label, unit, dec) => { const p = s.prices[k], pv = s.prev?.[k] ?? p, ch = pv ? (p / pv - 1) * 100 : 0;
    return `<div class="gr-price"><span class="muted small">${label}</span><strong>R$ ${p.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec })}<small> ${unit}</small></strong><span class="${ch >= 0 ? 'good' : 'bad'} small">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(1)}%</span></div>`; };
  $('#gr-prices').innerHTML = pr('frango', 'frango vivo (frigorífico paga)', '/kg', 2) + pr('pintinho', 'pintinho de 1 dia', '/cabeça', 2) + pr('racao', 'ração', '/kg', 2);
  $('#gr-houses').innerHTML = g.houses.length ? g.houses.map(hs => {
    const H = GR.HOUSES[hs.type], l = GR.lotOf(s, hs.id);
    if (!l) return `<article class="glass grcard"><img class="grcard__img" src="assets/${H.img}.webp" alt="" loading="lazy">
      <div class="grcard__body"><div class="hcard__top"><h4>${H.label}</h4><span class="tag tag--dark">vazio</span></div>
      <p class="small muted">até ${int(H.cap)} aves · conversão ${H.conv.toString().replace('.', ',')} kg de ração por kg · mortalidade ${(H.mort * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%/mês</p>
      <div class="row"><label class="field"><span>pintinhos</span><input class="input input--s" id="gr-q-${hs.id}" type="number" min="100" step="100" max="${H.cap}" value="${H.cap}" inputmode="numeric"></label>
        <label class="check small"><input type="checkbox" id="gr-v-${hs.id}" checked><span>vacinar (R$ ${GR.VACCINE.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/ave)</span></label></div>
      <p class="small">custo do alojamento: <b>${brl(GR.housingCost(s, H.cap, true))}</b> para ${int(H.cap)} pintinhos (pago 1 vez). Depois, em cada fechamento do mês, vêm a ração e a energia.</p>
      <div class="row"><button class="btn btn--gold" data-act="gr-house" data-id="${hs.id}">alojar pintinhos</button><button class="btn btn--glass btn--sm" data-act="gr-sellhouse" data-id="${hs.id}">vender galpão ${brl(Math.round(hs.value * GR.HOUSE_RESALE))}</button></div></div></article>`;
    const [stage, img] = grStage(l.age), kg = GR.kgAt(l.age), k = Math.min(1, (l.age + (l.age < 2 ? monthFrac() : 0)) / 2);
    return `<article class="glass grcard${l.age >= 3 ? ' is-late' : l.age === 2 ? ' is-ready' : ''}"><img class="grcard__img" src="assets/${img}.webp" alt="" loading="lazy">
      <div class="grcard__body"><div class="hcard__top"><h4>${H.label}</h4><span class="tag ${l.age === 2 ? 'tag--green' : l.age >= 3 ? 'tag--red' : 'tag--dark'}">${stage}</span></div>
      <p class="price">${brl(GR.lotValue(s, l))}</p>${l.cost != null ? `<p class="small">gasto no lote até agora: <b>${brl(l.cost)}</b> · se vender hoje: <b class="${GR.lotValue(s, l) - l.cost >= 0 ? 'good' : 'bad'}">${brl(GR.lotValue(s, l) - l.cost)}</b></p>` : ''}
      <p class="small muted">${int(l.birds)} aves de ${int(l.start)} alojadas · ${kg.toString().replace('.', ',')} kg cada · ${l.age} ${l.age === 1 ? 'mês' : 'meses'}${l.vac ? ' · vacinado' : ' · sem vacina'}${l.events.length ? ` · ${l.events.join(', ')}` : ''}</p>
      <div class="bar" role="img" aria-label="${Math.round(k * 100)}% do peso de abate"><i style="transform:scaleX(${k.toFixed(3)})"></i></div>${eta(2 - l.age, l.age === 2 ? 'ponto de venda' : '')}
      <p class="small">${l.age < 1 ? 'Pintinhos recém-chegados: ainda sem peso de venda.' : l.age === 1 ? 'Ainda dá para engordar mais um mês: o melhor preço por ave é no 2º mês.' : l.age === 2 ? 'Ponto certo de venda!' : 'Passou do ponto: come muito ração e quase não ganha peso. Venda logo.'}</p>
      <button class="btn ${l.age >= 2 ? 'btn--gold' : 'btn--glass'}" data-act="gr-sell" data-id="${l.id}" ${l.age < 1 ? 'disabled' : ''}>vender lote ao frigorífico</button></div></article>`;
  }).join('') : '<p class="empty glass">Nenhum galpão ainda. Construa o primeiro abaixo.</p>';
  $('#gr-shop').innerHTML = Object.entries(GR.HOUSES).map(([k, H]) => `<article class="glass grcard"><img class="grcard__img" src="assets/${H.img}.webp" alt="" loading="lazy">
    <div class="grcard__body"><h4>${H.label}</h4><p class="price">${brl(H.price)}</p>
    <p class="small muted">até ${int(H.cap)} aves · conversão ${H.conv.toString().replace('.', ',')} · mortalidade ${(H.mort * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%/mês${H.heat ? ' · sofre com calor' : ' · climatizado, sem onda de calor'}</p>
    <button class="btn btn--gold" data-act="gr-buy" data-id="${k}">construir</button></div></article>`).join('');
}

// ---------- mercado ----------
const GOODS = { soja: 'soja', milho: 'milho', cafe: 'café', laranja: 'laranja', cana: 'cana-de-açúcar', arroba: 'boi gordo', bezerro: 'bezerro', frango: 'frango vivo', suino: 'suíno vivo', ouro: 'ouro' };
const PHOTO = { soja: 'farm-soja', milho: 'farm-colheita', cafe: 'farm-cafe', laranja: 'farm-laranja', arroba: 'farm-pasto2', bezerro: 'farm-bezerro', suino: 'barn-medio', ouro: 'photo-chips', cana: 'mk-cana', frango: 'granja-frangos', pintinho: 'granja-pintinhos', racao: 'granja-aviario' };
const UNIT = { soja: 'saca 60 kg', milho: 'saca 60 kg', cafe: 'saca 60 kg', laranja: 'caixa 40,8 kg', arroba: 'arroba', bezerro: 'cabeça', suino: 'kg vivo', ouro: 'kg', cana: 'tonelada', frango: 'kg vivo', pintinho: 'cabeça', racao: 'kg' };
const NOTE = { ouro: 'Preço pago pelo ouro da única mina do jogo.', suino: 'Preço do lote de suínos (aba suínos).', arroba: 'Preço da venda do seu gado (aba gado).', bezerro: 'Preço do leilão de bezerros (aba gado).', cana: 'Pago pela usina no corte (aba cana).', frango: 'Preço do lote na venda (aba granja).', pintinho: 'Custo para alojar (aba granja).', racao: 'Maior custo da granja.' };
function mkLive() {
  const now = Live.now();
  $('#mk-live').innerHTML = Object.entries(MK.ASSETS).map(([k, a]) => { const ch = MK.change(k, now) * 100; return `<div class="mk-live__i"><span class="muted small">${a.name} · ${a.ticker}</span><strong>${a.unit === 'R$' ? 'R$ ' : ''}${MK.fmt(k, MK.price(k, now))}${a.unit !== 'R$' ? ` <small>${a.unit}</small>` : ''}</strong><span class="delta ${ch >= 0 ? 'is-up' : 'is-down'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch).toFixed(2)}% na hora</span></div>`; }).join('');
}
setInterval(() => { if (!$('#p-mercado')?.hidden) mkLive(); }, 3000);
// contratos de exportação: ofertas do mês (iguais para todos) e os seus contratos abertos
// calculadora da safra: valor -> hectares -> sacas (terra própria, ano normal)
const sfCalc = { v: 600000, g: 'cafe' };
function sfOut(s) {
  const k = CTR.CROP_OF[sfCalc.g], c = L.CROPS[k], perHa = L.plantCost(s, k, 1), ha = Math.floor((Number(sfCalc.v) || 0) / perHa), sacas = ha * c.yield;
  const free = (s.lands || []).filter(l => l.own && !l.crop && !l.leasedOut && !l.orchard && !l.cane).reduce((t, l) => t + l.ha, 0);
  return ha < 1 ? `Com ${brl(Number(sfCalc.v) || 0)} não dá para plantar 1 hectare de ${CTR.GOODS[sfCalc.g].label} (${brl(perHa)} por hectare).`
    : `${brl(Number(sfCalc.v))} plantam <b>${int(ha)} ha</b> de ${CTR.GOODS[sfCalc.g].label} (${brl(perHa)}/ha) e rendem <b class="good">≈ ${int(sacas)} sacas</b> (de ${int(sacas * CTR.LO)} a ${int(sacas * CTR.HI)} conforme o clima), colhidas em <b>${c.months} meses</b> (só contam para contrato se couberem no armazém: hoje cabem mais ${int(NG.room(s, sfCalc.g))} sacas). Valem ≈ ${brl(sacas * (s.prices?.[sfCalc.g] || 0))} no preço de hoje. ${free >= ha ? `Você tem ${int(free)} ha livres de terra própria.` : `<span class="bad">Você tem só ${int(free)} ha livres de terra própria: compre ou libere terra.</span>`}`;
}
document.addEventListener('input', e => { if (e.target.id !== 'sf-v' && e.target.id !== 'sf-g') return; sfCalc.v = Number($('#sf-v')?.value) || 0; sfCalc.g = $('#sf-g')?.value || 'cafe'; const o = $('#sf-out'); if (o) o.innerHTML = sfOut(S()); });
document.addEventListener('change', e => { if (e.target.id === 'sf-g') { sfCalc.g = e.target.value; const o = $('#sf-out'); if (o) o.innerHTML = sfOut(S()); } });
function renderContratos(s) {
  if (document.activeElement?.closest?.('.sf-calc')) return;   // digitando na calculadora: não redesenha embaixo do dedo
  CTR.ensure(s);
  const box = $('#ctx'); if (!box) return;
  const left = c => c.due - s.month, gl = g => CTR.GOODS[g].label, FC = CTR.forecast(s), IMG = { soja: 'farm-soja', milho: 'farm-colheita', cafe: 'farm-cafe' };
  // barra de quanto o contrato dá para cumprir até o prazo: verde = armazém, amarelo = lavoura que colhe a tempo
  const fitBar = (c, ml) => { const F = CTR.fit(s, c, ml), a = Math.min(1, F.ready / c.qty), b = Math.min(1 - a, F.field / c.qty);
    const t1 = v => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    const arm = F.ready >= c.qty ? '' : F.spaceShort ? `<small class="sf-arm bad">📦 <b>falta armazém:</b> o contrato precisa de ${t1(F.needT)} t e só cabem mais ${int(F.room)} sacas (${t1(F.roomT)} t livres de ${t1(F.capT)} t). Compre ou alugue um galpão na aba negócios: colheita sem espaço é vendida na hora com desconto e <b>não conta</b> para o contrato.</small>`
      : `<small class="sf-arm">📦 para entregar, as sacas precisam estar no seu armazém: este contrato ocupa ${t1(F.needT)} t e você tem ${t1(F.roomT)} t livres.</small>`;
    const verdict = F.ready >= c.qty ? '<b class="good">✔ já tem tudo no armazém</b>' : F.spaceShort && F.ready + F.field + F.lost >= c.qty ? '<b class="bad">⚠️ a colheita dá, mas não cabe no armazém</b>' : F.ok ? `<b class="good">✔ dá para cumprir</b> <small class="muted">${F.safe ? '' : '(se o clima ajudar)'}</small>`
      : F.inTime ? `<b class="bad">faltam ≈ ${int(F.need)} sacas</b> <small class="muted">plante ≈ ${int(F.ha)} ha de ${CTR.GOODS[c.good].label} (${brl(F.cost)}): ${F.wait ? `a janela de plantio abre em ${F.wait} ${F.wait === 1 ? 'mês' : 'meses'}, colhe em ${F.growMonths}` : `colhe em ${F.growMonths} meses`}</small>`
      : `<b class="bad">faltam ≈ ${int(F.need)} sacas</b> <small class="muted">${CTR.GOODS[c.good].label} leva ${F.growMonths} meses para colher: só com o que já está plantado ou no armazém</small>`;
    return `<div class="sf-fit"><span class="sf-fit__bar" aria-hidden="true"><i class="is-ready" style="width:${(a * 100).toFixed(1)}%"></i><i class="is-field" style="width:${(b * 100).toFixed(1)}%"></i></span>
      <small>até o prazo você terá <b>${int(F.have)}</b> de ${int(c.qty)} sacas (${int(F.ready)} no armazém${F.field ? ` + ≈ ${int(F.field)} da lavoura` : ''}${F.lost ? `; ≈ ${int(F.lost)} sacas da lavoura não cabem no armazém e serão vendidas na colheita` : ''})</small>${verdict}${arm}</div>`; };
  const panel = Object.entries(FC).filter(([g, f]) => f.ready || f.fields.length || s.contracts.some(c => c.good === g)).map(([g, f]) => `<article class="sf-card">
      <img src="assets/${IMG[g]}.webp" alt="" loading="lazy"><div class="sf-card__body"><h5>${gl(g)}</h5>
      <p class="sf-num"><b>${int(f.ready)}</b><small>sacas prontas para exportar</small></p>
      ${f.fields.length ? `<p class="sf-num sf-num--field"><b>≈ ${int(f.mid)}</b><small>sacas no campo · ${int(f.ha)} ha (de ${int(f.mid * CTR.LO)} a ${int(f.mid * CTR.HI)} conforme o clima)</small></p>
      <ul class="sf-list">${f.fields.slice(0, 4).map(x => `<li><span>${esc(x.region)} · ${int(x.ha)} ha${x.seg ? ' 🛡️' : ''}</span><span>≈ ${int(x.mid)} sacas · ${x.left <= 0 ? 'colhe na virada' : `colhe em ${x.left} ${x.left === 1 ? 'mês' : 'meses'}`}</span></li>`).join('')}${f.fields.length > 4 ? `<li class="muted"><span>+${f.fields.length - 4} lavouras</span></li>` : ''}</ul>` : '<p class="small muted">nada plantado agora</p>'}
      </div></article>`).join('');
  const mine = s.contracts.map(c => { const r = CTR.ready(s, c.good), ok = r >= c.qty;
    return `<article class="glass ctx ctx--mine"><div class="ctx__h"><b>${esc(c.trader)}</b><span class="tag ${left(c) <= 1 ? 'tag--red' : 'tag--gold'}">vence em ${left(c)} ${left(c) === 1 ? 'mês' : 'meses'}</span></div>
      <p>${int(c.qty)} sacas de ${gl(c.good)} a <b>${brl(c.price)}</b> a saca · total <b class="good">${brl(c.qty * c.price)}</b></p>
      ${fitBar(c, Math.max(0, left(c)))}
      <div class="row"><button class="btn ${ok ? 'btn--gold' : 'btn--glass'} btn--sm" data-act="ctx-deliver" data-id="${esc(c.id)}" ${ok ? '' : 'disabled'}>entregar</button>
      <button class="btn btn--glass btn--sm" data-act="ctx-quit" data-id="${esc(c.id)}">${CTR.freeQuit(s, c) ? 'desistir sem multa' : `desistir (multa ${brl(c.qty * c.price * CTR.FINE)})`}</button></div></article>`; }).join('');
  const offs = CTR.offers(s.month || 1, s.prices).filter(o => !s.contracts.some(c => c.id === o.id)).map(o => `<article class="glass ctx"><div class="ctx__h"><b>${esc(o.trader)}</b><span class="tag tag--green">+${(o.prem * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}% sobre o dia</span></div>
      <p>Compra <b>${int(o.qty)} sacas de ${gl(o.good)}</b> a <b>${brl(o.price)}</b> a saca, entrega em até <b>${o.months} meses</b>.</p>
      <p class="small muted">total ${brl(o.qty * o.price)} · se não entregar: multa de ${brl(o.qty * o.price * CTR.FINE)}</p>${fitBar(o, o.months)}
      <button class="btn btn--glass btn--sm" data-act="ctx-accept" data-id="${esc(o.id)}" ${s.contracts.length >= CTR.MAX_ACTIVE ? 'disabled' : ''}>fechar contrato</button></article>`).join('');
  box.innerHTML = `<section class="sf"><div class="sf__head"><h4>📊 sua safra para exportação</h4><small class="muted">só conta produção própria (colhida por você) e guardada no seu armazém: colheita que não cabe é vendida na hora e não serve para contrato. Previsão de ano normal; seca ou geada podem derrubar a colheita.</small></div>
    ${panel ? `<div class="sf__grid">${panel}</div>` : '<p class="small muted">Você ainda não tem soja, milho ou café colhidos nem plantados. Plante na aba terras: cada opção mostra quantas sacas o dinheiro vai render.</p>'}
    <div class="sf-calc"><b>🧮 quanto o seu dinheiro rende em sacas?</b><div class="row"><label class="visually-hidden" for="sf-v">valor para plantar</label><input class="input" id="sf-v" type="number" min="0" step="10000" inputmode="numeric" value="${sfCalc.v}">
      <label class="visually-hidden" for="sf-g">produto</label><select class="input" id="sf-g">${Object.keys(CTR.GOODS).map(g => `<option value="${g}"${sfCalc.g === g ? ' selected' : ''}>${gl(g)}</option>`).join('')}</select></div><p class="small" id="sf-out">${sfOut(s)}</p></div></section>${mine ? `<h4>seus contratos</h4><div class="cards cards--3">${mine}</div>` : ''}<h4>propostas deste mês</h4><div class="cards cards--3">${offs || '<p class="muted small">Você já fechou todas as propostas deste mês. Novas chegam no próximo mês do mundo.</p>'}</div>`;
}
function renderMercado() {
  const s = S();
  mkLive();
  GR.ensure(s); PM.ensure(s); CN.ensure(s); SU.ensure(s); MI.ensure(s);
  $('#goods').innerHTML = Object.entries(GOODS).filter(([k]) => s.prices[k] ?? GR.PRICES[k]).map(([k, label]) => {
    const p = s.prices[k] ?? GR.PRICES[k], pv = s.prev?.[k] ?? p, ch = (p / pv - 1) * 100, trade = k in s.stock && k !== 'cana';
    const money = v => (v < 100 ? `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : brl(v));
    return `<article class="glass hcard mcard">
      <img class="hcard__photo" src="assets/${PHOTO[k]}.webp" alt="" loading="lazy">
      <div class="hcard__top"><h4>${label}</h4><span class="delta ${ch > 0 ? 'is-up' : ch < 0 ? 'is-down' : ''}">${ch > 0 ? '▲' : ch < 0 ? '▼' : '='} ${Math.abs(ch).toFixed(1)}%</span></div>
      <p class="price">${money(p)}<small> / ${UNIT[k]}</small></p>
      ${trade ? `<p class="muted small">no armazém: ${int(s.stock[k])} sacas, valem ${brl(s.stock[k] * s.prices[k])}</p>
      <div class="row"><label class="visually-hidden" for="q-${k}">quantidade de ${label}</label>
        <input class="input input--s" id="q-${k}" name="q-${k}" type="number" min="1" value="${Math.max(10, s.stock[k])}" inputmode="numeric">
        <button class="btn btn--glass" data-act="buy-good" data-id="${k}">comprar</button>
        <button class="btn btn--glass" data-act="sell-good" data-id="${k}">vender</button></div>`
      : `<p class="muted small">${NOTE[k] || ''}</p>`}
    </article>`;
  }).join('');
}

// ---------- concessionária: fotos reais, nomes de paródia ----------
// ficha do veículo na loja: tudo o que ele faz e custa (estilo do cartão: agro, frota pesada ou garagem)
const vStyle = c => (c.type === 'maquina' ? 'agro' : c.type === 'trator' || c.type === 'caminhao' ? 'heavy' : 'car');
const V_TAG = { agro: '🌱 linha agrícola', heavy: '🚜 frota pesada', car: '🏁 showroom' };
function vInfo(id, c) {
  const pros = [], notes = [], perk = PK.label(PK.CAR_PERKS[id]), cut = L.MACH_PLANT[id], multi = !!PM.COVER[id] || c.crop === 'ouro';
  if (c.perk) pros.push(c.perk);
  if (perk) pros.push(perk);
  if (!pros.length) pros.push('carro de passeio: sem vantagem no jogo, só status e garagem');
  if (cut) notes.push(c.type === 'trator' ? `Tratores não somam entre si: vale só o maior (John Dear ${Math.round(L.MACH_PLANT.deere * 100)}% ou Massei ${Math.round(L.MACH_PLANT.massey * 100)}%).` : 'Soma com o trator e as outras máquinas de lavoura no desconto do plantio.');
  if (cut) notes.push(`O desconto total das suas máquinas no plantio tem teto de ${Math.round(L.MACH_MAX * 100)}%.`);
  if (!multi && (cut || c.perk || perk)) notes.push('Comprar 2 iguais não dobra a vantagem: conta 1 por modelo.');
  if (PM.COVER[id]) notes.push(`Cada ${id === 'pulv' ? 'um' : 'uma'} atende ${PM.COVER[id]} ha de pomar: aqui vale ter mais de um.`);
  if (c.type === 'trator' && !/arrendada/.test(c.perk || '')) notes.push('Com trator você pode plantar em terra arrendada.');
  if (L.breaks(id)) notes.push(`Pode quebrar: ${Math.round(L.BREAK_P * 100)}% de chance por mês. Quebrado, para de dar vantagem até ir à oficina (${Math.round(L.BREAK_FIX * 100)}% do valor). Plano de manutenção no Wallmarte: ${brl(Math.round(c.price * 0.15 / 1000) * 1000)}, e ele não quebra.`);
  const specs = [c.hp ? ['potência', `${c.hp} cv`] : null, c.top ? ['velocidade', `${c.top} km/h`] : null, [L.upkeepTxt(id), `${brl(c.price * L.carUpkeep(id))}/mês`],
    ['desvaloriza', `${String(L.CAR_DEPREC * 100).replace('.', ',')}% ao mês`], ['a loja recompra', `${Math.round(L.CAR_BUYBACK * 100)}% do valor`]].filter(Boolean);
  return `<dl class="vspecs">${specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <ul class="vpros">${pros.map(p => `<li>${esc(p)}</li>`).join('')}</ul>${notes.length ? `<ul class="vnotes">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`;
}

const carImg = c => `assets/${c.img}.webp`;
function renderCarros() {
  const s = S();
  const PESADOS = ['trator', 'caminhao'], carCard = ([id, c]) => {
    const owned = s.cars.some(x => x.model === id);
    const st = vStyle(c), n = s.cars.filter(x => x.model === id).length;
    return `<article class="glass ccard vcard vcard--${st}">
      <div class="ccard__photo"><img src="${carImg(c)}" alt="${esc(c.name)}" loading="lazy">
        <span class="vcard__line">${V_TAG[st]}</span><span class="tag ${c.perk || PK.CAR_PERKS[id] ? 'tag--green' : c.price > 1e6 ? 'tag--violet' : 'tag--dark'}">${c.cat}</span>${owned ? `<span class="tag tag--gold ccard__own">${n > 1 ? `${n} na garagem` : 'na garagem'}</span>` : ''}</div>
      <div class="ccard__body">
        <h4>${esc(c.name)}</h4>
        <p class="price">${brl(c.price)}</p>
        ${vInfo(id, c)}
        <button class="btn btn--gold" data-act="buy-car" data-id="${id}">${owned ? 'comprar outro' : 'comprar'}</button>
      </div></article>`;
  };
  $('#showroom').innerHTML = Object.entries(L.CARS).filter(([, c]) => c.type !== 'maquina' && !PESADOS.includes(c.type)).map(carCard).join('');
  $('#heavy').innerHTML = Object.entries(L.CARS).filter(([, c]) => PESADOS.includes(c.type)).map(carCard).join('');
  renderMaq(s);
  $('#loja-mina').innerHTML = mineShop(s);
  $('#garage').innerHTML = s.cars.length ? s.cars.map(car => {
    const c = L.CARS[car.model], lost = 1 - car.value / c.price;
    return `<article class="glass ccard ccard--own">
      <div class="ccard__photo"><img src="${carImg(c)}" alt="${esc(c.name)}" loading="lazy"><span class="tag ${car.broken ? 'tag--red' : 'tag--green'}">${car.broken ? 'quebrado' : 'sua'}</span>${L.breaks(car.model) ? `<button type="button" class="wm-seal ccard__seal ${gearOn(car, 'frota') ? 'is-on' : 'is-off'}" ${gearOn(car, 'frota') ? 'title="plano de manutenção preventiva: não quebra"' : 'data-loja-go="escudo" title="sem plano de manutenção: pode quebrar"'}>${gearOn(car, 'frota') ? '🛡️ manutenção em dia' : '⚠️ sem manutenção'}</button>` : ''}</div>
      <div class="ccard__body"><h4>${esc(c.name)}</h4>
        <p class="price">${brl(car.value)}</p><p class="muted small">pagou ${brl(c.price)}, desvalorizou ${(lost * 100).toFixed(1)}%. A loja recompra por ${brl(car.value * L.CAR_BUYBACK)}.</p>
        ${car.broken ? `<p class="small bad">🔧 Quebrado: ${esc(car.broken.part)}. Parado, sem dar vantagem.</p>${car.broken.condemned ? '<p class="small bad">O mecânico desistiu: indica vender a sucata e trocar por outra.</p>' : MEC.active(S()) ? `<p class="small muted">O mecânico da equipe tenta consertar no próximo fechamento do mês${car.broken.fails ? ` (já tentou ${car.broken.fails}×)` : ''}: ${Math.round(MEC.chance(car) * 100)}% de chance.</p>` : '<p class="small muted">Dica: contrate um mecânico na aba equipe para consertar todo mês.</p>'}<button class="btn btn--danger" data-act="fix-car" data-id="${car.id}">levar à oficina (${brl(car.broken.cost)})</button>` : ''}<button class="btn btn--glass" data-act="sell-car" data-id="${car.id}">vender</button></div></article>`;
  }).join('') : '<p class="empty glass">Garagem vazia. Seu primeiro carro aparece aqui e no seu perfil.</p>';
}

// frota da mineradora: escavadeira, pá-carregadeira, caminhões e perfuratriz. Sem elas a mina não extrai (mina.js)
function mineShop(s) {
  const f = MI.fleet(s), cap = s.mina ? MI.capacity(s) : null, lack = MI.missing(s);
  const card = ([id, c]) => { const n = s.cars.filter(x => x.model === id).length;
    return `<article class="glass ccard ccard--maq"><div class="ccard__photo"><img src="assets/${c.img}.webp" alt="${esc(c.name)}" loading="lazy"><span class="tag tag--green">${esc(MI.ROLES[c.role])}</span>${n ? `<span class="tag tag--gold ccard__own">${n} na mina</span>` : ''}</div>
      <div class="ccard__body"><h4>${esc(c.name)}</h4><p class="price">${brl(c.price)}</p><p class="small good perk">${esc(c.perk)}</p>
        <p class="muted small">desvaloriza ${String(L.CAR_DEPREC * 100).replace('.', ',')}% e paga ${brl(c.price * L.carUpkeep(id))} de ${L.upkeepTxt(id)} por mês</p>
        <button class="btn btn--gold" data-act="buy-car" data-id="${id}">${n ? 'comprar mais um' : 'comprar'}</button></div></article>`; };
  const status = !s.mina ? '<small class="muted">(rendem quando você for dono da mineradora)</small>'
    : lack.length ? `<span class="tag tag--red">faltam: ${esc(lack.join(', '))}</span>` : `<span class="tag tag--green">frota completa: ${int(cap.t)} t/mês (limite: ${esc(cap.limit)})</span>`;
  return `<h4 class="maq__t">⛏️ para a mineradora ${status}</h4><p class="small muted">Para começar a minerar (até para sondar) você precisa da frota completa: pelo menos 1 perfuratriz, 1 escavadeira, 1 pá-carregadeira e 1 caminhão. Cada máquina custa ${Math.round(MI.FLEET_PCT * 100)}% do preço por mês em operadores, manutenção pesada e pneus. A produção segue o elo mais fraco: equipes (800 t cada), usina (8.000 t), escavação, carga, transporte e perfuração. Frota de ${int(f.n.escavar || 0)} escavadeira(s), ${int(f.n.carregar || 0)} pá(s), ${int(f.n.transportar || 0)} caminhão(ões), ${int(f.n.furar || 0)} perfuratriz(es).</p>
    <div class="cards cards--cars">${Object.entries(L.CARS).filter(([, c]) => c.crop === 'ouro').map(card).join('')}</div>`;
}
// máquinas: só aparecem as da cultura que a pessoa tem (pomar -> laranja, canavial -> cana)
function renderMaq(s) {
  const hasO = s.lands.some(l => l.orchard), hasC = s.lands.some(l => l.cane) || !!s.caneHarvester, hasG = s.lands.some(l => l.crop || (l.own && l.use !== 'pasto'));
  const card = (id, c) => { const n = s.cars.filter(x => x.model === id).length, multi = !!PM.COVER[id], owned = n > 0 && !multi;
    const cov = multi ? `<p class="small ${n >= PM.need(s, id) ? 'good' : 'bad'}">você tem ${n} · seu pomar de ${int(PM.orchardHa(s))} ha pede ${PM.need(s, id)} (cada ${id === 'pulv' ? 'um' : 'uma'} atende ${PM.COVER[id]} ha)</p>` : '';
    return `<article class="glass ccard ccard--maq vcard vcard--agro"><div class="ccard__photo"><img src="assets/${c.img}.webp" alt="${esc(c.name)}" loading="lazy"><span class="vcard__line">${V_TAG.agro}</span><span class="tag tag--green">${c.cat}</span>${n ? `<span class="tag tag--gold ccard__own">${multi ? `${n} na fazenda` : 'na fazenda'}</span>` : ''}</div>
      <div class="ccard__body"><h4>${esc(c.name)}</h4><p class="price">${brl(c.price)}</p>
        ${vInfo(id, c)}${cov}
        ${owned ? '<button class="btn btn--glass" disabled>já está na fazenda</button>' : `<button class="btn btn--gold" data-act="buy-car" data-id="${id}">${multi && n ? 'comprar mais um' : 'comprar'}</button>`}</div></article>`; };
  const list = crop => Object.entries(L.CARS).filter(([, c]) => c.crop === crop).map(([id, c]) => card(id, c)).join('');
  const hv = s.caneHarvester, colh = `<article class="glass ccard ccard--maq"><div class="ccard__photo"><img src="assets/maq-colhedora.webp" alt="colhedora de cana" loading="lazy"><span class="tag tag--green">cana</span>${hv ? '<span class="tag tag--gold ccard__own">na fazenda</span>' : ''}</div>
      <div class="ccard__body"><h4>Colhedora de cana Case A9000</h4><p class="price">${brl(hv ? hv.value : CN.HARVESTER.price)}</p>
        <p class="small good perk">vantagem: corte de ${brl(CN.LOGI.cutThird)} para ${brl(CN.LOGI.cutOwn)} por tonelada</p><p class="muted small">manutenção, diesel e operador: ${brl(CN.HARVESTER.upkeep)}/mês</p>
        ${hv ? `<button class="btn btn--glass" data-act="cn-sellharv">vender por ${brl(hv.value * 0.85)}</button>` : '<button class="btn btn--gold" data-act="cn-buyharv">comprar</button>'}</div></article>`;
  $('#maq').innerHTML = `<h4 class="maq__t">🌱 para lavoura (soja, milho e café) ${hasG ? `<span class="tag tag--green">desconto das suas máquinas: ${Math.round(L.machDiscount(s) * 100)}% de ${Math.round(L.MACH_MAX * 100)}%</span>` : '<small class="muted">(rendem quando você plantar)</small>'}</h4><div class="cards cards--cars">${list('graos')}</div>`
    + `<h4 class="maq__t">🍊 para pomar de laranja ${hasO ? '<span class="tag tag--green">você tem pomar</span>' : '<small class="muted">(rendem quando você tiver um pomar)</small>'}</h4><div class="cards cards--cars">${list('laranja')}</div>`
    + `<h4 class="maq__t">🌾 para canavial ${hasC ? '<span class="tag tag--green">você tem canavial</span>' : '<small class="muted">(rendem quando você tiver um canavial)</small>'}</h4><div class="cards cards--cars">${colh}${list('cana')}</div>`;
}

// ---------- loja unificada: carros, pesados, máquinas, galpões, empresas e Feirão 21 ----------
let lojaCat = 'carros';
const uniqueShop = () => `<h3>⭐ únicas no jogo</h3><div class="biz-grid">${MIU.shopCard()}${LBU.shopCard()}</div>`;
function renderLoja(c) {
  if (c) lojaCat = c;
  document.querySelectorAll('[data-loja]').forEach(b => b.classList.toggle('is-on', b.dataset.loja === lojaCat));
  document.querySelectorAll('[data-lojap]').forEach(p => { p.hidden = p.dataset.lojap !== lojaCat; });
  if (lojaCat === 'carros' || lojaCat === 'pesados' || lojaCat === 'agro' || lojaCat === 'mina') renderCarros();
  if (lojaCat === 'galpoes') $('#loja-wh').innerHTML = NGU.whHTML();
  if (lojaCat === 'empresas') $('#loja-biz').innerHTML = uniqueShop() + NGU.shopHTML();
  if (lojaCat === 'feirao') SHUI.render();
  if (lojaCat === 'escudo') $('#loja-escudo').innerHTML = NGU.escudoHTML();
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-loja], [data-loja-go]'); if (!t) return;
  const c = t.dataset.loja || t.dataset.lojaGo;
  if (c === 'escudo' && S().exterior?.pais && S().exterior.pais !== 'br') { G.goto('negocios'); setTimeout(() => $('#neg-wm')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60); return; }   // lá fora não tem loja: o Wallmarte da cidade fica na aba negócios
  if (t.dataset.lojaGo) G.goto('loja');
  renderLoja(c);
});

// ---------- banco ----------
function renderBanco() {
  const s = S();
  const br = L.bankRisk(s), pc = v => `${(v * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;
  rollTo($('#credit'), br.limit, brl);
  const cn = $('.credit__note'); if (cn) cn.innerHTML = br.high
    ? `<b>Cliente de alto patrimônio.</b> Juros de <b>${pc(br.rate)} ao mês</b> em 12 parcelas (risco ${br.premium < 0.5 ? 'moderado' : br.premium < 1.5 ? 'alto' : 'muito alto'} para o banco). Teto do banco para você: ${brl(br.ceiling)}. A parcela sai sozinha <b>da carteira</b> na virada do mês (previdência, aplicações, estoque e caixa das empresas não contam). Duas parcelas sem dinheiro na carteira e o banco toma sua terra mais cara.`
    : `${pc(br.rate)} ao mês em 12 parcelas, com terra e gado como garantia. A parcela sai sozinha <b>da carteira</b> na virada do mês (previdência, aplicações, estoque e caixa das empresas não contam). Duas parcelas sem dinheiro na carteira e o banco toma sua terra mais cara.`;
  $('#loans').innerHTML = s.loans.length ? s.loans.map(l => `<tr>
    <td class="num">${brl(l.bal)}</td><td class="num">${(l.rate * 100).toFixed(1)}%</td><td class="num">${l.left}</td>
    <td>${l.missed ? '<span class="tag tag--red">atrasada</span>' : '<span class="tag tag--green">em dia</span>'}</td>
    <td class="acts"><button class="btn btn--glass" data-act="payoff" data-id="${l.id}">quitar</button></td></tr>`).join('')
    : '<tr><td colspan="5" class="empty">Nenhuma dívida.</td></tr>';
  $('#lent').innerHTML = s.lent.length ? s.lent.map(p => `<tr>
    <td>${esc(p.name)}</td><td class="num">${brl(p.bal)}</td><td class="num">${(p.rate * 100).toFixed(1)}%</td><td class="num">${p.left}</td></tr>`).join('')
    : '<tr><td colspan="4" class="empty">Você ainda não emprestou para ninguém.</td></tr>';
  INVU.render();
}

// livro-caixa: o save guarda os últimos 200; o resto vem do diário no servidor (diario.sql, política diario_own), só quando o jogador pede
let livroOld = null;   // null = não pedido; 'load' = lendo; [] = lançamentos mais antigos que o save
function renderLivro() {
  const s = S();
  const cal = m => (m ? `${W.monthName(m)}, ano ${W.yearOf(m)}` : '');   // mesmo calendário do relógio do mundo (não o número interno do mês)
  const when = t => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
  // banco: os juros entram no caixa do próprio banco (o lançamento vale 0 no caixa do jogador), mas é ganho: mostra o valor lido do texto
  const nb = x => Number(x.replace(/\./g, ''));
  const bankV = e => { if (e.val) return 0; const t = String(e.txt || ''), j = /juros recebidos ([\d.]+)/.exec(t); if (j) return nb(j[1]);
    return /pagos com o caixa do banco/.test(t) ? -[...t.matchAll(/(?:bancários|CSLL) ([\d.]+)/g)].reduce((a, m) => a + nb(m[1]), 0) : 0; };
  const valTd = e => { const b = bankV(e), v = e.val || b; return `<td class="num ${v < 0 ? 'bad' : v > 0 ? 'good' : ''}">${v ? `${v > 0 && b ? '+' : ''}${brl(v)}${b ? '<small>no caixa do banco</small>' : ''}` : ''}</td>`; };
  const row = e => `<tr>
    <td class="lg-when">${e.at ? `${when(e.at)}<small>${cal(e.m)}</small>` : `<small>${cal(e.m)}</small>`}</td><td>${esc(dots(e.txt))}${e.gid ? (e.appeal ? ' <span class="tag">recurso enviado</span>' : ` <button class="btn btn--glass btn--sm" data-appeal="${e.gid}">recorrer</button>`) : ''}</td>${valTd(e)}</tr>`;
  const more = !Auth.account() ? '' : livroOld === null ? '<tr><td colspan="3" class="empty"><button class="btn btn--gold btn--sm" data-act="livro-all">📒 ver todo o histórico</button></td></tr>'
    : livroOld === 'load' ? '<tr><td colspan="3" class="empty">Buscando o histórico no banco...</td></tr>'
    : livroOld.length ? livroOld.map(row).join('') : '<tr><td colspan="3" class="empty">Não há lançamentos mais antigos.</td></tr>';
  $('#log').innerHTML = s.log.length ? s.log.map(row).join('') + more
    : '<tr><td colspan="3" class="empty">Nada lançado ainda. Jogue uma mão ou passe o mês.</td></tr>' + more;
}
async function loadLivroAll() {
  const sb = Auth.sbClient(), me = Auth.account(); if (!sb || !me) return;
  livroOld = 'load'; renderLivro();
  try {
    const oldest = Math.min(...S().log.map(e => e.at || Infinity)), out = [];
    for (let f = 0; ; f += 1000) {
      let q = sb.from('diario').select('at, m, txt, val').eq('user_id', me.id).eq('kind', 'log');
      if (Number.isFinite(oldest)) q = q.lt('at', new Date(oldest).toISOString());
      const { data, error } = await q.order('at', { ascending: false }).range(f, f + 999); if (error) throw error;
      out.push(...data); if (data.length < 1000) break;
    }
    livroOld = out;
  } catch { livroOld = null; say('Não deu para buscar o histórico agora. Tente de novo em instantes.', true); }
  renderLivro();
}

// ---------- perfil ----------
const mi = v => (v >= 1e9 ? `${v / 1e9} bi` : `${Math.round(v / 1e6)}M`);
const BIZ_LISTS = NG.LISTS;
// perfil de investidor (mesmo formato para todo mundo): estilo, risco, foco e o que fez nas últimas safras
function invHTML(p) {
  const n = p.npc && NPC.byId(p.id), iv = n ? EC.npcInvestor(n, S().month || 1) : EC.playerInvestor({ ...p, month: S().month || 1 });
  return `<h3>perfil de investidor</h3><div class="pf__inv glass"><div class="pf__invrow"><span class="tag tag--dark">${esc(iv.style)}</span><span class="tag ${iv.risk.startsWith('alto') ? 'tag--red' : iv.risk.startsWith('médio') ? 'tag--gold' : 'tag--green'}">risco ${esc(iv.risk)}</span>${iv.focus !== '—' ? `<span class="tag tag--dark">foco: ${esc(iv.focus)}${iv.share ? ` (${iv.share}%)` : ''}</span>` : ''}${iv.trend ? `<span class="tag ${iv.trend === 'em alta' ? 'tag--green' : iv.trend === 'em dificuldade' ? 'tag--red' : 'tag--dark'}">${esc(iv.trend)}</span>` : ''}</div>
    ${iv.hist.length ? `<ul class="pf__invhist">${iv.hist.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>`;
}
// sincronização (perfil): o mesmo progresso em qualquer aparelho entrando na mesma conta
const agoS = at => { const s = Math.round((Date.now() - at) / 1000); return s < 60 ? `há ${s} s` : s < 3600 ? `há ${Math.round(s / 60)} min` : `há ${Math.round(s / 3600)} h`; };
function syncBox() {   // para o jogador: só o que ajuda a jogar no celular (nada de sistema, backup ou nuvem)
  return `<div class="syncbox glass"><div><b>📱 jogue também no celular</b><span class="muted small">Entre com este mesmo e-mail no celular, no computador ou no app instalado: suas terras, dinheiro e tudo o mais aparecem iguais.</span></div>
    <div class="syncbox__acts"><button class="btn btn--gold btn--sm" data-act="link-phone">📱 conectar celular</button></div></div>`;
}
// QR para abrir o jogo no celular já na tela "entrar" com o e-mail preenchido (não leva senha nem login: só o e-mail)
let qrLib = null;
async function linkPhone() {
  const email = Auth.account()?.email || '', url = `${location.origin}${location.pathname}?entrar=${encodeURIComponent(email)}`, d = $('#dlg-qr'); if (!d) return;
  $('#qr-url').textContent = url.replace(/^https?:\/\//, '');
  $('#qr-box').innerHTML = '<p class="muted small">gerando o código...</p>'; d.showModal();
  try {
    qrLib ??= new Promise((ok, no) => { const s = Object.assign(document.createElement('script'), { src: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.js', onload: () => ok(window.qrcode), onerror: no }); document.head.append(s); });
    const q = (await qrLib)(0, 'M'); q.addData(url); q.make();
    $('#qr-box').innerHTML = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  } catch { $('#qr-box').innerHTML = `<p class="small">Abra no celular: <b>${esc(url)}</b></p>`; }
}
function profileExtra(p, me) {
  const tr = p.trophies || [];
  const trophies = `<h3>troféus de patrimônio <small class="muted">${tr.length} de ${L.TROPHIES.length}</small></h3><div class="pf__troph">${L.TROPHIES.map((t, i) => { const pr = PK.PRESTIGE.find(x => x.min === t); return `<span class="troph${tr.includes(t) ? ' is-got' : ''}${i === 0 ? ' troph--selo' : ''}${pr ? ` troph--prest troph--${pr.id}` : ''}" title="${pr ? `${pr.trophy}: ${pr.title} (${mi(t)})` : `${i === 0 ? 'selo' : 'troféu'} de ${mi(t)}`}"><b>${pr ? pr.icon : i === 0 ? '🎖️' : '🏆'}</b><small>${mi(t)}</small></span>`; }).join('')}</div>`;
  const priv = me && VIP.isOn() ? `<div class="pf__acts"><button class="btn btn--glass btn--sm" data-act="toggle-private">${privOn(S()) ? '🔒 perfil privado (tornar público)' : '🔓 perfil público (tornar privado)'}</button> <small class="muted">exclusivo do VIP</small></div>` : me ? '<div class="pf__acts"><button class="btn btn--gold btn--sm" data-act="goto-vip">🔒 perfil privado é exclusivo do VIP</button></div>' : '';
  // perfil privado é do VIP: só vale (e só mostra o aviso) para quem tem VIP ativo; cartão privado antigo de quem não é VIP espera ele abrir o jogo de novo
  if (p.private && !me) return { colecoes: trophies + (VIP.isVip(p.name) ? '<p class="pf__private glass">🔒 Perfil privado (VIP). Só os troféus aparecem.</p>' : '<p class="pf__private glass">Os detalhes deste jogador aparecem assim que ele abrir o jogo de novo.</p>') };
  if (p.noCard) return { colecoes: trophies + '<p class="pf__private glass">Este jogador ainda está numa versão antiga do jogo. Os detalhes aparecem assim que ele abrir ou recarregar o jogo.</p>' };
  const biz = (p.biz || []).map(b => { const n = NG.nameOf(b.cat, b.brand), im = NG.imgOf(b.cat, b.brand); return n ? `<span class="pf__biz" style="--img:${im ? `url(assets/biz/${im}.webp)` : 'none'}"><small>${esc(n)}</small></span>` : ''; }).join('');
  const tiles = [['empresas', (p.biz || []).length], ['contador', p.npc ? `${brl(CT.npcFee(p.worth))}/mês` : p.acct ? `contratado (${CT.PLANS[p.acct]?.label || p.acct})` : 'não tem'], ['mina de ouro', p.mina ? 'sim' : 'não'], ['galpões', p.wh || 0], ['granja', `${p.granja || 0} galpões`], ['suínos', `${p.suinos || 0} barracões`], ['cartas', p.cardsN || 0], ['clube', p.club || 'nenhum']]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${esc(String(v))}</strong></div>`).join('');
  const lands = (p.landList || []).length ? `<ul class="pf__lands">${p.landList.map(l => `<li>${int(l.ha)} ha · ${esc(l.region)}${l.orchard ? ' · pomar' : ''}${l.cane ? ' · canavial' : ''}</li>`).join('')}</ul>` : '';
  const ads = (p.listings || []).length ? `<h3>à venda agora <small class="muted">no Feirão 21</small></h3><ul class="pf__ads">${p.listings.map(l => `<li><span>${esc(l.label)}</span><b>${brl(l.price)}</b></li>`).join('')}</ul><div class="pf__acts"><button class="btn btn--gold btn--sm" data-loja-go="feirao" data-act="close-profile">ver no Feirão</button></div>` : '';
  const emb = (p.colls || []).filter(k => CD.SETS[k]);
  const emblems = `<h3>coleções de cartas <small class="muted">${emb.length} de ${Object.keys(CD.SETS).length} · ${int(p.prestige || 0)} de prestígio</small></h3><div class="pf__troph">${Object.entries(CD.SETS).map(([k, S0]) => `<span class="troph${emb.includes(k) ? ' is-got' : ''}" title="coleção ${esc(S0.name)}"><b>${S0.icon}</b><small>${esc(S0.name)}</small></span>`).join('')}</div>`;
  return { patrimonio: (p.biz || p.landList ? `<h3>tudo o que tem</h3><div class="pf__stats">${tiles}</div>${biz ? `<div class="pf__bizs">${biz}</div>` : ''}${lands}` : '') + invHTML(p) + ads, colecoes: trophies + emblems + priv };
}
const agoTxt = at => { const m = Math.max(1, Math.round((Live.now() - at) / 60000)); return m < 60 ? `há ${m} min` : m < 1440 ? `há ${Math.round(m / 60)} h` : m < 2880 ? 'ontem' : `há ${Math.round(m / 1440)} dias`; };
let boShown = null;
function boClose(o, done) { S().botOfferDone = o.slot; const slot = $('#nc-offer'); if (slot) slot.innerHTML = ''; boShown = null; G.ncBadge?.(); if (done) { save(); render(); } }
function boSettle(o, total) {
  const r = BO.settle(S(), o, total); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
  note(r.txt, r.val); say(`Negócio fechado com ${o.bot}: ${brl(Math.abs(r.val))}.`); confetti(25); boClose(o, true);
}
// propostas automáticas de outros jogadores ("tenho 20 bezerros...") desligadas a pedido: não aparecem mais em lugar nenhum

// conquistas no perfil: placar de medalhas, % completo, cada categoria com a sua barra e, no seu perfil, quanto falta em cada uma
const MEDAL = ['', '🥉', '🥈', '🥇', '💎'];
function achsHTML(p, me) {
  const has = new Set(p.ach || []), A = P.ACHIEVEMENTS, got = A.filter(a => has.has(a.id)), s = me ? S() : null;
  const cnt = [1, 2, 3, 4].map(t => got.filter(a => a.tier === t).length), pct = Math.round((got.length / A.length) * 100);
  const num = (a, v) => (a.m === 'worth' ? brl(v) : a.m === 'hrs' ? hTxt(v) : int(v));
  const prog = a => { if (!s || has.has(a.id)) return null; const pr = P.achProg(s, a); return pr ? { u: Math.max(0, Math.min(1, pr[0] / pr[1])), txt: `${num(a, Math.min(pr[0], pr[1]))} de ${num(a, pr[1])}` } : null; };
  const card = a => { const ok = has.has(a.id), pr = prog(a), [t, ...rest] = a.txt.split(': ');
    return `<li class="ach ach--${P.TIERS[a.tier].k}${ok ? ' is-got' : ''}"><span class="ach__medal" aria-hidden="true">${ok ? MEDAL[a.tier] : '🔒'}</span><span class="ach__txt"><b>${esc(t)}</b>${rest.length ? `<small>${esc(rest.join(': '))}</small>` : ''}${pr ? `<span class="ach__bar" title="${esc(pr.txt)}"><i style="transform:scaleX(${pr.u.toFixed(3)})"></i></span><small class="muted">${esc(pr.txt)}</small>` : ''}</span><em class="ach__tier">${P.TIERS[a.tier].name}${ok ? '' : ` · ${int(P.TIERS[a.tier].chips)} fichas`}</em></li>`; };
  const near = s ? A.filter(a => !has.has(a.id)).map(a => ({ a, pr: prog(a) })).filter(x => x.pr && x.pr.u > 0).sort((x, y) => y.pr.u - x.pr.u).slice(0, 3) : [];
  const cats = Object.entries(P.ACH_CATS).map(([k, label]) => { const L0 = A.filter(a => a.cat === k), g = L0.filter(a => has.has(a.id)).length;
    return `<section class="achcat"><h4>${label}<small class="muted">${g} de ${L0.length}</small></h4><span class="ach__bar ach__bar--cat"><i style="transform:scaleX(${(g / L0.length).toFixed(3)})"></i></span><ul class="achs2">${L0.sort((x, y) => has.has(y.id) - has.has(x.id) || x.tier - y.tier).map(card).join('')}</ul></section>`; }).join('');
  return `<div class="achsum glass"><div class="achsum__ring" style="--p:${pct}"><b>${pct}%</b></div><div><strong>${got.length} de ${A.length} conquistas</strong><p class="achsum__m">${cnt.map((c, i) => `<span>${MEDAL[i + 1]} ${c}</span>`).join('')}</p></div></div>
    ${near.length ? `<h4 class="achnear">🎯 quase lá</h4><ul class="achs2">${near.map(x => card(x.a)).join('')}</ul>` : ''}${cats}`;
}
function pfTabs(p, me, X, st, rate) {
  const stats = `<div class="pf__stats">
      ${[['mãos de 21', int(st.hands || 0)], ['vitórias', `${int(st.wins || 0)} (${rate}%)`], ['maior prêmio', `${int(st.best || 0)} fichas`], ['corridas', `${int(st.races || 0)}, ${int(st.raceWins || 0)} acertos`],
        ['terras', p.lands == null ? '—' : `${p.lands} (${int(p.ha || 0)} ha)`], ['gado', p.heads == null ? '—' : `${int(p.heads)} cabeças`], ['canil e haras', p.animals ? `${p.animals.length} animais` : '—'], ['⏱️ horas jogadas', p.hrs ? hTxt(p.hrs) : '—']].map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('')}
    </div>`;
  const deals = `${p.deals?.length ? `<h3>últimos negócios</h3><ul class="pf__deals">${p.deals.map(d => `<li><span>${esc(d.txt)}<small class="muted">${agoTxt(d.at)}</small></span><b class="${d.val >= 0 ? 'good' : 'bad'}">${d.val >= 0 ? '+' : '−'}${brl(Math.abs(d.val))}</b></li>`).join('')}</ul>` : ''}`;
  const cars = `<div class="pf__cars">${(p.cars || []).length ? p.cars.map(m => L.CARS[m] ? `<span class="pf__car"><img src="assets/${L.CARS[m].img}.webp" alt=""><small>${esc(L.CARS[m].name)}</small></span>` : '').join('') : '<p class="muted small">Sem carros ainda.</p>'}</div>`;
  const achs = achsHTML(p, me);
  const secs = [['resumo', '📋 resumo', stats + (p.deals?.length ? deals : '')], ['patrimonio', '💰 patrimônio', X.patrimonio], ['colecoes', '🃏 cartas e troféus', X.colecoes], ['garagem', '🚗 garagem', cars], ['conquistas', '🏆 conquistas', achs]].filter(x => x[2]);
  return `<nav class="pf__nav" aria-label="categorias do perfil">${secs.map(([id, t], i) => `<button type="button" class="${i ? '' : 'is-on'}" data-pftab="${id}" aria-pressed="${i ? 'false' : 'true'}">${t}</button>`).join('')}</nav>
    ${secs.map(([id, , html], i) => `<section class="pf__sec" data-pf="${id}"${i ? ' hidden' : ''}>${html}</section>`).join('')}`;
}
// perfil: por onde a pessoa passou (Brasil → países onde morou) e, lá fora, o cargo e a empresa própria (carreira.js)
const lugar = cc => (cc === 'br' ? ['Brasil', '21 World'] : [EM.COUNTRIES[cc]?.name || cc, EM.COUNTRIES[cc]?.city || '']);
const dataBR = t => (t ? new Date(t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit' }) : '');
function viagensHTML(p) {
  const v = (p.passou || []).filter(x => x?.pais === 'br' || EM.COUNTRIES[x?.pais]); if (v.length < 2 && !p.carreira) return '';
  const CG = ['motoboy de entregas', 'aprendiz de escritório', 'assistente administrativo', 'analista', 'supervisor de equipe', 'gerente', 'diretor'];
  const cr = p.carreira, rota = v.map((x, i) => { const [nome, cid] = lugar(x.pais), now = i === v.length - 1;
    return `<li class="pf-rota__p${now ? ' is-now' : ''}"><img src="assets/flags/${x.pais}.png" alt="" width="22" height="15" loading="lazy"><b>${esc(nome)}</b><small>${esc(cid)}${x.desde ? ` · desde ${dataBR(x.desde)}` : ''}${x.ate && !now ? ` · até ${dataBR(x.ate)}` : ''}${now ? ' · mora aqui' : ''}</small></li>`; }).join('<li class="pf-rota__seta" aria-hidden="true">✈️</li>');
  return `<div class="pf-rota"><h4>🌍 por onde passou</h4><ol>${rota}</ol>${cr ? `<p class="small">${cr.cargo != null ? `💼 <b>${esc(CG[cr.cargo] || '')}</b> · ` : ''}${cr.exp ? `${cr.exp < 12 ? `${cr.exp} meses` : `${Math.floor(cr.exp / 12)} ${cr.exp < 24 ? 'ano' : 'anos'}`} de carreira lá fora · ` : ''}🎓 ${cr.dipl} ${cr.dipl === 1 ? 'diploma' : 'diplomas'}${cr.emp ? ` · 🚀 dono de <b>${esc(cr.emp.nome)}</b> (${int(cr.emp.cli)} clientes)` : ''}</p>` : ''}</div>`;
}
function openProfile(pid, fetched) {
  if (!pid) return;
  let p = fetched || C.findProfile(pid);
  if (!p && String(pid).startsWith('u:')) { Auth.profileCard(pid.slice(2)).then(r => r ? openProfile(pid, r) : say('Perfil indisponível agora.', true)); return; }
  if (!p) return say('Perfil indisponível: o jogador saiu.', true);
  if (p.npc && !p.trophies) p = { ...p, trophies: L.TROPHIES.filter(t => p.worth >= t) };
  // v288: jogadores do mundo não têm perfil privado (perfil privado agora é só do VIP)
  const me = pid === 'me', st = p.stats || {}, prTop = PK.prestigeTop(p.trophies);
  if (p.npc && !p.ach) p.ach = P.achOf(p);   // conquistas coerentes com o que o perfil dele mostra
  const rate = st.hands ? Math.round((st.wins / st.hands) * 100) : 0;
  const xp = me ? `<div class="pf__xp"><span class="small">nível ${p.level}, ${S().xp} de ${P.xpNeed(S().level)} XP</span><span class="bar"><i style="transform:scaleX(${S().xp / P.xpNeed(S().level)})"></i></span></div>` : '';
  const X = profileExtra(p, me);
  // nº 1 do ranking: perfil de luxo (moldura dourada, coroa e faixa); some sozinho quando perde o 1º lugar
  const top1 = (() => { try { const r = G.rankRows?.(1)?.[0]; return !!r && (r.pid === pid || (me && r.pid === 'me')); } catch { return false; } })();
  $('#dlg-profile').classList.toggle('is-top1', top1);
  // CEO: uma faixa por empresa que a pessoa tem agora (sai do que ela possui: comprou aparece, vendeu some; vale para empresa nova também)
  const ceo = [...new Map((p.biz || []).map(b => [b.brand, NG.nameOf(b.cat, b.brand) || b.brand])).values()];
  $('#pf').innerHTML = `${top1 ? '<div class="pf__crown" aria-label="número 1 do ranking"><span>👑</span><b>nº 1 do 21 World</b><small>a maior fortuna do mundo</small></div>' : ''}
    <div class="pf__head">
      <span class="pf__avatar is-full"${prTop ? ` data-prest="${prTop.id}"` : ''}>${avatarSVG(p.look, { label: p.name, full: true })}</span>
      <div><h2 id="pf-name">${esc(p.name)}${prTop ? ` <span class="prest-badge prest-badge--${prTop.id}" title="${esc(prTop.trophy)}">${prTop.icon}</span>` : ''}</h2><p><span class="tag tag--gold">nível ${p.level}</span>${VIP.chip(me ? Auth.account()?.id : p.name)}${foraOf(p.look) ? ` <span class="tag tag--fora"><img src="assets/flags/${foraOf(p.look).cc}.png" alt="" width="16" height="11"> mora em ${esc(foraOf(p.look).city)}, ${esc(foraOf(p.look).name)}</span>` : ''} <span class="tag ${prTop ? 'tag--prest' : 'tag--dark'}">${esc(prTop ? prTop.title : p.rank)}</span>${p.pioneer ? ' <span class="tag tag--gold" title="jogou no começo do 21 World: só quem estava lá tem">🌱 pioneiro</span>' : ''}</p>
      ${viagensHTML(p)}${ceo.length ? `<p class="pf__ceo">${ceo.slice(0, 6).map(n => `<span class="tag tag--ceo" title="dono da empresa">💼 CEO · ${esc(n)}</span>`).join(' ')}${ceo.length > 6 ? ` <span class="tag tag--dark">+${ceo.length - 6} empresas</span>` : ''}</p>` : ''}
      <p class="big">${brl(p.worth)}</p><p class="muted small">patrimônio</p>${xp}${p.bio ? `<p class="pf__bio">“${esc(p.bio)}”</p>` : ''}</div>
    </div>
    ${pfTabs(p, me, X, st, rate)}
    ${!me && TUI.online().some(x => x.pid === pid) ? `<div class="pf__acts"><button class="btn btn--gold" data-act="trade-invite" data-id="${esc(pid)}">negociar</button></div>` : ''}
    ${!me && String(pid).startsWith('npc:') ? `<div class="pf__acts"><button class="btn btn--gold" data-act="trade-bot" data-id="${esc(String(pid).slice(4))}">negociar</button></div>` : ''}
    ${!me ? (() => { const npcId = String(pid).startsWith('npc:') ? String(pid).slice(4) : null, key = blockKey(p.name, npcId), on = isBlocked(p.name, npcId);
      return `<div class="pf__acts"><button class="btn btn--sm ${on ? 'btn--gold' : 'btn--glass'}" data-act="toggle-block" data-id="${esc(key)}" data-name="${esc(p.name)}" data-reopen="${esc(pid)}">${on ? 'desbloquear' : 'bloquear'}</button>${String(pid).startsWith('u:') && Auth.account() ? `<button class="btn btn--sm btn--danger" data-bo="${esc(String(pid).slice(2))}" data-name="${esc(p.name)}">🚔 registrar B.O.</button>` : ''}</div>`; })() : ''}
    ${me && (S().blocked || []).length ? `<h3>bloqueados</h3><ul class="pf__blocked">${S().blocked.map(k => { const n = k.startsWith('npc:') ? NPC.byId(k.slice(4))?.nick : k.slice(5); return `<li><span>${esc(n || k)}</span><button class="btn btn--glass btn--sm" data-act="toggle-block" data-id="${esc(k)}" data-name="${esc(n || k)}" data-reopen="me">desbloquear</button></li>`; }).join('')}</ul>` : ''}
    ${me ? `<div class="pf__acts"><button class="btn btn--glass" data-act="edit-char">editar personagem</button><button class="btn btn--glass" data-act="toggle-nt">avisos na tela: ${ntOff('aviso') || ntOff('chat') ? 'desligados' : 'ligados'}</button>${Auth.account() ? '<button class="btn btn--glass" data-bo-mine>🚔 meus boletins</button><button class="btn btn--glass" data-carta-mine>⚖️ jurídico</button><button class="btn btn--glass" data-act="logout">sair da conta</button><button class="btn btn--danger btn--sm" data-act="wipe">apagar meus dados</button>' : ''}</div>${Auth.account() ? syncBox() : ''}` : ''}`;
  const dlg = $('#dlg-profile');
  if (!dlg.open) dlg.showModal();
}

// abas do perfil (resumo, patrimônio, cartas e troféus, garagem, conquistas)
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pftab]'); if (!b) return;
  const box = b.closest('#pf'); if (!box) return;
  box.querySelectorAll('[data-pftab]').forEach(x => { const on = x === b; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', String(on)); });
  box.querySelectorAll('[data-pf]').forEach(x => { x.hidden = x.dataset.pf !== b.dataset.pftab; });
});
// nome e foto de cada tipo de item (inventário, loja e trocas). Tipo novo sem entrada aqui ainda ganha nome e foto genéricos.
export const ITEM_KIND = { car: 'veículo', animal: 'animal', land: 'terra', good: 'armazém', card: 'carta rara', player: 'jogador de futebol', squad: 'futebol', club: 'clube de futebol', aviario: 'granja', galpao: 'galpão', empresa: 'empresa', acc: 'acessório' };
const GOOD_IMG = { soja: 'farm-soja', milho: 'farm-colheita', cafe: 'farm-cafe', laranja: 'farm-laranja' };
// acessório no inventário e no Feirão: só a peça (antes mostrava o personagem inteiro). [emoji, tamanho, tom]
// tom: ouro/prata/couro pintam a peça; o brilho do fundo segue o valor
const ACC_ICO = { brinco: ['💎', 0.8], 'óculos escuros': ['🕶️', 1], 'fone gamer': ['🎧', 1], 'boné de marca': ['🧢', 1], 'chapéu de peão': ['🎩', 1, 'couro'], 'chapéu de granjeiro': ['👒', 1],
  'pulseira de prata': ['📿', 0.9, 'prata'], 'corrente de ouro fina': ['⛓️', 0.75, 'ouro'], 'corrente de ouro': ['⛓️', 1, 'ouro'], 'corrente de ouro grossa': ['⛓️', 1.25, 'ouro'],
  'relógio de aço': ['⌚', 1, 'prata'], 'relógio de luxo': ['⌚', 1, 'ouro'], 'relógio cravejado': ['⌚', 1.1, 'ouro', '✨'], 'grillz de ouro': ['🦷', 1, 'ouro'], 'anel de diamante': ['💍', 1.05],
  'tênis de grife': ['👟', 1.1], 'bota de borracha': ['🥾', 1.1], 'luvas de colheita': ['🧤', 1], 'chapéu de palha': ['👒', 1, 'palha'], 'cinto de fivela': ['🪢', 1, 'couro'], 'gravata de seda': ['👔', 1], 'capacete de mineiro': ['🪖', 1.05, null, '🔦'] };
const accIco = id => { const [e, z, tom, extra] = ACC_ICO[id] || ['🎁', 1], p = CATALOG.acc.opts.find(o => o.id === id)?.price || 0, lv = p >= 100000 ? 'lux' : p >= 25000 ? 'top' : 'base';
  return `<div class="acc-ico acc-ico--${lv}${tom ? ` acc-ico--${tom}` : ''}" style="--z:${z}" role="img" aria-label="${esc(id || 'acessório')}"><span class="acc-ico__e">${e}</span>${extra ? `<span class="acc-ico__x" aria-hidden="true">${extra}</span>` : ''}</div>`; };
export function itemMedia(i) {
  const d = i.data || {};
  if (i.kind === 'car' && L.CARS[d.model]) return `<img src="assets/${L.CARS[d.model].img}.webp" alt="" loading="lazy">`;
  if (i.kind === 'animal') return `<img src="${ST.photo(d, S())}" alt="" loading="lazy">`;
  if (i.kind === 'land' && d.lat) return `<img src="${satThumb(d).url}" alt="" loading="lazy">`;
  if (i.kind === 'good' && LB.GRADES[i.good]) return `<div class="inv-galao" style="--g:${LB.GRADES[i.good].color}" aria-hidden="true"><span>🧪</span><b>${esc(LB.GRADES[i.good].name.replace('Fórmula ', ''))}</b></div>`;   // galão de Fórmula (lab.js)
  if (i.kind === 'good') return `<img src="assets/${GOOD_IMG[i.good] || 'farm-colheita'}.webp" alt="" loading="lazy">`;
  if (i.kind === 'card') { try { return `<div class="icard__tcard">${CD.cardHTML(d, { small: true })}</div>`; } catch { return '<img src="assets/photo-chips.webp" alt="" loading="lazy">'; } }   // carta inteira, o mesmo desenho das coleções
  if (i.kind === 'player' || i.kind === 'squad' || i.kind === 'club') return '<img src="assets/photo-stadium.webp" alt="" loading="lazy">';
  if (i.kind === 'acc') return accIco(i.acc);
  if (i.kind === 'galpao') return `<img src="assets/wh-${d.type}.webp" alt="" loading="lazy">`;
  if (i.kind === 'empresa') return `<img src="assets/biz/${d.brand}.webp" alt="" loading="lazy">`;
  if (i.kind === 'aviario') return `<img src="assets/${GR.HOUSES[d.type]?.img || 'granja-galpao'}.webp" alt="" loading="lazy">`;
  return '<img src="assets/photo-chips.webp" alt="" loading="lazy">';
}
// inventário: tudo o que o jogador tem, e quem está online para negociar
let invCat = 'all';
document.addEventListener('click', e => { const b = e.target.closest('[data-invcat]'); if (b) { invCat = b.dataset.invcat; renderInv(); } });
function renderInv() {
  const items = SH.items(S());
  const total = items.reduce((t, i) => t + (i.value || 0), 0);
  $('#inv-sum').textContent = `${items.length} itens trocáveis, ${int(S().chips)} fichas e ${brl(S().money)} em dinheiro`;
  const players = items.filter(i => i.kind === 'player'), shown = items.filter(i => i.kind !== 'player');
  if (players.length) shown.push({ kind: 'squad', label: `elenco do ${S().fut?.club || 'clube'}: ${players.length} jogadores`, value: players.reduce((t, i) => t + i.value, 0) });
  const n = SHUI.invCats();
  $('#inv-cats').innerHTML = [['all', 'tudo'], ...Object.entries(SH.CATS)].filter(([k]) => k === 'all' || n[k]).map(([k, v]) => `<button class="shop-cat${invCat === k ? ' is-on' : ''}" data-invcat="${k}">${v}${k !== 'all' ? ` <small>${n[k]}</small>` : ''}</button>`).join('');
  $('#inv-items').innerHTML = SHUI.mineHTML(invCat);
  renderFeira();
  renderPeers();
}
// jogadores online do inventário; a busca procura entre todos que estão online (sem busca, mostra 10)
document.addEventListener('input', e => { if (e.target.id === 'inv-q') renderPeers(); });
function renderPeers() {
  const q = ($('#inv-q')?.value || '').trim().toLowerCase(), hit = name => !q || String(name).toLowerCase().includes(q);
  const ppl = TUI.online().filter(p => hit(p.name));
  $('#inv-peers').innerHTML = ppl.length ? ppl.map(p => { const f = AM.friend(S(), p.name); return `<li class="${f ? 'is-partner' : ''}"><span class="who__av">${avatarSVG(p.look || {}, { label: p.name })}</span><span class="inv-peers__n"><span>${esc(p.name)}</span><small class="muted"> nível ${p.level}</small>${f ? AMU.confTag(f.conf) : ''}</span>
    <span class="inv-peers__a">${AMU.partnerBox(S(), p.name, p)}<button class="btn btn--gold btn--sm" data-act="trade-invite" data-id="${esc(p.pid)}">negociar</button><button class="btn btn--glass btn--sm" data-profile="${esc(p.pid)}">perfil</button></span></li>`; }).join('') : '';
  // parceiros primeiro (mesmo fora do ar), depois quem está online; a caixinha "parceiro" libera as parcerias na negociação
  const on = q ? [...NPC.onlineSet(Live.now())].map(NPC.byId).filter(n => n && hit(n.nick)).slice(0, 20) : NPC.onlineNow(Live.now(), 10);
  const onIds = new Set(NPC.onlineSet(Live.now())), partners = AM.friends(S()).filter(f => !f.npc.peer && hit(f.nick));   // parceiro de verdade aparece só online, na lista de cima
  const npcOn = [...partners.map(f => f.npc), ...on.filter(n => !AM.isFriend(S(), n.nick))];
  if (!ppl.length && !npcOn.length) $('#inv-peers').innerHTML = `<li class="muted small">${q ? `Ninguém online com “${esc(q)}” no nome.` : 'Ninguém online agora. Chame os amigos pelo link do jogo.'}</li>`;
  $('#inv-peers').insertAdjacentHTML('beforeend', npcOn.map(n => { const f = AM.friend(S(), n.nick); return `<li class="${f ? 'is-partner' : ''}"><span class="who__av">${avatarSVG(n.look, { label: n.nick })}</span><span class="inv-peers__n"><span>${esc(n.nick)}</span><small class="muted"> nível ${NPC.levelFor(NPC.worthAt(n, S().month))}${onIds.has(n.id) ? '' : ' · fora do ar'}</small>${f ? AMU.confTag(f.conf) : ''}</span>
    <span class="inv-peers__a">${AMU.partnerBox(S(), n.nick)}<button class="btn btn--gold btn--sm" data-act="trade-bot" data-id="${n.id}">negociar</button><button class="btn btn--glass btn--sm" data-profile="npc:${n.id}">perfil</button></span></li>`; }).join(''));
}
// visual estável por nome de bot
const NPC_LOOK = n => NPC.lookFor(n);   // bot do mundo ou nome solto: menina, corpo e roupa pelas mesmas regras (npcs.js)
// cartas: coleções (padrão e sazonais), pacotes, suas cartas e o que cada coleção completa dá
function renderCartas() {
  const s = S(); CD.ensure(s);
  const cs = [...(s.cards || [])].sort((a, b) => CD.value(b) - CD.value(a)), dup = CD.duplicates(s), now = Live.now(), open = CD.openSeasons(now);
  $('#cd-sum').textContent = cs.length ? `${cs.length} cartas (${dup.size} repetidas) · ${CD.completed(s).length} de ${Object.keys(CD.SETS).length} coleções completas · ${CD.prestige(s)} pontos de prestígio` : 'nenhuma carta ainda';
  const packBtn = (id, P, extra = '') => `<button class="cd-packbtn cd-packbtn--${id.startsWith('sazonal:') ? 'sazonal' : id}" data-act="card-pack" data-id="${id}"><b>${esc(P.label)}</b><span>${esc(P.hint)}</span>${extra}<span class="cd-packbtn__price">${brl(P.price)}</span><small>${CD.packsLeft(s, id)} no estoque de hoje</small></button>`;
  $('#cd-packs').innerHTML = open.map(k => packBtn(`sazonal:${k}`, CD.packInfo(`sazonal:${k}`), `<span class="cd-packbtn__season">${CD.SETS[k].icon} temporada ${esc(CD.seasonLabel(k))}</span>`)).join('')
    + Object.entries(CD.PACKS).map(([k, P]) => packBtn(k, P)).join('');
  $('#cd-odds').innerHTML = Object.entries(CD.RARITY).map(([k, R]) => `<div class="cd-odd cd-odd--${R.frame}"><b>${R.label}</b><span>vale ${brl(R.value)} e sobe aos poucos</span><small>${k === 'exclusiva' ? 'só coleções sazonais' : `${CD.W_STD[k]}% por carta`} · loja paga ${brl(R.value * CD.SELL)}</small></div>`).join('')
    + `<p class="small cd-odds__note">Pacote pode vir vazio: cada um mostra a chance de vir carta. Quem guarda a carta vê ela valorizar ${String(CD.GROWTH * 100).replace('.', ',')}% por dia (até +${Math.round((CD.GROWTH_MAX - 1) * 100)}%). A loja do jogo paga só ${Math.round(CD.SELL * 100)}% do valor: o bom negócio é vender para outros jogadores.</p>`
    + (open.length ? `<p class="small cd-odds__note">Temporada aberta: ${open.map(k => `<b>${esc(CD.SETS[k].name)}</b> (${esc(CD.seasonLabel(k))})`).join(', ')}. Nos pacotes comuns há ${Math.round(CD.SEASON_CHANCE * 100)}% de chance de vir uma carta da temporada.</p>` : '');
  $('#cd-colls').innerHTML = Object.entries(CD.SETS).map(([id, S0]) => {
    const p = CD.progress(s, id), season = S0.kind === 'sazonal', live = season && open.includes(id);
    return `<article class="cd-coll glass${p.done ? ' is-done' : ''}" style="--c1:${S0.color[0]};--c2:${S0.color[1]}">
      <header><span class="cd-coll__icon" aria-hidden="true">${S0.icon}</span><div><h4>${esc(S0.name)} ${p.done ? '<span class="tag tag--gold">completa</span>' : ''}</h4>
        <small class="muted">${season ? `sazonal · ${esc(CD.seasonLabel(id))}${live ? ' · <b class="good">aberta agora</b>' : ' · fechada: só comprando de quem tem'}` : 'padrão · o ano todo nos pacotes'}</small></div>
        <span class="cd-coll__n">${p.have}/${p.total}</span></header>
      <div class="cd-coll__bar"><i style="width:${Math.round(p.have / p.total * 100)}%"></i></div>
      <p class="small"><b>Ao completar:</b> ${esc(S0.rewardTxt)}${S0.prestige ? ` · emblema no perfil · ${S0.prestige} de prestígio` : ''}</p>
      <div class="cd-coll__cards">${S0.cards.map(c => {
        // cópias desta carta: a mais barata vai primeiro para a venda (nos Campeões cada cópia pode ter outra moldura)
        const copies = cs.filter(x => CD.setOf(x) === id && CD.keyOf(x) === c.key).sort((a, b) => CD.value(a) - CD.value(b));
        const card = copies[copies.length - 1] || (id === 'campeoes' ? { champ: c.key, tier: 'bronze' } : { set: id, key: c.key });
        return `<div class="cd-slot${copies.length ? ' is-have' : ''}" title="${esc(c.name)}">${CD.cardHTML(card, { small: true, missing: !copies.length })}${copies.length > 1 ? `<span class="tag tag--gold cd-dup">×${copies.length}</span>` : ''}
          ${copies.length ? `<button class="btn btn--glass btn--sm cd-sell" data-act="card-sell" data-id="${copies[0].id}" title="a carta vale ${brl(CD.value(copies[0]))}; a loja paga ${Math.round(CD.SELL * 100)}%">vender por ${brl(Math.round(CD.value(copies[0]) * CD.SELL))}</button>` : ''}</div>`; }).join('')}</div>
    </article>`;
  }).join('');
}
// coleção que acabou de ficar completa: emblema, vantagem e aviso
function checkCollections() {
  for (const id of CD.claim(S())) { const S0 = CD.SETS[id]; badge(`Coleção ${S0.name} completa!`, `${S0.rewardTxt}. Emblema liberado no seu perfil.`, 'ach'); note(`coleção de cartas completa: ${S0.name}`); confetti(140); save(); }
}
// feira dos bots: o índice da economia vem do ranking (patrimônio dos jogadores)
let econ = 1, econAt = 0;
function renderFeira() {
  if (Date.now() - econAt > 60000) { econAt = Date.now(); Auth.ranking?.().then(r => { const v = FE.econIndex((r || []).map(x => Number(x.worth))); if (Math.abs(v - econ) > 0.001) { econ = v; if (currentTab === 'inventario') renderFeira(); } }).catch(() => {}); }
  const f = FE.refresh(S(), econ);
  $('#fe-idx').textContent = `economia dos jogadores: ${f.idx >= 1.02 ? 'aquecida' : f.idx <= 0.98 ? 'fraca' : 'estável'} (preços ${f.idx >= 1 ? '+' : ''}${Math.round((f.idx - 1) * 100)}%)`;
  const GROUPS = [['car', 'Veículos seminovos'], ['good', 'Safra e armazém'], ['acc', 'Acessórios com vantagem']];
  const IMG = { soja: 'farm-soja', milho: 'farm-colheita', cafe: 'farm-cafe' };
  const dealTag = it => { const d = Math.round((it.ask / it.value - 1) * 100); return d <= -3 ? `<span class="fcard__deal is-good">${-d}% abaixo da referência</span>` : d >= 3 ? `<span class="fcard__deal is-high">${d}% acima da referência</span>` : '<span class="fcard__deal">preço de referência</span>'; };
  const media = it => it.kind === 'car' ? `<img src="assets/${L.CARS[it.model].img}.webp" alt="" loading="lazy">`
    : it.kind === 'good' ? `<img src="assets/${IMG[it.good] || 'farm-soja'}.webp" alt="" loading="lazy">`
    : `<div class="fcard__acc">${avatarSVG({ ...S().avatar, acc: it.acc, hair: S().avatar.hair }, { label: it.acc, full: true })}</div>`;
  const card = it => `<article class="fcard fcard--${it.kind}">
    <div class="fcard__media">${media(it)}<span class="fcard__kind">${{ car: 'seminovo', good: `${it.qty} sacas`, acc: 'usado' }[it.kind]}</span>${dealTag(it)}</div>
    <div class="fcard__body">
      <h4>${esc(it.label.replace(' (usado, com vantagem)', ''))}</h4>
      ${it.kind === 'acc' && PK.ACC_PERKS[it.acc] ? `<p class="fcard__perk">${esc(PK.label(PK.ACC_PERKS[it.acc]))}</p>` : ''}
      <div class="fcard__seller"><span class="fcard__av">${avatarSVG(NPC_LOOK(it.bot), { label: it.bot })}</span><span>${esc(it.bot)}<small>nível ${NPC.byNick(it.bot) ? NPC.levelFor(NPC.worthAt(NPC.byNick(it.bot), S().month)) : 1}</small></span></div>
      <div class="fcard__price"><b>${brl(it.ask)}</b><small>referência ${brl(it.value)}</small></div>
      <button class="btn btn--gold fcard__go" data-act="fe-buy" data-id="${it.id}">negociar</button>
    </div></article>`;
  $('#fe-list').innerHTML = f.list.length ? GROUPS.map(([k, title]) => { const items = f.list.filter(x => x.kind === k); return items.length ? `<div class="fgroup"><h4 class="fgroup__t">${title}</h4><div class="fgroup__grid">${items.map(card).join('')}</div></div>` : ''; }).join('') : '<p class="empty glass">As bancas estão vazias. Volte no próximo mês do mundo.</p>';
  const w = f.want;
  $('#fe-want').innerHTML = w ? `<article class="fwant"><span class="fcard__av fwant__av">${avatarSVG(NPC_LOOK(w.bot), { label: w.bot })}</span>
    <div class="fwant__txt"><strong>${esc(w.bot)}</strong> quer comprar <strong>${esc(w.label)}</strong><small>oferece <b class="good">${brl(w.bid)}</b> · vale cerca de ${brl(w.value)}</small></div>
    <button class="btn btn--gold" data-act="fe-sell">negociar a venda</button></article>` : '';
}
function feiraBuy(id) {
  const it = S().feira?.list.find(x => x.id === id); if (!it) return;
  openDeal({ title: it.label, sub: `Valor de referência ${brl(it.value)}.`, who: it.bot, deal: FE.buyDeal(it), onDone: async price => {
    if (!price) return;
    if (it.kind === 'acc' && !(await ACS.take(it.acc))) return say(`${it.acc} esgotou: não tem mais nenhum para vender.`, true);
    const err = FE.buy(S(), id, price);
    if (err) { if (it.kind === 'acc') ACS.give(it.acc); return say(err[0].toUpperCase() + err.slice(1), true); }
    note(`feira: ${it.label} de ${it.bot}`, -price); award('trade'); confetti(30); say(`Comprado por ${brl(price)}.`); save(); render();
  } });
}
function feiraSell() {
  const w = S().feira?.want; if (!w) return;
  openDeal({ title: `vender ${w.label}`, sub: `Ele ofereceu ${brl(w.bid)} de primeira. Peça mais, mas sem exagero.`, who: w.bot, deal: FE.sellDeal(w), onDone: price => {
    if (!price) return;
    const err = FE.sell(S(), price);
    if (err) return say(err[0].toUpperCase() + err.slice(1), true);
    note(`feira: venda de ${w.label} para ${w.bot}`, price); award('trade'); say(`Vendido por ${brl(price)}.`); save(); render();
  } });
}
G.onLobby = l => { TUI.attach(l); CHUI.attach(l); SHUI.attach(l); LEU.attach(l); };
G.onAuctionMsg = d => LEU.onMsg(d);
G.mineOwnCard = () => MIU.ownCard() + LBU.ownCard();
G.mineShopCard = () => uniqueShop();
G.onShopMsg = (d, peer) => SHUI.onMsg(d, peer);
G.onPeers = () => { if (currentTab === 'inventario') renderInv(); SHUI.onPeers(); };
document.addEventListener('submit', e => { if (e.target.id === 'tr-chat-form') { e.preventDefault(); TUI.chat(); } });

// desempenho: cada aba só é desenhada quando está aberta (ou quando o usuário entra nela)
const PANELS = { exterior: () => EMU.render(), trabalho: () => EMU.renderWork(), estudo: () => CRU.render(), inicio: () => HOME.render(), personagem: () => renderChar(), terras: () => renderTerras(), gado: () => renderGado(), mercado: () => renderMercado(), exporta: () => renderContratos(S()),
  carros: () => renderLoja('carros'), suinos: () => SUU.render(), pesca: () => PEU.render(), artilharia: () => ARU.render(), negocios: () => { NGU.render(); renderAbate(); }, banco: () => renderBanco(), livro: () => renderLivro(), equipe: () => SFU.render(), haras: () => { SUI.render(); LEU.render(); }, futebol: () => FUI.render(), inventario: () => renderInv(), ranking: () => RKUI.render(), vip: () => VIP.render(), laranja: () => renderPomar(), cana: () => renderCana(), cartas: () => renderCartas(), granja: () => renderGranja(), loja: () => renderLoja(), mesa: () => C.renderLobby() };
let currentTab = 'mesa';
// cada parte da tela desenha separada: se uma der erro, as outras continuam (a tela nunca fica travada)
let uiErrAt = 0;
function uiError(e, where) {
  console.error(where, e);
  if (Date.now() - uiErrAt > 20000) { uiErrAt = Date.now(); say('Algo não carregou direito nesta tela. Seu progresso está salvo; se continuar, troque de aba ou recarregue.', true); }
}
function render() {
  try { EMU.syncCur(); } catch (e) { console.error('morar fora', e); }
  try { checkCollections(); } catch (e) { console.error('coleções', e); }
  try { FAL.check(); } catch (e) { console.error('falência', e); }   // conta nova no negativo: decretar falência e Bolsa Família 21
  { const n = SF.active(S()).length, b = document.getElementById('team-badge'); if (b) { b.hidden = !n; b.textContent = n; } }
  { const s = S(); CTR.ensure(s); const n = s.contracts.length >= CTR.MAX_ACTIVE ? 0 : CTR.offers(s.month || 1, s.prices).filter(o => !s.contracts.some(c => c.id === o.id)).length, b = document.getElementById('ctx-badge'); if (b) { b.hidden = !n; b.textContent = n; }
    const t = document.getElementById('ctx-teaser'); if (t) t.innerHTML = `<button type="button" class="ctx-teaser glass" data-tab-go="exporta"><span class="ctx-teaser__ico" aria-hidden="true">🚢</span><span><b>${n ? `${n} ${n === 1 ? 'proposta' : 'propostas'} de exportação neste mês` : 'contratos de exportação'}</b><small>As tradings pagam de 3% a 8% acima do preço do dia pela sua colheita.${s.contracts.length ? ` Você tem ${s.contracts.length} ${s.contracts.length === 1 ? 'contrato aberto' : 'contratos abertos'}.` : ''}</small></span><span class="ctx-teaser__go">ver propostas →</span></button>`; }   // propostas das tradings: aba própria (exportação) com o número no menu
  for (const [f, w] of [[renderHud, 'hud'], [renderMissions, 'missões'], [PANELS[currentTab], currentTab], [() => CTU.inject(currentTab), 'contador']]) { try { f?.(); } catch (e) { uiError(e, w); } }
  try { C.announce(); } catch (e) { console.error(e); }
}
G.render = () => { render(); G.onRender?.(); };
G.showCard = cs => showCard(cs);
G.callout = t => { const el = $('#race-call'); el.textContent = t; el.classList.remove('is-on'); void el.offsetWidth; el.classList.add('is-on'); };

// ---------- ações ----------
const find = (arr, id) => arr.find(x => String(x.id) === String(id));
// troca rápida de fichas (topo da tela): fichas → dinheiro ou dinheiro → fichas, com prévia
let cxDir = 'out';
function cxPaint(reset) {
  const s = S(), out = cxDir === 'out', max = out ? s.chips : Math.floor(s.money / L.CHIP), inp = $('#cx-n');
  for (const b of document.querySelectorAll('[data-cx-dir]')) { const on = b.dataset.cxDir === cxDir; b.classList.toggle('is-on', on); b.setAttribute('aria-pressed', String(on)); }
  $('#cx-have').textContent = out ? `${int(s.chips)} fichas` : brl(s.money);
  $('#cx-haveval').textContent = out ? `valem ${brl(s.chips * L.CHIP)}` : `dá para ${int(max)} fichas`;
  $('#cx-lbl').textContent = out ? 'quantas fichas trocar' : 'quantas fichas comprar';
  if (reset) inp.value = out ? s.chips || '' : Math.min(max, 500) || '';
  inp.max = max;
  const n = Math.min(Math.floor(Number(inp.value) || 0), out ? s.chips : Infinity);
  $('#cx-out').innerHTML = n > 0 ? (out ? `você recebe <b class="good">${brl(n * L.CHIP)}</b>` : `você paga <b class="bad">${brl(n * L.CHIP)}</b> e recebe <b>${int(n)} fichas</b>`) : '';
  $('#cx-go').textContent = out ? 'trocar por dinheiro' : 'comprar fichas';
}
document.addEventListener('input', e => { if (e.target.id === 'cx-n') cxPaint(); });
document.addEventListener('click', e => {
  const d = e.target.closest('[data-cx-dir]'); if (d) { cxDir = d.dataset.cxDir; cxPaint(true); }
  const p = e.target.closest('[data-cx-pct]'); if (p) { const s = S(), max = cxDir === 'out' ? s.chips : Math.floor(s.money / L.CHIP); $('#cx-n').value = Math.floor(max * Number(p.dataset.cxPct)) || ''; cxPaint(); }
  if (e.target.closest('[data-cx-close]')) $('#dlg-chipx').close();
});
const qty = name => Math.max(0, Math.floor(Number(document.querySelector(`[name="${name}"]`)?.value) || 0));

const ACTS = {
  'buy-chips'() { const n = qty('chips-buy'); if (n && pay(n * L.CHIP, `compra de ${int(n)} fichas`)) { S().chips += n; say(`${int(n)} fichas na mão.`); } },
  'open-chipx'() { cxDir = 'out'; cxPaint(true); $('#dlg-chipx').showModal(); },
  'chipx-go'() {
    const n = Math.floor(Number($('#cx-n').value) || 0), s = S();
    if (n <= 0) return say('Digite quantas fichas.', true);
    if (cxDir === 'out') {
      if (C.busyRound()) return say('Termine a mão antes de trocar as fichas.', true);
      const k = Math.min(n, s.chips); if (!k) return say('Você não tem fichas para trocar.', true);
      s.chips -= k; s.money += k * L.CHIP; note(`resgate de ${int(k)} fichas`, k * L.CHIP); say(`${int(k)} fichas viraram ${brl(k * L.CHIP)}.`);
    } else {
      if (!pay(n * L.CHIP, `compra de ${int(n)} fichas`)) return;
      s.chips += n; say(`${int(n)} fichas na mão.`);
    }
    save(); render(); $('#dlg-chipx').close();
  },
  'cash-chips'() {
    if (C.busyRound()) return say('Termine a mão antes de ir ao caixa.', true);
    const n = Math.min(qty('chips-buy'), S().chips);
    S().chips -= n; S().money += n * L.CHIP; note(`resgate de ${int(n)} fichas`, n * L.CHIP); say(`${brl(n * L.CHIP)} de volta na conta.`);
  },
  sit(id, b) { if (b.dataset.kind === 'online') C.joinOnline(id); else C.sitSolo(id); },
  'leave-table'() { C.leaveTable(); },
  invite() { C.invite(); },
  bet() { C.placeBet(); },
  hit() { C.hit(); },
  stand() { C.stand(); },
  double() { C.double(); },
  split() { C.split(); },
  'bet-clear'() { C.clearBet(); },
  'race-pick'(id) { RC.pickDog(id); },
  'race-go'() { RC.go(); },
  'race-next'() { RC.nextRace(); },
  mute() { const off = sfx.toggleMute(); $('#mute-btn').classList.toggle('is-off', off); say(off ? 'Som desligado.' : 'Som ligado.'); },
  'open-pass'() { renderPass(); $('#dlg-pass').showModal(); },
  'pass-claim'(id) { const r = P.passClaim(S(), Number(id)); if (r) { note(`passe: prêmio do nível ${id} (+${r.kind === 'chips' ? `${int(r.amount)} fichas` : brl(r.amount)})`, r.kind === 'chips' ? 0 : r.amount); say(`Passe: +${r.kind === 'chips' ? `${int(r.amount)} fichas` : brl(r.amount)}.`); confetti(40); renderPass(); } },
  'open-missions'() { renderMissions(); $('#dlg-missions').showModal(); },
  'claim-mission'(id) {
    const r = P.claimMission(S(), id);
    if (r) { say(`+${int(r)} fichas da missão.`); confetti(40); }
  },
  'spin-daily'() { spinDaily(); },
  logout() { if (confirm('Sair da conta?')) Auth.logout(); },
  'link-phone'() { linkPhone(); },
  'livro-all'() { loadLivroAll(); },
  'st-kind'(id) { SUI.setKind(id); },
  'fe-buy'(id) { feiraBuy(id); },
  'fe-sell'() { feiraSell(); },
  'card-close'() { $('#dlg-card').close(); },
  'fe-goto'() { $('.feira').scrollIntoView({ behavior: 'smooth', block: 'start' }); },
  'gr-buy'(id) { const H = GR.HOUSES[id]; if (!confirm(`Construir ${H.label} por ${brl(H.price)}?`)) return; const err = GR.buyHouse(S(), id); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note(`granja: ${H.label}`, -H.price); award('land'); confetti(40); say(`${H.label} pronto para receber pintinhos.`); },
  'gr-house'(id) { const q = Number($(`#gr-q-${id}`)?.value), v = !!$(`#gr-v-${id}`)?.checked, r = GR.house(S(), id, q, v); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true); note(`granja: compra de ${int(r.birds)} pintinhos (pago 1 vez)`, -r.cost); say(`${int(r.birds)} pintinhos alojados por ${brl(r.cost)}. A ração é cobrada em cada fechamento do mês. Venda no 2º mês, com ~2,8 kg.`); },
  'gr-sell'(id) { const l = GR.ensure(S()).lots.find(x => x.id === id); if (l && l.age < 2 && !confirm('Ainda não chegou no ponto (2º mês). Vender mesmo assim?')) return; const r = GR.sellLot(S(), id); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true); note(`granja: venda de ${int(r.lot.birds)} frangos${r.profit != null ? ` (${r.profit >= 0 ? 'lucro' : 'prejuízo'} do lote ${brl(Math.abs(r.profit))})` : ''}`, r.amount); confetti(50); sfx.play('stack', 0.6); say(`Lote vendido ao frigorífico por ${brl(r.amount)}.${r.profit != null ? ` Gasto total do lote ${brl(r.cost)}: ${r.profit >= 0 ? 'lucro' : 'prejuízo'} de ${brl(Math.abs(r.profit))}.` : ''}`); },
  'gr-sellhouse'(id) { if (!confirm('Vender este galpão?')) return; const r = GR.sellHouse(S(), id); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true); note('granja: venda de galpão', r.amount); say(`Galpão vendido por ${brl(r.amount)}.`); },
  'pm-plant'(id) { const l = find(S().lands, id), busy = L.pastureBusy(S(), l); if (busy) return say(busy[0].toUpperCase() + busy.slice(1), true); if (!confirm(`Plantar pomar de laranja em ${l.ha} ha por ${brl(l.ha * PM.ORANGE.plant)}? A primeira colheita vem em ${PM.ORANGE.grow} meses e depois a cada ${PM.ORANGE.cycle}.`)) return; const err = PM.plant(S(), l); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note(`pomar de laranja, ${l.ha} ha`, -l.ha * PM.ORANGE.plant); award('plant'); say('Mudas plantadas. Mantenha o defensivo ligado para segurar a praga.'); },
  'cn-plant'(id) { const l = find(S().lands, id), lg = CN.logistics(S(), l), busy = L.pastureBusy(S(), l); if (busy) return say(busy[0].toUpperCase() + busy.slice(1), true); if (!confirm(`Plantar cana em ${l.ha} ha por ${brl(l.ha * CN.CANE.plant)}? Primeiro corte em ${CN.CANE.first} meses, depois a cada ${CN.CANE.cycle}. Usina a ${lg.km} km.`)) return; const err = CN.plant(S(), l); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note(`plantio de cana, ${l.ha} ha`, -l.ha * CN.CANE.plant); award('plant'); say('Cana plantada. Deixe os tratos culturais ligados para segurar a broca.'); },
  'cn-care'(id) { const on = CN.toggleCare(find(S().lands, id)); say(on ? 'Tratos culturais ligados.' : 'Tratos desligados: a broca e o mato vão tomar a cana.', !on); },
  'cn-uproot'(id) { if (!confirm('Arrancar o canavial? Depois você pode plantar de novo (reforma).')) return; CN.uproot(find(S().lands, id)); say('Canavial arrancado. A terra está livre para replantar.'); },
  'cn-buyharv'() { if (!confirm(`Comprar colhedora por ${brl(CN.HARVESTER.price)}? O corte cai de ${brl(CN.LOGI.cutThird)} para ${brl(CN.LOGI.cutOwn)} por tonelada, com custo fixo de ${brl(CN.HARVESTER.upkeep)}/mês.`)) return; const err = CN.buyHarvester(S()); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note('compra de colhedora de cana', -CN.HARVESTER.price); confetti(40); say('Colhedora na fazenda!'); },
  'cn-sellharv'() { if (!confirm('Vender a colhedora?')) return; const v = CN.sellHarvester(S()); note('venda da colhedora', v); say(`Colhedora vendida por ${brl(v)}.`); },
  'pm-sellall'() { const s = S(), n = s.stock.laranja || 0; if (!n) return; const own = Math.min(n, Math.floor(CTR.ensure(s).colhido.laranja || 0)), v = s.prices.laranja * (1 - L.MARKET_FEE) * (own * PK.mult(s, 'laranja') + (n - own)); s.stock.laranja = 0; s.colhido.laranja = Math.max(0, (s.colhido.laranja || 0) - own); s.money += v; note(`venda de ${int(n)} caixas de laranja`, v); confetti(30); say(`Laranja vendida por ${brl(v)}.`); },
  'pm-spray'(id) { const l = find(S().lands, id), on = PM.toggleSpray(l); say(on ? 'Defensivo ligado: a praga cai e a colheita fica cheia.' : 'Defensivo desligado: a praga vai subir e a colheita cai.', !on); },
  'pm-uproot'(id) { if (!confirm('Arrancar o pomar? Você perde as árvores.')) return; PM.uproot(find(S().lands, id)); say('Pomar arrancado. A terra está livre.'); },
  'ab-kill'(id) { const h = find(S().herd, id); if (!h) return; const r = AB.slaughter(S(), h.id); if (r.err) return say(r.err, true); note(`abate de ${r.heads} bois${r.own ? ` (${r.own} no seu frigorífico)` : ' (frigorífico de terceiros)'}`, r.amount); confetti(30); say(`Lote abatido: ${brl(r.amount)}.`); },
  'ab-build'() { if (!confirm(`Construir seu frigorífico por ${brl(AB.OWN.price)}? Abate até ${AB.OWN.cap} bois por mês, paga mais pela arroba e vende o couro. Custo fixo de ${brl(AB.OWN.fixed)} por mês.`)) return; const err = AB.build(S()); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note('construção do frigorífico', -AB.OWN.price); confetti(60); say('Frigorífico pronto! Ele já está aberto para outros jogadores abaterem aqui pagando a sua taxa.'); setTimeout(FN.publish, 300); },
  'ab-killown'(id) { const h = find(S().herd, id); if (!h) return; const r = AB.slaughterOwn(S(), h.id); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true); note(`abate de ${r.own} bois no seu frigorífico`, r.amount); confetti(30); say(`${r.own} bois abatidos no seu frigorífico: ${brl(r.amount)}. ${r.left} continuam no pasto.`); },
  'ab-killp'(id, b) { FN.killAt(id, b?.dataset.owner || document.getElementById(`abp-${id}`)?.value); },
  'ab-sellplant'() { if (!confirm('Vender o frigorífico?')) return; FN.close(); const v = AB.sellPlant(S()); note('venda do frigorífico', v); say(`Frigorífico vendido por ${brl(v)}.`); },
  'ab-buyfat'() { const n = qty('fat'); const r = AB.buyAndSlaughter(S(), n); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true); note(`compra de ${n} bois gordos para abate`, -r.cost); note(`abate de ${n} bois no seu frigorífico`, r.amount); say(`${n} bois abatidos: lucro de ${brl(r.profit)}.`, r.profit < 0); },
  'rk-cat'(id) { RKUI.setCat(id); },
  'of-use'(id) { offerUse = offerUse === id ? '' : id || ''; renderTerras(); },
  'rk-page'(id) { RKUI.setPage(id); },
  'rk-online'() { RKUI.toggleOnline(); },
  'rk-pais'(id) { RKUI.setPais(id); },
  'rk-paisbox'() { RKUI.togglePais(); },
  'shop-sell'(id) { SHUI.sellNow(id); },
  'shop-list'(id) { SHUI.listItem(id); },
  'shop-unlist'(id) { SHUI.unlist(id); },
  'shop-buy'(id) { SHUI.buy(id); },
  'shop-cat'(id) { SHUI.setCat(id); },
  'shop-npc'(id) { SHUI.buyNpc(id); },
  'shop-offer-yes'(id) { SHUI.acceptOffer(id); },
  'bo-yes'() { const o = BO.offerFor(S(), Live.now()); if (!o) return say('A proposta expirou.', true); boSettle(o, o.total); },
  'bo-no'() { const o = BO.offerFor(S(), Live.now()); if (o) boClose(o); },
  'bo-block'() { const o = BO.offerFor(S(), Live.now()); if (!o || !confirm(`Bloquear ${o.bot}? Ele não vai mais te mandar propostas nem aparecer na Resenha. Dá para desbloquear no perfil dele ou no seu.`)) return; setBlocked(blockKey(o.bot, o.botId), true); boClose(o, true); say(`${o.bot} bloqueado.`); },
  'toggle-block'(key, b) { const on = !(S().blocked || []).includes(key); if (on && !confirm(`Bloquear ${b.dataset.name}? Não vai mais mandar propostas nem aparecer na Resenha.`)) return; setBlocked(key, on); save(); say(on ? `${b.dataset.name} bloqueado.` : `${b.dataset.name} desbloqueado.`); const d = $('#dlg-profile'); if (d.open && b.dataset.reopen) openProfile(b.dataset.reopen); },
  'bo-deal'() {
    const o = BO.offerFor(S(), Live.now()); if (!o) return say('A proposta expirou.', true);
    openDeal({ title: `negócio com ${o.bot}`, sub: o.txt, who: o.bot, deal: BO.dealFor(o), onDone: price => { if (price) boSettle(o, price); else boClose(o, true); } });
  },
  'shop-offer-no'(id) { SHUI.rejectOffer(id); },
  'ft-take'(id) { FUI.take(id); },
  'ft-slot'(id) { FUI.openSlot(id); },
  'ft-pick'(id) { FUI.pick(id); },
  'ft-auto'() { FUI.autoXI(); },
  'ft-side'(id) { FUI.setSide(id); },
  'ft-train'(id) { FUI.train(id); },
  'ft-mk'(id) { FUI.setMk(id); },
  'ft-poach'(id) { FUI.poach(id); },
  'ft-div'(id) { FUI.setPickDiv(id); },
  'ft-haggle'(id) { FUI.haggle(id); },
  'ft-quick'() { FUI.quick(); },
  'ft-stadium'() { FUI.stadium(); },
  'ft-stadname'() { const c = S().fut; if (!c) return; const n = (prompt('Nome do estádio:', FT.stadName(c)) || '').replace(/[<>]/g, '').trim().slice(0, 32); if (!n) return; c.stadName = n; save(); render(); say(`Estádio batizado: ${n}.`); },
  'ft-offer-yes'(id) { FUI.answer(id, true); },
  'ft-offer-no'(id) { FUI.answer(id, false); },
  'trade-invite'(id) { const d = $('#dlg-profile'); if (d.open) d.close(); TUI.invite(id); },
  'trade-yes'() { TUI.answer(true); },
  'trade-no'() { TUI.answer(false); },
  'trade-add'() { TUI.addPicked(); },
  'trade-chips'() { TUI.addAmount('chips'); },
  'trade-money'() { TUI.addAmount('money'); },
  'trade-remove'(id) { TUI.remove(id); },
  'trade-bot'(id) { const d = $('#dlg-profile'); if (d.open) d.close(); TUI.inviteBot(id); },
  'trade-botadd'() { TUI.botAdd(); },
  'trade-botdrop'(id) { TUI.botDrop(id); },
  'trade-lock'() { TUI.lock(); },
  'trade-confirm'() { TUI.confirmTrade(); },
  'trade-cancel'() { TUI.cancel(); },
  'ft-view'(id) { FUI.setView(id); },
  'ft-buy'(id) { FUI.buy(id); },
  'ft-sell'(id) { FUI.sell(id); },
  'ft-season'() { FUI.seasonEnd(); },
  'ft-play'() { FUI.play(); },
  'ft-close'() { FUI.closeMatch(); },
  'st-buy'(id) { SUI.buy(id); },
  'st-train'(id, b) { SUI.train(id, b.dataset.k); },
  'st-treat'(id) { SUI.treat(id); },
  'st-sell'(id) { SUI.sell(id); },
  'st-premium'(id) { SUI.premium(id); },
  'st-enter'(id) { SUI.enter(id); },
  'stable-close'() { SUI.closeRace(); },
  wipe() {
    // digitar APAGAR: um clique + OK apagou a conta de R$ 30 mi do jhonatas (27/11 20:55) e ele voltou do zero
    if ((prompt('Isso APAGA a sua conta inteira (dinheiro, terras, empresas, nível) e não pode ser desfeito.\n\nPara confirmar, digite APAGAR:') || '').trim().toUpperCase() !== 'APAGAR') return say('Nada foi apagado.');
    Auth.wipe();
  },
  'close-daily'() { $('#dlg-daily').close(); },
  'sorte-open'() { SO.open(); },
  'sorte-spin'() { SO.doSpin(); },
  'sorte-close'() { SO.close(); },
  'map-lot'(id) { flyToLot(id); },
  'show-card'(id) { const el = document.querySelector(`.lcard[data-pin="${id}"]`); el?.scrollIntoView({ behavior: 'smooth', block: 'center' }); el?.classList.add('is-hot'); setTimeout(() => el?.classList.remove('is-hot'), 2000); },
  'rl-spin'() { RL.spin(); },
  'rl-clear'() { RL.clearBets(); },
  'rl-double'() { RL.doubleBets(); },
  'av-press'() { AV.press(); },
  'tr-buy'() { TR.open(1); },
  'tr-sell'() { TR.open(-1); },
  'tr-dur'(id) { TR.pickDur(id); },
  'tr-tf'(id) { TR.pickTf(id); },
  'tr-asset'(id) { TR.pickAsset(id); },
  'edit-char'() { $('#dlg-profile').close(); G.goto('personagem'); },
  'char-tab'(id) { charTab = id; renderChar(); },
  'toggle-nt'() { const on = ntOff('aviso') || ntOff('chat'); ntSet('aviso', on); ntSet('chat', on); say(on ? 'Avisos ligados de novo.' : 'Avisos desligados (erros ainda aparecem).'); openProfile('me'); },
  'close-profile'() { const d = $('#dlg-profile'); if (d.open) d.close(); },
  'toggle-private'() { const s = S(); if (!VIP.isOn()) return say('O perfil privado é exclusivo do VIP: ative na aba VIP.', true); s.privateProfile = !privOn(s); save(); say(s.privateProfile ? 'Perfil privado: os outros só veem seus troféus.' : 'Perfil público de novo.'); openProfile('me'); },
  'goto-vip'() { document.querySelectorAll('dialog[open]').forEach(d => d.close()); G.goto('vip'); },
  async look(id, b) {
    const k = b.dataset.k, opt = CATALOG[k].opts.find(o => String(o.id) === id), tag = `${k}:${opt.id}`;
    if (opt.price && !S().owned.includes(tag)) {
      if (!confirm(`Comprar ${opt.id} por ${brl(opt.price)}?`)) return;
      if (k === 'acc' && !(await ACS.take(opt.id))) { renderChar(); return say(`${opt.id} esgotou na loja. Procure de outro jogador no Feirão 21.`, true); }
      if (!pay(opt.price, `loja de luxo: ${opt.id}`)) { if (k === 'acc') ACS.give(opt.id); return; }
      S().owned.push(tag); say(`${opt.id} no seu guarda-roupa.`);
    }
    if (k === 'acc') toggleAcc(S().avatar, opt.id); else S().avatar[k] = typeof CATALOG[k].opts[0].id === 'number' ? Number(id) : id;
    if (k === 'sex' && id === 'menina') { const av = S().avatar; av.beard = 'nenhuma'; if (['curto', 'degradê', 'raspado'].includes(av.hair || 'curto')) av.hair = 'longo'; }   // virou menina: tira a barba e solta o cabelo
    C.updateInfo();
    save(); render();   // a compra espera o estoque do servidor: o clique já tinha redesenhado a tela antes, então redesenha de novo com a peça nova (antes parecia que o "ok" não fazia nada)
  },
  'buy-land'(idv) {
    const o = find(S().offers, idv);
    const al = o && EC.saturationAlert(o.region, REG_INFO, L.REGIONS);   // região saturada: avisa com os números e sugere outras
    if (al && !confirm(`${al.title}\n\n${al.text}${al.alt.length ? `\n\nTalvez seja hora de explorar outras regiões:\n${al.alt.map(a => `• ${a.name} (${a.use}): ${a.why}`).join('\n')}` : ''}\n\nComprar mesmo assim?`)) return;
    // a lista de ofertas troca na virada do mês: confirma o que está comprando (antes o clique caía na oferta nova do mesmo lugar)
    if (o && !confirm(landAsk(S(), o, `Comprar ${int(o.ha)} ha em ${o.region} por ${brl(o.value)}?`))) return;
    if (o && pay(o.value, `compra de ${o.ha} ha, ${o.region}`)) {
      S().offers.splice(S().offers.indexOf(o), 1); S().lands.push({ ...o, own: true, leasedOut: false, cost: o.value, bought: S().month }); say('Terra registrada no seu nome.'); award('land'); offerWell(S().lands[S().lands.length - 1]);
    }
  },
  'buy-land-cards'(idv) {
    const o = find(S().offers, idv); if (!o) return;
    if (!confirm(landAsk(S(), o, `Comprar ${int(o.ha)} ha em ${o.region}?`))) return;
    if (!confirm(`Pagar ${brl(o.value)} com cartas? Cada carta vale ${Math.round(CD.LAND_RATE * 100)}% do valor dela e o troco volta em dinheiro.`)) return;
    const r = CD.payWith(S(), o.value);
    if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
    S().offers.splice(S().offers.indexOf(o), 1); S().lands.push({ ...o, own: true, leasedOut: false, cost: o.value, bought: S().month });
    note(`compra de ${o.ha} ha com ${r.used.length} cartas`, r.change); award('land'); confetti(50);
    say(`Terra comprada com ${r.used.length} carta${r.used.length > 1 ? 's' : ''}.${r.change ? ` Troco: ${brl(r.change)}.` : ''}`);
    offerWell(S().lands[S().lands.length - 1]);
  },
  'map-owner'(id) { lmap?.closePopup(); showOwner(id); },
  'card-pack'(id) {
    const P = CD.packInfo(id || 'ouro'), r = CD.openPack(S(), id || 'ouro', Math.random, Live.now());
    if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
    note(P.label, -P.price); showCard(r.cards);
  },
  'card-sell'(id) {
    const c = (S().cards || []).find(x => x.id === id); if (!c) return;
    if (!confirm(`Vender ${CD.label(c)} para a loja por ${brl(Math.round(CD.value(c) * CD.SELL))}?

A carta vale ${brl(CD.value(c))}, mas a loja paga só ${Math.round(CD.SELL * 100)}%. Para receber mais, anuncie no Feirão ou troque com outro jogador.`)) return;
    const v = CD.sell(S(), id); note(`venda da carta ${CD.label(c)}`, v); say(`Carta vendida por ${brl(v)}.`);
  },
  'rent-land'(idv) {
    const o = find(S().offers, idv); if (!o) return;
    // caixa para 3 meses de TODOS os aluguéis (os que já paga + este): antes dava para arrendar terra sem fim e afundar no negativo
    const rentAll = (S().lands || []).filter(l => !l.own).reduce((t, l) => t + L.rentNow(l), 0) + o.value * L.RENT_PAY, needR = rentAll * 3;
    if (S().money < needR) return say(`Para arrendar precisa ter em caixa 3 meses de todos os seus aluguéis (${brl(needR)}; hoje paga ${brl(rentAll - o.value * L.RENT_PAY)} por mês).`, true);
    if (!confirm(landAsk(S(), o, `Arrendar ${int(o.ha)} ha em ${o.region} por ${brl(o.value * L.RENT_PAY)} ao mês?`))) return;
    S().offers.splice(S().offers.indexOf(o), 1); S().lands.push({ ...o, own: false, leasedOut: false });
    say(`Arrendada por ${brl(o.value * L.RENT_PAY)} ao mês (reajuste de ${Math.round(L.RENT_RAISE * 100)}% ao ano). Serve para ${useTxt(o)}.${o.use !== 'pasto' ? ' Lavoura só com trator.' : ''} O aluguel pago abate a compra depois.`); award('land');
  },
  'buy-rented'(idv) {
    const l = find(S().lands, idv), price = L.buyRentedPrice(l);
    if (!confirm(`Comprar esta terra por ${brl(price)}? O aluguel que você já pagou abate ${brl(L.rentCredit(l))}.`)) return;
    const err = L.buyRented(S(), l);
    if (err) return say(err[0].toUpperCase() + err.slice(1), true);
    note(`compra de ${l.ha} ha, ${l.region} (abatendo aluguel)`, -price); award('land'); confetti(60); say('Agora a terra é sua: sem aluguel, com todas as vantagens.');
  },
  'return-land'(idv) { const l = find(S().lands, idv); if (l.oid != null && AM.isPeer(S(), l.friend)) AMU.peerMsg(l.friend, { t: 'pback', what: 'land', oid: l.oid, owner: true }); S().lands.splice(S().lands.indexOf(l), 1); say('Terra devolvida ao dono.'); },
  lease(idv) { const l = find(S().lands, idv), busy = !l.leasedOut && L.pastureBusy(S(), l); if (busy) return say(busy[0].toUpperCase() + busy.slice(1), true); if (l.leaseTo && AM.isPeer(S(), l.leaseTo)) AMU.peerMsg(l.leaseTo, { t: 'pback', what: 'land', oid: l.id, owner: false }); l.leasedOut = !l.leasedOut; delete l.leaseTo; say(l.leasedOut ? 'Contrato de arrendamento assinado.' : 'Terra de volta para o seu uso.'); },
  'sell-land'(idv) {
    const l = find(S().lands, idv);
    const v = L.landSale(S(), l) + Math.round((PM.orchardValue(S(), l) + CN.caneValue(S(), l)) * 0.9);
    if (!confirm(`Vender ${l.ha} ha em ${l.region} por ${brl(v)}?${l.crop ? ' A lavoura plantada vai junto.' : ''}${l.orchard ? ' O pomar vai junto (já está no preço).' : ''}`)) return;
    S().lands.splice(S().lands.indexOf(l), 1); S().money += v; note(`venda de ${l.ha} ha, ${l.region}`, v); say('Terra vendida.');
  },
  well(idv) {
    const l = find(S().lands, idv); if (!confirm(`Furar um poço artesiano em ${l.region} por ${brl(L.WELL_COST)}? Com água o pasto passa a levar ${int(Math.round(l.ha))} bois.`)) return;
    const err = L.drillWell(S(), l); if (err) return say(err[0].toUpperCase() + err.slice(1), true);
    note(`poço artesiano, ${l.region}`, -L.WELL_COST); say('Poço furado: o pasto agora tem água para o gado.');
  },
  plant(idv) {
    const l = find(S().lands, idv), crop = $(`#crop-${idv}`)?.value, seg = !!$(`#seg-${idv}`)?.checked;
    if (!crop) return;
    const cost = L.plantTotal(S(), crop, l.ha, !l.own, seg), err = L.plant(S(), l, crop, seg);
    if (err) return say(err, true);
    const fm = l.crop.formula;   // Fórmula do estoque (lab.js): nota à parte e sem valor, para não virar notícia
    note(`plantio de ${L.CROPS[crop].label}, ${l.ha} ha${seg ? ' (com seguro agrícola)' : ''}`, -(cost - (fm?.save || 0)));
    if (fm) { note(`insumos: ${fm.gal} galões de Fórmula aplicados (economia de ${brl(fm.save)})`, 0); say(`🧪 ${fm.gal} galões de Fórmula aplicados: o plantio saiu ${brl(fm.save)} mais barato.`); }
    say(`${L.CROPS[crop].label} plantada${seg ? ' com seguro' : ''}. Colheita em ${L.CROPS[crop].months} meses.`); award('plant'); if (seg) award('insured');
  },
  'buy-calves'() {
    const n = qty('calves');
    if (n && pay(Math.round(n * S().prices.bezerro * PK.mult(S(), 'animais')), `compra de ${n} bezerros`)) { S().herd.push({ id: S().nextId++, heads: n, kg: 180 }); say(`${n} bezerros no rebanho.`); award('calves'); }
  },
  'sell-herd'(idv) {
    const h = find(S().herd, idv);
    const v = h.heads * L.arrobas(h.kg) * S().prices.arroba * (1 - L.cattleFee(S())) * PK.mult(S(), 'cattle');
    S().herd.splice(S().herd.indexOf(h), 1); S().money += v; note(`venda de ${h.heads} cabeças`, v); say(`Lote vendido por ${brl(v)}.`); award('sellherd');
  },
  'ctx-accept'(id) { const s = S(), o = CTR.offers(s.month || 1, s.prices).find(x => x.id === id);
    if (!o) return say('Essa proposta acabou: o mês virou e chegaram propostas novas. Confira a lista de novo.', true);
    // confirma com os números de verdade (na virada do mês a lista troca embaixo do dedo: o Buu fechou 2.250 sacas querendo 750)
    if (!confirm(`Fechar contrato com a ${o.trader}?\n\n${int(o.qty)} sacas de ${CTR.GOODS[o.good].label} a ${brl(o.price)} a saca (total ${brl(o.qty * o.price)})\nEntrega em até ${o.months} meses. Sem entregar: multa de ${brl(o.qty * o.price * CTR.FINE)}.\nDá para desistir sem multa até ${CTR.FREE_QUIT} meses depois de fechar.\n\n📦 Para entregar, as sacas precisam estar no SEU ARMAZÉM (${(o.qty * 0.06).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} t). Hoje cabem mais ${int(CTR.fit(s, o).room)} sacas. Colheita sem espaço é vendida na hora e não conta para o contrato.`)) return;
    if (CTR.offers(S().month || 1, S().prices).every(x => x.id !== id)) return say('O mês virou enquanto você confirmava: essa proposta acabou. Confira as novas.', true);
    const err = CTR.accept(s, o); if (err) return say(err[0].toUpperCase() + err.slice(1), true);
    note(`contrato fechado com a ${o.trader}: ${o.qty} sacas de ${CTR.GOODS[o.good].label} a R$ ${o.price.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`); say(`Contrato fechado com a ${o.trader}. Entregue em até ${o.months} meses.`); award('contract'); },
  'ctx-quit'(id) { const s = S(), c = s.contracts.find(x => x.id === id); if (!c) return;
    const free = CTR.freeQuit(s, c); if (!confirm(`Desistir do contrato de ${int(c.qty)} sacas de ${CTR.GOODS[c.good].label} com a ${c.trader}?${free ? ' Sem multa.' : ` Multa de ${brl(c.qty * c.price * CTR.FINE)}.`}`)) return;
    const r = CTR.quit(s, id); if (r.err) return say(r.err, true);
    note(`desistiu do contrato com a ${c.trader} (${c.qty} sacas de ${CTR.GOODS[c.good].label})${r.fine ? ': multa' : ', sem multa'}`, -r.fine); say(r.fine ? `Contrato cancelado. Multa de ${brl(r.fine)}.` : 'Contrato cancelado sem multa.'); },
  'ctx-deliver'(id) { const r = CTR.deliver(S(), id); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
    note(`exportação: ${r.c.qty} sacas de ${CTR.GOODS[r.c.good].label} entregues à ${r.c.trader}`, r.value); say(`Entregue! A ${r.c.trader} pagou ${brl(r.value)}.`); confetti(60); award('export'); },
  'buy-good'(k) { const n = qty(`q-${k}`); NG.ensure(S()); if (n > NG.room(S(), k)) return say(`Não cabe no armazém: dá para guardar mais ${int(NG.room(S(), k))}. Compre galpões na loja.`, true); if (n && pay(n * S().prices[k], `compra de ${n} sacas de ${GOODS[k]}`)) { S().stock[k] += n; say('Mercadoria no armazém.'); } },
  'sell-good'(k) {
    const n = Math.min(qty(`q-${k}`), S().stock[k]);
    if (!n) return say(`Você não tem ${GOODS[k]} no armazém.`, true);
    // vantagem de venda (chapéu de palha, graneleiro, título) só vale para a colheita própria (s.colhido, igual aos contratos):
    // antes valia para saca comprada no mercado e comprar e vender na hora dava lucro sem fim (Peixotinos, café, 11/12)
    const own = Math.min(n, Math.floor(CTR.ensure(S()).colhido[k] || 0)), perk = k === 'laranja' ? PK.mult(S(), 'laranja') : ['soja', 'milho', 'cafe'].includes(k) ? PK.mult(S(), 'grain') : 1;
    const v = S().prices[k] * (1 - L.MARKET_FEE) * (own * perk + (n - own));
    S().stock[k] -= n; S().colhido[k] = Math.max(0, (S().colhido[k] || 0) - own); S().money += v; note(`venda de ${n} sacas de ${GOODS[k]}`, v); say(`Vendido por ${brl(v)}.`);
  },
  'buy-car'(id) {
    const c = L.CARS[id];
    if (c.type === 'maquina' && c.crop !== 'ouro' && !PM.COVER[id] && S().cars.some(x => x.model === id)) return say('Essa máquina já está na sua fazenda.', true);   // frota da mina pode ter várias
    if (!confirm(`Comprar ${c.name} por ${brl(c.price)}?`)) return;
    if (!pay(c.price, `loja 21: ${c.name}`)) return;
    S().cars.push({ id: S().nextId++, model: id, value: c.price });
    say(`${c.name} na sua garagem.`); confetti(60); award('car');
    if (c.price >= 1e7) award('hypercar');
  },
  'fix-car'(idv) {
    const car = find(S().cars, idv), c = car && L.CARS[car.model]; if (!car?.broken) return;
    if (!confirm(`Levar ${c.name} à oficina e consertar ${car.broken.part} por ${brl(car.broken.cost)}?`)) return;
    const part = car.broken.part, r = L.fixCar(S(), car.id); if (typeof r === 'string') return say(r[0].toUpperCase() + r.slice(1), true);
    note(`oficina: conserto de ${part} do ${c.name}`, -r.value); say(`${c.name} consertado e de volta ao trabalho.`); save(); render();
  },
  'sell-car'(idv) {
    const car = find(S().cars, idv), c = L.CARS[car.model], v = Math.max(0, car.value * L.CAR_BUYBACK - (car.broken?.cost || 0));   // quebrado: a loja desconta o conserto
    if (!confirm(`Vender ${c.name} por ${brl(v)}?${car.broken ? ' (quebrado: a loja desconta o conserto)' : ''}`)) return;
    S().cars.splice(S().cars.indexOf(car), 1); S().money += v; note(`venda do ${c.name}`, v); say('Carro vendido.');
  },
  borrow() {
    const v = qty('loan');
    if (!v) return;
    const br = L.bankRisk(S());
    if (v > br.limit) return say(br.high ? `O banco não tem capacidade para esse valor: o máximo para você agora é ${brl(br.limit)}. Para operar mais alto, busque uma instituição maior ou tenha o seu próprio banco (aba negócios).` : 'Acima do seu crédito. O banco empresta contra terra e gado.', true);
    S().loans.push({ id: S().nextId++, bal: v, rate: br.rate, left: 12, missed: 0 });
    S().money += v; note('empréstimo do banco, 12 parcelas', v); say(`${brl(v)} na conta. A parcela sai todo mês.`);
  },
  payoff(idv) { const l = find(S().loans, idv); if (pay(l.bal, 'quitação de empréstimo', false)) { S().loans.splice(S().loans.indexOf(l), 1); say('Dívida quitada.'); } },
  reset() {
    if (!confirm('Começar um jogo novo? O progresso atual será apagado.')) return;
    C.leaveTable(); reset(); say('Jogo novo. R$ 100.000 na conta.');
  },
};

document.addEventListener('click', e => {
  const add = e.target.closest('[data-add]');
  if (add) { C.addBet(Number(add.dataset.add)); return; }
  const pf = e.target.closest('[data-profile]');
  if (pf && pf.dataset.profile) { openProfile(pf.dataset.profile); return; }
  const close = e.target.closest('[data-close]');
  if (close) { close.closest('dialog').close(); return; }
  const sub = e.target.closest('[data-sub]');
  if (sub) { showSub(sub.dataset.sub); return; }
  const rc = e.target.closest('[data-rchip]');
  if (rc) { RL.pickChip(rc.dataset.rchip); return; }
  const rb = e.target.closest('[data-rbet]');
  if (rb) { RL.placeBet(rb.dataset.rbet); return; }
  const aq = e.target.closest('[data-av-quick]');
  if (aq) { AV.quick(Number(aq.dataset.avQuick)); return; }
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const act = b.dataset.act;
  try { const r = ACTS[act]?.(b.dataset.id, b); if (r?.catch) r.catch(e => { uiError(e, act); save(); render(); }); } catch (e) { uiError(e, act); save(); render(); return; }
  if (['rk-pais', 'rk-paisbox', 'rl-double', 'pass-claim', 'st-train', 'trade-invite', 'trade-yes', 'trade-no', 'trade-add', 'trade-chips', 'trade-money', 'trade-remove', 'trade-bot', 'trade-botadd', 'trade-botdrop', 'trade-lock', 'trade-confirm', 'trade-cancel', 'ft-play', 'ft-close', 'ft-quick', 'rk-cat', 'rk-page', 'rk-online', 'shop-cat', 'shop-sell', 'shop-list', 'shop-unlist', 'shop-buy', 'ft-slot', 'ft-pick', 'ft-auto', 'fe-buy', 'fe-sell', 'fe-goto', 'card-close', 'ft-haggle', 'ft-poach', 'ft-train', 'job-start', 'job-accept', 'job-confirm', 'job-repair', 'double', 'split', 'logout', 'wipe', 'st-enter', 'stable-close', 'sit', 'leave-table', 'invite', 'bet', 'hit', 'stand', 'bet-clear', 'race-go', 'race-pick', 'race-next', 'mute', 'rl-spin', 'rl-clear', 'av-press', 'tr-buy', 'tr-sell', 'tr-dur', 'tr-tf', 'tr-asset', 'spin-daily', 'map-lot', 'show-card'].includes(act)) return;
  checkAch(); save(); render();
});
$('#map-back').addEventListener('click', () => { lmap?.flyTo([-14, -51], 4, { duration: 1.4 }); $('#map-title').textContent = 'satélite'; if (focusOwner) { focusOwner = ''; drawLots(); } });
document.addEventListener('input', e => { if (e.target.name === 'tr-amt') TR.tick(); });

// abas do futebol: ao vivo e apostas / meu clube
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fsub]'); if (!b) return;
  document.querySelectorAll('[data-fsub]').forEach(x => x.classList.toggle('is-on', x === b));
  $('#fsub-live').hidden = b.dataset.fsub !== 'live'; $('#fsub-clube').hidden = b.dataset.fsub !== 'clube';
  FB.setActive(b.dataset.fsub === 'live');
});

// quem está em cada jogo agora: você + jogadores de verdade (anel roxo) + quantos jogadores da casa estão nas mesas
const HOUSE_BOTS = { 21: ['bot-dorival', 'bot-azul', 'bot-porto', 'bot-esm', 'bot-vip', 'bot-dia', 'bot-high', 'bot-mag'], roleta: ['rl'], aviator: ['av'],
  truco: ['tr-boteco', 'tr-praca', 'tr-ouro', 'tr-magnata'], sinuca: ['sn-bar', 'sn-clube', 'sn-pro', 'sn-magnata'],
  poker: ['pk-calcada', 'pk-boteco', 'pk-praca', 'pk-clube', 'pk-fazenda', 'pk-pro', 'pk-leilao', 'pk-vip', 'pk-magnata', 'pk-diamante', 'pk-high', 'pk-dono'] };
let curSub = '21';
function liveStrip() {
  const onMesa = !$('#p-mesa')?.hidden;
  C.setPlay({ game: onMesa ? curSub : null, ...(onMesa ? {} : { bet: 0, out: 0 }) });
  if (!onMesa) return;
  const box = document.getElementById(`sub-${curSub}`); if (!box) return;
  let el = box.querySelector(':scope > .live-strip');
  if (!el) { el = document.createElement('div'); el.className = 'live-strip glass'; box.prepend(el); }
  const real = C.playersIn(curSub), bots = (HOUSE_BOTS[curSub] || []).flatMap(id => BOTS(id, Date.now(), 3));
  const av = (name, look, cls) => `<span class="ls-p ${cls}" title="${esc(name)}"><span class="ls-av">${avatarSVG(look || {}, { label: name })}</span><em>${esc(name)}</em></span>`;
  el.innerHTML = `<span class="ls-t"><i></i>jogando agora</span><div class="ls-list">${av('você', profileOf().look, 'is-me')}${real.map(p => av(p.name, p.look, 'is-real')).join('')}
    ${bots.slice(0, 6).map(n => av(n, NPC.byNick(n)?.look, 'is-bot')).join('')}</div>
    <span class="ls-n"><b>${real.length + 1 + bots.length}</b> jogando</span>`;
}
setInterval(liveStrip, 4000);

// abas internas do cassino
function showSub(name) {
  curSub = name; setTimeout(liveStrip, 0);
  document.querySelectorAll('[data-sub]').forEach(b => b.classList.toggle('is-on', b.dataset.sub === name));
  for (const s of ['21', 'roleta', 'aviator', 'truco', 'sinuca', 'poker']) document.getElementById(`sub-${s}`).hidden = s !== name;
  AV.setActive(name === 'aviator' && !$('#p-mesa').hidden);
  if (name === 'truco') TRU.renderLobby(); if (name === 'sinuca') SNU.renderLobby(); if (name === 'poker') PKU.renderLobby();
}

// atalhos da mesa: 1-5 fichas, espaço aposta, H pede, S para, R regras
const CHIP_KEYS = { 1: 5, 2: 25, 3: 100, 4: 500, 5: 1000 };
document.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || document.querySelector('dialog[open]') || $('#room').hidden || $('#p-mesa').hidden || $('#sub-21').hidden) return;
  const k = e.key.toLowerCase();
  if (CHIP_KEYS[k]) C.addBet(CHIP_KEYS[k]);
  else if (k === ' ') { e.preventDefault(); C.placeBet(); }
  else if (k === 'h') C.hit();
  else if (k === 's') C.stand();
  else if (k === 'd') C.double();
  else if (k === 'p') C.split();
  else if (k === 'r') $('#dlg-rules').showModal();
});
$('#mute-btn').classList.toggle('is-off', sfx.isMuted());
document.addEventListener('input', e => { if (e.target.name === 'rbet' || e.target.name === 'rtype') RC.slip(); });
document.addEventListener('change', e => { if (e.target.name === 'rtype') RC.slip(); });

$('#create-form').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  C.hostOnline({ name: String(f.get('tname') || '').trim() || `mesa de ${S().avatar.name || 'um amigo'}`, minBet: Number(f.get('tmin')), pub: true, pass: String(f.get('tpass') || '') });
});
$('#code-form').addEventListener('submit', e => { e.preventDefault(); C.joinOnline(new FormData(e.target).get('code')); });

// nome: pode trocar a cada 10 meses do mundo (a troca vale quando você sai do campo ou aperta Enter)
function nameLocked() { return !VIP.isOn() || (S().nameAt != null && S().month < S().nameAt + 10); }   // trocar o nick é do VIP (a cada 10 meses do mundo); o servidor também barra (vip-v3.sql)
$('#char-name').addEventListener('change', e => {
  if (nameLocked()) return;
  const n = e.target.value.trim().slice(0, 18);
  if (n.length < 3) { say('O nome precisa ter pelo menos 3 letras.', true); e.target.focus(); return; }
  S().avatar.name = n; S().nameAt = S().month; save();
  say(`Nome salvo: ${n}. A próxima troca libera no mês ${S().month + 10} do mundo.`);
  render();
});
$('#char-name').addEventListener('input', e => {
  if (nameLocked()) { e.target.value = S().avatar.name; return; }
  S().avatar.name = e.target.value.trim().slice(0, 18);
  save(); renderHud(); $('#char-name-show').textContent = S().avatar.name || 'você'; C.announce(); C.updateInfo();
});

// cartão de terra acende o pino no mapa, e vice-versa
const hot = (id, on) => document.querySelectorAll(`[data-pin="${id}"]`).forEach(el => el.classList.toggle('is-hot', on));
for (const ev of ['mouseover', 'mouseout', 'focusin', 'focusout']) {
  $('#p-terras').addEventListener(ev, e => { const el = e.target.closest('[data-pin]'); if (el) hot(el.dataset.pin, ev === 'mouseover' || ev === 'focusin'); });
}

// abas, com a aba atual na URL
const tabs = [...document.querySelectorAll('[role="tab"]')];
// menu por categoria: a linha de cima escolhe a categoria, a de baixo mostra só as páginas dela
const CATS = { inicio: ['inicio'], jogos: ['mesa', 'corridas', 'artilharia', 'pesca', 'futebol'], fazenda: ['terras', 'exporta', 'gado', 'suinos', 'granja', 'laranja', 'cana', 'haras'],
  negocios: ['negocios', 'trader', 'mercado', 'banco', 'livro', 'equipe', 'pro'], voce: ['personagem', 'inventario', 'cartas', 'loja', 'ranking'], mundo: ['exterior', 'trabalho', 'estudo'], vip: ['vip'] };
// quem mora fora (emigra.js) não tem fazenda nem banco no Brasil: essas abas levam para "morar fora". A aba negócios mostra as empresas do país (empresas-pais.js)
const BR_ONLY = ['terras', 'exporta', 'gado', 'suinos', 'granja', 'laranja', 'cana', 'haras', 'trader', 'mercado', 'banco', 'equipe', 'pro', 'loja', 'pesca', 'futebol'];
const CAT_NAME = { inicio: 'o cais', jogos: 'taverna', fazenda: 'colônias', negocios: 'a Companhia', voce: 'capitão', mundo: 'além-mar', vip: 'corte do Dravão' };
const catOf = n => Object.keys(CATS).find(c => CATS[c].includes(n)) || 'jogos';
const lastIn = {};
document.getElementById('cats')?.addEventListener('click', e => { const b = e.target.closest('[data-cat]'); if (b) G.goto(lastIn[b.dataset.cat] || CATS[b.dataset.cat][0]); });
function show(name, focus = false) {
  if (!tabs.some(t => t.dataset.tab === name)) name = 'inicio';
  if (EM.abroad(S()) && BR_ONLY.includes(name)) name = 'exterior';
  if (EM.abroad(S()) && name === 'cartas') name = 'estudo';   // lá fora não tem coleção de cartas: no lugar, estudar e carreira (carreira.js)
  if (!EM.abroad(S()) && (name === 'trabalho' || name === 'estudo')) name = 'exterior';   // no Brasil essas abas não existem
  const cat = catOf(name); lastIn[cat] = name;
  for (const t of tabs) t.classList.toggle('is-off', catOf(t.dataset.tab) !== cat);
  for (const b of document.querySelectorAll('#cats [data-cat]')) b.setAttribute('aria-current', String(b.dataset.cat === cat));
  document.querySelector('.tabs')?.classList.toggle('is-single', CATS[cat].length < 2);
  for (const t of tabs) {
    const on = t.dataset.tab === name;
    t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
    document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    if (on && focus) t.focus();
  }
  currentTab = name;
  PANELS[name]?.();
  try { CTU.inject(name); } catch (e) { console.error(e); }
  if (name === 'terras') setTimeout(initMap, 50);
  if (name === 'trader') TR.tick();
  if (name === 'corridas') RC.relayout();
  AV.setActive(name === 'mesa' && !$('#sub-aviator').hidden);
  FB.setActive(name === 'futebol' && !$('#fsub-live').hidden);
  document.querySelectorAll('[data-mnav]').forEach(b => b.classList.toggle('is-on', b.dataset.mnav === name));
}
G.goto = name => { history.replaceState(null, '', `${location.search}#${name}`); show(name); };
tabs.forEach((t, i) => {
  t.addEventListener('click', () => G.goto(t.dataset.tab));
  t.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return;
    const vis = tabs.filter(x => !x.classList.contains('is-off')), j = vis.indexOf(t), n = vis[(j + d + vis.length) % vis.length];
    G.goto(n.dataset.tab); show(n.dataset.tab, true);
  });
});

// abertura blindada: se um dado antigo do save quebrar alguma parte, o jogo abre mesmo assim (e mostra o erro para corrigirmos)
const bootErrs = [];
const safe = (what, fn) => { try { fn(); } catch (e) { console.error(what, e); bootErrs.push(`${what}: ${e?.message || e}`); } };
// abrir o jogo cai no portal de notícias; recarregar a página mantém a aba onde estava
safe('aba inicial', () => { let first = false; try { first = !sessionStorage.getItem('21world.opened'); sessionStorage.setItem('21world.opened', '1'); } catch {} show(first && !location.hash && !/[?&](mesa|truco|sinuca|poker)=/.test(location.search) ? 'inicio' : location.hash.slice(1)); });   // atalho do app (#mesa, #ranking) abre direto
// aplicativo instalável e cache dos arquivos (só no site publicado, em https)
// registra só depois que a página abriu: na primeira visita a cópia do jogo para o aparelho (4 MB) não disputa a internet com a abertura
if ('serviceWorker' in navigator && location.protocol === 'https:') { const reg = () => setTimeout(() => navigator.serviceWorker.register('sw.js').catch(() => {}), 3000); if (document.readyState === 'complete') reg(); else addEventListener('load', reg, { once: true }); }
window.__booted = true;   // a página sabe que o jogo abriu (ver o socorro da abertura no index.html)
requestAnimationFrame(() => setTimeout(() => { $('#splash')?.classList.add('is-gone'); setTimeout(() => $('#splash')?.remove(), 700); }, Math.max(250, 1600 - performance.now())));   // a abertura animada fica no mínimo ~1,6 s desde o início
safe('corridas', () => RC.initRacing());
safe('roleta', () => RL.initRoulette());
safe('investimentos', () => TR.initTrader());
safe('tela', () => render());
safe('salão', () => C.initCasino());
if (bootErrs.length) { window.__bootErrs = bootErrs; try { localStorage.setItem('21world.lastBootError', JSON.stringify({ at: Date.now(), v: APP_VERSION, errs: bootErrs })); } catch {} setTimeout(() => say(`Uma parte do jogo não carregou (${bootErrs[0].slice(0, 120)}). Mande um print para o suporte.`, true), 1500); }
// login: sem servidor configurado segue local; com ele, a tela de entrada aparece antes de tudo
Auth.boot().then(async st => {
  if (st === 'gate' || st === 'recovery') return;
  const live = await Live.start().catch(() => 'off');
  if (live !== 'banned') maybeDaily();
  safe('chegada', () => EMU.arrival());
});

// efeito ao clicar: anel dourado + faíscas (só em botões; respeita "reduzir movimento")
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('.btn, .opt, .subtab, .clubcard, [data-tab]');
  if (!b || b.disabled || RM.matches) return;
  const at = (el, x, y) => { el.style.left = `${x}px`; el.style.top = `${y}px`; document.body.append(el); return el; };
  const ring = at(Object.assign(document.createElement('span'), { className: 'fx-ripple' }), e.clientX, e.clientY);
  setTimeout(() => ring.remove(), 520);
  if (!b.matches('.btn--gold, .clubcard')) return;
  for (let i = 0; i < 8; i++) {
    const s = at(Object.assign(document.createElement('span'), { className: 'fx-spark' }), e.clientX, e.clientY), a = (i / 8) * Math.PI * 2 + Math.random() * 0.5, d = 28 + Math.random() * 26;
    s.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(.2)`, opacity: 0 }], { duration: 480 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.3,1)' }).finished.then(() => s.remove());
  }
  sfx.play('chip', 0.12);
}, { passive: true });

// revelação de carta nova (pacote ou roleta)
function showCard(cs) {
  const list = Array.isArray(cs) ? cs : [cs];
  if (!list.length) {   // pacote vazio
    const d = $('#dlg-card'); $('#cd-reveal').className = 'cd-reveal'; $('#cd-reveal').innerHTML = '<div class="cd-pack"><span>21 WORLD<br>pacote de cartas</span></div>';
    $('#cd-reveal-txt').innerHTML = 'abrindo...'; if (!d.open) d.showModal(); sfx.play('handle', 0.6);
    setTimeout(() => { $('#cd-reveal').innerHTML = '<div class="cd-pack"><span>vazio</span></div>'; $('#cd-reveal-txt').innerHTML = '<strong>Não veio carta desta vez.</strong><br>Fica para o próximo pacote.'; }, RM.matches ? 0 : 950);
    save(); render(); return;
  }
  const rk = c => Object.keys(CD.RARITY).indexOf(CD.rarityOf(c));
  const best = [...list].sort((a, b) => rk(b) - rk(a))[0], br = CD.rarityOf(best), frame = CD.RARITY[br].frame;
  const d = $('#dlg-card'), box = $('#cd-reveal'), high = br === 'lendaria' || br === 'exclusiva';
  const total = list.reduce((t, c) => t + CD.value(c), 0);
  box.className = `cd-reveal cd-reveal--${best.tier || frame}${list.length > 1 ? ' is-multi' : ''}`;
  box.innerHTML = '<div class="cd-pack"><span>21 WORLD<br>pacote de cartas</span></div>';
  $('#cd-reveal-txt').innerHTML = 'abrindo...';
  if (!d.open) d.showModal();
  sfx.play('handle', 0.6);
  setTimeout(() => {
    box.innerHTML = list.map((c, i) => `<div class="cd-reveal__one" style="animation-delay:${i * 180}ms">${CD.cardHTML(c, { small: list.length > 1 })}</div>`).join(''); box.classList.add('is-burst');
    $('#cd-reveal-txt').innerHTML = list.length > 1
      ? `<strong>${list.length} cartas</strong>: valem juntas <b class="good">${brl(total)}</b>${high ? `<br><b class="good">CARTA RARA: ${esc(CD.label(best))}!</b>` : ''}`
      : `<strong>${esc(CD.label(best))}</strong><br>vale ${brl(total)}${high ? '<br><b class="good">CARTA RARA!</b>' : ''}`;
    sfx.play('stack', 0.8); confetti(br === 'exclusiva' ? 260 : high ? 160 : 50);
    if (high) d.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-6px,3px)' }, { transform: 'translate(6px,-3px)' }, { transform: 'translate(0,0)' }], { duration: 300, iterations: 2 });
  }, RM.matches ? 0 : 950);
  save(); render();
}
// cartas inclinam com o mouse (efeito 3D) e o brilho holográfico acompanha
document.addEventListener('pointermove', e => {
  const card = e.target.closest?.('.tcard'); if (!card || RM.matches) return;
  const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  card.style.setProperty('--ry', `${(x - 0.5) * 18}deg`); card.style.setProperty('--rx', `${(0.5 - y) * 14}deg`);
  card.style.setProperty('--mx', `${x * 100}%`); card.style.setProperty('--my', `${y * 100}%`);
});
document.addEventListener('pointerout', e => { const card = e.target.closest?.('.tcard'); if (card && !card.contains(e.relatedTarget)) { card.style.removeProperty('--rx'); card.style.removeProperty('--ry'); } });

// mini tutorial sempre visível no topo de cada aba
const HOWTO = {"artilharia":["Como jogar a Artilharia 21",["Escolha a arena: o treino é de graça e paga R$ 2 mil por vitória (até 10 por dia). Várzea, Arena 21 e Coliseu cobram entrada e a vitória paga 1,8x; quanto maior a entrada, melhor a mira do bot (e ele leva itens).","Escolha o veículo: cada um tem vida, combustível, faixa de ângulo do canhão e três tiros. O tiro ★ é o especial e enche com o dano que você dá e recebe.","Garagem: compre a Moto Bazuca, o Caminhão Canhão e os dinossauros de montaria (Raptor, Triceratops e T-Rex), cada um com vida, mobilidade e tiros próprios. Equipe asas, poderes com efeitos especiais (bola de fogo, nova gélida, nuvem pestilenta, golpe do deus do trovão, chuva de estrelas, bomba espiritual, meteoro, mergulho da fênix, chamas negras, erupção do abismo e buraco negro), pintura, bandeira e rastro do tiro: o adversário vê tudo, mas o visual não muda dano nem vida. Seu personagem vai sentado em cima do veículo, de lado. A mochila separa os itens por categoria (ataque, defesa, cura e tática) e o ranking mostra patentes de Recruta a Marechal.","Comandos: aparecem só dentro da partida (botão teclas no alto do campo ou a tecla H). No celular, os botões ficam embaixo do campo.","O transferidor em volta do veículo mostra o ângulo; a marca branca na régua de força é a do seu último tiro. O vento muda a cada turno: a bússola no alto mostra o lado e a força, e as nuvens andam com ele.","Loja: compre itens de batalha (reparo, tiro duplo, pólvora reforçada, calmaria, escudo, galão extra) e monte a mochila com 3. Na partida vale 1 item por turno, e ele só sai do estoque quando você usa.","O tiro abre buraco no chão: tire o chão de baixo do inimigo. Cair na água é derrota na hora. Acerto em cheio no veículo dá +20% de dano.","Sair no meio conta como derrota. Até 20 partidas pagas e R$ 2 mi de lucro por dia."]],"mesa":["Como jogar no salão de jogos",["Escolha uma mesa de 21 (ou crie a sua) e sente.","Coloque suas fichas na aposta e confirme. Fichas vêm do caixa (R$ 2 cada).","Peça carta (H), pare (S), dobre ou divida. Chegar mais perto de 21 que o dealer, sem passar, ganha. Blackjack paga 3 para 2.","Na roleta e no Aviator o caminho é o mesmo: aposte fichas e acompanhe o resultado.","No truco você e um parceiro enfrentam uma dupla: peça truco, aceite, corra ou aumente. Partida até 12 pontos; a dupla vencedora leva 1,9x a entrada.","Na sinuca (bola 8) mire tocando na mesa, escolha a força e taque. Encaçape as suas (lisas ou listradas) e termine na 8.","No pôquer (Texas Hold'em) você senta com 100 big blinds: desista, dê mesa, pague, aumente ou vá all-in. Levantou, as fichas voltam para o caixa.","Truco, sinuca e pôquer também têm mesas online: crie a sua e mande o link para os amigos."]],"trader":["Como funciona a mesa de operações",["A mesa opera moedas reais: Bitcoin, Ethereum, Solana, XRP, Dogecoin e Litecoin, com o preço de verdade da Coinbase, decidido no servidor.","Deposite na mesa, escolha a moeda, digite o valor (R$ 100 a R$ 100 mil) e o tempo: 1, 5 ou 10 minutos.","Clique em \"sobe\" se acha que o preço vai estar mais alto no fim do tempo, ou \"desce\" se vai estar mais baixo.","Acerto só conta se o preço passar o spread da corretora para o seu lado. Cada moeda tem o seu (as mais agitadas pedem mais) e ele aparece na boleta. Andou menos que isso, você perde. Só com o preço parado (até 0,01%) o valor volta.","Acertou: recebe 1,55x em 1 min, 1,65x em 5 min ou 1,72x em 10 min. Não dá para desistir no meio.","Proteção não vale: com operação aberta num sentido, não dá para abrir o contrário em nenhuma moeda.","Lucro de até R$ 300 mil por dia e até 30 operações por hora. 5 acertos seguidos no dia ou ritmo de robô chamam a auditoria e a mesa fecha até amanhã."]],"futebol":["Como funciona o futebol",["Ao vivo e apostas: as Séries A, B e C rodam sozinhas, uma rodada a cada 4 minutos. Veja a classificação, o relatório dos times e aposte nos jogos da próxima rodada (resultado, gols, escanteios, cartões, saída de bola ou placar exato).","Dono de clube recebe cota de TV a cada jogo do seu time no Brasileirão ao vivo, com bônus quando vence.","Escolha um clube real e pague o valor para assumir.","Em \"próximo jogo\" monte a tática de casa e a de fora (formação pronta ou a sua, como 4-2-3-1 ou 4-1-2-1-2, e o estilo): o time usa sozinho a certa em cada jogo. A posição de cada jogador aparece em cima dele no campo.","O seu elenco e a sua tática também jogam o Brasileirão ao vivo (a tática nova vale a partir da rodada seguinte, antes das apostas abrirem). Se o clube tiver mais de um dono, joga o elenco mais forte.","No mercado, contrate os jogadores à venda ou faça proposta por qualquer jogador de qualquer clube (titular sai mais caro); venda os que sobram. No estádio, aumente a bilheteria.","Treine os jogadores no elenco: 1 treino por mês do mundo, caro, com chance de +1 na nota até o potencial (jovem evolui mais fácil).","Fique entre os 4 primeiros para subir de divisão; os 4 últimos caem.","Mundial de Clubes (futebol do mundo, aba ⭐ mundial): no fim de cada temporada, o campeão da Libertadores e o campeão brasileiro enfrentam 6 clubes de fora em mata-mata. A Libertadores sai da campanha na Série A. O dono leva o elenco dele e ganha R$ 20 mi por participar, R$ 10 mi por vitória e R$ 50 mi pelo título."]],"ranking":["Como funciona o ranking",["O ranking junta todos os jogadores do 21 World e muda ao vivo.","Veja quanto falta para passar quem está na sua frente.","Troque a categoria: patrimônio, nível, fazendeiros (hectares) e cassino (maior prêmio).","Toque em qualquer jogador para ver o perfil."]],"loja":["Como funciona a loja",["Tudo que é seu aparece aqui: cavalos, galgos, carros, terras, sacas, cartas, jogadores e o seu clube.","\"Vender agora\" paga na hora o preço da loja.","\"Anunciar\" deixa você escolher o preço: outros jogadores online veem e compram na hora.","Se nenhum jogador comprar, um comprador da loja pode levar, pagando no máximo 5% acima do preço de venda na hora.","Na parte de baixo ficam os anúncios dos outros jogadores: carros, máquinas, terras, cavalos, gado, produtos, cartas e jogadores de futebol. Os anúncios mudam a cada 10 minutos.","Use as categorias no topo para achar mais rápido."]],"cartas":["Como funcionam as coleções de cartas",["Compre pacotes aqui ou ganhe na roleta do dia. Cada pacote tem estoque pequeno, que só volta no dia seguinte.","Cada carta conta uma vez na coleção: repetidas ficam para vender ou trocar com outros jogadores.","Complete uma coleção para liberar a vantagem dela para sempre, um emblema no perfil e subir no ranking de colecionadores. Cada coleção se completa uma vez só.","Coleções sazonais (Natal, Festa Junina) só saem na temporada, em pacote próprio. Depois, só comprando de quem tem.","Pacote pode vir vazio: cada um mostra só a chance de vir carta.","A carta valoriza aos poucos enquanto fica com você. A loja do jogo paga só 40% do valor: o valor de verdade é o que os jogadores pagam."]],"inventario":["Como funciona o inventário",["Aqui está tudo que você pode trocar: carros, terras, animais, jogadores e cartas.","Na feira, negocie a compra e venda: oferta muito baixa faz o negociante desistir.","Com outro jogador online, use \"propor troca\": os dois montam a oferta, ficam prontos e confirmam.","Cartas valem dinheiro e podem pagar terras."]],"haras":["Como funciona o canil e haras",["Leilão de cavalos de raça o dia inteiro, um atrás do outro (5 minutos de lances cada): Puro-Sangue Inglês, Quarto de Milha, Árabe, Mangalarga e Crioulo, com pedigree de 1 a 5 estrelas. Dê lances ao vivo contra outros jogadores; quem estiver na frente no fim leva.","Compre um animal no leilão do mês.","Treine: cada treino gasta 1 das 4 semanas do mês e cansa o animal.","Inscreva em uma prova da sua classe. Corrida também gasta uma semana.","\"Sem semanas\" = acabaram as 4 semanas do mês do mundo. O mês passa sozinho (relógio no topo, igual para todos) e as semanas voltam.","Só o 1º e o 2º lugar dão lucro. Animal lesionado precisa de veterinário."]],"corridas":["Como funciona a corrida de galgos",["Escolha o cachorro em quem vai apostar e o valor em fichas.","Quanto menor a chance dele, maior o retorno.","Clique em \"apostar e largar\" e acompanhe a corrida."]],"personagem":["Como funciona o personagem",["Escolha o visual e o nome.","Itens pagos (acessórios, roupas) são seus para sempre.","Cada acessório dá uma vantagem permanente: veja a lista \"suas vantagens\"."]],"terras":["Como funcionam as terras",["Escolha um lote à venda e veja o benefício que ele dá ao comprar.","Comprar é o melhor negócio: a terra valoriza, rende vantagens, serve de garantia no banco, planta sem restrição e pode ser arrendada a terceiros.","Arrendar de terceiros custa aluguel todo mês (+8% ao ano), não dá vantagem nenhuma e a lavoura só é permitida com trator, com 20% a mais de custo e 15% da safra para o dono.","Se arrendou e gostou, compre: o aluguel que você já pagou abate o preço (até 40%).","Dá para pagar a compra também com cartas.","Lavoura tem época, como na vida real: soja se planta de setembro a dezembro (colhe de fevereiro a maio), milho na safrinha (janeiro a março) ou no verão (setembro a novembro) e café de outubro a março. Fora da janela a opção aparece apagada com quantos meses faltam.","Na terra própria dá para plantar pomar de laranja: forma em 5 meses e colhe a cada 4. Deixe o defensivo ligado: sem ele a praga sobe, a safra cai até ser perdida inteira e o greening pode matar o pomar (perde todo o investimento)."]],"cana":["Como funciona o canavial",["Canavial só na terra própria: R$ 11 mil por hectare para plantar.","Primeiro corte (cana-planta) em 9 meses; depois corta de novo a cada 9 meses (soca). Cada corte rende uns 12% menos: depois de 5 cortes, reforme.","No corte a cana vai direto para a usina: ela paga por tonelada e você paga corte, carregamento e frete (quanto mais longe a usina, mais caro).","Colhedora própria barateia o corte e caminhão próprio barateia o frete.","Deixe os tratos culturais ligados: sem eles a broca e o mato derrubam a produção. Na seca (julho a outubro) pode pegar fogo."]],"laranja":["Como funciona o pomar de laranja",["Pomar só na terra própria: compre terra na aba terras e plante aqui (R$ 30 mil por hectare).","São 5 meses de formação; depois colhe a cada 4 meses, cerca de 330 caixas por hectare, direto para o armazém.","Deixe o defensivo ligado (R$ 1.800 por hectare por mês): ele segura a praga.","Sem defensivo a praga sobe: a safra cai e com praga muito alta você perde a colheita inteira. O greening pode matar o pomar.","Venda as caixas aqui ou no mercado quando o preço estiver bom."]],"granja":["Como funciona a granja",["Construa um galpão: quanto maior e mais moderno, mais aves e menos ração por kg (o climatizado não sofre com calor).","Aloje os pintinhos no galpão vazio. Vacinar custa pouco e evita perder muitas aves numa doença.","A cada mês do mundo eles crescem e comem ração (o maior custo). Energia e mão de obra também são pagas todo mês.","Venda no 2º mês (cerca de 2,8 kg por ave): é o ponto de lucro. Depois disso comem muito e quase não ganham peso.","Preço do frango, do pintinho e da ração mudam todo mês: fique de olho."]],"gado":["Como funciona o gado",["Compre bezerros no leilão. Quem tem terra deixa no pasto de graça (cerca de 1 cabeça por hectare) e engorda 18 kg por mês.","Sem terra também dá: o gado vai para o confinamento terceirizado (boitel), paga R$ 95 por cabeça por mês e engorda 22 kg.","Venda quando o boi chegar perto de 450 kg e o preço da arroba estiver bom. Depois disso ele engorda cada vez menos e para em 600 kg: boi passado do ponto só ocupa pasto.","Na venda escolha: revender vivo ou abater. Abater em terceiros paga um pouco mais; no seu frigorífico paga bem mais e ainda vende o couro (até 300 bois por mês).","Com frigorífico próprio dá para comprar boi gordo pronto e abater na hora.","Dono de frigorífico pode terceirizar: abre para outros jogadores, escolhe a taxa por cabeça e recebe taxa + couro de cada boi deles. Quem não tem frigorífico vê o botão \"abater no frigorífico de...\" quando houver um aberto com vaga, e recebe mais que no terceiro comum."]],"mercado":["Como funciona o mercado",["Veja o preço de soja, milho e café, que variam todo mês.","Guarde a colheita no armazém e venda quando o preço subir. O preço tem estação: na colheita cheia (soja em março e abril, milho em julho, café em junho e julho) cai uns 10%; na entressafra sobe. Quem colhe sem armazém vende no fundo do ano.","Contratos de exportação: as tradings pagam de 3% a 8% acima do preço do dia pela sua colheita de soja, milho e café, com prazo de entrega. Não entregou, paga 10% de multa.","Na hora de plantar, marque o seguro agrícola (+4%): se a seca ou a geada derrubar a safra, ele cobre até 80% da produção esperada."]],"loja":["Como funciona a loja 21",["Tudo o que se compra fica aqui, em seções: carros, caminhões e tratores, máquinas agrícolas, galpões e empresas (bancos, provedores e supermercados).","No Feirão 21 os jogadores anunciam de tudo. Anúncio de jogador online aparece na hora para todo mundo, no celular também.","Para vender: anuncie pelo seu preço (no Feirão ou direto no inventário) ou venda na hora para a loja.","Os jogadores do mundo anunciam sempre mais caro e fazem propostas pelos seus anúncios; se você estiver endividado, eles oferecem menos.","No Wallmarte ficam os equipamentos que protegem empresas e fazenda: gerador, para-raios, usina solar, antifurto, birô de crédito, pivô de irrigação, antigeada, brigada contra fogo, monitoramento de greening, manutenção da frota, silo-bolsa, biossegurança e fisioterapia equina. Compra uma vez e vale para a conta inteira."]],"pesca":["Como funciona o pesqueiro",["Escolha o lugar: a lagoa é de graça; o pesque-pague e a represa cobram entrada que vale 30 minutos.", "Arremesso: segure o botão (ou a barra de espaço) e solte quando a força chegar no cardume (as bolhas). Cada espécie vive numa parte da água: beirada, meio ou fundo. Força demais na carretilha embola a linha (cabeleira).", "Espere a boia afundar de vez: aparece um ! em cima dela e o botão fica dourado (FISGAR AGORA!). Apertar antes, na beliscada, não perde o peixe, só atrasa. Fisgou logo = fisgada perfeita (anzol bem preso).", "Briga: segure para recolher, solte quando a linha avermelhar. Na arrancada, dê linha; no salto, solte, senão ele cospe o anzol. Linha frouxa demais também solta o anzol.", "Fricção (setas ou − +): baixa deixa o peixe correr e pode acabar a linha do carretel; alta segura o peixe, mas perto do máximo a linha estoura. Peixe grande pede fricção no meio e paciência até ele cansar.", "Na beira, aperte tirar da água com o puçá na faixa verde.", "Venda na peixaria (preço muda todo mês) ou entregue as encomendas dos restaurantes, que pagam mais. Pesque e solte dá mais experiência; o nível de pescador deixa a fisgada mais fácil e o peixe belisca mais rápido.", "Amanhecer e fim de tarde são a melhor hora; o tempo do mês também conta. Depois de 2 horas de pesca no dia o peixe demora mais."]],"suinos":["Como funciona a suinocultura",["Compre um barracão: os maiores e tecnificados gastam menos ração por kg e perdem menos animais.","Aloje leitões de ~23 kg (vacine: sem vacina um surto pode levar parte do lote).","Eles engordam ~24 kg por mês comendo ração (o maior custo). Venda por volta do 4º mês (~120 kg): depois disso a engorda cai.","Preço do suíno, do leitão e da ração mudam todo mês."]],"negocios":["Como funcionam os negócios",["Compre a marca na loja (categoria empresas): vem só a marca, sem dinheiro em caixa. Folha e despesas saem do seu bolso todo mês.","Banco: coloque dinheiro no caixa para emprestar. Os clientes pedem valores pequenos, que crescem devagar com o tempo. Juros mais altos = mais calote.","Provedor: construa portas de fibra (caro) e escolha a mensalidade. Assinantes entram e cancelam todo mês.","Supermercado: escolha o nível de preço. Preço baixo atrai clientes; preço alto espanta.","Lucro pequeno, mas a marca valoriza devagar: é investimento de longo prazo.","Galpões aumentam o armazém: sem espaço, a colheita que sobra é vendida na hora com desconto.","Tempestade: sem gerador de energia (R$ 30 mi) as empresas param no apagão; sem para-raios (R$ 20 mi) o raio queima o equipamento principal e a empresa fica parada até você comprar a peça. Os dois ficam na loja, no Wallmarte. Imobiliárias, usinas e bancos não param. A TV 21 avisa de hora em hora antes."]],"carros":["Como funciona a concessionária",["Todo carro tem uma vantagem permanente (entregas, XP, provas...).","Você paga IPVA e seguro todo mês e o carro desvaloriza.","Vender na loja devolve 92% do valor atual.","Tem pomar de laranja ou canavial? Aparecem as máquinas da sua cultura: pulverizador e plataforma para a laranja; colhedora, transbordo e rodotrem para a cana. Cada uma barateia um custo de verdade."]],"banco":["Como funciona o banco",["Peça empréstimo usando terras e gado como garantia.","Pague as parcelas em dia: 2 atrasadas e o banco toma a terra.","Você também pode emprestar dinheiro a outras pessoas e ganhar juros, com risco de calote."]],"livro":["Livro-caixa",["Aqui fica o registro de tudo que entrou e saiu do seu dinheiro.","No fim da lista, \"ver todo o histórico\" traz os lançamentos mais antigos, desde o começo da sua conta."]]};
for (const [id, [title, steps]] of Object.entries(HOWTO)) {
  const p = document.getElementById(`p-${id}`);
  if (p) p.insertAdjacentHTML('afterbegin', `<details class="howto"><summary class="howto__t">${title}</summary><ol>${steps.map(s => `<li>${s}</li>`).join('')}</ol></details>`);   // começa fechado: abre ao clicar no título
}

// ---------- faixas dos mais ricos: aviso ao entrar (e ao sair) ----------
// marco de prestígio (R$ 100 mi para cima): tela de comemoração com título, troféu e a vantagem que liberou
const PRESTIGE_TXT = {
  diamante: 'A partir de agora, você faz parte de um grupo extremamente seleto de empresários do Brasil. Sua trajetória desbloqueou novas oportunidades, benefícios exclusivos e recompensas reservadas aos grandes investidores do país.',
  safira: 'Duzentos milhões. Poucos chegam aqui, e o mercado inteiro já sabe o seu nome. Cada decisão sua agora move preços e chama atenção dos concorrentes.',
  rubi: 'Trezentos milhões de patrimônio. Você não acompanha mais o mercado: ajuda a fazê-lo. Os grandes negócios do país passam pela sua mesa.',
  ouro: 'Meio bilhão. Seu império atravessa fazendas, empresas e mercados. Os outros jogadores estudam os seus passos.',
  bilhao: 'Um bilhão de reais. Você entrou para a história do 21 World. Daqui em diante, cada movimento seu vira notícia.',
  lenda: 'Dois bilhões. Não existe mais faixa acima de você: só a sua própria lenda.',
};
function prestigeParty(pr) {
  const d = $('#dlg-elite'); if (!d) return say(`${pr.trophy} conquistado: ${pr.title}!`);
  const next = PK.PRESTIGE[PK.PRESTIGE.indexOf(pr) + 1];
  $('#el-title').textContent = `🏆 PARABÉNS! Você alcançou um patrimônio extraordinário de ${brl(pr.min)}!`;
  $('#el-body').innerHTML = `<div class="prest-medal prest-medal--${pr.id}" aria-hidden="true">${pr.icon}</div>
    <p>${PRESTIGE_TXT[pr.id]}</p>
    <p>Seu nome agora representa uma nova categoria de prestígio no mercado: <b>${pr.title}</b>.</p>
    <ul class="prest-gets"><li><b>${pr.trophy}</b> no seu perfil, para sempre</li><li>título <b>${pr.title}</b> e selo ${pr.icon} ao lado do seu nome</li><li>vantagem permanente: <b>${PK.label(pr.perk)}</b></li><li>lugar no <b>Clube dos 100 milhões</b>, no ranking</li></ul>
    ${next ? `<p class="muted small">Próximo marco: <b>${brl(next.min)}</b> (${next.title}).</p>` : ''}`;
  d.showModal(); confetti(260); try { sfx.cash(true); } catch {}
  note(`marco de prestígio: ${pr.title} (${pr.trophy})`);
}
// alerta de risco bancário: uma vez ao passar de R$ 250 mi (volta a valer se cair abaixo de R$ 225 mi)
function bankRiskCheck() {
  const s = S(), w = L.netWorth(s);
  if (w < L.BANK.rearm) { if (s.bankAlert) { s.bankAlert = false; save(); } return; }
  if (w < L.BANK.highNet || s.bankAlert) return;
  s.bankAlert = true; save();
  const br = L.bankRisk(s), d = $('#dlg-bankrisk'); if (!d) return;
  $('#br-body').innerHTML = `<p>Seu patrimônio ultrapassou a capacidade financeira atual desta instituição.</p>
    <p>O banco identificou que sua exposição financeira não é mais compatível com o seu nível de patrimônio: o seu limite de empréstimo foi reduzido. Os juros continuam os mesmos de todo mundo.</p>
    <ul class="br-list"><li>novo limite de empréstimo: <b>${brl(br.limit)}</b></li></ul>
    <p>Para continuar operando com grandes volumes financeiros, você deverá buscar uma instituição de maior capacidade ou adquirir seu próprio banco.</p>`;
  d.showModal();
}
function trophyCheck() {
  const s = S(), w = L.netWorth(s); s.trophies ??= [];
  const nw = L.TROPHIES.filter(t => w >= t && !s.trophies.includes(t)); if (!nw.length) return;
  s.trophies.push(...nw); save(); confetti(160);
  const t = nw[nw.length - 1], pr = PK.PRESTIGE.find(x => x.min === t);
  if (pr) return prestigeParty(pr);
  say(t === L.PRIVATE_MIN ? 'Selo de R$ 10 milhões conquistado! Agora você pode deixar o perfil privado (no seu perfil).' : `Troféu de R$ ${Math.round(t / 1e6)} milhões conquistado! Ele fica no seu perfil para sempre.`);
}
function eliteCheck() { trophyCheck(); bankRiskCheck(); }
setTimeout(() => eliteCheck(), 4000);
// economia do mundo: aplica o mês atual (preço de referência e demanda) e, a cada 5 min, junta o que os jogadores com conta plantaram
function econSync() {
  try {
    EC.apply(S().month || 1, L.ECON, NG.SHOCK, L.CROP_YIELD);
    REG_INFO = EC.regionInfo(L.REGIONS, REG_COUNTS, S().month || 1);
    for (const k of Object.keys(L.REGION_K)) delete L.REGION_K[k];
    for (const [k, v] of Object.entries(REG_INFO)) L.REGION_K[k] = v.k;
  } catch (e) { console.error('economia', e); }
}
const regionCounts = () => Auth.mapLands?.().then(rows => { const c = {}; for (const l of rows || []) if (l.region) c[l.region] = (c[l.region] || 0) + 1; for (const l of S().lands || []) if (l.own) c[l.region] = (c[l.region] || 0) + 1; REG_COUNTS = c; econSync(); }).catch(() => {});
setTimeout(regionCounts, 9000); every(600000, regionCounts);
econSync(); setInterval(econSync, 60000);
const econReal = () => Auth.cropsCloud?.().then(rows => { EC.setReal(rows, S().month); econSync(); }).catch(() => {});
setTimeout(econReal, 8000); every(600000, econReal);

// ---------- tempo de mundo: o mês passa sozinho, igual para todos ----------
// Um relógio único (config do servidor) define o mês do mundo. O jogo do jogador acompanha: roda os meses que faltam
// (no máximo 6 de uma vez, quem ficou muito tempo fora é "perdoado"), sem botão para adiantar o próprio mês.
function worldMonths() { G.newsQuiet = true; try { worldMonths0(); } finally { G.newsQuiet = false; } }   // fechamento do mês não vira notícia na TV 21
function worldMonths0() {
  const w = Live.world(), t = Live.now(), target = W.current(w, t), s = S();
  DJ.atLoad(s.month);   // diário: lembra o mês do save antes de rodar os meses atrasados
  SO.ensure(s); GR.ensure(s); PM.ensure(s); AB.ensure(s); CN.ensure(s); SU.ensure(s); NG.ensure(s); CD.setMonth(s.month); CD.ensure(s);
  { const v = FT.migrate(s); if (v) { note('futebol com preços reais: clube antigo devolvido pelo preço que você pagou', v); say(`O futebol agora tem preços reais. Seu clube foi devolvido e você recebeu ${brl(v)} de volta: escolha um clube de novo na aba futebol.`); save(); } }
  if (s.worldSync !== true) { s.month = target; s.worldSync = true; CD.setMonth(s.month); save(); render(); return; }     // primeira vez: entra no mês atual do mundo
  const p = W.plan(s.month, target);
  if (!p.ticks || C.busyRound() || SUI.isRunning()) return;
  if (p.skipped) {
    s.month += p.skipped; note(`o mundo avançou ${p.skipped} meses enquanto você esteve fora (sem cobranças)`);
    // investimento no banco não para quando a pessoa some: rende (e vence) todos os meses que ela ficou fora, igual à vida real
    for (let k = 0; k < p.skipped; k++) for (const l of INV.monthly(s, Live.now())) note(l.txt, l.val);
  }
  const before = s.money, logBefore = s.log.length; let harvests = 0;
  const closes = [];   // o que cada fechamento lançou (o contador mostra exatamente isso)
  for (let i = 0; i < p.ticks; i++) {
    EC.apply(s.month, L.ECON, NG.SHOCK, L.CROP_YIELD);   // economia do mundo deste mês: preço de referência e demanda dos setores
    const lines = L.tick(s), rec = [...lines], N = l => { note(l.txt, l.val); rec.push(l); };
    // parcela atrasada ou terra tomada: aviso na tela (antes só ia para o livro-caixa e o jogador só via a terra sumir)
    for (const l of lines) if (/^parcela .*atrasada/.test(l.txt)) say(`Parcela ${l.txt.replace(/^parcela | atrasada$/g, '')} atrasada: faltou dinheiro na carteira. Na próxima sem dinheiro, a terra mais cara é tomada.`, true);
      else if (/ quebrou: /.test(l.txt)) say(`🔧 ${l.txt}.`, true);
      else if (/ tomou a terra /.test(l.txt)) say(l.txt[0].toUpperCase() + l.txt.slice(1) + ': duas parcelas sem dinheiro na carteira.', true);
    for (const l of ST.monthly(s)) N(l);
    for (const l of GR.monthly(s)) N(l);
    for (const l of PM.monthly(s)) N(l);
    for (const l of CN.monthly(s)) N(l);
    for (const l of SU.monthly(s)) N(l);
    for (const l of PE.monthly(s)) N(l);
    const tp = TP.month(s, Live.world());   // tempestade: apagão e raios neste mês do mundo
    if (tp) for (const l of tp.lines) { N(l); say(`${l.bolt ? '🔥' : '⚡'} ${l.txt}.`, true); if (l.news) G.stormNews?.(l.news, l.cost); }
    const cb = CB.month(s, Live.world());   // ataque hacker (ciber.js): bancos, provedores e supermercados sem equipe pronta
    if (cb) for (const l of cb.lines) { N(l); say(`${l.safe ? '🛡️' : '💻'} ${l.txt}.`, !l.safe); if (l.news) G.stormNews?.(l.news, 0); }
    for (const l of NG.monthly(s, Math.random, tp?.off)) { N(l); if (l.say) { say(`${l.ok ? '🔧' : '🏭💥'} ${l.txt}.`, !l.ok); if (l.news) G.stormNews?.(l.news, l.cost); } }   // fábrica de carros: quebra e conserto
    for (const l of INV.monthly(s, Live.now())) N(l);   // investimentos do banco: rende e paga o que venceu
    for (const l of CTR.monthly(s)) { N(l); say(l.txt[0].toUpperCase() + l.txt.slice(1) + '.', !l.ok); }   // contrato de exportação vencido
    for (const l of MI.monthly(s)) { N(l); if (l.big) { confetti(220); say(l.txt); } }
    for (const l of LB.monthly(s, LBU.fachadas(s), Math.random, Live.now())) N(l);   // laboratório clandestino e lavagem do dinheiro sujo
    for (const l of EMU.monthly(s)) { N(l); if (l.marco === 'primeiro') { confetti(220); say(`🎉 ${l.txt}`); } else if (l.marco || l.promo) say(`📈 ${l.txt}.`); }   // morar fora: albergue e comida, salário da carreira e a empresa própria
    for (const l of NG.enforce(s)) { N(l); say(l.txt[0].toUpperCase() + l.txt.slice(1) + '. Compre galpões na loja.', true); }
    for (const l of AB.monthly(s)) N(l);
    for (const l of FAL.monthly(s)) { N(l); say(`🤝 ${l.txt}: ${brl(l.val)}.`); }
    for (const l of AM.monthly(s, lines)) N(l);
    for (const l of MEC.monthly(s, L.netWorth(s))) { N(l); if (l.say) say(`🔧 ${l.txt[0].toUpperCase()}${l.txt.slice(1)}.`, !l.sum); }
    for (const l of CT.monthly(s, L.netWorth(s))) N(l);
    for (const l of AD.monthly(s)) { N(l); if (!l.val) say('⚖️ ' + l.txt[0].toUpperCase() + l.txt.slice(1) + '.', true); }   // advogada: honorário por mês de processo
    closes.push({ m: s.month, rec });
    harvests += lines.filter(l => l.txt.startsWith('colheita')).length;
    award('month');
  }
  { const mo = s.log.slice(0, Math.max(0, s.log.length - logBefore)), spent = -mo.filter(l => l.val < 0).reduce((t, l) => t + l.val, 0), earned = mo.filter(l => l.val > 0 && !INV.NOT_PROFIT.test(l.txt)).reduce((t, l) => t + l.val, 0); for (const l of L.monthTax(s, spent, earned)) { note(l.txt, l.val); closes.at(-1)?.rec.push(l); } }   // imposto de renda, igual para todos
  for (const c of closes) CT.record(s, c.m, c.rec);
  eliteCheck();
  if (harvests) award('harvest', harvests);
  CD.setMonth(s.month);
  document.getElementById('worldclock')?.classList.remove('is-new'); void document.body.offsetWidth; document.getElementById('worldclock')?.classList.add('is-new');
  say(p.ticks > 1 || p.skipped ? `O mundo avançou até ${W.dateLabel(s.month)}. Saldo: ${brl(s.money - before)}.` : `Chegou ${W.dateLabel(s.month)}. Saldo do mês: ${brl(s.money - before)}.${harvests ? ' Colheita no armazém.' : ''}`);
  checkAch(); save(); render(); LBU.checkRaid();   // batida da PF no laboratório: cena na hora
}
// "contas mais caras" dos mais ricos: só sobre os gastos da casa e das fazendas (empresas, impostos e parcelas de empréstimo ficam fora)
let fcCache = { at: 0, month: -1, v: [] };
G.ctForecast = () => {
  const s0 = S(); if (fcCache.month === s0.month && Date.now() - fcCache.at < 15000) return fcCache.v;
  const rec = [];
  try {
    const s = structuredClone(s0), rng = () => 0.5;
    rec.push(...L.tick(s, rng));
    for (const m of [ST, GR, PM, CN, SU, NG, INV, CTR]) rec.push(...m.monthly(s, rng));
    rec.push(...MI.monthly(s, rng), ...LB.monthly(s, LBU.fachadas(s), rng), ...NG.enforce(s), ...AB.monthly(s), ...FAL.monthly(s), ...AM.monthly(s, rec, rng), ...CT.monthly(s, L.netWorth(s)), ...AD.monthly(s));
    const spent = -rec.filter(l => l.val < 0).reduce((t, l) => t + l.val, 0), earned = rec.filter(l => l.val > 0 && !INV.NOT_PROFIT.test(l.txt)).reduce((t, l) => t + l.val, 0);
    rec.push(...L.monthTax(s, spent, earned));
  } catch (e) { console.error('previsão do contador', e); }
  fcCache = { at: Date.now(), month: s0.month, v: rec }; return rec;
};
function worldClock() {
  const w = Live.world(), t = Live.now();
  const m = W.current(w, t);
  $('#wc-m').textContent = `${W.monthName(m)}, ano ${W.yearOf(m)}`;
  $('#wc-bar').style.transform = `scaleX(${W.progress(w, t).toFixed(3)})`;
  $('#wc-left').textContent = `${W.monthName(m + 1)} em ${W.fmt(W.msLeft(w, t))}`;
  for (const el of document.querySelectorAll('.biz-pay')) { el.querySelector('.biz-pay__t').textContent = W.fmt(W.msLeft(w, t)); el.querySelector('i').style.transform = `scaleX(${W.progress(w, t).toFixed(3)})`; }
}
setInterval(() => { if (!Live.worldReady) return; worldClock(); worldMonths(); SO.refresh(S()); }, 1000);
// 🛡️ no topo: está tudo protegido (gerador e para-raios nas empresas, manutenção nas máquinas)? clique leva ao Wallmarte
function shieldChip() {
  const el = document.getElementById('shieldchip'); if (!el) return;
  const { miss, total } = NGU.shieldState(S()); el.hidden = !total;
  el.className = `shieldchip ${miss ? 'is-off' : 'is-on'}`; el.textContent = miss ? `⚠️ ${miss} sem proteção` : '🛡️ protegido';
  el.title = miss ? `${miss} ${miss === 1 ? 'proteção faltando' : 'proteções faltando'} (gerador, para-raios nas empresas; manutenção nas máquinas). Toque para ir ao Wallmarte.` : 'Empresas com gerador e para-raios e máquinas com manutenção. Toque para ver o Wallmarte.';
}
setInterval(shieldChip, 5000); setTimeout(shieldChip, 1500);
// clique no relógio do mundo: como funciona o imposto (igual para todos)
function openTaxes() {
  $('#tx-body').innerHTML = `<p>O imposto é <b>igual para todos</b>: <b>${Math.round(T.incomeTax * 100)}% do lucro do mês</b> (o que entrou menos o que saiu no fechamento), para quem tem patrimônio a partir de <b>${brl(T.incomeMin)}</b>.</p>
    <p>Mês no prejuízo não paga imposto. Os preços da loja, das terras e dos juros do banco são os mesmos para qualquer jogador, rico ou pobre.</p>`;
  $('#dlg-taxes').showModal();
}
$('#worldclock').addEventListener('click', openTaxes);
$('#worldclock').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openTaxes(); } });

// ---------- tela cheia: o jogo inteiro (botão do topo) ou só a área de cada jogo ----------
// Celular sem suporte (iPhone) usa uma "tela cheia" própria: a área ocupa a tela toda por cima do resto.
function setFsLabels() {
  const on = !!document.fullscreenElement || !!document.querySelector('.is-fs');
  document.querySelectorAll('[data-fs]').forEach(b => { const me = document.fullscreenElement === document.getElementById(b.dataset.fs) || document.getElementById(b.dataset.fs)?.classList.contains('is-fs') || (b.dataset.fs === 'app' && document.fullscreenElement === document.documentElement); b.textContent = me ? 'sair da tela cheia' : 'tela cheia'; b.setAttribute('aria-pressed', me); });
  document.body.classList.toggle('has-fs', on);
}
function toggleFs(id) {
  const el = id === 'app' ? document.documentElement : document.getElementById(id);
  const pseudo = document.querySelector('.is-fs');
  if (pseudo) { pseudo.classList.remove('is-fs'); return setFsLabels(); }
  if (document.fullscreenElement) { document.exitFullscreen().catch(() => {}); return; }
  if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => { el.classList.add('is-fs'); setFsLabels(); });
  else { el.classList.add('is-fs'); setFsLabels(); }
}
for (const id of ['mesa', 'corridas', 'trader', 'futebol', 'haras', 'cartas', 'loja', 'ranking', 'granja', 'laranja', 'cana']) {
  document.getElementById(`p-${id}`)?.insertAdjacentHTML('afterbegin', `<button class="btn btn--glass btn--sm fs-btn" type="button" data-fs="p-${id}" aria-pressed="false">tela cheia</button>`);
}
document.addEventListener('click', e => { const b = e.target.closest('[data-fs]'); if (b) toggleFs(b.dataset.fs); });
document.addEventListener('fullscreenchange', setFsLabels);
document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.querySelector('.is-fs')) toggleFs(); });

// ---------- aviso de atualização: quando uma versão nova é publicada, todos veem o pedido para recarregar ----------
// O GitHub Pages marca todos os arquivos com a hora da publicação (Last-Modified); se ela muda, saiu versão nova.
// Versão do código. Para avisar todo mundo, suba o número aqui E no version.json (só em atualização importante).
const APP_VERSION = 495;
G.appV = APP_VERSION;   // vai junto no save (auth.js): versão antiga do jogo não grava por cima de save mais novo
let updateMsg = '';
let checking = false;
// selo da versão no topo (barra do jogo e tela de entrada): a publicada e a deste aparelho
let latestV = APP_VERSION;
const VB_OK = ['você está com a cidade em dia', 'tudo novinho por aqui', 'motor afinado: pode acelerar', 'cidade atualizada, mesas abertas'];
function drawVBar() {
  const old = latestV > APP_VERSION;
  const html = old ? `<span class="vbar__dot" aria-hidden="true"></span>saiu a <b>v${latestV}</b> · você está na <b>v${APP_VERSION}</b> · <span class="vbar__go">${pendingV ? 'pronta: toque para atualizar' : 'baixando em segundo plano…'}</span>`
    : `<span class="vbar__dot" aria-hidden="true"></span><b>v${APP_VERSION}</b> · ${VB_OK[APP_VERSION % VB_OK.length]}`;
  { let el = document.getElementById('vbar-auth'); const h = document.querySelector('#dlg-auth .au__panel');   // tela de entrada: selo
    if (h && !el) { el = document.createElement('p'); el.id = 'vbar-auth'; el.className = 'vbar'; el.setAttribute('role', 'status'); h.prepend(el); }
    if (el) { el.innerHTML = html; el.classList.toggle('is-old', old); } }
  // no jogo: botãozinho discreto ao lado do mês (relógio do mundo)
  let c = document.getElementById('vchip'); const wc = document.getElementById('worldclock');
  // selinho DENTRO do cartão do relógio do mundo (canto direito): fica sempre junto do mês e ano, em qualquer tela
  if (wc && !c) { c = document.createElement('span'); c.id = 'vchip'; c.className = 'vchip'; c.setAttribute('role', 'button'); c.tabIndex = 0; wc.append(c); wc.classList.add('has-v');
    c.addEventListener('click', e => { e.stopPropagation(); vchipGo(); }); c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); vchipGo(); } }); }
  if (c) { c.innerHTML = `<i aria-hidden="true"></i>v${old ? latestV : APP_VERSION}`; c.classList.toggle('is-old', old);
    c.title = old ? `Saiu a v${latestV}: ${pendingV ? 'toque para atualizar agora' : 'baixando em segundo plano'}` : `Versão v${APP_VERSION}: ${VB_OK[APP_VERSION % VB_OK.length]}`; c.setAttribute('aria-label', c.title); }
}
function vchipGo() {
  if (pendingV) doReload();
  else if (latestV > APP_VERSION) { checkUpdate(); say(`Baixando a v${latestV} em segundo plano…`); }
  else { say(`Você está na v${APP_VERSION}, a versão mais nova: ${VB_OK[APP_VERSION % VB_OK.length]}.`); checkUpdate(); } }
drawVBar();
// v370: versão nova não derruba mais a partida. O service worker baixa SÓ o que mudou em segundo plano; a troca acontece
// v456: a versão nova entra sozinha em 10 s (esperando a jogada e o texto digitado) e o F5 já abre a nova (index.html).
// Obrigatória (com contagem) só quando o servidor não aceita mais gravar com a versão velha (auth.js isOutdated).
// reload.js trava o loop: 3 recargas em 3 min e ele para e mostra um botão.
let pendingV = 0, hiddenAt = 0, lastInput = Date.now();
const swReg = () => (navigator.serviceWorker ? navigator.serviceWorker.getRegistration().catch(() => null) : Promise.resolve(null));
async function swReady() {   // true quando a versão nova já está inteira no aparelho
  const reg = await swReg(); if (!reg) return true;   // sem service worker (computador local): é só recarregar
  if (reg.waiting) return true;
  try { await reg.update(); } catch {}
  const w = reg.installing || reg.waiting; if (!w) return false;   // o sw.js novo ainda não chegou no CDN: tenta no próximo ciclo
  if (w.state === 'installed') return true;
  return new Promise(res => { const t = setTimeout(() => res(!!reg.waiting), 90000);
    w.addEventListener('statechange', () => { if (w.state === 'installed' || w.state === 'redundant') { clearTimeout(t); res(w.state === 'installed'); } }); });
}
async function checkUpdate() {
  if (checking) return;   // uma verificação por vez
  checking = true;
  try { await checkUpdateNow(); } finally { checking = false; }
}
async function checkUpdateNow() {
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!r.ok) return;
    const j = await r.json(), v = Number(j.v) || 0;
    if (v > latestV) { latestV = v; drawVBar(); }
    if (v <= APP_VERSION) { (await swReg())?.waiting?.postMessage('skip'); return; }   // esta página já é a nova: assume o guarda-arquivos novo
    if (pendingV >= v) return offer();
    // o GitHub publica o version.json antes do resto: só segue quando o game.js novo já está no ar
    const g = await fetch(`game.js?v=${v}`, { cache: 'no-store' }).then(x => (x.ok ? x.text() : '')).catch(() => '');
    if ((Number(g.match(/APP_VERSION = (\d+)/)?.[1]) || 0) < v) return;
    // já recarregou para esta versão e continua na velha: o guarda-arquivos do aparelho está preso. Limpa tudo e abre do zero (uma vez por versão)
    try { if ((sessionStorage.getItem('21world.updTried') || '').startsWith(`${v}@`) && sessionStorage.getItem('21world.hardFix') !== String(v) && window.__fix21) {
      sessionStorage.setItem('21world.hardFix', String(v)); save(); await Promise.race([Auth.push?.(), new Promise(r => setTimeout(r, 3000))]).catch(() => {}); window.__fix21(); return; } } catch {}
    if (!(await swReady())) return;
    pendingV = v; updateMsg = String(j.msg || '').slice(0, 140); drawVBar(); offer();
  } catch {}
}
// a página troca de versão sozinha só fora da jogada
G.busy = () => busyNow();
G.checkUpdate = () => checkUpdate();
const busyNow = () => C.busyRound() || SUI.isRunning() || !!document.querySelector('#dlg-race[open], #dlg-match[open], #dlg-trade[open], #dlg-deal[open], #dlg-card[open]');
let applying = false;
async function doReload() {
  if (applying) return; applying = true;
  const b = $('#upd-go'); if (b) { b.disabled = true; b.textContent = 'salvando...'; }
  save();
  try { await Promise.race([Auth.push?.(), new Promise(r => setTimeout(r, 3000))]); } catch {}   // manda o progresso para a nuvem antes
  const reg = await swReg();
  if (reg?.waiting) await new Promise(res => { const t = setTimeout(res, 2500); navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); res(); }, { once: true }); reg.waiting.postMessage('skip'); });
  try { sessionStorage.setItem('21world.updTried', `${pendingV}@${Date.now()}`); } catch {}
  if (!RLD.reload('versão nova do jogo')) applying = false;
}
const triedRecently = () => { try { return Date.now() - (Number((sessionStorage.getItem('21world.updTried') || '').split('@')[1]) || 0) < 120000; } catch { return false; } };
// aviso discreto (sem contagem): "versão nova pronta · atualizar". Obrigatória: contagem de 15 s, esperando a jogada acabar.
function offer() {
  if (!pendingV) return;
  const must = Auth.isOutdated?.();
  let node = document.querySelector('.upd--truck');
  if (!node) {
    const host = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
    host.insertAdjacentHTML('beforeend', `<div class="upd upd--truck" role="status"><span class="upd__truck" aria-hidden="true">🚚</span>
      <span><strong>Carga nova pronta!</strong> <small>v${APP_VERSION} → <b>v${pendingV}</b>${updateMsg ? ` · ${esc(updateMsg)}` : ''}</small> · <span id="upd-txt">atualiza em ${must ? 15 : 10} s</span></span>
      <button class="upd__go" type="button" id="upd-go">atualizar</button></div>`);
    $('#upd-go').addEventListener('click', doReload);
    node = document.querySelector('.upd--truck');
  }
  if (node.dataset.count) return;
  node.dataset.count = '1';
  // v456: troca sozinha em 10 s (antes só depois de 2 min parado, e o jogador ficava no Ctrl+F5). Espera a jogada e o texto digitado
  let left = must ? 15 : 10, waited = 0;
  const t = setInterval(() => {
    if (!node.isConnected) document.body.append(node);
    const top = [...document.querySelectorAll('dialog[open]')].pop() || document.body; if (node.parentElement !== top) top.append(node);
    if ((busyNow() || typing()) && ++waited < 180) { $('#upd-txt').textContent = typing() ? 'quando você terminar de escrever' : 'após a jogada'; return; }
    if (--left <= 0) { clearInterval(t); doReload(); return; }
    $('#upd-txt').textContent = `atualiza em ${left} s`;
  }, 1000);
}
// hora certa para trocar: voltou para o jogo depois de 15 s fora, ou ficou 2 min sem mexer (nunca no meio da jogada)
const typing = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|radio|button|range)$/.test(a.type) && !!a.value; };
const safeSwap = () => pendingV && !applying && !busyNow() && !triedRecently();
for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true });
setInterval(() => { if (document.visibilityState === 'visible' && Date.now() - lastInput > 120000 && safeSwap()) doReload(); }, 10000);
checkUpdate(); setInterval(checkUpdate, 60000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { hiddenAt = Date.now(); return; }
  if (hiddenAt && Date.now() - hiddenAt > 15000 && safeSwap()) { doReload(); return; }
  checkUpdate();
});
addEventListener('pageshow', e => { if (e.persisted) checkUpdate(); });   // celular voltando do cache de páginas
// aviso na hora: ao publicar, o servidor manda "versão nova" para todos conectados: o aparelho começa a baixar em segundo plano
Auth.sbReady().then(sb => sb?.channel('21w:versao').on('broadcast', { event: 'v' }, () => checkUpdate()).subscribe()).catch(() => {});

// ---------- instalar como aplicativo (Android e computador; no iPhone é pelo "Adicionar à Tela de Início") ----------
let installEv = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; $('#btn-install').hidden = false; });
addEventListener('appinstalled', () => { $('#btn-install').hidden = true; say('21 World instalado! Abra pelo ícone na tela inicial.'); });
$('#btn-install')?.addEventListener('click', async () => { if (!installEv) return; installEv.prompt(); await installEv.userChoice.catch(() => {}); installEv = null; $('#btn-install').hidden = true; });

SHUI.init({ itemMedia, ITEM_KIND, announceFn: () => C.announce() });

// menu de abas: rodinha do mouse rola de lado e a aba escolhida sempre aparece inteira
{
  const tabs = document.querySelector('.tabs');
  tabs?.addEventListener('wheel', e => { if (tabs.scrollWidth > tabs.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX)) { tabs.scrollLeft += e.deltaY; e.preventDefault(); } }, { passive: false });
  tabs?.addEventListener('click', e => e.target.closest('[role="tab"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }));
}

document.addEventListener('click', e => { const g = e.target.closest('[data-tab-go]'); if (g) G.goto(g.dataset.tabGo); });

// celular: menu em grade montado a partir das abas (cada área com ícone, tudo à vista)
{
  const grid = document.getElementById('mnav-grid'), sheet = document.getElementById('mnav-sheet');
  const btn = t => `<button type="button" data-mnav="${t.dataset.tab}">${t.querySelector('svg')?.outerHTML || ''}<span>${[...t.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim()}</span></button>`;
  // atalhos que no celular saem do topo (passe e instalar app) ficam no começo do menu
  if (grid) grid.innerHTML = `<div class="mnav-quick"><button type="button" data-act="open-pass">passe de temporada</button><button type="button" data-proxy="#btn-install">instalar app</button></div>` + Object.entries(CATS).map(([c, ids]) => `<h4 class="mnav-cat">${CAT_NAME[c]}</h4>${ids.map(id => btn(document.getElementById(`t-${id}`))).join('')}`).join('');
  const openSheet = on => { if (on) { const i = grid.querySelector('[data-proxy="#btn-install"]'); if (i) i.hidden = !!document.getElementById('btn-install')?.hidden; } sheet.hidden = !on; document.querySelector('[data-mnav="menu"]')?.setAttribute('aria-expanded', String(on)); document.body.classList.toggle('mnav-open', on); };
  document.addEventListener('click', e => {
    const px = e.target.closest('[data-proxy]'); if (px) { openSheet(false); document.querySelector(px.dataset.proxy)?.click(); return; }
    if (e.target.closest('.mnav-quick [data-act]')) { openSheet(false); return; }
    const b = e.target.closest('[data-mnav]'); if (!b) { if (!sheet.hidden && e.target === sheet) openSheet(false); return; }
    const v = b.dataset.mnav;
    if (v === 'menu') return openSheet(sheet.hidden);
    if (v === 'close') return openSheet(false);
    openSheet(false); G.goto(v); scrollTo({ top: 0, behavior: 'smooth' });
  });
}

// olhinho nos campos de senha: mostra/esconde o que foi digitado
{
  const EYE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
    OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10.7 10.7 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.6 7 10 7a9.8 9.8 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  for (const i of document.querySelectorAll('input[type="password"]')) {
    const w = document.createElement('span'); w.className = 'pw'; i.replaceWith(w); w.append(i);
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pw__eye'; b.innerHTML = EYE; b.setAttribute('aria-label', 'mostrar senha'); b.setAttribute('aria-pressed', 'false'); w.append(b);
    i.form?.addEventListener('submit', () => { if (i.type === 'text') b.click(); });
    b.addEventListener('click', () => { const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? OFF : EYE; b.setAttribute('aria-label', show ? 'esconder senha' : 'mostrar senha'); b.setAttribute('aria-pressed', String(show)); i.focus(); });
  }
}
// campo de número não aceita ponto: enquanto digita, mostra logo abaixo o valor com ponto de milhar (80000 -> = 80.000)
document.addEventListener('input', e => {
  const i = e.target; if (!(i instanceof HTMLInputElement) || i.type !== 'number') return;
  let h = i.nextElementSibling?.classList?.contains('numfmt') ? i.nextElementSibling : null;
  const v = Number(i.value), show = Number.isFinite(v) && Math.abs(v) >= 1000;
  if (!show) { if (h) h.hidden = true; return; }
  if (!h) { h = document.createElement('small'); h.className = 'numfmt'; i.after(h); }
  h.hidden = false; h.textContent = `= ${v.toLocaleString('pt-BR')}`;
});

// recorrer de um desconto do administrador / Receita Federal pelo livro-caixa
document.addEventListener('click', e => {
  const b = e.target.closest('[data-appeal]'); if (!b) return;
  const gid = Number(b.dataset.appeal), en = S().log.find(x => x.gid === gid); if (!en) return;
  const d = document.createElement('dialog'); d.className = 'dlg';
  d.innerHTML = `<form method="dialog" style="display:grid;gap:10px;max-width:28rem"><h3 style="margin:0">${esc((en.txt.match(/^(Receita Federal|Banco Central|Polícia Federal|Câmara de Comércio Exterior|Jurídico 21 World)/) || ['', 'Receita Federal'])[1])}: pedido de revisão</h3>
    <p class="small" style="margin:0">${esc(dots(en.txt))} <b class="bad">${brl(en.val)}</b></p>
    <label class="field"><span>explique por que a cobrança está errada (o órgão analisa o caso e responde aqui no livro-caixa)</span>
    <textarea class="input" name="msg" rows="5" minlength="5" maxlength="800" required></textarea></label>
    <div class="row"><button class="btn btn--glass" value="cancel" formnovalidate>cancelar</button><button class="btn btn--gold" value="ok">enviar recurso</button></div></form>`;
  document.body.append(d); d.showModal();
  d.addEventListener('close', async () => { const msg = d.querySelector('[name=msg]').value.trim(); d.remove();
    if (d.returnValue === 'ok' && msg.length >= 5 && await Live.appeal(gid, msg)) renderLivro(); });
});
