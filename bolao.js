// Bolão 21: a roleta (usada pelo jogo e pelo painel). O servidor já sorteou o ganhador (supabase/bolao.sql); aqui só se desenha e se gira
// até ele, igual em todas as telas: mesma ordem das fatias (ordem de entrada), mesma hora de começar (spin_at do servidor) e mesmo ângulo final.
export const SPIN_MS = 9000;
const COLORS = ['#f5c451', '#22c55e', '#3b82f6', '#ef4444', '#a855f7', '#14b8a6', '#f97316', '#ec4899', '#84cc16', '#06b6d4', '#eab308', '#6366f1'];
export const order = cotas => [...(cotas || [])].sort((a, b) => (a.at < b.at ? -1 : a.at > b.at ? 1 : a.user_id < b.user_id ? -1 : 1));
// ângulo final (graus, sentido horário) que põe o meio da fatia do ganhador embaixo do ponteiro (no alto), com um desvio fixo por bolão
export function finalAngle(n, wi, id) {
  const seg = 360 / Math.max(1, n), j = ((((Number(id) || 1) * 9301 + 49297) % 233280) / 233280 - 0.5) * seg * 0.6;
  return 360 * 8 - ((wi + 0.5) * seg + j);
}
const ease = x => 1 - (1 - x) ** 4;
export function angleAt(now, start, n, wi, id) { const k = Math.min(1, Math.max(0, (now - start) / SPIN_MS)); return finalAngle(n, wi, id) * ease(k); }
export const done = (now, start) => now >= start + SPIN_MS;
// desenha a roleta num <canvas>; rot em graus; hi = índice do ganhador (destaca quando a roleta para)
export function draw(cv, list, rot = 0, hi = -1) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), W = cv.clientWidth || 320; cv.width = W * dpr; cv.height = W * dpr;
  const c = cv.getContext('2d'), r = W / 2 - 6, n = Math.max(1, list.length), seg = (Math.PI * 2) / n;
  c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, W); c.save(); c.translate(W / 2, W / 2); c.rotate((rot * Math.PI) / 180);
  for (let i = 0; i < n; i++) {
    const a0 = -Math.PI / 2 + i * seg;
    c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, a0, a0 + seg); c.closePath();
    c.fillStyle = list.length ? COLORS[i % COLORS.length] : '#334155'; c.globalAlpha = hi >= 0 && i !== hi ? 0.35 : 1; c.fill(); c.globalAlpha = 1;
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1; c.stroke();
    if (list[i] && seg > 0.09) {
      c.save(); c.rotate(a0 + seg / 2); c.textAlign = 'right'; c.textBaseline = 'middle'; c.fillStyle = '#111';
      c.font = `700 ${Math.max(9, Math.min(15, seg * r * 0.45))}px system-ui, sans-serif`; c.fillText(String(list[i].name || '?').slice(0, 14), r - 10, 0); c.restore();
    }
  }
  c.restore();
  c.beginPath(); c.arc(W / 2, W / 2, r * 0.16, 0, Math.PI * 2); c.fillStyle = '#0b1220'; c.fill(); c.strokeStyle = '#f5c451'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#f5c451'; c.font = `800 ${Math.round(r * 0.11)}px system-ui, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('21', W / 2, W / 2);
  c.beginPath(); c.moveTo(W / 2 - 13, 2); c.lineTo(W / 2 + 13, 2); c.lineTo(W / 2, 30); c.closePath(); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#111'; c.lineWidth = 2; c.stroke();   // ponteiro
}
