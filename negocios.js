import { T, LABOR, ECON } from './tune.js';
import { mult } from './perks.js';
import * as CY from './ciclo.js';
import { on as gearOn, has as hasGear, silos, SILO_T } from './gear.js';
import { brandsOf, ESPECIAIS } from './empresas-pais.js';   // ciclo do mercado: movimento das empresas
// Negócios (regras puras): bancos, provedores de internet, supermercados e galpões de armazenagem.
// Você compra só a MARCA (sem caixa); todos os custos mensais saem do seu bolso. Lucro baixo de propósito,
// mas a marca valoriza devagar com o tempo do mundo: é investimento de longo prazo.
// Nomes são paródias (como os carros da concessionária), sem usar marcas reais.
export const MONTH0 = 1;
// o mês do mundo dura ~10 min: as taxas por mês são pequenas e têm teto (senão disparam em poucos dias reais)
const grow = (month, r, cap = 2.5) => Math.min(cap, (1 + r) ** Math.max(0, (month || 1) - MONTH0));

// ---------- bancos ----------
// os clientes da casa pedem empréstimos pequenos (valores bem abaixo do mercado), que crescem um pouquinho com o tempo do mundo
export const BANKS = {
  roxinho: { name: 'Roxinho Bank', price: 6000000, staff: 6, req: 46, avg: 4200, color: '#8b5cf6' },
  enter: { name: 'Banco Enter', price: 9000000, staff: 9, req: 62, avg: 4600, color: '#f97316' },
  santandre: { name: 'Santandré', price: 15000000, staff: 15, req: 90, avg: 5400, color: '#dc2626' },
  caixa: { name: 'Caixa Federau', price: 19000000, staff: 20, req: 110, avg: 5600, color: '#2563eb' },
  bradeskao: { name: 'Bradeskão', price: 24000000, staff: 24, req: 130, avg: 6200, color: '#e11d48' },
  itai: { name: 'Itaí Unibanco', price: 28000000, staff: 28, req: 146, avg: 6600, color: '#f59e0b' },
  brasa: { name: 'Banco do Brasa', price: 34000000, staff: 34, req: 172, avg: 6800, color: '#facc15' },
};
export const POLICY = {   // juros ao mês, inadimplência no prazo do empréstimo, quantos aceitam
  conservador: { rate: 0.028, bad: 0.015, demand: 0.7, label: 'conservador' },
  moderado: { rate: 0.038, bad: 0.035, demand: 1, label: 'moderado' },
  agressivo: { rate: 0.055, bad: 0.09, demand: 1.25, label: 'agressivo' },
};
export const SALARY = 4200, BANK_FIXED = 0.0008, TERM = 9;
// ---------- provedores ----------
// investimento alto (rede de fibra por porta), mensalidade baixa; assinantes entram e saem todo mês
export const ISPS = {
  netroca: { name: 'NetRoça Fibra', price: 700000, homes: 9000, color: '#16a34a' },
  giga21: { name: 'Giga21 Telecom', price: 1600000, homes: 22000, color: '#06b6d4' },
  timtim: { name: 'TimTim Live', price: 3200000, homes: 45000, color: '#2563eb' },
  oi: { name: 'Ói Fibra', price: 4500000, homes: 65000, color: '#eab308' },
  clarao: { name: 'Clarão Net', price: 7000000, homes: 100000, color: '#ef4444' },
  viva: { name: 'Viva Fibra', price: 9500000, homes: 140000, color: '#a855f7' },
};
export const PLANS = { 49: { growth: 1.35, churn: 0.016 }, 69: { growth: 1, churn: 0.022 }, 89: { growth: 0.7, churn: 0.03 } };
export const PORT_COST = 2200, PORT_PACK = 250, TAX_ISP = 0.2, LINK = 7, SUPPORT = 4, TECH_PER = 300, TECH = 3200, MAINT = 0.0035, ISP_FIXED = 4;
// ---------- supermercados ----------
export const MARKETS = {
  zezinho: { name: 'Mercadinho do Zezinho', price: 1200000, clients: 2600, staff: 11, color: '#22c55e' },
  acai: { name: 'Açaí Atacadista', price: 3800000, clients: 11000, staff: 34, color: '#f97316' },
  paoacucre: { name: 'Pão de Açucre', price: 6500000, clients: 16000, staff: 52, color: '#16a34a' },
  carrefur: { name: 'Carrefur', price: 11000000, clients: 26000, staff: 85, color: '#2563eb' },
};
export const MARKUP = { 15: { pull: 1.25, label: 'preço baixo' }, 22: { pull: 1, label: 'preço normal' }, 30: { pull: 0.78, label: 'preço alto' } };
export const TICKET = 78, LOSSES = 0.018, TAX_MKT = 0.03, MKT_SALARY = 2300, MKT_FIXED = 0.0065;
// ---------- usinas: cana (açúcar e etanol) e laranja (suco) ----------
// Caríssimas, faturam muito e gastam muito. Só processam na safra; na entressafra o custo fixo continua (manutenção).
// cap = toneladas de cana ou caixas de laranja por mês moendo a 100%
export const USINAS = {
  canaa: { name: 'Usina Canaã', kind: 'cana', price: 180000000, cap: 120000, color: '#16a34a' },
  bomjesus: { name: 'Usina Bom Jesus do Açúcar', kind: 'cana', price: 320000000, cap: 220000, color: '#f59e0b' },
  dourado: { name: 'Citrus Dourado Sucos', kind: 'laranja', price: 140000000, cap: 900000, color: '#f97316' },
  laranjal: { name: 'Laranjal Paulista Sucos', kind: 'laranja', price: 260000000, cap: 1700000, color: '#eab308' },
};
// safra (mês do ano 1-12): cana de abril a novembro; laranja de junho a janeiro
export const SAFRA = { cana: [4, 5, 6, 7, 8, 9, 10, 11], laranja: [6, 7, 8, 9, 10, 11, 12, 1] };
export const RATES = [0, 50, 75, 100], MIXES = [30, 50, 70];   // moagem (%) e mix de açúcar (%) na usina de cana
// por tonelada de cana: açúcar 118 kg ou etanol 82 L; indústria e CCT (corte, carregamento e transporte da cana de fornecedores)
export const CANA_U = { sugarKg: 118, ethanolL: 82, industry: 38, cct: 44, fixed: 18 };
// por caixa de laranja (40,8 kg): suco vendido, indústria e frete; fixo por caixa de capacidade
export const LARANJA_U = { industry: 4.5, freight: 3, fixed: 2.6 };
export const monthOfYear = m => ((Math.max(1, m) - 1) % 12) + 1;
export const inSafra = (kind, m) => SAFRA[kind].includes(monthOfYear(m));
// preços do mercado internacional (iguais para todos, mudam todo mês)
export const sugarPrice = m => +(2.6 * (1 + 0.14 * Math.sin(m * 0.31) + 0.05 * Math.sin(m * 1.7))).toFixed(2);   // R$/kg
export const ethanolPrice = m => +(3.1 * (1 + 0.12 * Math.sin(m * 0.23 + 1) + 0.05 * Math.sin(m * 1.3))).toFixed(2);   // R$/L
export const juicePrice = m => +(51 * (1 + 0.13 * Math.sin(m * 0.27 + 2) + 0.05 * Math.sin(m * 1.1))).toFixed(2);   // R$ por caixa processada
export const ownsUsina = (s, kind) => (s.biz?.usinas || []).some(b => USINAS[b.brand]?.kind === kind);
// ---------- redes: lanchonetes, carros, joias, imóveis, leilões, aviação, marinas e hotéis ----------
// Mesmo esquema para todos: compra a MARCA (única no jogo) e depois as unidades (lojas, aviões, lanchas, hotéis...).
// Cada unidade fatura conforme a ocupação do mês (reputação, nível de preço, época do ano e sorte) e tem custo fixo alto:
// ocupação boa dá lucro, ocupação fraca dá prejuízo. Aviões e lanchas precisam de vaga em hangar / galpão náutico.
// rev = faturamento por mês com a unidade 100% ocupada; cost = custo fixo por mês; slots = vagas que a unidade dá; slot = vaga que ocupa
const SUMMER = [12, 1, 2, 3], VAC = [12, 1, 7];
export const SECTORS = {
  food: { label: 'redes de lanchonete', one: 'lanchonete', icon: '🍔', base: 0.95, max: 40,
    desc: 'Restaurantes de rua e drive-thru de rodovia: muito movimento, mas aluguel, funcionários e comida custam caro todo mês.',
    brands: { mcboi: { name: 'McBoi Burguer', price: 26000000, color: '#facc15' }, reiburguer: { name: 'Burguer Rei', price: 21000000, color: '#ef4444' }, habibao: { name: 'Habibão Esfihas', price: 12000000, color: '#16a34a' }, bobao: { name: "Bobão's Lanches", price: 8000000, color: '#dc2626' } },
    units: { loja: { label: 'restaurante', price: 2400000, rev: 150000, cost: 97000 }, drive: { label: 'drive-thru de rodovia', price: 4800000, rev: 300000, cost: 195000 } } },
  cars: { label: 'lojas de carro e importados', one: 'loja de carro', icon: '🚘', base: 0.85, max: 25,
    desc: 'Pátios de seminovos giram rápido; showrooms de importados vendem menos carros, mas cada venda dá muito mais margem.',
    brands: { feirao21: { name: 'Feirão Seminovos 21', price: 6000000, color: '#22c55e', units: ['patio'] }, rodao: { name: 'Rodão Seminovos', price: 9500000, color: '#0ea5e9', units: ['patio'] },
      importsp: { name: 'Paulista Import Motors', price: 38000000, color: '#a855f7', units: ['showroom'] }, italia: { name: 'Itália Motors Importados', price: 62000000, color: '#dc2626', units: ['showroom'] } },
    units: { patio: { label: 'pátio de seminovos', price: 3200000, rev: 190000, cost: 124000 }, showroom: { label: 'showroom de importados', price: 14000000, rev: 860000, cost: 565000 } } },
  jewel: { label: 'joalherias', one: 'joalheria', icon: '💍', base: 0.8, max: 30,
    desc: 'Margem alta e estoque caro. Com a mina de ouro, o ouro sai do seu garimpo: custo 8% menor.',
    brands: { vivarra: { name: 'Vivarra Joias', price: 22000000, color: '#be123c' }, hestrela: { name: 'H. Estrela Joalheiros', price: 45000000, color: '#0f172a' }, garimpo: { name: 'Ouro do Garimpo', price: 8000000, color: '#ca8a04' } },
    units: { loja: { label: 'loja de shopping', price: 3600000, rev: 230000, cost: 142000 }, boutique: { label: 'boutique de luxo', price: 9500000, rev: 640000, cost: 402000 } } },
  realty: { label: 'imobiliárias', one: 'imobiliária', icon: '🏠', base: 0.92, max: 60, appreciate: 0.003,
    desc: 'Compre casas e alugue. O aluguel paga IPTU, manutenção e a administração; a casa valoriza com o tempo e vende pelo valor de mercado.',
    brands: { lopex: { name: 'Lopex Imóveis', price: 9000000, color: '#2563eb' }, quintal: { name: 'Quinto Quintal Imóveis', price: 16000000, color: '#f97316' } },
    units: { casa: { label: 'casa', price: 480000, rev: 3200, cost: 1100 }, sobrado: { label: 'sobrado', price: 1250000, rev: 8000, cost: 2900 }, mansao: { label: 'mansão', price: 6500000, rev: 38000, cost: 15000 } } },
  auction: { label: 'casas de leilão', one: 'casa de leilão', icon: '🔨', base: 0.8, max: 15, season: [5, 6, 7, 8, 9], seasonPull: 1.25,
    desc: 'Pavilhões alugados para leilões de gado e cavalos. A temporada forte é de maio a setembro.',
    brands: { nelorepq: { name: 'Parque de Leilões Nelore', price: 7000000, color: '#a16207' }, leilaobr: { name: 'Leilão Rural Brasil', price: 14000000, color: '#15803d' } },
    units: { pavilhao: { label: 'pavilhão de leilão', price: 2800000, rev: 175000, cost: 113000 } } },
  air: { label: 'táxi aéreo e jatos', one: 'empresa de aviação', icon: '✈️', base: 0.78, max: 30,
    desc: 'Compre o hangar e os aviões, e alugue para os clientes do mundo por hora de voo. Cada hangar guarda 4 aviões. Avião parado custa caro (tripulação, seguro e manutenção).',
    brands: { azuu: { name: 'Azuu Táxi Aéreo', price: 15000000, color: '#2563eb' }, jatao: { name: 'Jatão Executive', price: 32000000, color: '#111827' }, brigadeiro: { name: 'Céu de Brigadeiro Aviação', price: 8000000, color: '#0284c7' } },
    units: { hangar: { label: 'hangar (4 aviões)', price: 6500000, rev: 0, cost: 26000, slots: 4 }, mono: { label: 'monomotor', price: 2200000, rev: 140000, cost: 84000, slot: 1 },
      turbo: { label: 'turboélice', price: 14000000, rev: 860000, cost: 520000, slot: 1 }, jato: { label: 'jato executivo', price: 46000000, rev: 2700000, cost: 1650000, slot: 1 } } },
  boat: { label: 'marinas e lanchas', one: 'marina', icon: '🛥️', base: 0.75, max: 30, season: SUMMER, seasonPull: 1.35, offPull: 0.75,
    desc: 'Galpão náutico (6 vagas) e lanchas para alugar. Verão (dezembro a março) lota; no inverno a procura cai.',
    brands: { angra21: { name: 'Marina Angra 21', price: 9000000, color: '#0891b2' }, ilhabela: { name: 'Estaleiro Ilhabela', price: 16000000, color: '#1d4ed8' } },
    units: { galpao: { label: 'galpão náutico (6 vagas)', price: 4000000, rev: 0, cost: 15000, slots: 6 }, lancha: { label: 'lancha 32 pés', price: 1100000, rev: 70000, cost: 38000, slot: 1 },
      iate50: { label: 'iate 50 pés', price: 6000000, rev: 380000, cost: 205000, slot: 1 }, iate80: { label: 'iate 80 pés', price: 22000000, rev: 1380000, cost: 745000, slot: 1 } } },
  hotel: { label: 'hotéis de luxo', one: 'rede de hotel', icon: '🏨', base: 0.82, max: 12, season: VAC, seasonPull: 1.25,
    desc: 'Os mais caros do setor: diárias altas, mas a folha, a manutenção e a energia não param. Férias de verão e de julho enchem os quartos.',
    brands: { copapalacio: { name: 'Copacabana Palácio', price: 85000000, color: '#f8fafc' }, fazzano: { name: 'Fazzano Hotéis', price: 60000000, color: '#78350f' }, tchai: { name: 'Tchai Resort', price: 34000000, color: '#065f46' } },
    units: { boutique: { label: 'hotel boutique (40 quartos)', price: 26000000, rev: 1500000, cost: 975000 }, resort: { label: 'resort (200 quartos)', price: 92000000, rev: 5200000, cost: 3380000 } } },
  // eletrônicos: só lá fora (empresas-pais.js). Black Friday e Natal (novembro e dezembro) vendem mais.
  tech: { label: 'lojas de eletrônicos', one: 'loja de eletrônicos', icon: '📱', base: 0.86, max: 30, season: [11, 12], seasonPull: 1.3,
    desc: 'Celulares, computadores e videogames. A loja de shopping gira rápido; a loja conceito (flagship) vende o lançamento mais caro e dá mais margem. Black Friday e Natal enchem as lojas.',
    brands: {},
    units: { loja: { label: 'loja de shopping', price: 3000000, rev: 200000, cost: 128000 }, flagship: { label: 'loja conceito (flagship)', price: 12000000, rev: 760000, cost: 490000 } } },
  // adegas: loja e wine bar vendem no balcão; a logística (centro de distribuição + vans e caminhões refrigerados) entrega para
  // restaurantes, hotéis e clientes. Inverno (junho e julho) e fim de ano (dezembro) vendem mais vinho.
  adega: { label: 'adegas e distribuidoras de vinho', one: 'adega', icon: '🍷', base: 0.86, max: 40, season: [6, 7, 12], seasonPull: 1.25,
    desc: 'Adega de rua e wine bar vendem no balcão. A logística é outra frente: o centro de distribuição guarda 6 veículos, e cada van ou caminhão refrigerado entrega para restaurantes, hotéis e clientes. Inverno e fim de ano vendem mais.',
    brands: { serragaucha: { name: 'Adega Serra Gaúcha', price: 7000000, color: '#7f1d1d' }, portoimports: { name: 'Porto & Douro Importadora', price: 18000000, color: '#581c87' },
      emporiotannat: { name: 'Empório Tannat', price: 30000000, color: '#4c0519', units: ['winebar', 'cd', 'van', 'caminhao'] } },
    units: { loja: { label: 'adega de rua', price: 1600000, rev: 105000, cost: 68000 }, winebar: { label: 'wine bar', price: 4200000, rev: 270000, cost: 175000 },
      cd: { label: 'centro de distribuição (6 veículos)', price: 4500000, rev: 0, cost: 20000, slots: 6 }, van: { label: 'van de entrega', price: 260000, rev: 22000, cost: 14000, slot: 1 },
      caminhao: { label: 'caminhão refrigerado', price: 850000, rev: 70000, cost: 45000, slot: 1 } } },
};
// ramos do que cada país tem de mais famoso (empresas-pais.js): mesmas regras, marcas só lá fora
for (const [k, E] of Object.entries(ESPECIAIS)) { const { price, ...S } = E; SECTORS[k] = { ...S, brands: {} }; }
// fábricas de carros no Brasil (paródias, como as outras marcas): fábrica, concessionária e a logística (pátio + cegonheiras, empresas-pais.js)
Object.assign(SECTORS.montadora, { label: 'fábricas de carros', one: 'fábrica de carros',
  desc: 'Montadora nacional: a linha de montagem fabrica os carros, as cegonheiras levam do pátio de logística para as concessionárias e a concessionária da marca vende. Faturamento gigante e custo pesado. A linha de montagem QUEBRA: robô de solda, prensa, esteira ou pintura param e a fábrica inteira fica sem produzir. Mecânicos industriais deixam a quebra rara e consertam sozinhos.' });
Object.assign(SECTORS.montadora.brands, {
  cerrado: { name: 'Cerrado Automotores', price: 150000000, color: '#ca8a04' },
  tupi: { name: 'Tupi Motors do Brasil', price: 260000000, color: '#16a34a' },
  onca: { name: 'Onça Veículos', price: 400000000, color: '#ea580c' },
});
// linha de montagem: quebra por mês (sem mecânico 14%, com mecânico 3%); com mecânico, ele mesmo conserta (70% por mês, sem pagar a peça)
export const FAB = { sal: 220000, risk: 0.14, riskMec: 0.03, fix: 0.7, loss: 0.12 };
export const FAB_PARTS = ['o robô de solda da linha de montagem', 'a prensa que estampa as latarias', 'a esteira da linha de montagem', 'a cabine de pintura robotizada', 'o banco de testes dos motores'];
const fabLines = b => (b.units || []).filter(u => u.t === 'fabrica').length;
export const fabSal = b => FAB.sal * Math.max(1, fabLines(b));
export const LEVELS = { popular: { label: 'preço popular', mult: 0.85, pull: 1.18 }, normal: { label: 'preço normal', mult: 1, pull: 1 }, premium: { label: 'preço premium', mult: 1.22, pull: 0.8 } };
export const SECTOR_FIXED = 0.0012;
// piso de lucro: empresa com unidades funcionando fatura pelo menos os custos + 4%, mesmo com o setor em baixa ou em excesso
// (antes o empate ficava em 62-76% de ocupação e, com o ciclo em excesso (×0,55), quase todo setor dava prejuízo todo mês: Buu 30/11)
export const MIN_MARGIN = 0.04;
// v381: custos das unidades de lanchonete, adega, leilão e hotel baixados para empatar com ~65% de ocupação (era 67% a 76%: com a ocupação normal de 70% a 83% sobrava quase nada)   // sede, marketing e sistemas: % do preço da marca por mês
export const unitTypes = (cat, brand) => { const S = SECTORS[cat]; return S.brands[brand]?.units || Object.keys(S.units); };
export const unitCount = (b, t) => (b.units || []).filter(u => u.t === t).length;
export const slotsOf = (cat, b) => { const U = SECTORS[cat].units; let free = 0, need = false; for (const u of b.units || []) { free += U[u.t].slots || 0; free -= U[u.t].slot || 0; if (U[u.t].slot) need = true; } return { free, need: need || Object.values(U).some(x => x.slots) }; };
export const unitValue = (cat, u, month) => { const S = SECTORS[cat], p = S.units[u.t].price; return Math.round(S.appreciate ? p * grow(month - (u.at || month) + 1, S.appreciate, 2.2) * 0.95 : p * 0.6); };
export function buyUnit(s, cat, id, t) {
  const S = SECTORS[cat], b = find(s, cat, id), U = S?.units[t]; if (!b || !U || !unitTypes(cat, b.brand).includes(t)) return 'unidade inválida.';
  if ((b.units || []).length >= S.max) return `limite de ${S.max} unidades por marca.`;
  if (U.slot && slotsOf(cat, b).free < U.slot) return `sem vaga: compre antes um ${Object.values(S.units).find(x => x.slots).label.split(' (')[0]}.`;
  if (s.money < U.price) return 'dinheiro insuficiente.';
  s.money -= U.price; (b.units ??= []).push({ t, at: s.month || 1 }); return null;
}
export function sellUnit(s, cat, id, t) {
  const S = SECTORS[cat], b = find(s, cat, id); if (!b) return { err: 'negócio não encontrado.' };
  const k = (b.units || []).findLastIndex(u => u.t === t); if (k < 0) return { err: 'você não tem essa unidade.' };
  if (S.units[t].slots && slotsOf(cat, b).free < S.units[t].slots) return { err: 'tire antes o que ocupa as vagas (aviões, lanchas ou veículos): eles ficariam sem vaga.' };
  const v = unitValue(cat, b.units[k], s.month || 1); b.units.splice(k, 1); s.money += v; return { value: v };
}
// mês da rede: ocupação × faturamento cheio − custo fixo
// ---------- demanda dos setores: ciclos longos iguais para todos (0,83 a 1,17) × choque de crise/evento (econ.js) ----------
export const SHOCK = {};   // setor → multiplicador da demanda enquanto um evento durar (preenchido pela economia do mundo)
export const sectorTrend = (cat, m) => { const k = Object.keys(SECTORS).indexOf(cat) + 1; return +((1 + 0.12 * Math.sin(m * 0.045 + k * 1.7) + 0.05 * Math.sin(m * 0.13 + k)) * (SHOCK[cat] || 1) * CY.mult('empresas')).toFixed(3); };
export const trendLabel = v => (v >= 1.06 ? 'em alta' : v <= 0.94 ? 'em baixa' : 'estável');
// a marca valoriza conforme a gestão: reputação alta e setor em alta fazem crescer; reputação ruim e setor fraco desvalorizam
export const brandGrowth = (rep, trend) => 0.002 + 0.006 * (rep - 0.6) + 0.02 * (trend - 1);
// ---------- oportunidades de aquisição: a cada 6 meses do mundo, uma marca "em dificuldades" sai 30% mais barata ----------
// (começa com reputação baixa: é uma recuperação, não lucro na hora)
export const DEAL = { off: 0.3, rep: 0.45, every: 6 };
const hsh = n => { const x = Math.sin(n * 91.345 + 7.7) * 43758.5453; return x - Math.floor(x); };
export function dealOf(cat, brand, m) {
  const all = Object.entries(SECTORS).flatMap(([c, S]) => Object.keys(S.brands).filter(b => !S.brands[b].pais).map(b => `${c}:${b}`)), w = Math.floor((m || 1) / DEAL.every);
  return all[Math.floor(hsh(w) * all.length)] === `${cat}:${brand}` ? { off: DEAL.off, until: (w + 1) * DEAL.every } : null;
}
export const priceOf = (cat, brand, m) => { const p = LISTS[cat]?.[brand]?.price || 0, d = dealOf(cat, brand, m); return d ? Math.round(p * (1 - d.off) / 1000) * 1000 : p; };
// análise do investimento (rede com unidades): compra + 5 unidades, reputação subindo, marca valorizando
export const WORLD_MONTH_MIN = 10;
export function analysis(cat, brand, m) {
  const S = SECTORS[cat]; if (!S || !S.brands[brand]) return null;
  const ut = unitTypes(cat, brand).find(k => S.units[k].rev > 0); if (!ut) return null;
  const U = S.units[ut], d = dealOf(cat, brand, m), price = priceOf(cat, brand, m), tr = sectorTrend(cat, m), g = grow(m, 0.0004, 2);
  const seasonAvg = S.season ? (S.season.length * S.seasonPull + (12 - S.season.length) * (S.offPull || 1)) / 12 : 1;
  const unitAt = (rep, trend = tr) => U.rev * Math.min(1, S.base * rep * seasonAvg * trend * 0.97) * g - U.cost * g;
  const fixed = S.brands[brand].price * SECTOR_FIXED, hub = Object.values(S.units).find(x => x.slots), n = Math.min(5, S.max);
  const invest = price + n * U.price + (hub ? Math.ceil(n / hub.slots) * hub.price : 0);
  let rep = d ? DEAL.rep : 0.75, vg = 1, cash = 0, firstProfit = null, payback = null;
  for (let k = 1; k <= 600 && payback == null; k++) {
    const costM = n * U.cost * g + fixed + (hub ? hub.cost * Math.ceil(n / hub.slots) : 0), r = Math.max(n * unitAt(rep, sectorTrend(cat, m + k)) - fixed - (hub ? hub.cost * Math.ceil(n / hub.slots) : 0), costM * MIN_MARGIN);   // mesmo piso de lucro do mês
    const trend = sectorTrend(cat, m + k);
    cash += r; if (firstProfit == null && r > 0) firstProfit = k;
    vg = Math.max(0.6, Math.min(2.5, vg * (1 + brandGrowth(rep, trend))));
    const resale = S.brands[brand].price * (d ? 1 - d.off : 1) * vg * 0.85 + n * (S.appreciate ? U.price * grow(k, S.appreciate, 2.2) * 0.95 : U.price * 0.6);
    if (cash + resale >= invest) payback = k;
    rep = Math.min(1, rep + 0.007);
  }
  const margin = (U.rev * Math.min(1, S.base * seasonAvg) * 0.97 - U.cost) / U.cost;
  const risk = margin < 0.08 || S.season ? 'alto' : margin < 0.18 || unitAt(d ? DEAL.rep : 0.75) < 0 ? 'médio' : 'baixo';
  return { unit: U.label, units: n, price, deal: d, invest, fixed, trend: tr, unitNow: unitAt(d ? DEAL.rep : 0.75), unitTop: unitAt(1), firstProfit, payback, risk, seasonal: !!S.season, hub: hub?.label };
}
// conta do mês de uma empresa de setor (a mesma regra no fechamento e na previsão da tela): jit = sorte do mês (0,82 a 1,12; média 0,97)
const unitGrow = m => grow(m, 0.0004, 2);   // aluguel, salários e preços sobem com o tempo do mundo (até o dobro)
export const unitNow = (cat, t, m, level = 'normal') => { const U = SECTORS[cat].units[t], L = LEVELS[level] || LEVELS.normal; return { rev: U.rev * L.mult * unitGrow(m), cost: U.cost * unitGrow(m) }; };
export function sectorCalc(s, cat, b, m, level, rep, jit) {
  const S = SECTORS[cat], L = LEVELS[level] || LEVELS.normal, moy = monthOfYear(m);
  const season = S.season ? (S.season.includes(moy) ? S.seasonPull : S.offPull || 1) : 1;
  const tr = sectorTrend(cat, m), occ = Math.max(0.12, Math.min(1, S.base * rep * L.pull * season * tr * jit));
  let rev = 0, cost = (S.brands[b.brand]?.price || 0) * SECTOR_FIXED;
  for (const u of b.units || []) { const U = S.units[u.t]; rev += U.rev * L.mult * occ * unitGrow(m); cost += U.cost * unitGrow(m); }
  if (cat === 'jewel' && s?.mina) cost *= 0.92;
  if (cat === 'montadora' && b.mec) cost += fabSal(b);   // mecânicos industriais da linha de montagem
  let o = occ, floor = false;
  // piso: clientes fiéis seguram a casa. Sem teto de 100%: com poucas unidades (1 casa numa imobiliária) a sede da marca
  // custava mais que o faturamento cheio e dava prejuízo todo mês (Buu 30/11)
  if (rev > 0 && rev < cost * (1 + MIN_MARGIN)) { o = Math.min(1, occ * cost * (1 + MIN_MARGIN) / rev); rev = cost * (1 + MIN_MARGIN); floor = true; }
  return { rev, cost, occ: o, tr, floor };
}
export function sectorMonth(s, cat, b, m, rng) {
  const L = LEVELS[b.level] || LEVELS.normal;
  b.rep = Math.max(0.35, Math.min(1, (b.rep ?? 0.75) + (L.pull - 1) * 0.04 + 0.007 + (rng() - 0.5) * 0.03));
  const r = sectorCalc(s, cat, b, m, b.level, b.rep, 0.82 + rng() * 0.3);
  b.vg = Math.max(0.6, Math.min(2.5, (b.vg ?? 1) * (1 + brandGrowth(b.rep, r.tr))));   // valor da marca acompanha a gestão
  b.occ = r.occ; return { rev: r.rev, cost: r.cost, occ: r.occ };
}
// previsão do próximo mês em cada tipo de preço (popular, normal, premium), com a sorte média e o multiplicador de lucro do jogo
export function levelPreview(s, cat, b, m = (s.month || 1) + 1) {
  return Object.keys(LEVELS).map(k => { const r = sectorCalc(s, cat, b, m, k, b.rep ?? 0.75, 0.97), rev = r.rev * T.bizMult * mult(s, 'biz'); return { k, occ: r.occ, rev, cost: r.cost, net: rev - r.cost, floor: r.floor }; });
}

// ---------- galpões ----------
export const WAREHOUSES = {
  g500: { label: 'galpão 500 t', cap: 500, price: 1800000 },
  g2000: { label: 'armazém 2.000 t', cap: 2000, price: 6500000 },
  g8000: { label: 'complexo de silos 8.000 t', cap: 8000, price: 22000000 },
};
export const FREE_TONS = 60, UNIT_KG = { soja: 60, milho: 60, cafe: 60, laranja: 40.8 }, WH_UPKEEP = 0.0025, WH_INFL = 0.0008;
export const whPrice = (type, month) => Math.round(WAREHOUSES[type].price * grow(month, WH_INFL, 2.5) / 1000) * 1000;

export const LISTS = { banks: BANKS, isps: ISPS, markets: MARKETS, usinas: USINAS, ...Object.fromEntries(Object.entries(SECTORS).map(([k, S]) => [k, S.brands])) };
export const CAT_KEYS = Object.keys(LISTS);
export const CAT_LABEL = { banks: 'bancos', isps: 'provedores de internet', markets: 'supermercados', usinas: 'usinas', ...Object.fromEntries(Object.entries(SECTORS).map(([k, S]) => [k, S.label])) };
// morar fora: as marcas do país onde o jogador está entram nas listas (uma vez); a loja mostra só as do lugar (here)
const used = new Set();
export function useCountry(cc) {
  if (!cc || used.has(cc)) return; used.add(cc);
  for (const [cat, L] of Object.entries(brandsOf(cc))) Object.assign(LISTS[cat], L);
}
// nome de qualquer marca, também das de fora que não estão carregadas neste aparelho
// foto da marca: a do Brasil pelo id; a de fora pela marca ou pelo ramo (null = só o logo)
export const imgOf = (cat, id) => { const b = LISTS[cat]?.[id] || brandsOf(String(id).slice(0, 2))[cat]?.[id]; return b?.pais ? b.img || null : id; };
export const nameOf = (cat, id) => LISTS[cat]?.[id]?.name || brandsOf(String(id).slice(0, 2))[cat]?.[id]?.name || null;
export const here = s => s?.exterior?.pais || 'br';
export const LOCK_USD = 50000;   // lá fora: imigrante sem histórico só compra empresa depois de juntar isso trabalhando (emigra-ui.js)
export const lockedAbroad = s => !!s?.exterior && (s.exterior.total || 0) < LOCK_USD;
export const isHere = (s, c) => (c?.pais || 'br') === here(s);
export function ensure(s) {
  useCountry(s?.exterior?.pais);
  s.biz ??= { banks: [], isps: [], markets: [], wh: [] };
  for (const k of [...CAT_KEYS, 'wh']) s.biz[k] = (s.biz[k] || []).filter(Boolean);
  { const ids = new Set(); for (const k of [...CAT_KEYS, 'wh']) for (const x of s.biz[k]) { if (ids.has(x.id)) x.id = nid(s); ids.add(x.id); } }
  if (s.biz.legacy == null) { const t = tons(s); s.biz.legacy = Math.max(0, Math.ceil(t - FREE_TONS)); }   // quem já tinha estoque grande não perde nada
  return s.biz;
}
const nid = s => `b${(s.nextId = (s.nextId || 1) + 1)}`;
export const brandValue = (b, cat, month) => (SECTORS[cat] && b.vg != null ? Math.round((b.paid || LISTS[cat][b.brand].price) * b.vg * 0.85) : Math.round(LISTS[cat][b.brand].price * grow(month - (b.at || month) + 1, 0.0004, 2) * 0.85));
// no máximo 2 empresas por jogador (galpão não conta). Quem já tinha mais fica com todas, mas só compra outra depois de vender.
// limite de MAX_COMPANIES marcas POR RAMO (bancos, provedores, supermercados...): ramos diferentes podem ter mais. Quem tem muitas paga GROUP_TAX.
export const MAX_COMPANIES = 2;
export const companies = (s, cat) => (cat ? [cat] : CAT_KEYS).reduce((t, k) => t + (s.biz?.[k] || []).length, 0);
export const full = (s, cat) => !!cat && companies(s, cat) >= MAX_COMPANIES;
export const limitMsg = (name, cat) => `📜 Junta Comercial 21: o seu CPF já é sócio-administrador de ${MAX_COMPANIES} empresas ${cat && CAT_LABEL[cat] ? `do ramo de ${CAT_LABEL[cat]}` : 'desse ramo'}, o limite para um mesmo empresário no mesmo ramo. Empresas de outro ramo você pode comprar. Para assumir ${name ? `a ${name}` : 'outra empresa'}, venda uma desse ramo primeiro (na loja ou no Feirão 21).`;
// imposto do grupo econômico: a partir da 3ª empresa, a Receita cobra IRPJ adicional sobre o lucro somado das empresas (5% por empresa a mais, até 35%)
export const GROUP_FREE = 2, GROUP_STEP = 0.05, GROUP_MAX = 0.35;
export const groupRate = n => Math.min(GROUP_MAX, Math.max(0, n - GROUP_FREE) * GROUP_STEP);
// lá fora: cota do visto de investidor. Estrangeiro compra no máximo FOREIGN_CAP marcas no país, e cada compra nova espera a aprovação
// do órgão de investimento (FOREIGN_WAIT de tempo real desde a última). Quem já tem mais que a cota fica com tudo (só não compra mais). Notícia 62.
export const FOREIGN_CAP = 4, FOREIGN_WAIT = 24 * 36e5;
export const foreignBlock = (s, now = Date.now()) => {
  if (here(s) === 'br') return null;
  const n = companies(s); if (n >= FOREIGN_CAP) return `cota do visto de investidor cheia: estrangeiro tem no máximo ${FOREIGN_CAP} empresas no país (você tem ${n}).`;
  const left = (Number(s.fbuyAt) || 0) + FOREIGN_WAIT - now; if (left > 0) return `o órgão de investimento ainda analisa a sua última compra: a próxima empresa é liberada em ${Math.ceil(left / 36e5)} h.`;
  return null;
};
export function buy(s, cat, brand) {
  ensure(s);
  const C = LISTS[cat]?.[brand]; if (!C) return 'marca inválida.';
  if (full(s, cat)) return limitMsg(C.name, cat);
  if (s.biz[cat].some(b => b.brand === brand)) return 'você já é dono dessa marca.';
  const price = SECTORS[cat] ? priceOf(cat, brand, s.month || 1) : C.price, deal = SECTORS[cat] && dealOf(cat, brand, s.month || 1);
  if (s.money < price) return 'dinheiro insuficiente para comprar a marca.';
  s.money -= price;
  const b = { id: nid(s), brand, at: s.month || 1, ...(SECTORS[cat] ? { paid: price, vg: 1 } : C.pais ? { paid: price } : {}) };   // paid: o servidor (srv_biz) avalia a marca de fora pelo que foi pago
  if (cat === 'banks') Object.assign(b, { capital: 0, loans: [], policy: 'moderado' });
  if (cat === 'isps') Object.assign(b, { ports: 0, subs: 0, plan: 69, net: 0 });
  if (cat === 'markets') Object.assign(b, { markup: 22, rep: 0.6 });
  if (SECTORS[cat]) Object.assign(b, { units: [], level: 'normal', rep: deal ? DEAL.rep : 0.75 });   // empresa em dificuldades: reputação para recuperar
  s.biz[cat].push(b); return null;
}
export const find = (s, cat, id) => s.biz?.[cat]?.find(b => b.id === id);
// vender: a marca sai por 85% do valor atual; caixa do banco volta inteiro, carteira de empréstimos com deságio
export function saleValue(s, cat, b) {
  const m = s.month || 1, brand = brandValue(b, cat, m);
  if (cat === 'banks') return brand + b.capital + Math.round(b.loans.reduce((t, l) => t + l.bal, 0) * 0.8);
  if (cat === 'isps') return brand + Math.round(b.net * 0.45 + b.subs * 300);
  if (cat === 'markets' || cat === 'usinas') return brand;
  if (SECTORS[cat]) return brand + (b.units || []).reduce((t, u) => t + unitValue(cat, u, m), 0);
  return 0;
}
export function sell(s, cat, id) {
  const b = find(s, cat, id); if (!b) return { err: 'negócio não encontrado.' };
  const v = saleValue(s, cat, b); s.money += v; s.biz[cat] = s.biz[cat].filter(x => x !== b); return { value: v };
}
// ---------- banco: aportar e sacar caixa para emprestar ----------
export function deposit(s, id, amt) { const b = find(s, 'banks', id); amt = Math.floor(amt); if (!b || amt <= 0) return 'valor inválido.'; if (amt > s.money) return 'dinheiro insuficiente.'; s.money -= amt; b.capital += amt; return null; }
export function withdraw(s, id, amt) { const b = find(s, 'banks', id); amt = Math.floor(amt); if (!b || amt <= 0) return 'valor inválido.'; if (amt > b.capital) return 'o banco não tem esse dinheiro em caixa (o resto está emprestado).'; b.capital -= amt; s.money += amt; return null; }
// ---------- provedor: construir rede (portas) e escolher o plano ----------
export function build(s, id, packs = 1) {
  const b = find(s, 'isps', id), C = b && ISPS[b.brand]; if (!b) return 'provedor não encontrado.';
  const n = Math.min(packs * PORT_PACK, C.homes - b.ports); if (n <= 0) return 'a cidade inteira já tem rede.';
  const cost = n * PORT_COST; if (cost > s.money) return 'dinheiro insuficiente para construir a rede.';
  s.money -= cost; b.ports += n; b.net += cost; return null;
}
export const pmt = (bal, r, n) => (r ? bal * r / (1 - (1 + r) ** -n) : bal / n);

// ---------- reivindicações dos funcionários (tune.js LABOR, lançadas pelo admin) ----------
// decisão do dono em b.labor[id]: 'sim' (deu o aumento: a equipe leva share do faturamento) ou 'nao' (quit pediram as contas:
// a empresa fatura quit a menos). Sem resposta depois do prazo conta como recusa.
export const laborPending = (b, cat, now = Date.now()) => LABOR.filter(e => e.cat === cat && !b?.labor?.[e.id] && now < e.until);
export function laborCut(b, cat, now = Date.now()) {
  let keep = 1, gave = 0, lost = 0;
  for (const e of LABOR) {
    if (e.cat !== cat) continue;
    let d = b.labor?.[e.id]; if (!d && now >= e.until) d = (b.labor ??= {})[e.id] = 'nao';
    if (d === 'sim') { keep *= 1 - e.share; gave++; } else if (d === 'nao') { keep *= 1 - e.quit; lost++; }
  }
  return { keep, gave, lost };
}
// recontratar a equipe desfalcada: paga REHIRE (15%) do valor da empresa x o quanto da equipe saiu; a decisão 'nao' vira 'rec' (sem corte).
const REHIRE = 0.15;
export function laborRehireCost(s, cat, b) {
  laborCut(b, cat);   // fecha os prazos vencidos como 'nao'
  const v = saleValue(s, cat, b); let c = 0;
  for (const e of LABOR) if (e.cat === cat && b.labor?.[e.id] === 'nao') c += v * e.quit * REHIRE;
  return Math.round(c * 100) / 100;
}
export function laborRehire(s, cat, id) {
  const b = find(s, cat, id); if (!b) return 'negócio não encontrado.';
  const c = laborRehireCost(s, cat, b); if (!(c > 0)) return 'não há equipe para recontratar.';
  if (c > s.money) return 'dinheiro insuficiente para recontratar a equipe.';
  s.money -= c; for (const e of LABOR) if (e.cat === cat && b.labor?.[e.id] === 'nao') b.labor[e.id] = 'rec';
  return { cost: c };
}
// ---------- concorrência, participação nos lucros e imposto dos bancos (tune.js ECON; valem a partir de ECON.from, avisado no jornal) ----------
export const COMP = 0.1, PLR_TARGET = 0.012, PLR_SHARE = 0.3, BANK_TAX = 0.15;
// ---------- equipe de cibersegurança (ciber.js: ataques hackers de 4 em 4 dias) ----------
// fee = contratação (% do preço da marca); sal = salário por mês (% do preço da marca); cap = no banco, + % do dinheiro em caixa (quem guarda mais paga mais)
// Conta (v346): o banco que não contrata perde ~12% do caixa por ataque; a equipe custa parecido ao longo de 4 dias, mas o caixa fica protegido
export const CYBER = { banks: { fee: 0.15, sal: 0.0005, cap: 0.00005 }, isps: { fee: 0.08, sal: 0.0004 }, markets: { fee: 0.08, sal: 0.0004 } };
const cyPrice = (c, b) => LISTS[c]?.[b.brand]?.price || 0;
export const cyberFee = (c, b) => Math.max(50000, Math.round(cyPrice(c, b) * (CYBER[c]?.fee || 0) / 1000) * 1000);
export const cyberSal = (c, b) => (b?.cyber ? Math.round(cyPrice(c, b) * (CYBER[c]?.sal || 0) + Math.max(0, Number(b.capital) || 0) * (CYBER[c]?.cap || 0)) : 0);
// depois de um ataque, os clientes voltam aos poucos: metade no mês do ataque, todos em 36 meses
export const hackF = (b, m) => (b?.hack ? Math.min(1, b.hack.f + (1 - b.hack.f) * Math.max(0, m - b.hack.at) / 36) : 1);
export const econOn = (now = Date.now()) => now >= ECON.from;
// cada concorrente a mais no jogo tira clientes: 2 → 91%, 4 → 77%, 10 → 53%
export const compF = (cat, now) => (econOn(now) ? 1 / (1 + COMP * Math.max(0, (ECON[cat] || 1) - 1)) : 1);
// lucro do mês acima de 1,2% do investido: 30% do excedente vira participação dos funcionários
export const plr = (profit, base, now) => (econOn(now) && profit > base * PLR_TARGET ? (profit - base * PLR_TARGET) * PLR_SHARE : 0);
const laborTxt = (name, L) => `${name}: ${L.gave && L.lost ? 'aumento dos funcionários e equipe desfalcada' : L.gave ? 'aumento salarial (participação dos funcionários no faturamento)' : 'equipe desfalcada (funcionários pediram as contas): faturamento menor'}`;
export function monthly(s, rng = Math.random, off = null) {   // off: ids das empresas paradas no apagão (tempestade.js)
  ensure(s); const out = [], m = s.month || 1, add = (txt, val = 0, parts) => { if (val > 0) val *= T.bizMult * mult(s, 'biz'); s.money += val; out.push({ txt, val: Math.round(val * 100) / 100, ...(parts ? { parts } : {}) }); };   // bizMult: painel admin
  const labor = (b, cat, name, rev) => { const L = laborCut(b, cat); if (L.keep >= 1 || !(rev > 0)) return 0; const cut = rev * (1 - L.keep); add(laborTxt(name, L), -cut); return cut; };
  // bancos
  for (const b of s.biz.banks) {
    const C = BANKS[b.brand], P = POLICY[b.policy] || POLICY.moderado;
    add(`${C.name}: folha (${C.staff} funcionários) e despesas da agência`, -(C.staff * SALARY + C.price * BANK_FIXED));
    let interest = 0, lost = 0;
    for (const l of b.loans) {
      const due = Math.min(l.bal * (1 + l.rate), pmt(l.bal, l.rate, l.left)), int = l.bal * l.rate;
      if (rng() < l.bad * (gearOn(b, 'biro') ? 0.6 : 1) / TERM) { lost += l.bal; l.bal = 0; continue; }   // calote
      interest += int; b.capital += due; l.bal = Math.max(0, l.bal + int - due); l.left--;
    }
    b.loans = b.loans.filter(l => l.bal > 1 && l.left > 0);
    const avg = C.avg * grow(m, 0.0006, 3), want = Math.round(C.req * P.demand * compF('banks') * hackF(b, m) * (0.85 + rng() * 0.3));
    let lent = 0, n = 0;
    for (let k = 0; k < want; k++) { const amt = Math.round(avg * (0.4 + rng() * 1.2)); if (amt > b.capital) break; b.capital -= amt; lent += amt; n++; }
    if (lent) b.loans.push({ bal: lent, rate: +(P.rate * (econOn() ? ECON.selic : 1)).toFixed(4), left: TERM, bad: P.bad, n });   // Selic: só nos empréstimos novos
    if (b.loans.length > 14) { const [a, c] = b.loans.splice(0, 2); b.loans.unshift({ bal: a.bal + c.bal, rate: a.rate, left: Math.max(a.left, c.left), bad: Math.max(a.bad, c.bad), n: a.n + c.n }); }
    { const L = laborCut(b, 'banks'); if (L.keep < 1 && interest > 0) { const cut = Math.round(interest * (1 - L.keep)); b.capital -= cut; interest -= cut; out.push({ txt: `${laborTxt(C.name, L)}: ${Math.round(cut).toLocaleString('pt-BR')} a menos de juros no caixa`, val: 0 }); } }
    const cs = cyberSal('banks', b); if (cs) add(`${C.name}: salário da equipe de cibersegurança`, -cs);
    if (b.hack && hackF(b, m) >= 1) delete b.hack;
    const profit = interest - lost - cs - (C.staff * SALARY + C.price * BANK_FIXED), pl = plr(profit, C.price), tax = econOn() && profit - pl > 0 ? (profit - pl) * BANK_TAX : 0;
    if (pl + tax > 0) { b.capital -= Math.min(pl + tax, Math.max(0, b.capital)); out.push({ txt: `${C.name}: ${pl ? `participação nos lucros dos bancários ${Math.round(pl).toLocaleString('pt-BR')} e ` : ''}imposto de renda e CSLL ${Math.round(tax).toLocaleString('pt-BR')}, pagos com o caixa do banco`, val: 0 }); }
    b.last = Math.round(profit - pl - tax);
    out.push({ txt: `${C.name}: ${n} empréstimos novos (${Math.round(lent).toLocaleString('pt-BR')}), juros recebidos ${Math.round(interest).toLocaleString('pt-BR')}${lost ? `, calote de ${Math.round(lost).toLocaleString('pt-BR')}` : ''}${want > n ? ` · faltou caixa para ${want - n} pedidos` : ''}`, val: 0 });
  }
  // provedores
  for (const b of s.biz.isps) {
    const C = ISPS[b.brand], P = PLANS[b.plan] || PLANS[69];
    const free = Math.max(0, b.ports - b.subs), left = Math.max(0, C.homes * 0.32 * compF('isps') - b.subs);   // concorrência: menos casas para cada provedor
    const join = b.burnt ? 0 : Math.min(free, Math.round(left * 0.06 * P.growth * hackF(b, m) * (0.8 + rng() * 0.4))), quit = Math.round(b.subs * P.churn * (0.8 + rng() * 0.4));   // provedor queimado não pega cliente novo
    b.subs = Math.max(0, b.subs + join - quit);
    if (b.burnt) b.subs = Math.round(b.subs * 0.95);   // placa queimada (tempestade.js): sem internet, 5% dos assinantes cancelam por mês
    const dark = off?.has(b.id) || !!b.burnt, rev = dark ? 0 : b.subs * b.plan * (1 - TAX_ISP), cost = (b.burnt ? 0 : b.subs * (LINK + SUPPORT)) + Math.ceil(b.subs / TECH_PER) * TECH + ISP_FIXED * TECH + b.net * MAINT;   // queimado: sem tráfego, não paga link nem suporte por assinante
    if (b.burnt) out.push({ txt: `${C.name}: parada, ${b.burnt.part} ${/^as /.test(b.burnt.part) && !/ os /.test(b.burnt.part) ? 'queimadas' : 'queimados'} no raio. Sem faturamento até comprar a peça nova na aba negócios`, val: 0 });
    else if (dark) out.push({ txt: `${C.name}: fora do ar no apagão, ${b.subs} assinantes sem internet e sem mensalidade no mês`, val: 0 });
    else add(`${C.name}: ${b.subs} assinantes (+${join} / −${quit}), mensalidades menos impostos${compF('isps') < 1 ? ` · ${ECON.isps} provedores disputando a cidade` : ''}`, rev);
    add(`${C.name}: link de internet, suporte, técnicos e manutenção da rede`, -cost);
    const lc = labor(b, 'isps', C.name, rev), pl = plr(rev - cost - lc, C.price + (b.net || 0));
    if (pl) add(`${C.name}: participação nos lucros dos técnicos e do suporte (lucro acima do normal do setor)`, -pl);
    const cs = cyberSal('isps', b); if (cs) add(`${C.name}: salário da equipe de cibersegurança`, -cs);
    if (b.hack && hackF(b, m) >= 1) delete b.hack;
    b.last = Math.round(rev - cost - lc - pl - cs);
  }
  // supermercados
  for (const b of s.biz.markets) {
    const C = MARKETS[b.brand], M = MARKUP[b.markup] || MARKUP[22];
    b.rep = Math.max(0.3, Math.min(1.2, b.rep + (M.pull - 1) * 0.04 + 0.01 + (rng() - 0.5) * 0.03));
    const dark = off?.has('markets') || !!b.burnt, clients = dark ? 0 : Math.round(C.clients * b.rep * M.pull * (0.9 + rng() * 0.2)), ticket = TICKET * grow(m, 0.0004, 2), rev = clients * ticket;
    const cogs = rev / (1 + b.markup / 100), lossv = rev * LOSSES * (gearOn(b, 'antifurto') ? 0.5 : 1), staff = C.staff * MKT_SALARY, fixed = C.price * MKT_FIXED * (hasGear(s, 'solar') ? 0.91 : 1), tax = rev * TAX_MKT;
    if (b.burnt) out.push({ txt: `${C.name}: parada, ${b.burnt.part} ${/^as /.test(b.burnt.part) && !/ os /.test(b.burnt.part) ? 'queimadas' : 'queimados'} no raio. Sem faturamento até comprar a peça nova na aba negócios`, val: 0 });
    else if (dark) out.push({ txt: `${C.name}: portas fechadas no apagão, sem vendas no mês`, val: 0 });
    else add(`${C.name}: vendas do mês (${clients.toLocaleString('pt-BR')} clientes)`, rev);
    add(`${C.name}: mercadoria, perdas, ${C.staff} funcionários, aluguel, energia e impostos`, -(cogs + lossv + staff + fixed + tax), { mercadoria: cogs + lossv, funcionarios: staff, aluguel: fixed * 0.6, luz: fixed * 0.3, agua: fixed * 0.1, imposto: tax });
    const lc = labor(b, 'markets', C.name, rev), cs = cyberSal('markets', b); if (cs) add(`${C.name}: salário da equipe de cibersegurança`, -cs);
    b.last = Math.round(rev - (cogs + lossv + staff + fixed + tax) - lc - cs);
  }
  // usinas
  for (const b of s.biz.usinas) {
    const C = USINAS[b.brand]; if (!C) continue;
    b.rate ??= 100; b.mix ??= 50;
    const safra = inSafra(C.kind, m), on = safra && b.rate > 0, U = C.kind === 'cana' ? CANA_U : LARANJA_U;
    const fixed = C.cap * U.fixed * (b.rate === 0 ? 0.7 : 1);
    let net = -fixed;
    add(`${C.name}: folha, manutenção${safra ? '' : ' da entressafra'} e energia`, -fixed);
    if (on) {
      const q = Math.round(C.cap * b.rate / 100 * (0.9 + rng() * 0.2));
      if (C.kind === 'cana') {
        const mix = b.mix / 100, rev = q * (mix * U.sugarKg * sugarPrice(m) + (1 - mix) * U.ethanolL * ethanolPrice(m));
        const cost = q * ((s.prices?.cana || 150) + U.industry + U.cct);
        add(`${C.name}: ${q.toLocaleString('pt-BR')} t de cana moídas, ${b.mix}% açúcar e ${100 - b.mix}% etanol vendidos`, rev);
        add(`${C.name}: cana dos fornecedores, indústria e logística (corte, carregamento e transporte)`, -cost, { materia: q * (s.prices?.cana || 150), industria: q * U.industry, frete: q * U.cct });
        net += rev - cost - labor(b, 'usinas', C.name, rev);
      } else {
        const own = Math.min(q, Math.floor(s.stock?.laranja || 0)); if (own) s.stock.laranja -= own;   // a laranja do seu armazém entra primeiro (sem compra e sem frete)
        const rev = q * juicePrice(m), cost = (q - own) * ((s.prices?.laranja || 38) + U.freight) + q * U.industry;
        add(`${C.name}: ${q.toLocaleString('pt-BR')} caixas processadas${own ? ` (${own.toLocaleString('pt-BR')} do seu armazém)` : ''}, suco vendido`, rev);
        add(`${C.name}: laranja comprada, indústria e frete`, -cost, { materia: (q - own) * (s.prices?.laranja || 38), frete: (q - own) * U.freight, industria: q * U.industry });
        net += rev - cost - labor(b, 'usinas', C.name, rev);
      }
    } else out.push({ txt: `${C.name}: ${safra ? 'moagem parada por você' : 'entressafra, sem moagem'}`, val: 0 });
    b.last = Math.round(net); b.lastQ = on;
  }
  // redes
  for (const cat of Object.keys(SECTORS)) for (const b of s.biz[cat]) {
    const S = SECTORS[cat], C = S.brands[b.brand]; if (!C) continue;
    const r = sectorMonth(s, cat, b, m, rng), n = (b.units || []).length;
    if (cat === 'montadora' && fabLines(b)) {   // a linha de montagem quebra; mecânico conserta sozinho
      if (b.burnt?.quebra && b.mec && rng() < FAB.fix) { out.push({ txt: `${C.name}: os mecânicos industriais consertaram ${b.burnt.part}. A linha de montagem voltou a rodar`, val: 0, say: true, ok: true }); delete b.burnt; }
      else if (!b.burnt && rng() < (b.mec ? FAB.riskMec : FAB.risk)) {
        const part = FAB_PARTS[Math.floor(rng() * FAB_PARTS.length)], cost = Math.round(fabLines(b) * 9e6 * (0.6 + rng() * 0.8) / 1000) * 1000;
        b.burnt = { at: m, part, cost, quebra: true };
        out.push({ txt: `${C.name}: quebrou ${part}! A fábrica parou${b.mec ? ', os mecânicos já estão trabalhando no conserto' : `. Sem mecânico industrial, só volta comprando a peça (R$ ${cost.toLocaleString('pt-BR')}) na aba negócios`}`, val: 0, say: true,
          news: `teve a fábrica parada: quebrou ${part} da ${C.name}`.slice(0, 90), cost });
      }
    }
    if (n && b.burnt?.quebra) { out.push({ txt: `${C.name}: fábrica parada, ${b.burnt.part} quebrado. Nenhum carro saiu da linha no mês`, val: 0 }); add(`${C.name}: multa das concessionárias pelos carros não entregues`, -Math.round(r.rev * FAB.loss)); r.rev = 0; }
    else if (n && b.burnt) { out.push({ txt: `${C.name}: parada, ${b.burnt.part} ${/^as /.test(b.burnt.part) && !/ os /.test(b.burnt.part) ? 'queimadas' : 'queimados'} no raio. Sem faturamento até comprar a peça nova na aba negócios`, val: 0 }); r.rev = 0; }
    else if (n && off?.has(b.id)) { out.push({ txt: `${C.name}: ${n === 1 ? 'unidade parada' : `${n} unidades paradas`} no apagão, sem faturamento no mês`, val: 0 }); r.rev = 0; }
    else if (n) add(`${C.name}: faturamento de ${n} ${n === 1 ? 'unidade' : 'unidades'} (${Math.round(r.occ * 100)}% de ocupação)`, r.rev);
    add(`${C.name}: ${n ? 'funcionários, aluguel, manutenção, seguro e ' : ''}sede da marca`, -r.cost);
    const lc = labor(b, cat, C.name, r.rev * (r.rev > 0 ? T.bizMult : 1));
    b.last = Math.round(r.rev * (r.rev > 0 ? T.bizMult : 1) - r.cost - lc);
  }
  const nG = companies(s), rG = groupRate(nG), lucro = CAT_KEYS.reduce((t, k) => t + (s.biz[k] || []).reduce((a, b) => a + (Number(b.last) || 0), 0), 0);
  if (rG && lucro > 0) add(`Receita Federal: IRPJ adicional do grupo econômico (${nG} empresas: ${Math.round(rG * 100)}% sobre o lucro somado de ${Math.round(lucro).toLocaleString('pt-BR')})`, -lucro * rG);
  // galpões: manutenção
  for (const w of s.biz.wh) add(`${WAREHOUSES[w.type].label}: manutenção e seguro`, -w.value * WH_UPKEEP);
  return out;
}
export const value = s => { const b = s.biz; if (!b) return 0; return CAT_KEYS.reduce((t, c) => t + (b[c] || []).reduce((a, x) => a + saleValue(s, c, x), 0), 0) + b.wh.reduce((t, w) => t + w.value * 0.8, 0); };

// ---------- armazenagem ----------
export const tons = s => Object.entries(s.stock || {}).reduce((t, [k, q]) => t + (UNIT_KG[k] ? (q || 0) * UNIT_KG[k] / 1000 : 0), 0);
// galpão emprestado a amigo (lentTo) não guarda o seu estoque; galpão alugado de amigo (whRent) guarda
export const capacity = s => FREE_TONS + (s.biz?.legacy || 0) + silos(s) * SILO_T + [...(s.biz?.wh || []).filter(w => !w.lentTo), ...(s.biz?.whRent || [])].reduce((t, w) => t + (WAREHOUSES[w.type]?.cap || 0), 0);
export function buyWh(s, type) {
  ensure(s); const W = WAREHOUSES[type]; if (!W) return 'galpão inválido.';
  const p = whPrice(type, s.month); if (s.money < p) return 'dinheiro insuficiente para o galpão.';
  s.money -= p; s.biz.wh.push({ id: nid(s), type, value: p }); return null;
}
export function sellWh(s, id) { const w = s.biz?.wh.find(x => x.id === id); if (!w) return 0; if (tons(s) > capacity(s) - WAREHOUSES[w.type].cap) return -1; const v = Math.round(w.value * 0.8); s.money += v; s.biz.wh = s.biz.wh.filter(x => x !== w); return v; }
// quanto cabe de um produto agora (em unidades)
export const room = (s, good) => Math.max(0, Math.floor((capacity(s) - tons(s)) * 1000 / (UNIT_KG[good] || 60)));
// passou do limite (colheita grande): o excedente é vendido na hora com desconto
export function enforce(s, fee = 0.15) {
  ensure(s); const out = [];
  let over = tons(s) - capacity(s);
  for (const k of ['laranja', 'milho', 'soja', 'cafe']) {
    if (over <= 0) break; const q = s.stock?.[k] || 0; if (!q) continue;
    const sell = Math.min(q, Math.ceil(over * 1000 / UNIT_KG[k])), v = Math.round(sell * (s.prices?.[k] || 0) * (1 - fee));
    s.stock[k] -= sell; s.money += v; over -= sell * UNIT_KG[k] / 1000;
    out.push({ txt: `sem lugar no armazém: ${sell} ${k === 'laranja' ? 'caixas de laranja' : `sacas de ${k === 'cafe' ? 'café' : k}`} vendidas na hora com desconto`, val: v });
  }
  return out;
}
