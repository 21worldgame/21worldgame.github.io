// Falência e Bolsa Família 21: conta NOVA (criada depois de FROM) que ficou no negativo pode decretar falência uma vez na vida.
// O Tribunal zera o caixa negativo e o Bolsa Família 21 paga R$ 5 mil + 100 fichas na hora e R$ 10 mil no mês seguinte do mundo.
// Faliu de novo: não tem segunda chance. Incentivo para continuar na mesma conta em vez de criar outra.
import * as Auth from './auth.js';
import { abroad } from './emigra.js';
import { G, brl, esc, say, note, save, confetti } from './store.js';

export const FROM = Date.UTC(2026, 11, 9, 4, 30);   // contas criadas a partir daqui
export const P1 = 5000, CHIPS = 100, P2 = 10000, MAX_DEBT = 1e6;   // dívida maior que isso não cabe na falência (a trava do servidor recusaria o salto)

// ---------- regras (puras) ----------
export const newAccount = acc => !!acc?.created && Date.parse(acc.created) >= FROM;
export const can = (s, acc) => newAccount(acc) && !abroad(s) && !s.falencia && s.money < 0 && s.money >= -MAX_DEBT;
export function decree(s) {
  if (s.falencia || !(s.money < 0)) return 'não há falência para decretar.';
  const debt = -s.money;
  s.money = P1; s.chips = (s.chips || 0) + CHIPS; s.falencia = { at: s.month || 1, debt, p2: false };
  return { debt };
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
  const d = dlg(); if (d.open) return;
  d.innerHTML = `<div class="fal__doc">
    <p class="fal__seal">⚖️ TRIBUNAL DE JUSTIÇA DO 21 WORLD · VARA DE FALÊNCIAS</p>
    <h2 id="fal-t">Seu caixa está no vermelho: <span class="bad">−${esc(brl(-s.money))}</span></h2>
    <p>As contas do mês passaram do que você tinha. Você pode <b>decretar falência</b>: o tribunal perdoa o saldo negativo do caixa e você entra no <b>Bolsa Família 21</b> para recomeçar na mesma conta, com tudo o que conquistou (nível, terras, bens e coleções).</p>
    <ul class="fal__list">
      <li><span>🧾</span><b>agora</b><small>dívida do caixa zerada + <b>${esc(brl(P1))}</b> e <b>${CHIPS} fichas</b></small></li>
      <li><span>📅</span><b>no próximo mês do mundo</b><small>2ª parcela de <b>${esc(brl(P2))}</b> na conta</small></li>
      <li><span>⚠️</span><b>uma vez só</b><small>se quebrar de novo, não tem outro socorro</small></li>
    </ul>
    <div class="fal__acts"><button class="btn btn--glass" type="button" data-fal="no">agora não</button><button class="btn btn--gold" type="button" data-fal="yes">✍️ decretar falência e receber o Bolsa Família</button></div>
  </div>`;
  d.showModal();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-fal]'); if (!b) return;
  const d = dlg();
  if (b.dataset.fal === 'no') { snooze = Date.now() + 10 * 60e3; d.close(); return; }
  const s = G.S; if (!can(s, Auth.account())) { d.close(); return; }
  const r = decree(s); if (typeof r === 'string') { d.close(); return say(r, true); }
  note(`Tribunal do 21 World: falência decretada, saldo negativo de ${brl(r.debt)} perdoado`, 0);
  note('Bolsa Família 21: 1ª parcela (+ 100 fichas)', P1);
  d.close(); confetti(80); save(); G.render?.();
  say(`🤝 Falência decretada. O Bolsa Família 21 depositou ${brl(P1)} e ${CHIPS} fichas. A 2ª parcela, de ${brl(P2)}, cai no próximo mês do mundo. Recomece com calma!`);
});
