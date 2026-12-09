// Empresas locais de cada país (morar fora, emigra.js): o jogador que mora lá fora vê na aba negócios só as marcas do país onde está.
// Mesmas regras das empresas do Brasil (negocios.js): bancos, supermercados e as redes (lanchonete, carros, eletrônicos, joias,
// imobiliária, hotel, aviação, marina, adega). Nomes são paródias, como no Brasil. Os países mais procurados têm marcas feitas à mão;
// os outros usam a cidade de chegada. Preço da marca × renda do país (país rico: marca mais cara).
import { COUNTRIES } from './emigra.js';

const TIER = { A: 1.4, B: 1, C: 0.75, D: 0.55 };

// ---------- ramos do que cada país tem de mais famoso (só existem lá fora; no Brasil a loja não mostra) ----------
// price: preço da marca por posição (antes da renda do país) · units: as unidades, como os ramos do Brasil (negocios.js SECTORS)
export const ESPECIAIS = {
  relogio: { label: 'relojoarias de luxo', one: 'relojoaria', icon: '⌚', base: 0.82, max: 20, season: [11, 12], seasonPull: 1.25, price: [70e6, 50e6, 90e6, 20e6],
    desc: 'Relógios mecânicos feitos à mão: a boutique vende para turistas e colecionadores; a manufatura fabrica os movimentos e dá a maior margem.',
    units: { boutique: { label: 'boutique de relógios', price: 9e6, rev: 600000, cost: 385000 }, manufatura: { label: 'manufatura de relógios', price: 40e6, rev: 2600000, cost: 1670000 } } },
  choco: { label: 'chocolatarias', one: 'chocolataria', icon: '🍫', base: 0.86, max: 40, season: [12, 2, 4], seasonPull: 1.3, price: [30e6, 20e6, 15e6, 10e6],
    desc: 'Lojas de chocolate fino e a fábrica que abastece o país e o mundo. Natal, Dia dos Namorados e Páscoa vendem muito mais.',
    units: { loja: { label: 'loja de chocolate', price: 2e6, rev: 130000, cost: 84000 }, fabrica: { label: 'fábrica de chocolate', price: 18e6, rev: 1150000, cost: 740000 } } },
  queijo: { label: 'queijarias', one: 'queijaria', icon: '🧀', base: 0.88, max: 30, price: [12e6, 9e6, 7e6],
    desc: 'Leite da montanha vira queijo de nome famoso: a queijaria produz e a cave matura as peças, que valem mais quanto mais velhas.',
    units: { queijaria: { label: 'queijaria artesanal', price: 3e6, rev: 190000, cost: 122000 }, cave: { label: 'cave de maturação', price: 8e6, rev: 500000, cost: 322000 } } },
  ski: { label: 'estações de esqui', one: 'estação de esqui', icon: '⛷️', base: 0.8, max: 15, season: [12, 1, 2, 3], seasonPull: 1.45, offPull: 0.6, price: [90e6, 75e6, 60e6],
    desc: 'Teleféricos e chalés na neve: o inverno (dezembro a março) lota; no verão só as trilhas pagam a conta.',
    units: { teleferico: { label: 'teleférico', price: 25e6, rev: 1600000, cost: 1030000 }, chale: { label: 'chalé-hotel', price: 12e6, rev: 760000, cost: 490000 } } },
  cerveja: { label: 'cervejarias', one: 'cervejaria', icon: '🍺', base: 0.87, max: 40, season: [6, 7, 8, 12], seasonPull: 1.25, price: [25e6, 15e6],
    desc: 'A cervejaria famosa do país: o bar da casa vende o chope; a fábrica engarrafa para os mercados. Verão e fim de ano bebem mais.',
    units: { bar: { label: 'bar da cervejaria', price: 2.5e6, rev: 165000, cost: 106000 }, fabrica: { label: 'fábrica de cerveja', price: 20e6, rev: 1300000, cost: 835000 } } },
  destilaria: { label: 'destilarias', one: 'destilaria', icon: '🥃', base: 0.84, max: 30, season: [11, 12], seasonPull: 1.25, price: [35e6, 20e6],
    desc: 'Uísque, tequila, rum, vodca ou conhaque: o alambique produz e envelhece; a loja de fábrica recebe os turistas.',
    units: { loja: { label: 'loja da destilaria', price: 2e6, rev: 130000, cost: 84000 }, alambique: { label: 'alambique e barris', price: 16e6, rev: 1020000, cost: 655000 } } },
  cafe: { label: 'cafeterias e torrefações', one: 'cafeteria', icon: '☕', base: 0.9, max: 60, price: [15e6, 8e6],
    desc: 'O café famoso do país: a cafeteria vende a xícara; a torrefação vende o grão para o mundo.',
    units: { cafeteria: { label: 'cafeteria', price: 1.2e6, rev: 80000, cost: 51000 }, torrefacao: { label: 'torrefação', price: 9e6, rev: 580000, cost: 372000 } } },
  moda: { label: 'grifes de moda', one: 'grife', icon: '👜', base: 0.8, max: 25, season: [11, 12], seasonPull: 1.2, price: [120e6, 90e6, 70e6, 50e6],
    desc: 'Alta-costura e bolsas de luxo: a boutique nas avenidas famosas e o ateliê que desenha as coleções.',
    units: { boutique: { label: 'boutique de grife', price: 14e6, rev: 900000, cost: 578000 }, atelie: { label: 'ateliê de alta-costura', price: 30e6, rev: 1900000, cost: 1220000 } } },
  montadora: { label: 'montadoras de carros', one: 'montadora', icon: '🏭', base: 0.82, max: 12, price: [400e6, 300e6, 200e6, 150e6],
    desc: 'A indústria que o país exporta: a fábrica monta os carros e a concessionária da marca vende.',
    units: { concessionaria: { label: 'concessionária da marca', price: 15e6, rev: 960000, cost: 616000 }, fabrica: { label: 'linha de montagem (fábrica)', price: 180e6, rev: 11500000, cost: 7400000 },
      patio: { label: 'pátio de logística (6 cegonheiras)', price: 12e6, rev: 0, cost: 60000, slots: 6 }, cegonha: { label: 'caminhão cegonha (11 carros por viagem)', price: 1.6e6, rev: 120000, cost: 77000, slot: 1 } } },
  petroleo: { label: 'petrolíferas', one: 'petrolífera', icon: '🛢️', base: 0.85, max: 10, price: [600e6, 400e6],
    desc: 'O petróleo que move o país: a plataforma extrai e os postos da marca vendem o combustível.',
    units: { posto: { label: 'posto de combustível', price: 4e6, rev: 260000, cost: 167000 }, plataforma: { label: 'plataforma de petróleo', price: 350e6, rev: 22000000, cost: 14200000 } } },
  safari: { label: 'safáris', one: 'safári', icon: '🐘', base: 0.8, max: 20, season: [6, 7, 8, 9, 10], seasonPull: 1.35, offPull: 0.75, price: [25e6],
    desc: 'Turistas do mundo inteiro atrás dos cinco grandes: o lodge hospeda e a frota de jipes leva para a savana. A seca (junho a outubro) é a alta temporada.',
    units: { lodge: { label: 'lodge na savana', price: 8e6, rev: 520000, cost: 334000 }, frota: { label: 'frota de jipes', price: 3e6, rev: 195000, cost: 125000 } } },
  eletronica: { label: 'fábricas de eletrônicos', one: 'fábrica de eletrônicos', icon: '🔌', base: 0.85, max: 15, price: [300e6, 200e6],
    desc: 'Celulares, chips e telas que o mundo compra: a fábrica produz e a loja da marca vende.',
    units: { loja: { label: 'loja da marca', price: 4e6, rev: 260000, cost: 167000 }, fabrica: { label: 'fábrica de eletrônicos', price: 120e6, rev: 7700000, cost: 4950000 } } },
  cha: { label: 'casas de chá', one: 'casa de chá', icon: '🍵', base: 0.9, max: 50, price: [12e6, 8e6],
    desc: 'O chá famoso do país: a plantação colhe as folhas e a casa de chá serve e vende.',
    units: { casa: { label: 'casa de chá', price: 1e6, rev: 66000, cost: 42000 }, plantacao: { label: 'plantação de chá', price: 6e6, rev: 385000, cost: 247000 } } },
};
// o que cada país tem de mais famoso (paródias, como as marcas do Brasil)
const FAMOSAS = {
  ch: { relogio: ['Rolecks Genève', 'Omegah', 'Patek Filipe', 'Swatsh'], choco: ['Lindtt & Sprüngli', 'Toblerona', 'Lädérach', 'Caillê'], queijo: ['Queijaria de Gruyères', 'Emmental dos Alpes', 'Appenzeller Secreto'],
    ski: ['Zermatt Matterhorn Resort', 'St. Moritz Palace Ski', 'Verbier 4 Vallées'] },
  fr: { moda: ['Louis Vuittom', 'Chanél', 'Diorr', 'Hermés'], queijo: ['Roquefôr Société', 'Camembert da Normandia'], ski: ['Chamonix Mont-Blanc', 'Courchevel 1850'], destilaria: ['Hennessi Cognac'] },
  it: { moda: ['Guccí', 'Pradá', 'Armanni', 'Versacce'], montadora: ['Ferrarri', 'Lamborguini', 'Maseratti'], cafe: ['Lavazzá', 'Illý'], queijo: ['Parmiggiano Reggiano'] },
  de: { montadora: ['Mercedez-Benz', 'BMV', 'Porshe', 'Volkswagem'], cerveja: ['Paulanê', 'Hofbräuhaus München'], relogio: ['Glashütt Original'] },
  gb: { destilaria: ['Glenfiddik', 'Johnny Walkê'], moda: ['Burberri'], montadora: ['Rolls-Roices', 'Aston Martim'] },
  us: { petroleo: ['ExxonMóbil', 'Chevrom'], montadora: ['General Motorz', 'Fordi'], cafe: ['Starbocks'], ski: ['Aspem Snowmass'], destilaria: ["Jack Daniel'z"] },
  jp: { montadora: ['Toyotta', 'Hondaa', 'Nissam'], eletronica: ['Panasonik', 'Toshibá'], relogio: ['Seikô', 'Citizem'], cha: ['Matchá de Uji'], destilaria: ['Yamazakê Whisky'], ski: ['Niseko Powder'] },
  kr: { eletronica: ['Samsong', 'LJ Eletrônicos'], montadora: ['Hyundái', 'Kiá'] },
  cn: { eletronica: ['Xiaomí', 'Huawey'], cha: ['Chá Longjing de Hangzhou'] },
  tw: { eletronica: ['Taiwan Semicondutores'] },
  in: { cha: ['Chá de Darjeeling', 'Assam Tea Estates'] },
  lk: { cha: ['Chá do Ceilão'] },
  tr: { cha: ['Chaykur Rize'] },
  co: { cafe: ['Juan Valdés', 'Café de Colômbia'] },
  et: { cafe: ['Café de Kaffa'] },
  be: { choco: ['Godivá', 'Neuhauss', 'Callebô'], cerveja: ['Stella Artoá', 'Chimê Trapista'] },
  nl: { queijo: ['Goudá Kaas'], cerveja: ['Heinekem'] },
  cz: { cerveja: ['Pilsen Urquel'] },
  dk: { cerveja: ['Carlsbergue'] },
  ie: { cerveja: ['Guinnes'], destilaria: ['Jamesom'] },
  mx: { destilaria: ['José Cuervô', 'Patrom Tequila'], cerveja: ['Coroná'] },
  ru: { petroleo: ['Gazpron', 'Rosnefty'], destilaria: ['Smirnof'] },
  sa: { petroleo: ['Saudi Aranco'] }, ae: { petroleo: ['ADNOK'] }, no: { petroleo: ['Equinôr'] }, qa: { petroleo: ['Qatar Energi'] }, kw: { petroleo: ['Kuwait Petróleo'] },
  ng: { petroleo: ['Petro Níger'] }, ve: { petroleo: ['Petrovén'] },
  at: { ski: ['Kitzbühl Ski', 'St. Anton Arlberg'] }, ca: { ski: ['Whistlê Blackcomb'] },
  ke: { safari: ['Masai Mara Safáris'] }, tz: { safari: ['Serengeti Expedições'] }, za: { safari: ['Kruger Safári Lodge'] }, bw: { safari: ['Delta do Okavango Safáris'] },
  cu: { destilaria: ['Havana Clube'] }, jm: { destilaria: ['Apleton Rum'] },
  se: { montadora: ['Volvô'] }, fi: { eletronica: ['Nokiá'] }, es: { moda: ['Zarah'] },
};
export const ramosDe = cc => Object.keys(FAMOSAS[cc] || {});   // o que o país tem de famoso (vagas e acontecimentos da cidade, emigra.js)
// fotos (Wikimedia Commons, créditos em assets/credits.json): a da marca, se tiver, senão a do ramo
const FOTOS = new Set(['chadega1', 'chair1', 'chcars2', 'chbanks2', 'chboat1', 'chchoco1', 'chchoco2', 'chfood1', 'chfood2', 'chhotel2', 'chqueijo1', 'chqueijo2', 'chqueijo3', 'chrelogio1', 'chrelogio3', 'chrelogio4', 'chski1', 'chski2', 'chski3']);
const RAMO_FOTO = new Set(['banks', 'markets', 'food', 'cars', 'tech', 'jewel', 'realty', 'hotel', 'air', 'boat', 'adega', ...Object.keys(ESPECIAIS)]);
const foto = (id, cat) => (FOTOS.has(id) ? id : RAMO_FOTO.has(cat) ? `fora-${cat}` : null);
// [pequena, grande] por ramo; ramo de uma marca só: [nome]
const NAMES = {
  us: { banks: ['Wells Cargo', 'Chaise Bank'], markets: ['Targé', 'Kostco'], food: ['Taco Sino', "McDonaldo's"], cars: ['CarMaxx Seminovos', 'Teslo Motors'], tech: ['BestBay', 'Appel'],
    jewel: ['Tiffani & Co.'], realty: ['Remacs Realty'], hotel: ['Hiltom', 'Plaza Nova York'], air: ['Delto Executive'], boat: ['Miami Yachts'], adega: ['Napa Valley Cellars'] },
  ch: { banks: ['Pictê & Cie', 'UBZ'], markets: ['Coope', 'Migrôs'], food: ['Fondue Chalet', 'Raclette Stube'], cars: ['Emil Frei Usados', 'Zurique Supercars'], tech: ['Digitek', 'Logitek'],
    jewel: ['Bucherê Joias'], realty: ['Zurique Imóveis'], hotel: ['Baur au Lago', 'Dolder Grande'], air: ['Swiss Jet Zurique'], boat: ['Lago de Genebra Iates'], adega: ['Caves de Lavaux'] },
  jp: { banks: ['Mizuhô', 'Mitsubichi Bank'], markets: ['Seven-Elevem', 'Aeom'], food: ['Yoshinoja', 'MosBurguer'], cars: ['Gulliverr Seminovos', 'Toyotta'], tech: ['Nintendô', 'Sonny'],
    jewel: ['Mikimotto'], realty: ['Mitsuy Imóveis'], hotel: ['Okura Tóquio', 'Imperial Tóquio'], air: ['Jalô Jets'], boat: ['Marina Baía de Tóquio'], adega: ['Adega Yamanashi'] },
  pt: { banks: ['Millennium BCPê', 'Caixa Geral Lusa'], markets: ['Pingo Docinho', 'Continentim'], food: ["Nandu's", 'Pastéis de Belém Velho'], cars: ['Stand Lisboa Usados', 'Lisboa Premium Motors'], tech: ['Fnaque', 'Wortem'],
    jewel: ['Ourivesaria Lisboeta'], realty: ['Erra Imobiliária'], hotel: ['Vila Vitória', 'Pestanna Hotéis'], air: ['Tápi Executive'], boat: ['Marina de Cascais'], adega: ['Caves do Douro'] },
  ae: { banks: ['Banco de Abu Dhabi', 'Emirados NBD'], markets: ['Lulu Hiper', 'Carrefur Dubai'], food: ['Shawarma Express', 'Al Baik Grill'], cars: ['Dubai Seminovos', 'Al-Fattaim Motors'], tech: ['Sharaf Digital', 'Dubai Tech Mall'],
    jewel: ['Damaz Joias'], realty: ['Emar Imóveis'], hotel: ['Atlântida Palm', 'Burj Al Árabe'], air: ['Emiratos Jets'], boat: ['Marina de Dubai'] },
  gb: { banks: ['Barcleys', 'HSBX'], markets: ['Sainsbury', 'Tesko'], food: ['Pret a Mangé', 'Fish & Chips Royal'], cars: ['Londres Seminovos', 'Bentli Motors'], tech: ['Curriz', 'Dysom'],
    jewel: ['Garrard Londres'], realty: ['Foxtom Imóveis'], hotel: ['The Savoi', 'Claridgis'], air: ['British Executive'], boat: ['Marina do Tâmisa'], adega: ['Adega Real de Londres'] },
  fr: { banks: ['Crédit Agricolá', 'BNP Paribás'], markets: ['Monoprixe', 'Carrefur France'], food: ['Paul & Fils', 'Bistrô Parisiense'], cars: ['Paris Occasion', 'Peugeô Prestige'], tech: ['Dartê', 'Fnaque Paris'],
    jewel: ['Cartiê'], realty: ['Orpí Imóveis'], hotel: ['Le Bristô', 'Ritz Paris Palace'], air: ['Air França Executive'], boat: ['Marina de Cannes'], adega: ['Caves de Bordeaux'] },
  de: { banks: ['Commerzbanque', 'Deutsche Banque'], markets: ['Aldy', 'Lidel'], food: ['Currywurst Berlim', 'Kebab König'], cars: ['Frankfurt Gebraucht', 'Porshe Zentrum'], tech: ['Saturno', 'MediaMarkte'],
    jewel: ['Wempe Joias'], realty: ['Engel & Völkerz'], hotel: ['Adlon Berlim', 'Bayerischer Hof'], air: ['Lufthanza Jets'], boat: ['Marina de Hamburgo'], adega: ['Adega do Reno'] },
  it: { banks: ['Intesa San Paolinho', 'UniCréditi'], markets: ['Coop Itália', 'Esselonga'], food: ['Pizzaria Napolitana', 'Autogrilo'], cars: ['Roma Usati', 'Ferrarri Roma'], tech: ['Uniêuro', 'Olivetty'],
    jewel: ['Bulgári'], realty: ['Tecnocasá'], hotel: ['Hassler Roma', "Villa d'Estê"], air: ['Ita Executive'], boat: ['Marina de Portofino'], adega: ['Cantina Toscana'] },
  es: { banks: ['BBVÁ', 'Santandré España'], markets: ['Mercadoña', 'El Corte Inglês'], food: ['Telepizzá', '100 Montaditinhos'], cars: ['Madri Ocasión', 'Seat Premium'], tech: ['Fnaque Madri', 'MediaMarkte España'],
    jewel: ['Touz Joias'], realty: ['Madri Imóveis'], hotel: ['Ritz Madri', 'Marbella Club'], air: ['Ibéria Executive'], boat: ['Marina de Ibiza'], adega: ['Bodega Rioja'] },
  ar: { banks: ['Banco Galiça', 'Banco de la Naçón'], markets: ['Cotô', 'Carrefur Argentina'], food: ['Havana Alfajores', 'Parrilla Don Julián'], cars: ['Buenos Aires Usados', 'Pampa Motors'], tech: ['Garbarinho', 'Frávega'],
    jewel: ['Joyería Porteña'], realty: ['Buenos Aires Imóveis'], hotel: ['Faína Hotel', 'Alvear Palácio'], air: ['Aerolíneas Executive'], boat: ['Marina de Tigre'], adega: ['Bodega Mendoza'] },
};
// sem adega onde a venda de bebida alcoólica é proibida ou muito restrita
const NO_WINE = new Set(['ae', 'sa', 'ir', 'af', 'kw', 'qa', 'ly', 'ye', 'pk', 'bn', 'mv', 'mr', 'so', 'sd', 'bd']);
// ramo: [nome automático da marca pequena, da grande], preço base em reais e unidades (as redes)
const AUTO = {
  banks: [c => `${c} Bank`, c => `Banco Comercial de ${c}`], markets: [c => `Mercado ${c}`, c => `Hiper ${c}`], food: [c => `${c} Burger`, c => `Grill ${c}`],
  cars: [c => `${c} Seminovos`, c => `${c} Motors`], tech: [c => `${c} Eletrônicos`, c => `Tech ${c}`], jewel: [c => `${c} Joias`], realty: [c => `${c} Imóveis`],
  hotel: [c => `Grand Hotel ${c}`, c => `${c} Palace`], air: [c => `${c} Air Taxi`], boat: [c => `Marina ${c}`], adega: [c => `Adega ${c}`],
};
const PRICE = { food: [9e6, 22e6], cars: [8e6, 45e6], tech: [8e6, 40e6], jewel: [25e6], realty: [12e6], hotel: [35e6, 75e6], air: [20e6], boat: [12e6], adega: [9e6] };
const UNITS = { cars: [['patio'], ['showroom']], tech: [['loja'], ['loja', 'flagship']] };
const COLORS = ['#2563eb', '#dc2626', '#16a34a', '#f59e0b', '#7c3aed', '#0891b2', '#be123c', '#0f172a', '#ea580c', '#4d7c0f'];
const r1000 = v => Math.round(v / 1000) * 1000;

// marcas de um país: { banks: {id: marca}, markets: {...}, food: {...}, ... }; id = código do país + ramo + 1 ou 2 (único no jogo)
export function brandsOf(cc) {
  const P = COUNTRIES[cc]; if (!P) return {};
  const f = TIER[P.tier] || 1, nm = NAMES[cc] || {}, out = {};
  let k = 0;
  for (const [cat, auto] of Object.entries(AUTO)) {
    if (cat === 'adega' && NO_WINE.has(cc)) continue;
    const L = out[cat] = {};
    auto.forEach((fn, i) => {
      const id = `${cc}${cat}${i + 1}`, name = nm[cat]?.[i] || fn(P.city), color = COLORS[(k++ + cc.charCodeAt(0)) % COLORS.length];
      if (cat === 'banks') L[id] = i ? { name, price: r1000(28e6 * f), staff: 28, req: 146, avg: Math.round(6600 * f), color } : { name, price: r1000(10e6 * f), staff: 10, req: 70, avg: Math.round(5000 * f), color };
      else if (cat === 'markets') L[id] = i ? { name, price: r1000(10e6 * f), clients: 24000, staff: 80, color } : { name, price: r1000(3e6 * f), clients: 9000, staff: 30, color };
      else L[id] = { name, price: r1000(PRICE[cat][i] * f), color, ...(UNITS[cat] ? { units: UNITS[cat][i] } : {}) };
      L[id].pais = cc; L[id].img = foto(id, cat);
    });
  }
  for (const [cat, names] of Object.entries(FAMOSAS[cc] || {})) {
    const E = ESPECIAIS[cat], L = out[cat] = {};
    names.forEach((name, i) => { const id = `${cc}${cat}${i + 1}`; L[id] = { name, price: r1000(E.price[i % E.price.length] * f), color: COLORS[(k++ + cc.charCodeAt(0)) % COLORS.length], pais: cc, img: foto(id, cat) }; });
  }
  return out;
}
