// Telas dos negócios: aba "negócios" (administrar) e as vitrines da loja (marcas e galpões à venda).
import * as NG from './negocios.js';
import * as TP from './tempestade.js';
import { SECS } from './gear.js';
import * as Auth from './auth.js';
import { G, $, esc, brl, int, say, save, note, confetti, profileOf, every } from './store.js';

const CATS = { banks: { label: 'bancos', list: NG.BANKS, icon: '🏦' }, isps: { label: 'provedores de internet', list: NG.ISPS, icon: '📡' }, markets: { label: 'supermercados', list: NG.MARKETS, icon: '🛒' }, usinas: { label: 'usinas', list: NG.USINAS, icon: '🏭' },
  ...Object.fromEntries(Object.entries(NG.SECTORS).map(([k, S]) => [k, { label: S.label, list: S.brands, icon: S.icon }])) };
const logo = (c, txt) => `<span class="biz-logo" style="--c:${c.color}">${esc(txt.split(' ').map(w => w[0]).join('').slice(0, 3))}</span>`;

// ---------- dono único de cada marca no jogo inteiro (tabela company_owner, empresas.sql) ----------
// sem o servidor (tabela ainda não criada ou jogando sem internet) a compra continua funcionando só no aparelho
let owners = { ok: false, map: {} };
const listOf = cat => CATS[cat].list;
const catOfBrand = brand => Object.keys(CATS).find(c => listOf(c)[brand]);
export async function refreshOwners() {
  const sb = Auth.sbClient(); if (!sb) return;
  try {
    const { data, error } = await sb.from('company_owner').select('brand, owner, owner_name');
    if (error) { owners = { ok: false, map: {} }; return; }
    owners = { ok: true, map: Object.fromEntries(data.map(r => [r.brand, r])) };
  } catch { return; }
  const me = Auth.account()?.id; if (!me) return;
  const s = G.S; NG.ensure(s); let changed = false;
  // acerta o save com o servidor: registra o que é seu, devolve o dinheiro do que outro registrou antes, libera o que você já vendeu
  for (const cat of Object.keys(CATS)) for (const b of [...s.biz[cat]]) {
    let row = owners.map[b.brand];
    if (!row) { const { data } = await sb.rpc('claim_company', { p_brand: b.brand, p_name: profileOf().name }); if (data === 'ok') { owners.map[b.brand] = { brand: b.brand, owner: me, owner_name: profileOf().name }; continue; } if (data !== 'released') continue; row = { owner: null, owner_name: 'o administrador' }; }
    if (row.owner !== me) {
      const C = listOf(cat)[b.brand], r = NG.sell(s, cat, b.id), extra = Math.round(C.price * 0.15);
      s.money += extra; note(`${C.name} já tinha dono (${row.owner_name || 'outro jogador'}): valor devolvido`, (r.value || 0) + extra); changed = true;
      say(`${C.name} já era de ${row.owner_name || 'outro jogador'}. Devolvemos ${brl((r.value || 0) + extra)} para você.`, true);
    }
  }
  for (const row of Object.values(owners.map)) if (row.owner === me && !s.biz[catOfBrand(row.brand)]?.some(b => b.brand === row.brand)) { await sb.rpc('release_company', { p_brand: row.brand }); delete owners.map[row.brand]; }
  if (changed) save();
  if (changed || document.querySelector('#loja-biz:not(:empty), #neg-shop:not(:empty)')) G.render();
}
every(300000, refreshOwners); setTimeout(refreshOwners, 4000);
const takenBy = brand => { const r = owners.ok && owners.map[brand]; return r && r.owner !== Auth.account()?.id ? (r.owner_name || 'outro jogador') : null; };

// ---------- loja: marcas à venda ----------
// preço com oportunidade (empresa em dificuldades) e análise do investimento, para decidir antes de comprar
const mo = n => (n == null ? 'mais de 50 anos do mundo' : `${n} ${n === 1 ? 'mês' : 'meses'} do mundo (~${n * NG.WORLD_MONTH_MIN >= 60 ? `${Math.round(n * NG.WORLD_MONTH_MIN / 60)} h` : `${n * NG.WORLD_MONTH_MIN} min`} de jogo)`);
function priceTag(cat, id, c) {
  const m = G.S.month || 1, d = NG.SECTORS[cat] && NG.dealOf(cat, id, m);
  return d ? `<span class="shopcard__price"><s class="muted small">${brl(c.price)}</s> ${brl(NG.priceOf(cat, id, m))}</span>` : `<span class="shopcard__price">${brl(c.price)}</span>`;
}
function anaHTML(cat, id) {
  const m = G.S.month || 1, a = NG.analysis(cat, id, m); if (!a) return '';
  const S = NG.SECTORS[cat], up = [`reputação alta (começa em ${Math.round((a.deal ? NG.DEAL.rep : 0.75) * 100)}% e sobe todo mês)`, 'mais unidades (o custo da sede se dilui)', 'preço popular atrai mais clientes', S.season ? 'temporada forte do setor' : 'setor em alta', cat === 'jewel' ? 'ter a mina de ouro (custo 8% menor)' : null].filter(Boolean);
  const down = ['ocupação baixa (cada unidade tem custo fixo alto)', 'setor em baixa ou crise no setor', 'preço premium afasta clientes', S.season ? 'fora da temporada a procura cai' : null, a.hub ? `${a.hub.split(' (')[0]} parado custa todo mês` : null].filter(Boolean);
  return `${a.deal ? `<p class="biz-deal">🔥 <b>Oportunidade:</b> empresa em dificuldades, ${Math.round(a.deal.off * 100)}% abaixo do preço até o mês ${a.deal.until}. Vem com a reputação baixa: é uma recuperação.</p>` : ''}
    <details class="biz-ana"><summary>📊 análise do investimento <span class="tag ${a.trend >= 1.06 ? 'tag--green' : a.trend <= 0.94 ? 'tag--red' : 'tag--dark'}">setor ${NG.trendLabel(a.trend)}</span> <span class="tag ${a.risk === 'alto' ? 'tag--red' : a.risk === 'médio' ? 'tag--gold' : 'tag--green'}">risco ${a.risk}</span></summary>
      <dl class="biz-ana__grid"><div><dt>para começar</dt><dd>${brl(a.invest)}<small>marca + ${a.units} ${a.unit}${a.hub ? ` + ${a.hub.split(' (')[0]}` : ''}</small></dd></div>
        <div><dt>custo fixo da sede</dt><dd>${brl(a.fixed)}/mês<small>+ o custo de cada unidade</small></dd></div>
        <div><dt>cada ${a.unit} hoje</dt><dd class="${a.unitNow >= 0 ? 'good' : 'bad'}">${a.unitNow >= 0 ? '+' : ''}${brl(a.unitNow)}/mês</dd></div>
        <div><dt>com a reputação no topo</dt><dd class="${a.unitTop >= 0 ? 'good' : 'bad'}">${a.unitTop >= 0 ? '+' : ''}${brl(a.unitTop)}/mês</dd></div>
        <div><dt>começa a dar lucro</dt><dd>${a.firstProfit ? `em ${mo(a.firstProfit)}` : 'o lucro vem da valorização'}</dd></div>
        <div><dt>se paga (lucro + revenda)</dt><dd>${mo(a.payback)}</dd></div></dl>
      <p class="small"><b class="good">aumenta o lucro:</b> ${up.join('; ')}.</p><p class="small"><b class="bad">pode dar prejuízo:</b> ${down.join('; ')}.</p>
      <p class="muted small">Estimativa com ${a.units} unidades e a demanda de hoje. Não é garantia: o mercado muda.</p></details>`;
}
export function shopHTML() {
  const s = G.S; NG.ensure(s);
  const block = (cat, desc) => `<h3>${CATS[cat].icon} ${CATS[cat].label}</h3><p class="muted small">${desc}</p><div class="biz-grid">${Object.entries(CATS[cat].list).map(([id, c]) => {
    const own = s.biz[cat].some(b => b.brand === id), dono = !own && takenBy(id);
    const S = NG.SECTORS[cat], extra = S ? NG.unitTypes(cat, id).map(t => `${S.units[t].label} ${brl(S.units[t].price)}`).join(' · ') : cat === 'usinas' ? (c.kind === 'cana' ? `mói ${int(c.cap)} t de cana por mês · açúcar e etanol · safra abril a novembro` : `processa ${int(c.cap)} caixas de laranja por mês · suco · safra junho a janeiro`) : cat === 'banks' ? `${c.staff} funcionários · ${int(c.req)} pedidos de empréstimo por mês` : cat === 'isps' ? `cidade com ${int(c.homes)} casas` : `~${int(c.clients)} clientes por mês · ${c.staff} funcionários`;
    return `<article class="shopcard${own ? ' is-own' : dono ? ' is-sold' : ''}"><div class="shopcard__photo" style="--img:url(assets/biz/${id}.webp);--c:${c.color}">${logo(c, c.name)}${own ? '<span class="shopcard__badge shopcard__badge--gold">é sua</span>' : dono ? '<span class="shopcard__badge shopcard__badge--sold">vendida</span>' : ''}</div>
      <div class="shopcard__body"><h4>${esc(c.name)}</h4><p class="small muted">${extra}</p>${own || dono ? '' : anaHTML(cat, id)}<div class="shopcard__buy">${priceTag(cat, id, c)}${own ? '' : dono ? `<span class="small">dona: <b>${esc(dono)}</b></span>` : `<button class="btn btn--gold" data-biz="buy" data-cat="${cat}" data-id="${id}">comprar a marca</button>`}</div></div></article>`; }).join('')}</div>`;
  return block('usinas', 'As maiores do jogo: faturam milhões por mês na safra, mas a folha, a indústria e a matéria-prima custam muito, e na entressafra só tem despesa. Cada uma tem um dono só. Usina de cana sua compra a sua cana pagando 12% a mais com frete pela metade; fábrica de suco sua usa primeiro a laranja do seu armazém, sem frete.')
    + block('banks', 'Você compra só a marca: o caixa para emprestar sai do seu bolso, e a folha e as despesas também. Os clientes pedem empréstimos pequenos, que crescem devagar com o tempo.')
    + block('isps', 'Construa a rede de fibra (caro), escolha a mensalidade (barata) e veja os assinantes entrando. Lucro mensal pequeno, valorização no longo prazo.')
    + block('markets', 'Clientes, ticket médio, mercadoria, perdas, funcionários e aluguel: preço baixo atrai gente, preço alto espanta.')
    + Object.entries(NG.SECTORS).map(([k, S]) => block(k, `${S.desc} Primeiro a marca (única no jogo), depois as unidades na aba negócios.`)).join('');
}
// galpão: o que ele resolve, em números do próprio jogador
const CROP_SC = { soja: 60, milho: 100, cafe: 30 };   // sacas por hectare (logic.js CROPS)
export function whHTML() {
  const s = G.S; NG.ensure(s);
  const used = NG.tons(s), cap = NG.capacity(s), free = Math.max(0, cap - used), pc = s.prices?.cafe || 0;
  // já perdeu: cada venda "sem lugar no armazém" saiu com 15% de desconto (o lançamento mostra os 85% recebidos)
  const lostLog = (s.log || []).filter(e => /^sem lugar no armazém/.test(e.txt || '')), lost = lostLog.reduce((t, e) => t + (Number(e.val) || 0) / 0.85 * 0.15, 0);
  const comingT = (s.lands || []).filter(l => l.crop && !l.leasedOut && CROP_SC[l.crop.type]).reduce((t, l) => t + l.ha * CROP_SC[l.crop.type] * 60 / 1000, 0);
  const why = `<div class="glass wh-why"><h4>📦 por que ter galpão?</h4><ul>
      <li><b>Sem espaço, você perde 15%:</b> o que passar de ${int(cap)} t na colheita é vendido na hora, pelo preço do dia e com desconto.${lost > 0 ? ` <span class="bad">Você já perdeu ≈ ${brl(lost)} assim (últimos lançamentos do livro-caixa).</span>` : ''}</li>
      <li><b>Vende quando quiser:</b> o preço da soja, do milho e do café muda todo mês. Com a safra guardada, você espera o preço bom.</li>
      <li><b>Contratos de exportação:</b> as tradings pagam de 3% a 8% acima do mercado, mas só aceitam sacas que estejam no seu armazém.</li>
      <li><b>Laranja também:</b> as caixas do pomar ocupam o mesmo armazém.</li>
      <li><b>É patrimônio:</b> conta no seu patrimônio e revende por 80% do que pagou. Galpão novo fica mais caro conforme o mundo avança.</li></ul>
      ${comingT ? `<p class="small">Suas lavouras plantadas vão colher <b>≈ ${int(comingT)} t</b> (≈ ${int(comingT * 1000 / 60)} sacas). Livre agora: <b class="${comingT > free ? 'bad' : 'good'}">${int(free)} t</b>${comingT > free ? ` · faltam ≈ ${int(comingT - free)} t: sem galpão, essa parte sai com desconto` : ' · cabe tudo'}.</p>` : ''}</div>`;
  return `${why}<div class="glass wh-bar"><div><b>armazém: ${int(used)} t de ${int(cap)} t</b><span class="bar"><i style="transform:scaleX(${Math.min(1, used / cap).toFixed(3)})"></i></span></div>
    <p class="small muted">Grátis: ${NG.FREE_TONS} t${s.biz.legacy ? ` + ${int(s.biz.legacy)} t do seu depósito antigo` : ''}. Colheita ou compra além do espaço é vendida na hora com 15% de desconto. Os galpões ficam mais caros conforme o mundo avança.</p></div>
    <div class="biz-grid">${Object.entries(NG.WAREHOUSES).map(([id, w]) => `<article class="shopcard"><div class="shopcard__photo" style="--img:url(assets/wh-${id}.webp)"><span class="shopcard__badge">${int(w.cap)} toneladas</span></div>
      <div class="shopcard__body"><h4>${w.label}</h4><p class="small muted">guarda ~${int(w.cap * 1000 / 60)} sacas de grão ou ~${int(w.cap * 1000 / 40.8)} caixas de laranja · manutenção ${brl(NG.whPrice(id, s.month) * NG.WH_UPKEEP)}/mês</p>
      ${pc ? `<p class="small good">Numa safra de café que encha o galpão, evita ≈ ${brl(w.cap * 1000 / 60 * pc * 0.15)} de desconto na venda forçada.</p>` : ''}
      <div class="shopcard__buy"><span class="shopcard__price">${brl(NG.whPrice(id, s.month))}</span><button class="btn btn--gold" data-biz="buywh" data-id="${id}">comprar galpão</button></div></div></article>`).join('')}</div>
    ${s.biz.wh.length ? `<h4>seus galpões</h4><ul class="biz-list">${s.biz.wh.map(w => `<li><span>${NG.WAREHOUSES[w.type].label}</span><b>${brl(w.value)}</b><button class="btn btn--glass btn--sm" data-biz="sellwh" data-id="${w.id}">vender (${brl(w.value * 0.8)})</button></li>`).join('')}</ul>` : ''}`;
}

// ---------- aba negócios ----------
// carregamento até o próximo fechamento do mês: quando enche, entra (ou sai) o resultado da empresa
export const payBar = last => `<div class="biz-pay"><div class="biz-pay__top"><span>próximo fechamento em <b class="biz-pay__t">…</b></span>${last == null ? '<span class="muted">primeiro mês</span>' : `<span>último mês <b class="${last >= 0 ? 'good' : 'bad'}">${last >= 0 ? '+' : ''}${brl(last)}</b></span>`}</div><span class="biz-pay__bar"><i></i></span></div>`;
export function render() {
  if ($('#neg-shop')) $('#neg-shop').innerHTML = (G.mineShopCard?.() || '') + shopHTML();   // bancos, provedores e mercados à venda também aqui, não só na loja
  const el = $('#neg-list'); if (!el) return;
  const s = G.S; NG.ensure(s); const m = s.month || 1;
  const own = NG.CAT_KEYS.reduce((t, c) => t + s.biz[c].length, 0);
  $('#neg-stats').innerHTML = [['negócios', own], ['valem hoje', brl(NG.value(s))], ['armazém', `${int(NG.tons(s))} / ${int(NG.capacity(s))} t`], ['galpões', s.biz.wh.length]]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  const cards = [];
  for (const b of s.biz.banks) {
    const C = NG.BANKS[b.brand], book = b.loans.reduce((t, l) => t + l.bal, 0), P = NG.POLICY[b.policy];
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:url(assets/biz/${b.brand}.webp)">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">banco</small></h4>
      ${payBar(b.last)}
      <div class="biz-kpis"><span><small>caixa para emprestar</small><b>${brl(b.capital)}</b></span><span><small>emprestado na rua</small><b>${brl(book)}</b></span><span><small>juros</small><b>${(P.rate * 100).toFixed(1)}% ao mês</b></span><span><small>despesa mensal</small><b class="bad">${brl(C.staff * NG.SALARY + C.price * NG.BANK_FIXED)}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'banks', b))}</b></span></div>
      <div class="row"><label class="field"><span>política</span><select class="input" data-biz-policy="${b.id}">${Object.entries(NG.POLICY).map(([k, p]) => `<option value="${k}" ${b.policy === k ? 'selected' : ''}>${p.label}: ${(p.rate * 100).toFixed(1)}%/mês, calote ${(p.bad * 100).toFixed(1)}%</option>`).join('')}</select></label>
        <label class="field"><span>valor</span><input class="input input--s" id="bk-${b.id}" type="number" min="1000" step="10000" value="500000" inputmode="numeric"></label>
        <button class="btn btn--gold btn--sm" data-biz="dep" data-id="${b.id}">colocar no caixa</button><button class="btn btn--glass btn--sm" data-biz="wd" data-id="${b.id}">tirar do caixa</button>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="banks" data-id="${b.id}">vender banco</button></div>
      <p class="small muted">${b.capital < NG.BANKS[b.brand].avg * 3 ? '<b class="bad">Caixa baixo: os pedidos de empréstimo estão sendo recusados.</b> ' : ''}Os juros e as parcelas voltam para o caixa do banco; tire quando quiser.</p></div></article>`);
  }
  for (const b of s.biz.isps) {
    const C = NG.ISPS[b.brand], fill = b.ports ? b.subs / b.ports : 0;
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:url(assets/biz/${b.brand}.webp)">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">provedor</small></h4>
      ${payBar(b.last)}${burnHTML('isps', b)}
      <div class="biz-kpis"><span><small>assinantes</small><b>${int(b.subs)}</b></span><span><small>portas de fibra</small><b>${int(b.ports)} / ${int(C.homes)}</b></span><span><small>ocupação</small><b>${Math.round(fill * 100)}%</b></span><span><small>investido na rede</small><b>${brl(b.net)}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'isps', b))}</b></span></div>
      <div class="row"><label class="field"><span>mensalidade</span><select class="input" data-biz-plan="${b.id}">${Object.keys(NG.PLANS).map(p => `<option value="${p}" ${b.plan === +p ? 'selected' : ''}>R$ ${p} ${p === '49' ? '(atrai mais, cancela menos)' : p === '89' ? '(atrai menos)' : ''}</option>`).join('')}</select></label>
        <button class="btn btn--gold btn--sm" data-biz="build" data-id="${b.id}" data-n="1">construir ${NG.PORT_PACK} portas (${brl(NG.PORT_PACK * NG.PORT_COST)})</button><button class="btn btn--glass btn--sm" data-biz="build" data-id="${b.id}" data-n="4">+${NG.PORT_PACK * 4} (${brl(NG.PORT_PACK * 4 * NG.PORT_COST)})</button>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="isps" data-id="${b.id}">vender provedor</button></div>
      <p class="small muted">${!b.ports ? '<b class="bad">Sem rede ainda: construa portas para ter assinantes.</b> ' : fill > 0.9 ? '<b class="good">Rede quase cheia: construa mais portas.</b> ' : ''}Cada assinante paga a mensalidade (menos 20% de impostos); você paga link, suporte, técnicos e manutenção da rede.</p></div></article>`);
  }
  for (const b of s.biz.markets) {
    const C = NG.MARKETS[b.brand];
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:url(assets/biz/${b.brand}.webp)">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">supermercado</small></h4>
      ${payBar(b.last)}${burnHTML('markets', b)}
      <div class="biz-kpis"><span><small>reputação</small><b>${Math.round(b.rep * 100)}%</b></span><span><small>clientes por mês</small><b>${int(C.clients * b.rep)}</b></span><span><small>funcionários</small><b>${C.staff}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'markets', b))}</b></span></div>
      <div class="row"><label class="field"><span>preços</span><select class="input" data-biz-markup="${b.id}">${Object.entries(NG.MARKUP).map(([k, x]) => `<option value="${k}" ${b.markup === +k ? 'selected' : ''}>${x.label} (margem ${k}%)</option>`).join('')}</select></label>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="markets" data-id="${b.id}">vender mercado</button></div></div></article>`);
  }
  for (const b of s.biz.usinas || []) {
    const C = NG.USINAS[b.brand], m = s.month || 1, safra = NG.inSafra(C.kind, m), U = C.kind === 'cana' ? NG.CANA_U : NG.LARANJA_U;
    b.rate ??= 100; b.mix ??= 50;
    const prices = C.kind === 'cana' ? `<span><small>açúcar</small><b>R$ ${NG.sugarPrice(m).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/kg</b></span><span><small>etanol</small><b>R$ ${NG.ethanolPrice(m).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/L</b></span><span><small>cana (fornecedor)</small><b>R$ ${int(s.prices?.cana || 150)}/t</b></span>`
      : `<span><small>suco (por caixa)</small><b>R$ ${NG.juicePrice(m).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></span><span><small>laranja (fornecedor)</small><b>R$ ${(s.prices?.laranja || 38).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/cx</b></span><span><small>laranja no seu armazém</small><b>${int(s.stock?.laranja || 0)} cx</b></span>`;
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:url(assets/biz/${b.brand}.webp)">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">${C.kind === 'cana' ? 'usina de açúcar e etanol' : 'fábrica de suco de laranja'}</small></h4>
      ${payBar(b.last)}
      <div class="biz-kpis"><span><small>situação</small><b>${safra ? (b.rate ? `<span class="good">safra: moendo ${b.rate}%</span>` : '<span class="bad">parada</span>') : '<span class="bad">entressafra</span>'}</b></span>
        <span><small>capacidade</small><b>${int(C.cap)} ${C.kind === 'cana' ? 't' : 'cx'}/mês</b></span>${prices}<span><small>custo fixo do mês</small><b class="bad">${brl(C.cap * U.fixed * (b.rate === 0 ? 0.7 : 1))}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'usinas', b))}</b></span></div>
      <div class="row"><label class="field"><span>moagem</span><select class="input" data-biz-rate="${b.id}">${NG.RATES.map(r => `<option value="${r}" ${b.rate === r ? 'selected' : ''}>${r ? `${r}% da capacidade` : 'parada (fixo cai 30%)'}</option>`).join('')}</select></label>
        ${C.kind === 'cana' ? `<label class="field"><span>mix</span><select class="input" data-biz-mix="${b.id}">${NG.MIXES.map(x => `<option value="${x}" ${b.mix === x ? 'selected' : ''}>${x}% açúcar · ${100 - x}% etanol</option>`).join('')}</select></label>` : ''}
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="usinas" data-id="${b.id}">vender usina</button></div>
      <p class="small muted">Safra ${C.kind === 'cana' ? 'de abril a novembro' : 'de junho a janeiro'}; fora dela só tem despesa. ${C.kind === 'cana' ? 'Açúcar caro? Puxe o mix para o açúcar. Etanol caro? Para o etanol.' : 'Se a laranja do fornecedor ficar cara demais, o suco pode dar prejuízo: reduza a moagem.'}</p></div></article>`);
  }
  for (const [cat, S] of Object.entries(NG.SECTORS)) for (const b of s.biz[cat]) {
    const C = S.brands[b.brand]; if (!C) continue;
    const types = NG.unitTypes(cat, b.brand), sl = NG.slotsOf(cat, b), n = (b.units || []).length;
    const fixed = C.price * NG.SECTOR_FIXED + (b.units || []).reduce((t, u) => t + S.units[u.t].cost, 0) * (cat === 'jewel' && s.mina ? 0.92 : 1);
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:url(assets/biz/${b.brand}.webp)">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">${S.one}</small></h4>
      ${payBar(b.last)}${burnHTML(cat, b)}
      <div class="biz-kpis"><span><small>unidades</small><b>${n} / ${S.max}</b></span>${sl.need ? `<span><small>vagas livres</small><b class="${sl.free ? '' : 'bad'}">${sl.free}</b></span>` : ''}<span><small>ocupação no último mês</small><b>${b.occ == null ? '—' : `${Math.round(b.occ * 100)}%`}</b></span><span><small>reputação</small><b>${Math.round((b.rep ?? 0.75) * 100)}%</b></span><span><small>custo fixo do mês</small><b class="bad">${brl(fixed)}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, cat, b))}</b></span></div>
      <div class="biz-units">${types.map(t => { const X = S.units[t], k = NG.unitCount(b, t); return `<div class="biz-unit"><b>${k}× ${esc(X.label)}</b><small>${X.rev ? `fatura até ${brl(X.rev)}/mês · custo ${brl(X.cost)}/mês` : `custo ${brl(X.cost)}/mês`}</small>
        <div class="row"><button class="btn btn--gold btn--sm" data-biz="unit" data-cat="${cat}" data-id="${b.id}" data-t="${t}">comprar · ${brl(X.price)}</button>${k ? `<button class="btn btn--glass btn--sm" data-biz="unitsell" data-cat="${cat}" data-id="${b.id}" data-t="${t}">vender 1 · ${brl(NG.unitValue(cat, b.units.filter(u => u.t === t).at(-1), s.month || 1))}</button>` : ''}</div></div>`; }).join('')}</div>
      <div class="row"><label class="field"><span>preços</span><select class="input" data-biz-level="${cat}:${b.id}">${Object.entries(NG.LEVELS).map(([k, x]) => `<option value="${k}" ${(b.level || 'normal') === k ? 'selected' : ''}>${x.label}</option>`).join('')}</select></label>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="${cat}" data-id="${b.id}">vender a marca e tudo</button></div>
      <p class="small muted">${!n ? '<b class="bad">Sem unidades: a marca só tem despesa. Compre a primeira.</b> ' : sl.need && !sl.free && types.some(t => S.units[t].slot) ? '<b>Vagas cheias: compre mais um hangar / galpão para crescer.</b> ' : ''}${S.desc}${S.appreciate ? ' Imóvel vendido sai pelo valor de mercado (valoriza com o tempo).' : ' Unidade vendida sai por 60% do preço de compra.'}</p></div></article>`);
  }
  el.innerHTML = stormHTML(s) + (G.mineOwnCard?.() || '') + cards.join('') || '<p class="empty glass">Você ainda não tem negócios. Compre a marca de um banco, provedor ou supermercado na loja (categoria empresas). <button class="btn btn--gold btn--sm" data-loja-go="empresas">ir para a loja</button></p>';
  $('#neg-wh').innerHTML = whHTML();
}

const burnHTML = (cat, b) => (b.burnt ? `<div class="biz-burnt"><p><b class="bad">🔥 ${esc(b.burnt.part[0].toUpperCase() + b.burnt.part.slice(1))} ${/^as /.test(b.burnt.part) && !/ os /.test(b.burnt.part) ? 'queimadas' : 'queimados'} pelo raio da ${esc(b.burnt.storm)}.</b> A empresa está parada e não fatura até a troca. ${TP.PART[cat]?.why || ''}</p><button class="btn btn--danger btn--sm" data-biz="repair" data-cat="${cat}" data-id="${b.id}">comprar a peça nova e reparar (${brl(b.burnt.cost)})</button></div>` : '');
// proteção contra tempestade: gerador e para-raios valem para todas as empresas da conta
const stormWhen = t => new Date(t).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
const stormHead = s => { const w = TP.soon(); return w ? `<p class="${w.live ? 'bad' : ''}"><b>⛈️ ${esc(w.st.name)} ${w.live ? `acontecendo agora, até ${stormWhen(w.end)}` : `chega às ${stormWhen(w.st.start)}`}.</b> ${TP.exposed(s) ? (['gen', 'rod'].every(k => TP.has(s, k)) ? 'Suas empresas estão protegidas.' : 'Suas empresas que dependem de energia estão sujeitas a apagão e raios.') : 'Você não tem empresa que dependa de energia: imóveis, usinas e bancos atravessam a tempestade de pé.'}</p>` : ''; };
// aba negócios: só o resumo da proteção e o atalho para o Wallmarte
function stormHTML(s) {
  const got = Object.entries(TP.GEAR).filter(([k]) => k === 'gen' || k === 'rod').map(([k, g]) => `${g.icon} ${g.name}: ${TP.has(s, k) ? '<b class="good">instalado</b>' : '<b class="bad">não tem</b>'}`).join(' · ');
  return `<article class="glass biz-own biz-own--storm"><div class="biz-own__b"><h4>🛡️ proteção das empresas</h4>${stormHead(s)}<p class="small">${got}</p><div class="row"><button class="btn btn--gold btn--sm" data-loja-go="escudo">ir ao Wallmarte</button></div></div></article>`;
}
// loja > Wallmarte: equipamentos para empresas (cada um vale para todas as empresas da conta)
export function escudoHTML() {
  const s = G.S; NG.ensure(s);
  const card = ([k, g]) => { const own = TP.has(s, k);
    return `<article class="shopcard${own ? ' is-own' : ''}"><div class="shopcard__photo" style="--img:${g.bg}"><span class="shopcard__icon" aria-hidden="true">${g.icon}</span>${own ? '<span class="shopcard__badge shopcard__badge--gold">instalado</span>' : ''}</div>
      <div class="shopcard__body"><h4>${esc(g.name[0].toUpperCase() + g.name.slice(1))}</h4><p class="small muted">${g.does}</p><div class="shopcard__buy"><b>${brl(g.price)}</b>${own ? '<span class="small good">protegendo todas as suas empresas</span>' : `<button class="btn btn--gold" data-biz="storm" data-id="${k}">instalar</button>`}</div></div></article>`; };
  const cards = Object.entries(SECS).map(([sec, label]) => `<h3>${label}</h3><div class="biz-grid">${Object.entries(TP.GEAR).filter(([, g]) => g.sec === sec).map(card).join('')}</div>`).join('');
  return `<div class="feirao-head"><h3>🏬 Wallmarte</h3><span class="muted small">O hipermercado que vende de tudo para a sua empresa e a sua fazenda. Cada equipamento é instalado uma vez e vale para a conta inteira. Conta 70% do preço no patrimônio e não tem revenda.</span></div>
    ${stormHead(s)}${cards}
    <p class="small muted">Sem gerador, o apagão para provedores, supermercados e redes (os custos continuam). Sem para-raios, o raio queima o equipamento principal da empresa (placa OLT do provedor, freezers da lanchonete, câmaras frias do supermercado, quadro de energia do hotel) e ela fica parada até você comprar a peça nova, que custa cerca de 75% do valor da empresa. Imobiliárias, usinas e bancos não param.</p>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-biz]'); if (!b) return;
  const s = G.S, a = b.dataset.biz, id = b.dataset.id; let err = null, msg = '';
  if (a === 'buy') { const C = CATS[b.dataset.cat].list[id], P = NG.SECTORS[b.dataset.cat] ? NG.priceOf(b.dataset.cat, id, s.month || 1) : C.price; if (NG.companies(s) >= NG.MAX_COMPANIES) return say(NG.limitMsg(C.name), true); if (!confirm(`Comprar a marca ${C.name} por ${brl(P)}? Ela é única no jogo: depois de sua, ninguém mais compra.`)) return;
    if (s.money < P) return say('Dinheiro insuficiente para comprar a marca.', true);
    if (owners.ok) {
      if (!Auth.account()) return say('Entre com uma conta para comprar uma empresa: cada marca tem um dono só no jogo inteiro.', true);
      b.disabled = true;
      await Auth.push();   // o servidor confere o dinheiro do save da nuvem (compras-servidor.sql)
      const { data } = await Auth.sbClient().rpc('claim_company', { p_brand: id, p_name: profileOf().name });
      if (data !== 'ok') { b.disabled = false; await refreshOwners(); G.render(); return say(data === 'taken' ? `Alguém comprou a ${C.name} antes de você!` : data === 'money' ? 'O Banco Central não encontrou esse dinheiro na sua conta. Espere o jogo salvar e tente de novo.' : 'Não deu para registrar a compra agora. Tente de novo.', true); }
      owners.map[id] = { brand: id, owner: Auth.account().id, owner_name: profileOf().name };
    }
    err = NG.buy(s, b.dataset.cat, id); if (err && owners.ok) Auth.sbClient().rpc('release_company', { p_brand: id }); if (!err) { note(`compra da marca ${C.name}`, -P); msg = `${C.name} agora é sua! Administre na aba negócios.`; confetti(60); } }
  if (a === 'repair') { const x = NG.find(s, b.dataset.cat, id); if (!x?.burnt || !confirm(`Comprar ${x.burnt.part} novos por ${brl(x.burnt.cost)}?\n\nA empresa volta a faturar no próximo mês.`)) return; const r = TP.repair(s, b.dataset.cat, id); if (typeof r === 'string') err = r; else { note(`reparo depois do raio: ${x.burnt?.part || 'peça nova'} da ${NG.LISTS[b.dataset.cat]?.[x.brand]?.name || 'empresa'}`, -r.value); msg = 'Peça trocada. A empresa volta a faturar no próximo mês.'; } }
  if (a === 'storm') { const g = TP.GEAR[id]; if (!g || !confirm(`Instalar ${g.name} por ${brl(g.price)}?\n\n${g.does}`)) return; err = TP.buy(s, id); if (!err) { note(`Wallmarte: ${g.name} instalado`, -g.price); msg = `${g.icon} ${g.name[0].toUpperCase() + g.name.slice(1)} instalado. Já está valendo.`; } }
  if (a === 'buywh') { const p = NG.whPrice(id, s.month); if (!confirm(`Comprar ${NG.WAREHOUSES[id].label} por ${brl(p)}?`)) return; err = NG.buyWh(s, id); if (!err) { note(`compra de ${NG.WAREHOUSES[id].label}`, -p); msg = 'Galpão pronto: mais espaço no armazém.'; } }
  if (a === 'sellwh') { const v = NG.sellWh(s, id); if (v === -1) err = 'o estoque não cabe sem esse galpão: venda parte do estoque antes.'; else if (v) { note('venda de galpão', v); msg = `Galpão vendido por ${brl(v)}.`; } }
  if (a === 'dep' || a === 'wd') { const v = Number($(`#bk-${id}`).value); err = a === 'dep' ? NG.deposit(s, id, v) : NG.withdraw(s, id, v); if (!err) { note(a === 'dep' ? 'banco: dinheiro colocado no caixa' : 'banco: dinheiro tirado do caixa', a === 'dep' ? -v : v); msg = 'Feito.'; } }
  if (a === 'build') { const n = Number(b.dataset.n), before = s.money; err = NG.build(s, id, n); if (!err) { note('provedor: construção de rede de fibra', s.money - before); msg = 'Rede ampliada: novos assinantes chegam nos próximos meses.'; } }
  if (a === 'unit' || a === 'unitsell') {
    const cat = b.dataset.cat, X = NG.SECTORS[cat].units[b.dataset.t];
    if (a === 'unit') { if (!confirm(`Comprar ${X.label} por ${brl(X.price)}?`)) return; err = NG.buyUnit(s, cat, id, b.dataset.t); if (!err) { note(`compra: ${X.label}`, -X.price); msg = `${X.label[0].toUpperCase() + X.label.slice(1)} comprado. Começa a faturar no próximo mês.`; } }
    else { const r = NG.sellUnit(s, cat, id, b.dataset.t); err = r.err; if (!err) { note(`venda: ${X.label}`, r.value); msg = `Vendido por ${brl(r.value)}.`; } }
  }
  if (a === 'sell' && NG.find(s, b.dataset.cat, id)?.burnt) return say('Empresa com equipamento queimado não tem comprador: compre a peça e repare antes de vender.', true);
  if (a === 'sell') { const x = NG.find(s, b.dataset.cat, id); if (!x || !confirm(`Vender por ${brl(NG.saleValue(s, b.dataset.cat, x))}?`)) return; const brand = x.brand, r = NG.sell(s, b.dataset.cat, id); err = r.err; if (!err) { if (owners.ok) { Auth.sbClient().rpc('release_company', { p_brand: brand }); delete owners.map[brand]; } note('venda de negócio', r.value); msg = `Vendido por ${brl(r.value)}.`; } }
  if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  if (msg) say(msg); save(); G.render();
});
document.addEventListener('change', e => {
  const t = e.target, s = G.S;
  if (t.dataset.bizPolicy) { const b = NG.find(s, 'banks', t.dataset.bizPolicy); if (b) b.policy = t.value; }
  else if (t.dataset.bizPlan) { const b = NG.find(s, 'isps', t.dataset.bizPlan); if (b) b.plan = Number(t.value); }
  else if (t.dataset.bizMarkup) { const b = NG.find(s, 'markets', t.dataset.bizMarkup); if (b) b.markup = Number(t.value); }
  else if (t.dataset.bizRate) { const b = NG.find(s, 'usinas', t.dataset.bizRate); if (b) b.rate = Number(t.value); }
  else if (t.dataset.bizLevel) { const [cat, id] = t.dataset.bizLevel.split(':'), b = NG.find(s, cat, id); if (b) b.level = t.value; }
  else if (t.dataset.bizMix) { const b = NG.find(s, 'usinas', t.dataset.bizMix); if (b) b.mix = Number(t.value); }
  else return;
  save(); say('Ajuste salvo: vale a partir do próximo mês.');
});
