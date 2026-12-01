// Ligação do jogo com o painel administrativo: configuração e eventos, avisos, suspensões e ordens do admin.
// Se as tabelas do admin.sql ainda não existirem, tudo aqui fica quieto e o jogo segue normal.
import { applyTune, applyLabor, applyEcon } from './tune.js';
import * as AD from './advogado.js';
import { reload as safeReload } from './reload.js';
import { G, $, esc, brl, int, say, save, note, badge, levelUp, blankState, profileOf, every } from './store.js';
import * as P from './progress.js';
import * as Auth from './auth.js';
import * as W from './world.js';
import { CLOCK as NPC_CLOCK } from './npcs.js';
import * as L from './logic.js';
import { copSVG, check as presoCheck } from './prisao.js';
import * as CY from './ciclo.js';

export const CFG = { xp_mult: 1, daily_mult: 1, job_mult: 1, prize_mult: 1, maintenance: false, maintenance_msg: '', event: '' };
const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Math.min(10, Number(v)) : d);
let isAdmin = false, timer = 0, anns = [], jor = [], clockOffset = 0;
// aviso do tipo 'jornal' (painel > avisos, Copom, sindicatos): vai só para as notícias (news-ui.js), não para a faixa embaixo do menu
export const jornal = () => jor;
CFG.world = { ...W.DEFAULT };
// só no seu computador (localhost) dá para simular o mundo em testes; no site publicado vale sempre a config do servidor
const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
export const world = () => { if (LOCAL) { try { const t = localStorage.getItem('21world.worldTest'); if (t) return W.sanitize(JSON.parse(t)); } catch {} } return CFG.world; };
export const now = () => Date.now() + clockOffset;       // hora do servidor (corrige relógio errado do aparelho)
export let worldReady = false;

async function syncClock() {
  try {
    const r = await fetch(`${location.origin}${location.pathname}`, { method: 'HEAD', cache: 'no-store' });   // a própria hospedagem informa a hora certa
    const t = Date.parse(r.headers.get('date') || '');
    if (Number.isFinite(t)) clockOffset = t - Date.now();
  } catch {}
}
export async function start() {
  await syncClock();
  const sb = Auth.sbClient();
  if (!sb) { worldReady = true; return 'off'; }
  await loadConfig(sb);
  await loadCycle(sb);
  worldReady = true;
  await loadAnnouncements(sb);
  let banned = false;
  if (Auth.account()) {
    try { const { data } = await sb.rpc('is_admin'); isAdmin = data === true; } catch {}
    try { const { data } = await sb.rpc('am_hidden'); Auth.HIDDEN.on = data === true; } catch {}
    if (isAdmin && !G.S.fix171) { G.S.money = 10000; G.S.fix171 = 1; badge('Administrador', 'Sua carteira voltou para R$ 10 mil.', 'mission'); save(); G.render?.(); }   // pedido do dono: volta a R$ 10 mil (uma vez)
    if (isAdmin) adminWipe(sb).catch(() => {});
    banned = await checkBan(sb);   // pausado/suspenso: o timer segue rodando para saber quando soltar
    if (!banned) await applyGrants(sb);
  }
  maintenance();
  realtime(sb);
  clearInterval(timer);
  let ticks = 0;
  timer = every(120000, async () => {   // cota do servidor: a cada 2 min (era 1), parado com a aba escondida
    if (ticks++ % 2) { await loadConfig(sb); await loadAnnouncements(sb); }   // configuração e avisos mudam pouco: a cada 4 min
    await loadCycle(sb); maintenance();
    if (Auth.account()) { if (await checkBan(sb)) return; await applyGrants(sb); if (!isAdmin) await receita(sb); }
  });
  return banned ? 'banned' : 'ok';
}

// ciclo do mercado (ciclo.js): só pergunta ao servidor quando o período de 12 h muda (cota: 1 chamada a cada 12 h por aparelho)
async function loadCycle(sb) {
  if (CY.data()?.period === CY.periodOf(now())) return;
  try { const { data, error } = await sb.rpc('market_now'); if (!error && data) { CY.set(data); G.render?.(); } } catch {}
}

// Receita Federal: 1ª vez que o patrimônio dispara é só o aviso; se disparar de novo em até 24 h, pausa a conta (receita.sql)
const amostras = [];
async function receita(sb) {
  const s = G.S, gain = L.receitaFlag(amostras, Date.now(), L.netWorth(s));
  aviso24h(s);
  if (!gain) return;
  amostras.length = 0;   // a próxima medição começa do zero
  if (!s.receitaAt || Date.now() - s.receitaAt > 864e5) {
    s.receitaAt = Date.now(); save();
    $('#rf-gain').textContent = brl(gain);
    const d = $('#dlg-receita'); if (d && !d.open) d.showModal();
    return;
  }
  try { await sb.rpc('receita_pausa', { p_gain: Math.round(gain), p_worth: Math.round(L.netWorth(s)) }); } catch {}
  await checkBan(sb);
}
// aviso de medo: patrimônio subiu mais de R$ 300 mil na janela de 24 h (só avisa, não pune)
function aviso24h(s) {
  const now = Date.now(), w = L.netWorth(s);
  if (!s.dia24 || now - s.dia24[0] > 864e5) { s.dia24 = [now, w, 0]; save(); return; }
  if (s.dia24[2] || w - s.dia24[1] <= 3e5) return;
  s.dia24[2] = 1; save();
  $("#rf24-gain").textContent = brl(w - s.dia24[1]);
  // agente federal: avatar de terno + quepe azul-marinho com distintivo dourado desenhado por cima da cabeça
  $("#rf24-cop").innerHTML = copSVG();
  const d = $("#dlg-receita24"); if (d && !d.open) d.showModal();
}
export const admin = () => isAdmin;
// tempo real: dinheiro do administrador, eventos e avisos chegam na hora (a consulta a cada 20 s fica de reserva)
let rtOn = false;
function realtime(sb) {
  if (rtOn) return; rtOn = true;
  try {
    // escuta de tabelas ao vivo desligada: as tabelas nem estavam no tempo real (nunca disparava) e mantinha o servidor varrendo o banco.
    // Ordens do administrador, configuração e avisos chegam pela conferência de 1 em 1 minuto.
  } catch {}
  presence(sb);
}
// presença em tempo real: o painel admin vê quem está com o jogo aberto agora (some sozinho ao fechar a aba)
const ONLINE = { ids: new Set() };
export const isOnline = uid => ONLINE.ids.has(uid);          // jogador de verdade com o jogo aberto agora
export const realOnline = () => Math.max(1, ONLINE.ids.size);   // inclui você
function presence(sb) {
  try {
    const key = `t${Math.random().toString(36).slice(2, 10)}`, since = Date.now();
    const ch = sb.channel('online-players', { config: { presence: { key } } });
    const info = () => { const a = Auth.account(), p = G.S ? profileOf() : {}; return { uid: a?.id || null, name: String(p.name || 'visitante').slice(0, 24), level: p.level || 1, worth: Math.round(p.worth || 0), tab: location.hash.slice(1) || 'cassino', since, mobile: matchMedia('(max-width: 40rem)').matches }; };
    // quem está com o jogo aberto agora (jogadores de verdade): ranking, chat, salão e cidade contam a partir daqui
    ch.on('presence', { event: 'sync' }, () => {
      const ids = new Set(); for (const [k, metas] of Object.entries(ch.presenceState())) { const m = metas[0]; ids.add(m?.uid || k); }
      const me = Auth.account()?.id; if (me) ids.add(me);
      ONLINE.ids = ids; NPC_CLOCK.real = Math.max(1, ids.size);
    });
    // cada envio vai para todos os aparelhos online: só manda quando mudou (no máximo 1 por minuto)
    let last = ''; const send = () => { const i = info(), k = JSON.stringify({ ...i, worth: Math.round(i.worth / 1e5) }); if (k !== last && !Auth.HIDDEN.on) { last = k; ch.track(i); } };
    ch.subscribe(st => { if (st === 'SUBSCRIBED') { last = ''; send(); } });
    setInterval(send, 60000);
  } catch {}
}

// v164: depois do zeramento geral (v161), o administrador solta no servidor o que era dos donos antigos (uma vez por aparelho; repetir não faz mal)
async function adminWipe(sb) {
  const K = '21world.adminWipe161'; try { if (localStorage.getItem(K)) return; } catch {}
  const me = Auth.account().id, out = [];
  if (!G.S.mina) { const { data } = await sb.rpc('admin_release_mine'); out.push(`mina: ${data}`); }
  const { data: cos } = await sb.from('company_owner').select('brand, owner');
  for (const c of cos || []) if (c.owner !== me) await sb.rpc('admin_release_company', { p_brand: c.brand });
  out.push(`marcas soltas: ${(cos || []).filter(c => c.owner !== me).length}`);
  const { data: acc } = await sb.from('acc_stock').select('id, left_qty');
  let back = 0; for (const a of acc || []) for (let k = a.left_qty; k < 35; k++) { await sb.rpc('give_acc', { p_id: a.id }); back++; }
  out.push(`acessórios devolvidos ao estoque: ${back}`);
  try { localStorage.setItem(K, String(Date.now())); } catch {}
  badge('Administrador', `Servidor limpo depois do zeramento. ${out.join(' · ')}.`, 'mission');
}

async function loadConfig(sb) {
  const { data, error } = await sb.from('game_config').select('data').eq('id', 1).maybeSingle();
  if (error || !data) return;
  const d = data.data || {};
  CFG.world = W.sanitize(d.world || W.DEFAULT); NPC_CLOCK.world = CFG.world;
  Object.assign(CFG, { xp_mult: num(d.xp_mult, 1), daily_mult: num(d.daily_mult, 1), job_mult: num(d.job_mult, 1), prize_mult: num(d.prize_mult, 1),
    maintenance: !!d.maintenance, maintenance_msg: String(d.maintenance_msg || '').slice(0, 280), event: String(d.event || '').slice(0, 120) });
  P.setXpMult(CFG.xp_mult);
  applyTune(d.tuning); applyLabor(d.labor); applyEcon(d.econ, d.market);
  renderBar();
}

async function loadAnnouncements(sb) {
  await checkReopen(sb);
  const { data, error } = await sb.from('announcements').select('id, text, kind, created_at').order('created_at', { ascending: false }).limit(8);
  if (error) return;
  anns = (data || []).filter(a => a.kind !== 'jornal').slice(0, 5); jor = (data || []).filter(a => a.kind === 'jornal');
  let seen = [];
  try { seen = JSON.parse(localStorage.getItem('21world.ann') || '[]'); } catch {}
  for (const a of anns) if (!seen.includes(a.id)) { badge(a.kind === 'evento' ? 'Evento' : a.kind === 'alerta' ? 'Aviso importante' : 'Aviso', a.text, 'mission'); seen.push(a.id); }
  try { localStorage.setItem('21world.ann', JSON.stringify(seen.slice(-50))); } catch {}
  renderBar();
}

function renderBar() {
  const bar = $('#ann-bar'); if (!bar) return;
  const items = [...(CFG.event ? [{ text: CFG.event, kind: 'evento' }] : []), ...anns];
  const mults = [CFG.xp_mult > 1 && `XP x${CFG.xp_mult}`, CFG.daily_mult > 1 && `roleta do dia x${CFG.daily_mult}`, CFG.job_mult > 1 && `trabalhos x${CFG.job_mult}`, CFG.prize_mult > 1 && `prêmios das provas x${CFG.prize_mult}`].filter(Boolean);
  if (mults.length) items.unshift({ text: `Bônus ativo: ${mults.join(', ')}`, kind: 'evento' });
  bar.hidden = !items.length;
  bar.innerHTML = items.map(a => `<span class="ann ann--${esc(a.kind)}">${esc(a.text)}</span>`).join('');
}

// fechado até a reinauguração: abre sozinho quando o administrador publica um aviso com "reinauguração" (painel > avisos)
const LOCK_AT = '2026-11-22T21:36:00Z';   // só vale aviso publicado depois do fechamento
let reopened = true;   // INAUGURADO em 22/11/2026: o jogo está aberto para todos (para fechar de novo: false)
async function checkReopen(sb) {
  if (reopened) return;
  const { data, error } = await sb.from('announcements').select('id').ilike('text', '%reinaugura%').gte('created_at', LOCK_AT).limit(1);
  if (!error && data?.length) reopened = true;
}
function maintenance() {
  const d = $('#dlg-maint'), shut = !reopened;
  if ((CFG.maintenance || shut) && !isAdmin) {
    $('#mt-title').textContent = shut ? 'fechado para a reinauguração' : 'em manutenção';
    $('#maint-msg').textContent = shut ? 'O 21 World está sendo preparado para a reinauguração: todo mundo vai começar do zero, com R$ 10 mil. A data sai em breve no aviso do jogo. Quem jogou no começo já tem o selo 🌱 pioneiro guardado.' : CFG.maintenance_msg || 'O jogo está em manutenção. Volte em alguns minutos.';
    if (!d.open) d.showModal();
  } else if (d.open) d.close();
}

document.getElementById('dlg-ban')?.addEventListener('cancel', e => e.preventDefault());
document.getElementById('dlg-maint')?.addEventListener('cancel', e => e.preventDefault());   // Esc não fura o fechamento   // Esc não fecha: suspenso/pausado fica travado
async function checkBan(sb) {
  const { data, error } = await sb.from('bans').select('reason, until').eq('user_id', Auth.account().id).maybeSingle();
  const over = !error && (!data || (data.until && new Date(data.until) <= new Date()));
  if (over && $('#dlg-ban').open) safeReload('suspensão terminou');   // tempo acabou ou o admin soltou: volta a jogar
  if (error || over) return false;
  if (/^Polícia Federal/.test(data.reason || '')) { G.afterSave = null; if ($('#dlg-preso')?.open || await presoCheck(sb, Auth.account().email)) return true; }   // presos (prisao.sql): a cela no lugar do aviso
  $('#ban-title').textContent = /^Receita Federal/.test(data.reason || '') ? 'Receita Federal: conta em análise' : 'conta suspensa';
  G.afterSave = null;                                                  // suspenso: nada mais vai para a nuvem
  $('#ban-msg').textContent = `${data.reason ? `Motivo: ${data.reason.replace(/\.$/, '')}. ` : ''}${data.until ? `Até ${new Date(data.until).toLocaleString('pt-BR')}.` : 'Sem data para terminar.'}`;
  const d = $('#dlg-ban'); if (!d.open) d.showModal();
  return true;
}

// aplica as ordens pendentes: primeiro marca como aplicada (para nunca aplicar duas vezes), depois aplica só as que marcou
// recurso: o jogador contesta um desconto direto do livro-caixa; o pedido vai para o painel do administrador
export async function appeal(gid, msg) {
  const sb = Auth.sbClient(), e = (G.S.log || []).find(x => x.gid === gid);
  if (!sb || !Auth.account()?.id) return say('Entre na sua conta para recorrer.', true), false;
  if (!e) return false;
  const { error } = await sb.from('recursos').insert({ name: (profileOf().name || '').slice(0, 40), grant_id: gid, amount: -e.val, entry: String(e.txt).slice(0, 520), msg: msg.slice(0, 800) });
  if (error) return say(/duplicate|unique/i.test(error.message) ? 'Já existe um pedido de revisão para esta cobrança.' : 'Não deu para enviar o recurso agora. Tente de novo.', true), false;
  e.appeal = 'enviado'; save(); say('Pedido de revisão protocolado. A resposta chega aqui no livro-caixa.'); return true;
}
async function applyGrants(sb) {
  if (G.frozen) return;   // aba encerrada (aba.js): a ordem fica para a aba que está valendo
  const me = Auth.account().id;
  const { data: pend, error } = await sb.from('admin_grants').select('id').eq('user_id', me).is('applied_at', null).limit(50);
  if (error || !pend?.length) return;
  const mark = cols => sb.from('admin_grants').update({ applied_at: new Date().toISOString() }).in('id', pend.map(r => r.id)).is('applied_at', null).select(cols);
  let { data: rows, error: e2 } = await mark('id, kind, amount, note, item');
  if (e2 && /item/i.test(e2.message || '')) ({ data: rows, error: e2 } = await mark('id, kind, amount, note'));   // coluna item ainda não criada (terras.sql)
  if (e2 || !rows?.length) return;
  for (const g of rows) {
    const amt = Number(g.amount) || 0, why = g.note ? `: ${g.note}` : '';
    const org = (g.note || '').match(/^(Receita Federal|Banco Central|Polícia Federal|Câmara de Comércio Exterior|Jurídico 21 World|Bolão 21):\s*/);   // aviso imersivo: órgão do jogo, sem "administrador"
    if (g.kind === 'money' && org) { G.S.money += amt; note(g.note, amt); if (amt < 0) G.S.log[0].gid = g.id; badge(org[1], g.note.slice(org[0].length), 'mission'); continue; }   // aviso da Receita no livro-caixa
    if (g.kind === 'money') { G.S.money += amt; note(`ajuste do administrador${why}`, amt); if (amt < 0) G.S.log[0].gid = g.id; badge('Administrador', `${amt >= 0 ? 'Você recebeu' : 'Foram retirados'} ${brl(Math.abs(amt))}${why}.`, 'mission'); }
    if (g.kind === 'chips') { G.S.chips = Math.max(0, G.S.chips + amt); note(`fichas do administrador${why}`); badge('Administrador', `${amt >= 0 ? '+' : ''}${int(amt)} fichas${why}.`, 'mission'); }
    if (g.kind === 'xp') { P.addXp(G.S, amt).forEach(levelUp); badge('Administrador', `+${int(amt)} XP${why}.`, 'mission'); }
    if (g.kind === 'message' && org) { note(g.note, 0); badge(org[1], g.note.slice(org[0].length), 'mission'); continue; }   // resposta de recurso
    if (g.kind === 'message') badge('Mensagem do administrador', g.note || '', 'mission');
    if (g.kind === 'land' && g.item?.id != null && !(G.S.lands || []).some(l => String(l.id) === String(g.item.id))) {
      G.S.lands.push({ ...g.item, own: true }); note(`terra devolvida pelo administrador: ${g.item.ha} ha, ${g.item.region}`);
      badge('Administrador', `Sua terra de ${int(g.item.ha)} ha em ${g.item.region} foi devolvida${why}.`, 'mission');
    }
    if (g.kind === 'unland' && g.item?.id != null) {   // compra de terra desfeita: tira o lote e devolve o que pagou (só se a terra ainda está com ele)
      const i = (G.S.lands || []).findIndex(l => String(l.id) === String(g.item.id));
      if (i >= 0) { const l = G.S.lands.splice(i, 1)[0]; G.S.money += amt; note(`compra desfeita: ${l.ha} ha, ${l.region}${why}`, amt); badge('Administrador', `A compra de ${int(l.ha)} ha em ${l.region} foi desfeita e ${brl(amt)} voltaram para a sua carteira${why}.`, 'mission'); }
    }
    if (g.kind === 'fix' && g.item?.id != null) {   // empresa queimada pelo raio consertada de graça (reparo.sql)
      const x = Object.values(G.S.biz || {}).flatMap(v => (Array.isArray(v) ? v : [])).find(b => String(b.id) === String(g.item.id));
      if (x?.burnt) { delete x.burnt; note(g.note || 'empresa consertada pelo administrador', 0); if (org) badge(org[1], g.note.slice(org[0].length), 'mission'); }
      continue;
    }
    if (g.kind === 'adv') { AD.resolvido(G.S, amt > 0); note(g.note || 'advogada: decisão do administrador', 0); badge('Jurídico 21 World', (g.note || '').replace(/^Jurídico 21 World:\s*/, '') || (amt > 0 ? 'Seu caso foi resolvido.' : 'Seu pedido foi negado.'), 'mission'); continue; }   // decisão do caso da advogada (advogado.sql)
    if (g.kind === 'setmoney') { G.S.money = amt; note(`carteira zerada pelo administrador${why}`, amt); badge('Administrador', `Sua carteira agora tem ${brl(amt)}${why}.`, 'mission'); }
    if (g.kind === 'pioneer') { G.S.pioneer = true; badge('Pioneiro do 21 World', 'Você jogou no começo do game: seu perfil ganhou o selo de pioneiro.', 'mission'); }
    if (g.kind === 'reset') {
      const name = G.S.avatar?.name;
      const pioneer = G.S.pioneer; G.S = blankState(name && name !== 'você' ? name : ''); G.S.resetAt = Date.now(); if (pioneer) G.S.pioneer = true;   // o selo de pioneiro fica
      if (amt > 0) G.S.money = amt;   // reset com valor: recomeça com esse dinheiro
      say('O administrador reiniciou o seu progresso.', true);
    }
  }
  G.S.gIds = [...new Set([...(G.S.gIds || []), ...rows.map(r => Number(r.id))])].slice(-200);   // ordens aplicadas: o servidor recusa save sem elas (ordens.sql)
  save(); G.render();
}

// tempo jogado de verdade (painel admin, aba vigilância): soma 30 s só com a aba visível e alguém mexendo nos últimos 3 min.
// s.play = { ms: total, days: { 'AAAA-MM-DD' (Brasília): ms } }, guarda os últimos 30 dias
let lastAct = Date.now();
for (const ev of ['pointerdown', 'keydown', 'touchstart', 'wheel']) addEventListener(ev, () => { lastAct = Date.now(); }, { passive: true });
setInterval(() => {
  const s = G.S; if (!s || document.visibilityState !== 'visible' || Date.now() - lastAct > 180000) return;
  const p = (s.play ||= { ms: 0, days: {} }), d = new Date(now() - 3 * 36e5).toISOString().slice(0, 10);
  p.ms += 30000; p.days[d] = (p.days[d] || 0) + 30000;
  const ks = Object.keys(p.days).sort(); while (ks.length > 30) delete p.days[ks.shift()];
}, 30000);
