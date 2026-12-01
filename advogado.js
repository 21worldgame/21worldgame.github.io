// Advogada da equipe (regras puras): lê o perfil do cliente, monta os casos com o tempo de processo de cada um,
// cobra R$ 100 milhões por ano de processo (12 meses do mundo) em parcelas mensais e manda o pedido para o painel (supabase/advogado.sql).
// O administrador resolve no painel: a ordem 'adv' (live.js) marca o caso como resolvido e libera a quarentena do consulado.
import * as EM from './emigra.js';

export const ANO = 100e6;                  // honorários de um ano de processo (12 meses do mundo): a duração da maioria dos processos
export const FEE = Math.round(ANO / 12);   // parcela de um mês (R$ 8,3 milhões)
export const MONTH_MIN = 5;                // um mês do mundo = 5 minutos de verdade
export const BASE = 9;                     // estudo da pasta e tramitação no fórum, em meses
export const PREVENTIVA = 3;               // pasta limpa: só a revisão preventiva
export const MAX_MONTHS = 24;
export const custo = meses => Math.round(meses * ANO / 12);
// parcela do k-ésimo mês (1 = a da procuração): as parcelas somam exatamente o custo total
export const parcela = (meses, k) => Math.round(k * custo(meses) / meses) - Math.round((k - 1) * custo(meses) / meses);

const day = at => new Date(at).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const money = v => `R$ ${Math.round(Math.abs(v)).toLocaleString('pt-BR')}`;

// casos do perfil: cada um com o que aconteceu, o que a petição pede ao juiz e quantos meses ficam no fórum
// row = linha do consulado (emigra.sql), ou null se o jogador nunca pediu passaporte, carta ou visto
export function casos(s, row = null, now = Date.now()) {
  const out = [];
  // quarentena fiscal do consulado: Pix, empréstimo, presente ou doação a outra pessoa nos últimos 30 dias nega o visto
  const fl = EM.flagged(s, now);
  if (fl.length) {
    const lista = fl.slice(0, 5).map(f => `${day(f.at)}: ${f.txt} (${money(f.val)})`).join('; ');
    out.push({ k: 'quarentena', t: 'Visto barrado pela quarentena fiscal do consulado',
      d: `O consulado barra o visto de quem passou dinheiro ou bens a outra pessoa nos últimos ${EM.QUARENTENA} dias. Encontrei ${fl.length === 1 ? '1 lançamento' : `${fl.length} lançamentos`}: ${lista}.`,
      pede: 'que o juiz reconheça a boa-fé das transferências e mande o consulado baixar a quarentena, liberando o pedido de visto.',
      meses: Math.min(4, 2 + fl.length) });
  }
  // dinheiro emprestado a amigos que ainda não voltou
  const lent = (s.lent || []).filter(p => (Number(p.bal) || 0) > 0);
  if (lent.length) out.push({ k: 'emprestado', t: 'Promissórias a receber',
    d: `Há ${lent.length === 1 ? '1 empréstimo' : `${lent.length} empréstimos`} em aberto: ${lent.slice(0, 5).map(p => `${p.nick || p.name}: ${money(p.bal)} (${p.left} parcelas)`).join('; ')}.`,
    pede: 'a execução das promissórias: que as parcelas sejam pagas em dia ou que o saldo seja acertado de uma vez.', meses: Math.min(3, 1 + lent.length) });
  // parcela atrasada (banco ou amigo): tomam a terra na segunda
  const late = (s.loans || []).filter(l => (l.missed || 0) > 0);
  if (late.length) out.push({ k: 'atraso', t: 'Parcela atrasada: risco de penhora',
    d: `${late.map(l => `${l.from ? `empréstimo de ${l.from}` : 'empréstimo do banco'}: saldo ${money(l.bal)}, ${l.missed} ${l.missed === 1 ? 'parcela atrasada' : 'parcelas atrasadas'}`).join('; ')}.`,
    pede: 'a suspensão da penhora e um acordo de parcelamento antes que tomem a sua terra.', meses: 2 });
  // pedidos do consulado negados
  for (const [k, nome] of [['carta', 'carta do prefeito'], ['visto', 'visto do consulado']]) if (row?.[k] === 'negada')
    out.push({ k, t: `${nome[0].toUpperCase() + nome.slice(1)} negada`, d: `A ${nome} foi negada${row.motivo ? `: ${row.motivo}` : ''}.`, pede: `a revisão da negativa da ${nome} e um novo julgamento do pedido.`, meses: 3 });
  return out;
}
// plano do processo: 9 meses de estudo e tramitação + os meses de cada caso (a maioria dá perto de 1 ano); pasta limpa = 3 meses
export function plano(s, row, now = Date.now()) {
  const cs = casos(s, row, now), meses = cs.length ? Math.min(MAX_MONTHS, BASE + cs.reduce((t, c) => t + c.meses, 0)) : PREVENTIVA;
  return { casos: cs, meses, custo: custo(meses), mensal: parcela(meses, 1), minutos: meses * MONTH_MIN };
}
export const ativo = s => !!s.staff?.advogado && !s.staff.advogado.fim;
export const restam = s => Math.max(0, s.staff?.advogado?.restam || 0);
// próxima parcela do contrato em andamento
export const proxima = s => { const a = s.staff?.advogado; return a && a.restam > 0 ? parcela(a.meses, (a.n ?? a.meses - a.restam) + 1) : 0; };
// contratar: a 1ª parcela é paga ao assinar a procuração; as outras no fechamento de cada mês
export function contratar(s, p) {
  if (ativo(s)) return 'a Dra. Helena já está cuidando do seu processo.';
  const v = parcela(p.meses, 1);
  if (s.money < v) return `dinheiro insuficiente: a primeira parcela é de ${money(v)}.`;
  s.money -= v;
  s.staff ??= {};
  s.staff.advogado = { at: Date.now(), mes: s.month || 0, meses: p.meses, custo: p.custo, n: 1, restam: p.meses - 1, pago: v, casos: p.casos.map(c => ({ k: c.k, t: c.t })) };
  return null;
}
// fechamento do mês: cobra a parcela do mês enquanto o processo corre; sem dinheiro, o processo fica parado (não cobra e não anda)
export function monthly(s) {
  const a = s.staff?.advogado; if (!a || a.fim || !(a.restam > 0)) return [];
  a.n ??= a.meses - a.restam; a.custo ??= custo(a.meses);   // contrato da v407 (100 mi por mês) passa para a tabela nova
  const v = parcela(a.meses, a.n + 1);
  if (s.money < v) { a.parado = true; return [{ txt: 'Dra. Helena Prado: processo parado no cartório, sem dinheiro para a parcela do mês', val: 0 }]; }
  s.money -= v; a.n++; a.restam = a.meses - a.n; a.pago = (a.pago || 0) + v; a.parado = false;
  return [{ txt: `Dra. Helena Prado: parcela ${a.n} de ${a.meses} dos honorários`, val: -v }];
}
// o administrador resolveu (ordem 'adv'): encerra o contrato, para de cobrar e libera a quarentena até agora
export function resolvido(s, ok, now = Date.now()) {
  const a = s.staff?.advogado; if (a) { a.fim = now; a.ok = !!ok; a.restam = 0; }
  if (ok) s.advOk = now;
}
// demitir: para de cobrar; o que já foi pago não volta
export const demitir = s => { if (s.staff?.advogado) delete s.staff.advogado; };
