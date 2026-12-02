// Empresas locais de cada país (morar fora, emigra.js): o jogador que mora lá fora vê na aba negócios só as marcas do país onde está.
// Mesmas regras das empresas do Brasil (negocios.js): bancos, supermercados e as redes (lanchonete, carros, eletrônicos, joias,
// imobiliária, hotel, aviação, marina, adega). Nomes são paródias, como no Brasil. Os países mais procurados têm marcas feitas à mão;
// os outros usam a cidade de chegada. Preço da marca × renda do país (país rico: marca mais cara).
import { COUNTRIES } from './emigra.js';

const TIER = { A: 1.4, B: 1, C: 0.75, D: 0.55 };
// [pequena, grande] por ramo; ramo de uma marca só: [nome]
const NAMES = {
  us: { banks: ['Wells Cargo', 'Chaise Bank'], markets: ['Targé', 'Kostco'], food: ['Taco Sino', "McDonaldo's"], cars: ['CarMaxx Seminovos', 'Teslo Motors'], tech: ['BestBay', 'Appel'],
    jewel: ['Tiffani & Co.'], realty: ['Remacs Realty'], hotel: ['Hiltom', 'Plaza Nova York'], air: ['Delto Executive'], boat: ['Miami Yachts'], adega: ['Napa Valley Cellars'] },
  ch: { banks: ['Raiffeisem', 'UBZ'], markets: ['Coope', 'Migrôs'], food: ['Sprüngli Café', 'Nestlê Bistrô'], cars: ['Emil Frei Usados', 'Zurique Supercars'], tech: ['Digitek', 'Logitek'],
    jewel: ['Rolecks Genève'], realty: ['Zurique Imóveis'], hotel: ['Baur au Lago', 'Dolder Grande'], air: ['Swiss Jet Zurique'], boat: ['Marina Lago de Zurique'], adega: ['Caves do Valais'] },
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
      L[id].pais = cc;
    });
  }
  return out;
}
