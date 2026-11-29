// Ataques hackers (iguais para todos, regras puras): de 4 em 4 dias às 21h00 (Brasília), durante 2 h.
// Fica intercalado com as tempestades (tempestade.js, também de 4 em 4 dias): um evento a cada 2 dias, sempre avisado 24 h antes na TV 21.
// Alvo principal: bancos (todo banco sem equipe pronta é atacado). Provedores e supermercados: 40% de chance cada.
// Defesa: equipe de cibersegurança contratada no cartão da empresa (taxa + salário mensal, negocios.js CYBER). Fica pronta em 12 meses do mundo.
import * as W from './world.js';
import * as NG from './negocios.js';

const H = 36e5, D = 24 * H;
const GROUPS = ['Sombra Digital', 'Black Capivara', 'Fantasma do Cerrado', 'Os Sem Senha', 'Grupo Curupira', 'Lobo-Guará 404'];
// 1º ataque: 30/11 às 21h00 de Brasília (00:00 UTC de 01/12)
export const ATTACKS = Array.from({ length: 150 }, (_, k) => ({ id: `ciber-${k}`, name: GROUPS[k % GROUPS.length], start: Date.UTC(2026, 11, 1, 0, 0) + k * 4 * D, hours: 2 }));
export const TARGETS = ['banks', 'isps', 'markets'];
export const READY = 12, P_OTHER = 0.4, THEFT = 0.12, SUBS = 0.15, REP = 0.15;
const brlTxt = v => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;

// o ataque em que o mês m do mundo fecha; null fora de ataque
export function at(w, m) {
  for (const a of ATTACKS) {
    if (a.start > Date.now() + 2 * D) break;
    if (m > W.current(w, a.start) && m <= W.current(w, a.start + a.hours * H)) return a;
  }
  return null;
}
export const ready = (s, x) => !!x?.cyber && (s.month || 0) - x.cyber.at >= READY;
export const readyIn = (s, x) => (x?.cyber ? Math.max(0, READY - ((s.month || 0) - x.cyber.at)) : READY);
export const targets = s => TARGETS.flatMap(c => (s.biz?.[c] || []).filter(x => NG.LISTS[c]?.[x.brand]).map(x => [c, x]));

// fechamento do mês: cada empresa é decidida uma vez por ataque (x.hit = id do ataque)
export function month(s, w, rng = Math.random) {
  const a = at(w, s.month); if (!a) return null;
  const lines = [];
  for (const [c, x] of targets(s)) {
    if (x.hit === a.id) continue; x.hit = a.id;
    const C = NG.LISTS[c][x.brand];
    if (c !== 'banks' && rng() >= P_OTHER) continue;
    if (ready(s, x)) { lines.push({ txt: `${C.name}: sua equipe de cibersegurança bloqueou o ataque do ${a.name}. Nenhum dado vazou`, val: 0, safe: true }); continue; }
    if (c === 'banks') {
      const v = Math.round(Math.max(0, x.capital) * THEFT); x.capital -= v; x.hack = { at: s.month, f: 0.5 };
      lines.push({ txt: `${C.name}: hackers do ${a.name} invadiram o sistema e levaram ${brlTxt(v)} do caixa do banco. Clientes assustados: metade parou de pedir empréstimo e eles voltam aos poucos em 3 anos`, val: 0, hit: true, news: `teve ${brlTxt(v)} levados do caixa do ${C.name} por hackers` });
    } else if (c === 'isps') {
      const n = Math.round((x.subs || 0) * SUBS); x.subs -= n; x.hack = { at: s.month, f: 0.5 };
      lines.push({ txt: `${C.name}: hackers do ${a.name} vazaram os dados dos assinantes. ${n} cancelaram a internet e a procura por planos caiu pela metade (volta aos poucos em 3 anos)`, val: 0, hit: true, news: `teve os dados dos assinantes da ${C.name} vazados por hackers` });
    } else {
      x.rep = Math.max(0.3, (x.rep || 1) - REP);
      lines.push({ txt: `${C.name}: hackers do ${a.name} sequestraram o sistema dos caixas (ransomware). A loja ficou horas parada e parte dos clientes foi para a concorrência`, val: 0, hit: true, news: `teve o sistema do ${C.name} sequestrado por hackers` });
    }
  }
  return { lines, a };
}
// contratar e dispensar a equipe (o salário sai todo mês em negocios.js)
export function hire(s, c, id) {
  const x = NG.find(s, c, id); if (!x || !TARGETS.includes(c)) return 'empresa não encontrada.';
  if (x.cyber) return 'a equipe já está contratada.';
  const v = NG.cyberFee(c, x); if (s.money < v) return `dinheiro insuficiente: a contratação custa ${brlTxt(v)}.`;
  s.money -= v; x.cyber = { at: s.month || 0, fee: v }; return { value: v };
}
export function fire(s, c, id) { const x = NG.find(s, c, id); if (!x?.cyber) return 'não há equipe.'; delete x.cyber; return null; }

// ---------- TV 21: boletins (24 h antes até o fim) ----------
const IMG = 'assets/news/news-ciber.svg';
const ADVICE = 'Bancos sem equipe de cibersegurança pronta perdem 12% do dinheiro em caixa e metade dos pedidos de empréstimo; provedores e supermercados também estão na mira. A equipe se contrata no cartão de cada empresa (aba negócios) e leva 12 meses para ficar pronta.';
const TXT = [
  (a, when) => [`Polícia Federal alerta: grupo hacker ${a.name} prepara ataque aos bancos ${when}`, `A divisão de crimes cibernéticos interceptou conversas do grupo ${a.name} combinando um ataque coordenado contra bancos, provedores e supermercados do 21 World ${when}. ${ADVICE}`],
  (a, when) => [`Bancos em alerta: faltam 12 horas para o ataque do ${a.name}`, `Os bancos da cidade reforçaram senhas e servidores. Especialistas lembram que equipe contratada em cima da hora não dá tempo de se ambientar. Ataque previsto ${when}. ${ADVICE}`],
  (a, when) => [`Faltam 3 horas: ${a.name} já testa as defesas dos bancos`, `Tentativas de invasão começaram a aparecer nos registros dos bancos e provedores. O ataque principal é esperado ${when}. ${ADVICE}`],
  (a, when) => [`ÚLTIMA HORA: ataque do ${a.name} começa em 60 minutos`, `A Polícia Federal confirma: o ataque começa ${when}. Empresas sem equipe de cibersegurança pronta são as mais expostas.`],
  a => [`AO VIVO: ${a.name} ataca bancos e empresas do 21 World`, `O ataque começou. Sistemas de bancos estão fora do ar e há relatos de vazamento de dados de assinantes de internet e de caixas de supermercado sequestrados. Quem tem equipe de cibersegurança pronta segue operando.`],
  a => [`Fim do ataque do ${a.name}: cidade conta os prejuízos`, `O ataque terminou. Os bancos atingidos perderam parte do caixa e os clientes vão demorar a voltar. A Polícia Federal pede que as empresas mantenham a equipe de cibersegurança: o grupo costuma voltar.`],
];
const OFFS = [-24, -12, -3, -1, 0, 2];
const BRT = t => new Date(t - 3 * H).getUTCHours();
export function news(w, now = Date.now()) {
  const out = [];
  for (const a of ATTACKS) {
    if (a.start - 24 * H > now) break;
    const when = `às ${String(BRT(a.start)).padStart(2, '0')}h00 de ${W.dateLabel(W.current(w, a.start))}`;
    OFFS.forEach((o, i) => {
      const t = a.start + o * H; if (t > now || now - t > 2 * D) return;
      const [title, lead] = TXT[i](a, when);
      out.push({ id: `${a.id}-${i}`, kind: 'alerta', img: IMG, title, lead, at: t, ed: true, real: false, storm: true });
    });
  }
  return out;
}
// aviso no topo da aba negócios e da página inicial: ataque nas próximas 24 h ou acontecendo
export function soon(now = Date.now()) {
  for (const a of ATTACKS) { const end = a.start + a.hours * H; if (now >= a.start - 24 * H && now < end) return { a, live: now >= a.start, end }; if (a.start > now + D) break; }
  return null;
}
