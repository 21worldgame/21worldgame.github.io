// Granja de frangos de corte (regras puras): compra o galpão, aloja os pintinhos, eles engordam mês a mês e você vende o lote.
// Lógica de verdade da avicultura: lote único por galpão ("todos dentro, todos fora"), ração é o maior custo, conversão alimentar
// (kg de ração por kg de frango) depende do galpão, mortalidade, vacina e o ponto certo de abate (~2,8 kg no 2º mês).
import { mult, bonus } from './perks.js';
import { has as hasGear } from './gear.js';
export const HOUSES = {
  pequeno: { label: 'galpão pequeno', cap: 5000, price: 450000, mort: 0.03, conv: 1.85, heat: true, energy: 0.35, img: 'granja-galpao' },
  convencional: { label: 'galpão convencional', cap: 15000, price: 1300000, mort: 0.025, conv: 1.75, heat: true, energy: 0.4, img: 'granja-aviario' },
  climatizado: { label: 'galpão climatizado (dark house)', cap: 30000, price: 2800000, mort: 0.015, conv: 1.62, heat: false, energy: 0.55, img: 'granja-frangos' },
};
export const PRICES = { pintinho: 4, frango: 5.9, racao: 1.75 };   // frango vivo ~R$ 5,90/kg (resfriado a R$ 8,29 no atacado, Cepea out/2026, com 72% de carcaça); ração com milho a R$ 64 a saca
export const WEIGHT = [0.045, 1.3, 2.8, 3.5, 3.8];                       // peso médio (kg) por mês de idade
export const VACCINE = 0.25;                                              // R$ por pintinho
export const FEE = 0.01;                                                  // taxa do frigorífico
export const HOUSE_DEPREC = 0.005, HOUSE_RESALE = 0.9;

export function ensure(s) {
  s.granja ??= { houses: [], lots: [] };
  s.granja.houses = (s.granja.houses || []).filter(h => h && HOUSES[h.type]); s.granja.lots = (s.granja.lots || []).filter(Boolean);
  for (const [arr, p] of [[s.granja.houses, 'g'], [s.granja.lots, 'l']]) { const ids = new Set(); for (const x of arr) { if (ids.has(x.id)) { const old = x.id; x.id = `${p}${(s.nextId = (s.nextId || 1) + 1)}`; if (p === 'g') { const l = s.granja.lots.find(l => l.house === old && !arr.includes(l)); if (l) l.house = x.id; } } ids.add(x.id); } }   // galpão de tipo que não existe mais não quebra a tela
  s.prices ??= {};
  for (const [k, v] of Object.entries(PRICES)) s.prices[k] ??= v;
  return s.granja;
}
export const kgAt = age => WEIGHT[Math.min(age, WEIGHT.length - 1)];
export const lotOf = (s, hid) => ensure(s).lots.find(l => l.house === hid);
export const lotValue = (s, l) => Math.round(l.birds * kgAt(l.age) * (s.prices.frango || PRICES.frango) * (1 - FEE) * mult(s, 'frango'));   // chapéu de granjeiro: +8%
export const granjaValue = s => (s.granja?.houses || []).reduce((t, h) => t + h.value, 0) + (s.granja?.lots || []).reduce((t, l) => t + lotValue(s, l), 0);

export function buyHouse(s, type) {
  const H = HOUSES[type]; ensure(s);
  if (!H) return 'galpão inválido.';
  if (H.price > s.money) return 'dinheiro insuficiente para construir o galpão.';
  s.money -= H.price;
  s.granja.houses.push({ id: `g${(s.nextId = (s.nextId || 1) + 1)}`, type, value: H.price });
  return null;
}
export function sellHouse(s, hid) {
  const g = ensure(s), h = g.houses.find(x => x.id === hid);
  if (!h) return { err: 'galpão não encontrado.' };
  if (lotOf(s, hid)) return { err: 'venda o lote de frangos antes de vender o galpão.' };
  const v = Math.round(h.value * HOUSE_RESALE);
  g.houses = g.houses.filter(x => x !== h); s.money += v;
  return { amount: v };
}
// alojar pintinhos (só com o galpão vazio)
export const housingCost = (s, birds, vac) => Math.round(birds * ((s.prices.pintinho || PRICES.pintinho) * mult(s, 'animais') + (vac ? VACCINE : 0)));   // coleção Pecuária: −15%
export function house(s, hid, birds, vac = true) {
  const g = ensure(s), h = g.houses.find(x => x.id === hid);
  if (!h) return { err: 'galpão não encontrado.' };
  if (lotOf(s, hid)) return { err: 'o galpão já tem um lote. Venda antes de alojar outro.' };
  birds = Math.floor(Number(birds) || 0);
  if (birds < 100) return { err: 'aloje pelo menos 100 pintinhos.' };
  if (birds > HOUSES[h.type].cap) return { err: `esse galpão comporta até ${HOUSES[h.type].cap.toLocaleString('pt-BR')} aves.` };
  const cost = housingCost(s, birds, vac);
  if (cost > s.money) return { err: 'dinheiro insuficiente para os pintinhos.' };
  s.money -= cost;
  g.lots.push({ id: `l${(s.nextId = (s.nextId || 1) + 1)}`, house: hid, birds, start: birds, age: 0, vac: !!vac, events: [], cost });
  return { cost, birds };
}
export function sellLot(s, lid) {
  const g = ensure(s), l = g.lots.find(x => x.id === lid);
  if (!l) return { err: 'lote não encontrado.' };
  if (l.age < 1) return { err: 'os pintinhos ainda não têm peso de venda: espere pelo menos 1 mês.' };
  const v = lotValue(s, l);
  g.lots = g.lots.filter(x => x !== l); s.money += v;
  return { amount: v, lot: l, cost: l.cost || 0, profit: l.cost ? v - l.cost : null };
}

// um mês do mundo: crescem, comem, alguns morrem; eventos de doença e calor
export function monthly(s, rng = Math.random) {
  const g = ensure(s), out = [], add = (txt, val = 0) => { s.money += val; out.push({ txt, val: Math.round(val * 100) / 100 }); };
  for (const h of g.houses) h.value = Math.round(h.value * (1 - HOUSE_DEPREC));
  for (const l of g.lots) {
    const H = HOUSES[g.houses.find(x => x.id === l.house)?.type] || HOUSES.pequeno;
    const gain = kgAt(l.age + 1) - kgAt(l.age), conv = H.conv * (l.age >= 2 ? 1.45 : 1);          // passou do ponto: come muito e engorda pouco
    const feed = Math.round(l.birds * gain * conv * (s.prices.racao || PRICES.racao));
    add(`granja: ração do ${l.age + 1}º mês do lote (${l.birds.toLocaleString('pt-BR')} aves)`, -feed);
    add(`granja: energia${hasGear(s, 'solar') ? ' (com usina solar)' : ''}, cama e mão de obra`, -Math.round(l.birds * H.energy * (hasGear(s, 'solar') ? 0.85 : 1)));   // energia ~metade da linha: solar corta 30% dela
    if (l.cost != null) l.cost += feed + Math.round(l.birds * H.energy);
    let dead = l.birds * Math.max(0, H.mort + bonus(s, 'perda'));
    if (rng() < (l.vac ? 0.01 : 0.05) * (hasGear(s, 'bio') ? 1 / 3 : 1)) { const d = l.birds * (l.vac ? 0.05 : 0.2); dead += d; l.events.push('doença'); add(`granja: surto de doença no lote${l.vac ? ' (a vacina segurou boa parte)' : ' sem vacina'}: ${Math.round(d).toLocaleString('pt-BR')} aves perdidas`); }
    if (H.heat && rng() < 0.06) { const d = l.birds * 0.06; dead += d; l.events.push('calor'); add(`granja: onda de calor no galpão: ${Math.round(d).toLocaleString('pt-BR')} aves perdidas`); }
    l.birds = Math.max(0, Math.round(l.birds - dead));
    l.age++;
  }
  g.lots = g.lots.filter(l => l.birds > 0);
  return out;
}
