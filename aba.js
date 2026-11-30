// Uma aba só: o jogo aberto por último vale; as outras abas/janelas do mesmo aparelho (e o app instalado) encerram a sessão,
// param de gravar e avisam o jogador. Basso 30/11: duas abas abertas; a velha gravou por cima e desfez R$ 33 mi de devolução.
// Usa o evento 'storage' do localStorage (todo navegador, celular incluído): dispara nas OUTRAS abas quando esta grava a chave.
import { G } from './store.js';
import { reloadNow } from './reload.js';
const KEY = '21world.aba', ME = Math.random().toString(36).slice(2) + Date.now().toString(36);
const claim = () => { try { localStorage.setItem(KEY, JSON.stringify({ id: ME, at: Date.now() })); } catch {} };
function encerra() {
  if (G.frozen) return;
  G.frozen = true;   // store.save, Auth.push e as ordens do administrador param nesta aba
  // <dialog> modal: fica por cima de qualquer outra janela modal aberta (login, loja...)
  const d = document.createElement('dialog'); d.className = 'aba-off'; d.addEventListener('cancel', e => e.preventDefault());   // Esc não fecha
  d.innerHTML = '<div class="aba-off__box"><b>🔒 O 21 World foi aberto em outra aba</b><p>Para proteger o seu progresso, o jogo fica aberto em um lugar só. A sessão desta aba foi encerrada e nada mais é gravado aqui.</p><button class="btn btn--gold" type="button">jogar nesta aba</button></div>';
  d.querySelector('button').onclick = () => { claim(); reloadNow(); };   // assume aqui: a outra aba é encerrada
  document.body.append(d); d.showModal();
}
addEventListener('storage', e => { if (e.key === KEY && e.newValue && JSON.parse(e.newValue).id !== ME) encerra(); });
claim();
