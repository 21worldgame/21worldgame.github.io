import * as PK from './perks.js';
// Progressão: XP/nível, bônus diário, missões do dia e conquistas. Sem DOM.
import { netWorth, heads, CARS } from './logic.js';

export const XP = { contract: 40, export: 80, insured: 10, hand: 10, win: 25, '21': 40, calves: 15, sellherd: 30, plant: 30, harvest: 40, land: 50, car: 60,
  month: 5, race: 8, raceWin: 30, lend: 20, onlineHand: 20,
  trade: 40, ftFound: 50, ftMatch: 10, ftWin: 20, ftTitle: 200, job: 20, jobPerfect: 40, buyAnimal: 30, train: 10, stakeRun: 15, stakeWin: 60, stakeGP: 120, roulette: 6, rouletteWin: 20, aviator: 6, cashout: 15, trade: 10, tradeWin: 30, car: 60, truco: 60, sinuca: 60, fbBet: 8, fbWin: 25 };
// multiplicador de XP vindo dos eventos do painel administrativo
let XP_MULT = 1;
export const setXpMult = m => { XP_MULT = m > 0 ? m : 1; };
export const xpNeed = level => 100 * level;           // XP para sair do nível atual
export const levelReward = level => 100 * level;      // fichas ao subir

export const MISSIONS = [
  { id: 'hands5', txt: 'Jogue 5 mãos de 21', ev: 'hand', goal: 5, reward: 300 },
  { id: 'win2', txt: 'Vença 2 mãos', ev: 'win', goal: 2, reward: 400 },
  { id: 'bj', txt: 'Faça um 21', ev: '21', goal: 1, reward: 500 },
  { id: 'calves', txt: 'Compre bezerros', ev: 'calves', goal: 1, reward: 250 },
  { id: 'sellherd', txt: 'Venda um lote de gado', ev: 'sellherd', goal: 1, reward: 400 },
  { id: 'plant', txt: 'Plante uma lavoura', ev: 'plant', goal: 1, reward: 400 },
  { id: 'month2', txt: 'Passe 2 meses', ev: 'month', goal: 2, reward: 300 },
  { id: 'race3', txt: 'Aposte em 3 corridas', ev: 'race', goal: 3, reward: 300 },
  { id: 'racewin', txt: 'Acerte o vencedor de uma corrida', ev: 'raceWin', goal: 1, reward: 500 },
  { id: 'land', txt: 'Compre ou arrende uma terra', ev: 'land', goal: 1, reward: 400 },
  { id: 'lend', txt: 'Empreste para alguém', ev: 'lend', goal: 1, reward: 300 },
  { id: 'online', txt: 'Jogue uma mão numa mesa online', ev: 'onlineHand', goal: 1, reward: 600 },
  { id: 'ft3', txt: 'Jogue 3 rodadas com o seu clube', ev: 'ftMatch', goal: 3, reward: 500 },
  { id: 'train1', txt: 'Treine um dos seus animais', ev: 'train', goal: 1, reward: 300 },
  { id: 'stake1', txt: 'Inscreva um animal seu numa prova', ev: 'stakeRun', goal: 1, reward: 450 },
  { id: 'roleta3', txt: 'Gire a roleta 3 vezes', ev: 'roulette', goal: 3, reward: 300 },
  { id: 'roletawin', txt: 'Ganhe uma rodada na roleta', ev: 'rouletteWin', goal: 1, reward: 400 },
  { id: 'cashout2', txt: 'Saque 2 vezes no Aviator', ev: 'cashout', goal: 2, reward: 400 },
  { id: 'trade', txt: 'Feche uma operação com lucro no trader', ev: 'tradeWin', goal: 1, reward: 600 },
  { id: 'truco1', txt: 'Vença uma partida de truco', ev: 'truco', goal: 1, reward: 700 },
  { id: 'sinuca1', txt: 'Vença uma partida de sinuca', ev: 'sinuca', goal: 1, reward: 700 },
  { id: 'fbbet2', txt: 'Faça 2 apostas no futebol ao vivo', ev: 'fbBet', goal: 2, reward: 400 },
  { id: 'fbwin', txt: 'Acerte uma aposta no futebol ao vivo', ev: 'fbWin', goal: 1, reward: 600 },
  { id: 'contract1', txt: 'Feche um contrato de exportação', ev: 'contract', goal: 1, reward: 500 },
  { id: 'export1', txt: 'Entregue um contrato de exportação', ev: 'export', goal: 1, reward: 800 },
  { id: 'insure1', txt: 'Plante uma lavoura com seguro', ev: 'insured', goal: 1, reward: 300 },
];

// Conquistas: 8 categorias, medalha de bronze (1), prata (2), ouro (3) e diamante (4). Cada medalha paga fichas ao desbloquear.
// m: métrica medida no save (s) e no perfil público (p), para os jogadores do mundo terem conquistas coerentes com o que mostram.
export const TIERS = [null, { k: 'bronze', name: 'bronze', chips: 150 }, { k: 'prata', name: 'prata', chips: 400 }, { k: 'ouro', name: 'ouro', chips: 1200 }, { k: 'diamante', name: 'diamante', chips: 4000 }];
export const ACH_CATS = { fortuna: '💰 fortuna', fazenda: '🌾 terras e gado', garagem: '🚗 garagem', cassino: '🎰 cassino e jogos', esporte: '🏇 esporte e corridas', social: '🤝 social', tempo: '⏱️ dedicação', mundo: '🌍 lá fora' };
const own = s => (s.lands || []).filter(l => l.own);
const car = s => s.exterior?.car;
export const METRIC = {
  worth: [s => netWorth(s), p => (p.fora?.gone ? Math.max(p.worth || 0, 5e8) : p.worth || 0)],   // quem já embarcou teve meio bilhão para sair
  lands: [s => own(s).length, p => (p.fora?.gone ? 6 : p.lands || 0)],
  ha: [s => own(s).reduce((a, l) => a + l.ha, 0), p => (p.fora?.gone ? 1800 : p.ha || 0)],
  heads: [s => heads(s), p => (p.fora?.gone ? 400 : p.heads || 0)],
  cars: [s => (s.cars || []).length, p => (p.cars || []).length],
  hands: [s => s.stats?.hands || 0, p => p.stats?.hands || 0],
  hrs: [s => (s.playMs || 0) / 36e5, p => p.hrs || 0],
  level: [s => s.level || 1, p => p.level || 1],
  streak: [s => s.daily?.streak || 0, null],
  fora: [s => (s.exterior?.pais ? 1 : 0), p => (p.fora?.gone || (p.passou || []).length > 1 ? 1 : 0)],
  cargo: [s => car(s)?.cargo ?? -1, p => p.carreira?.cargo ?? -1],
  dipl: [s => Object.keys(car(s)?.dipl || {}).length, p => p.carreira?.dipl || 0],
  emp: [s => (car(s)?.emp ? 1 : 0), p => (p.carreira?.emp ? 1 : 0)],
};
const M = (id, cat, tier, txt, m, goal) => ({ id, cat, tier, txt, m, goal });
const E = (id, cat, tier, txt, ev, goal) => ({ id, cat, tier, txt, ev, goal });
export const ACHIEVEMENTS = [
  // fortuna
  M('million', 'fortuna', 1, 'Milionário: R$ 1 milhão de patrimônio', 'worth', 1e6),
  M('magnata', 'fortuna', 1, 'Magnata: R$ 2 milhões', 'worth', 2e6),
  M('w10m', 'fortuna', 2, 'Dez milhões no bolso', 'worth', 1e7),
  M('w100m', 'fortuna', 3, 'Cem milhões: elite do 21 World', 'worth', 1e8),
  M('w1b', 'fortuna', 4, 'Bilionário', 'worth', 1e9),
  // terras e gado
  E('land', 'fazenda', 1, 'Dono de terra', 'land', 1),
  E('harvest', 'fazenda', 1, 'Primeira colheita', 'harvest', 1),
  M('lands5', 'fazenda', 2, 'Latifundiário: 5 terras próprias', 'lands', 5),
  M('lands15', 'fazenda', 3, 'Barão da terra: 15 terras próprias', 'lands', 15),
  M('ha1000', 'fazenda', 2, 'Mil hectares', 'ha', 1000),
  M('ha10000', 'fazenda', 3, 'Dez mil hectares', 'ha', 10000),
  M('ha50000', 'fazenda', 4, 'Império rural: 50 mil hectares', 'ha', 50000),
  M('herd100', 'fazenda', 1, '100 cabeças no pasto', 'heads', 100),
  M('herd1000', 'fazenda', 2, 'Boiada: mil cabeças', 'heads', 1000),
  M('herd10000', 'fazenda', 3, 'Rei do gado: 10 mil cabeças', 'heads', 10000),
  M('herd50000', 'fazenda', 4, 'Maior rebanho do país: 50 mil cabeças', 'heads', 50000),
  E('exportador', 'fazenda', 2, 'Exportador: primeiro contrato entregue a uma trading', 'export', 1),
  E('exportador10', 'fazenda', 3, 'Gigante da exportação: 10 contratos entregues', 'export', 10),
  // garagem
  E('car', 'garagem', 1, 'Primeiro carro', 'car', 1),
  M('cars3', 'garagem', 1, 'Garagem cheia: 3 veículos', 'cars', 3),
  M('cars6', 'garagem', 2, 'Frota: 6 veículos', 'cars', 6),
  M('cars12', 'garagem', 3, 'Colecionador de carros: 12 veículos', 'cars', 12),
  E('hyper', 'garagem', 3, 'Dono de hiperesportivo', 'hypercar', 1),
  M('cars20', 'garagem', 4, 'Museu sobre rodas: 20 veículos', 'cars', 20),
  // cassino e jogos
  E('first-hand', 'cassino', 1, 'Primeira mão', 'hand', 1),
  E('hands100', 'cassino', 1, '100 mãos jogadas', 'hand', 100),
  M('hands1000', 'cassino', 2, 'Mil mãos na mesa', 'hands', 1000),
  M('hands5000', 'cassino', 3, 'Lenda do feltro: 5 mil mãos', 'hands', 5000),
  E('bj', 'cassino', 1, 'Vinte e um', '21', 1),
  E('bj10', 'cassino', 2, '10 vezes 21', '21', 10),
  E('pilot', 'cassino', 2, 'Aviador: sacou 10x ou mais', 'cashout10', 1),
  E('straight', 'cassino', 2, 'Número cheio na roleta', 'straight', 1),
  E('trader', 'cassino', 1, 'Lucro no trader', 'tradeWin', 1),
  E('truqueiro', 'cassino', 2, 'Truqueiro: 10 partidas de truco vencidas', 'truco', 10),
  E('sinuca10', 'cassino', 2, 'Mestre da sinuca: 10 vitórias', 'sinuca', 10),
  // esporte e corridas
  E('race-win', 'esporte', 1, 'Pé quente nas corridas', 'raceWin', 1),
  E('owner', 'esporte', 1, 'Dono de um animal de corrida', 'buyAnimal', 1),
  { id: 'stable5', cat: 'esporte', tier: 2, txt: 'Canil e haras com 5 animais', check: s => (s.stable?.animals.length || 0) >= 5, pf: p => (p.animals || []).length >= 5 },
  E('champ', 'esporte', 2, 'Campeão: venceu uma prova', 'stakeWin', 1),
  E('gpwin', 'esporte', 3, 'Venceu um grande prêmio', 'stakeGP', 1),
  E('pe-quente-fut', 'esporte', 1, 'Pé quente no futebol: 5 apostas certas', 'fbWin', 5),
  { id: 'president', cat: 'esporte', tier: 2, txt: 'Presidente: fundou um clube', ev: 'ftFound', goal: 1, pf: p => !!p.club },
  E('champion-ft', 'esporte', 4, 'Campeão da liga', 'ftTitle', 1),
  // social
  E('friends', 'social', 1, 'Jogou com amigos', 'onlineHand', 1),
  E('trader-p2p', 'social', 1, 'Negociante: fez uma troca com outro jogador', 'trade', 1),
  E('courier', 'social', 1, 'Entregador nota 10', 'jobPerfect', 1),
  // dedicação
  M('hrs1', 'tempo', 1, 'Primeira hora de jogo', 'hrs', 1),
  M('hrs10', 'tempo', 1, '10 horas de jogo', 'hrs', 10),
  M('hrs50', 'tempo', 2, '50 horas de jogo', 'hrs', 50),
  M('hrs200', 'tempo', 3, 'Viciado: 200 horas de jogo', 'hrs', 200),
  M('hrs1000', 'tempo', 4, 'Morador do 21 World: mil horas', 'hrs', 1000),
  M('streak7', 'tempo', 2, '7 dias seguidos', 'streak', 7),
  M('streak30', 'tempo', 3, '30 dias seguidos', 'streak', 30),
  M('lvl10', 'tempo', 1, 'Nível 10', 'level', 10),
  M('lvl25', 'tempo', 2, 'Nível 25', 'level', 25),
  M('lvl50', 'tempo', 3, 'Nível 50', 'level', 50),
  M('lvl100', 'tempo', 4, 'Nível 100', 'level', 100),
  // lá fora
  M('fora1', 'mundo', 2, 'Cidadão do mundo: foi morar fora', 'fora', 1),
  M('dipl7', 'mundo', 3, 'Doutor: os 7 diplomas', 'dipl', 7),
  M('diretor', 'mundo', 3, 'Diretor lá fora', 'cargo', 6),
  M('empresa', 'mundo', 4, 'Empreendedor: abriu a própria empresa lá fora', 'emp', 1),
];
// progresso de uma conquista no save: [atual, meta] (null quando não é medida, como "fundou um clube")
export function achProg(s, a) {
  if (a.m) return [METRIC[a.m][0](s), a.goal];
  if (a.ev) return [s.counts?.[a.ev] || 0, a.goal];
  return null;
}
// jogadores do mundo: conquistas calculadas a partir do que o perfil deles mostra (patrimônio, terras, gado, carros, horas,
// mãos, animais, carreira lá fora). As de evento (truco, roleta...) saem de um sorteio fixo por pessoa, mais provável em quem joga mais.
const hh = (id, k) => { let x = 0; for (const c of `${id}|${k}`) x = (x * 31 + c.charCodeAt(0)) >>> 0; x = Math.sin(x) * 43758.5453; return x - Math.floor(x); };
const EV_PF = { land: p => METRIC.lands[1](p) >= 1, harvest: p => METRIC.lands[1](p) >= 1, car: p => (p.cars || []).length >= 1, hand: (p, g) => (p.stats?.hands || 0) >= g,
  raceWin: p => (p.stats?.raceWins || 0) >= 1, buyAnimal: p => (p.animals || []).length >= 1, stakeWin: p => (p.animals || []).some(a => a.wins > 0), '21': (p, g) => (p.stats?.hands || 0) >= g * 22 };
export function achOf(p) {
  const act = Math.min(1, ((p.stats?.hands || 0) / 1500 + (p.hrs || 0) / 120 + (p.level || 1) / 80) / 2);   // quanto a pessoa joga
  return ACHIEVEMENTS.filter(a => {
    if (a.pf) return a.pf(p);
    if (a.m) { const f = METRIC[a.m][1]; return f ? f(p) >= a.goal : hh(p.id || p.name, a.id) < (a.goal <= 7 ? 0.25 + act * 0.6 : act * 0.4); }
    if (EV_PF[a.ev]) return EV_PF[a.ev](p, a.goal);
    if (a.ev === 'hypercar') return (p.cars || []).some(m => CARS[m]?.price >= 1e7);
    return hh(p.id || p.name, a.id) < (0.12 + act * 0.5) / a.tier;
  }).map(a => a.id);
}

export function ensure(s, today) {
  s.xp ??= 0; s.level ??= 1; s.ach ??= []; s.counts ??= {};
  s.stats ??= { hands: 0, wins: 0, best: 0, races: 0, raceWins: 0 };
  s.daily ??= { last: null, streak: 0 };
  if (s.missions?.list) s.missions.list = s.missions.list.filter(m => MISSIONS.some(x => x.id === m.id));   // missão que saiu do jogo some da lista
  if (s.missions?.date !== today) {
    let h = 0; for (const ch of today) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const pool = [...MISSIONS], list = [];
    while (list.length < 3) { h = (h * 1103515245 + 12345) >>> 0; list.push(pool.splice(h % pool.length, 1)[0]); }
    s.missions = { date: today, list: list.map(m => ({ id: m.id, prog: 0, claimed: false })) };
  }
}

// registra um evento; devolve o que destravou para a interface comemorar
export const BJ_XP_CHANCE = 0.02;   // no 21 só 2% das vitórias dão XP (e passe): mão mínima repetida não sobe mais o passe
// xp = false: conta para missões e conquistas, mas não dá XP nem passe
export function track(s, ev, n = 1, xp = true) {
  const out = { levels: [], ach: [], missions: [] };
  s.counts[ev] = (s.counts[ev] || 0) + n;
  for (const m of s.missions.list) {
    const def = MISSIONS.find(x => x.id === m.id);
    if (def.ev !== ev || m.prog >= def.goal) continue;
    m.prog = Math.min(def.goal, m.prog + n);
    if (m.prog >= def.goal) out.missions.push(def);
  }
  const gained = xp ? Math.round((XP[ev] || 0) * n * XP_MULT * PK.mult(s, 'xp')) : 0;
  s.xp += gained;
  passGain(s, gained);
  while (s.xp >= xpNeed(s.level)) {
    s.xp -= xpNeed(s.level); s.level++;
    s.chips += levelReward(s.level);
    out.levels.push(s.level);
  }
  out.ach = checkAch(s);
  return out;
}

// XP direto (prêmio da roda diária)
export function addXp(s, n) {
  s.xp += n; const levels = [];
  while (s.xp >= xpNeed(s.level)) { s.xp -= xpNeed(s.level); s.level++; s.chips += levelReward(s.level); levels.push(s.level); }
  return levels;
}

export function checkAch(s) {
  const got = [];
  for (const a of ACHIEVEMENTS) {
    if (s.ach.includes(a.id)) continue;
    const pr = a.check ? null : achProg(s, a);
    if (a.check ? a.check(s) : pr[0] >= pr[1]) { s.ach.push(a.id); s.chips = (s.chips || 0) + TIERS[a.tier].chips; got.push(a); }
  }
  return got;
}

export function claimMission(s, id) {
  const m = s.missions.list.find(x => x.id === id), def = MISSIONS.find(x => x.id === id);
  if (!m || m.claimed || m.prog < def.goal) return 0;
  m.claimed = true; s.chips += def.reward;
  return def.reward;
}

// bônus diário: sequência de 7 dias, o 7º paga em dobro
export const dailyReward = streak => 200 * Math.min(streak, 7) * (streak % 7 === 0 ? 2 : 1);
export function dailyStatus(s, today, yesterday) {
  if (s.daily.last === today) return null;
  return { streak: s.daily.last === yesterday ? s.daily.streak + 1 : 1 };
}
export function claimDaily(s, today, yesterday, payChips = true) {
  const st = dailyStatus(s, today, yesterday);
  if (!st) return 0;
  s.daily = { last: today, streak: st.streak };
  const r = dailyReward(st.streak);
  if (payChips) s.chips += r;
  return r;
}

// ---------- passe da temporada: 30 níveis por mês; todo XP ganho também avança o passe ----------
export const PASS_TIERS = 30, PASS_XP = 120;
export const PASS_CHIPS = 100;
export const passReward = () => ({ kind: 'chips', amount: PASS_CHIPS });   // todo nível do passe paga 100 fichas
export function passEnsure(s, month) {
  if (s.pass?.month !== month) s.pass = { month, xp: 0, claimed: [] };
  return s.pass;
}
export const passTier = s => Math.min(PASS_TIERS, Math.floor((s.pass?.xp || 0) / PASS_XP));
function passGain(s, n) { if (s.pass && n > 0) s.pass.xp += n; }
export function passClaim(s, tier) {
  if (!s.pass || tier < 1 || tier > passTier(s) || s.pass.claimed.includes(tier)) return null;
  const r = passReward(tier);
  if (r.kind === 'chips') s.chips += r.amount; else s.money += r.amount;
  s.pass.claimed.push(tier);
  return r;
}
