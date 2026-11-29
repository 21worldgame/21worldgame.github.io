// Laboratório clandestino: vitrine na loja (empresas), painel do dono na aba negócios, mini-jogo da síntese e a batida da PF.
// O dono é único e anônimo: o servidor só responde 'free' | 'mine' | 'taken' (supabase/laboratorio.sql).
import * as LB from './lab.js';
import * as Auth from './auth.js';
import * as NG from './negocios.js';
import { bizTile, addInfo } from './mina-ui.js';
import { copSVG } from './prisao.js';
import { G, $, esc, brl, int, say, save, note, confetti, every } from './store.js';

let st = { loaded: false, ok: false, v: null };
export async function refresh() {
  const sb = Auth.sbClient(); if (!sb || !Auth.account()) { st = { loaded: true, ok: false, v: 'login' }; return st; }
  try { const { data, error } = await sb.rpc('lab_status'); st = error ? { loaded: true, ok: false, v: null } : { loaded: true, ok: true, v: data }; }
  catch { st = { loaded: true, ok: false, v: null }; }
  // o laboratório saiu do seu nome (admin, outro aparelho passou o ponto): o save acompanha
  if (st.ok && st.v !== 'mine' && G.S?.lab) { const v = LB.sell(G.S); note('laboratório saiu do seu nome: ponto repassado', 0); save(); say(`O laboratório não está mais com você. ${brl(v)} ficaram como dinheiro sujo para lavar.`, true); G.render?.(); }
  return st;
}
every(300000, refresh); setTimeout(refresh, 3500);
const mine = () => st.ok && st.v === 'mine' && G.S?.lab;
const nBiz = s => LB.bizCount(s, NG.CAT_KEYS);   // empresas de fachada: bancos, provedores, mercados e os outros ramos
export const fachadas = nBiz;
const pct = v => `${String(Math.round(v * 1000) / 10).replace('.', ',')}%`;
const gChip = g => `<span class="lab-g" style="--g:${LB.GRADES[g].color}">${esc(LB.GRADES[g].name)}</span>`;
const heatBar = h => { const z = LB.heatZone(h); return `<div class="lab-heat" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(h)}" aria-label="calor da polícia"><i style="width:${100 - Math.min(100, h)}%"></i><span>calor ${Math.round(h)} · ${z.k}</span></div>`; };

// ---------- vitrine: explica tudo para qualquer jogador ----------
const gradeTable = () => `<table class="mina-dre lab-t"><thead><tr><td>pureza</td><td>no plantio</td><td>atravessador paga</td></tr></thead>
  ${LB.ORDER.map(g => { const G2 = LB.GRADES[g]; return `<tr><td>${gChip(g)} <small class="muted">${g === 'f_ouro' ? '95% ou mais' : g === 'f_prata' ? '85% a 94,9%' : 'abaixo de 85%'}</small></td><td>−${Math.round(G2.cut * 100)}% nos insumos · ${brl(LB.DOSE * G2.cut)} por galão</td><td>${brl(G2.street)} / galão</td></tr>`; }).join('')}</table>`;
const levelTable = () => `<table class="mina-dre lab-t"><thead><tr><td>instalação</td><td>galões/mês</td><td>custo fixo/mês</td><td>calor</td><td>preço</td></tr></thead>
  ${LB.LEVELS.slice(1).map((L, i) => `<tr><td><b>${i + 1}. ${esc(L.name)}</b><br><small class="muted">${esc(L.desc)}</small></td><td>${int(L.cap)}</td><td>${brl(L.fixed)}</td><td>${L.heat === 1 ? 'normal' : `−${Math.round((1 - L.heat) * 100)}%`}${L.bonus ? ` · +${L.bonus}% pureza` : ''}</td><td>${L.price ? brl(L.price) : 'vem na compra'}</td></tr>`).join('')}</table>`;
const how = () => `
  <details class="lab-how" open><summary>🧪 O que é a Fórmula</summary>
    <p>Defensivo agrícola sem registro, feito no laboratório com princípio ativo que entra pela fronteira. Faz o mesmo serviço do defensivo de loja por uma fração do preço, por isso as fazendas pagam bem e não perguntam a origem. Sai em três purezas: quanto mais pura, mais barateia o plantio e mais o atravessador paga.</p>
    ${gradeTable()}</details>
  <details class="lab-how"><summary>🌱 Para quem planta (qualquer jogador)</summary>
    <ol><li>Compre galões de quem tem: <b>negociar</b> com o jogador (inventário) ou pela vitrine de anúncios dele. A Fórmula não tem nota fiscal: a loja não compra nem vende.</li>
      <li>Os galões ficam no seu estoque de Fórmula (fora do armazém de grãos, não ocupam galpão).</li>
      <li>No próximo plantio eles entram sozinhos: <b>cada galão cobre ${brl(LB.DOSE)} do custo</b> da lavoura e tira 6% a 18% desse pedaço, a mais pura primeiro. A terra mostra antes quanto vai economizar, e dá para desligar.</li>
      <li>Exemplo: 300 ha de soja custam uns ${brl(6300 * 300)}. Com ${int(Math.ceil(6300 * 300 / LB.DOSE))} galões de Fórmula Ouro, o plantio sai ${brl(6300 * 300 * 0.18)} mais barato.</li></ol></details>
  <details class="lab-how"><summary>⚗️ Para o dono: produzir</summary>
    <ol><li><b>Síntese:</b> um mini-jogo de três etapas (temperatura do reator, dosagem do princípio ativo e ponto de emulsão). Quanto mais perto do alvo, maior a pureza dos próximos lotes. Pode refazer a cada ${LB.COOK_GAP / 60000} minutos; o reator perde 0,3% de calibragem por mês.</li>
      <li><b>Produção:</b> todo fechamento do mês o laboratório enche galões na pureza calibrada, conforme a instalação.</li>
      ${levelTable()}
      <li><b>Ritmo:</b> discreto (metade dos galões, 30% do calor), normal ou turbo (+30% de galões, o dobro do calor).</li>
      <li><b>Vigilância:</b> ${LB.GUARD.map(g => `${g.label} (${g.cost ? `${brl(g.cost)}/mês` : 'grátis'}, esfria ${g.cool} por mês)`).join('; ')}.</li>
      <li>Cada galão gasta ${brl(LB.REAGENT)} em princípio ativo, solvente e embalagem. Os custos saem primeiro do dinheiro sujo.</li></ol></details>
  <details class="lab-how"><summary>💵 Vender e lavar o dinheiro</summary>
    <ol><li><b>Para jogadores:</b> negociação normal, pagamento em dinheiro limpo. É o melhor preço (a Fórmula vale até ${brl(LB.DOSE * 0.18)} o galão para quem planta).</li>
      <li><b>Para o atravessador:</b> leva qualquer quantidade na hora, mas paga em <b>dinheiro sujo</b> e baixa o preço quando você despeja muito galão de uma vez (o mercado se recupera 30% por mês). Cada R$ 1 mi vendido esquenta ${LB.STREET_HEAT} de calor.</li>
      <li><b>Lavagem:</b> o dinheiro sujo não aparece no patrimônio nem pode ser gasto. Todo mês as empresas de fachada passam até ${brl(LB.WASH.base)} + ${brl(LB.WASH.perBiz)} por empresa que você tem (banco, provedor, mercado…), no máximo ${brl(LB.WASH.max)}, para a carteira, como "receita extra das empresas". O doleiro fica com ${Math.round(LB.WASH.fee * 100)}%.</li></ol></details>
  <details class="lab-how"><summary>🚨 Calor e batida da Polícia Federal</summary>
    <ol><li>O calor (0 a 100) sobe com galões produzidos, venda ao atravessador e lavagem, e esfria um pouco todo mês com a vigilância.</li>
      <li>Abaixo de ${LB.RAID_AT} nada acontece. A partir de ${LB.RAID_AT} a PF pode bater em qualquer fechamento: ${pct(LB.raidChance(80))} por mês em 80, ${pct(LB.raidChance(90))} em 90, ${pct(LB.raidChance(100))} em 100.</li>
      <li>Na batida a PF leva <b>todos os galões e todo o dinheiro sujo</b>, cobra ${Math.round(LB.FINE * 100)}% do que você investiu em advogados e fiança, o laboratório desce um nível e fica <b>lacrado por ${LB.SEAL / 36e5} horas</b>. A notícia sai na TV 21 sem o seu nome.</li></ol></details>
  <details class="lab-how"><summary>🕶️ Sigilo</summary>
    <p>Só existe um laboratório no jogo. Ninguém sabe quem é o dono: a vitrine diz só se está à venda, e a compra, a produção, as vendas e as trocas com Fórmula nunca viram notícia nem aparecem no perfil público. O laboratório não entra no patrimônio (não existe no papel). Passar o ponto devolve ${Math.round(LB.RESALE * 100)}% do investido, em dinheiro sujo.</p></details>`;

const status = () => !st.loaded ? 'procurando o contato…' : !st.ok ? (st.v === 'login' ? 'entre com uma conta para ver' : 'o contato não atende agora, tente mais tarde')
  : st.v === 'mine' ? '<b class="good">é seu</b>' : st.v === 'taken' ? '<b class="bad">o ponto já tem dono</b> <small class="muted">(ninguém sabe quem)</small>' : '<b class="good">ponto livre: à venda</b>';
export const shopCard = () => bizTile({ id: 'lab', img: 'linear-gradient(135deg, #4d7c0f, #0d1a0b)', icon: '⚗️', color: '#84cc16', badge: 'único · dono anônimo', title: 'Laboratório Clandestino',
  short: 'Faz a Fórmula, que barateia o plantio. Pode vender no dinheiro sujo, com a Polícia Federal atrás.', status: status(), price: brl(LB.PRICE), own: !!mine(), sold: st.ok && st.v === 'taken' });
addInfo('lab', () => ({ title: '⚗️ Laboratório Clandestino', body: `<p class="lab-lead">Um barracão no fundo de um sítio, um professor de química sem emprego e uma fórmula de defensivo melhor que a das multinacionais. As lavouras do 21 World pagam caro pela Fórmula e ninguém pergunta de onde ela vem. A Polícia Federal pergunta.</p>
    ${how()}
    <p class="small">${status()}</p><p class="price">${brl(LB.PRICE)}</p>
    ${st.ok && st.v === 'free' ? `<button class="btn btn--gold" data-lab="buy">comprar o ponto</button>` : st.v === 'login' ? '<p class="small bad">Entre com uma conta para comprar.</p>' : ''}
    ${G.S?.lab && mine() ? '<p class="small">Administre na aba <b>negócios</b>.</p>' : ''}` }));

// ---------- painel do dono ----------
export function ownCard() {
  const s = G.S; if (!mine()) return (s?.sujo > 0 ? `<article class="glass biz-own lab-own"><div class="biz-own__b"><h4>💵 dinheiro sujo para lavar: ${brl(s.sujo)}</h4><p class="small muted">As empresas de fachada passam até ${brl(LB.washCap(s, nBiz(s)))} por mês para a carteira (o doleiro fica com ${Math.round(LB.WASH.fee * 100)}%).</p></div></article>` : '');
  const L = s.lab, lv = LB.LEVELS[L.lvl], nx = LB.LEVELS[L.lvl + 1], sealed = LB.sealed(s), now = Date.now();
  const g = LB.gradeOf(L.pur), out = LB.output(s), fixed = LB.fixedCost(s), wcap = LB.washCap(s, nBiz(s));
  const cookLeft = Math.max(0, LB.COOK_GAP - (now - (L.cookAt || 0)));
  const est = L.pur ? out * LB.streetPrice(s, g) : 0, cost = fixed + (L.pur ? out * LB.REAGENT : 0);
  const pace = Object.entries(LB.PACE).map(([k, p]) => `<button class="btn btn--sm ${L.pace === k ? 'btn--gold' : 'btn--glass'}" data-lab="pace" data-v="${k}" title="${esc(p.desc)}">${esc(p.label)}</button>`).join('');
  const guard = LB.GUARD.map((x, i) => `<button class="btn btn--sm ${(L.guard || 0) === i ? 'btn--gold' : 'btn--glass'}" data-lab="guard" data-v="${i}">${esc(x.label)}${x.cost ? ` · ${brl(x.cost)}` : ''}</button>`).join('');
  const stock = LB.ORDER.map(k => { const q = s.formula?.[k] || 0, p = LB.streetPrice(s, k);
    return `<div class="lab-stock"><div>${gChip(k)}<b>${int(q)} galões</b><small class="muted">atravessador: ${brl(p)}/galão · total ${brl(q * p)}</small></div>
      ${q ? `<div class="row"><input class="input input--sm" type="number" min="1" max="${q}" value="${q}" id="lab-q-${k}" aria-label="galões para vender"><button class="btn btn--glass btn--sm" data-lab="street" data-g="${k}"${sealed ? ' disabled' : ''}>vender ao atravessador</button></div>` : ''}</div>`; }).join('');
  return `<article class="glass biz-own lab-own"><div class="lab-photo lab-photo--sm" aria-hidden="true"><span>⚗️</span><i>F</i></div><div class="biz-own__b">
    <h4>Laboratório Clandestino <small class="muted">${esc(lv.name)} · nível ${L.lvl} de 3</small></h4>
    ${sealed ? `<p class="lab-seal">🚨 LACRADO PELA POLÍCIA FEDERAL até ${new Date(L.sealedUntil).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. Nada produz, nada vende.</p>` : ''}
    <div class="biz-kpis"><span><small>pureza calibrada</small><b>${L.pur ? `${String(L.pur).replace('.', ',')}% ${gChip(g)}` : '<span class="bad">sem síntese</span>'}</b></span>
      <span><small>produção por mês</small><b>${L.pur ? `${int(out)} galões` : '—'}</b></span><span><small>custo fixo do mês</small><b class="bad">${brl(fixed)}</b></span>
      <span><small>dinheiro sujo</small><b class="lab-warn">${brl(s.sujo || 0)}</b></span><span><small>lavagem por mês</small><b>${brl(wcap)}</b><small>${nBiz(s)} empresa(s) de fachada</small></span>
      <span><small>já produziu</small><b>${int(L.made)} galões</b></span><span><small>batidas sofridas</small><b>${L.raids}</b></span></div>
    <h5 class="mina-h">calor da Polícia Federal</h5>${heatBar(L.heat)}
    <p class="small muted">${L.heat >= LB.RAID_AT ? `<b class="bad">Risco de batida: ${pct(LB.raidChance(L.heat))} por mês.</b> Baixe o ritmo, aumente a vigilância ou pare de vender ao atravessador.` : `Seguro por enquanto. A partir de ${LB.RAID_AT} a PF pode bater.`}</p>
    <div class="lab-ops">
      <div><h5 class="mina-h">⚗️ síntese</h5><p class="small muted">Calibra a pureza dos próximos lotes.</p>
        <button class="btn btn--gold btn--sm" data-lab="cook"${sealed || cookLeft ? ' disabled' : ''}>${cookLeft ? `reator esfriando (${Math.ceil(cookLeft / 60000)} min)` : 'fazer síntese'}</button></div>
      <div><h5 class="mina-h">🚚 ritmo</h5><div class="row">${pace}</div></div>
      <div><h5 class="mina-h">👀 vigilância</h5><div class="row lab-wrap">${guard}</div></div></div>
    <h5 class="mina-h">estoque de Fórmula</h5>${stock}
    <table class="mina-dre"><caption class="small muted">estimativa do próximo mês (vendendo tudo ao atravessador)</caption>
      <tr><td>${int(out)} galões de ${LB.GRADES[g].name}</td><td class="good">+${brl(est)}</td></tr><tr><td>custo fixo e vigilância</td><td class="bad">−${brl(fixed)}</td></tr>
      <tr><td>princípio ativo, solvente e galões</td><td class="bad">−${brl(L.pur ? out * LB.REAGENT : 0)}</td></tr><tr class="is-tot"><td><b>resultado em dinheiro sujo</b></td><td class="${est - cost >= 0 ? 'good' : 'bad'}"><b>${brl(est - cost)}</b></td></tr></table>
    <div class="row lab-wrap">${nx ? `<button class="btn btn--gold btn--sm" data-lab="up"${sealed ? ' disabled' : ''}>reformar: ${esc(nx.name)} (${brl(nx.price)})</button>` : ''}
      <button class="btn btn--glass btn--sm" data-lab="sell">passar o ponto (${brl(Math.round(L.invested * LB.RESALE))} sujo)</button><button class="btn btn--glass btn--sm" data-info="lab">como funciona</button></div>
  </div></article>`;
}

// ---------- na terra: quanto a Fórmula do estoque vai tirar do plantio ----------
export function plantHint(s) {
  const n = LB.galoes(s); if (!n) return '';
  const parts = LB.ORDER.filter(g => s.formula?.[g] > 0).map(g => `${int(s.formula[g])} ${LB.GRADES[g].name.replace('Fórmula ', '')}`).join(' · ');
  return `<label class="check small lab-use" title="Cada galão cobre ${brl(LB.DOSE)} do custo do plantio e tira de 6% a 18% desse pedaço"><input type="checkbox" data-lab="use"${s.formulaOff ? '' : ' checked'}> 🧪 usar Fórmula (${parts})</label>`;
}

// ---------- mini-jogo da síntese ----------
const STAGES = [
  { t: 'Temperatura do reator', u: '°C', lo: 40, hi: 140, w: 22, sp: 1.3 },
  { t: 'Dosagem do princípio ativo', u: 'g/L', lo: 0, hi: 400, w: 16, sp: 1.7 },
  { t: 'Ponto de emulsão', u: 's', lo: 0, hi: 90, w: 11, sp: 2.2 },
];
function cookOpen() {
  let d = $('#dlg-lab'); if (!d) { d = document.createElement('dialog'); d.id = 'dlg-lab'; d.className = 'dlg lab-dlg'; d.setAttribute('aria-labelledby', 'lab-dlg-t'); document.body.append(d); }
  const scores = []; let i = 0, raf = 0, pos = 0, t0 = 0, zone = 0;
  const stage = () => {
    const S2 = STAGES[i]; zone = 10 + Math.random() * (80 - S2.w); t0 = performance.now();
    d.innerHTML = `<h2 id="lab-dlg-t">⚗️ Síntese · etapa ${i + 1} de 3</h2><p class="lab-dlg__s">${S2.t}</p>
      <div class="lab-bar"><i class="lab-bar__z" style="left:${zone}%;width:${S2.w}%"></i><i class="lab-bar__n"></i></div><p class="lab-read" aria-live="off">—</p>
      <p class="small muted">Trave o ponteiro dentro da faixa verde. Centro da faixa = pureza máxima. Botão ou barra de espaço.</p>
      <div class="row"><button class="btn btn--gold" data-cook="lock" autofocus>travar</button><button class="btn btn--glass" data-cook="close">desistir</button></div>`;
    const n = d.querySelector('.lab-bar__n'), rd = d.querySelector('.lab-read');
    const loop = t => { pos = (Math.sin((t - t0) / 1000 * S2.sp * Math.PI) + 1) / 2 * 100; n.style.left = `${pos}%`; rd.textContent = `${Math.round(S2.lo + (S2.hi - S2.lo) * pos / 100)} ${S2.u}`; raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
  };
  const lock = () => {
    cancelAnimationFrame(raf); const S2 = STAGES[i], half = S2.w / 2, dd = Math.abs(pos - (zone + half));
    scores.push(dd <= half ? 1 - 0.4 * dd / half : Math.max(0, 0.6 - (dd - half) / 25));
    if (++i < STAGES.length) return stage();
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length, r = LB.cook(G.S, avg);
    if (r.err) { d.close(); return say(r.err[0].toUpperCase() + r.err.slice(1), true); }
    save(); if (r.grade === 'f_ouro') confetti(80);
    d.innerHTML = `<h2 id="lab-dlg-t">Lote calibrado</h2><p class="lab-pur">${String(r.pur).replace('.', ',')}%</p><p>${gChip(r.grade)}</p>
      <p class="small muted">${scores.map((x, k) => `${STAGES[k].t}: ${Math.round(x * 100)}%`).join(' · ')}</p><p class="small">Os próximos lotes saem nessa pureza.</p>
      <div class="row"><button class="btn btn--gold" data-cook="close">fechar</button></div>`;
    G.render?.();
  };
  d.onclick = e => { const b = e.target.closest('[data-cook]'); if (!b) return; if (b.dataset.cook === 'lock') lock(); else { cancelAnimationFrame(raf); d.close(); } };
  d.onkeydown = e => { if (e.code === 'Space' && d.querySelector('[data-cook="lock"]')) { e.preventDefault(); lock(); } };
  d.onclose = () => cancelAnimationFrame(raf);
  stage(); d.showModal();
}

// ---------- batida: cena da PF + notícia anônima na TV 21 ----------
const PLACES = ['no interior de Goiás', 'no norte do Paraná', 'no oeste da Bahia', 'no sul de Minas', 'no Mato Grosso do Sul', 'no interior de São Paulo', 'no Triângulo Mineiro', 'no norte do Mato Grosso'];
export function checkRaid() {
  const L = G.S?.lab, r = L?.lastRaid; if (!r || r.at <= (L.raidSeen || 0)) return;
  L.raidSeen = r.at; save();
  const where = PLACES[Math.floor(Math.random() * PLACES.length)];
  if (Date.now() - r.at < 10 * 60000) G.labNews?.(`fechou um laboratório de defensivo pirata ${where}; dono não identificado`);   // a notícia tem no máximo 90 letras (news.accept)
  let d = $('#dlg-lab-raid'); if (!d) { d = document.createElement('dialog'); d.id = 'dlg-lab-raid'; d.className = 'dlg dlg--pf'; d.setAttribute('aria-labelledby', 'lab-raid-t'); document.body.append(d); }
  d.innerHTML = `<div class="pf-top"><span>🚨 POLÍCIA FEDERAL</span><span class="pf-top__live">OPERAÇÃO GALÃO VAZIO</span></div>
    <div class="pf-stage"><div class="pf-cop">${copSVG()}</div><div class="pf-say"><h2 id="lab-raid-t">O LABORATÓRIO CAIU.</h2><p>Os agentes entraram de madrugada ${esc(where)}. O seu nome ficou de fora do inquérito, por enquanto.</p></div></div>
    <div class="pf-body"><ul class="pz-list"><li>${int(r.gal)} galões de Fórmula apreendidos</li><li>${brl(r.dirty)} em dinheiro sujo apreendidos</li><li>${brl(r.fine)} em advogados e fiança</li><li>laboratório rebaixado para ${esc(LB.LEVELS[L.lvl].name)} e lacrado por ${LB.SEAL / 36e5} horas</li></ul>
      <p class="small muted">Dica: com o calor acima de ${LB.RAID_AT}, use o ritmo discreto e mais vigilância antes de voltar a vender ao atravessador.</p>
      <div class="row"><button class="btn btn--gold" data-raid-ok>entendi</button></div></div>`;
  d.onclick = e => { if (e.target.closest('[data-raid-ok]')) d.close(); };
  d.showModal();
}

// ---------- ações ----------
document.addEventListener('change', e => { if (e.target.matches?.('[data-lab="use"]')) { G.S.formulaOff = !e.target.checked; save(); G.render?.(); } });
document.addEventListener('click', async e => {
  const b = e.target.closest('button[data-lab]'); if (!b) return;
  const s = G.S, a = b.dataset.lab, sb = Auth.sbClient();
  if (a === 'buy') {
    $('#dlg-uniq')?.close();
    if (s.money < LB.PRICE) return say(`Você precisa de ${brl(LB.PRICE)} para comprar o ponto.`, true);
    if (!confirm(`Comprar o Laboratório Clandestino por ${brl(LB.PRICE)}?\n\nVocê recebe o ${LB.LEVELS[1].name} (${LB.LEVELS[1].cap} galões por mês). Ninguém vai saber que é seu, mas a Polícia Federal vai procurar. Leia "como funciona" antes.`)) return;
    b.disabled = true; await Auth.push();
    const { data, error } = await sb.rpc('claim_lab');
    if (error || data !== 'ok') { b.disabled = false; await refresh(); G.render?.(); return say(data === 'taken' ? 'Alguém pegou o ponto antes de você.' : data === 'money' ? 'O dinheiro não apareceu na sua conta da nuvem. Espere o jogo salvar e tente de novo.' : 'O contato não atendeu. Tente de novo.', true); }
    const err = LB.buy(s); if (err) { await sb.rpc('release_lab'); return say(err[0].toUpperCase() + err.slice(1), true); }
    note('compra do laboratório', -LB.PRICE); say('O ponto é seu. Faça a primeira síntese na aba negócios para o laboratório começar a produzir.');
    await refresh(); save(); G.render?.(); return;
  }
  if (!s.lab && a !== 'sell') return;
  if (a === 'cook') return cookOpen();
  if (a === 'pace') { LB.setPace(s, b.dataset.v); save(); return G.render?.(); }
  if (a === 'guard') { LB.setGuard(s, Number(b.dataset.v)); save(); return G.render?.(); }
  if (a === 'up') { const nx = LB.LEVELS[s.lab.lvl + 1]; if (!nx || !confirm(`Reformar para ${nx.name} por ${brl(nx.price)}?\n${nx.desc}`)) return; const err = LB.upgrade(s); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note(`laboratório: reforma para ${nx.name}`, -nx.price); confetti(60); save(); return G.render?.(); }
  if (a === 'street') {
    const g = b.dataset.g, q = Number($(`#lab-q-${g}`)?.value) || 0, r = LB.sellStreet(s, g, q);
    if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
    note(`laboratório: ${int(q)} galões de ${LB.GRADES[g].name} ao atravessador (${brl(r.value)} em dinheiro sujo)`, 0); say(`O atravessador levou ${int(q)} galões e pagou ${brl(r.value)} em dinheiro sujo.`); save(); return G.render?.();
  }
  if (a === 'sell') {
    if (!s.lab || !confirm(`Passar o ponto? Você recebe ${brl(Math.round(s.lab.invested * LB.RESALE))} em dinheiro sujo (lavado aos poucos) e o laboratório volta a ficar livre para qualquer um.`)) return;
    const { data } = await sb.rpc('release_lab'); if (data !== 'ok' && data !== 'not-owner') return say('O contato não atendeu. Tente de novo.', true);
    const v = LB.sell(s); note('laboratório: ponto repassado', 0); say(`Ponto repassado. ${brl(v)} em dinheiro sujo vão sendo lavados pelas suas empresas.`); await refresh(); save(); G.render?.();
  }
});
