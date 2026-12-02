// Morar fora (regras puras, sem tela). Brasil: passaporte, jato e navio próprios, carta do prefeito e visto do consulado
// (assinados pelo administrador: supabase/emigra.sql). Com tudo pronto, o jogador entrega os bens (Declaração de Saída Definitiva):
// tudo é leiloado, 30% fica BLOQUEADO no Banco Central do Brasil e ele começa do zero lá fora, lavando pratos.
// O dinheiro do save continua em reais por dentro (Pix, salão e ranking seguem iguais); a tela mostra na moeda do país (store.js brl).
export const PASS = { price: 25e6, days: 3 }, CARTA = 10e6, NAVIO = 300e6, TAXA = 50e6, KEEP = 0.3, QUARENTENA = 30;
// pay: quanto o trabalho paga (× a tabela em dólar) · life: custo de vida · speed: a barra do trabalho corre mais rápido · visa e min em reais
import { PAISES } from './paises.js';
import { mult } from './perks.js';   // vantagens do país onde mora e dos diplomas (cansaço, pagamento do turno, custo de vida)
// renda do país: quanto paga o trabalho do imigrante, custo de vida, velocidade da barra, taxa consular e patrimônio mínimo (em reais)
export const TIERS = {
  A: { pay: 1, life: 1.3, speed: 1.1, visa: 200e6, min: 400e6, diff: 4, look: 'país rico: salário alto, custo de vida alto e imigração rigorosa' },
  B: { pay: 0.6, life: 0.7, speed: 1, visa: 100e6, min: 200e6, diff: 3, look: 'economia em crescimento: salário médio e custo de vida médio' },
  C: { pay: 0.4, life: 0.5, speed: 0.95, visa: 60e6, min: 120e6, diff: 4, look: 'custo de vida baixo, mas o salário do imigrante mal paga o albergue' },
  D: { pay: 0.25, life: 0.4, speed: 0.9, visa: 40e6, min: 80e6, diff: 5, look: 'país pobre: pouco trabalho e salário mínimo para quem chega de fora' },
};
const TUNED = {
  us: { name: 'Estados Unidos', city: 'Nova York', cur: 'USD', air: 'JFK', pay: 1, life: 1, speed: 1, visa: 150e6, min: 300e6, diff: 3, look: 'arranha-céus, metrô lotado e gorjeta em dólar' },
  pt: { name: 'Portugal', city: 'Lisboa', cur: 'EUR', air: 'LIS', pay: 0.8, life: 0.75, speed: 0.9, visa: 120e6, min: 250e6, diff: 2, look: 'bondinho amarelo, bacalhau e a língua de casa' },
  jp: { name: 'Japão', city: 'Tóquio', cur: 'JPY', air: 'HND', pay: 1.1, life: 1.3, speed: 1.25, visa: 220e6, min: 500e6, diff: 4, look: 'trem-bala, perfeição em tudo e chefe que não aceita erro' },
  ch: { name: 'Suíça', city: 'Zurique', cur: 'CHF', air: 'ZRH', pay: 1.3, life: 1.8, speed: 1.1, visa: 300e6, min: 700e6, diff: 4, look: 'bancos privados, relógios e o custo de vida mais caro da Europa' },
  ae: { name: 'Emirados Árabes Unidos', city: 'Dubai', cur: 'AED', air: 'DXB', pay: 0.55, life: 2, speed: 1.2, visa: 400e6, min: 1e9, diff: 5, look: 'calor de 45 graus, luxo para poucos e salário baixo para o imigrante' },
};
// todos os países independentes (paises.js), cada um com a sua moeda; os cinco de cima foram ajustados à mão
export const COUNTRIES = Object.fromEntries(Object.entries(PAISES).map(([k, [name, city, cur, tier, air, ll, region]]) => [k, { name, city, cur, air, ll, region, tier, ...TIERS[tier], ...(TUNED[k] || {}) }]));
// trabalho: usd por acerto perfeito (meio acerto paga ok, erro desconta miss). goal: ao juntar isso no emprego, é despedido e vai para o próximo
export const JOBS = {
  lavador: { name: 'lavador de pratos', place: 'cozinha do restaurante', icon: '🍽️', verb: 'esfregar', item: 'prato', usd: 3, ok: 1, miss: -4, missTxt: 'prato quebrado, descontado do salário', goal: 5000, next: 'pedreiro',
    fired: 'O restaurante foi vendido e o novo dono trouxe a família inteira para a cozinha. Você está despedido.' },
  pedreiro: { name: 'ajudante de pedreiro', place: 'obra no subúrbio', icon: '🧱', verb: 'assentar', item: 'tijolo', usd: 4, ok: 1.5, miss: -3, missTxt: 'tijolo torto, o mestre de obras mandou refazer', goal: 5000, next: null,
    fired: 'A obra parou por falta de verba e o mestre dispensou a turma toda. Com o que você juntou no restaurante e na obra, o mural de empregos se abre.' },
  garcom: { name: 'garçom', place: 'bistrô do centro', icon: '🍷', verb: 'servir', item: 'mesa', usd: 6, ok: 2, miss: -6, missTxt: 'derrubou a bandeja, sem gorjeta', need: 10000 },
  entregador: { name: 'entregador de bicicleta', place: 'aplicativo de entregas', icon: '🚲', verb: 'pedalar', item: 'entrega', usd: 7, ok: 2.5, miss: -5, missTxt: 'entrega atrasada, cliente cancelou', need: 10000 },
  cozinheiro: { name: 'cozinheiro de linha', place: 'restaurante movimentado', icon: '👨‍🍳', verb: 'empratar', item: 'prato', usd: 9, ok: 3, miss: -9, missTxt: 'prato devolvido pelo chef', need: 20000 },
  motorista: { name: 'motorista de aplicativo', place: 'carro alugado', icon: '🚗', verb: 'dirigir', item: 'corrida', usd: 12, ok: 4, miss: -10, missTxt: 'avaliação ruim, corrida perdida', need: 40000 },
};
export const MURAL = ['garcom', 'entregador', 'cozinheiro', 'motorista'];
export const REST = 30;   // exausto: só volta a trabalhar quando o cansaço baixar para 30%
export const FAT_HIT = 0.4, FAT_REC = 1.5, LIFE_USD = 12, MIN_GAP = 180;   // cansaço: % por tentativa, % recuperado por minuto · albergue e comida por mês do mundo · ms mínimos entre toques (robô não ganha)

export const abroad = s => !!s?.exterior?.pais && !!COUNTRIES[s.exterior.pais];
export const jato = s => (s.biz?.air || []).some(b => (b.units || []).some(u => u.t === 'jato'));
export const passReady = (row, now = Date.now()) => !!row?.pass_at && now - Date.parse(row.pass_at) >= PASS.days * 864e5;
// quarentena fiscal: o consulado lê o livro-caixa; Pix, presente, doação ou bem passado a outra pessoa nos últimos 30 dias nega o visto
const GIVE = /^(pix|pagamento) para |^empréstimo para |^troca com |presente para |doou|doação/i;
export function flagged(s, now = Date.now()) {
  const cut = Math.max(now - QUARENTENA * 864e5, (s.advOk || 0) + 1);   // advOk: caso resolvido pela advogada (advogado.js) libera o que veio antes
  return (s.log || []).filter(e => (e.at || 0) >= cut && (Number(e.val) || 0) <= 0 && GIVE.test(e.txt || '')).slice(0, 20).map(e => ({ at: e.at, txt: String(e.txt).slice(0, 140), val: e.val }));
}
// o que falta para embarcar (row = linha do servidor: passaporte, carta e visto)
export function steps(s, row, now = Date.now()) {
  return [
    { k: 'pass', ok: passReady(row, now), wait: !!row?.pass_at && !passReady(row, now) },
    { k: 'jato', ok: jato(s) },
    { k: 'navio', ok: !!s.navio },
    { k: 'carta', ok: row?.carta === 'assinada', wait: row?.carta === 'pedido', no: row?.carta === 'negada' },
    { k: 'visto', ok: row?.visto === 'assinada' && !!COUNTRIES[row?.pais], wait: row?.visto === 'pedido', no: row?.visto === 'negada' },
  ];
}
export const ready = (s, row, now) => steps(s, row, now).every(x => x.ok);
// navio próprio: encomendado no estaleiro, conta no patrimônio (logic.js) e some no leilão da saída
export function buyNavio(s) { if (s.navio) return 'você já tem um navio.'; if (s.money < NAVIO) return 'dinheiro insuficiente para o navio.'; s.money -= NAVIO; s.navio = { value: NAVIO * 0.7, at: Date.now() }; return null; }
// leilão da saída: quanto sobra (bloqueado no Brasil) depois da taxa de embarque
export const leilao = worth => Math.max(0, Math.round((worth - TAXA) * KEEP));
// começa do zero lá fora: fica só o personagem, VIP, troféus, conquistas, amigos e bloqueios
const KEEP_KEYS = ['passou', 'avatar', 'acct', 'pioneer', 'vipUntil', 'trophies', 'ach', 'amigos', 'blocked', 'stats', 'daily', 'gIds', 'pixOut', 'proGot'];   // gIds/pixOut/proGot: ids das ordens do admin, Pix e pagamentos já aplicados (sem eles o servidor recusa o save novo como "save velho" e o Pix seria descontado de novo)
export function partir(s, fresh, pais, worth, now = Date.now()) {
  const n = fresh;
  for (const k of KEEP_KEYS) if (s[k] !== undefined) n[k] = structuredClone(s[k]);
  n.avatar = { ...(n.avatar || {}), pais };
  n.money = 0; n.chips = 0; n.resetAt = now;
  n.passou = [...(n.passou || [{ pais: 'br' }])]; n.passou[n.passou.length - 1] = { ...n.passou[n.passou.length - 1], ate: now }; n.passou.push({ pais, desde: now });   // lugares por onde passou (perfil)
  n.brFrozen = { val: leilao(worth), worth: Math.round(worth), at: now };
  n.exterior = { pais, since: now, job: 'lavador', earned: {}, total: 0, shift: 0, n: 0, fat: 0, fatAt: now, streak: 0, best: 0 };
  return n;
}
// mini-jogo: a barra corre de 0 a 1; acertar dentro da faixa verde é perfeito, na beirada é meio acerto, fora é erro
export function judge(p, z, w) { if (p >= z && p <= z + w) return 'perfeito'; if (p >= z - w * 0.5 && p <= z + w * 1.5) return 'ok'; return 'erro'; }
export const zoneW = streak => Math.max(0.07, 0.22 - streak * 0.006);           // a faixa encolhe com a sequência (hora do almoço)
export const speedOf = (s, streak) => (1.1 + Math.min(1.6, streak * 0.04)) * (COUNTRIES[s.exterior?.pais]?.speed || 1);   // voltas por segundo
export const tired = (e, now = Date.now()) => !!e?.tired && fatNow(e, now) > REST;
export const fatNow = (e, now = Date.now()) => Math.max(0, (e.fat || 0) - Math.max(0, now - (e.fatAt || now)) / 60000 * FAT_REC);
export const jobOpen = (e, k) => (k === 'lavador' || k === 'pedreiro') ? false : (e.total || 0) >= (JOBS[k]?.need || Infinity);
// uma tentativa: devolve { q, usd, fired } e acumula no turno (o gerente paga no fim do turno: pagar())
export function work(s, q, now = Date.now()) {
  const e = s.exterior, J = JOBS[e.job], C = COUNTRIES[e.pais]; if (!J || !C) return { err: 'sem emprego.' };
  const f = fatNow(e, now); if (e.tired && f > REST) return { err: 'cansado' }; e.tired = false; if (f >= 100) { e.tired = true; return { err: 'cansado' }; }
  if (e.last && now - e.last < MIN_GAP) return { err: 'rapido' };
  e.last = now; e.fat = Math.min(100, f + FAT_HIT * mult(s, 'cansaco')); if (e.fat >= 100) e.tired = true; e.fatAt = now; e.n = (e.n || 0) + 1;
  const usd = (q === 'perfeito' ? J.usd : q === 'ok' ? J.ok : J.miss) * C.pay;
  e.streak = q === 'erro' ? 0 : (e.streak || 0) + 1; e.best = Math.max(e.best || 0, e.streak);
  e.shift = Math.max(-200, (e.shift || 0) + usd);
  const got = (e.earned[e.job] || 0) + Math.max(0, e.shift);
  return { q, usd, fired: !!J.goal && got >= J.goal };
}
// fim do turno: paga o acumulado (na moeda do país, guardado em reais) e, se bateu a meta, despede
export function pagar(s, fx, why = 'fim do turno') {
  const e = s.exterior, J = JOBS[e.job], C = COUNTRIES[e.pais]; if (!J) return null;
  const usd = Math.round((e.shift || 0) * 100) / 100; e.shift = 0;
  const val = Math.round(usd * (fx.USD || 5) * (usd > 0 ? mult(s, 'trabalho') : 1)); s.money += val;
  if (usd > 0) { e.earned[e.job] = (e.earned[e.job] || 0) + usd; e.total = (e.total || 0) + usd; }
  const out = { txt: `${C.city}: ${J.name}, ${why}`, val, usd };
  if (J.goal && (e.earned[e.job] || 0) >= J.goal) { out.fired = J.fired; e.job = J.next || null; e.streak = 0; }
  return out;
}
export function trocar(s, k) { const e = s.exterior; if (!MURAL.includes(k) || !jobOpen(e, k)) return 'esse emprego ainda não está aberto para você.'; if ((e.shift || 0) !== 0) return 'feche o turno antes de trocar de emprego.'; e.job = k; e.streak = 0; return null; }
// mês do mundo lá fora: albergue e comida (cobra o que tiver)
export function monthly(s, fx) {
  if (!abroad(s)) return [];
  const C = COUNTRIES[s.exterior.pais], v = Math.min(Math.max(0, s.money), Math.round(LIFE_USD * C.life * (fx.USD || 5) * mult(s, 'vida')));
  s.money -= v;
  return [{ txt: `${C.city}: albergue e comida do mês${v ? '' : ' (sem dinheiro: dormiu na rua)'}`, val: -v }];
}
