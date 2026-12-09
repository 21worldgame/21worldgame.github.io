// Falência e Bolsa Família 21: conta NOVA (criada depois de FROM) que ficou no negativo pode decretar falência uma vez na vida.
// Todos os bens vão a leilão para os credores (terras, gado, carros, empresas, cartas, estoque, fichas) e as dívidas somem:
// fica só o personagem, o nível, troféus e conquistas. O Bolsa Família 21 paga R$ 5 mil + 100 fichas na hora e R$ 10 mil no mês seguinte.
// Faliu de novo: não tem segunda chance. Incentivo para continuar na mesma conta em vez de criar outra.
import * as Auth from './auth.js';
import { abroad } from './emigra.js';
import { G, brl, esc, say, note, save, confetti, blankState, adopt, profileOf } from './store.js';
import { netWorth } from './logic.js';

export const FROM = Date.UTC(2026, 11, 9, 4, 30);   // contas criadas a partir daqui
export const P1 = 5000, CHIPS = 100, P2 = 10000, MAX_DEBT = 1e6;   // patrimônio abaixo de −R$ 1 mi não cabe na falência (a trava do servidor recusaria o salto)
// o que sobrevive à falência: a pessoa, não os bens
const KEEP = ['adminRestoreAt', 'playMs', 'passou', 'avatar', 'acct', 'pioneer', 'vipUntil', 'trophies', 'ach', 'amigos', 'blocked', 'stats', 'daily', 'gIds', 'pixOut', 'proGot', 'level', 'xp', 'counts', 'log', 'month'];

// ---------- regras (puras) ----------
export const newAccount = acc => !!acc?.created && Date.parse(acc.created) >= FROM;
export const can = (s, acc) => newAccount(acc) && !abroad(s) && !s.falencia && s.money < 0 && netWorth(s) >= -MAX_DEBT;
// fresh: um save em branco (store.blankState). Devolve o save novo, já com a 1ª parcela
export function decree(s, fresh, now = Date.now()) {
  if (s.falencia || !(s.money < 0)) return 'não há falência para decretar.';
  const n = fresh, debt = -s.money, worth = Math.round(netWorth(s));
  for (const k of KEEP) if (s[k] !== undefined) n[k] = structuredClone(s[k]);
  n.money = P1; n.chips = CHIPS; n.resetAt = now;
  n.falencia = { at: s.month || 1, debt, worth, p2: false, when: now };
  return n;
}
// fechamento do mês: a 2ª parcela cai no mês seguinte ao da falência
export function monthly(s) {
  const f = s.falencia; if (!f || f.p2 || (s.month || 1) <= f.at) return [];
  f.p2 = true; s.money += P2;
  return [{ txt: 'Bolsa Família 21: 2ª e última parcela depositada', val: P2, say: true }];
}

// ---------- tela ----------
let snooze = 0, told = false;
function dlg() {
  let d = document.getElementById('dlg-falencia');
  if (!d) { d = document.createElement('dialog'); d.id = 'dlg-falencia'; d.className = 'dlg fal'; d.setAttribute('aria-labelledby', 'fal-t'); document.body.append(d); }
  return d;
}
export function check() {
  const s = G.S, acc = Auth.account(); if (!s || !acc) return;
  if (s.falencia?.p2 && s.money < 0 && newAccount(acc) && !told) {   // faliu de novo
    told = true; say('⚖️ O Bolsa Família 21 só socorre uma vez. Venda bens ou faça empréstimo no banco para sair do vermelho.', true); return;
  }
  if (!can(s, acc) || Date.now() < snooze) return;
  const goods = Math.max(0, Math.round(netWorth(s) - s.money));
  const d = dlg(); if (d.open) return;
  d.innerHTML = `<div class="fal__doc">
    <p class="fal__seal">⚖️ TRIBUNAL DE JUSTIÇA DO 21 WORLD · VARA DE FALÊNCIAS</p>
    <h2 id="fal-t">Seu caixa está no vermelho: <span class="bad">−${esc(brl(-s.money))}</span></h2>
    <p>As contas do mês passaram do que você tinha. Você pode <b>decretar falência</b> e recomeçar na mesma conta com o <b>Bolsa Família 21</b>. Mas falência é falência: <b>tudo o que você tem vai a leilão para pagar os credores</b>.</p>
    <ul class="fal__list">
      <li class="is-loss"><span>🔨</span><b>você perde todos os bens${goods ? ` (${esc(brl(goods))})` : ''}</b><small>terras, gado, carros, empresas, cartas, estoque e fichas vão a leilão. As dívidas e os empréstimos somem junto</small></li>
      <li><span>🙂</span><b>fica com você</b><small>o personagem, o nível, os troféus e as conquistas</small></li>
      <li><span>🧾</span><b>agora</b><small>Bolsa Família 21: <b>${esc(brl(P1))}</b> e <b>${CHIPS} fichas</b></small></li>
      <li><span>📅</span><b>no próximo mês do mundo</b><small>2ª parcela de <b>${esc(brl(P2))}</b> na conta</small></li>
      <li><span>⚠️</span><b>uma vez só</b><small>se quebrar de novo, não tem outro socorro</small></li>
    </ul>
    <div class="fal__acts"><button class="btn btn--glass" type="button" data-fal="no">agora não</button><button class="btn btn--gold" type="button" data-fal="yes">✍️ decretar falência e receber o Bolsa Família</button></div>
  </div>`;
  d.showModal();
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-fal]'); if (!b) return;
  const d = dlg();
  if (b.dataset.fal === 'no') { snooze = Date.now() + 10 * 60e3; d.close(); return; }
  const s = G.S; if (!can(s, Auth.account())) { d.close(); return; }
  if (!confirm('Última confirmação: todos os seus bens vão a leilão e não voltam. Decretar falência?')) return;
  b.disabled = true;
  const sb = Auth.sbClient();   // as empresas e a mina voltam à venda para os outros jogadores (como na mudança para fora)
  for (const cat of Object.keys(s.biz || {})) for (const x of Array.isArray(s.biz[cat]) ? s.biz[cat] : []) if (x?.brand) { try { await sb?.rpc('release_company', { p_brand: x.brand }); } catch {} }
  if (s.mina) { try { await sb?.rpc('release_gold_mine'); } catch {} }
  const n = decree(s, blankState(profileOf().name)); if (typeof n === 'string') { d.close(); return say(n, true); }
  adopt(n);
  note(`Tribunal do 21 World: falência decretada. Bens leiloados para os credores, saldo negativo de ${brl(n.falencia.debt)} e dívidas encerrados`, 0);
  note('Bolsa Família 21: 1ª parcela (+ 100 fichas)', P1);
  d.close(); confetti(80); save(); try { await Auth.push(); } catch {} G.render?.();
  say(`🤝 Falência decretada. Os bens foram a leilão e as dívidas acabaram. O Bolsa Família 21 depositou ${brl(P1)} e ${CHIPS} fichas; a 2ª parcela, de ${brl(P2)}, cai no próximo mês do mundo. Recomece com calma!`);
});
