// Laboratório clandestino: vitrine na loja (empresas), painel do dono na aba negócios, mini-jogo da Cozinha (síntese) e a batida da PF.
// O dono é único e anônimo: o servidor só responde 'free' | 'mine' | 'taken' (supabase/laboratorio.sql).
import * as LB from './lab.js';
import * as Auth from './auth.js';
import * as NG from './negocios.js';
import { bizTile, addInfo } from './mina-ui.js';
import { copSVG } from './prisao.js';
import { G, $, esc, brl, int, say, save, note, confetti, every } from './store.js';

let st = { loaded: false, ok: false, v: null }, mk = { price: 0, stock: {} };   // mk: preço do ponto e estoque do mercado paralelo (servidor)
async function market() {
  try { const { data } = await Auth.sbClient().rpc('lab_street_stock'); if (data) mk = { price: Number(data.price) || 0, stock: data.stock || {} }; } catch {}
}
export async function refresh() {
  if (Auth.HIDDEN.on) { st = { loaded: true, ok: true, v: G.S?.lab ? 'mine' : 'free' }; await market(); return st; }   // conta de teste: o ponto é só do save dela
  const sb = Auth.sbClient(); if (!sb || !Auth.account()) { st = { loaded: true, ok: false, v: 'login' }; return st; }
  try { const { data, error } = await sb.rpc('lab_status'); st = error ? { loaded: true, ok: false, v: null } : { loaded: true, ok: true, v: data }; }
  catch { st = { loaded: true, ok: false, v: null }; }
  await market();
  // o laboratório saiu do seu nome (admin, outro aparelho passou o ponto): o save acompanha
  if (st.ok && st.v !== 'mine' && G.S?.lab) { const v = LB.sell(G.S); note('laboratório saiu do seu nome: ponto repassado', 0); save(); say(`O ponto não está mais com você. ${brl(v)} ficaram em grana quente, esperando a Lavanderia.`, true); G.render?.(); }
  return st;
}
every(300000, refresh); setTimeout(refresh, 3500);
const mine = () => st.ok && st.v === 'mine' && G.S?.lab;
const nBiz = s => LB.bizCount(s, NG.CAT_KEYS);   // empresas de fachada: bancos, provedores, mercados e os outros ramos
export const fachadas = nBiz;
const pct = v => `${String(Math.round(v * 1000) / 10).replace('.', ',')}%`;
const gChip = g => `<span class="lab-g" style="--g:${LB.GRADES[g].color}">${esc(LB.GRADES[g].name)}</span>`;
const heatBar = h => { const z = LB.heatZone(h); return `<div class="lab-heat" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(h)}" aria-label="radar da Polícia Federal"><i style="width:${100 - Math.min(100, h)}%"></i><span>radar ${Math.round(h)} · ${z.k}</span></div>`; };

// ---------- vitrine: explica tudo para qualquer jogador ----------
const pctOf = v => `${Math.round(v * 100)}%`;
const cuts = () => `${pctOf(LB.GRADES.f_bronze.cut)} a ${pctOf(LB.GRADES.f_ouro.cut)}`;
const x = v => String(v).replace('.', ',');
const gradeTable = () => `<table class="mina-dre lab-t"><thead><tr><td>pureza</td><td>quem planta economiza</td><td>o Atravessador paga</td></tr></thead>
  ${LB.ORDER.map(g => { const G2 = LB.GRADES[g]; return `<tr><td>${gChip(g)} <small class="muted">${g === 'f_ouro' ? '95% ou mais' : g === 'f_prata' ? '85% a 94,9%' : 'abaixo de 85%'}</small></td><td>${brl(LB.DOSE * G2.cut)} por galão</td><td>${brl(G2.street)} por galão</td></tr>`; }).join('')}</table>`;
const priceTxt = () => (mk.price ? brl(mk.price) : 'consultando o contato…');
const how = () => `
  <div class="lab-sum"><b>A conversa é essa</b><ul>
    <li>O ponto custa <b>${priceTxt()}</b> e o preço sobe a cada dia: só existe um, e todo mundo quer. No papel ele não existe e ninguém sabe que é seu.</li>
    <li>Todo fechamento de mês a <b>Cozinha</b> enche galões de <b>Fórmula</b>: remédio de lavoura pirata, mais barato que o da loja.</li>
    <li>Você vende para <b>outros jogadores</b> (dinheiro limpo, o melhor preço) ou para o <b>Atravessador</b>, que leva tudo na hora mas paga em <b>grana quente</b> (dinheiro sujo).</li>
    <li>Grana quente não se gasta: precisa passar pela <b>Lavanderia</b> (suas empresas de fachada) para virar dinheiro de verdade, aos poucos.</li>
    <li><b>O arrego engorda com o tempo</b>: quanto mais o ponto dura, mais gente sabe dele e mais gente quer a sua parte.</li>
    <li>A <b>Federal</b> nunca dorme. Um passo em falso e ela leva o barracão, os galões e a grana, e o nome da operação sai na TV antes de você acordar.</li></ul></div>
  <details class="lab-how"><summary>📖 Dicionário do ponto</summary>
    <dl class="lab-dic">
      <dt>a Fórmula</dt><dd>defensivo agrícola sem registro (o "remédio" que protege a lavoura de praga), feito no laboratório</dd>
      <dt>a Cozinha</dt><dd>o mini-jogo em que você acerta a mistura de cada lote: quanto melhor, mais pura sai a Fórmula</dd>
      <dt>grana quente</dt><dd>dinheiro sujo: veio do crime, não conta no patrimônio e não pode ser gasto</dd>
      <dt>esquentar a grana</dt><dd>lavar o dinheiro: fazer a grana quente parecer lucro de empresa honesta</dd>
      <dt>a Lavanderia</dt><dd>suas empresas de fachada (banco, provedor, mercado e outras), que "recebem" a grana como se fosse consultoria</dd>
      <dt>o Doleiro</dt><dd>quem faz a grana passar pelas empresas sem deixar rastro. Fica com ${pctOf(LB.WASH.fee)} de tudo</dd>
      <dt>o Atravessador</dt><dd>comprador do mercado paralelo: leva qualquer quantidade na hora e paga em grana quente</dd>
      <dt>o arrego</dt><dd>propina paga todo mês para quem faz vista grossa. Entra no custo fixo e sobe com o tempo</dd>
      <dt>os olheiros</dt><dd>gente vigiando a estrada. Avisam quando a polícia aparece e fazem ela perder o rastro</dd>
      <dt>o radar da Federal</dt><dd>de 0 a 100, o quanto a Polícia Federal está de olho em você</dd>
      <dt>a batida</dt><dd>a operação da Polícia Federal no laboratório</dd>
      <dt>passar o ponto</dt><dd>vender o laboratório e sair do negócio</dd></dl></details>
  <details class="lab-how"><summary>🧪 A Fórmula</summary>
    <p>Defensivo agrícola sem nota, feito com insumo que atravessa a fronteira escondido. Faz o mesmo serviço do produto da loja por uma fração do preço, por isso fazendeiro compra e não pergunta de onde veio.</p>
    <p>Sai em três purezas. Quanto mais pura, mais ela economiza para quem planta e mais o Atravessador paga:</p>
    ${gradeTable()}</details>
  <details class="lab-how"><summary>🌱 Para quem planta (qualquer jogador)</summary>
    <ol><li>Arrume galões de três jeitos: no <b>mercado paralelo</b> (aqui embaixo, quando o Atravessador tem estoque), em <b>negociar</b> com quem tem (inventário) ou na vitrine de anúncios do Feirão. A loja não encosta: Fórmula não tem nota fiscal.</li>
      <li>Os galões caem no seu <b>inventário</b>, na categoria Fórmula. Dali dá para usar no plantio, revender, anunciar ou negociar com outro jogador.</li>
      <li>No próximo plantio eles entram sozinhos: <b>cada galão cobre ${brl(LB.DOSE)} do custo</b> da lavoura e desconta de ${cuts()} desse pedaço, a mais pura primeiro. A terra mostra antes quanto vai economizar, e dá para desligar.</li>
      <li>Exemplo: plantar 300 ha de soja custa uns ${brl(6300 * 300)}. Com ${int(Math.ceil(6300 * 300 / LB.DOSE))} galões de Fórmula Ouro, o plantio sai ${brl(6300 * 300 * LB.GRADES.f_ouro.cut)} mais barato.</li></ol></details>
  <details class="lab-how"><summary>🏚️ As instalações</summary>
    <ol>${LB.LEVELS.slice(1).map((L, i) => `<li><b>${esc(L.name)}</b>: ${esc(L.desc)} Até ${int(L.cap)} galões por mês.</li>`).join('')}</ol>
    <p>A primeira vem na compra. As reformas custam caro e esquentam menos o radar da Federal.</p></details>
  <details class="lab-how"><summary>⚗️ Tocar a Cozinha</summary>
    <ol><li><b>Acertar o lote:</b> três etapas em que você trava um ponteiro dentro da faixa verde (temperatura do reator, dosagem do insumo e ponto da mistura). No meio da faixa sai a Fórmula mais pura. Dá para refazer a cada ${LB.COOK_GAP / 60000} minutos. O reator desregula aos poucos (−0,3% de pureza por mês), então vale voltar à Cozinha de vez em quando.</li>
      <li><b>Produção:</b> sem lote acertado, nada sai. Depois dele, todo fechamento de mês os galões entram sozinhos no estoque.</li>
      <li><b>Ritmo:</b> <i>${LB.PACE.discreto.label}</i> faz metade dos galões e quase não chama atenção; <i>normal</i>; <i>${LB.PACE.turbo.label}</i> faz 30% a mais e chama o dobro de atenção da Federal.</li>
      <li><b>Olheiros:</b> ${LB.GUARD.map(g => `${g.label}: ${g.cost ? `${brl(g.cost)} por mês` : 'de graça'}`).join('; ')}. Quanto mais olheiro, mais rápido o radar da Federal esfria.</li>
      <li>Cada galão gasta <b>${brl(LB.REAGENT)}</b> de insumo, solvente e embalagem. As contas saem primeiro da grana quente; se ela acabar, saem da carteira.</li></ol></details>
  <details class="lab-how"><summary>🧺 A Lavanderia: esquentar a grana</summary>
    <ol><li><b>Vender para jogadores:</b> negociação normal, em dinheiro limpo. É o melhor preço: um galão de Fórmula Ouro economiza até ${brl(LB.DOSE * LB.GRADES.f_ouro.cut)} para quem planta.</li>
      <li><b>Vender para o Atravessador:</b> ele leva qualquer quantidade na hora, mas paga em <b>grana quente</b>. Despejou muito galão de uma vez, ele paga menos (o preço volta a subir 30% por mês). E cada venda esquenta o radar.</li>
      <li><b>Esquentar a grana:</b> todo fechamento o Doleiro passa a grana quente pela Lavanderia, como "consultoria" das suas empresas: até ${brl(LB.WASH.base)} + ${brl(LB.WASH.perBiz)} por empresa, no máximo ${brl(LB.WASH.max)} por mês. Ele fica com ${pctOf(LB.WASH.fee)} e o resto cai na sua carteira, limpinho. Sem empresa, a Lavanderia trabalha devagar.</li></ol></details>
  <details class="lab-how"><summary>🚨 A Federal</summary>
    <ol><li>O <b>radar da Federal</b> (0 a 100) sobe quando a Cozinha produz, quando você vende ao Atravessador e quando o Doleiro esquenta grana. Esfria um pouco todo mês, mais rápido com olheiros.</li>
      <li>Abaixo de ${LB.RAID_AT} você está na moita. Daí para cima a batida pode vir em qualquer fechamento: ${pct(LB.raidChance(80))} por mês com o radar em 80, ${pct(LB.raidChance(90))} em 90 e ${pct(LB.raidChance(100))} em 100.</li>
      <li>Na batida a Federal leva <b>todos os galões e toda a grana quente</b>, você paga ${pctOf(LB.FINE)} do que investiu em advogado e fiança, o laboratório volta um nível e fica <b>lacrado por ${LB.SEAL / 36e5} horas</b>. Sai no TV 21, mas sem o seu nome.</li></ol></details>
  <details class="lab-how"><summary>🕶️ Bico fechado</summary>
    <p>Só existe um laboratório no jogo e ninguém sabe de quem é: a vitrine só diz se o ponto está livre. Compra, produção, vendas e trocas de Fórmula nunca viram notícia nem aparecem no seu perfil, e o laboratório não conta no patrimônio. Cansou? Passe o ponto: você recebe ${pctOf(LB.RESALE)} do que investiu, em grana quente.</p></details>`;

// riscos e custos, em linguagem simples: aparecem antes do botão de compra e de novo na confirmação
const risks = () => { const L1 = LB.LEVELS[1], g = LB.GUARD[1];
  return [
    `Custa ${priceTxt()} à vista (o preço sobe a cada dia) e não conta no seu patrimônio: oficialmente o laboratório não existe. Se desistir, recebe de volta só ${pctOf(LB.RESALE)} do que investiu, em grana quente.`,
    `Todo mês você paga ${brl(L1.fixed)} de aluguel, gerador e arrego, mais ${brl(LB.REAGENT)} por galão produzido. Olheiros custam a partir de ${brl(g.cost)} por mês.`,
    `O arrego sobe ${pctOf(LB.GROW.perDay)} a cada dia com o ponto, até ${x(LB.GROW.max)} vezes o valor do começo (${brl(L1.fixed * LB.GROW.max)} por mês no primeiro nível).`,
    `Se faltar grana quente, as contas saem da sua carteira, mesmo com a Cozinha parada.`,
    `Ninguém garante lucro: o Atravessador baixa o preço quando a rua enche de galão, e o arrego não espera a Cozinha render.`,
    `O Atravessador paga em grana quente, que só vira dinheiro aos poucos (até ${brl(LB.WASH.max)} por mês) e o Doleiro fica com ${pctOf(LB.WASH.fee)}.`,
    `A Federal pode bater: leva todos os galões e toda a grana quente, cobra ${pctOf(LB.FINE)} do investido em advogado e fiança, rebaixa o laboratório e lacra por ${LB.SEAL / 36e5} horas.`,
  ]; };
const risksHTML = () => `<div class="lab-risk" role="note"><b>⚠️ Antes de comprar, leia</b><ul>${risks().map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;

const marketHTML = () => st.v === 'login' || !st.ok ? '' : `<details class="lab-how lab-mk" open><summary>🛒 Mercado paralelo: comprar galões</summary>
    <p class="small muted">O Atravessador revende o que compra dos laboratórios. Paga-se em dinheiro limpo, na hora, e os galões caem no inventário. Estoque acaba rápido.</p>
    ${LB.ORDER.map(g => { const n = Number(mk.stock[g]) || 0;
      return `<div class="lab-stock"><div>${gChip(g)}<b>${int(n)} galões</b><small class="muted">${brl(LB.BUY[g])} o galão · economiza até ${brl(LB.DOSE * LB.GRADES[g].cut)} no plantio</small></div>
        ${n ? `<div class="row"><input class="input input--sm" type="number" min="1" max="${Math.min(n, 2000)}" value="${Math.min(n, 10)}" id="lab-mq-${g}" aria-label="galões para comprar"><button class="btn btn--gold btn--sm" data-lab="mbuy" data-g="${g}">comprar</button></div>` : '<small class="muted">sem estoque agora</small>'}</div>`; }).join('')}</details>`;
const status = () => !st.loaded ? 'ligando para o contato…' : !st.ok ? (st.v === 'login' ? 'entre com uma conta para ver' : 'o contato não atende agora, tente mais tarde')
  : st.v === 'mine' ? '<b class="good">o ponto é seu</b>' : st.v === 'taken' ? '<b class="bad">o ponto já tem dono</b> <small class="muted">(ninguém sabe quem)</small>' : '<b class="good">ponto livre: o contato está vendendo</b>';
export const shopCard = () => bizTile({ id: 'lab', img: 'linear-gradient(135deg, #4d7c0f, #0d1a0b)', icon: '⚗️', color: '#84cc16', badge: 'único · dono anônimo', title: 'Laboratório Clandestino',
  short: 'A Cozinha faz a Fórmula, remédio de lavoura pirata. Arrego caro, lucro magro e a Federal na cola.', status: status(), price: priceTxt(), own: !!mine(), sold: st.ok && st.v === 'taken' });
addInfo('lab', () => ({ title: '⚗️ Laboratório Clandestino', body: `<p class="lab-lead">Estrada de terra, porteira sem placa, um barracão no fundo do sítio. Lá dentro, um professor de química desempregado e uma receita de defensivo melhor que a das multinacionais. As lavouras do 21 World pagam bem pela Fórmula e ninguém pergunta de onde ela vem. A Polícia Federal pergunta.</p>
    ${how()}
    <p class="small">${status()}</p><p class="price">${priceTxt()}</p>
    ${marketHTML()}
    ${st.ok && st.v === 'free' ? `${risksHTML()}<label class="check small lab-ok"><input type="checkbox" id="lab-aceito"> li os riscos e os custos e quero entrar mesmo assim</label>
      <button class="btn btn--gold" data-lab="buy">comprar o ponto</button>` : st.v === 'login' ? '<p class="small bad">Entre com uma conta para comprar.</p>' : ''}
    ${G.S?.lab && mine() ? '<p class="small">Administre na aba <b>negócios</b>.</p>' : ''}` }));

// ---------- painel do dono ----------
export function ownCard() {
  const s = G.S; if (!mine()) return (s?.sujo > 0 ? `<article class="glass biz-own lab-own"><div class="biz-own__b"><h4>🔥 grana quente na Lavanderia: ${brl(s.sujo)}</h4><p class="small muted">Todo fechamento o Doleiro esquenta até ${brl(LB.washCap(s, nBiz(s)))} pelas suas empresas de fachada e manda para a carteira (fica com ${Math.round(LB.WASH.fee * 100)}%).</p></div></article>` : '');
  const L = s.lab, lv = LB.LEVELS[L.lvl], nx = LB.LEVELS[L.lvl + 1], sealed = LB.sealed(s), now = Date.now();
  const g = LB.gradeOf(L.pur), out = LB.output(s), fixed = LB.fixedCost(s), wcap = LB.washCap(s, nBiz(s));
  const cookLeft = Math.max(0, LB.COOK_GAP - (now - (L.cookAt || 0)));
  const est = L.pur ? out * LB.streetPrice(s, g) : 0, cost = fixed + (L.pur ? out * LB.REAGENT : 0);
  const pace = Object.entries(LB.PACE).map(([k, p]) => `<button class="btn btn--sm ${L.pace === k ? 'btn--gold' : 'btn--glass'}" data-lab="pace" data-v="${k}" title="${esc(p.desc)}">${esc(p.label)}</button>`).join('');
  const guard = LB.GUARD.map((x, i) => `<button class="btn btn--sm ${(L.guard || 0) === i ? 'btn--gold' : 'btn--glass'}" data-lab="guard" data-v="${i}">${esc(x.label)}${x.cost ? ` · ${brl(x.cost)}` : ''}</button>`).join('');
  const stock = LB.ORDER.map(k => { const q = s.formula?.[k] || 0, p = LB.streetPrice(s, k);
    return `<div class="lab-stock"><div>${gChip(k)}<b>${int(q)} galões</b><small class="muted">o Atravessador paga ${brl(p)}/galão · total ${brl(q * p)} em grana quente</small></div>
      ${q ? `<div class="row"><input class="input input--sm" type="number" min="1" max="${q}" value="${q}" id="lab-q-${k}" aria-label="galões para vender"><button class="btn btn--glass btn--sm" data-lab="street" data-g="${k}"${sealed ? ' disabled' : ''}>vender ao Atravessador</button></div>` : ''}</div>`; }).join('');
  return `<article class="glass biz-own lab-own"><div class="lab-photo lab-photo--sm" aria-hidden="true"><span>⚗️</span><i>F</i></div><div class="biz-own__b">
    <h4>Laboratório Clandestino <small class="muted">${esc(lv.name)} · nível ${L.lvl} de 3</small></h4>
    ${sealed ? `<p class="lab-seal">🚨 LACRADO PELA FEDERAL até ${new Date(L.sealedUntil).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}. A Cozinha está apagada e o Atravessador sumiu.</p>` : ''}
    <div class="biz-kpis"><span><small>pureza do lote</small><b>${L.pur ? `${String(L.pur).replace('.', ',')}% ${gChip(g)}` : '<span class="bad">Cozinha parada</span>'}</b></span>
      <span><small>produção por mês</small><b>${L.pur ? `${int(out)} galões` : '—'}</b></span><span><small>aluguel, gerador e arrego</small><b class="bad">${brl(fixed)}</b><small>${LB.costGrowth(s) > 1 ? `o arrego já subiu ${Math.round((LB.costGrowth(s) - 1) * 100)}% em ${Math.floor(LB.ownedDays(s))} dia(s)` : `o arrego sobe ${Math.round(LB.GROW.perDay * 100)}% por dia`}</small></span>
      <span><small>grana quente</small><b class="lab-warn">${brl(s.sujo || 0)}</b><small>dinheiro sujo</small></span><span><small>a Lavanderia esquenta por mês</small><b>${brl(wcap)}</b><small>${nBiz(s)} empresa(s) de fachada</small></span>
      <span><small>já produziu</small><b>${int(L.made)} galões</b></span><span><small>batidas da Federal</small><b>${L.raids}</b></span></div>
    <h5 class="mina-h">radar da Federal</h5>${heatBar(L.heat)}
    <p class="small muted">${L.heat >= LB.RAID_AT ? `<b class="bad">A Federal está na cola: ${pct(LB.raidChance(L.heat))} de chance de batida por mês.</b> Ponha a Cozinha na moita, contrate olheiros ou pare de vender ao Atravessador.` : `Na moita por enquanto. Com o radar em ${LB.RAID_AT} a Federal pode bater.`}</p>
    <div class="lab-ops">
      <div><h5 class="mina-h">⚗️ a Cozinha</h5><p class="small muted">Acerte a mistura: ela define a pureza dos próximos lotes.</p>
        <button class="btn btn--gold btn--sm" data-lab="cook"${sealed || cookLeft ? ' disabled' : ''}>${cookLeft ? `reator esfriando (${Math.ceil(cookLeft / 60000)} min)` : 'entrar na Cozinha'}</button></div>
      <div><h5 class="mina-h">🚚 ritmo</h5><div class="row">${pace}</div></div>
      <div><h5 class="mina-h">👀 olheiros</h5><div class="row lab-wrap">${guard}</div></div></div>
    <h5 class="mina-h">estoque de Fórmula</h5>${stock}
    <table class="mina-dre"><caption class="small muted">estimativa do próximo mês (vendendo tudo ao Atravessador)</caption>
      <tr><td>${int(out)} galões de ${LB.GRADES[g].name}</td><td class="good">+${brl(est)}</td></tr><tr><td>aluguel, arrego e olheiros</td><td class="bad">−${brl(fixed)}</td></tr>
      <tr><td>insumo da fronteira, solvente e galões</td><td class="bad">−${brl(L.pur ? out * LB.REAGENT : 0)}</td></tr><tr class="is-tot"><td><b>sobra em grana quente</b></td><td class="${est - cost >= 0 ? 'good' : 'bad'}"><b>${brl(est - cost)}</b></td></tr></table>
    <div class="row lab-wrap">${nx ? `<button class="btn btn--gold btn--sm" data-lab="up"${sealed ? ' disabled' : ''}>reformar: ${esc(nx.name)} (${brl(LB.upPrice(s, L.lvl + 1))})</button>` : ''}
      <button class="btn btn--glass btn--sm" data-lab="sell">passar o ponto (${brl(Math.round(L.invested * LB.RESALE))} em grana quente)</button><button class="btn btn--glass btn--sm" data-info="lab">como funciona</button></div>
  </div></article>`;
}

// ---------- na terra: quanto a Fórmula do estoque vai tirar do plantio ----------
export function plantHint(s) {
  const n = LB.galoes(s); if (!n) return '';
  const parts = LB.ORDER.filter(g => s.formula?.[g] > 0).map(g => `${int(s.formula[g])} ${LB.GRADES[g].name.replace('Fórmula ', '')}`).join(' · ');
  return `<label class="check small lab-use" title="Cada galão cobre ${brl(LB.DOSE)} do custo do plantio e tira de ${cuts()} desse pedaço"><input type="checkbox" data-lab="use"${s.formulaOff ? '' : ' checked'}> 🧪 usar Fórmula (${parts})</label>`;
}

// ---------- mini-jogo da síntese ----------
const STAGES = [
  { t: 'Temperatura do reator', u: '°C', lo: 40, hi: 140, w: 22, sp: 1.3 },
  { t: 'Dosagem do insumo da fronteira', u: 'g/L', lo: 0, hi: 400, w: 16, sp: 1.7 },
  { t: 'Ponto da mistura', u: 's', lo: 0, hi: 90, w: 11, sp: 2.2 },
];
function cookOpen() {
  let d = $('#dlg-lab'); if (!d) { d = document.createElement('dialog'); d.id = 'dlg-lab'; d.className = 'dlg lab-dlg'; d.setAttribute('aria-labelledby', 'lab-dlg-t'); document.body.append(d); }
  const scores = []; let i = 0, raf = 0, pos = 0, t0 = 0, zone = 0;
  const stage = () => {
    const S2 = STAGES[i]; zone = 10 + Math.random() * (80 - S2.w); t0 = performance.now();
    d.innerHTML = `<h2 id="lab-dlg-t">⚗️ A Cozinha · etapa ${i + 1} de 3</h2><p class="lab-dlg__s">${S2.t}</p>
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
    d.innerHTML = `<h2 id="lab-dlg-t">Lote no ponto</h2><p class="lab-pur">${String(r.pur).replace('.', ',')}%</p><p>${gChip(r.grade)}</p>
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
    <div class="pf-body"><ul class="pz-list"><li>${int(r.gal)} galões de Fórmula apreendidos</li><li>${brl(r.dirty)} em grana quente apreendidos</li><li>${brl(r.fine)} em advogados e fiança</li><li>laboratório rebaixado para ${esc(LB.LEVELS[L.lvl].name)} e lacrado por ${LB.SEAL / 36e5} horas</li></ul>
      <p class="small muted">Dica: com o radar acima de ${LB.RAID_AT}, ponha a Cozinha na moita e contrate olheiros antes de voltar a vender ao Atravessador.</p>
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
    if (!$('#lab-aceito')?.checked) return say('Marque que leu os riscos e os custos antes de comprar.', true);
    $('#dlg-uniq')?.close();
    await market(); const price = mk.price;
    if (!price) return say('O contato não passou o preço agora. Tente de novo.', true);
    if (s.money < price) return say(`Você precisa de ${brl(price)} para comprar o ponto.`, true);
    if (!confirm(`Comprar o Laboratório Clandestino por ${brl(price)}?\n\nVocê recebe o ${LB.LEVELS[1].name} (${LB.LEVELS[1].cap} galões por mês). Ninguém vai saber que é seu, mas a Federal vai farejar.\n\nRISCOS E CUSTOS\n${risks().map((r, i) => `${i + 1}. ${r}`).join('\n')}`)) return;
    b.disabled = true; await Auth.push();
    const { data, error } = Auth.HIDDEN.on ? { data: 'ok' } : await sb.rpc('claim_lab');
    if (error || data !== 'ok') { b.disabled = false; await refresh(); G.render?.(); return say(data === 'taken' ? 'Alguém pegou o ponto antes de você.' : data === 'money' ? 'O dinheiro não apareceu na sua conta da nuvem. Espere o jogo salvar e tente de novo.' : 'O contato não atendeu. Tente de novo.', true); }
    const err = LB.buy(s, price); if (err) { if (!Auth.HIDDEN.on) await sb.rpc('release_lab'); return say(err[0].toUpperCase() + err.slice(1), true); }
    note('compra do laboratório', -price); say('Negócio fechado. O ponto é seu: entre na Cozinha (aba negócios) e acerte o primeiro lote.');
    await refresh(); save(); G.render?.(); return;
  }
  if (a === 'mbuy') {
    const g = b.dataset.g, q = Math.floor(Number($(`#lab-mq-${g}`)?.value) || 0), cost = q * LB.BUY[g];
    if (!LB.GRADES[g] || q < 1) return say('Quantidade inválida.', true);
    if (s.money < cost) return say(`Você precisa de ${brl(cost)} para levar ${int(q)} galões.`, true);
    b.disabled = true; await Auth.push();   // o servidor confere o dinheiro na nuvem
    const { data, error } = Auth.HIDDEN.on ? { data: 'ok' } : await sb.rpc('lab_street_buy', { p_grade: g, p_qty: q });
    await market(); b.disabled = false;
    if (error || data !== 'ok') { G.render?.(); return say(data === 'stock' ? 'Alguém levou antes: o estoque não tem tudo isso agora.' : data === 'money' ? 'O dinheiro não apareceu na nuvem. Espere o jogo salvar e tente de novo.' : 'O Atravessador não atendeu. Tente de novo.', true); }
    s.money -= cost; LB.addGal(s, g, q);
    note(`laboratório: ${int(q)} galões de ${LB.GRADES[g].name} no mercado paralelo`, -cost);   // "laboratório" no começo: fora do jornal
    say(`${int(q)} galões de ${LB.GRADES[g].name} no seu inventário. Usa no plantio, revende ou negocia.`); save(); $('#dlg-uniq')?.close(); return G.render?.();
  }
  if (!s.lab && a !== 'sell') return;
  if (a === 'cook') return cookOpen();
  if (a === 'pace') { LB.setPace(s, b.dataset.v); save(); return G.render?.(); }
  if (a === 'guard') { LB.setGuard(s, Number(b.dataset.v)); save(); return G.render?.(); }
  if (a === 'up') { const nx = LB.LEVELS[s.lab.lvl + 1]; if (!nx || !confirm(`Reformar para ${nx.name} por ${brl(LB.upPrice(s, s.lab.lvl + 1))}?\n${nx.desc}`)) return; const err = LB.upgrade(s); if (err) return say(err[0].toUpperCase() + err.slice(1), true); note(`laboratório: reforma para ${nx.name}`, -LB.upPrice(s, s.lab.lvl)); confetti(60); save(); return G.render?.(); }
  if (a === 'street') {
    const g = b.dataset.g, q = Number($(`#lab-q-${g}`)?.value) || 0, r = LB.sellStreet(s, g, q);
    if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
    Auth.world()?.rpc('lab_street_put', { p_grade: g, p_qty: q }).then(market, () => {});   // o que ele compra vai para o mercado paralelo
    note(`laboratório: ${int(q)} galões de ${LB.GRADES[g].name} ao Atravessador (${brl(r.value)} em grana quente)`, 0); say(`O Atravessador carregou ${int(q)} galões e deixou ${brl(r.value)} em grana quente. A Lavanderia cuida do resto.`); save(); return G.render?.();
  }
  if (a === 'sell') {
    if (!s.lab || !confirm(`Passar o ponto? Você recebe ${brl(Math.round(s.lab.invested * LB.RESALE))} em grana quente (a Lavanderia esquenta aos poucos) e o laboratório volta a ficar livre para qualquer um.`)) return;
    const { data } = Auth.HIDDEN.on ? { data: 'ok' } : await sb.rpc('release_lab'); if (data !== 'ok' && data !== 'not-owner') return say('O contato não atendeu. Tente de novo.', true);
    const v = LB.sell(s); note('laboratório: ponto repassado', 0); say(`Ponto repassado. ${brl(v)} em grana quente entram na Lavanderia.`); await refresh(); save(); G.render?.();
  }
});
