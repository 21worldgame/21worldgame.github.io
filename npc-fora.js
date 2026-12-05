// Os jogadores do mundo que vão (ou já foram) morar fora (regras puras, iguais em todo aparelho: tudo sai do horário).
// Cada um, na vez dele, começa a juntar: o patrimônio sobe aos poucos (alguns dias) até cobrir o que o jogador de verdade
// também precisa (emigra.js): passaporte (3 dias para sair), jato, navio, carta do prefeito, taxa do visto e o patrimônio
// mínimo do país. Cada passo acontece quando a fortuna dele alcança o valor. Embarcou: entrega os bens e recomeça do zero lá fora.
import { COUNTRIES, PASS, CARTA, NAVIO } from './emigra.js';
import { CARGOS, NICHOS } from './carreira.js';
import { FX0 } from './paises.js';

export const FORA_START = Date.UTC(2026, 11, 3, 21, 0);
export const RUSH = Date.UTC(2026, 11, 5, 19, 30), RUSH_BLEND = 6 * 36e5;   // a fortuna passa da agenda velha para a nova em 6 h (sem salto)   // 3/12/2026 18h de Brasília: o primeiro começa a juntar
const DAY = 864e5, JATO = 46e6, AIRCO = 14e6;               // jato executivo + a empresa de táxi aéreo que ele precisa ter
const h = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// preposição de cada país ("morar no Canadá", "consulado dos Emirados")
const EM_ = { pt: 'em', py: 'no', us: 'nos', ar: 'na', ca: 'no', es: 'na', jp: 'no', au: 'na', it: 'na', ch: 'na', ae: 'nos', gb: 'no', de: 'na', fr: 'na', nl: 'na', ie: 'na', mx: 'no', cl: 'no', uy: 'no', nz: 'na' }, DE = { em: 'de', no: 'do', nos: 'dos', na: 'da' };
const em = f => `${EM_[f.pais] || 'em'} ${f.P.name}`, de = f => `${DE[EM_[f.pais]] || 'de'} ${f.P.name}`;
const ss = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const up = x => (x <= 0 ? 0 : x >= 1 ? 1 : 0.75 * x + 0.25 * ss(x));   // ritmo da subida: quase constante (dobra a cada ~20 h), com partida e chegada suaves
// quem vai e para onde (os mais baratos primeiro; Dubai, o mais caro, por último). Nenhum deles está na escada do topo do ranking
// (rivals.js TOP3) e ficam fora dela de vez: a fortuna deles é só a da jornada, sem salto no dia em que começam a juntar.
const PLAN = [['n64', 'pt'], ['n75', 'py'], ['n87', 'us'], ['n170', 'pt'], ['n162', 'ar'], ['n67', 'ca'], ['n104', 'es'], ['n68', 'jp'], ['n107', 'au'], ['n4', 'it'], ['n61', 'ch'], ['n189', 'ae']];
// os que já tinham ido antes (embarcaram entre 23/11 e 2/12/2026): jogadores do meio da tabela, longe do topo e da escada
const ANTES = [['n151', 'gb'], ['n69', 'pt'], ['n155', 'de'], ['n157', 'us'], ['n36', 'fr'], ['n84', 'mx'], ['n150', 'nl'], ['n78', 'uy'], ['n118', 'ie'], ['n10', 'nz'], ['n49', 'es'], ['n143', 'cl']];
const ANTES_T0 = Date.UTC(2026, 10, 15, 14, 0);
export const FORA = new Map([...PLAN, ...ANTES].map(([id, pais], k) => {
  const j = k - PLAN.length, P = COUNTRIES[pais], climb = (5 + h(k + 40) * 3) * DAY;
  const t0 = j < 0 ? FORA_START + k * 2 * DAY + (k ? h(k) * 0.6 * DAY : 0) : ANTES_T0 + j * 0.8 * DAY + h(k) * 0.5 * DAY;
  const need = P.min + P.visa + PASS.price + CARTA + JATO + AIRCO + NAVIO, target = Math.round(need * (1.04 + h(k + 80) * 0.18) / 1e5) * 1e5;
  const f = { id, k, pais, P, t0, climb, target, B: 7e5 + h(k + 120) * 5e5 };
  // 5/12/2026 19h30 UTC: os 12 da fila apressam a mudança (passaporte já pedido há 3 dias) e embarcam até 6/12 à noite, um atrás do outro
  if (j < 0) Object.assign(f, { o: { t0, climb }, rush: true, t0: RUSH - (2.6 + 0.02 * k) * DAY, climb: RUSH + (0.3 + 0.6 * k / 11) * DAY - (RUSH - (2.6 + 0.02 * k) * DAY) });
  return [id, f];   // B: fortuna de referência da subida (fixa: a agenda é a mesma em todo aparelho)
}));
export const isFora = id => FORA.has(id);
// tempo em que a subida passa por um valor (a subida é em escala de log: dobra a cada tanto, como juros compostos)
function tOf(f, base, w) { if (w <= base) return f.t0; const x = Math.log(w / base) / Math.log(f.target / base); let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (up(m) < x) lo = m; else hi = m; } return f.t0 + hi * f.climb; }
// os passos, com a hora de cada um (dependem da fortuna de partida)
export function steps(f) {
  const q = f.rush ? 0.3 : 1, at = w => tOf(f, f.B, w), pass = f.rush ? f.t0 + 0.2 * DAY : Math.max(f.t0 + 0.2 * DAY, at(PASS.price * 1.2)), jato = at((JATO + AIRCO) * 2.2), navio = Math.max(jato + 0.3 * DAY, at(NAVIO * 1.15));
  const carta = navio + (0.2 + h(f.k + 7) * 0.3) * q * DAY, cartaOk = carta + (0.3 + h(f.k + 9) * 0.4) * q * DAY, visto = Math.max(cartaOk + 0.1 * q * DAY, at(f.P.min + f.P.visa)), vistoOk = visto + (0.4 + h(f.k + 11) * 0.5) * q * DAY;
  const passOk = pass + PASS.days * DAY, go = Math.max(f.t0 + f.climb + 0.3 * q * DAY, vistoOk + 0.2 * q * DAY, passOk + 0.2 * q * DAY);
  return [
    { k: 'junta', at: f.t0, txt: `começou a juntar para morar ${em(f)}` },
    { k: 'pass', at: pass, txt: 'pediu o passaporte na Polícia Federal', val: -PASS.price },
    { k: 'jato', at: jato, txt: 'montou a empresa de táxi aéreo e comprou um jato executivo', val: -(JATO + AIRCO) },
    { k: 'passOk', at: passOk, txt: 'passaporte pronto' },
    { k: 'navio', at: navio, txt: 'encomendou um navio no estaleiro', val: -NAVIO },
    { k: 'carta', at: carta, txt: 'pediu a carta de recomendação ao prefeito', val: -CARTA },
    { k: 'cartaOk', at: cartaOk, txt: 'carta do prefeito assinada' },
    { k: 'visto', at: visto, txt: `pediu o visto no consulado ${de(f)}`, val: -f.P.visa },
    { k: 'vistoOk', at: vistoOk, txt: `visto ${de(f).replace(/^d/, 'p')} aprovado`.replace('pe ', 'para ').replace('po ', 'para o ').replace('pos ', 'para os ').replace('pa ', 'para a ') },
    { k: 'go', at: go, txt: `entregou todos os bens à Receita e embarcou para ${f.P.city}`, val: -f.target },
  ].sort((a, b) => a.at - b.at);
}
const goCache = new Map(), goOf = f => goCache.get(f.id) ?? goCache.set(f.id, steps(f).at(-1).at).get(f.id);
// fortuna de agora: base = a que ele teria sem a jornada. Juntando: sobe até o alvo. Embarcou: recomeça do zero lá fora
// e junta devagar lavando pratos e subindo de emprego (fica bem longe do topo, como quem embarca de verdade).
export function worthFora(n, t, base) {
  const f = FORA.get(n.id); if (!f || t < Math.min(f.t0, f.o?.t0 ?? f.t0)) return base;
  if (f.rush && t < RUSH && t < f.o.t0) return base;
  const go = goOf(f);
  const jv = (t0, climb) => { if (t < t0) return Math.max(1, base); const u = up((t - t0) / climb), b = Math.max(1e5, base); return b * (f.target / b) ** u * (1 + 0.015 * Math.sin(t / 36e5 * 0.9 + f.k) * (1 - u)); };   // em escala de log da fortuna de hoje até o alvo
  if (f.rush && t < RUSH) return Math.round(jv(f.o.t0, f.o.climb));   // antes da pressa: a agenda antiga
  if (t < go) { const v = f.rush ? ss((t - RUSH) / RUSH_BLEND) : 1; return Math.round(v >= 1 ? jv(f.t0, f.climb) : Math.exp(Math.log(jv(f.o.t0, f.o.climb)) * (1 - v) + Math.log(jv(f.t0, f.climb)) * v)); }
  return Math.round(usdAt(f, (t - go) / DAY) * USD);
}
// ---------- a vida lá fora: igual à de quem emigra de verdade (emigra.js e carreira.js) ----------
// lava pratos, vai para o mural de empregos, estuda (diplomas), sobe de motoboy a diretor, abre a própria empresa e depois
// compra marcas do país. Cada um tem o seu ritmo (sp) e o seu teto (cap, em dólar): uns sobem rápido, outros devagar.
const USD = FX0.USD;
const sp = f => 0.7 + h(f.k + 200) * 0.6, capOf = f => 8e5 * (1 + 12 * h(f.k + 210) ** 1.8);   // teto de US$ 0,8 a 10 mi, em meses
const JOB = ['garcom', 'entregador', 'cozinheiro', 'motorista'], JOBN = { garcom: 'garçom', entregador: 'entregador de bicicleta', cozinheiro: 'cozinheiro de linha', motorista: 'motorista de aplicativo' };
// dias (já no ritmo do bot) em que chega a cada cargo de CARGOS: motoboy ... diretor
const CARGO_D = [2, 3, 4.5, 6.5, 9, 12, 18], EMP_D = 20;
function usdAt(f, d) {
  const x = d * sp(f), cap = capOf(f), D = 50 + 70 * (1 - h(f.k + 220));   // dias para chegar perto do teto depois da empresa
  const K = [[0, 150], [1, 3000], [2, 9000], [6.5, 30000], [EMP_D, 120000], [EMP_D + D, cap]];
  let v;
  if (x >= K.at(-1)[0]) v = cap * (1 + 0.003 * (x - K.at(-1)[0]));   // depois do teto: segue crescendo devagar
  else { const i = K.findIndex(([a], i) => x >= a && x < K[i + 1][0]), [a, va] = K[i], [b, vb] = K[i + 1], u = (x - a) / (b - a); v = va * (vb / va) ** (i === K.length - 2 ? 1 - (1 - u) ** 2 : ss(u)); }
  const wob = 1 + 0.025 * Math.sin(d * 2.3 + f.k) + 0.012 * Math.sin(d * 9.1 + f.k * 3);   // altos e baixos do dia
  return Math.max(50, v * wob);
}
const NOMES = { delivery: ['Rapidinho', 'Leva Já', 'Entrega Brasil'], lojaonline: ['Casa Verde e Amarela', 'Achadinhos', 'Loja do Brasileiro'], salao: ['Studio Brasil', 'Bela Carioca', 'Salão da Gabi'], restaurante: ['Sabor de Casa', 'Feijão & Cia', 'Churrascaria Gaúcha'],
  academia: ['Fit Brasil', 'Academia Raiz', 'Força Total'], agencia: ['Agência Samba', 'Pulse Digital', 'Ideia Viva'], software: ['Nuvem Verde', 'Codex Lab', 'Pixel Tech'], consultoria: ['Ponte Consultoria', 'Rumo Certo', 'Prumo Consult'] };
// carreira para o perfil (mesmos campos de store.js profileOf: cargo, exp, diplomas e empresa)
export function career(f, t = Date.now()) {
  const go = goOf(f); if (t < go) return null;
  const d = (t - go) / DAY, x = d * sp(f), c = CARGO_D.filter(a => x >= a).length - 1;
  if (c < 0) return null;
  const nx = CARGO_D[c + 1], exp = Math.round(CARGOS[c].exp + (nx ? (CARGOS[c + 1].exp - CARGOS[c].exp) * Math.min(1, (x - CARGO_D[c]) / (nx - CARGO_D[c])) : Math.min(60, (x - CARGO_D[c]) * 20)));
  const dipl = [0, 1, 2, 4, 5, 6, 7][c], ks = Object.keys(NICHOS), nk = ks[Math.floor(h(f.k + 230) * ks.length)];
  const emp = x >= EMP_D ? { nome: NOMES[nk][Math.floor(h(f.k + 240) * 3)], k: nk, cli: 1 + Math.round((NICHOS[nk].por < 20 ? 2 + h(f.k + 260) * 6 : 20 + h(f.k + 260) * 110) * (1 - Math.exp(-(x - EMP_D) / 25))) } : null;   // clientes chegam devagar: dezenas (consultoria e agência: poucos contratos)
  return { cargo: c, exp, dipl, emp };
}
// acontecimentos da vida lá fora (aviso e perfil)
export function life(f) {
  const go = goOf(f), at = x => go + x / sp(f) * DAY, job = JOB[Math.floor(h(f.k + 250) * 4)], ks = Object.keys(NICHOS), nk = ks[Math.floor(h(f.k + 230) * ks.length)];
  return [
    { k: 'pratos', at: at(0.05), txt: `arrumou o primeiro emprego em ${f.P.city}: lavador de pratos` },
    { k: 'mural', at: at(0.55), txt: `saiu da cozinha e virou ${JOBN[job]}` },
    { k: 'cargo1', at: at(CARGO_D[1]), txt: 'passou na prova de idioma e virou aprendiz de escritório' },
    { k: 'cargo3', at: at(CARGO_D[3]), txt: 'pegou os diplomas de vendas e finanças e virou analista' },
    { k: 'cargo5', at: at(CARGO_D[5]), txt: 'foi promovido a gerente' },
    { k: 'diretor', at: at(CARGO_D[6]), txt: `chegou a diretor em ${f.P.city}` },
    { k: 'emp', at: at(EMP_D), txt: `abriu a própria empresa: ${NOMES[nk][Math.floor(h(f.k + 240) * 3)]} (${NICHOS[nk].name})` },
  ];
}
// situação para as telas: fase, progresso, passos já dados e por onde passou
export function status(n, t = Date.now()) {
  const f = FORA.get(n.id); if (!f || t < f.t0) return null;
  const st = steps(f), go = st.at(-1).at, done = st.filter(s => s.at <= t);
  return { f, pais: f.pais, P: f.P, go, gone: t >= go, done, next: st.find(s => s.at > t) || null, prog: Math.min(1, (t - f.t0) / (go - f.t0)), target: f.target,
    passou: t >= go ? [{ pais: 'br', ate: go }, { pais: f.pais, desde: go }] : null, carreira: career(f, t) };
}
// acontecimentos dos últimos ms (para o aviso na tela de quem está jogando)
export function recent(t, ms, nickOf) {
  const out = [];
  for (const f of FORA.values()) { if (t < f.t0) continue; const s = status(f, t); for (const e of [...s.done, ...(s.gone ? life(f).filter(e => e.at <= t) : [])]) if (t - e.at < ms) out.push({ ...e, nick: nickOf(f.id), P: f.P }); }
  return out.sort((a, b) => a.at - b.at);
}
