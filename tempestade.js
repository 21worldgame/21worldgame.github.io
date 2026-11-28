// Tempestades (clima do mundo, igual para todos): a TV 21 avisa de hora em hora antes de chegar e acompanha ao vivo.
// Nos meses do mundo que fecham durante a tempestade: sem gerador, apagão (empresas param e não faturam, custos seguem);
// sem para-raios, descargas queimam servidores e equipamentos. Imobiliárias (aluguel corre sem luz), usinas (geram a
// própria energia com o bagaço) e bancos (data center com energia própria) não param. Regras puras, sem rede.
import * as W from './world.js';
import * as NG from './negocios.js';

export const GEAR = {
  gen: { name: 'gerador de energia', price: 30e6, icon: '🔋', bg: 'radial-gradient(circle at 30% 25%, #facc15 0, #92400e 35%, #0b1220 75%)', does: 'Liga sozinho quando a luz cai: todas as suas empresas seguem abertas e faturando durante o apagão.' },
  frota: { name: 'plano de manutenção preventiva da frota', price: 1.5e6, icon: '🛠️', bg: 'radial-gradient(circle at 35% 25%, #86efac 0, #166534 35%, #0b1220 75%)', does: 'Mecânico do Wallmarte revisa todo mês tratores, caminhões, colheitadeiras e drones: nenhuma máquina da sua frota quebra. Sem o plano, cada máquina tem 3% de chance por mês de quebrar e fica parada, sem dar vantagem, até ir à oficina (15% do valor dela).' },
  rod: { name: 'para-raios', price: 20e6, icon: '⚡', bg: 'radial-gradient(circle at 60% 20%, #c7d2fe 0, #1e3a8a 35%, #0b1220 75%)', does: 'Aterramento e para-raios em todas as suas empresas: o raio não queima placa, servidor, freezer nem quadro de energia. Sem ele, a empresa atingida fica parada até você comprar a peça nova, que custa quase o preço da empresa.' },
};
export const RESALE = 0.7;   // no patrimônio: equipamento instalado vale 70% do que custou (não tem revenda)
const H = 36e5;
// início em UTC; 22:00 UTC = 19h00 em Brasília (o horário do jogo)
export const STORMS = [{ id: 'iara-2611', name: 'Tempestade Iara', start: Date.UTC(2026, 10, 28, 22, 0), hours: 3 }];
// por hora da tempestade: forte, extrema (furacão), enfraquecendo
const P_OFF = [0.5, 0.85, 0.5], P_BOLT = [0.2, 0.4, 0.2];
// o que para no apagão (imobiliária, usina e banco não)
export const DARK = ['isps', 'markets', ...Object.keys(NG.SECTORS).filter(c => c !== 'realty')];

export const has = (s, k) => !!s.storm?.[k];
export const value = s => Object.keys(GEAR).reduce((t, k) => t + (has(s, k) ? GEAR[k].price * RESALE : 0), 0);
export function buy(s, k) {
  const G = GEAR[k]; if (!G) return 'equipamento inválido.';
  if (has(s, k)) return `você já tem ${G.name}.`;
  if (s.money < G.price) return `dinheiro insuficiente: o ${G.name} custa ${(G.price / 1e6).toLocaleString('pt-BR')} milhões.`;
  s.money -= G.price; (s.storm ??= {})[k] = s.month || 1; return null;
}

// a tempestade (e a hora dela) em que o mês m do mundo fecha; null fora de tempestade
export function at(w, m) {
  for (const st of STORMS) for (let h = 0; h < st.hours; h++) {
    const a = W.current(w, st.start + h * H), b = W.current(w, st.start + (h + 1) * H);
    if (m > a && m <= b) return { st, h };
  }
  return null;
}
export const exposed = s => DARK.some(c => (s.biz?.[c] || []).length);
// fechamento do mês: decide apagão (off = setores sem faturamento para NG.monthly) e cobra o que o raio queimou
export function month(s, w, rng = Math.random) {
  const hit = at(w, s.month); if (!hit || !exposed(s)) return null;
  const { st, h } = hit, b = s.biz, lines = [], off = new Set();
  if (!has(s, 'gen') && rng() < P_OFF[h]) {
    DARK.forEach(c => off.add(c));
    lines.push({ txt: `${st.name}: ${h === 1 ? 'ventos de furacão derrubaram postes e' : 'temporal derrubou a rede elétrica e'} a cidade ficou sem luz. Suas empresas sem gerador pararam e não faturaram no mês`, val: 0, dark: true });
  }
  // raio: queima o equipamento principal de UMA empresa ainda inteira; ela fica parada até o dono comprar a peça nova
  if (!has(s, 'rod') && rng() < P_BOLT[h]) {
    const alive = DARK.flatMap(c => (b[c] || []).filter(x => !x.burnt && NG.LISTS[c]?.[x.brand]).map(x => [c, x]));
    if (alive.length) {
      const [c, x] = alive[Math.floor(rng() * alive.length)], C = NG.LISTS[c][x.brand], P = PART[c] || PART.food;
      const cost = repairCost(s, c, x);
      x.burnt = { at: s.month, part: P.part, cost, storm: st.name };
      lines.push({ txt: `${st.name}: raio queimou ${P.part} da ${C.name}. ${P.why} A empresa está parada até você comprar a peça nova (${brlTxt(cost)}) na aba negócios`, val: 0, bolt: true,
        news: `teve ${P.part} da ${C.name} ${/^as /.test(P.part) && !/ os /.test(P.part) ? 'queimadas' : 'queimados'} por um raio da ${st.name}`.slice(0, 90), cost });
    }
  }
  return { off, lines, st, h };
}
// peça que o raio queima em cada tipo de empresa (o que para a empresa de verdade)
export const PART = {
  isps: { part: 'a placa OLT e os servidores', why: 'Sem a placa, a fibra não acende: todos os assinantes ficaram sem internet e começam a cancelar.' },
  markets: { part: 'as câmaras frias, os freezers e os caixas', why: 'Sem refrigeração e sem caixa, a loja não abre: a mercadoria perecível foi descartada.' },
  food: { part: 'os freezers, as chapas e as fritadeiras', why: 'Sem freezer e sem cozinha elétrica, as lanchonetes não abrem.' },
  hotel: { part: 'o quadro de energia e os elevadores', why: 'Sem energia distribuída e sem elevador, os hóspedes foram transferidos e os quartos fechados.' },
  air: { part: 'o radar e os painéis elétricos dos hangares', why: 'Sem radar e sem painel, os voos ficam no chão.' },
  boat: { part: 'os painéis elétricos e os motores de partida', why: 'Sem painel e sem partida, as embarcações não saem do cais.' },
  cars: { part: 'os computadores e os elevadores da oficina', why: 'Sem sistema e sem elevador, a loja não vende nem faz revisão.' },
  jewel: { part: 'os cofres eletrônicos e os alarmes', why: 'Sem cofre e sem alarme, a seguradora proíbe abrir as lojas.' },
  auction: { part: 'os servidores do pregão online', why: 'Sem os servidores, não há leilão.' },
  adega: { part: 'as câmaras climatizadas das garrafas', why: 'Sem climatização, o estoque de vinho se perde e as lojas fecham.' },
};
export const REPAIR = 0.75;   // a peça custa 75% do valor de venda da empresa (quase o preço dela)
export const repairCost = (s, c, x) => Math.max(100000, Math.round(NG.saleValue(s, c, x) * REPAIR / 1000) * 1000);
const brlTxt = v => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
// comprar a peça: a empresa volta a faturar no próximo mês
export function repair(s, c, id) {
  const x = NG.find(s, c, id); if (!x?.burnt) return 'nada para reparar.';
  if (s.money < x.burnt.cost) return `dinheiro insuficiente: a peça custa ${brlTxt(x.burnt.cost)}.`;
  s.money -= x.burnt.cost; const v = x.burnt.cost; delete x.burnt; return { value: v };
}

// ---------- TV 21: boletins de hora em hora (5 h antes, durante e o balanço) ----------
const BRT = t => new Date(t - 3 * H).getUTCHours();
const IMG = 'assets/news/news-tempestade.svg';
const ADVICE = 'Gerador de energia (R$ 30 milhões) mantém as empresas abertas no apagão; para-raios (R$ 20 milhões) impede que as descargas queimem o equipamento principal: a placa OLT dos provedores, os freezers e as câmaras frias de lanchonetes e supermercados, o quadro de energia e os elevadores dos hotéis, os cofres das joalherias. Empresa atingida sem para-raios fica parada, sem faturar, até o dono comprar a peça nova, que custa cerca de 75% do valor da empresa. Os dois estão à venda no Wallmarte, a nova aba da loja. Imobiliárias, usinas e bancos não param: o aluguel corre sem luz, a usina gera a própria energia e o banco tem data center com energia própria.';
const TXT = [
  // -5 h
  (st, when) => [`Meteorologia prevê chuvas intensas no 21 World ${when}`, `Boa tarde. O instituto de meteorologia da cidade emitiu aviso amarelo: uma frente fria vinda do sul encontra o ar quente do interior e deve formar a ${st.name}, com início previsto para ${when}. A previsão é de chuva forte, rajadas de vento e muitos raios por cerca de ${st.hours} horas. A Defesa Civil pede que empresários revisem a proteção dos negócios. ${ADVICE}`],
  (st, when) => [`Aviso laranja: ${st.name} ganha força e pode trazer ventos de 90 km/h`, `O radar mostra a ${st.name} se organizando a oeste da cidade. Os modelos agora indicam rajadas de 90 km/h, granizo e alta incidência de descargas elétricas a partir de ${when}. A distribuidora de energia admite risco de apagões em vários bairros e já colocou equipes de plantão. Provedores de internet e redes de lojas são os mais expostos: sem luz, param; com raio, perdem servidor.`],
  (st, when) => [`Alerta vermelho: meteorologistas não descartam furacão na ${st.name}`, `O centro de previsão elevou o alerta para vermelho. Na segunda hora da tempestade, os ventos podem passar de 120 km/h, força de furacão, com risco de queda de postes e torres de transmissão. Seguradoras avisam que apagão e raio não entram na apólice comum. Empresários correm atrás de geradores e para-raios antes de ${when}. ${ADVICE}`],
  (st, when) => [`Faltam duas horas: ${st.name} chega ${when} e cidade se prepara para o pior`, `Supermercados reforçam o estoque, provedores colocam técnicos de prontidão e a Defesa Civil abriu abrigos. A previsão confirma: primeira hora de chuva forte e raios, segunda hora com ventos de furacão e a terceira enfraquecendo. Empresa sem gerador deve ficar sem faturar em boa parte dos meses da tempestade, com folha e aluguel correndo. Ainda dá tempo de se proteger.`],
  (st, when) => [`ÚLTIMA HORA: ${st.name} está a 60 minutos da cidade`, `Nuvens escuras cobrem o horizonte e os primeiros raios já aparecem nas fazendas do oeste. A tempestade chega ${when}. A distribuidora confirma que vai desligar trechos da rede preventivamente durante o pico. Quem tem gerador e para-raios instalados está protegido; quem não tem fica sujeito a apagões, paralisação das empresas e servidores queimados. ${ADVICE}`],
  // 0 h
  st => [`AO VIVO: ${st.name} chega com chuva forte, raios e falta de luz`, `Boa noite. A ${st.name} chegou. Chove forte em toda a cidade, a distribuidora registra apagões em sequência e o Corpo de Bombeiros atende chamados de raios em subestações e prédios comerciais. Provedores sem energia de reserva já saíram do ar. A Defesa Civil pede que ninguém saia de casa. A TV 21 acompanha ao vivo.`],
  st => [`Pico da tempestade: ventos de furacão derrubam postes e torres`, `A ${st.name} chegou ao pico. Rajadas acima de 120 km/h derrubaram postes e torres de transmissão, e a maior parte da cidade está sem luz. A cada minuto caem dezenas de raios: servidores de provedores e equipamentos de lojas estão queimando nos bairros sem proteção. Só quem tem gerador segue funcionando. Imobiliárias, usinas e bancos seguem operando normalmente.`],
  st => [`${st.name} perde força, mas raios e apagões continuam`, `A chuva diminuiu e o vento perdeu força, mas a distribuidora ainda tem bairros inteiros sem energia e os raios seguem caindo no interior. Empresas sem gerador continuam paradas. A previsão é de que a tempestade deixe a cidade em cerca de uma hora.`],
  // fim
  st => [`Fim da ${st.name}: cidade contabiliza os prejuízos`, `A ${st.name} deixou a cidade. A energia volta aos poucos e as empresas reabrem. O balanço é duro para quem não se protegeu: meses sem faturamento com custos correndo e empresas com o equipamento queimado. Provedor com a placa OLT queimada segue fora do ar e perde assinantes todo mês; lanchonete e supermercado sem freezer não abrem; hotel sem quadro de energia continua fechado. Nenhuma dessas volta sozinha: o dono precisa comprar a peça nova na aba negócios, a cerca de 75% do valor da empresa. Quem investiu em gerador e para-raios passou pela tempestade sem perder nada e segue protegido nas próximas. A lição dos analistas da TV 21: empresa que depende de energia precisa de proteção, e imóvel, usina e banco são os negócios que atravessam o temporal de pé. Confira no livro-caixa o que a tempestade custou para você.`],
];
const OFFS = [-5, -4, -3, -2, -1, 0, 1, 2, 3];
export function news(w, now = Date.now()) {
  const out = [];
  for (const st of STORMS) {
    const when = `às ${String(BRT(st.start)).padStart(2, '0')}h00 de ${W.dateLabel(W.current(w, st.start))}`;
    OFFS.forEach((o, i) => {
      const at = st.start + o * H; if (at > now || now - at > 2 * 864e5) return;
      const [title, lead] = TXT[i](st, when);
      out.push({ id: `tempestade-${st.id}-${i}`, kind: 'alerta', img: IMG, title, lead, at, ed: true, real: false, storm: true });
    });
  }
  return out;
}
// aviso no topo da aba negócios: tempestade chegando (até 6 h antes) ou acontecendo
export function soon(now = Date.now()) {
  for (const st of STORMS) { const end = st.start + st.hours * H; if (now >= st.start - 6 * H && now < end) return { st, live: now >= st.start, end }; }
  return null;
}
