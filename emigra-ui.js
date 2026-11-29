// Aba "✈️ morar fora": no Brasil, o processo (passaporte, jato, navio, carta do prefeito, visto e a Declaração de Saída Definitiva);
// lá fora, a vida do zero: o trabalho com o mini-jogo (espaço ou toque no tempo certo), o mural de empregos e o custo de vida.
import * as EM from './emigra.js';
import * as L from './logic.js';
import * as Auth from './auth.js';
import { G, $, esc, brl, reais, int, say, save, note, adopt, blankState, profileOf, FX, CUR, confetti, every } from './store.js';
import { FX0 } from './paises.js';
for (const [k, v] of Object.entries(FX0)) if (!FX[k]) FX[k] = v;   // todas as moedas (reserva); o câmbio ao vivo atualiza abaixo

const flag = (p, cls = 'em-flag') => `<img class="${cls}" src="assets/flags/${p}.png" alt="" width="20" height="14" loading="lazy">`;
export const flagOf = look => flag(EM.COUNTRIES[look?.pais] ? look.pais : 'br', 'rk-flag');
const C = () => EM.COUNTRIES[G.S.exterior?.pais];
const usd = v => brl(v * FX.USD);   // valor em dólar da tabela mostrado na moeda do país

// ---------- moeda: quem mora fora vê tudo na moeda do país (câmbio ao vivo de 10 em 10 min) ----------
export function syncCur() {
  const on = EM.abroad(G.S); CUR.code = on ? C().cur : null;
  document.body.classList.toggle('is-abroad', on);
  const h = document.getElementById('em-hud'); if (h) { h.hidden = !on; if (on) h.innerHTML = `${flag(G.S.exterior.pais)} ${esc(C().city)}`; }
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
// lista de todos os países em planilha: busca por nome, cidade ou moeda e filtro por continente
const REG = { Africa: 'África', Americas: 'Américas', Asia: 'Ásia', Europe: 'Europa', Oceania: 'Oceania' };
const TIER_TXT = { A: 'rico', B: 'renda média', C: 'renda média-baixa', D: 'pobre' };
const pf = { q: '', reg: '', ok: false };
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function paisRows() {
  const worth = L.netWorth(G.S), cartaOk = !!(row?.carta === 'assinada'), busy = row?.visto === 'pedido' || row?.visto === 'assinada', q = fold(pf.q);
  const list = Object.entries(EM.COUNTRIES).filter(([k, P]) => (!pf.reg || P.region === pf.reg) && (!q || fold(`${P.name} ${P.city} ${P.cur}`).includes(q)) && (!pf.ok || worth >= P.min));
  return list.map(([k, P]) => { const okW = worth >= P.min, can = cartaOk && okW && !busy;
    return `<tr${row?.pais === k && busy ? ' class="is-on"' : ''}><td>${flag(k)} <b>${esc(P.name)}</b><br><small class="muted">${esc(P.city)} · ${esc(REG[P.region] || P.region)}</small></td><td>${esc(P.cur)}</td>
      <td>${'⭐'.repeat(P.diff)}<br><small class="muted">${TIER_TXT[P.tier] || ''}</small></td><td class="num">×${String(P.pay).replace('.', ',')}</td><td class="num">×${String(P.life).replace('.', ',')}</td>
      <td class="num">${reais(P.visa)}</td><td class="num ${okW ? 'good' : 'bad'}">${reais(P.min)}</td>
      <td>${can ? `<button class="btn btn--gold btn--xs" data-em="visto" data-pais="${k}">pedir visto</button>` : `<small class="muted">${!cartaOk ? 'falta a carta' : !okW ? 'patrimônio baixo' : 'já há pedido'}</small>`}</td></tr>`; }).join('')
    || '<tr><td colspan="8" class="muted">Nenhum país com esse filtro.</td></tr>';
}
function countriesHTML() {
  const n = Object.keys(EM.COUNTRIES).length;
  return `<h3>🌎 para onde você quer ir? <small class="muted">${n} países, cada um com a sua moeda</small></h3>
    <p class="small muted">Salário e custo de vida são comparados com os Estados Unidos. País rico paga mais, mas cobra caro e pede mais patrimônio; país pobre é barato para entrar, mas quase não paga o imigrante.</p>
    <div class="row em-filt"><input class="input input--s" id="em-q" placeholder="buscar país, cidade ou moeda" value="${esc(pf.q)}">
      <select class="input input--s" id="em-reg"><option value="">todos os continentes</option>${Object.entries(REG).map(([k, v]) => `<option value="${k}"${pf.reg === k ? ' selected' : ''}>${v}</option>`).join('')}</select>
      <label class="small"><input type="checkbox" id="em-okw"${pf.ok ? ' checked' : ''}> só onde o meu patrimônio alcança</label></div>
    <div class="em-tablewrap"><table class="em-xl"><thead><tr><th>país</th><th>moeda</th><th>dificuldade</th><th class="num">salário</th><th class="num">custo de vida</th><th class="num">taxa consular</th><th class="num">patrimônio mínimo</th><th></th></tr></thead><tbody id="em-pt">${paisRows()}</tbody></table></div>`;
}
document.addEventListener('input', e => {
  if (e.target.id === 'em-q') pf.q = e.target.value; else if (e.target.id === 'em-reg') pf.reg = e.target.value; else if (e.target.id === 'em-okw') pf.ok = e.target.checked; else return;
  const tb = document.getElementById('em-pt'); if (tb) tb.innerHTML = paisRows();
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
  return `<div class="em-hero glass"><div><h2>✈️ morar fora</h2><p class="muted">Recomeçar a vida em outro país. Precisa de passaporte, jato e navio próprios, carta do prefeito e visto do consulado. O preço é alto: na saída você <b>entrega todos os bens</b> e começa do zero lá fora.</p></div>${flag('br', 'em-flag em-flag--big')}</div>
    <div class="biz-risk small">🧾 <b>Quarentena fiscal:</b> o consulado lê o seu livro-caixa. Pix, presente, troca ou empréstimo para outra pessoa nos últimos ${EM.QUARENTENA} dias <b>nega o visto na hora</b> (suspeita de esconder patrimônio), e a taxa consular não é devolvida.
      ${fl.length ? `<p class="bad">O seu livro-caixa tem ${fl.length} lançamento(s) desse tipo: ${fl.slice(0, 3).map(e => esc(e.txt)).join(' · ')}</p>` : '<p class="good">Nada desse tipo no seu livro-caixa nos últimos 30 dias.</p>'}</div>
    <ol class="em-steps">${st.map(stepHTML).join('')}</ol>${countriesHTML()}${declHTML(st)}`;
}

// ---------- lá fora: o trabalho ----------
const gm = { z: 0.4, w: 0.2, t0: 0, sp: 1.1, raf: 0, msg: '', cls: '' };
function newRound() { const e = G.S.exterior; gm.w = EM.zoneW(e.streak || 0); gm.z = Math.random() * (1 - gm.w); gm.sp = EM.speedOf(G.S, e.streak || 0) * (0.85 + Math.random() * 0.3); gm.t0 = performance.now() - Math.random() * 1000; }
const pos = now => { const f = (((now - gm.t0) / 1000) * gm.sp) % 2; return f < 1 ? f : 2 - f; };
function lifeHTML() {
  const s = G.S, e = s.exterior, P = C(), J = EM.JOBS[e.job], f = EM.fatNow(e), fr = s.brFrozen;
  const head = `<div class="em-hero glass">${flag(e.pais, 'em-flag em-flag--big')}<div><h2>${esc(P.city)} <small class="muted">${esc(P.name)}</small></h2>
    <p class="small muted">Você chegou com uma mala e nenhum ${esc(P.cur)}. Aqui ninguém sabe quem você era no Brasil.</p>
    <div class="biz-kpis"><span><small>carteira</small><b>${brl(s.money)}</b></span><span><small>já ganhou aqui</small><b>${usd(e.total || 0)}</b></span>
      <span><small>albergue e comida</small><b class="bad">${usd(EM.LIFE_USD * P.life)}/mês</b></span><span><small>bloqueado no Brasil</small><b>${reais(fr?.val || 0)}</b></span>
      <span><small>câmbio</small><b>1 ${esc(P.cur)} = R$ ${FX[P.cur] >= 0.1 ? FX[P.cur].toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : FX[P.cur].toLocaleString('pt-BR', { maximumSignificantDigits: 3 })}</b></span></div></div></div>`;
  const job = J ? `<section class="glass em-job"><h3>${J.icon} ${esc(J.name)} <small class="muted">${esc(J.place)}</small></h3>
    ${J.goal ? `<p class="small">Meta antes de ser despedido: <b id="em-prog">${usd(Math.min(J.goal, (e.earned[e.job] || 0) + Math.max(0, e.shift || 0)))}</b> de ${usd(J.goal)}</p><span class="bar"><i id="em-progb" style="transform:scaleX(${Math.min(1, ((e.earned[e.job] || 0) + Math.max(0, e.shift || 0)) / J.goal).toFixed(3)})"></i></span>` : ''}
    <p class="small muted">Aperte <kbd>espaço</kbd> (ou toque no botão) quando a marca passar na <b class="good">faixa verde</b>: ${usd(J.usd * P.pay)} por ${esc(J.item)} perfeito, ${usd(J.ok * P.pay)} na beirada, e errar desconta ${usd(-J.miss * P.pay)} (${esc(J.missTxt)}). O gerente paga no fim do turno.</p>
    <div class="em-track" id="em-track"><i class="em-zone" id="em-zone"></i><b class="em-mark" id="em-mark"></b></div>
    <p class="em-msg" id="em-msg" aria-live="polite">${esc(gm.msg)}</p>
    <button class="btn btn--gold em-hit" type="button" data-em="hit" ${EM.tired(e) ? 'disabled' : ''}>${J.icon} ${esc(J.verb)} <small>(espaço)</small></button>
    <div class="biz-kpis"><span><small>turno de hoje</small><b id="em-shift">${usd(e.shift || 0)}</b></span><span><small>sequência</small><b id="em-streak">${e.streak || 0}</b></span><span><small>melhor sequência</small><b>${e.best || 0}</b></span>
      <span><small>cansaço</small><b id="em-fat" class="${f >= 80 ? 'bad' : ''}">${Math.round(f)}%</b></span></div>
    <p class="small muted">${EM.tired(e) ? `😮‍💨 Exausto: descanse até o cansaço baixar para ${EM.REST}%. Ele baixa sozinho com o tempo (${EM.FAT_REC}% por minuto).` : 'Cada tentativa cansa um pouco; com 100% o turno acaba e você precisa descansar.'}</p>
    <button class="btn btn--glass btn--sm" data-em="pagar" ${(e.shift || 0) === 0 ? 'disabled' : ''}>encerrar o turno e receber</button></section>` : '';
  const mural = (e.total || 0) >= 10000 ? `<section class="glass"><h3>📌 mural de empregos</h3><div class="em-mural">${EM.MURAL.map(k => { const M = EM.JOBS[k], open = EM.jobOpen(e, k);
    return `<article class="em-vaga${e.job === k ? ' is-on' : ''}"><h4>${M.icon} ${esc(M.name)}</h4><p class="small muted">${esc(M.place)} · ${usd(M.usd * P.pay)} por ${esc(M.item)}</p>${e.job === k ? '<span class="tag tag--green">seu emprego</span>' : open ? `<button class="btn btn--glass btn--sm" data-em="job" data-job="${k}">aceitar a vaga</button>` : `<p class="small muted">exige ${usd(M.need)} ganhos aqui</p>`}</article>`; }).join('')}</div></section>` : '';
  const prox = `<section class="glass em-lock"><h3>🏦 bancos e 🏢 marcas internacionais</h3><p class="small muted">Quem é imigrante sem histórico não abre conta nem compra empresa. Os bancos e as marcas locais abrem quando você juntar ${usd(50000)} trabalhando.</p></section>`;
  return head + job + mural + prox;
}
function loop(now) {
  gm.raf = 0;
  const m = $('#em-mark'); if (!m || document.getElementById('p-exterior')?.hidden || !G.S.exterior?.job) return;
  m.style.left = `${pos(now) * 100}%`; gm.raf = requestAnimationFrame(loop);
}
function startLoop() { const z = $('#em-zone'); if (!z) return; z.style.left = `${gm.z * 100}%`; z.style.width = `${gm.w * 100}%`; if (!gm.raf) gm.raf = requestAnimationFrame(loop); }
let unsaved = 0;
function hit() {
  const s = G.S, e = s.exterior; if (!e?.job) return;
  const q = EM.judge(pos(performance.now()), gm.z, gm.w), r = EM.work(s, q);
  if (r.err === 'rapido') return;
  if (r.err === 'cansado') { if (e.shift) pagar('turno encerrado pelo cansaço'); else say(`😮‍💨 Exausto: descanse até o cansaço baixar para ${EM.REST}%.`, true); return; }
  const J = EM.JOBS[e.job];
  gm.msg = q === 'perfeito' ? `✨ ${J.item} perfeito! +${usd(r.usd)}` : q === 'ok' ? `👍 quase: +${usd(r.usd)}` : `💥 ${J.missTxt}: ${usd(r.usd)}`;
  const msg = $('#em-msg'); if (msg) { msg.textContent = gm.msg; msg.className = `em-msg is-${q}`; }
  if ($('#em-shift')) $('#em-shift').textContent = usd(e.shift);
  if ($('#em-streak')) $('#em-streak').textContent = e.streak;
  if ($('#em-fat')) $('#em-fat').textContent = `${Math.round(EM.fatNow(e))}%`;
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
  if (EM.abroad(G.S)) { el.innerHTML = lifeHTML(); if (!gm.t0) newRound(); startLoop(); return; }
  el.innerHTML = brHTML();
  if (Auth.account() && Date.now() - rowAt > 60000) loadRow().then(() => { if (!el.hidden) el.innerHTML = brHTML(); });
}
export const monthly = s => EM.monthly(s, FX);

async function partir() {
  const s = G.S, r = await loadRow(true), P = EM.COUNTRIES[r?.pais];
  if (!EM.ready(s, r) || !P) return say('Ainda falta algum requisito para embarcar.', true);
  if (s.money < EM.TAXA) return say(`A taxa de saída definitiva é de ${reais(EM.TAXA)} em dinheiro na carteira.`, true);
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
  if (kind === 'visto' && !confirm(`Pedir visto de residência para ${P.name}? Taxa consular de ${reais(fee)}, não devolvida se o visto for negado. O consulado vai ler o seu livro-caixa.`)) return;
  const res = await ask(kind, pais || null);
  if (res === 'ok' || res === 'negada') {
    s.money -= fee; note(kind === 'pass' ? 'Polícia Federal: emissão do passaporte' : kind === 'carta' ? 'cartório: taxas da carta do prefeito' : `consulado: taxa do visto para ${P.name}`, -fee); save();
    say(res === 'negada' ? '🪪 Visto negado na hora: o consulado encontrou Pix ou bens passados a outra pessoa nos últimos 30 dias.' : kind === 'pass' ? `🛂 Passaporte em emissão: pronto em ${EM.PASS.days} dias.` : kind === 'carta' ? '📜 Pedido enviado ao gabinete do prefeito.' : '🪪 Pedido de visto enviado ao consulado.', res === 'negada');
  } else say(res === 'ja' ? 'Esse pedido já foi feito.' : res === 'carta' ? 'O consulado só recebe o pedido com a carta do prefeito assinada.' : res === 'embarcou' ? 'Você já embarcou.' : 'Não deu para enviar o pedido agora. Tente de novo.', true);
  await loadRow(true); G.render();
}
document.addEventListener('change', e => { if (e.target.id === 'em-ok') { const b = $('#em-go'); if (b) b.disabled = !e.target.checked; } });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-em]'); if (!b) return;
  const a = b.dataset.em;
  if (a === 'hit') return;   // pointerdown cuida
  if (a === 'navio') { const err = EM.buyNavio(G.S); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note('Estaleiro Atlântico: navio próprio', -EM.NAVIO); confetti(80); say('🚢 Navio próprio entregue no porto de Santos.'); save(); G.render(); return; }
  if (a === 'pass' || a === 'carta') return pedir(a);
  if (a === 'visto') return pedir('visto', b.dataset.pais);
  if (a === 'partir') { b.disabled = true; return partir().finally(() => { b.disabled = false; }); }
  if (a === 'pagar') return pagar('fim do turno');
  if (a === 'job') { const err = EM.trocar(G.S, b.dataset.job); if (err) return say(err[0].toUpperCase() + err.slice(1), true); save(); say(`Você começou como ${EM.JOBS[b.dataset.job].name}.`); G.render(); }
});
document.addEventListener('pointerdown', e => { if (e.target.closest('[data-em="hit"]') && e.isTrusted) { e.preventDefault(); hit(); } });
document.addEventListener('keydown', e => {
  if (e.code !== 'Space' || e.repeat || !e.isTrusted || !EM.abroad(G.S) || document.getElementById('p-exterior')?.hidden) return;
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
    <p class="small muted">O restaurante da esquina procura lavador de pratos. É por aí que começa.</p><button class="btn btn--gold" type="button">ir trabalhar</button></div>`;
  d.querySelector('button').onclick = () => { d.remove(); G.goto('exterior'); };
  document.body.append(d); return true;
}
