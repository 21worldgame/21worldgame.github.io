/*! (c) 21 World. Todos os direitos reservados. Proibido copiar, redistribuir ou hospedar este código em outro endereço. */if(typeof document<"u"&&!/^(21worldgame\.github\.io|worldcity\.github\.io|localhost|127\.|\[::1\]|192\.168\.|10\.)/.test(location.hostname)&&location.protocol!=="file:")location.replace("https://21worldgame.github.io/"+location.hash);
import{PAISES as a}from"./paises.js";export const IMPORT=2,ccOf=o=>a[o?.exterior?.pais]?o.exterior.pais:"br",ccPeer=o=>a[o?.look?.pais]?o.look.pais:a[(o?.passou||[]).at(-1)?.pais]?o.passou.at(-1).pais:"br",nameOf=o=>o==="br"?"Brasil":a[o]?.[0]||o,duty=o=>Math.ceil(Math.max(0,o)*IMPORT),ask=(o,s,e,t,r)=>`\u{1F6C3} ALF\xC2NDEGA \u2014 ${nameOf(o)} \u2192 ${nameOf(s)}

Essa mercadoria cruza a fronteira. Passou do Brasil para o exterior (ou o contr\xE1rio), a Receita cobra imposto de importa\xE7\xE3o de ${IMPORT*100}% de quem recebe.

Valor da mercadoria: ${r(e)}
Imposto de importa\xE7\xE3o (${IMPORT*100}%): ${r(t)}
Voc\xEA paga no total: ${r(e+t)}

O imposto n\xE3o vai para o vendedor: some no cofre da Receita. Fechar mesmo assim?`;
