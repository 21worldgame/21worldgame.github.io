// Service worker do 21 World (v370): o jogo abre do aparelho, sem baixar nada de novo a cada visita.
// Cada versão é guardada inteira (files.json: arquivo -> impressão digital do conteúdo). Ao sair versão nova, ele baixa
// SÓ os arquivos que mudaram (os iguais vêm da versão anterior guardada) e espera: a página troca de versão na hora certa
// (game.js: ao voltar para o jogo ou parado), nunca no meio da partida. Nada de versões misturadas: a página e todos os
// arquivos dela saem da mesma versão guardada.
// Nunca guarda chamadas do servidor (login, saves), version.json nem o mapa: essas sempre vão para a rede.
const VERSION = '21world-v388';
const NEVER = /version\.json|files\.json|\/realtime\/|\/storage\/|arcgisonline|tile|nostr|relay|\/rest\/|\/auth\//;
const LIBS = /cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com/;
const scope = p => new URL(p, self.registration.scope).href;

async function precache() {
  const man = await (await fetch(`files.json?v=${VERSION}`, { cache: 'no-store' })).json();
  const cache = await caches.open(VERSION);
  const olds = await Promise.all((await caches.keys()).filter(k => k !== VERSION && k.startsWith('21world-')).map(k => caches.open(k)));
  await Promise.all(Object.entries(man.files).map(async ([path, h]) => {
    const url = scope(path);
    for (const c of olds) { const r = await c.match(url); if (r && r.headers.get('x-21h') === h) return cache.put(url, r); }   // não mudou: reaproveita
    const r = await fetch(`${path}?h=${h}`, { cache: 'reload' });   // endereço novo por conteúdo: o CDN não entrega cópia velha
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    const headers = new Headers({ 'content-type': r.headers.get('content-type') || '', 'x-21h': h });
    await cache.put(url, new Response(await r.blob(), { headers }));
  }));
  const idx = await cache.match(scope('index.html')); if (idx) await cache.put(scope('./'), idx);
}
self.addEventListener('install', e => { e.waitUntil(precache()); });   // sem skipWaiting: a página manda trocar (mensagem 'skip')
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION && k.startsWith('21world-')).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || NEVER.test(req.url)) return;
  const url = new URL(req.url);
  if (url.origin === location.origin) {
    if (req.cache === 'reload' || req.cache === 'no-store' || (url.search && req.mode !== 'navigate')) return;   // conferência de versão e arquivos com ?: rede
    e.respondWith((async () => {
      const c = await caches.open(VERSION);
      const hit = await c.match(req.mode === 'navigate' && url.pathname.endsWith('/') ? `${url.origin}${url.pathname}index.html` : req, { ignoreSearch: req.mode === 'navigate' });
      if (hit) return hit;
      try { const r = await fetch(req); if (r.ok && req.mode !== 'navigate' && /\.(webp|png|jpe?g|svg|gif|mp3|ogg|woff2?)$/i.test(url.pathname)) c.put(req, r.clone()); return r; }   // fotos e sons: guarda ao usar
      catch { return (await c.match(scope('index.html'))) || Response.error(); }
    })());
  } else if (LIBS.test(req.url)) {
    // bibliotecas com versão fixa e fontes: guarda de vez (numa gaveta que não muda a cada versão)
    e.respondWith(caches.open('libs-1').then(async c => (await c.match(req)) || fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; })));
  }
});
