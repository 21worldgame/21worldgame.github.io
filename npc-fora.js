// Os 12 jogadores do mundo que vão morar fora (regras puras, iguais em todo aparelho: tudo sai do horário).
// Cada um, na vez dele, começa a juntar: o patrimônio sobe aos poucos (alguns dias) até cobrir o que o jogador de verdade
// também precisa (emigra.js): passaporte (3 dias para sair), jato, navio, carta do prefeito, taxa do visto e o patrimônio
// mínimo do país. Cada passo acontece quando a fortuna dele alcança o valor. Embarcou: entrega os bens e recomeça do zero lá fora.
import { COUNTRIES, PASS, CARTA, NAVIO } from './emigra.js';

export const FORA_START = Date.UTC(2026, 11, 3, 21, 0);   // 3/12/2026 18h de Brasília: o primeiro começa a juntar
const DAY = 864e5, JATO = 46e6, AIRCO = 14e6;               // jato executivo + a empresa de táxi aéreo que ele precisa ter
const h = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// preposição de cada país ("morar no Canadá", "consulado dos Emirados")
const EM_ = { pt: 'em', py: 'no', us: 'nos', ar: 'na', ca: 'no', es: 'na', jp: 'no', au: 'na', it: 'na', ch: 'na', ae: 'nos' }, DE = { em: 'de', no: 'do', nos: 'dos', na: 'da' };
const em = f => `${EM_[f.pais] || 'em'} ${f.P.name}`, de = f => `${DE[EM_[f.pais]] || 'de'} ${f.P.name}`;
const ss = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const up = x => (x <= 0 ? 0 : x >= 1 ? 1 : 0.75 * x + 0.25 * ss(x));   // ritmo da subida: quase constante (dobra a cada ~20 h), com partida e chegada suaves
// quem vai e para onde (os mais baratos primeiro; Dubai, o mais caro, por último). Nenhum deles está na escada do topo do ranking
// (rivals.js TOP3) e ficam fora dela de vez: a fortuna deles é só a da jornada, sem salto no dia em que começam a juntar.
const PLAN = [['n64', 'pt'], ['n75', 'py'], ['n87', 'us'], ['n170', 'pt'], ['n162', 'ar'], ['n67', 'ca'], ['n104', 'es'], ['n68', 'jp'], ['n107', 'au'], ['n4', 'it'], ['n61', 'ch'], ['n189', 'ae']];
export const FORA = new Map(PLAN.map(([id, pais], k) => {
  const P = COUNTRIES[pais], t0 = FORA_START + k * 2 * DAY + (k ? h(k) * 0.6 * DAY : 0), climb = (5 + h(k + 40) * 3) * DAY;
  const need = P.min + P.visa + PASS.price + CARTA + JATO + AIRCO + NAVIO, target = Math.round(need * (1.04 + h(k + 80) * 0.18) / 1e5) * 1e5;
  return [id, { id, k, pais, P, t0, climb, target, B: 7e5 + h(k + 120) * 5e5 }];   // B: fortuna de referência da subida (fixa: a agenda é a mesma em todo aparelho)
}));
export const isFora = id => FORA.has(id);
// tempo em que a subida passa por um valor (a subida é em escala de log: dobra a cada tanto, como juros compostos)
function tOf(f, base, w) { if (w <= base) return f.t0; const x = Math.log(w / base) / Math.log(f.target / base); let lo = 0, hi = 1; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (up(m) < x) lo = m; else hi = m; } return f.t0 + hi * f.climb; }
// os passos, com a hora de cada um (dependem da fortuna de partida)
export function steps(f) {
  const at = w => tOf(f, f.B, w), pass = Math.max(f.t0 + 0.2 * DAY, at(PASS.price * 1.2)), jato = at((JATO + AIRCO) * 2.2), navio = Math.max(jato + 0.3 * DAY, at(NAVIO * 1.15));
  const carta = navio + (0.2 + h(f.k + 7) * 0.3) * DAY, cartaOk = carta + (0.3 + h(f.k + 9) * 0.4) * DAY, visto = Math.max(cartaOk + 0.1 * DAY, at(f.P.min + f.P.visa)), vistoOk = visto + (0.4 + h(f.k + 11) * 0.5) * DAY;
  const passOk = pass + PASS.days * DAY, go = Math.max(f.t0 + f.climb + 0.3 * DAY, vistoOk + 0.2 * DAY, passOk + 0.2 * DAY);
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
  const f = FORA.get(n.id); if (!f || t < f.t0) return base;
  const go = goOf(f);
  if (t < go) { const u = up((t - f.t0) / f.climb); const b = Math.max(1e5, base); return Math.round(b * (f.target / b) ** u * (1 + 0.015 * Math.sin(t / 36e5 * 0.9 + f.k) * (1 - u))); }   // em escala de log da fortuna de hoje até o alvo
  const d = (t - go) / DAY;
  return Math.round(1500 + (180000 + h(f.k + 3) * 900000) * (1 - Math.exp(-d / 12)) * (1 + 0.04 * Math.sin(d * 2 + f.k)));
}
// situação para as telas: fase, progresso, passos já dados e por onde passou
export function status(n, t = Date.now()) {
  const f = FORA.get(n.id); if (!f || t < f.t0) return null;
  const st = steps(f), go = st.at(-1).at, done = st.filter(s => s.at <= t);
  return { f, pais: f.pais, P: f.P, go, gone: t >= go, done, next: st.find(s => s.at > t) || null, prog: Math.min(1, (t - f.t0) / (go - f.t0)), target: f.target,
    passou: t >= go ? [{ pais: 'br', ate: go }, { pais: f.pais, desde: go }] : null };
}
// acontecimentos dos últimos ms (para o aviso na tela de quem está jogando)
export function recent(t, ms, nickOf) {
  const out = [];
  for (const f of FORA.values()) { if (t < f.t0) continue; const s = status(f, t); for (const e of s.done) if (t - e.at < ms) out.push({ ...e, nick: nickOf(f.id), P: f.P }); }
  return out.sort((a, b) => a.at - b.at);
}
