// Recarga com trava contra loop: se a página recarregou 3 vezes em 3 minutos, não recarrega de novo sozinha;
// mostra um aviso com botão (o jogador decide). Buu 29/11: a página voltava a abrir a cada poucos minutos.
const KEY = '21world.reloads', MAX = 3, WINDOW = 180000;
const recent = () => { try { return (JSON.parse(localStorage.getItem(KEY) || '[]') || []).filter(t => Date.now() - t < WINDOW); } catch { return []; } };
export const looping = () => recent().length >= MAX;
export function reload(why = '') {
  if (looping()) { stuck(why); return false; }
  try { localStorage.setItem(KEY, JSON.stringify([...recent(), Date.now()])); } catch {}
  location.reload();
  return true;
}
// o jogador apertou o botão: vale sempre (e zera a contagem)
export function reloadNow() { try { localStorage.removeItem(KEY); } catch {} location.reload(); }
function stuck(why) {
  if (document.getElementById('reload-stuck')) return;
  const d = document.createElement('div');
  d.id = 'reload-stuck'; d.className = 'upd'; d.setAttribute('role', 'status');
  d.innerHTML = `<span aria-hidden="true">⚠️</span><span><strong>O jogo pediu para recarregar várias vezes seguidas.</strong> <small>${why ? why.replace(/[<>&]/g, '') + ' · ' : ''}Seu progresso está salvo. Recarregue quando quiser.</small></span><button class="upd__go" type="button">recarregar</button>`;
  d.querySelector('button').onclick = reloadNow;
  ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append(d);
}
