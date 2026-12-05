import { T } from './tune.js';
import { good as cycleGood } from './ciclo.js';
import { value as cardValue } from './cards.js';
import { value as suinosValue, PRICES as SU_PRICES } from './suinos.js';
import { value as pescaValue } from './pesca.js';
import { value as bizValue } from './negocios.js';
import { value as stormGearValue, on as gearOn } from './gear.js';
import { value as minaValue, EQUIP as MINE_EQUIP } from './mina.js';
import * as PK from './perks.js';
import { plantSave } from './lab.js';
import { total as investTotal } from './invest.js';
import { granjaValue, PRICES as GR_PRICES } from './granja.js';
import { orchardValue } from './pomar.js';
import { caneValue } from './cana.js';
import { plantValue } from './abate.js';
// Regras puras do 21 World (sem DOM) — usadas pelo jogo e pelo test.mjs.
import { animalsValue } from './stable.js';
export const CHIP = 2;            // 1 ficha = R$ 2 (era R$ 10 até 24/11/2026: passe e prêmios em fichas enriqueciam demais)
export const HOUSE_FEE = 0.05;    // taxa do cassino sobre o pote
export const MARKET_FEE = 0.01;   // taxa do mercado sobre vendas
export const BANK_RATE = 0.018;   // juros do banco ao mês: empréstimo com terra de garantia (vida real, Selic 13,75% em nov/2026)
// agiota: quem pega com ele é quem o banco não atende. Paga o banco + 1 ponto + o risco dele (calote ao mês) com 10% de folga.
// Com calote o cobrador ainda recupera RECOVER do saldo, então emprestar dá lucro esperado: rate - risk * (1 - RECOVER) > 0.
export const RECOVER = 0.25;
// v216: aperto do crédito às 17:00 de 24/11/2026 (Banco Central sobe a Selic de surpresa): juros do banco de 1,8% para 3,2% ao mês,
// inclusive nos contratos que já existem (todos pós-fixados), e a garantia vale menos (terra 50% -> 30%, gado 20% -> 10%)
export const SQUEEZE_AT = Date.UTC(2026, 10, 24, 20, 0), SQUEEZE_RATE = 0.032;
export const squeezed = (t = Date.now()) => t >= SQUEEZE_AT;
export const bankRate = (t = Date.now()) => (squeezed(t) ? SQUEEZE_RATE : BANK_RATE);
export function squeezeLoans(s, t = Date.now()) { let n = 0; if (squeezed(t)) for (const l of s.loans || []) { const r = +(SQUEEZE_RATE * PK.mult(s, 'loan')).toFixed(4); if (!l.from && l.rate < r) { l.rate = r; n++; } } return n; }
export const agiotaRate = risk => +(BANK_RATE + 0.01 + risk * 1.1).toFixed(3);
export const lendEdge = b => b.rate - b.risk * (1 - RECOVER);   // lucro esperado ao mês por real emprestado
export const KG_ARROBA = 15;
export const RENT_PAY = 0.004;    // arrendamento pago ao mês, sobre o valor da terra
export const RENT_RAISE = 0.08;      // reajuste do aluguel a cada 12 meses de contrato
export const RENT_SHARE = 0.15;      // parte da safra que vai para o dono em terra arrendada
export const RENT_INPUTS = 1.2;      // plantar em terra arrendada custa 20% mais (insumos e máquina por conta do arrendatário)
export const RENT_CREDIT = 0.5;     // metade do aluguel já pago abate o preço se o arrendatário comprar
export const RENT_CREDIT_CAP = 0.4; // o abatimento nunca passa de 40% do valor da terra
export const RENT_GET = 0.0035;   // arrendamento recebido (o arrendatário NPC negocia um pouco abaixo)
export const RENT_FRIEND = 0.0042;   // amigo arrenda sua terra parada pagando 20% mais que o arrendatário de fora

const SUITS = ['♠', '♥', '♦', '♣'];
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

export function newDeck(rng = Math.random) {
  const d = [];
  for (const s of SUITS) for (const r of RANKS) d.push({ r, s });
  for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [d[i], d[j]] = [d[j], d[i]]; }
  return d;
}

export function handValue(cards) {
  let total = 0, aces = 0;
  for (const c of cards) {
    if (c.r === 'A') { total += 11; aces++; }
    else total += ['J', 'Q', 'K'].includes(c.r) ? 10 : Number(c.r);
  }
  while (total > 21 && aces) { total -= 10; aces--; }
  return total;
}

// NPC pede carta abaixo do seu limite (16–17, varia por personalidade)
export function playBot(hand, deck, limit = 17) {
  while (handValue(hand) < limit) hand.push(deck.pop());
  return hand;
}

// seats: [{bet, value}] → pagamento bruto de cada assento (fichas)
export function settle(seats, fee = HOUSE_FEE) {
  const pot = seats.reduce((a, s) => a + s.bet, 0);
  const net = Math.floor(pot * (1 - fee));
  const alive = seats.filter(s => s.value <= 21);
  if (!alive.length) return seats.map(s => Math.floor(s.bet * (1 - fee))); // todos estouraram: devolve menos a taxa
  const best = Math.max(...alive.map(s => s.value));
  const winners = seats.filter(s => s.value === best).length;
  return seats.map(s => (s.value === best ? Math.floor(net / winners) : 0));
}

// ---------- economia ----------
// preço/ha de mercado por região (2026; Scot Consultoria: média nacional ~R$ 40 mil/ha). Lote à venda = este preço ± 15%
// lat/lon: centro de uma zona agrícola real de cada região (o lote cai num raio de ~25 km)
export const REGIONS = [
  { name: 'várzea, tocantins', uf: 'to', perHa: 15000, use: 'pasto', lat: -10.79, lon: -49.62, city: 'Lagoa da Confusão', desc: 'Várzea do rio Javaés que alaga na chuva: campo nativo e braquiária para cria de bezerro.' },
  { name: 'cerrado, goiás', uf: 'go', perHa: 55000, use: 'lavoura', lat: -17.75, lon: -51.05, city: 'Rio Verde', desc: 'Chapada de solo vermelho corrigido e chuva certa de outubro a abril: soja no verão e milho safrinha. Tudo é lavoura, não tem capim para boi.' },
  { name: 'pastagem, mato grosso do sul', uf: 'ms', perHa: 25000, use: 'pasto', lat: -20.44, lon: -53.76, city: 'Ribas do Rio Pardo', desc: 'Areia e braquiária a perder de vista, com córrego em quase todo retiro: recria e engorda de nelore.' },
  { name: 'terra roxa, paraná', uf: 'pr', perHa: 75000, use: 'lavoura', lat: -24.95, lon: -53.45, city: 'Cascavel', desc: 'Terra roxa profunda e fértil, chuva bem distribuída: soja no verão e milho safrinha. Terra cara demais para virar pasto.' },
  { name: 'chapadão, mato grosso', uf: 'mt', perHa: 45000, use: 'lavoura', lat: -12.55, lon: -55.75, city: 'Sorriso', desc: 'Chapadão plano do médio-norte, máquina de ponta a ponta: a capital da soja, com milho safrinha atrás. Nem um pé de capim.' },
  { name: 'sul de minas', uf: 'mg', perHa: 55000, use: 'café', lat: -21.37, lon: -45.51, city: 'Três Pontas', desc: 'Morros a 900 m de altitude e clima ameno: café arábica de montanha, pé ao lado de pé, colhido de maio a setembro. Sem pasto e sem lavoura de grão.' },
  { name: 'oeste da bahia', uf: 'ba', perHa: 30000, use: 'lavoura', lat: -12.1, lon: -45.8, city: 'Luís Eduardo Magalhães', desc: 'Chapada do Urucuia, plana e aberta, com pivô de irrigação: soja e milho em áreas grandes e mecanizadas. Sem pasto.' },
  { name: 'sudeste do pará', uf: 'pa', perHa: 12000, use: 'pasto', lat: -7.1, lon: -49.95, city: 'Xinguara', desc: 'Mata aberta há décadas para braquiária: terra de cria e engorda de nelore, com chuva farta no inverno amazônico.' },
  { name: 'interior de são paulo', uf: 'sp', perHa: 90000, use: 'lavoura', lat: -21.18, lon: -47.81, city: 'Ribeirão Preto', desc: 'Terra roxa com usina e indústria de suco por perto: soja, milho, cana e laranja. O pasto daqui virou canavial faz tempo.' },
  { name: 'oeste paulista', uf: 'sp', perHa: 40000, use: 'pasto', lat: -22.12, lon: -51.39, city: 'Presidente Prudente', desc: 'Solo arenoso do Pontal com pasto antigo de engorda; o Paranapanema garante a água do gado.' },
  { name: 'serra gaúcha', uf: 'rs', perHa: 60000, use: 'lavoura', lat: -29.17, lon: -51.52, city: 'Bento Gonçalves', desc: 'Encosta de basalto com frio e geada: lavoura pequena de milho e soja entre os parreirais. Morro íngreme, sem campo para gado.' },
  { name: 'planalto gaúcho', uf: 'rs', perHa: 75000, use: 'lavoura', lat: -28.26, lon: -52.41, city: 'Passo Fundo', desc: 'Coxilhas de plantio direto: soja no verão e milho na primavera, palha cobrindo o chão o ano inteiro. Sem pasto.' },
  { name: 'campanha gaúcha', uf: 'rs', perHa: 30000, use: 'pasto', lat: -31.33, lon: -54.1, city: 'Bagé', desc: 'Campo nativo do pampa, sem mato: pecuária de corte de hereford e angus, com sanga e açude.' },
  { name: 'oeste catarinense', uf: 'sc', perHa: 50000, use: 'lavoura', lat: -27.1, lon: -52.62, city: 'Chapecó', desc: 'Propriedade pequena em relevo ondulado: milho e soja para a ração das granjas de frango e porco. A terra é toda de lavoura.' },
  { name: 'campos gerais, paraná', uf: 'pr', perHa: 90000, use: 'lavoura', lat: -24.79, lon: -50.01, city: 'Castro', desc: 'Planalto frio de plantio direto: soja e milho com produtividade de primeira. O campo nativo virou lavoura.' },
  { name: 'triângulo mineiro', uf: 'mg', perHa: 55000, use: 'lavoura', lat: -19.75, lon: -47.93, city: 'Uberaba', desc: 'Cerrado plano entre o Rio Grande e o Paranaíba: soja, milho e cana para as usinas. Terra de lavoura, sem capim.' },
  { name: 'cerrado mineiro', uf: 'mg', perHa: 55000, use: 'café', lat: -18.94, lon: -46.99, city: 'Patrocínio', desc: 'Chapada a 1.000 m com inverno seco: café arábica mecanizado, em linha, com denominação de origem. Só café, sem pasto.' },
  { name: 'montanhas capixabas', uf: 'es', perHa: 45000, use: 'café', lat: -20.34, lon: -41.13, city: 'Venda Nova do Imigrante', desc: 'Serra fria e úmida: café de montanha em lavoura pequena, colhido à mão. Morro de café, sem lugar para gado.' },
  { name: 'serra fluminense', uf: 'rj', perHa: 25000, use: 'pasto', lat: -22.25, lon: -43.7, city: 'Valença', desc: 'Mar de morros do antigo café do Vale do Paraíba, hoje pasto de gado de leite.' },
  { name: 'entorno do df', uf: 'df', perHa: 55000, use: 'lavoura', lat: -15.95, lon: -47.55, city: 'Brasília (PAD-DF)', desc: 'Chapada a 1.000 m cheia de pivôs: soja e milho irrigados. Lavoura do começo ao fim, sem pasto.' },
  { name: 'matopiba, maranhão', uf: 'ma', perHa: 25000, use: 'lavoura', lat: -7.53, lon: -46.04, city: 'Balsas', desc: 'Fronteira nova do cerrado maranhense: chapada aberta e destocada para soja e milho. Sem pasto.' },
  { name: 'cerrado do piauí', uf: 'pi', perHa: 18000, use: 'lavoura', lat: -7.23, lon: -44.55, city: 'Uruçuí', desc: 'Serras planas do sul do Piauí, terra barata e chuva até abril: soja e milho. Chão de lavoura, sem capim.' },
  { name: 'vale do são francisco', uf: 'pe', perHa: 45000, use: 'lavoura', lat: -9.39, lon: -40.6, city: 'Petrolina', desc: 'Sertão irrigado pelos canais do rio: laranja, cana e milho o ano todo onde a água chega. Terra irrigada não é pasto.' },
  { name: 'chapada do apodi', uf: 'rn', perHa: 20000, use: 'lavoura', lat: -5.66, lon: -37.8, city: 'Apodi', desc: 'Calcário com água de poço profundo: milho e soja irrigados no sertão potiguar. Lavoura, sem pasto.' },
  { name: 'cariri cearense', uf: 'ce', perHa: 12000, use: 'pasto', lat: -7.21, lon: -39.31, city: 'Juazeiro do Norte', desc: 'Pé da Chapada do Araripe, sertão de caatinga: gado rústico e cabra no pasto nativo.' },
  { name: 'zona da mata alagoana', uf: 'al', perHa: 30000, use: 'lavoura', lat: -9.78, lon: -36.2, city: 'São Miguel dos Campos', desc: 'Tabuleiros costeiros chuvosos: cana de usina desde o tempo da colônia. Canavial a perder de vista, sem pasto.' },
  { name: 'brejo paraibano', uf: 'pb', perHa: 12000, use: 'pasto', lat: -6.85, lon: -35.6, city: 'Guarabira', desc: 'Serra úmida no meio do agreste: pasto de gado de leite e roça pequena.' },
  { name: 'sertão sergipano', uf: 'se', perHa: 12000, use: 'pasto', lat: -10.22, lon: -37.42, city: 'Nossa Senhora da Glória', desc: 'Bacia leiteira do sertão: palma forrageira e pasto para gado de leite.' },
  { name: 'sul da bahia', uf: 'ba', perHa: 20000, use: 'lavoura', lat: -14.86, lon: -39.59, city: 'Ibicaraí', desc: 'Mata atlântica que chove o ano todo: laranja, milho e cana em terra de roça. Sem pasto para gado.' },
  { name: 'cone sul de rondônia', uf: 'ro', perHa: 35000, use: 'lavoura', lat: -12.74, lon: -60.15, city: 'Vilhena', desc: 'Chapada dos Parecis com solo corrigido: soja e milho na porta da Amazônia. Lavoura mecanizada, sem pasto.' },
  { name: 'vale do acre', uf: 'ac', perHa: 10000, use: 'pasto', lat: -9.97, lon: -67.6, city: 'Rio Branco', desc: 'Floresta convertida em pasto ao longo da BR-364: engorda de nelore com chuva o ano todo.' },
  { name: 'várzea amazonense', uf: 'am', perHa: 10000, use: 'pasto', lat: -3.14, lon: -58.44, city: 'Itacoatiara', desc: 'Várzea que enche e vaza com o Amazonas: gado e búfalo no capim da beira do rio.' },
  { name: 'lavrado de roraima', uf: 'rr', perHa: 15000, use: 'lavoura', lat: -2.82, lon: -60.67, city: 'Boa Vista', desc: 'Savana do lavrado, plana e aberta: soja e milho em área nova de lavoura. Sem pasto formado.' },
  { name: 'cerrado do amapá', uf: 'ap', perHa: 10000, use: 'pasto', lat: 0.71, lon: -51.41, city: 'Porto Grande', desc: 'Cerrado pobre perto do rio Araguari: pasto extensivo de boi e búfalo.' },
  { name: 'pantanal, mato grosso do sul', uf: 'ms', perHa: 12000, use: 'pasto', lat: -20.47, lon: -55.79, city: 'Aquidauana', desc: 'Planície que alaga de novembro a março: cria de bezerro no campo nativo, como há 200 anos.' },
  { name: 'araguaia, mato grosso', uf: 'mt', perHa: 25000, use: 'pasto', lat: -14.05, lon: -52.16, city: 'Água Boa', desc: 'Vale do Araguaia, braquiária e rio perto: terra de recria e engorda.' },
  { name: 'norte do tocantins', uf: 'to', perHa: 18000, use: 'pasto', lat: -7.19, lon: -48.2, city: 'Araguaína', desc: 'Capital do boi do Tocantins: capim mombaça e frigorífico perto.' },
  { name: 'nordeste paraense', uf: 'pa', perHa: 25000, use: 'lavoura', lat: -2.99, lon: -47.35, city: 'Paragominas', desc: 'Polo de Paragominas: soja e milho em terra já corrigida para lavoura. O antigo pasto foi todo arado.' },
];
export const placeLot = (reg, rng) => ({ lat: +(reg.lat + (rng() - 0.5) * 0.45).toFixed(5), lon: +(reg.lon + (rng() - 0.5) * 0.45).toFixed(5) });
export const region = name => REGIONS.find(r => r.name === name) || REGIONS[0];
const capWater = water => (water === 'sem água' ? 0 : 1);   // boi sem água não vive: terra sem água não leva gado até furar um poço
// aptidão da terra, como na vida real: pasto cria gado (e só gado); lavoura planta grãos, laranja e cana; terra de café planta café
export const FITS = { pasto: [], lavoura: ['soja', 'milho', 'laranja', 'cana'], 'café': ['cafe'] };
export const fits = (l, c) => (FITS[l.use] || FITS.lavoura).includes(c);
export function fitErr(l, c) {
  if (fits(l, c)) return null;
  if (l.use === 'pasto') return 'essa terra é pasto: serve para criar gado, não tem solo preparado para lavoura. Para plantar, compre ou arrende uma terra de lavoura.';
  if (l.use === 'café') return 'essa terra é de café (serra e clima de altitude): só aceita café.';
  return 'café só se planta em terra de café (sul de minas, cerrado mineiro e montanhas capixabas).';
}
// poço artesiano: resolve a falta de água (vida real: R$ 40 a 80 mil com bomba e caixa d'água)
export const WELL_COST = 60000;
export function drillWell(s, l) {
  if (!l?.own) return 'só dá para furar poço na terra própria.';
  if (l.water !== 'sem água') return 'essa terra já tem água.';
  if (s.money < WELL_COST) return 'dinheiro insuficiente para furar o poço.';
  s.money -= WELL_COST; l.water = 'poço artesiano'; l.cap = 1; l.cost = (l.cost || l.value) + WELL_COST;
  return null;
}
const WATER = [['rio', 1], ['açude', 1], ['poço artesiano', 0.9], ['sem água', 0.5]];
const IMPROV = [['casa sede', 0.06], ['curral', 0.03], ['galpão', 0.04], ['cerca nova', 0.02]];

// ---------- lavoura ----------
// custo = custo operacional por hectare (IMEA/Aprosoja-MS/Conab 2025-26: soja R$ 5,6 mil a 7,7 mil); yield = sacas por hectare.
// Com os preços do Cepea de nov/2026 a margem fica: soja ~30%, milho ~25%, café ~33% ao ano (com a janela de plantio da v302)
// (até a v150 o custo era bem menor e a lavoura dava 70% a 250% de lucro por safra, muito acima da vida real)
// sow = meses do ano em que dá para plantar (calendário agrícola do Brasil). v302: antes plantava o ano todo e a soja
// emendava 2,4 safras por ano (~47% por safra, ~150% ao ano: o Basso foi de R$ 17 mi a R$ 41 mi em 12 h só replantando)
export const CROPS = {
  soja: { label: 'soja', cost: 6300, months: 5, yield: 60, good: 'soja', sow: [9, 10, 11, 12], short: 'de setembro a dezembro', when: 'de setembro a dezembro, com a volta da chuva (no resto do ano é vazio sanitário contra a ferrugem)' },   // uma safra por ano; colhe de fevereiro a maio
  milho: { label: 'milho', cost: 4800, months: 4, yield: 100, good: 'milho', sow: [1, 2, 3, 9, 10, 11], short: 'de janeiro a março ou de setembro a novembro', when: 'na safrinha (janeiro a março, depois da soja) ou no milho verão (setembro a novembro)' },
  cafe: { label: 'café', cost: 34000, months: 10, yield: 30, good: 'cafe', sow: [10, 11, 12, 1, 2, 3], short: 'de outubro a março', when: 'de outubro a março, com as mudas pegando na chuva' },   // ~R$ 1.130 por saca produzida   // arábica: uma safra por ano
};
export const monthOfYear = m => ((Math.max(1, m) - 1) % 12) + 1;
export const canSow = (crop, m) => CROPS[crop].sow.includes(monthOfYear(m));
// meses até abrir a janela de plantio (0 = aberta agora)
export const sowWait = (crop, m) => { for (let i = 0; i < 12; i++) if (canSow(crop, m + i)) return i; return 0; };
// preço na época do ano: colheita cheia derruba, entressafra sobe (Cepea: soja ~10% mais barata em mar/abr que em out/nov).
// Quem colhe sem armazém vende no fundo do ano; quem guarda vende na entressafra.
export const SEASON = {
  soja: { 2: 0.94, 3: 0.9, 4: 0.9, 5: 0.94, 8: 1.04, 9: 1.06, 10: 1.07, 11: 1.05 },
  milho: { 6: 0.93, 7: 0.9, 8: 0.92, 11: 1.04, 12: 1.06, 1: 1.05 },
  cafe: { 5: 0.95, 6: 0.92, 7: 0.92, 8: 0.95, 12: 1.04, 1: 1.05, 2: 1.04 },
};
export const season = (k, m) => SEASON[k]?.[monthOfYear(m)] ?? 1;
// máquina emprestada a parceiro (lentTo) não trabalha para você; a que você pegou emprestada (amigos.tools) trabalha
export const hasVehicle = (s, type) => (s.cars || []).some(c => !c.lentTo && !c.broken && CARS[c.model]?.type === type) || (s.amigos?.tools || []).some(t => t.type === type);
export const rentNow = l => Math.round(l.value * (l.rate ?? RENT_PAY) * (1 + RENT_RAISE * Math.floor((l.age || 0) / 12)));
export const rentCredit = l => Math.min((l.paid || 0) * RENT_CREDIT, l.value * RENT_CREDIT_CAP);
export const buyRentedPrice = l => Math.round(l.value - rentCredit(l));
// máquinas próprias barateiam o plantio (não paga o serviço de terceiros). O trator vale o maior; o resto soma, com teto de 15% (vida real)
// v272: desconto proporcional ao preço (antes o trator dava 10% por 650 mil e a colheitadeira 5% por 3,6 mi) e teto de 12% (era 15%)
// v308: pelo serviço que cada máquina tira de terceiros (soja ~R$ 6.300/ha): colheita terceirizada ~R$ 450/ha (7%), operações de trator
// (preparo, transporte interno) ~R$ 250/ha (4%), plantio ~R$ 190/ha (3%), pulverização ~R$ 130-190/ha (2-3%). Antes o trator de R$ 690 mil dava 9%
// e a colheitadeira de R$ 2,9 mi só 5%. Colheitadeira se paga em ~3.300 ha colhidos; trator em ~1.400 ha (vida real: 3 a 5 safras numa fazenda média).
export const MACH_PLANT = { deere: 0.04, massey: 0.03, plantadeira: 0.03, colheitadeira: 0.07, autopropelido: 0.03, drone: 0.02 }, MACH_MAX = 0.12;
export function machDiscount(s) {
  const own = new Set((s.cars || []).filter(c => !c.lentTo && !c.broken).map(c => c.model)); if ((s.amigos?.tools || []).some(t => t.type === 'trator')) own.add('deere');
  let d = Math.max(own.has('deere') ? MACH_PLANT.deere : 0, own.has('massey') ? MACH_PLANT.massey : 0);
  for (const k of ['plantadeira', 'colheitadeira', 'autopropelido', 'drone']) if (own.has(k)) d += MACH_PLANT[k];
  return Math.min(MACH_MAX, d);
}
export const plantCost = (s, crop, ha, rented = false) => Math.round(CROPS[crop].cost * ha * (1 - machDiscount(s)) * PK.mult(s, 'plant') * (rented ? RENT_INPUTS : 1));
// compra da terra que você arrendava: o aluguel pago vira desconto
export function buyRented(s, land) {
  if (!land || land.own) return 'essa terra já é sua.';
  const price = buyRentedPrice(land);
  if (price > s.money) return 'dinheiro insuficiente para comprar essa terra.';
  s.money -= price;
  land.own = true; land.leasedOut = false; delete land.age; delete land.paid; land.cost = land.value; land.bought = s.month;
  return null;
}
// seguro agrícola (vida real: seguro rural com prêmio de ~3% a 8% do custo): cobre a produção até 80% do esperado.
// Quebra de safra por clima (seca ou geada) acontece em 8% das colheitas e derruba a produção para 30% a 60%.
export const INSURE = { premium: 0.04, cover: 0.8 }, CLIMATE = { chance: 0.08, min: 0.3, span: 0.3 };
export const plantTotal = (s, crop, ha, rented = false, seg = false) => Math.round(plantCost(s, crop, ha, rented) * (seg ? 1 + INSURE.premium : 1));
export function plant(s, land, crop, seg = false) {
  if (land.crop || land.leasedOut || land.orchard || land.cane) return 'esta terra já está ocupada.';
  const fit = fitErr(land, crop); if (fit) return fit;
  if (!land.own && !hasVehicle(s, 'trator')) return 'terra arrendada só aceita lavoura de quem tem trator (a máquina e os insumos ficam por sua conta).';
  if (!canSow(crop, s.month)) { const w = sowWait(crop, s.month); return `fora da época: ${CROPS[crop].label} se planta ${CROPS[crop].when}. Abre em ${w} ${w === 1 ? 'mês' : 'meses'}.`; }
  const full = plantTotal(s, crop, land.ha, !land.own, seg), f = plantSave(s, full), cost = full - f.save;   // Fórmula no estoque (lab.js) barateia os insumos
  if (cost > s.money) return 'dinheiro insuficiente para o plantio.';
  if (f.gal) plantSave(s, full, true);
  s.money -= cost;
  land.crop = { type: crop, left: CROPS[crop].months, ...(seg ? { seg: true } : {}), ...(f.gal ? { formula: f } : {}) };
  return null;
}

// ---------- veículos (modelos fictícios) ----------
// nomes de paródia, no estilo dos jogos de mundo aberto; foto real em assets/<img>.webp
export const CARS = {
  onix: { name: 'Chevrolé Ônyx', type: 'hatch', price: 100000, cat: 'popular', img: 'car-onix', hp: 116, top: 190 },
  hilux: { name: 'Toyoda Hilox', type: 'picape', price: 335000, cat: 'picape', img: 'car-hilux', hp: 204, top: 180 },
  sw4: { name: 'Toyoda SW5', type: 'suv', price: 420000, cat: 'SUV', img: 'car-sw4', hp: 204, top: 180 },
  deere: { name: 'John Dear 6215', type: 'trator', price: 690000, cat: 'agrícola', img: 'car-deere', hp: 125, top: 40, perk: 'plantio 4% mais barato e lavoura em terra arrendada' },
  scania: { name: 'Scanya R540 boiadeiro', type: 'caminhao', price: 1020000, cat: 'agrícola', img: 'car-scania', hp: 540, top: 110, perk: 'vende gado sem taxa de frete' },
  porsche: { name: 'Porshe 912 Carreira', type: 'esportivo', price: 990000, cat: 'esportivo', img: 'car-porsche', hp: 385, top: 293 },
  g63: { name: 'Mercedez G36 AMJ', type: 'suv', price: 2150000, cat: 'luxo', img: 'car-g63', hp: 585, top: 220 },
  huracan: { name: 'Lamborgini Huracão', type: 'super', price: 4500000, cat: 'superesportivo', img: 'car-huracan', hp: 640, top: 325 },
  // máquinas agrícolas: aparecem na concessionária para quem tem pomar ou canavial
  pulv: { name: 'Jactu Arbos 3030 (pulverizador)', type: 'maquina', crop: 'laranja', price: 380000, cat: 'laranja', img: 'maq-pulv', hp: 0, top: 25, perk: 'defensivo do pomar 30% mais barato; cada um atende 150 ha de pomar' },
  plataforma: { name: 'Plataforma Citrus PC-22', type: 'maquina', crop: 'laranja', price: 260000, cat: 'laranja', img: 'maq-plataforma', hp: 0, top: 20, perk: 'colhe 10% mais laranja (menos fruta no chão); cada uma atende 200 ha de pomar' },
  transbordo: { name: 'Transbordo Antoniossi 12 t', type: 'maquina', crop: 'cana', price: 320000, cat: 'cana', img: 'maq-transbordo', hp: 0, top: 30, perk: 'carregamento da cana de R$ 6 para R$ 2 por tonelada' },
  rodotrem: { name: 'Volvu FH rodotrem canavieiro', type: 'maquina', crop: 'cana', price: 1400000, cat: 'cana', img: 'maq-rodotrem', hp: 540, top: 90, perk: 'frete da cana até a usina 45% mais barato' },
  // v156: mais carros (preços de tabela 2026) e máquinas de lavoura. Vantagens pequenas: carro de passeio só dá XP/roleta/provas.
  strada: { name: 'Fiet Estrada Volcano', type: 'picape', price: 125000, cat: 'picape', img: 'car-strada', hp: 107, top: 175 },
  corolla: { name: 'Toyoda Corola Cruz Híbrido', type: 'suv', price: 200000, cat: 'SUV', img: 'car-corolla', hp: 122, top: 180 },
  compass: { name: 'Jipe Compasso 4xe', type: 'suv', price: 280000, cat: 'SUV', img: 'car-compass', hp: 240, top: 200 },
  raptor: { name: 'Forde Rangér Raptor', type: 'picape', price: 480000, cat: 'picape', img: 'car-raptor', hp: 397, top: 180 },
  rrsport: { name: 'Rangi Rover Esporte', type: 'suv', price: 1100000, cat: 'luxo', img: 'car-rrsport', hp: 400, top: 242 },
  x5: { name: 'BMV X5 M Competição', type: 'suv', price: 1250000, cat: 'luxo', img: 'car-x5', hp: 625, top: 290 },
  f296: { name: 'Ferrári 296 GTB', type: 'super', price: 4000000, cat: 'superesportivo', img: 'car-296', hp: 830, top: 330 },
  cullinan: { name: 'Rolz-Roice Culinã', type: 'suv', price: 6500000, cat: 'luxo', img: 'car-cullinan', hp: 571, top: 250 },
  massey: { name: 'Massei Fergusom 4707', type: 'trator', price: 300000, cat: 'agrícola', img: 'maq-massey', hp: 75, top: 35, perk: 'plantio 3% mais barato e lavoura em terra arrendada (trator pequeno)' },
  drone: { name: 'Drone Agrás T50 (pulverização)', type: 'maquina', crop: 'graos', price: 180000, cat: 'lavoura', img: 'maq-drone', hp: 0, top: 40, perk: 'plantio 2% mais barato' },
  plantadeira: { name: 'Jondir 1770 plantadeira 16 linhas', type: 'maquina', crop: 'graos', price: 560000, cat: 'lavoura', img: 'maq-plantadeira', hp: 0, top: 15, perk: 'plantio 3% mais barato' },
  graneleiro: { name: 'Volvu FH bitrem graneleiro', type: 'maquina', crop: 'graos', price: 1150000, cat: 'lavoura', img: 'maq-graneleiro', hp: 540, top: 90, perk: 'vende soja, milho e café 1% mais caro (frete próprio)' },
  autopropelido: { name: 'Jactu Uniporte 3030 autopropelido', type: 'maquina', crop: 'graos', price: 1150000, cat: 'lavoura', img: 'maq-autopropelido', hp: 0, top: 30, perk: 'plantio 3% mais barato (pulverização própria)' },
  colheitadeira: { name: 'John Dear S780 colheitadeira', type: 'maquina', crop: 'graos', price: 2900000, cat: 'lavoura', img: 'maq-colheitadeira', hp: 0, top: 25, perk: 'plantio 7% mais barato (colheita própria, sem pagar o serviço)' },
  ...MINE_EQUIP,   // frota da mineradora (mina.js): vendida na loja 21
  veyron: { name: 'Bugati Veiron 61.4', type: 'super', price: 15000000, cat: 'hiperesportivo', img: 'car-veyron', hp: 1001, top: 407 },
};
export const OLD_CARS = { vento: 'onix', bravo: 'hilux', serra: 'sw4', campeiro: 'deere', boiadeiro: 'scania', falcao: 'porsche', tempesta: 'huracan' };
export const CAR_DEPREC = 0.01;    // desvaloriza ~12% ao ano (tabela Fipe)
export const CAR_UPKEEP = 0.006;
// quebra de máquina (v333): trator, caminhão e máquina agrícola (a frota da mina tem regra própria). 3% ao mês; oficina 15% do valor atual
export const BREAK_P = 0.03, BREAK_FIX = 0.15;
const BREAK_PARTS = ['a bomba injetora', 'o sistema hidráulico', 'o câmbio', 'o turbo', 'a embreagem', 'o módulo eletrônico', 'o radiador'];
const BREAK_TRUCK = ['o motor', 'a embreagem', 'o câmbio', 'o turbo', 'o diferencial', 'a suspensão a ar'];
export const breaks = model => ['trator', 'caminhao', 'maquina'].includes(CARS[model]?.type) && CARS[model]?.crop !== 'ouro';
export const fixCost = c => Math.max(5000, Math.round(c.value * BREAK_FIX / 100) * 100);
export function fixCar(s, id) {
  const c = (s.cars || []).find(x => x.id === id); if (!c?.broken) return 'nada para consertar.';
  if (s.money < c.broken.cost) return `dinheiro insuficiente: a oficina cobra ${Math.round(c.broken.cost).toLocaleString('pt-BR')} reais.`;
  const v = c.broken.cost; s.money -= v; delete c.broken; return { value: v };
}   // IPVA 4% + seguro ~3,5% ao ano = ~0,6% ao mês
// v272: custo por tipo. Máquina agrícola, trator e caminhão de trabalho não pagam IPVA (só seguro, ~0,35%/mês);
// luxo e superesportivo têm seguro caro (~0,85%/mês). O carro de luxo é gasto de status, a máquina é ferramenta
export const carUpkeep = m => { const c = CARS[m] || {}; return c.type === 'maquina' || c.type === 'trator' || c.type === 'caminhao' || c.crop ? 0.0035 : /luxo|superesportivo|hiperesportivo/.test(c.cat || '') ? 0.0085 : CAR_UPKEEP; };
export const upkeepTxt = m => (carUpkeep(m) < CAR_UPKEEP ? 'seguro (máquina não paga IPVA)' : 'IPVA e seguro');
export const CAR_BUYBACK = 0.92;   // a concessionária recompra com margem
export const cattleFee = s => (hasVehicle(s, 'caminhao') ? 0 : MARKET_FEE);

// ---------- fichas por valor, como no cassino ----------
export const DENOMS = [1000, 500, 100, 25, 5];
export function breakChips(n) {
  const out = {};
  for (const d of DENOMS) { const k = Math.floor(n / d); if (k) out[d] = k; n -= k * d; }
  return out;
}

export function newState(rng = Math.random) {
  const s = {
    v: 1, month: 1, money: 10000, chips: 0, nextId: 1, m10k: 1, z161: 1, l165: 1, sorte: { year: 0, n: 0, wins: 0 },
    lands: [], herd: [], stock: { soja: 0, milho: 0, cafe: 0 },
    prices: { soja: 150, milho: 64, cafe: 1600, arroba: 335, bezerro: 3500 },
    loans: [], lent: [], offers: [], borrowers: [], log: [], cars: [],
  };
  refreshOffers(s, rng);
  return s;
}

const id = s => s.nextId++;
const walk = (v, rng, pct) => v * (1 + (rng() * 2 - 1) * pct);
// arroba/bezerro/grãos também ancorados: soltos derivavam (arroba chegou a ~R$ 120) e o boi engordado vendia abaixo do bezerro
// ECON: multiplicador do preço de referência vindo da economia do mundo (econ.js), igual para todos; o jogo preenche antes do mês
export const ECON = {};
// CROP_YIELD: quanto rende a colheita neste mês por produto (seca, geada, bactéria: econ.js), igual para todos
export const CROP_YIELD = {};
export const REGION_K = {};   // região → multiplicador do preço da terra (procura e saturação), também preenchido pelo jogo
// preços de referência: Cepea/CNA, nov/2026
export const ANCHOR = { soja: 150, milho: 64, cafe: 1600, arroba: 335, bezerro: 3500, cana: 130, laranja: 28, ...GR_PRICES, ...SU_PRICES };

// valor de mercado de uma terra (laudo): preço da região x hectares, mais benfeitorias, menos a falta de água, x procura da região.
// É a mesma conta das terras à venda (sem a variação do sorteio). A terra de cada jogador oscila em volta deste valor.
export function landMarket(l) {
  const reg = REGIONS.find(r => r.name === l.region); if (!reg) return 0;   // região desconhecida (save antigo): sem laudo, mantém o valor
  const bonus = IMPROV.filter(([n]) => (l.improv || []).includes(n)).reduce((a, [, b]) => a + b, 0) + (l.water === 'sem água' ? -0.12 : 0);
  return Math.round(reg.perHa * T.landPremium * (Number(l.ha) || 0) * (1 + bonus) * (REGION_K[reg.name] || 1));
}
// preço de venda da terra: 8% de corretagem, ITBI e cartório; e o ganho sobre o que pagou é no máximo 0,01% por mês de posse
// (v186: antes 0,5%). Vender para a loja sempre dá prejuízo: o ganho nunca cobre os 8%.
export const LAND_FEE = 0.08, LAND_GAIN = 0.0001;
export function landSale(s, l) {
  const held = Math.max(0, (s.month || 0) - (l.bought ?? s.month)), cap = l.cost ? l.cost * (1 + LAND_GAIN * held) : Infinity;
  return Math.round(Math.min(l.value, cap) * (1 - LAND_FEE));
}
export function refreshOffers(s, rng = Math.random) {
  const used = [];   // ofertas espalhadas pelo Brasil: regiões diferentes e longe umas das outras
  const far = r => used.every(u => Math.hypot(u.lat - r.lat, u.lon - r.lon) > 4);
  s.offers = Array.from({ length: T.landOffers }, () => {
    let reg = REGIONS[Math.floor(rng() * REGIONS.length)];
    for (let i = 0; i < 25 && !far(reg); i++) reg = REGIONS[Math.floor(rng() * REGIONS.length)];
    used.push(reg);
    const ha = rng() < 0.2 ? 100 + Math.floor(rng() * 19) * 50 : 5 + Math.floor(rng() * 16) * 5;   // 1 em 5 é fazenda grande (100 a 1.000 ha)
    let [water, wf] = WATER[Math.floor(rng() * WATER.length)];
    const improv = IMPROV.filter(() => rng() < 0.35);
    if (water === 'sem água' && improv.some(([n]) => n === 'casa sede' || n === 'curral')) [water, wf] = WATER[2];   // casa sede e curral têm água: no mínimo um poço artesiano
    const bonus = improv.reduce((a, [, b]) => a + b, 0) + (wf < 1 ? -0.12 : 0);
    return { id: id(s), region: reg.name, uf: reg.uf, use: reg.use, ha, water, improv: improv.map(([n]) => n), ...placeLot(reg, rng),
      cap: capWater(water), value: Math.round(walk(reg.perHa, rng, 0.15) * T.landPremium * ha * (1 + bonus) * (REGION_K[reg.name] || 1)) };
  });
  const names = ['seu Antônio', 'dona Lurdes', 'Jair do posto', 'Marta da feira', 'Zé Carreteiro', 'Cida Leiteira'];
  const start = Math.floor(rng() * names.length);
  s.borrowers = Array.from({ length: 3 }, (_, i) => {
    const risk = +(0.01 + rng() * 0.11).toFixed(3);
    return { id: id(s), name: names[(start + i) % names.length], amount: (2 + Math.floor(rng() * 19)) * 1000,
      rate: agiotaRate(risk), months: 3 + Math.floor(rng() * 10), risk };
  });
}

// lotação do pasto: cabeças por hectare conforme aptidão e água; terra plantada não é pasto
// 1 boi por hectare, só em terra de pasto e com água (rio, açude ou poço). Lavoura e café não levam gado; sem água, nenhum boi
export const landCap = l => (l.use === 'pasto' ? Math.round(l.ha * capWater(l.water)) : 0);
// o total é a soma dos números que cada cartão de terra mostra (antes arredondava a soma e o painel não fechava com os cartões)
export const capacity = s => s.lands.filter(l => !l.leasedOut && !l.crop && !l.orchard && !l.cane).reduce((a, l) => a + landCap(l), 0);
// terra é pasto OU lavoura: plantar (ou arrendar) a terra onde o gado está pastando é proibido. Antes o jogo deixava e o gado ia
// calado para o hotel de gado; parecia que dava para tirar o lucro do boi e o da safra da mesma terra.
export function pastureBusy(s, land) {
  if (land.crop || land.leasedOut || land.orchard || land.cane) return null;
  const n = heads(s), rest = capacity(s) - landCap(land), out = Math.min(landCap(land), n - Math.max(0, rest));
  return out > 0 ? `essa terra é o pasto de ${out} bois seus: venda esses bois ou consiga outro pasto antes.` : null;
}
export const carsValue = s => (s.cars || []).reduce((a, c) => a + c.value, 0);
export const heads = s => s.herd.reduce((a, h) => a + (h?.heads || 0), 0);
export const BOITEL_COST = 95, BOITEL_GAIN = 22;   // R$ por cabeça por mês e kg por mês no confinamento
export const YIELD = 0.52; // rendimento de carcaça: a arroba do boi gordo é sobre a carcaça, não o peso vivo
// boi tem peso adulto: depois de 450 kg engorda cada vez menos e para em 600 kg (boi passado do ponto só come pasto).
// Até a v323 engordava 18 kg por mês para sempre: o Basso tinha 2.935 bois de 1.263 kg e 1.443 kg (~R$ 20 mi de peso que não existe).
export const KG_READY = 450, KG_MAX = 600;
export const gain = (kg, base) => Math.max(0, Math.ceil(base * Math.min(1, (KG_MAX - kg) / (KG_MAX - KG_READY))));
export const arrobas = kg => (Math.min(kg, KG_MAX) * YIELD) / KG_ARROBA;
export const herdValue = s => s.herd.reduce((a, h) => a + (h ? h.heads * arrobas(h.kg || 0) * (s.prices.arroba || 0) : 0), 0);
export const debt = s => s.loans.reduce((a, l) => a + l.bal, 0);
// ---------- banco da casa com capacidade limitada (clientes de alto patrimônio) ----------
// O banco tem capital próprio (cresce devagar com o mundo) e só empresta a um cliente até uma fatia dele.
// A partir de R$ 250 mi de patrimônio o cliente vira "alto patrimônio": o limite fica menor (o banco não aguenta tudo). Os juros são os mesmos.
// Ter o próprio banco (aba negócios) ajuda: metade do caixa dele entra como respaldo.
export const BANK = { capital: 400e6, perClient: 0.05, highNet: 250e6, rearm: 225e6 };
export function bankRisk(s) {
  const w = netWorth(s), cap = BANK.capital * Math.min(3, 1 + (s.month || 1) / 2000), own = (s.biz?.banks || []).reduce((t, b) => t + (Number(b.capital) || 0), 0) * 0.5;
  const lent = (s.loans || []).filter(l => !l.from).reduce((t, l) => t + l.bal, 0);          // só o que deve ao banco
  const ceiling = (cap + own) * BANK.perClient;                                               // teto por cliente
  const exposure = w / (cap + own);                                                           // patrimônio do cliente x força do banco
  const usage = Math.min(2, lent / Math.max(1, ceiling));                                     // quanto do teto já usou
  const miss = Math.max(0, (s.creditMiss || 0) - Math.floor((s.creditGood || 0) / 12));       // atrasos, perdoados aos poucos pelas parcelas em dia
  const high = w >= BANK.highNet, base = creditLimit(s);
  const rate = bankRate() * PK.mult(s, 'loan');   // juros iguais para todos (v151); o que muda com o tamanho do cliente é só o limite
  if (!high) return { high, w, cap, own, ceiling, exposure, usage, miss, premium: 0, rate, limit: base };
  const room = ceiling * Math.max(0.15, Math.min(1, 1.6 - exposure)) - lent;                 // quanto mais o cliente supera o banco, menos ele empresta
  return { high, w, cap, own, ceiling, exposure, usage, miss, premium: 0, rate, limit: Math.max(0, Math.floor(Math.min(base, room))) };
}
export const creditLimit = s =>
  Math.max(0, Math.floor(s.lands.filter(l => l.own).reduce((a, l) => a + l.value, 0) * (squeezed() ? 0.3 : 0.5) + herdValue(s) * (squeezed() ? 0.1 : 0.2) - debt(s)));

// soma protegida: um item com dado faltando (save antigo) vale 0 em vez de virar NaN e quebrar a tela
const num = v => (Number.isFinite(v) ? v : 0);
const part = fn => { try { return num(fn()); } catch { return 0; } };
// patrimônio em partes (o painel admin mostra onde está a fortuna); netWorth é a soma delas
export function worthParts(s) {
  const own = (s.lands || []).filter(l => l && l.own);
  return { 'dinheiro': part(() => s.money), 'fichas do cassino': part(() => s.chips * CHIP), 'terras': own.reduce((a, l) => a + num(l.value), 0), 'gado': part(() => herdValue(s)),
    'estoque (grãos, café, laranja)': Object.entries(s.stock || {}).reduce((a, [k, q]) => a + num(q * (s.prices?.[k] ?? 0)), 0), 'emprestado a jogadores': (s.lent || []).reduce((a, l) => a + num(l?.bal), 0),
    'carros e máquinas': part(() => carsValue(s)), 'animais (canil e haras)': part(() => animalsValue(s)), 'cartas': (s.cards || []).reduce((a, c) => a + part(() => cardValue(c)), 0), 'granja': part(() => granjaValue(s)),
    'pomar e canavial': own.reduce((a, l) => a + part(() => orchardValue(s, l) + caneValue(s, l)), 0) + num(s.caneHarvester?.value), 'usinas': part(() => plantValue(s)), 'suínos': part(() => suinosValue(s)), 'pesca': part(() => pescaValue(s)),
    'empresas (bancos, mercados, provedores...)': part(() => bizValue(s)), 'equipamentos do Wallmarte': part(() => stormGearValue(s)), 'mina de ouro': part(() => minaValue(s)), 'investimentos': part(() => investTotal(s)), 'navio próprio': num(s.navio?.value), 'dívida no banco': -part(() => debt(s)) };
}
export function netWorth(s) {
  return Math.round(Object.values(worthParts(s)).reduce((a, v) => a + v, 0));   // investimentos no banco contam no patrimônio
}

// troféus de patrimônio: o de 10 mi é o selo de entrada; ficam para sempre, mesmo se a fortuna cair
export const TROPHIES = [10e6, 20e6, 30e6, 40e6, 50e6, 60e6, 70e6, 80e6, 90e6, 100e6, 200e6, 300e6, 500e6, 1e9, 2e9];   // de 100 mi para cima: marcos de prestígio (perks.js PRESTIGE)
export const PRIVATE_MIN = 10e6;   // perfil privado libera a partir de 10 mi
// área por produto (vai no perfil público e entra na economia do mundo): lavoura, pomar, canavial e pasto com gado
export function cropsOf(s) {
  const o = {};
  for (const l of s.lands || []) { const k = l.crop?.type || (l.orchard ? 'laranja' : l.cane ? 'cana' : null); if (k) o[k] = (o[k] || 0) + (Number(l.ha) || 0); }
  const hd = heads(s); if (hd > 0) o.arroba = Math.round(hd / 1.2);
  return o;
}
// histórico de investidor de quem tem conta (vai no perfil público, no mesmo formato dos jogadores do mundo)
export function investorHist(s) {
  const runs = [];
  for (const e of s.log || []) {
    let x = /^colheita de ([^:]+):/.exec(e.txt || ''), item = x ? x[1] : /^compra de \d+ ha/.test(e.txt || '') ? 'compra de terra' : (x = /^compra da marca (.+)/.exec(e.txt || '')) ? `comprou a marca ${x[1]}` : null;
    if (!item) continue;
    const r = runs.at(-1); if (r && r.item === item) r.n++; else runs.push({ item, n: 1 });
    if (runs.length > 4) break;
  }
  const hist = runs.slice(0, 4).map((r, i) => `${i === 0 ? 'agora: ' : ''}${/^comprou|^compra de terra/.test(r.item) ? (r.item === 'compra de terra' ? `comprou terra${r.n > 1 ? ` (${r.n} vezes)` : ''}` : r.item) : `${r.n} ${r.n === 1 ? 'colheita' : 'colheitas'} de ${r.item}`}`);
  let net = 0; for (const [m, M] of Object.entries(s.pl || {})) if (Number(m) > (s.month || 0) - 12) for (const R of Object.values(M)) net += (R.in || 0) - (R.out || 0);
  const w = Math.max(1, netWorth(s)), trend = net > w * 0.03 ? 'em alta' : net < -w * 0.03 ? 'em dificuldade' : 'estável';
  return { hist, trend };
}
export const TITLES = [[0, 'iniciante'], [150000, 'fazendeiro'], [500000, 'barão do gado'], [2000000, 'magnata']];
export const rank = worth => (TITLES.filter(([min]) => worth >= min).pop() || TITLES[0])[1];

// Passa um mês. Devolve as linhas do livro-caixa.
export function tick(s, rng = Math.random) {
  const log = [];
  // cobra com centavos e o livro mostra os centavos: a conta do jogador fecha exata
  const add = (txt, val = 0) => { val = Math.round(val * 100) / 100; s.money += val; log.push({ m: s.month, txt, val }); };

  s.prev = { ...s.prices };
  for (const k of Object.keys(s.prices)) { const b = ANCHOR[k] && ANCHOR[k] * (ECON[k] || 1) * cycleGood(k) * season(k, s.month + 1); const sz = season(k, s.month + 1) / season(k, s.month), p0 = s.prices[k] * sz;   // a virada da estação vale no mês, não 10% por mês
    let v = walk(b ? p0 + (b - p0) * 0.1 : p0, rng, 0.06);   // ancorado: volta 10%/mês ao preço base, sem isso frango/ração derivavam sem limite e a granja virava prejuízo certo
    if (b) v = Math.min(b * 1.25, Math.max(b * 0.8, v));   // faixa realista: save antigo já derivado volta no próximo mês
    s.prices[k] = v < 100 ? Math.round(v * 100) / 100 : Math.round(v); }   // preço pequeno (frango, ração) anda em centavos
  // terra acompanha o mercado: volta 10% por mês para o valor de laudo e oscila ±2% (antes subia 0,6% todo mês para sempre;
  // com o mês de 10 minutos, terra comprada há poucos dias já valia mais que o dobro do mercado)
  // v183: valoriza devagar (3% do caminho até o laudo por mês, oscilação de 1%, teto de 5% acima do laudo): comprar e vender não vira máquina de dinheiro
  for (const l of s.lands) { const mk = landMarket(l); if (!mk) continue; const v = walk(l.value + (mk - l.value) * 0.03, rng, 0.01); l.value = Math.round(Math.min(mk * 1.05, Math.max(mk * 0.8, v))); }

  // gado: engorda no pasto; o excedente come ração
  const cap = capacity(s), n = heads(s), over = Math.max(0, n - cap);
  // sem pasto próprio o gado vai para o confinamento terceirizado (boitel): paga por cabeça e engorda bem (dá para começar sem terra)
  for (const h of s.herd) h.kg = Math.min(KG_MAX, h.kg + gain(h.kg, n <= cap ? 18 : (cap * 18 + over * BOITEL_GAIN) / n));
  if (over) add(`confinamento terceirizado (boitel) de ${over} cabeças`, -over * BOITEL_COST);

  for (const l of s.lands) {
    if (l.own && l.leasedOut) add(`arrendamento recebido${l.leaseTo ? ` de ${l.leaseTo}` : ''}, ${l.region}`, l.value * (l.leaseTo ? RENT_FRIEND : RENT_GET));
    if (l.own) add(`manutenção e ITR, ${l.region}`, -l.value * 0.001);
    if (!l.own) { const r = rentNow(l); l.age = (l.age || 0) + 1; l.paid = (l.paid || 0) + r; add(`arrendamento pago${l.friend ? ` a ${l.friend}` : ''}, ${l.region}`, -r); }
  }

  // lavoura: cresce e colhe; a safra varia ±25% com o clima e, de vez em quando, quebra (seca ou geada)
  for (const l of s.lands) {
    if (!l.crop || --l.crop.left > 0) continue;
    const c = CROPS[l.crop.type], quebra = rng() < CLIMATE.chance * (c.good === 'cafe' ? (gearOn(l, 'geada') ? 0 : 1) : (gearOn(l, 'pivo') ? 0.5 : 1)),   // Wallmarte (gear.js)
     ev = CROP_YIELD[c.good] ?? 1, f = (quebra ? CLIMATE.min + rng() * CLIMATE.span : 0.75 + rng() * 0.5) * ev;
    const bruto = Math.round(l.ha * c.yield * f), dono = l.own ? 0 : Math.round(bruto * RENT_SHARE), sacas = bruto - dono;
    s.stock[c.good] += sacas; (s.colhido ??= {})[c.good] = (s.colhido[c.good] || 0) + sacas;   // produção própria (contratos de exportação)
    if (quebra) add(`quebra de safra (${c.good === 'cafe' ? 'geada' : 'seca'}) em ${l.region}: a lavoura de ${c.label} rendeu ${Math.round(f * 100)}% do normal`);
    add(`colheita de ${c.label}: ${sacas} sacas, ${l.region}${dono ? ` (${dono} ficaram com o dono da terra)` : ''}${ev < 0.995 ? ` (a ${c.good === 'cafe' ? 'geada' : 'seca'} do noticiário levou ${Math.round((1 - ev) * 100)}%)` : ''}`);
    if (l.crop.seg && f < INSURE.cover) add(`seguro agrícola: indenização da lavoura de ${c.label}, ${l.region}`, (INSURE.cover - f) * l.ha * c.yield * (s.prices[c.good] || 0));
    delete l.crop;
  }

  for (const c of s.cars || []) {
    // sucata (sem conserto) não paga seguro; e conta de menos de R$ 1 (carro que já não vale quase nada) não é cobrada nem vira linha no livro
    const up = c.broken?.condemned ? 0 : c.value * carUpkeep(c.model);
    if (up >= 1) add(`${upkeepTxt(c.model)}, ${CARS[c.model].name}`, -up);
    c.value = Math.round(c.value * (1 - CAR_DEPREC));
    // máquina de trabalho quebra de vez em quando e para até ir à oficina; o plano de manutenção do Wallmarte (tempestade.js GEAR.frota) evita
    if (!c.broken && !c.lentTo && breaks(c.model) && !gearOn(c, 'frota') && rng() < BREAK_P) {
      const part = CARS[c.model].type === 'caminhao' || CARS[c.model].hp >= 500 ? BREAK_TRUCK[Math.floor(rng() * BREAK_TRUCK.length)] : c.model === 'drone' ? 'a bateria e as hélices' : BREAK_PARTS[Math.floor(rng() * BREAK_PARTS.length)];
      c.broken = { part, cost: fixCost(c), at: s.month };
      add(`${CARS[c.model].name} quebrou: ${part}. Está parado e sem dar vantagem até ir à oficina (${Math.round(c.broken.cost).toLocaleString('pt-BR')} reais, na loja, em sua garagem)`, 0);
    }
  }

  squeezeLoans(s);   // contrato do banco é pós-fixado: sobe junto com os juros
  for (const loan of [...s.loans]) {
    loan.bal *= 1 + loan.rate;
    const due = loan.bal / Math.max(1, loan.left);
    const who = loan.from ? `do empréstimo de ${loan.from}` : 'do banco';
    if (s.money >= due) { add(`parcela ${who}`, -due); loan.bal -= due; loan.left--; loan.missed = 0; if (!loan.from) s.creditGood = (s.creditGood || 0) + 1; }
    else if ((!loan.from && (s.creditMiss = (s.creditMiss || 0) + 1)), ++loan.missed >= 2) {   // histórico com o banco: atraso pesa no risco
      const land = s.lands.filter(l => l.own).sort((a, b) => b.value - a.value)[0];
      if (land) {
        s.lands.splice(s.lands.indexOf(land), 1);
        add(`${loan.from || 'banco'} tomou a terra em ${land.region} (${land.ha} ha)`);
        // terra vale mais que a dívida: quita e devolve a sobra (antes a diferença sumia: Buu perdeu 50 ha de R$ 588 mil por R$ 78 mil)
        if (land.value > loan.bal) add(`sobra da terra tomada, devolvida pelo ${loan.from || 'banco'} (dívida de R$ ${Math.round(loan.bal).toLocaleString('pt-BR')} quitada)`, land.value - loan.bal);
        loan.bal = Math.max(0, loan.bal - land.value); loan.missed = 0;
      } else add('parcela atrasada, sem garantia para executar');
    } else add(`parcela ${who} atrasada`);
    if (loan.bal < 1) s.loans.splice(s.loans.indexOf(loan), 1);
  }

  for (const p of [...s.lent]) {
    if (rng() < p.risk) { const back = Math.round(p.bal * RECOVER); add(`${p.name} deu calote de R$ ${Math.round(p.bal - back).toLocaleString('pt-BR')} (o cobrador recuperou ${Math.round(RECOVER * 100)}%)`, back); s.lent.splice(s.lent.indexOf(p), 1); continue; }
    p.bal *= 1 + p.rate;
    const pay = p.bal / Math.max(1, p.left);
    add(`${p.name} pagou a parcela`, pay); p.bal -= pay;
    if (--p.left <= 0) s.lent.splice(s.lent.indexOf(p), 1);
  }

  s.month++;
  refreshOffers(s, rng);
  s.log = [...log.reverse(), ...s.log].slice(0, 200);
  return log;
}

// ---------- imposto: igual para todos (v151) ----------
// Só imposto de renda sobre o LUCRO do mês (o que entrou menos o que saiu), a mesma alíquota para qualquer patrimônio.
// Antes havia o "imposto dos mais ricos" (acréscimo nas compras, contas mais caras, pedágio e imposto sobre a fortuna).
export function monthTax(s, spent, earned = 0) {
  const it = netWorth(s) >= T.incomeMin ? Math.round(Math.max(0, earned - spent) * T.incomeTax) : 0;
  if (it <= 0) return [];
  s.money -= it;
  return [{ txt: `imposto de renda (${Math.round(T.incomeTax * 100)}% do lucro do mês)`, val: -it }];
}

// Receita Federal: patrimônio que sobe rápido demais numa janela de 10 min reais. samples = [[hora, patrimônio], ...]
// ponytail: limites fixos no aparelho; calibrar aqui se pegar jogador honesto (ou levar para a config do painel)
export const RECEITA = { win: 600000, min: 10e6, pct: 0.25 };
export function receitaFlag(samples, now, worth) {
  while (samples.length && now - samples[0][0] > RECEITA.win) samples.shift();
  samples.push([now, worth]);
  const base = samples[0][1], gain = worth - base;
  return gain > Math.max(RECEITA.min, Math.abs(base) * RECEITA.pct) ? gain : 0;
}
