// Expediente da carreira lá fora (aba estudar): cada cargo tem o seu trabalho de verdade, além do salário do fechamento do mês.
// motoboy: entregas no mapa da cidade (pega no restaurante, leva até a casa antes do tempo acabar; quanto mais rápido, maior a gorjeta)
// escritório: tarefas com cronômetro, cada cargo com as suas (arquivar, conferir nota, planilha, montar a equipe, decisões de gerente e de diretor)
export const TAREFAS = 10, BONUS = 8, SEG = 12;   // tarefas por mês do mundo; 8 certas = funcionário do mês; segundos por tarefa de escritório
export const pagaTarefa = sal => Math.max(1, Math.round(sal * 0.1));   // 10 tarefas certas = um salário a mais no mês
export const bonusMes = sal => Math.round(sal * 0.5);
export const gorjeta = (base, sobra) => Math.round(base * 0.5 * Math.max(0, Math.min(1, sobra)));   // sobra: fração do tempo que sobrou

export function mes(c, m) { if (c.exped?.m !== m) c.exped = { m, n: 0, ok: 0 }; return c.exped; }

const pick = (a, r) => a[Math.floor(r() * a.length)];
const shuf = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const q = (t, ops, ok, r) => { const certa = ops[ok], o = shuf([...new Set(ops)], r); return { t, ops: o, ok: o.indexOf(certa) }; };   // opção repetida some
const money = v => `$ ${v.toLocaleString('pt-BR')}`;
const NOMES = ['Almeida', 'Becker', 'Costa', 'Dubois', 'Engel', 'Fischer', 'Garcia', 'Huber', 'Ivanov', 'Jensen', 'Keller', 'Lopez', 'Müller', 'Novak', 'Olsen', 'Petit', 'Rossi', 'Schmid', 'Tanaka', 'Weber', 'Yilmaz', 'Zimmer'];
const PASTAS = [['A–F', 'ABCDEF'], ['G–L', 'GHIJKL'], ['M–R', 'MNOPQR'], ['S–Z', 'STUVWXYZ']];

// ---------- tarefas de escritório: uma geradora por cargo (r = sorteio) ----------
const GERA = {
  aprendiz: [
    r => { const n = pick(NOMES, r), doc = pick(['Contrato', 'Recibo', 'Ficha', 'Proposta', 'Nota'], r);
      return q(`🗂️ Arquive: "${doc} — ${n}"`, PASTAS.map(p => `pasta ${p[0]}`), PASTAS.findIndex(p => p[1].includes(n[0])), r); },
    r => { const sala = 1 + Math.floor(r() * 4), andar = 2 + Math.floor(r() * 5);
      return q(`☕ O diretor pediu café na sala ${andar}0${sala}. Para que andar você leva?`, [`${andar}º andar`, `${andar + 1}º andar`, `${andar - 1}º andar`, `${sala}º andar`], 0, r); },
    r => { const d = 1 + Math.floor(r() * 27), m = 1 + Math.floor(r() * 12), hoje = 1 + Math.floor(r() * 27), mh = m + (r() < 0.5 ? -1 : 0) || 1, venc = mh > m || (mh === m && hoje > d);
      return q(`📅 Hoje é ${hoje}/${mh}. O documento vence em ${d}/${m}. Ele está…`, ['vencido', 'válido'], venc ? 0 : 1, r); },
  ],
  assistente: [
    r => { const v = 100 * (5 + Math.floor(r() * 90)), troca = r() < 0.5, n = troca ? Number(String(v).replace(/^(\d)(\d)/, '$2$1')) : v, erra = n !== v;
      return q(`🧾 Pedido de compra ${money(v)}. A nota fiscal veio de ${money(n)}. Confere?`, ['confere, pode pagar', 'não confere, devolver'], erra ? 1 : 0, r); },
    r => { const h = 8 + Math.floor(r() * 7), dur = pick([30, 60, 90, 120], r), fim = h * 60 + dur, txt = m => `${Math.floor(m / 60)}h${m % 60 ? String(m % 60).padStart(2, '0') : ''}`;
      return q(`📆 Reunião às ${h}h, dura ${dur} min. Qual o primeiro horário livre depois dela?`, [txt(fim), txt(fim + 30), txt(fim - 30), txt(h * 60 + 60 === fim ? fim + 60 : h * 60 + 60)], 0, r); },
    r => { const it = 2 + Math.floor(r() * 6), pr = 5 * (2 + Math.floor(r() * 18)), t = it * pr;
      return q(`📦 ${it} caixas de papel a ${money(pr)} cada. Total do pedido?`, [money(t), money(t + pr), money(t - pr), money(t + 10)], 0, r); },
  ],
  analista: [
    r => { const a = 20 * (3 + Math.floor(r() * 12)), p = pick([10, 20, 25, 50], r) * (r() < 0.3 ? -1 : 1), b = a + a * p / 100;
      return q(`📈 Vendas: ${a} em março, ${b} em abril. Quanto variou?`, [`${p > 0 ? '+' : ''}${p}%`, `${p > 0 ? '+' : ''}${p * 2}%`, `${-p > 0 ? '+' : ''}${-p}%`, `${p > 0 ? '+' : ''}${String(p / 2).replace('.', ',')}%`], 0, r); },
    r => { const rec = 1000 * (10 + Math.floor(r() * 40)), m = pick([10, 20, 25, 30, 40], r), cus = rec * (100 - m) / 100;
      return q(`💹 Receita ${money(rec)}, custos ${money(cus)}. Qual a margem de lucro?`, [`${m}%`, `${100 - m}%`, `${m + 10}%`, `${Math.max(5, m - 5)}%`], 0, r); },
    r => { const v = [3, 5, 7, 9, 11].map(x => x * (1 + Math.floor(r() * 9))), med = v.reduce((a, b) => a + b) / 5;
      return q(`🧮 Planilha: ${v.join(', ')}. Qual a média?`, [String(med).replace('.', ','), String(med + 2).replace('.', ','), String(Math.max(...v)), String(med - 1).replace('.', ',')], 0, r); },
  ],
  supervisor: [
    r => { const eq = shuf([['Ana', '💻', 'sistema'], ['Bruno', '📞', 'cliente'], ['Chen', '📊', 'planilha'], ['Dani', '🚚', 'entrega']], r), alvo = pick(eq, r);
      const t = { sistema: 'o sistema caiu', cliente: 'um cliente bravo ligou', planilha: 'o relatório está com conta errada', entrega: 'a carga atrasou' }[alvo[2]];
      return q(`🧭 ${t[0].toUpperCase() + t.slice(1)}. Quem você manda resolver?`, eq.map(e => `${e[1]} ${e[0]} (${e[2]})`), eq.indexOf(alvo), r); },
    r => { const metas = 50 * (4 + Math.floor(r() * 8)), pess = pick([2, 5, 10], r);
      return q(`🎯 A meta do mês é ${metas} vendas e a equipe tem ${pess} pessoas. Quanto cada um precisa vender?`, [metas / pess, metas / pess + 10, metas, metas / pess - 5].map(String), 0, r); },
    r => q(...pick([
      ['😤 Dois da equipe brigaram na frente do cliente. O que você faz?', ['conversa com os dois em particular, depois', 'grita com os dois ali mesmo', 'finge que não viu', 'demite os dois na hora'], 0],
      ['🤒 Um funcionário está doente e quer trabalhar assim mesmo.', ['manda para casa descansar', 'deixa trabalhar', 'desconta o dia', 'pede atestado na hora'], 0],
      ['🏆 A equipe bateu a meta.', ['reconhece em público e agradece', 'aumenta a meta no mesmo dia', 'não fala nada', 'leva o mérito sozinho'], 0],
      ['🐢 O mais novo da equipe está atrasando as entregas.', ['senta com ele e treina', 'demite', 'passa o trabalho dele para os outros', 'reclama com o RH'], 0],
    ], r), r),
  ],
  gerente: [
    r => q(...pick([
      ['📉 As vendas caíram 20% no trimestre. Primeiro passo?', ['descobrir o motivo com os números e os clientes', 'demitir metade da equipe', 'baixar todos os preços', 'esperar melhorar'], 0],
      ['💸 Sobrou verba no fim do ano.', ['investe no que mais traz resultado', 'gasta tudo para não perder', 'festa para a diretoria', 'devolve sem olhar'], 0],
      ['🧑‍💼 Seu melhor vendedor recebeu proposta da concorrência.', ['conversa e vê o que dá para melhorar', 'deixa ir, ninguém é insubstituível', 'ameaça processar', 'conta para a equipe toda'], 0],
      ['⭐ Um cliente postou uma reclamação que viralizou.', ['responde rápido, pede desculpas e resolve', 'apaga o comentário', 'processa o cliente', 'ignora, logo passa'], 0],
      ['🧾 O fornecedor oferece desconto se você pagar por fora, sem nota.', ['recusa: tudo com nota', 'aceita, ninguém vai saber', 'aceita só dessa vez', 'pede um desconto maior'], 0],
      ['🏖️ Três pessoas pediram férias no mês mais movimentado.', ['negocia as datas com cada um', 'nega todas', 'aprova todas', 'sorteia'], 0],
    ], r), r),
    r => { const cli = 100 * (2 + Math.floor(r() * 8)), t = pick([2, 5, 10], r), saem = cli * t / 100;
      return q(`👥 A empresa tem ${cli} clientes e ${t}% cancelam por mês. Quantos clientes novos precisa só para não cair?`, [saem, saem * 2, t, cli / 10 === saem ? saem + 5 : cli / 10].map(String), 0, r); },
  ],
  diretor: [
    r => q(...pick([
      ['🌍 Expandir para outro país agora?', ['primeiro um teste pequeno numa cidade', 'abrir 10 lojas de uma vez', 'nunca, é arriscado', 'copiar o concorrente'], 0],
      ['🏦 O banco oferece um empréstimo enorme a juros altos.', ['só se o retorno pagar os juros com folga', 'pega tudo, dinheiro é dinheiro', 'pega e distribui aos sócios', 'pega para cobrir o prejuízo'], 0],
      ['🤝 Um concorrente menor quer ser vendido para você.', ['analisa os números e a dívida antes', 'compra hoje, sem olhar', 'recusa sem conversar', 'conta para a imprensa'], 0],
      ['⚠️ Um produto seu tem defeito que pode machucar alguém.', ['recall imediato e aviso público', 'esconde e corrige no próximo lote', 'culpa o fornecedor', 'espera alguém reclamar'], 0],
      ['🤖 Dá para automatizar 30% do trabalho.', ['automatiza e treina a equipe para novas funções', 'demite todos de uma vez', 'não muda nada', 'automatiza sem avisar ninguém'], 0],
      ['📊 O conselho quer lucro maior neste trimestre cortando a qualidade.', ['defende a qualidade e mostra o plano de longo prazo', 'corta a qualidade', 'pede demissão', 'maquia o balanço'], 0],
    ], r), r),
    r => { const inv = 1e5 * (1 + Math.floor(r() * 9)), ret = pick([10, 20, 25, 50], r), anos = 100 / ret;
      return q(`💼 Investimento de ${money(inv)} que devolve ${money(inv * ret / 100)} por ano. Em quantos anos se paga?`, [anos, anos * 2, anos + 1, Math.max(1, anos - 1)].map(x => `${String(x).replace('.', ',')} anos`), 0, r); },
  ],
};
export function tarefa(k, r = Math.random) { const g = GERA[k]; return g ? pick(g, r)(r) : null; }

// ---------- motoboy: mapa da cidade ----------
// grade com quarteirões (prédios nas casas ímpares), obras 🚧 que fecham a rua e semáforos 🚦 que seguram 1,5 s
export const MAPA = { W: 9, H: 7, SINAL: 1.5 };
const PREDIOS = ['🏢', '🏬', '🏪', '🏦', '🏨', '🌳', '🏛️', '⛪'], COMIDA = ['🍔', '🍕', '🍣', '🥡', '🌮', '🥐', '🍜'];
const key = (x, y) => `${x},${y}`;
export const rua = (x, y) => !(x % 2 && y % 2);
export function dist(m, a, b) {   // menor caminho (passos) desviando de prédio e obra; -1 se não dá
  const seen = new Set([key(...a)]), fila = [[...a, 0]];
  while (fila.length) { const [x, y, d] = fila.shift(); if (x === b[0] && y === b[1]) return d;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (nx < 0 || ny < 0 || nx >= MAPA.W || ny >= MAPA.H || seen.has(k) || !livre(m, nx, ny)) continue; seen.add(k); fila.push([nx, ny, d + 1]); } }
  return -1;
}
export const livre = (m, x, y) => x >= 0 && y >= 0 && x < MAPA.W && y < MAPA.H && rua(x, y) && m.cel[key(x, y)] !== '🚧';
export function mapa(r = Math.random, start = [4, 2]) {
  for (;;) {
    const cel = {}, ruas = [];
    for (let y = 0; y < MAPA.H; y++) for (let x = 0; x < MAPA.W; x++) if (rua(x, y)) ruas.push([x, y]); else cel[key(x, y)] = pick(PREDIOS, r);
    const s = start, longe = p => Math.abs(p[0] - s[0]) + Math.abs(p[1] - s[1]);
    const lv = shuf(ruas.filter(p => key(...p) !== key(...s)), r);
    const pk = lv.find(p => longe(p) >= 3), dr = lv.find(p => p !== pk && Math.abs(p[0] - pk[0]) + Math.abs(p[1] - pk[1]) >= 5);
    if (!pk || !dr) continue;
    const m = { cel, pos: [...s], pk, dr, food: pick(COMIDA, r), tem: false };
    for (const p of lv.filter(p => p !== pk && p !== dr).slice(0, 3)) cel[key(...p)] = '🚧';
    for (const p of lv.filter(p => p !== pk && p !== dr && !cel[key(...p)]).slice(0, 3)) cel[key(...p)] = '🚦';
    const d1 = dist(m, s, pk), d2 = dist(m, pk, dr);
    if (d1 > 0 && d2 > 0) { m.passos = d1 + d2; m.tempo = Math.round(m.passos * 0.6 + 6); return m; }
  }
}
// anda um passo: 'bloq' (prédio/obra), 'sinal' (semáforo segura), 'pegou', 'entregou' ou 'ok'
export function anda(m, dx, dy) {
  const x = m.pos[0] + dx, y = m.pos[1] + dy; if (!livre(m, x, y)) return 'bloq';
  m.pos = [x, y];
  if (!m.tem && x === m.pk[0] && y === m.pk[1]) { m.tem = true; return 'pegou'; }
  if (m.tem && x === m.dr[0] && y === m.dr[1]) return 'entregou';
  return m.cel[key(x, y)] === '🚦' ? 'sinal' : 'ok';
}
export const celula = (m, x, y) => (m.pos[0] === x && m.pos[1] === y ? '🛵' : !m.tem && x === m.pk[0] && y === m.pk[1] ? m.food : x === m.dr[0] && y === m.dr[1] ? '🏠' : m.cel[key(x, y)] || '');
