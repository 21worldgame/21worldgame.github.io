// Laboratório clandestino (regras puras, sem DOM nem rede). ÚNICO no jogo: o servidor guarda o dono sem mostrar quem é
// (supabase/laboratorio.sql). Fabrica defensivo agrícola sem registro, a "Fórmula", em três purezas.
// A Fórmula fica em s.formula (galões) e QUALQUER jogador pode ter: barateia o plantio (logic.plant) e se negocia entre
// jogadores como produto (trade.js / shop.js). O dono também vende ao atravessador, que paga em dinheiro SUJO (s.sujo):
// ele não conta no patrimônio e só entra na carteira lavado aos poucos pelas empresas de fachada (teto do servidor:
// teto-dinheiro.sql deixa o patrimônio subir só ~R$ 9 mi/h + 10% dele, por isso a lavagem tem teto por mês).
// Calor (0 a 100) = atenção da Polícia Federal. A partir de 70 a batida pode vir em qualquer fechamento.

export const PRICE = 20e6, RESALE = 0.4;            // preço de referência das reformas · passar o ponto devolve 40% do investido, em dinheiro sujo
// v369: o preço do ponto vem do servidor (lab_price em laboratorio.sql: R$ 60 mi + 3%/dia, ou 40% do mais rico). As reformas acompanham.
export const BUY = { f_ouro: 2070, f_prata: 1380, f_bronze: 690 };   // mercado paralelo: o que o Atravessador paga + 15% (igual a lab_street_buy)
export const LEVELS = [null,
  { name: 'Barracão no sítio', cap: 150, fixed: 150000, heat: 1, bonus: 0, price: 0, desc: 'Um barracão de fundo de sítio, longe da estrada. Bancada, dois tanques e um gerador.' },
  { name: 'Galpão com exaustão', cap: 400, fixed: 310000, heat: 0.8, bonus: 2, price: 10e6, desc: 'Galpão alugado em nome de laranja, com exaustores, reator de inox e controle de temperatura.' },
  { name: 'Planta sob a fachada', cap: 900, fixed: 540000, heat: 0.6, bonus: 4, price: 25e6, desc: 'Linha de produção escondida embaixo de uma empresa de verdade, com doca própria e filtros de cheiro.' },
];
// purezas: quanto do custo do plantio cada galão tira (cut) e quanto o atravessador paga (street)
export const GRADES = {
  f_ouro: { name: 'Fórmula Ouro', min: 95, cut: 0.15, street: 1800, color: '#facc15' },
  f_prata: { name: 'Fórmula Prata', min: 85, cut: 0.10, street: 1200, color: '#cbd5e1' },
  f_bronze: { name: 'Fórmula Bronze', min: 0, cut: 0.05, street: 600, color: '#d97706' },
};
export const ORDER = ['f_ouro', 'f_prata', 'f_bronze'];
export const isFormula = g => !!GRADES[g];
export const gradeOf = pur => (pur >= 95 ? 'f_ouro' : pur >= 85 ? 'f_prata' : 'f_bronze');
export const REAGENT = 400;                           // R$ por galão: princípio ativo contrabandeado, solvente e embalagem
export const PACE = {
  discreto: { label: 'na moita', out: 0.5, heat: 0.3, desc: 'metade da produção, quase sem movimento de caminhão' },
  normal: { label: 'normal', out: 1, heat: 1, desc: 'produção cheia do nível' },
  turbo: { label: 'a todo vapor', out: 1.3, heat: 2, desc: '30% a mais de galões, o dobro de atenção da Federal' },
};
export const GUARD = [
  { label: 'sem olheiro', cost: 0, cool: 3 },
  { label: 'olheiros na estrada', cost: 150000, cool: 5 },
  { label: 'contenção completa', cost: 380000, cool: 8 },
];
export const WASH = { base: 250000, perBiz: 120000, max: 700000, fee: 0.18 };   // por mês · cada empresa de fachada · teto · taxa do doleiro
export const DOSE = 15000;                            // cada galão cobre R$ 15 mil do custo do plantio
export const COOK_GAP = 20 * 60000, SEAL = 6 * 36e5;  // nova síntese a cada 20 min reais · laboratório lacrado por 6 h depois da batida
export const RAID_AT = 70, FINE = 0.1;                // calor a partir do qual a PF pode bater · multa e advogados: 10% do investido
export const STREET_HEAT = 1.5, WASH_HEAT = 0.6;      // calor por R$ 1 mi vendido ao atravessador / lavado

export const ensure = s => { s.formula ??= {}; s.sujo ??= 0; return s.lab; };
export const galoes = s => ORDER.reduce((t, g) => t + Math.max(0, s.formula?.[g] || 0), 0);
export const box = (s, g) => (isFormula(g) ? (s.formula ??= {}) : (s.stock ??= {}));   // onde fica o produto (trade.js e shop.js)
export const bizCount = (s, cats) => cats.reduce((t, c) => t + (s.biz?.[c]?.length || 0), 0);
export const washCap = (s, nBiz = 0) => Math.min(WASH.max, WASH.base + WASH.perBiz * nBiz);
export const heatZone = h => (h >= 90 ? { k: 'na mira', c: 'bad' } : h >= RAID_AT ? { k: 'na cola', c: 'bad' } : h >= 40 ? { k: 'farejando', c: 'lab-warn' } : { k: 'na moita', c: 'good' });
export const raidChance = h => (h < RAID_AT ? 0 : 0.5 * ((h - RAID_AT) / (100 - RAID_AT)) ** 2);
export const sealed = (s, now = Date.now()) => !!s.lab && now < (s.lab.sealedUntil || 0);
// v368: manter fica mais caro a cada dia real com o ponto (propina, aluguel do laranja e gente para calar): +5% por dia, até 1,5x
export const GROW = { perDay: 0.05, max: 1.5 };
export const ownedDays = (s, now = Date.now()) => (s.lab ? Math.max(0, (now - (s.lab.since || now)) / 864e5) : 0);
export const costGrowth = (s, now = Date.now()) => Math.min(GROW.max, 1 + GROW.perDay * ownedDays(s, now));
export const fixedCost = (s, now = Date.now()) => (s.lab ? Math.round((LEVELS[s.lab.lvl].fixed + GUARD[s.lab.guard || 0].cost) * costGrowth(s, now)) : 0);
export const output = s => (s.lab ? Math.round(LEVELS[s.lab.lvl].cap * PACE[s.lab.pace || 'normal'].out) : 0);

export function buy(s, price, now = Date.now()) {
  if (s.lab) return 'o laboratório já é seu.';
  if (!(price > 0)) return 'o contato não passou o preço.';
  if (s.money < price) return 'dinheiro insuficiente.';
  s.money -= price; ensure(s);
  s.lab = { lvl: 1, heat: 5, pur: 0, pace: 'normal', guard: 0, made: 0, street: 0, washed: 0, raids: 0, flood: 0, since: now, invested: price, k: price / PRICE };
  return null;
}
export const upPrice = (s, lvl) => Math.round((LEVELS[lvl]?.price || 0) * (s.lab?.k || 1));   // reforma no tamanho do preço pago pelo ponto
// comprou do mercado paralelo: os galões entram no estoque (inventário)
export function addGal(s, g, q) { ensure(s); s.formula[g] = (s.formula[g] || 0) + q; }
export function upgrade(s) {
  const L = s.lab, nx = L && LEVELS[L.lvl + 1];
  if (!nx) return 'o laboratório já está no último nível.';
  if (sealed(s)) return 'o laboratório está lacrado pela Polícia Federal.';
  const p = upPrice(s, L.lvl + 1);
  if (s.money < p) return 'dinheiro insuficiente para a reforma.';
  s.money -= p; L.lvl++; L.invested += p; return null;
}
// síntese (mini-jogo): score de 0 a 1 vira a pureza dos próximos lotes. O equipamento melhor dá bônus.
export function cook(s, score, now = Date.now()) {
  const L = s.lab; if (!L) return { err: 'você não tem laboratório.' };
  if (sealed(s, now)) return { err: 'o laboratório está lacrado pela Polícia Federal.' };
  if (now - (L.cookAt || 0) < COOK_GAP) return { err: 'o reator ainda está esfriando.' };
  const sc = Math.max(0, Math.min(1, Number(score) || 0));
  L.pur = Math.round(Math.min(99.6, 62 + 35 * sc + LEVELS[L.lvl].bonus) * 10) / 10; L.cookAt = now;
  return { pur: L.pur, grade: gradeOf(L.pur) };
}
// atravessador: paga em dinheiro sujo. Quanto mais galão você despeja na rede, menos ele paga (flood cai 30% a cada mês)
export const streetPrice = (s, g) => Math.round(GRADES[g].street / (1 + (s.lab?.flood || 0) / 6000));
export function sellStreet(s, g, qty) {
  const L = s.lab; if (!L) return { err: 'só o dono do laboratório tem o contato do atravessador.' };
  if (sealed(s)) return { err: 'com o laboratório lacrado o atravessador sumiu.' };
  qty = Math.floor(Number(qty) || 0); if (!GRADES[g] || qty <= 0) return { err: 'quantidade inválida.' };
  if ((s.formula?.[g] || 0) < qty) return { err: 'você não tem essa quantidade.' };
  const v = streetPrice(s, g) * qty;
  s.formula[g] -= qty; s.sujo = (s.sujo || 0) + v; L.street += v; L.flood = (L.flood || 0) + qty;
  L.heat = Math.min(100, L.heat + v / 1e6 * STREET_HEAT);
  return { value: v };
}
export function setPace(s, p) { if (s.lab && PACE[p]) s.lab.pace = p; }
export function setGuard(s, n) { if (s.lab && GUARD[n]) s.lab.guard = n; }
// passar o ponto: o comprador paga em dinheiro sujo, que continua sendo lavado depois
export function sell(s) {
  if (!s.lab) return 0;
  const v = Math.round(s.lab.invested * RESALE); s.sujo = (s.sujo || 0) + v; delete s.lab; return v;
}

// fechamento do mês. nBiz = empresas de fachada (negocios.js). Custos saem primeiro do dinheiro sujo.
export function monthly(s, nBiz = 0, rng = Math.random, now = Date.now()) {
  const L = s.lab, out = [], add = (txt, val = 0, extra) => { s.money += val; out.push({ txt, val: Math.round(val * 100) / 100, ...extra }); };
  if (!L && !(s.sujo > 0)) return out;
  ensure(s);
  const pay = (txt, v) => { const d = Math.min(s.sujo, v); s.sujo -= d; if (v - d > 0) add(txt, -(v - d)); };
  if (L) {
    if (sealed(s, now)) out.push({ txt: 'laboratório lacrado pela Polícia Federal: nada produz', val: 0 });
    else {
      pay('laboratório: aluguel do barracão, gerador, arrego e olheiros', fixedCost(s, now));
      if (L.pur > 0) {
        const q = Math.max(0, Math.round(output(s) * (0.9 + rng() * 0.2))), g = gradeOf(L.pur);
        pay('laboratório: insumo da fronteira, solvente e galões', q * REAGENT);
        s.formula[g] = (s.formula[g] || 0) + q; L.made += q;
        L.heat += q / 100 * LEVELS[L.lvl].heat * PACE[L.pace || 'normal'].heat;
        L.pur = Math.max(60, Math.round((L.pur - 0.3) * 10) / 10);   // o reator perde a calibragem devagar
        out.push({ txt: `laboratório: ${q} galões de ${GRADES[g].name} (pureza ${String(L.pur).replace('.', ',')}%)`, val: 0 });
      } else out.push({ txt: 'laboratório parado: a Cozinha ainda não acertou o primeiro lote', val: 0 });
    }
    L.flood = Math.round((L.flood || 0) * 0.7);
  }
  // lavagem: as empresas de fachada passam o dinheiro sujo para a carteira, com a taxa do doleiro
  const w = Math.min(s.sujo, washCap(s, nBiz));
  if (w > 0) {
    s.sujo -= w; add('receita extra das empresas (consultoria e serviços)', w * (1 - WASH.fee));
    if (L) { L.washed += w; L.heat += w / 1e6 * WASH_HEAT; }
  }
  if (L) {
    L.heat = Math.max(0, Math.min(100, L.heat - GUARD[L.guard || 0].cool));
    if (!sealed(s, now) && rng() < raidChance(L.heat)) out.push(...raid(s, now));
  }
  return out;
}
// batida da Polícia Federal: leva os galões e o dinheiro sujo, multa, desce um nível e lacra o laboratório
export function raid(s, now = Date.now()) {
  const L = s.lab; if (!L) return [];
  const gal = galoes(s), dirty = Math.round(s.sujo || 0), fine = Math.min(Math.max(0, s.money), Math.round(L.invested * FINE));
  for (const g of ORDER) s.formula[g] = 0;
  s.sujo = 0; s.money -= fine;
  L.lvl = Math.max(1, L.lvl - 1); L.heat = 25; L.pur = Math.min(L.pur, 80); L.sealedUntil = now + SEAL; L.raids++;
  L.lastRaid = { at: now, gal, dirty, fine };
  return [{ txt: 'honorários de advogados e fiança', val: -fine, raid: true }];
}

// plantio com Fórmula (logic.plant): cada galão cobre R$ DOSE do custo, a de maior pureza primeiro. apply = tira do estoque
export function plantSave(s, cost, apply = false) {
  if (s.formulaOff || !(cost > 0)) return { save: 0, gal: 0 };
  let left = cost, save = 0, gal = 0;
  for (const g of ORDER) {
    const have = Math.max(0, s.formula?.[g] || 0), n = Math.min(have, Math.ceil(left / DOSE));
    if (!n) continue;
    const covered = Math.min(left, n * DOSE);
    save += covered * GRADES[g].cut; left -= covered; gal += n;
    if (apply) s.formula[g] -= n;
    if (left <= 0) break;
  }
  return { save: Math.round(save), gal };
}
