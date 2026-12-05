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
// vagas do que o país tem de mais famoso (ramo de empresas-pais.js): só aparecem no mural de quem mora num país com esse ramo
Object.assign(JOBS, {
  esp_relogio: { name: 'aprendiz de relojoeiro', place: 'manufatura de relógios', icon: '⌚', verb: 'encaixar', item: 'engrenagem', usd: 10, ok: 3.5, miss: -10, missTxt: 'engrenagem torta, peça perdida', need: 20000, ramo: 'relogio' },
  esp_choco: { name: 'chocolateiro', place: 'fábrica de chocolate', icon: '🍫', verb: 'temperar', item: 'bombom', usd: 8, ok: 2.5, miss: -7, missTxt: 'chocolate queimado', need: 15000, ramo: 'choco' },
  esp_queijo: { name: 'queijeiro da montanha', place: 'queijaria alpina', icon: '🧀', verb: 'virar', item: 'peça de queijo', usd: 7, ok: 2.5, miss: -6, missTxt: 'peça rachada na cave', need: 12000, ramo: 'queijo' },
  esp_ski: { name: 'instrutor de esqui', place: 'escola de esqui', icon: '⛷️', verb: 'descer', item: 'aula', usd: 11, ok: 4, miss: -9, missTxt: 'aluno caiu na pista, aula devolvida', need: 25000, ramo: 'ski' },
  esp_cerveja: { name: 'chopeiro', place: 'bar da cervejaria', icon: '🍺', verb: 'tirar', item: 'chope', usd: 7, ok: 2.5, miss: -6, missTxt: 'chope só de espuma', need: 12000, ramo: 'cerveja' },
  esp_destilaria: { name: 'ajudante de alambique', place: 'destilaria', icon: '🥃', verb: 'provar', item: 'barril', usd: 9, ok: 3, miss: -8, missTxt: 'barril vazando', need: 18000, ramo: 'destilaria' },
  esp_cafe: { name: 'barista', place: 'cafeteria famosa', icon: '☕', verb: 'extrair', item: 'espresso', usd: 7, ok: 2.5, miss: -6, missTxt: 'café amargo, cliente devolveu', need: 12000, ramo: 'cafe' },
  esp_moda: { name: 'costureiro de ateliê', place: 'ateliê de alta-costura', icon: '🧵', verb: 'costurar', item: 'peça', usd: 10, ok: 3.5, miss: -10, missTxt: 'costura torta, tecido perdido', need: 22000, ramo: 'moda' },
  esp_montadora: { name: 'montador de linha', place: 'fábrica de carros', icon: '🔧', verb: 'apertar', item: 'carro', usd: 11, ok: 4, miss: -10, missTxt: 'parafuso solto, carro voltou da inspeção', need: 25000, ramo: 'montadora' },
  esp_petroleo: { name: 'plataformista', place: 'plataforma de petróleo', icon: '🛢️', verb: 'soldar', item: 'duto', usd: 14, ok: 5, miss: -14, missTxt: 'vazamento, a solda refeita', need: 40000, ramo: 'petroleo' },
  esp_safari: { name: 'guia de safári', place: 'lodge na savana', icon: '🐘', verb: 'avistar', item: 'animal', usd: 10, ok: 3.5, miss: -8, missTxt: 'o bicho fugiu, turistas sem foto', need: 20000, ramo: 'safari' },
  esp_eletronica: { name: 'técnico de chips', place: 'fábrica de eletrônicos', icon: '🔌', verb: 'soldar', item: 'placa', usd: 12, ok: 4, miss: -11, missTxt: 'placa em curto', need: 30000, ramo: 'eletronica' },
  esp_cha: { name: 'colhedor de chá', place: 'plantação de chá', icon: '🍵', verb: 'colher', item: 'folha', usd: 6, ok: 2, miss: -5, missTxt: 'folha amassada', need: 10000, ramo: 'cha' },
});
// cara de cada trabalho no mini-jogo: o que desliza na pista e o cenário
export const PISTA = { lavador: ['🍽️', 'pia'], pedreiro: ['🧱', 'obra'], garcom: ['🍷', 'salao'], entregador: ['🚲', 'rua'], cozinheiro: ['🍳', 'fogao'], motorista: ['🚗', 'rua'],
  esp_ski: ['⛷️', 'neve'], esp_safari: ['🦒', 'savana'], esp_cha: ['🍃', 'campo'], esp_petroleo: ['🔥', 'mar'] };
export const pista = k => PISTA[k] || [JOBS[k]?.icon || '⭐', 'oficina'];
export const muralDe = ramos => [...MURAL, ...Object.keys(JOBS).filter(k => JOBS[k].ramo && ramos.includes(JOBS[k].ramo))];
// combo: a cada 10 acertos seguidos o turno paga 10% a mais (até 30%)
export const combo = streak => Math.min(0.3, Math.floor((streak || 0) / 10) * 0.1);
// acontece na cidade: um por mês do mundo (o mesmo para todos no país); paga mais nos trabalhos ligados a ele
const EVENTOS = [
  { icon: '🎉', t: 'Feriado nacional', d: 'Restaurantes e bares lotados o dia inteiro.', jobs: ['lavador', 'garcom', 'cozinheiro', 'esp_cerveja', 'esp_cafe'], m: 1.3 },
  { icon: '🚇', t: 'Greve do transporte público', d: 'A cidade inteira pede entrega e corrida.', jobs: ['entregador', 'motorista'], m: 1.4 },
  { icon: '🎤', t: 'Congresso internacional', d: 'Hotéis cheios de executivos com cartão corporativo.', jobs: ['garcom', 'motorista', 'cozinheiro'], m: 1.25 },
  { icon: '🏗️', t: 'Obra do metrô novo', d: 'As construtoras contratam turno extra.', jobs: ['pedreiro'], m: 1.35 },
  { icon: '🛍️', t: 'Black Friday', d: 'Pedido atrás de pedido nos aplicativos.', jobs: ['entregador', 'esp_eletronica'], m: 1.5 },
  { icon: '🏟️', t: 'Final do campeonato', d: 'Torcida na rua, bares lotados até de madrugada.', jobs: ['garcom', 'esp_cerveja', 'motorista', 'lavador'], m: 1.3 },
  { icon: '🌤️', t: 'Semana tranquila', d: 'Nada demais na cidade: dia comum de trabalho.', jobs: [], m: 1 },
];
const EVENTOS_RAMO = {
  relogio: { icon: '⌚', t: 'Feira mundial de relojoaria', d: 'Colecionadores do mundo todo na cidade.', jobs: ['esp_relogio', 'motorista'], m: 1.4 },
  choco: { icon: '🍫', t: 'Festival do chocolate', d: 'Fila na porta de toda chocolataria.', jobs: ['esp_choco', 'garcom'], m: 1.4 },
  queijo: { icon: '🧀', t: 'Festa do queijo na montanha', d: 'As queijarias abrem para os turistas.', jobs: ['esp_queijo', 'cozinheiro'], m: 1.35 },
  ski: { icon: '❄️', t: 'Nevasca: pistas perfeitas', d: 'As estações de esqui estão lotadas.', jobs: ['esp_ski', 'garcom'], m: 1.5 },
  cerveja: { icon: '🍺', t: 'Festival da cerveja', d: 'Tendas, música e chope sem parar.', jobs: ['esp_cerveja', 'garcom', 'lavador'], m: 1.45 },
  destilaria: { icon: '🥃', t: 'Feira internacional de destilados', d: 'Compradores do mundo inteiro provando os barris.', jobs: ['esp_destilaria'], m: 1.4 },
  cafe: { icon: '☕', t: 'Campeonato mundial de baristas', d: 'A cidade vira a capital do café.', jobs: ['esp_cafe', 'garcom'], m: 1.4 },
  moda: { icon: '👗', t: 'Semana de moda', d: 'Desfiles, modelos e fotógrafos por toda parte.', jobs: ['esp_moda', 'motorista'], m: 1.45 },
  montadora: { icon: '🚘', t: 'Salão do automóvel', d: 'As fábricas aceleram a produção para os lançamentos.', jobs: ['esp_montadora'], m: 1.4 },
  petroleo: { icon: '🛢️', t: 'Petróleo em alta', d: 'O barril disparou: as plataformas pagam hora extra.', jobs: ['esp_petroleo'], m: 1.5 },
  safari: { icon: '🦓', t: 'A grande migração', d: 'Milhões de gnus cruzando o rio: turistas do mundo todo.', jobs: ['esp_safari', 'motorista'], m: 1.5 },
  eletronica: { icon: '📱', t: 'Lançamento do celular novo', d: 'As fábricas rodam 24 horas.', jobs: ['esp_eletronica', 'entregador'], m: 1.4 },
  cha: { icon: '🍵', t: 'Primeira colheita do ano', d: 'As folhas mais caras da safra.', jobs: ['esp_cha'], m: 1.4 },
};
export function eventoCidade(cc, month, ramos = []) {
  const list = [...EVENTOS, ...ramos.map(r => EVENTOS_RAMO[r]).filter(Boolean)], h = [...String(cc)].reduce((t, ch) => t * 31 + ch.charCodeAt(0), 17) + (month || 0) * 7919;
  return list[Math.abs(h) % list.length];
}
export const REST = 30;   // exausto: só volta a trabalhar quando o cansaço baixar para 30%
export const FAT_HIT = 0.4, FAT_REC = 1.5, LIFE_USD = 12, MIN_GAP = 180;   // cansaço: % por tentativa, % recuperado por minuto · albergue e comida por mês do mundo · ms mínimos entre toques (robô não ganha)

// quanto custa sair do Brasil (aviso antes de começar): o que se gasta em dinheiro e o patrimônio que o consulado pede
// jato: a empresa de aviação mais barata (Céu de Brigadeiro, R$ 8 mi) + hangar (R$ 6,5 mi) + jato executivo (R$ 46 mi), negocios.js
export const JATO_MIN = 8e6 + 6.5e6 + 46e6;
export const custo = P => { const it = [['passaporte (Polícia Federal)', PASS.price], ['empresa de aviação, hangar e jato executivo (o mais barato)', JATO_MIN], ['navio no estaleiro', NAVIO], ['carta do prefeito', CARTA], ['taxa consular do visto', P.visa], ['taxa de saída definitiva (Receita)', TAXA]];
  return { it, gasto: it.reduce((t, x) => t + x[1], 0), min: P.min }; };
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
const KEEP_KEYS = ['adminRestoreAt', 'playMs', 'passou', 'avatar', 'acct', 'pioneer', 'vipUntil', 'trophies', 'ach', 'amigos', 'blocked', 'stats', 'daily', 'gIds', 'pixOut', 'proGot'];   // adminRestoreAt: sem ele o servidor (versao-minima.sql) toma o save novo por um aparelho de antes da restauração e volta a conta do Brasil (Basso e Buu 3/12) · gIds/pixOut/proGot: ids das ordens do admin, Pix e pagamentos já aplicados (sem eles o servidor recusa o save novo como "save velho" e o Pix seria descontado de novo)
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
export function work(s, q, now = Date.now(), m = 1) {   // m: imprevisto do turno, combo e acontecimento da cidade (emigra-ui.js)
  const e = s.exterior, J = JOBS[e.job], C = COUNTRIES[e.pais]; if (!J || !C) return { err: 'sem emprego.' };
  const f = fatNow(e, now); if (e.tired && f > REST) return { err: 'cansado' }; e.tired = false; if (f >= 100) { e.tired = true; return { err: 'cansado' }; }
  if (e.last && now - e.last < MIN_GAP) return { err: 'rapido' };
  e.last = now; e.fat = Math.min(100, f + FAT_HIT * mult(s, 'cansaco')); if (e.fat >= 100) e.tired = true; e.fatAt = now; e.n = (e.n || 0) + 1;
  const usd = (q === 'perfeito' ? J.usd : q === 'ok' ? J.ok : J.miss) * C.pay * m;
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
export function trocar(s, k, mural = MURAL) { const e = s.exterior; if (!mural.includes(k) || !jobOpen(e, k)) return 'esse emprego ainda não está aberto para você.'; if ((e.shift || 0) !== 0) return 'feche o turno antes de trocar de emprego.'; e.job = k; e.streak = 0; return null; }
// mês do mundo lá fora: albergue e comida (cobra o que tiver)
export function monthly(s, fx) {
  if (!abroad(s)) return [];
  const C = COUNTRIES[s.exterior.pais], v = Math.min(Math.max(0, s.money), Math.round(LIFE_USD * C.life * (fx.USD || 5) * mult(s, 'vida')));
  s.money -= v;
  return [{ txt: `${C.city}: albergue e comida do mês${v ? '' : ' (sem dinheiro: dormiu na rua)'}`, val: -v }];
}
