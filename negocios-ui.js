// Telas dos negócios: aba "negócios" (administrar) e as vitrines da loja (marcas e galpões à venda).
import * as NG from './negocios.js';
import * as TP from './tempestade.js';
import * as CB from './ciber.js';
import { SECS, GEAR, STOCK, on, has, silos, priceOf, priceTxt, install, rescind, RESALE } from './gear.js';
import * as L from './logic.js';
import * as Auth from './auth.js';
import { COUNTRIES } from './emigra.js';
import { NPCS } from './npcs.js';
import { G, $, esc, brl, int, say, save, note, confetti, profileOf, every } from './store.js';

const CATS = { banks: { label: 'bancos', list: NG.BANKS, icon: '🏦' }, isps: { label: 'provedores de internet', list: NG.ISPS, icon: '📡' }, markets: { label: 'supermercados', list: NG.MARKETS, icon: '🛒' }, usinas: { label: 'usinas', list: NG.USINAS, icon: '🏭' },
  ...Object.fromEntries(Object.entries(NG.SECTORS).map(([k, S]) => [k, { label: S.label, list: S.brands, icon: S.icon }])) };
// marca de fora (empresas-pais.js) não tem foto: fica o logo na cor da marca
const locked = () => NG.lockedAbroad(G.S) && !Auth.HIDDEN.on;   // conta de teste do admin: tudo liberado
const bimg = id => { const c = NG.CAT_KEYS.find(k => NG.LISTS[k][id]), im = c ? NG.imgOf(c, id) : id; return im ? `url(assets/biz/${im}.webp)` : 'none'; };
const logo = (c, txt) => `<span class="biz-logo" style="--c:${c.color}">${esc(txt.split(' ').map(w => w[0]).join('').slice(0, 3))}</span>`;

// ---------- dono único de cada marca no jogo inteiro (tabela company_owner, empresas.sql) ----------
// sem o servidor (tabela ainda não criada ou jogando sem internet) a compra continua funcionando só no aparelho
let owners = { ok: false, map: {} };
const listOf = cat => CATS[cat].list;
const catOfBrand = brand => Object.keys(CATS).find(c => listOf(c)[brand]);
export async function refreshOwners() {
  const sb = Auth.world(); if (!sb) { owners = { ok: false, map: {} }; return; }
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
// marcas lá fora: os empresários do mundo (npcs.js) também compram. A fatia cresce devagar a partir de 12/12 até ~45% das marcas de cada país
// (decidido pela marca, igual para todos); dono jogador de verdade sempre vale primeiro.
const BOT_FROM = Date.UTC(2026, 11, 12, 2, 0), BOT_DAYS = 12, BOT_MAX = 0.45;
const hashOf = str => { let h = 7; for (const ch of String(str)) h = (h * 31 + ch.charCodeAt(0)) % 1000003; return h / 1000003; };
const botOwner = brand => { const c = NG.CAT_KEYS.map(k => NG.LISTS[k][brand]).find(Boolean); if (!c?.pais || c.pais === 'br') return null;
  const share = BOT_MAX * Math.min(1, Math.max(0, (Date.now() - BOT_FROM) / (BOT_DAYS * 864e5))); if (hashOf(brand) >= share) return null;
  return NPCS[Math.floor(hashOf(`${brand}#dono`) * NPCS.length)]?.nick || null; };
const takenBy = brand => { const r = owners.ok && owners.map[brand]; if (r) return r.owner !== Auth.account()?.id ? (r.owner_name || 'outro jogador') : null; return botOwner(brand); };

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
// ⚠️ antes de comprar: tempestades, ataques hackers e regras do setor, cada um na vitrine certa (com as próximas datas)
const nextOf = list => list.find(x => x.start + x.hours * 36e5 > Date.now());
const whenBR = t => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function riskLines(cat) {
  const st = nextOf(TP.STORMS), at = nextOf(CB.ATTACKS), dark = TP.DARK.includes(cat), out = [];
  if (CB.TARGETS.includes(cat)) {
    const fee = Math.round((NG.CYBER[cat]?.fee || 0) * 100);
    out.push(['💻', 'Ataques hackers', `A Polícia Federal monitora grupos que atacam a cidade <b>de 4 em 4 dias, às 21h</b>, sempre dois dias depois de cada tempestade, quando as empresas ainda estão consertando a rede e os sistemas ficam mais expostos. A TV 21 avisa 24 h antes. Próximo: <b>${at ? `${esc(at.name)}, ${whenBR(at.start)}` : '—'}</b>.`]);
    out.push(['🎯', 'O que acontece sem equipe', cat === 'banks' ? 'O banco é o alvo principal: <b>sem equipe pronta, os hackers levam 12% do dinheiro em caixa</b> e <b>metade dos clientes para de pedir empréstimo</b>. Eles voltam aos poucos, em uns 3 anos do mundo.'
      : cat === 'isps' ? 'Cada provedor tem <b>40% de chance</b> de ser atacado: os dados vazam e <b>15% dos assinantes cancelam</b>; a procura por planos cai pela metade e volta aos poucos.'
      : 'Cada supermercado tem <b>40% de chance</b> de ser atacado: o sistema dos caixas é sequestrado, a loja para e <b>parte dos clientes vai para a concorrência</b>.']);
    out.push(['🛡️', 'Equipe de cibersegurança', `Contratada no cartão da empresa (aba negócios): <b>${fee}% do preço da marca</b> na contratação + salário todo mês${cat === 'banks' ? ' (maior quanto mais dinheiro o banco guarda em caixa)' : ''}. Leva <b>12 meses do mundo</b> para conhecer os sistemas: contratada em cima da hora não protege.`]);
  }
  if (dark) out.push(['⛈️', 'Tempestades', `A meteorologia prevê tempestade <b>de 4 em 4 dias, às 19h</b> (3 h de duração), com aviso na TV 24 h antes. Próxima: <b>${st ? `${esc(st.name)}, ${whenBR(st.start)}` : '—'}</b>. Sem <b>gerador</b> (${brl(GEAR.gen.price)}), a empresa para no apagão e não fatura, mas os custos continuam; sem <b>para-raios</b> (${brl(GEAR.rod.price)}), o raio pode queimar ${esc(TP.PART[cat]?.part || 'o equipamento principal')} e ela fica parada até comprar a peça nova (cerca de 20% do valor da empresa). Os dois ficam no Wallmarte.`]);
  else if (cat === 'banks') out.push(['⛈️', 'Tempestades', 'O banco tem data center com energia própria: atravessa a tempestade de pé.']);
  if (cat === 'banks') out.push(['🏛️', 'Receita e Febraban', `Banco paga <b>${Math.round(NG.BANK_TAX * 100)}% de IR e CSLL</b> sobre o lucro, e o que passar de ${(NG.PLR_TARGET * 100).toFixed(1)}% do preço da marca ao mês vira <b>${Math.round(NG.PLR_SHARE * 100)}% de participação</b> dos bancários. Quanto mais bancos no jogo, mais os clientes se dividem entre eles. O Copom pode mexer na Selic (aviso no jornal 1 h antes).`]);
  if (cat === 'isps') out.push(['📡', 'Concorrência', `Os provedores disputam as mesmas casas: <b>cada provedor a mais no jogo tira uns 10% dos clientes de cada um</b>. Lucro acima de ${(NG.PLR_TARGET * 100).toFixed(1)}% do investido ao mês vira participação dos técnicos.`]);
  return out;
}
function riskHTML(cat) {
  const L = riskLines(cat); if (!L.length) return '';
  return `<details class="biz-risk" open><summary>⚠️ <b>antes de comprar: riscos e custos de ${esc(CATS[cat].label)}</b></summary><ul>${L.map(([i, t, x]) => `<li><span>${i}</span><p><b>${t}.</b> ${x}</p></li>`).join('')}</ul></details>`;
}
const riskTxt = cat => riskLines(cat).map(([i, t, x]) => `${i} ${t}: ${x.replace(/<[^>]+>/g, '')}`).join('\n\n');
export function shopHTML() {
  const s = G.S; NG.ensure(s);
  // só as marcas do lugar onde o jogador está (Brasil ou o país em que mora: empresas-pais.js); ramo sem marca no lugar não aparece
  const block = (cat, desc) => { const items = Object.entries(CATS[cat].list).filter(([, c]) => NG.isHere(s, c)); return !items.length ? '' : `<h3>${CATS[cat].icon} ${CATS[cat].label}</h3><p class="muted small">${desc}</p>${riskHTML(cat)}<div class="biz-grid">${items.map(([id, c]) => {
    const own = s.biz[cat].some(b => b.brand === id), dono = !own && takenBy(id);
    const S = NG.SECTORS[cat], extra = S ? NG.unitTypes(cat, id).map(t => `${S.units[t].label} ${brl(S.units[t].price)}`).join(' · ') : cat === 'usinas' ? (c.kind === 'cana' ? `mói ${int(c.cap)} t de cana por mês · açúcar e etanol · safra abril a novembro` : `processa ${int(c.cap)} caixas de laranja por mês · suco · safra junho a janeiro`) : cat === 'banks' ? `${c.staff} funcionários · ${int(c.req)} pedidos de empréstimo por mês` : cat === 'isps' ? `cidade com ${int(c.homes)} casas` : `~${int(c.clients)} clientes por mês · ${c.staff} funcionários`;
    return `<article class="shopcard${own ? ' is-own' : dono ? ' is-sold' : ''}"><div class="shopcard__photo" style="--img:${bimg(id)};--c:${c.color}">${logo(c, c.name)}${own ? '<span class="shopcard__badge shopcard__badge--gold">é sua</span>' : dono ? '<span class="shopcard__badge shopcard__badge--sold">vendida</span>' : ''}</div>
      <div class="shopcard__body"><h4>${esc(c.name)}</h4><p class="small muted">${extra}</p>${own || dono ? '' : anaHTML(cat, id)}<div class="shopcard__buy">${priceTag(cat, id, c)}${own ? '' : dono ? `<span class="small">dona: <b>${esc(dono)}</b></span>` : (locked() ? '<span class="small muted">🔒 abre com US$ 50 mil ganhos aqui</span>' : `<button class="btn btn--gold" data-biz="buy" data-cat="${cat}" data-id="${id}">comprar a marca</button>`)}</div></div></article>`; }).join('')}</div>`; };
  const nG = NG.companies(s), rG = NG.groupRate(nG + 1);
  const P = COUNTRIES[NG.here(s)], lock = locked();
  return (P ? `<p class="biz-risk">🌎 <b>Empresas locais · ${esc(P.name)}</b>: as marcas da praça de ${esc(P.city)}, com as mesmas regras do Brasil (marca única no jogo, unidades, folha e impostos). Os valores aparecem na moeda local.${lock ? ` <b class="bad">Imigrante sem histórico não compra empresa: as marcas abrem para você quando juntar US$ ${int(NG.LOCK_USD)} trabalhando (já juntou US$ ${int(s.exterior.total || 0)}).</b>` : ''}</p>` : '') + `<p class="biz-risk small">📜 <b>Junta Comercial 21:</b> até ${NG.MAX_COMPANIES} empresas por ramo; de ramos diferentes você pode ter quantas quiser. <b>Receita Federal:</b> a partir da ${NG.GROUP_FREE + 1}ª empresa, o grupo econômico paga IRPJ adicional de ${Math.round(NG.GROUP_STEP * 100)}% por empresa a mais sobre o lucro somado de todas (até ${Math.round(NG.GROUP_MAX * 100)}%). Você tem <b>${nG}</b> ${nG === 1 ? 'empresa' : 'empresas'}${NG.groupRate(nG) ? ` e paga <b>${Math.round(NG.groupRate(nG) * 100)}%</b>` : ''}; com mais uma, ${rG ? `pagaria <b>${Math.round(rG * 100)}%</b>` : 'ainda não paga o adicional'}.</p>`
    + (P ? `<p class="biz-risk small">🛂 <b>Visto de investidor (${esc(P.name)}):</b> estrangeiro tem no máximo ${NG.FOREIGN_CAP} empresas no país, e cada compra nova passa pela análise do órgão de investimento (${NG.FOREIGN_WAIT / 36e5} h desde a última). ${NG.foreignBlock(s) ? `<b class="bad">${esc(NG.foreignBlock(s))}</b>` : `Você pode comprar mais <b>${NG.FOREIGN_CAP - nG}</b>.`}</p>` : '')
    + block('usinas', 'As maiores do jogo: faturam milhões por mês na safra, mas a folha, a indústria e a matéria-prima custam muito, e na entressafra só tem despesa. Cada uma tem um dono só. Usina de cana sua compra a sua cana pagando 12% a mais com frete pela metade; fábrica de suco sua usa primeiro a laranja do seu armazém, sem frete.')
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
  const fora = NG.here(G.S) !== 'br';   // morando fora: só as empresas do país (sem mina, frigorífico e armazém, que são da fazenda no Brasil)
  for (const id of ['abate-box', 'neg-wh']) { const x = $(`#${id}`); if (x) { x.hidden = fora; if (x.previousElementSibling?.tagName === 'H3') x.previousElementSibling.hidden = fora; } }
  if ($('#neg-shop')) $('#neg-shop').innerHTML = (fora ? '' : G.mineShopCard?.() || '') + shopHTML();   // bancos, provedores e mercados à venda também aqui, não só na loja
  const el = $('#neg-list'); if (!el) return;
  const s = G.S; NG.ensure(s); const m = s.month || 1;
  const own = NG.CAT_KEYS.reduce((t, c) => t + s.biz[c].length, 0);
  $('#neg-stats').innerHTML = [['negócios', own], ['valem hoje', brl(NG.value(s))], ...(fora ? [] : [['armazém', `${int(NG.tons(s))} / ${int(NG.capacity(s))} t`], ['galpões', s.biz.wh.length]])]
    .map(([k, v]) => `<div class="tile glass"><span class="muted small">${k}</span><strong>${v}</strong></div>`).join('');
  const cards = [];
  for (const b of s.biz.banks) {
    const C = NG.BANKS[b.brand], book = b.loans.reduce((t, l) => t + l.bal, 0), P = NG.POLICY[b.policy];
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:${bimg(b.brand)}">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">banco</small></h4>
      ${payBar(b.last)}${laborHTML('banks', b)}${cyberHTML('banks', b)}${shieldHTML('banks', b)}
      <div class="biz-kpis"><span><small>caixa para emprestar</small><b>${brl(b.capital)}</b></span><span><small>emprestado na rua</small><b>${brl(book)}</b></span><span><small>juros</small><b>${(P.rate * 100).toFixed(1)}% ao mês</b></span><span><small>despesa mensal</small><b class="bad">${brl(C.staff * NG.SALARY + C.price * NG.BANK_FIXED)}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'banks', b))}</b></span></div>
      <div class="row"><label class="field"><span>política</span><select class="input" data-biz-policy="${b.id}">${Object.entries(NG.POLICY).map(([k, p]) => `<option value="${k}" ${b.policy === k ? 'selected' : ''}>${p.label}: ${(p.rate * 100).toFixed(1)}%/mês, calote ${(p.bad * 100).toFixed(1)}%</option>`).join('')}</select></label>
        <label class="field"><span>valor</span><input class="input input--s" id="bk-${b.id}" type="number" min="1000" step="10000" value="500000" inputmode="numeric"></label>
        <button class="btn btn--gold btn--sm" data-biz="dep" data-id="${b.id}">colocar no caixa</button><button class="btn btn--glass btn--sm" data-biz="wd" data-id="${b.id}">tirar do caixa</button>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="banks" data-id="${b.id}">vender banco</button></div>
      <p class="small muted">${b.capital < NG.BANKS[b.brand].avg * 3 ? '<b class="bad">Caixa baixo: os pedidos de empréstimo estão sendo recusados.</b> ' : ''}Os juros e as parcelas voltam para o caixa do banco; tire quando quiser.</p></div></article>`);
  }
  for (const b of s.biz.isps) {
    const C = NG.ISPS[b.brand], fill = b.ports ? b.subs / b.ports : 0;
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:${bimg(b.brand)}">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">provedor</small></h4>
      ${payBar(b.last)}${laborHTML('isps', b)}${cyberHTML('isps', b)}${shieldHTML('isps', b)}${burnHTML('isps', b)}
      <div class="biz-kpis"><span><small>assinantes</small><b>${int(b.subs)}</b></span><span><small>portas de fibra</small><b>${int(b.ports)} / ${int(C.homes)}</b></span><span><small>ocupação</small><b>${Math.round(fill * 100)}%</b></span><span><small>investido na rede</small><b>${brl(b.net)}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'isps', b))}</b></span></div>
      <div class="row"><label class="field"><span>mensalidade</span><select class="input" data-biz-plan="${b.id}">${Object.keys(NG.PLANS).map(p => `<option value="${p}" ${b.plan === +p ? 'selected' : ''}>R$ ${p} ${p === '49' ? '(atrai mais, cancela menos)' : p === '89' ? '(atrai menos)' : ''}</option>`).join('')}</select></label>
        <button class="btn btn--gold btn--sm" data-biz="build" data-id="${b.id}" data-n="1">construir ${NG.PORT_PACK} portas (${brl(NG.PORT_PACK * NG.PORT_COST)})</button><button class="btn btn--glass btn--sm" data-biz="build" data-id="${b.id}" data-n="4">+${NG.PORT_PACK * 4} (${brl(NG.PORT_PACK * 4 * NG.PORT_COST)})</button>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="isps" data-id="${b.id}">vender provedor</button></div>
      <p class="small muted">${!b.ports ? '<b class="bad">Sem rede ainda: construa portas para ter assinantes.</b> ' : fill > 0.9 ? '<b class="good">Rede quase cheia: construa mais portas.</b> ' : ''}Cada assinante paga a mensalidade (menos 20% de impostos); você paga link, suporte, técnicos e manutenção da rede.</p></div></article>`);
  }
  for (const b of s.biz.markets) {
    const C = NG.MARKETS[b.brand];
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:${bimg(b.brand)}">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">supermercado</small></h4>
      ${payBar(b.last)}${laborHTML('markets', b)}${cyberHTML('markets', b)}${shieldHTML('markets', b)}${burnHTML('markets', b)}
      <div class="biz-kpis"><span><small>reputação</small><b>${Math.round(b.rep * 100)}%</b></span><span><small>clientes por mês</small><b>${int(C.clients * b.rep)}</b></span><span><small>funcionários</small><b>${C.staff}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, 'markets', b))}</b></span></div>
      <div class="row"><label class="field"><span>preços</span><select class="input" data-biz-markup="${b.id}">${Object.entries(NG.MARKUP).map(([k, x]) => `<option value="${k}" ${b.markup === +k ? 'selected' : ''}>${x.label} (margem ${k}%)</option>`).join('')}</select></label>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="markets" data-id="${b.id}">vender mercado</button></div></div></article>`);
  }
  for (const b of s.biz.usinas || []) {
    const C = NG.USINAS[b.brand], m = s.month || 1, safra = NG.inSafra(C.kind, m), U = C.kind === 'cana' ? NG.CANA_U : NG.LARANJA_U;
    b.rate ??= 100; b.mix ??= 50;
    const prices = C.kind === 'cana' ? `<span><small>açúcar</small><b>R$ ${NG.sugarPrice(m).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/kg</b></span><span><small>etanol</small><b>R$ ${NG.ethanolPrice(m).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/L</b></span><span><small>cana (fornecedor)</small><b>R$ ${int(s.prices?.cana || 150)}/t</b></span>`
      : `<span><small>suco (por caixa)</small><b>R$ ${NG.juicePrice(m).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</b></span><span><small>laranja (fornecedor)</small><b>R$ ${(s.prices?.laranja || 38).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}/cx</b></span><span><small>laranja no seu armazém</small><b>${int(s.stock?.laranja || 0)} cx</b></span>`;
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:${bimg(b.brand)}">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">${C.kind === 'cana' ? 'usina de açúcar e etanol' : 'fábrica de suco de laranja'}</small></h4>
      ${payBar(b.last)}${laborHTML('usinas', b)}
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
    const mm = s.month || 1, fixed = (C.price * NG.SECTOR_FIXED + (b.units || []).reduce((t, u) => t + NG.unitNow(cat, u.t, mm).cost, 0)) * (cat === 'jewel' && s.mina ? 0.92 : 1) + (cat === 'montadora' && b.mec ? NG.fabSal(b) : 0);   // custo de hoje (com a inflação do mundo), igual ao fechamento: o ouro do garimpo barateia o custo todo
    cards.push(`<article class="glass biz-own"><span class="biz-own__ph" style="--img:${bimg(b.brand)}">${logo(C, C.name)}</span><div class="biz-own__b"><h4>${esc(C.name)} <small class="muted">${S.one}</small></h4>
      ${payBar(b.last)}${laborHTML(cat, b)}${shieldHTML(cat, b)}${burnHTML(cat, b)}${cat === 'montadora' ? fabHTML(b) : ''}
      <div class="biz-kpis"><span><small>unidades</small><b>${n} / ${S.max}</b></span>${sl.need ? `<span><small>vagas livres</small><b class="${sl.free ? '' : 'bad'}">${sl.free}</b></span>` : ''}<span><small>ocupação no último mês</small><b>${b.occ == null ? '—' : `${Math.round(b.occ * 100)}%`}</b></span><span><small>reputação</small><b>${Math.round((b.rep ?? 0.75) * 100)}%</b></span><span><small>custo fixo do mês</small><b class="bad">${brl(fixed)}</b></span><span><small>valor de venda</small><b>${brl(NG.saleValue(s, cat, b))}</b></span></div>
      <div class="biz-units">${types.map(t => { const X = S.units[t], k = NG.unitCount(b, t); const V = NG.unitNow(cat, t, mm, b.level); return `<div class="biz-unit"><b>${k}× ${esc(X.label)}</b><small>${X.rev ? `fatura até ${brl(V.rev)}/mês com casa cheia · custo ${brl(V.cost)}/mês · empata com ${Math.round(V.cost / V.rev * 100)}% de ocupação` : `custo ${brl(V.cost)}/mês`}</small>
        <div class="row"><button class="btn btn--gold btn--sm" data-biz="unit" data-cat="${cat}" data-id="${b.id}" data-t="${t}">comprar · ${brl(X.price)}</button>${k ? `<button class="btn btn--glass btn--sm" data-biz="unitsell" data-cat="${cat}" data-id="${b.id}" data-t="${t}">vender 1 · ${brl(NG.unitValue(cat, b.units.filter(u => u.t === t).at(-1), s.month || 1))}</button>` : ''}</div></div>`; }).join('')}</div>
      <div class="row"><label class="field"><span>preços</span><select class="input" data-biz-level="${cat}:${b.id}">${Object.entries(NG.LEVELS).map(([k, x]) => `<option value="${k}" ${(b.level || 'normal') === k ? 'selected' : ''}>${x.label}</option>`).join('')}</select></label>
        <button class="btn btn--glass btn--sm" data-biz="sell" data-cat="${cat}" data-id="${b.id}">vender a marca e tudo</button></div>
      ${n ? levelHTML(s, cat, b) : ''}
      <p class="small muted">${!n ? '<b class="bad">Sem unidades: a marca só tem despesa. Compre a primeira.</b> ' : sl.need && !sl.free && types.some(t => S.units[t].slot) ? '<b>Vagas cheias: compre mais um hangar / galpão para crescer.</b> ' : ''}${S.desc}${S.appreciate ? ' Imóvel vendido sai pelo valor de mercado (valoriza com o tempo).' : ' Unidade vendida sai por 60% do preço de compra.'}</p></div></article>`);
  }
  el.innerHTML = (CB.targets(s).length && cyberHead(s) ? `<article class="glass biz-own"><div class="biz-own__b">${cyberHead(s)}</div></article>` : '') + stormHTML(s) + (G.mineOwnCard?.() || '') + cards.join('') || '<p class="empty glass">Você ainda não tem negócios. Compre a marca de um banco, provedor ou supermercado na loja (categoria empresas). <button class="btn btn--gold btn--sm" data-loja-go="empresas">ir para a loja</button></p>';
  $('#neg-wh').innerHTML = whHTML();
  const wmBox = $('#neg-wm'); if (wmBox) { wmBox.hidden = NG.here(s) === 'br'; if (!wmBox.hidden && !wmBox.contains(document.activeElement)) wmBox.innerHTML = escudoHTML(); }   // lá fora não tem a aba loja: o Wallmarte da cidade fica aqui
}

// ---------- 📣 reivindicação dos funcionários (tune.js LABOR): o dono decide dar o aumento ou recusar ----------
const WHO = { banks: ['Os bancários', 'dos juros que o banco recebe'], isps: ['Os técnicos e o suporte', 'das mensalidades'], markets: ['Os funcionários', 'das vendas'], usinas: ['Os operários', 'do que a usina vende'] };
const pctx = v => `${Math.round(v * 100)}%`, hhmm = t => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
function laborText(cat, b, e) {
  const name = NG.LISTS[cat]?.[b.brand]?.name || 'sua empresa', [who, of] = WHO[cat] || ['Os funcionários', 'do faturamento'];
  return { name, ask: `${who} da ${name} pedem aumento: querem ${pctx(e.share)} ${of}.`,
    refuse: `Se recusar, ${pctx(e.quit)} da equipe pede as contas e a empresa passa a faturar ${pctx(e.quit)} menos.`, until: `Responda até ${hhmm(e.until)}. Sem resposta, eles pedem as contas.` };
}
const laborBtns = (cat, b, e) => `<div class="row"><button class="btn btn--gold btn--sm" data-biz="labor" data-cat="${cat}" data-id="${b.id}" data-ev="${esc(e.id)}" data-v="sim">dar o aumento (−${pctx(e.share)})</button><button class="btn btn--glass btn--sm" data-biz="labor" data-cat="${cat}" data-id="${b.id}" data-ev="${esc(e.id)}" data-v="nao">recusar</button></div>`;
function laborHTML(cat, b) {
  const p = NG.laborPending(b, cat)[0];
  if (p) { const t = laborText(cat, b, p); return `<div class="biz-labor"><p><b>📣 ${esc(t.ask)}</b> ${esc(t.refuse)} <small class="muted">${esc(t.until)}</small></p>${laborBtns(cat, b, p)}</div>`; }
  const L = NG.laborCut(b, cat); if (L.keep >= 1) return '';
  const cost = L.lost ? NG.laborRehireCost(G.S, cat, b) : 0;
  return `<p class="small muted biz-labor__done">${L.gave ? '🤝 equipe com aumento' : ''}${L.gave && L.lost ? ' · ' : ''}${L.lost ? '🚪 equipe desfalcada' : ''}: fatura ${pctx(1 - L.keep)} menos.</p>${cost > 0 ? `<div class="row"><button class="btn btn--gold btn--sm" data-biz="rehire" data-cat="${cat}" data-id="${b.id}">recontratar a equipe (${brl(cost)})</button></div>` : ''}`;
}
// janela quando a reivindicação chega (uma por vez; "depois" deixa no cartão da empresa até o prazo)
const laborSeen = new Set();
function laborPop() {
  const s = G.S; if (!s?.biz || document.hidden || document.querySelector('dialog[open]')) return;
  for (const cat of NG.CAT_KEYS) for (const b of s.biz[cat] || []) for (const e of NG.laborPending(b, cat)) {
    const k = `${e.id}:${b.id}`; if (laborSeen.has(k)) continue; laborSeen.add(k);
    const t = laborText(cat, b, e), d = document.createElement('dialog'); d.className = 'dlg-labor glass';
    d.innerHTML = `<form method="dialog"><p class="dlg-labor__k">📣 reivindicação dos funcionários</p><h3>${esc(e.title || t.name)}</h3><p>${esc(t.ask)}</p><p>${esc(t.refuse)}</p><p class="small muted">${esc(t.until)}</p>
      ${laborBtns(cat, b, e)}<button class="btn btn--glass btn--sm" value="later">decidir depois</button></form>`;
    document.body.append(d); d.addEventListener('close', () => d.remove()); d.addEventListener('click', ev => { if (ev.target.closest('[data-biz="labor"]')) d.close(); }); d.showModal(); return;
  }
}
setInterval(laborPop, 8000);
// rentabilidade de cada tipo de preço: previsão do próximo mês nas condições de hoje (setor, temporada, reputação e as suas unidades)
function levelHTML(s, cat, b) {
  const P = NG.levelPreview(s, cat, b), cur = b.level || 'normal', best = P.reduce((a, x) => (x.net > a.net ? x : a), P[0]);
  return `<table class="biz-lv"><caption class="small muted">📊 rentabilidade de cada tipo de preço · previsão do próximo mês nas condições de hoje</caption>
    <tr><th>preço</th><th class="num">ocupação</th><th class="num">faturamento</th><th class="num">custos</th><th class="num">resultado</th></tr>
    ${P.map(x => `<tr class="${x.k === cur ? 'is-cur' : ''}"><td>${esc(NG.LEVELS[x.k].label)}${x.k === cur ? ' <small class="muted">(atual)</small>' : ''}${x.k === best.k && x.k !== cur ? ' <span class="tag tag--green">melhor agora</span>' : ''}</td>
      <td class="num">${Math.round(x.occ * 100)}%</td><td class="num">${brl(x.rev)}</td><td class="num">${brl(x.cost)}</td><td class="num ${x.net >= 0 ? 'good' : 'bad'}"><b>${x.net >= 0 ? '+' : '−'}${brl(Math.abs(x.net))}</b>${x.floor ? ' <small class="muted" title="setor fraco: os clientes fiéis garantem os custos + 4%">piso</small>' : ''}</td></tr>`).join('')}</table>
    <p class="small muted">Popular cobra 15% menos e atrai 18% mais clientes (a reputação sobe); premium cobra 22% mais e afasta 20% (a reputação cai). Com o setor fraco, os clientes fiéis garantem pelo menos os custos + 4% (piso).</p>`;
}
// 🏭 fábrica de carros: a linha de montagem quebra; mecânicos industriais deixam a quebra rara e consertam sozinhos
function fabHTML(b) {
  const lines = NG.unitCount(b, 'fabrica'), sal = NG.fabSal(b), pct = v => `${Math.round(v * 100)}%`;
  if (!lines) return `<div class="biz-fab"><p class="small">🏭 <b>Compre a linha de montagem</b> para a fábrica começar a produzir. Depois, o pátio de logística e as cegonheiras levam os carros até as concessionárias.</p></div>`;
  const st = b.burnt?.quebra ? `<p class="bad"><b>🏭💥 Fábrica parada:</b> quebrou ${esc(b.burnt.part)}. Nenhum carro sai da linha e as concessionárias cobram multa (${pct(NG.FAB.loss)} do faturamento) até voltar.${b.mec ? ` Os mecânicos estão no conserto (${pct(NG.FAB.fix)} de chance por mês).` : ''}</p>` : `<p class="good small">✅ Linha de montagem rodando: ${lines} ${lines === 1 ? 'linha' : 'linhas'} em produção.</p>`;
  return `<div class="biz-fab">${st}${b.mec
    ? `<p class="small">🔧 <b>Mecânicos industriais na fábrica</b> · ${brl(sal)}/mês · chance de quebra ${pct(NG.FAB.riskMec)} ao mês, e eles mesmos consertam sem comprar a peça. <button class="btn btn--glass btn--xs" data-biz="mecoff" data-cat="montadora" data-id="${b.id}">dispensar</button></p>`
    : `<p class="small">⚠️ <b>Sem mecânico industrial:</b> a máquina quebra em ${pct(NG.FAB.risk)} dos meses e a fábrica só volta comprando a peça nova (milhões).</p><button class="btn btn--gold btn--sm" data-biz="mec" data-cat="montadora" data-id="${b.id}">🔧 contratar mecânicos industriais (${brl(sal)}/mês)</button>`}</div>`;
}
const burnHTML = (cat, b) => (b.burnt?.quebra ? `<div class="biz-burnt"><p><b class="bad">🏭💥 ${esc(b.burnt.part[0].toUpperCase() + b.burnt.part.slice(1))} quebrou.</b> A fábrica está parada, sem produzir.</p><button class="btn btn--danger btn--sm" data-biz="repair" data-cat="${cat}" data-id="${b.id}">comprar a peça e consertar agora (${brl(TP.fixCost(G.S, cat, b))})</button></div>` : b.burnt ? `<div class="biz-burnt"><p><b class="bad">🔥 ${esc(b.burnt.part[0].toUpperCase() + b.burnt.part.slice(1))} ${/^as /.test(b.burnt.part) && !/ os /.test(b.burnt.part) ? 'queimadas' : 'queimados'} pelo raio da ${esc(b.burnt.storm)}.</b> A empresa está parada e não fatura até a troca. ${TP.PART[cat]?.why || ''}</p><button class="btn btn--danger btn--sm" data-biz="repair" data-cat="${cat}" data-id="${b.id}">comprar a peça nova e reparar (${brl(TP.fixCost(G.S, cat, b))})</button></div>` : '');
// 🛡️ equipe de cibersegurança (ciber.js): contrata no cartão da empresa; leva 12 meses do mundo para ficar pronta
function cyberHTML(cat, b) {
  const s = G.S, sal = NG.cyberSal(cat, { ...b, cyber: 1 }), back = NG.hackF(b, s.month || 0);
  const hurt = b.hack && back < 1 ? `<p class="small bad">🔓 Depois do ataque hacker, só ${Math.round(back * 100)}% dos clientes voltaram a procurar a empresa. Eles voltam aos poucos.</p>` : '';
  if (!b.cyber) return `<div class="biz-cyber">${hurt}<p class="small">⚠️ <b>Sem equipe de cibersegurança.</b> ${cat === 'banks' ? 'No ataque hacker, o banco perde 12% do dinheiro em caixa e metade dos pedidos de empréstimo.' : 'No ataque hacker, a empresa pode perder clientes.'}</p>
    <button class="btn btn--gold btn--sm" data-biz="cyber" data-cat="${cat}" data-id="${b.id}">🛡️ contratar equipe (${brl(NG.cyberFee(cat, b))} + ${brl(sal)}/mês)</button></div>`;
  const left = CB.readyIn(s, b);
  return `<div class="biz-cyber">${hurt}<p class="small">🛡️ <b>Equipe de cibersegurança ${left ? `se ambientando: pronta em ${left} ${left === 1 ? 'mês' : 'meses'}` : 'pronta'}</b> · salário ${brl(sal)}/mês
    <button class="btn btn--glass btn--xs" data-biz="cyberoff" data-cat="${cat}" data-id="${b.id}">dispensar</button></p></div>`;
}
const cyWhen = t => new Date(t).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit' });
export const cyberHead = s => { const w = CB.soon(); if (!w) return ''; const T = CB.targets(s), bad = T.filter(([, x]) => !CB.ready(s, x)).length;
  return `<p class="wm-alert${w.live ? ' is-live' : ''}"><b>💻 Ataque hacker do ${esc(w.a.name)} ${w.live ? `acontecendo agora, até ${stormWhen(w.end)}` : `previsto para ${cyWhen(w.a.start)}`}.</b> ${!T.length ? 'Você não tem banco, provedor nem supermercado: nada seu está na mira.' : bad ? `${bad} empresa(s) sua(s) sem equipe de cibersegurança pronta: contrate no cartão de cada uma (leva 12 meses do mundo para ficar pronta).` : 'Todas as suas empresas na mira estão com equipe pronta. 🛡️'}</p>`; };
// proteção contra tempestade: gerador e para-raios valem para todas as empresas da conta
// ---------- 🏬 Wallmarte (loja): equipamentos por unidade, estoque do dia igual para todos (supabase/wallmarte.sql) ----------
const stormWhen = t => new Date(t).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
export const stormHead = s => { const w = TP.soon(); if (!w) return ''; const bad = TP.unprotected(s, 'gen').length + TP.unprotected(s, 'rod').length;
  return `<p class="wm-alert${w.live ? ' is-live' : ''}"><b>⛈️ ${esc(w.st.name)} ${w.live ? `acontecendo agora, até ${stormWhen(w.end)}` : `chega às ${stormWhen(w.st.start)}`}.</b> ${!TP.darkBiz(s).length ? 'Você não tem empresa que dependa de energia: imóveis, usinas e bancos atravessam a tempestade de pé.' : bad ? 'Há empresa sua sem gerador ou sem para-raios: veja os selos ⚠️ em cada uma.' : 'Todas as suas empresas estão com gerador e para-raios. 🛡️'}</p>`; };
// lá fora: a rede local do Wallmarte (nome da cidade) cobra pelo custo de vida do país (emigra.js TIERS/TUNED: life), na moeda local (brl converte)
const wmFx = s => (NG.here(s) === 'br' ? 1 : COUNTRIES[NG.here(s)]?.life || 1);
const wmName = s => (NG.here(s) === 'br' ? 'Wallmarte' : `Wallmarte ${COUNTRIES[NG.here(s)]?.city || ''}`.trim());
const wmPrice = (s, v) => Math.round(v * wmFx(s) / 1000) * 1000;
// onde cada item pode ser instalado: [chave, rótulo, objeto, preço]
function targets(s, k) {
  const G = GEAR[k], out = [];
  if (G.per === 'empresa') for (const [c, x] of TP.darkBiz(s)) out.push([`${c}:${x.id}`, NG.LISTS[c][x.brand].name, x, priceOf(k, x)]);
  if (G.per === 'mercado') for (const x of s.biz.markets) out.push([`markets:${x.id}`, NG.MARKETS[x.brand]?.name || 'supermercado', x, priceOf(k, x, NG.MARKETS[x.brand]?.price)]);
  if (G.per === 'banco') for (const x of s.biz.banks) out.push([`banks:${x.id}`, NG.BANKS[x.brand]?.name || 'banco', x, priceOf(k, x, NG.BANKS[x.brand]?.price)]);
  if (G.per === 'terra') for (const l of s.lands || []) if (l.own) out.push([`land:${l.id}`, `${l.ha} ha, ${l.region}${l.cane ? ' (cana)' : l.orchard ? ' (pomar)' : l.crop ? ` (${L.CROPS[l.crop.type]?.label || 'lavoura'})` : ''}`, l, priceOf(k, l)]);
  if (G.per === 'maquina') for (const c of s.cars || []) if (L.breaks(c.model)) out.push([`car:${c.id}`, L.CARS[c.model].name, c, priceOf(k, c, L.CARS[c.model].price)]);
  return out.map(t => [t[0], t[1], t[2], wmPrice(s, t[3])]);
}
// estoque do dia (lido no máximo a cada 30 s; sem login ou sem a tabela: sem limite)
const wm = { left: {}, at: 0, busy: false };
const todayBR = () => new Date(Date.now() - 3 * 36e5).toISOString().slice(0, 10);
async function wmStock() {
  const sb = Auth.world(); if (!sb || Date.now() - wm.at < 30000) return; wm.at = Date.now();
  const { data, error } = await sb.from('gear_stock').select('id, sold').eq('day', todayBR()); if (error) return;
  const left = Object.fromEntries(Object.keys(GEAR).map(k => [k, STOCK])); for (const r of data || []) left[r.id] = Math.max(0, STOCK - r.sold);
  const changed = JSON.stringify(left) !== JSON.stringify(wm.left); wm.left = left;
  if (changed && document.querySelector('#loja-escudo .wm')) $('#loja-escudo').innerHTML = escudoHTML(false);
  if (changed && document.querySelector('#neg-wm .wm')) $('#neg-wm').innerHTML = escudoHTML(false);
}
setInterval(() => { if (document.querySelector('#loja-escudo .wm, #neg-wm .wm') && !document.hidden) wmStock(); }, 30000);
// selos nos cartões das empresas: o que está instalado e o que falta
export function shieldHTML(cat, b) {
  const want = TP.DARK.includes(cat) ? ['gen', 'rod'] : [];
  if (cat === 'markets') want.push('antifurto'); if (cat === 'banks') want.push('biro');
  if (!want.length) return '';
  return `<div class="wm-seals">${want.map(k => on(b, k) ? `<span class="wm-seal is-on" title="${esc(GEAR[k].name)} instalado">🛡️ ${GEAR[k].icon} ${esc(GEAR[k].name)}</span>` : `<button type="button" class="wm-seal is-off" data-loja-go="escudo" title="sem ${esc(GEAR[k].name)}: comprar no Wallmarte">⚠️ sem ${esc(GEAR[k].name)}</button>`).join('')}</div>`;
}
// resumo para o escudo do topo: quantas coisas suas estão sem a proteção principal
export function shieldState(s) {
  NG.ensure(s);
  const miss = TP.unprotected(s, 'gen').length + TP.unprotected(s, 'rod').length + (s.cars || []).filter(c => L.breaks(c.model) && !c.lentTo && !on(c, 'frota')).length;
  const total = TP.darkBiz(s).length * 2 + (s.cars || []).filter(c => L.breaks(c.model) && !c.lentTo).length;
  return { miss, total };
}
// aba negócios: só o resumo e o atalho para a loja
function stormHTML(s) {
  const dark = TP.darkBiz(s), ok = dark.filter(([, x]) => on(x, 'gen') && on(x, 'rod')).length;
  return `<article class="glass biz-own biz-own--storm"><div class="biz-own__b"><h4>🛡️ proteção das empresas</h4>${stormHead(s)}
    <p class="small">${dark.length ? `${ok} de ${dark.length} ${dark.length === 1 ? 'empresa protegida' : 'empresas protegidas'} contra apagão e raio.` : 'Nenhuma empresa sua depende de energia.'} Gerador, para-raios, antifurto e birô de crédito se instalam em cada empresa.</p>
    <div class="row"><button class="btn btn--gold btn--sm" data-loja-go="escudo">🛒 ir ao Wallmarte</button></div></div></article>`;
}
export function escudoHTML(refresh = true) {
  const s = G.S; NG.ensure(s); if (refresh) wmStock();
  const fora = NG.here(s) !== 'br', P = COUNTRIES[NG.here(s)], fx = wmFx(s);
  const pTxt = k => { const g = GEAR[k]; return fx !== 1 && g.price ? priceTxt(k).replace(/R\$ [\d.]+/, brl(wmPrice(s, g.price))) : priceTxt(k); };
  const card = ([k, g]) => {
    const left = wm.left[k], out = left === 0, list = ['conta', 'pilha'].includes(g.per) ? null : targets(s, k), free = list?.filter(t => !on(t[2], k)) || [];
    const owned = g.per === 'conta' ? has(s, k) : g.per === 'pilha' ? silos(s) : list.length - free.length;
    const stock = left == null ? '' : `<span class="wm-stock${out ? ' is-out' : left <= 2 ? ' is-low' : ''}">${out ? 'esgotado hoje' : `${left} de ${STOCK} em estoque hoje`}</span>`;
    let buy;
    if (g.per === 'conta') buy = has(s, k) ? `<span class="wm-done">🛡️ contrato ativo na sua conta</span><button class="btn btn--glass btn--sm" data-biz="wmoff" data-id="${k}">📄 rescindir o contrato</button>` : `<button class="btn btn--gold wm-buy" data-biz="wm" data-id="${k}" ${out ? 'disabled' : ''}>🛒 comprar e instalar</button>`;
    else if (g.per === 'pilha') buy = `<button class="btn btn--gold wm-buy" data-biz="wm" data-id="${k}" ${out ? 'disabled' : ''}>🛒 ${silos(s) ? 'comprar mais um' : 'comprar'}</button>`;
    else if (!list.length) buy = `<p class="small muted wm-none">Você não tem ${({ empresa: 'empresa que dependa de energia', mercado: 'supermercado', banco: 'banco', terra: 'terra própria', maquina: 'trator, caminhão ou máquina agrícola' })[g.per]}.</p>`;
    else if (!free.length) buy = `<span class="wm-done">🛡️ instalado em ${list.length === 1 ? list[0][1] : `todas as ${list.length}`}</span>`;
    else buy = `<label class="field wm-where"><span>instalar em</span><select class="input" id="wm-t-${k}">${free.map(([v, lab, , p]) => `<option value="${esc(v)}">${esc(lab)} · ${brl(p)}</option>`).join('')}</select></label>
      <button class="btn btn--gold wm-buy" data-biz="wm" data-id="${k}" ${out ? 'disabled' : ''}>🛒 comprar e instalar</button>`;
    return `<article class="wm-card${owned ? ' is-own' : ''}"><div class="wm-card__ph" style="--img:${g.bg}"><span class="wm-card__ic" aria-hidden="true">${g.icon}</span>${owned ? `<span class="wm-card__badge">${g.per === 'pilha' ? `você tem ${owned}` : g.per === 'conta' ? 'instalado' : `em ${owned}`}</span>` : ''}</div>
      <div class="wm-card__b"><h4>${esc(g.name[0].toUpperCase() + g.name.slice(1))}</h4><p class="wm-price">${pTxt(k)}</p>${stock}<p class="small muted">${g.does}</p><div class="wm-card__buy">${buy}</div></div></article>`;
  };
  return `<div class="wm"><div><h3>🛒 ${esc(wmName(s))}</h3>${fora ? `<p class="small">🌎 A filial de ${esc(P.city)} importa, homologa na agência de energia de ${esc(P.name)} e instala em cada empresa sua daqui, com técnico local. Os preços seguem o custo de vida do país (${fx > 1 ? `${Math.round((fx - 1) * 100)}% acima` : fx < 1 ? `${Math.round((1 - fx) * 100)}% abaixo` : 'iguais'} do Brasil) e saem em ${esc(P.cur)}. Fazenda e criação ficam no Brasil: aqui só os equipamentos das empresas.</p>` : ''}<p class="muted small">Equipamentos para a sua empresa${fora ? '' : ' e a sua fazenda'}. ${STOCK} de cada item por dia para a cidade inteira (volta à meia-noite). Instalado conta 70% do preço no patrimônio. Equipamento instalado numa empresa, terra ou máquina não tem revenda; serviço contratado para a conta pode ser rescindido (multa de 30%).</p></div>
    ${stormHead(s)}
    ${Object.entries(SECS).filter(([sec]) => !fora || sec === 'empresas').map(([sec, label]) => `<h3 class="wm-sec">${label}</h3><div class="wm-grid">${Object.entries(GEAR).filter(([, g]) => g.sec === sec).map(card).join('')}</div>`).join('')}
    <p class="small muted">Sem gerador, o apagão para a empresa (os custos continuam). Sem para-raios, o raio queima o equipamento principal (placa OLT do provedor, freezers da lanchonete, câmaras frias do supermercado, quadro de energia do hotel) e ela fica parada até você comprar a peça nova, cerca de 20% do valor dela. Imobiliárias, usinas e bancos não param.</p></div>`;
}
// compra: confere tudo, tira 1 do estoque do dia no servidor e instala
async function wmBuy(k, b) {
  const s = G.S, g = GEAR[k]; if (!g || wm.busy) return;
  let obj = null, price = wmPrice(s, g.price || 0), where = 'na sua conta';
  if (!['conta', 'pilha'].includes(g.per)) {
    const v = $(`#wm-t-${k}`)?.value, t = targets(s, k).find(x => x[0] === v);
    if (!t) return say('Escolha onde instalar.', true);
    if (on(t[2], k)) return say(`${g.name} já está instalado em ${t[1]}.`, true);
    [, where, obj, price] = t; where = `em ${where}`;
  }
  if (g.per === 'conta' && has(s, k)) return say(`Você já tem ${g.name}.`, true);
  if (s.money < price) return say(`Dinheiro insuficiente: ${g.name} ${where} custa ${brl(price)}.`, true);
  if (!confirm(`Comprar ${g.name} ${where} por ${brl(price)}?\n\n${g.does}`)) return;
  wm.busy = true; b.disabled = true;
  try {
    if (Auth.account() && Auth.world()) {
      const { data, error } = await Auth.world().rpc('take_gear', { p_id: k });
      if (error && !/take_gear/.test(error.message || '')) return say('Não deu para falar com o Wallmarte agora. Tente de novo em instantes.', true);
      if (data === -1) { wm.left[k] = 0; G.render(); return say(`${g.name[0].toUpperCase() + g.name.slice(1)} esgotou hoje no Wallmarte. Volta à meia-noite.`, true); }
      if (typeof data === 'number' && data >= 0) wm.left[k] = data;
    }
    if (s.money < price) return say('Dinheiro insuficiente.', true);   // mudou enquanto falava com o servidor
    const err = install(s, k, obj, price); if (err) return say(err[0].toUpperCase() + err.slice(1), true);
    note(`${wmName(s)}: ${g.name} ${where}`, -price); save(); Auth.push?.().catch?.(() => {});
    say(`${g.icon} ${g.name[0].toUpperCase() + g.name.slice(1)} instalado ${where}. Já está valendo.`); confetti(40);
  } finally { wm.busy = false; G.render(); }
}

document.addEventListener('click', async e => {
  const b = e.target.closest('[data-biz]'); if (!b) return;
  const s = G.S, a = b.dataset.biz, id = b.dataset.id; let err = null, msg = '';
  if (a === 'buy' && NG.foreignBlock(s) && !Auth.HIDDEN.on) return say(`Visto de investidor: ${NG.foreignBlock(s)}`, true);
  if (a === 'buy' && locked()) return say(`Imigrante sem histórico não compra empresa: junte US$ ${int(NG.LOCK_USD)} trabalhando para abrir as marcas daqui.`, true);
  if (a === 'buy') { const C = CATS[b.dataset.cat].list[id], P = NG.SECTORS[b.dataset.cat] ? NG.priceOf(b.dataset.cat, id, s.month || 1) : C.price; if (NG.full(s, b.dataset.cat)) return say(NG.limitMsg(C.name, b.dataset.cat), true); if (!confirm(`Comprar a marca ${C.name} por ${brl(P)}? Ela é única no jogo: depois de sua, ninguém mais compra.${riskLines(b.dataset.cat).length ? `

ANTES DE COMPRAR

${riskTxt(b.dataset.cat)}` : ''}`)) return;
    if (s.money < P) return say('Dinheiro insuficiente para comprar a marca.', true);
    if (owners.ok) {
      if (!Auth.account()) return say('Entre com uma conta para comprar uma empresa: cada marca tem um dono só no jogo inteiro.', true);
      b.disabled = true;
      await Auth.push();   // o servidor confere o dinheiro do save da nuvem (compras-servidor.sql)
      let { data } = await Auth.sbClient().rpc('claim_company', { p_brand: id, p_name: profileOf().name });
      if (!['ok', 'taken', 'money'].includes(data)) { await new Promise(r => setTimeout(r, 1500)); await Auth.push(); ({ data } = await Auth.sbClient().rpc('claim_company', { p_brand: id, p_name: profileOf().name })); }   // falha de rede ou save ainda subindo: tenta mais uma vez sozinho
      if (data !== 'ok') { b.disabled = false; await refreshOwners(); G.render(); return say(data === 'taken' ? `Alguém comprou a ${C.name} antes de você!` : data === 'money' ? 'O Banco Central não encontrou esse dinheiro na sua conta. Espere o jogo salvar e tente de novo.' : 'Não deu para registrar a compra agora. Tente de novo.', true); }
      owners.map[id] = { brand: id, owner: Auth.account().id, owner_name: profileOf().name };
    }
    err = NG.buy(s, b.dataset.cat, id); if (err && owners.ok) Auth.sbClient().rpc('release_company', { p_brand: id }); if (!err) { if (NG.here(s) !== 'br') s.fbuyAt = Date.now(); note(`compra da marca ${C.name}`, -P); msg = `${C.name} agora é sua! Administre na aba negócios.`; confetti(60); } }
  if (a === 'labor') { const x = NG.find(s, b.dataset.cat, id), e = NG.laborPending(x, b.dataset.cat).find(v => v.id === b.dataset.ev); if (!x || !e) return render();
    const v = b.dataset.v, t = laborText(b.dataset.cat, x, e);
    if (v === 'nao' && !confirm(`Recusar o aumento?

${t.refuse}`)) return;
    (x.labor ??= {})[e.id] = v; note(v === 'sim' ? `${t.name}: aumento dado aos funcionários (${pctx(e.share)} ${(WHO[b.dataset.cat] || [, 'do faturamento'])[1]})` : `${t.name}: aumento recusado, ${pctx(e.quit)} da equipe pediu as contas`, 0);
    save(); render(); return say(v === 'sim' ? 'Aumento dado. A equipe segue completa e motivada.' : 'Aumento recusado: parte da equipe pediu as contas.', v !== 'sim'); }
  if (a === 'rehire') { const x = NG.find(s, b.dataset.cat, id); if (!x) return render();
    const cost = NG.laborRehireCost(s, b.dataset.cat, x), nm = NG.LISTS[b.dataset.cat]?.[x.brand]?.name || 'a empresa';
    if (!confirm(`Recontratar a equipe da ${nm}?\n\nCusto: ${brl(cost)}\nO faturamento volta ao normal.`)) return;
    const r = NG.laborRehire(s, b.dataset.cat, id); if (typeof r === 'string') return say(r, true);
    note(`${nm}: equipe recontratada`, -r.cost); save(); render(); return say('Equipe recontratada: o faturamento volta ao normal.'); }
  if (a === 'cyber') { const c = b.dataset.cat, x = NG.find(s, c, id); if (!x) return render(); const fee = NG.cyberFee(c, x), sal = NG.cyberSal(c, { ...x, cyber: 1 });
    if (!confirm(`Contratar a equipe de cibersegurança da ${NG.LISTS[c][x.brand].name}?

Contratação: ${brl(fee)}
Salário: ${brl(sal)} por mês

A equipe leva 12 meses do mundo para conhecer os sistemas e ficar pronta.`)) return;
    const r = CB.hire(s, c, id); if (typeof r === 'string') err = r; else { note(`contratação da equipe de cibersegurança: ${NG.LISTS[c][x.brand].name}`, -r.value); msg = 'Equipe contratada. Fica pronta em 12 meses do mundo.'; } }
  if (a === 'cyberoff') { const c = b.dataset.cat, x = NG.find(s, c, id); if (!x || !confirm('Dispensar a equipe de cibersegurança? A contratação não é devolvida e, para ter de novo, paga outra vez.')) return; err = CB.fire(s, c, id); if (!err) msg = 'Equipe dispensada.'; }
  if (a === 'repair') { const x = NG.find(s, b.dataset.cat, id); if (!x?.burnt || !confirm(`${x.burnt.quebra ? 'Comprar a peça nova para' : 'Comprar'} ${x.burnt.part}${x.burnt.quebra ? '' : ' novos'} por ${brl(TP.fixCost(s, b.dataset.cat, x))}?\n\nA empresa volta a faturar no próximo mês.`)) return; const part = x.burnt.part, r = TP.repair(s, b.dataset.cat, id); if (typeof r === 'string') err = r; else { note(`reparo depois do raio: ${part} da ${NG.LISTS[b.dataset.cat]?.[x.brand]?.name || 'empresa'}`, -r.value); msg = 'Peça trocada. A empresa volta a faturar no próximo mês.'; } }
  if (a === 'mec') { const x = NG.find(s, 'montadora', id); if (!x || !confirm(`Contratar a equipe de mecânicos industriais da ${NG.LISTS.montadora[x.brand]?.name}?

Salário: ${brl(NG.fabSal(x))} por mês (uma equipe por linha de montagem).

Com eles, a chance de quebra cai de ${Math.round(NG.FAB.risk * 100)}% para ${Math.round(NG.FAB.riskMec * 100)}% ao mês, e quando quebra eles mesmos consertam (${Math.round(NG.FAB.fix * 100)}% de chance por mês), sem você comprar a peça.`)) return; x.mec = true; msg = '🔧 Mecânicos industriais contratados: a linha de montagem está em boas mãos.'; }
  if (a === 'mecoff') { const x = NG.find(s, 'montadora', id); if (!x || !confirm(`Dispensar os mecânicos industriais? A chance de quebra volta para ${Math.round(NG.FAB.risk * 100)}% ao mês.`)) return; delete x.mec; msg = 'Mecânicos dispensados.'; }
  if (a === 'wm') return wmBuy(id, b);
  if (a === 'wmoff') {   // rescisão do contrato de serviço (fisioterapia, usina solar, biossegurança): multa de 30%, devolve 70%
    const g = GEAR[id], paidV = Number(s.storm?.[id]) || g?.price || 0, back = Math.round(paidV * RESALE), fee = paidV - back;
    if (!confirm(`Rescindir o contrato de ${g.name}?\n\nCláusula 9ª (rescisão antecipada): a prestadora retém ${brl(fee)} de multa rescisória (${Math.round((1 - RESALE) * 100)}%) e devolve ${brl(back)} para a sua carteira.\n\nA partir de agora você fica sem o serviço: ${g.does}`)) return;
    const r = rescind(s, id); if (r.err) return say(r.err[0].toUpperCase() + r.err.slice(1), true);
    note(`Wallmarte: rescisão do contrato de ${g.name} (multa rescisória de ${brl(fee)} retida pela prestadora)`, r.value);
    say(`📄 Contrato de ${g.name} rescindido. ${brl(r.value)} voltaram para a sua carteira.`); save(); G.render(); return;
  }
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
