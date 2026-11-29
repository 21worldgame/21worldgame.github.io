// Regras ajustáveis pelo painel admin (game_config.data.tuning). O jogo lê na abertura e quando o admin salva.
// Cada valor tem limite: um número absurdo vindo do banco nunca quebra o jogo.
export const DEFAULTS = {
  npcBoost: 3,        // força final dos concorrentes do mundo (x)
  npcRampDays: 30,    // dias reais para os concorrentes chegarem à força final
  hunt: true,         // os maiores concorrentes perseguem o líder do ranking
  huntLead: 1.02,     // quanto o 1º perseguidor fica acima do líder (1,02 = 2%)
  near: true,         // sempre 3 concorrentes logo acima de quem está subindo
  incomeTax: 0.05,    // imposto de renda sobre o lucro do mês, igual para todos
  incomeMin: 300000,  // a partir de qual patrimônio paga imposto de renda
  landPremium: 1,     // ágio sobre a tabela (a tabela já é o preço de mercado de 2026)
  landOffers: 24,     // quantos lotes de terra à venda por mês
  bizMult: 1,         // resultado mensal das empresas e usinas (receita)
};
const LIMITS = {
  npcBoost: [1, 10], npcRampDays: [1, 365], huntLead: [0.8, 1.5], incomeTax: [0, 0.5], incomeMin: [0, 1e9],
  landPremium: [0.5, 4], landOffers: [5, 60], bizMult: [0.2, 3],
};
export const T = { ...DEFAULTS };
export function applyTune(d) {
  const src = d && typeof d === 'object' ? d : {};
  for (const [k, def] of Object.entries(DEFAULTS)) {
    const v = src[k];
    if (typeof def === 'boolean') T[k] = v == null ? def : !!v;
    else { const n = Number(v), [lo, hi] = LIMITS[k]; T[k] = Number.isFinite(n) && v !== '' && v != null ? Math.min(hi, Math.max(lo, n)) : def; }
  }
  T.landOffers = Math.round(T.landOffers);
  return T;
}

// ---------- reivindicações dos funcionários (game_config.data.labor; o admin lança pelo painel > dossiê) ----------
// Os funcionários de um tipo de empresa pedem uma fatia do que ela fatura (share). Cada dono decide no jogo:
// dar o aumento (a empresa passa a render share a menos) ou recusar (quit dos funcionários pedem as contas: rende quit a menos).
// Sem resposta até o prazo (until), eles pedem as contas. Encerrada pelo admin, some e a empresa volta a render o normal.
export const LABOR_CATS = { banks: 'bancos', isps: 'provedores de internet', markets: 'supermercados', usinas: 'usinas' };
export const LABOR = [];
export function applyLabor(list) {
  LABOR.length = 0;
  for (const e of Array.isArray(list) ? list : []) {
    const share = Number(e?.share), quit = Number(e?.quit), until = Number(e?.until);
    if (!e?.id || !e?.cat || !(share > 0 && share < 0.9) || !(quit > 0 && quit < 0.95) || !Number.isFinite(until)) continue;
    LABOR.push({ id: String(e.id).slice(0, 40), cat: String(e.cat), share, quit, until, at: Number(e.at) || 0, title: String(e.title || '').slice(0, 200) });
  }
  return LABOR;
}

// ---------- economia dos bancos e provedores (game_config.data.econ e .market) ----------
// from: hora em que as regras valem (o aviso sai antes no jornal). market: quantos bancos e provedores existem no jogo
// (o servidor conta a cada 10 min: supabase/mercado.sql). selic: multiplica o juro dos empréstimos novos (0,5 a 1,6).
export const ECON = { from: Infinity, banks: 1, isps: 1, selic: 1 };
export function applyEcon(e, m) {
  const n = (v, lo, hi, d) => (Number.isFinite(Number(v)) && v != null && v !== '' ? Math.min(hi, Math.max(lo, Number(v))) : d);
  ECON.from = n(e?.from, 0, 1e15, Infinity); ECON.selic = n(Date.now() >= n(e?.selic_at, 0, 1e15, Infinity) ? e?.selic_next : e?.selic, 0.5, 1.6, 1);   // selic_next vale a partir de selic_at (o Copom avisa 1 h antes)
  ECON.banks = Math.round(n(m?.banks, 1, 1e4, 1)); ECON.isps = Math.round(n(m?.isps, 1, 1e4, 1));
  return ECON;
}
