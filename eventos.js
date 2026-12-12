// Eventos ao vivo da TV 21 (regras puras): três por dia, no horário de Brasília, iguais para todos.
// Quem fica NEED minutos com o jogo aberto durante o evento recebe o prêmio direto na conta (eventos-ui.js), sem o administrador.
// Aviso com antecedência: faixa no alto a partir de AVISO antes, alertas com 1 h, 15 min e na largada.
export const SLOTS = [12, 19, 22];                  // 12h, 19h e 22h de Brasília
export const DUR = 30 * 60e3, NEED = 5 * 60e3, AVISO = 3 * 36e5;
export const ALERTAS = [[36e5, '1h'], [15 * 60e3, '15m'], [0, 'go']];
const BRT = 3 * 36e5, DAY = 864e5;
export const TYPES = [
  { k: 'premio', icon: '💰', name: 'Chuva de Prêmios', what: 'dinheiro direto no caixa' },
  { k: 'fichas', icon: '🎰', name: 'Hora das Fichas', what: 'fichas para o salão de jogos' },
  { k: 'xp', icon: '⭐', name: 'Hora da Experiência', what: 'experiência para subir de nível' },
];
// evento valendo agora ou o próximo (t = hora do servidor)
export function at(t) {
  const d = Math.floor((t - BRT) / DAY);
  for (let dd = d; dd <= d + 1; dd++) for (const [i, h] of SLOTS.entries()) {
    const start = dd * DAY + h * 36e5 + BRT, end = start + DUR;
    if (t < end) return { id: `${dd}-${i}`, start, end, live: t >= start, h, type: TYPES[(dd * SLOTS.length + i) % TYPES.length] };
  }
  return null;
}
// prêmio cresce com o nível, com teto (fica dentro da folga do servidor, teto-dinheiro.sql)
export function prize(type, level = 1) {
  const n = Math.max(1, Number(level) || 1);
  if (type.k === 'premio') return { money: Math.min(2e6, Math.round(25000 * n ** 1.4 / 1000) * 1000) };
  if (type.k === 'fichas') return { chips: Math.min(1500, 100 + 20 * n) };
  return { xp: Math.min(20000, 150 * n) };
}
export const prizeTxt = (p, brl) => (p.money ? brl(p.money) : p.chips ? `${p.chips.toLocaleString('pt-BR')} fichas` : `${p.xp.toLocaleString('pt-BR')} XP`);
export const hora = h => `${h}h`;
