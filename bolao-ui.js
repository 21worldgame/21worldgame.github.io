// Bolão 21 no jogo: botão no alto com o pote, janela com quem entrou, entrar (a cota sai da carteira no clique) e a roleta ao vivo:
// quando o administrador gira (painel > bolão), o servidor avisa pelo canal "bolao" e a roleta abre na tela de todos ao mesmo tempo.
import * as BO from './bolao.js';
import * as Auth from './auth.js';
import * as Live from './live.js';
import { G, $, esc, brl, say, save, note, confetti, profileOf, every } from './store.js';

let cur = null, cotas = [], chan = null, busy = false, anim = 0;
const shown = new Set();
const me = () => Auth.account()?.id;
const now = () => (Live.now ? Live.now() : Date.now());
const list = () => BO.order(cotas);
const spinning = b => b?.status === 'pago' && b.spin_at && now() < Date.parse(b.spin_at) + BO.SPIN_MS + 20000;

export async function poll() {
  const sb = Auth.sbClient(); if (!sb || !me()) return;
  if (!chan) { try { chan = sb.channel('bolao').on('broadcast', { event: '*' }, () => poll()).subscribe(); } catch {} }
  try {
    const { data } = await sb.from('bolao').select('*').order('id', { ascending: false }).limit(1).maybeSingle();
    const b = data && (data.status === 'aberto' || (data.status === 'pago' && data.spin_at && now() < Date.parse(data.spin_at) + 15 * 60000)) ? data : null;
    cur = b; cotas = [];
    if (b) { const { data: c } = await sb.from('bolao_cotas').select('user_id, name, valor, at').eq('bolao_id', b.id); cotas = c || []; }
  } catch { return; }
  chip();
  if (spinning(cur) && !shown.has(cur.id)) { shown.add(cur.id); open(); }
  else if ($('#bo-ov')) paint();
}
every(60000, poll); setTimeout(poll, 5000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) poll(); });

// o botão fica colado no mês (o relógio do mundo): o topo muda a ordem dos itens conforme a largura da tela, então copia a do relógio
function place() {
  const c = document.getElementById('bolao-chip'), w = document.getElementById('worldclock'); if (!c || !w) return;
  c.parentElement.classList.toggle('has-bolao', !c.hidden); c.style.setProperty('order', c.hidden ? '' : getComputedStyle(w).order, 'important');   // important: há regras do topo com order !important
}
addEventListener('resize', place);
function chip() {
  const c = document.getElementById('bolao-chip'); if (!c) return;
  c.hidden = !cur; place();
  if (cur) c.innerHTML = cur.status === 'aberto' ? (mine() ? `✅ no bolão <b>${brl(cur.pote)}</b>` : `🎟️ participar do bolão <b>${brl(+cur.pote > 0 ? cur.pote : cur.cota)}</b>`) : `🏆 ${esc(cur.winner_name || '')} levou o bolão`;
}
const mine = () => cotas.some(c => c.user_id === me());
function body() {
  if (!cur) return '<p class="muted">Nenhum bolão aberto agora. Fique de olho nas notícias da TV 21.</p>';
  const L = list(), wi = cur.winner ? L.findIndex(c => c.user_id === cur.winner) : -1, t0 = cur.spin_at ? Date.parse(cur.spin_at) : 0;
  const st = cur.status === 'aberto' ? (mine() ? '<p class="good"><b>✅ Você está no bolão.</b> Agora é torcer: o administrador gira a roleta ao vivo.</p>'
      : `<button class="btn btn--gold bo-join" type="button" data-bol="entrar" ${busy ? 'disabled' : ''}>entrar no bolão por ${brl(cur.cota)}</button><p class="small muted">A cota sai da sua carteira na hora. Quem ganhar leva o pote inteiro.</p>`)
    : now() < t0 ? `<p class="bo-count">A roleta gira em <b id="bo-cd">${Math.ceil((t0 - now()) / 1000)}</b> s…</p>`
    : !BO.done(now(), t0) ? '<p class="bo-count">🎡 girando…</p>'
    : `<p class="bo-win">🏆 <b>${esc(cur.winner_name || '?')}</b> ganhou <b>${brl(cur.pote)}</b>!</p>${cur.winner === me() ? '<p class="good">O prêmio cai na sua carteira em instantes.</p>' : ''}`;
  return `<div class="bo-top"><div><h2>🎟️ ${esc(cur.titulo)}</h2><p class="small muted">cota ${brl(cur.cota)} · ${cur.n} ${cur.n === 1 ? 'jogador' : 'jogadores'}</p></div><div class="bo-pote"><small>pote</small><b>${brl(cur.pote)}</b></div></div>
    <div class="bo-mid"><canvas class="bo-wheel" id="bo-wheel" width="340" height="340"></canvas><div class="bo-side">${st}
      <h4>quem entrou</h4><ol class="bo-list">${L.map((c, i) => `<li class="${i === wi && BO.done(now(), t0) ? 'is-win' : ''}${c.user_id === me() ? ' is-me' : ''}">${esc(c.name || '?')}</li>`).join('') || '<li class="muted">ninguém ainda: seja o primeiro</li>'}</ol></div></div>`;
}
function paint() {
  const ov = $('#bo-ov'); if (!ov) return;
  ov.querySelector('.bo-box__in').innerHTML = body();
  const cv = $('#bo-wheel'); if (!cv) return;
  const L = list(), wi = cur?.winner ? L.findIndex(c => c.user_id === cur.winner) : -1, t0 = cur?.spin_at ? Date.parse(cur.spin_at) : 0;
  cancelAnimationFrame(anim);
  if (cur?.status === 'pago' && wi >= 0) {
    let fin = false;
    const step = () => {
      const t = now(), rot = BO.angleAt(t, t0, L.length, wi, cur.id), end = BO.done(t, t0);
      BO.draw(cv, L, rot, end ? wi : -1);
      const cd = $('#bo-cd'); if (cd) cd.textContent = Math.max(0, Math.ceil((t0 - t) / 1000));
      if (t >= t0 && !BO.done(t - 50, t0) && $('.bo-count') && !$('.bo-count').dataset.spin) { $('.bo-count').dataset.spin = 1; $('.bo-count').textContent = '🎡 girando…'; }
      if (end && !fin) { fin = true; paintEnd(); return; }
      anim = requestAnimationFrame(step);
    };
    step();
  } else BO.draw(cv, L, 0, -1);
}
function paintEnd() {
  const ov = $('#bo-ov'); if (!ov || !cur) return;
  ov.querySelector('.bo-box__in').innerHTML = body();
  const L = list(), wi = L.findIndex(c => c.user_id === cur.winner);
  BO.draw($('#bo-wheel'), L, BO.finalAngle(L.length, wi, cur.id), wi);
  confetti(cur.winner === me() ? 260 : 90);
  if (cur.winner === me()) say(`🏆 Você ganhou o bolão! ${brl(cur.pote)} caem na sua carteira em instantes.`);
}
export function open() {
  let ov = $('#bo-ov');
  if (!ov) { ov = document.createElement('div'); ov.id = 'bo-ov'; ov.className = 'bo-ov'; ov.innerHTML = '<div class="glass bo-box"><button class="bo-x" type="button" data-bol="fechar" aria-label="fechar">×</button><div class="bo-box__in"></div></div>'; document.body.append(ov); }
  paint();
}
document.addEventListener('click', async e => {
  const b = e.target.closest("[data-bol], #bolao-chip"); if (!b) return;
  if (b.id === 'bolao-chip') return open();
  if (b.dataset.bol === 'fechar' || (e.target.id === 'bo-ov')) { cancelAnimationFrame(anim); $('#bo-ov')?.remove(); return; }
  if (b.dataset.bol === 'entrar') {
    const s = G.S, B = cur; if (!B || B.status !== 'aberto' || busy) return;
    if (Auth.HIDDEN.on) return say('Conta de teste: o bolão é com dinheiro de jogadores de verdade e fica de fora.', true);
    if (s.money < B.cota) return say(`Você precisa de ${brl(B.cota)} na carteira para entrar no bolão.`, true);
    busy = true; paint();
    try {
      await Auth.push();   // o servidor confere o dinheiro do save na nuvem
      const { data, error } = await Auth.sbClient().rpc('bolao_entrar', { p_id: B.id, p_name: profileOf().name });
      if (!error && data === 'ok') { s.money -= B.cota; note(`Bolão 21: cota do bolão "${B.titulo}"`, -B.cota); save(); Auth.push().catch(() => {}); say(`🎟️ Você entrou no bolão "${B.titulo}". Boa sorte!`); }
      else say(data === 'money' ? 'O banco não encontrou esse dinheiro na sua conta. Espere o jogo salvar e tente de novo.' : data === 'ja' ? 'Você já está nesse bolão.' : data === 'fechado' ? 'Esse bolão já fechou.' : 'Não deu para entrar agora. Tente de novo.', true);
    } finally { busy = false; await poll(); paint(); }
  }
});
document.addEventListener('click', e => { if (e.target.id === 'bo-ov') { cancelAnimationFrame(anim); e.target.remove(); } });
