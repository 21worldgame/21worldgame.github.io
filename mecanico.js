// Mecânico da equipe (staff.js): salário mensal pelo patrimônio e, todo mês, tenta consertar as máquinas, tratores e carros
// quebrados (logic.js: c.broken) sem cobrar peça. Nem todo conserto dá certo: quando não dá, avisa; depois de 3 tentativas
// numa mesma máquina desiste e indica trocar (vender a sucata e comprar outra). O conserto pago na oficina continua valendo.
import { CARS } from './logic.js';

export const MAX_FIX = 6, TRIES = 3;
export const salary = worth => Math.max(4000, Math.min(250000, Math.round((worth || 0) * 0.0006 / 100) * 100));   // 0,06% do patrimônio por mês
export const active = s => !!s.staff?.mecanico;
export function hire(s, worth) {
  if (active(s)) return 'o mecânico já está na sua equipe.';
  const v = salary(worth); if (s.money < v) return `dinheiro insuficiente: o primeiro mês custa ${v.toLocaleString('pt-BR')} reais.`;
  s.money -= v; (s.staff ??= {}).mecanico = { since: s.month || 0, paid: v }; return { value: v };
}
export const fire = s => { if (s.staff) delete s.staff.mecanico; };
// chance de dar certo: máquina muito desvalorizada (peça difícil de achar) e quem já falhou antes têm menos chance
export const chance = c => { const P = CARS[c.model]?.price || 1, old = c.value / P; return Math.max(0.25, (old < 0.1 ? 0.5 : old < 0.3 ? 0.65 : 0.78) - (c.broken?.fails || 0) * 0.1); };
const NAME = 'Tonhão da Oficina';
// fechamento do mês: paga o salário e tenta os consertos; devolve as linhas do livro-caixa (say = aviso na tela)
export function monthly(s, worth, rng = Math.random) {
  if (!active(s)) return [];
  const out = [], v = salary(worth);
  if (s.money < v) { fire(s); return [{ txt: `mecânico ${NAME} foi embora: faltou dinheiro para o salário`, val: 0, say: true }]; }
  s.money -= v; out.push({ txt: `mecânico ${NAME}: salário do mês`, val: -v });
  const broken = (s.cars || []).filter(c => c.broken && !c.broken.condemned && !c.lentTo).sort((a, b) => b.value - a.value).slice(0, MAX_FIX);
  let ok = 0, no = 0;
  for (const c of broken) {
    const n = CARS[c.model]?.name || 'máquina', part = c.broken.part;
    if (rng() < chance(c)) { delete c.broken; ok++; out.push({ txt: `mecânico ${NAME}: consertou ${part} do ${n}, de volta ao trabalho`, val: 0 }); continue; }
    c.broken.fails = (c.broken.fails || 0) + 1; no++;
    if (c.broken.fails >= TRIES) { c.broken.condemned = true; out.push({ txt: `mecânico ${NAME}: ${n} não tem mais conserto (${part}). Melhor vender a sucata e trocar por um novo`, val: 0, say: true }); }
    else out.push({ txt: `mecânico ${NAME}: tentou consertar ${part} do ${n} e não deu. ${c.broken.fails === TRIES - 1 ? 'Tenta mais uma vez no mês que vem; se não der, indica trocar a máquina' : 'Tenta de novo no mês que vem'}`, val: 0 });
  }
  if (ok || no) out.push({ txt: `mecânico ${NAME}: ${ok} ${ok === 1 ? 'máquina consertada' : 'máquinas consertadas'}${no ? `, ${no} sem conserto este mês` : ''}`, val: 0, say: true, sum: true });
  return out;
}
