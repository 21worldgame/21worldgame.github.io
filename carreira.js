// Estudo, carreira e empresa própria de quem mora fora (regras puras; tela em carreira-ui.js). Lá fora a coleção de cartas não existe:
// no lugar, o imigrante estuda (cursos com prova), faz carreira (de motoboy a diretor, com anos de experiência e diplomas) e,
// com experiência e os diplomas certos, abre a própria empresa: escolhe o nicho, começa com 0 clientes e cresce com anúncio,
// propaganda e marketing. Valores em dólar (como a tabela dos empregos em emigra.js), pagos na moeda do país × renda do país.
// O mês do mundo dura 5 minutos: 12 meses (1 ano de carreira) = 1 hora de jogo.
import { COUNTRIES } from './emigra.js';
import { mult } from './perks.js';   // vantagens do país e dos diplomas: salário, preço dos cursos e clientes novos
import { BONUS, bonusMes } from './expediente.js';

// ---------- cursos: preço, duração em meses do mundo e banco de questões da prova (5 sorteadas, passa com 3) ----------
// q: [pergunta, [alternativas], índice da certa]
export const CURSOS = {
  idioma: { name: 'Idioma e cultura local', icon: '🗣️', usd: 600, meses: 2, q: [
    ['Numa entrevista de emprego lá fora, o mais seguro é:', ['chegar no horário, cumprimentar e falar com calma', 'chegar atrasado para parecer ocupado', 'falar só em português', 'pedir o salário logo de cara'], 0],
    ['"Good morning" quer dizer:', ['boa noite', 'bom dia', 'até logo', 'obrigado'], 1],
    ['Para entender um contrato de trabalho na língua do país, o certo é:', ['assinar e ver depois', 'ler com calma e perguntar o que não entendeu', 'pedir para um amigo assinar', 'ignorar as letras pequenas'], 1],
    ['"How much is it?" serve para perguntar:', ['onde fica', 'quanto custa', 'que horas são', 'qual o seu nome'], 1],
    ['No trabalho, um costume local que você não conhece deve ser:', ['respeitado e aprendido', 'criticado', 'ignorado', 'trocado pelo do Brasil'], 0],
    ['"I would like to apply for the job" significa:', ['eu quero sair do emprego', 'eu gostaria de me candidatar à vaga', 'eu já trabalho aqui', 'eu não gosto do trabalho'], 1],
    ['Em muitos países, chegar 15 minutos atrasado numa reunião é visto como:', ['normal', 'falta de respeito', 'sinal de importância', 'elogio'], 1],
    ['O melhor jeito de aprender a língua rápido é:', ['falar todo dia com os colegas', 'evitar conversar', 'só ver filmes dublados em português', 'esperar aprender sozinho'], 0],
  ] },
  vendas: { name: 'Vendas e atendimento', icon: '🤝', usd: 900, meses: 2, q: [
    ['O primeiro passo de uma boa venda é:', ['entender o que o cliente precisa', 'empurrar o produto mais caro', 'falar sem parar', 'dar desconto logo'], 0],
    ['Cliente reclamando no balcão: o certo é', ['discutir', 'ouvir, pedir desculpas e resolver', 'chamar a polícia', 'fingir que não ouviu'], 1],
    ['Ticket médio é:', ['o preço do estacionamento', 'quanto cada cliente gasta, em média', 'o número de clientes', 'o salário do vendedor'], 1],
    ['Vender de novo para quem já é cliente costuma ser:', ['mais barato que conquistar um cliente novo', 'impossível', 'mais caro que um cliente novo', 'proibido'], 0],
    ['Uma objeção do tipo "está caro" deve ser respondida mostrando:', ['o valor e o que o cliente ganha', 'que o concorrente é ruim', 'que você não liga', 'um desconto de 90%'], 0],
    ['Pós-venda serve para:', ['cobrar mais', 'manter o cliente satisfeito e voltando', 'trocar de cliente', 'nada'], 1],
    ['Taxa de conversão é:', ['quantos visitantes viram clientes', 'o câmbio do dia', 'o imposto da venda', 'o desconto máximo'], 0],
  ] },
  admin: { name: 'Administração de empresas', icon: '🏢', usd: 1500, meses: 4, q: [
    ['Lucro é:', ['tudo o que entra no caixa', 'o faturamento menos os custos', 'o salário do dono', 'o dinheiro emprestado'], 1],
    ['Custo fixo é aquele que:', ['muda com cada venda', 'existe mesmo sem vender (aluguel, salários)', 'só aparece no fim do ano', 'o cliente paga'], 1],
    ['Fluxo de caixa mostra:', ['o dinheiro que entra e sai ao longo do tempo', 'a cor da marca', 'quantos funcionários há', 'o tamanho da loja'], 0],
    ['Planejar o negócio antes de abrir serve para:', ['perder tempo', 'saber custos, clientes e quando vai dar lucro', 'pagar mais impostos', 'nada'], 1],
    ['Separar o dinheiro da empresa do dinheiro pessoal é:', ['desnecessário', 'essencial para saber se a empresa dá lucro', 'proibido', 'só para empresas grandes'], 1],
    ['Delegar tarefas significa:', ['fazer tudo sozinho', 'passar tarefas para a equipe com responsabilidade', 'demitir', 'terceirizar o dono'], 1],
    ['Uma meta bem feita é:', ['vaga e sem prazo', 'clara, mensurável e com prazo', 'impossível de atingir', 'secreta'], 1],
  ] },
  financas: { name: 'Finanças e contabilidade', icon: '📊', usd: 2000, meses: 4, q: [
    ['Margem de lucro é:', ['o lucro dividido pelo faturamento', 'o preço do produto', 'o total de clientes', 'a dívida da empresa'], 0],
    ['Juros compostos são:', ['juros sobre juros', 'juros só sobre o valor inicial', 'um imposto', 'um desconto'], 0],
    ['Capital de giro é o dinheiro para:', ['comprar um iate', 'manter a operação do dia a dia', 'pagar a festa', 'investir na bolsa'], 1],
    ['Ponto de equilíbrio é quando:', ['o faturamento empata com os custos', 'a empresa fecha', 'o lucro é máximo', 'o dono se aposenta'], 0],
    ['Endividar-se para pagar despesas do dia a dia todo mês indica:', ['empresa saudável', 'problema de caixa', 'lucro alto', 'crescimento garantido'], 1],
    ['Reserva de emergência serve para:', ['gastar nas férias', 'aguentar meses ruins sem quebrar', 'pagar mais imposto', 'comprar ações'], 1],
    ['Balanço patrimonial mostra:', ['o que a empresa tem e o que deve', 'só as vendas do dia', 'o salário do chefe', 'a previsão do tempo'], 0],
  ] },
  lideranca: { name: 'Gestão de pessoas e liderança', icon: '🧭', usd: 2500, meses: 5, q: [
    ['Um bom líder:', ['dá exemplo e ouve a equipe', 'grita para ser respeitado', 'esconde informações', 'não confia em ninguém'], 0],
    ['Feedback serve para:', ['humilhar', 'ajudar a pessoa a melhorar', 'demitir rápido', 'nada'], 1],
    ['Rotatividade alta de funcionários costuma:', ['economizar dinheiro', 'aumentar custos e perder experiência', 'não fazer diferença', 'melhorar o clima'], 1],
    ['Conflito entre dois colegas deve ser:', ['ignorado', 'mediado conversando com os dois', 'resolvido demitindo os dois', 'resolvido pela sorte'], 1],
    ['Reconhecer o bom trabalho da equipe:', ['estraga as pessoas', 'motiva e segura talentos', 'é perda de tempo', 'é proibido'], 1],
    ['Contratar a pessoa certa começa por:', ['saber bem o que a vaga exige', 'contratar o primeiro que aparecer', 'escolher pelo sobrenome', 'não entrevistar'], 0],
  ] },
  marketing: { name: 'Marketing digital', icon: '📣', usd: 1800, meses: 3, q: [
    ['CAC é:', ['o custo para conquistar um cliente', 'o caixa da empresa', 'o código do produto', 'o imposto sobre anúncios'], 0],
    ['Público-alvo é:', ['todo mundo', 'o grupo de pessoas que mais combina com o seu produto', 'só os amigos', 'os concorrentes'], 1],
    ['Anúncio pago traz clientes:', ['rápido, enquanto você paga', 'só depois de 10 anos', 'nunca', 'de graça'], 0],
    ['Construir a marca (propaganda e conteúdo) faz:', ['o cliente lembrar de você e o anúncio render mais', 'a empresa fechar', 'o preço cair a zero', 'nada'], 0],
    ['Cliente satisfeito que indica amigos é:', ['marketing boca a boca', 'golpe', 'concorrência', 'custo fixo'], 0],
    ['Medir o resultado de cada campanha serve para:', ['investir mais no que funciona', 'gastar igual em tudo', 'enganar o chefe', 'nada'], 0],
    ['Churn é:', ['a taxa de clientes que cancelam', 'o lucro do mês', 'um tipo de anúncio', 'o nome do logo'], 0],
  ] },
  empreender: { name: 'Empreendedorismo', icon: '🚀', usd: 3000, meses: 6, q: [
    ['Antes de abrir uma empresa, vale:', ['testar se há clientes para a ideia', 'gastar tudo de uma vez', 'copiar o vizinho sem pensar', 'não planejar nada'], 0],
    ['Nos primeiros meses, uma empresa nova normalmente:', ['dá lucro alto na hora', 'gasta mais do que fatura até ganhar clientes', 'não tem custos', 'já é grande'], 1],
    ['Escolher um nicho significa:', ['atender um tipo de cliente e problema específico', 'vender tudo para todos', 'fechar a empresa', 'mudar de país'], 0],
    ['O primeiro cliente é importante porque:', ['prova que alguém paga pela sua solução', 'paga todas as contas', 'é sempre o maior', 'não é importante'], 0],
    ['Reinvestir o lucro no começo ajuda a:', ['crescer mais rápido', 'quebrar', 'pagar menos clientes', 'nada'], 0],
    ['Um empreendedor que nunca mede custos e receitas:', ['corre o risco de quebrar sem perceber', 'sempre enriquece', 'paga menos imposto', 'tem mais clientes'], 0],
    ['Escalar um negócio é:', ['crescer as vendas sem os custos crescerem na mesma proporção', 'subir escada', 'fechar filiais', 'trocar de nicho todo mês'], 0],
  ] },
};
export const PROVA = { n: 5, passa: 3, espera: 1 };   // 5 questões, passa com 3, reprovou: nova prova depois de 1 mês do mundo

// ---------- carreira: exp = meses de carreira para subir até o cargo; need = diplomas pedidos para esse cargo ----------
export const CARGOS = [
  { k: 'motoboy', name: 'motoboy de entregas', icon: '🛵', usd: 45, exp: 0, need: [] },
  { k: 'aprendiz', name: 'aprendiz de escritório', icon: '📎', usd: 70, exp: 6, need: ['idioma'] },
  { k: 'assistente', name: 'assistente administrativo', icon: '🗂️', usd: 120, exp: 12, need: ['admin'] },
  { k: 'analista', name: 'analista', icon: '💻', usd: 200, exp: 24, need: ['vendas', 'financas'] },
  { k: 'supervisor', name: 'supervisor de equipe', icon: '🧭', usd: 320, exp: 36, need: ['lideranca'] },
  { k: 'gerente', name: 'gerente', icon: '👔', usd: 500, exp: 48, need: ['marketing'] },
  { k: 'diretor', name: 'diretor', icon: '🏛️', usd: 800, exp: 144, need: ['empreender'] },   // de gerente a diretor: 8 anos (8 horas de jogo)
];
// empresa própria: só quem chegou a diretor (12 anos de carreira) e tem os diplomas de administração e empreendedorismo
export const ABRIR = { cargo: 6, need: ['admin', 'empreender'] };

// ---------- nichos da empresa própria (valores em dólar por mês) ----------
// abre: custo de abertura · ticket: quanto cada cliente paga por mês · cac: custo do anúncio por cliente novo
// churn: clientes que cancelam por mês · fixo: aluguel, sistema e contador · por: clientes por funcionário · sal: salário de cada funcionário
export const NICHOS = {
  delivery: { name: 'app de delivery', icon: '🛵', abre: 4000, ticket: 25, cac: 40, churn: 0.08, fixo: 300, por: 200, sal: 150, cli: 'assinantes' },
  lojaonline: { name: 'loja online', icon: '🛍️', abre: 3000, ticket: 60, cac: 70, churn: 0.1, fixo: 400, por: 150, sal: 180, cli: 'compradores fiéis' },
  salao: { name: 'salão de beleza', icon: '💇', abre: 6000, ticket: 45, cac: 60, churn: 0.08, fixo: 600, por: 60, sal: 160, cli: 'clientes fixas' },
  restaurante: { name: 'restaurante', icon: '🍝', abre: 15000, ticket: 35, cac: 50, churn: 0.12, fixo: 1200, por: 120, sal: 170, cli: 'clientes de toda semana' },
  academia: { name: 'academia', icon: '🏋️', abre: 20000, ticket: 50, cac: 90, churn: 0.07, fixo: 1500, por: 100, sal: 200, cli: 'alunos' },
  agencia: { name: 'agência de marketing', icon: '📣', abre: 5000, ticket: 400, cac: 900, churn: 0.05, fixo: 800, por: 8, sal: 300, cli: 'empresas clientes' },
  software: { name: 'empresa de software', icon: '💻', abre: 10000, ticket: 150, cac: 450, churn: 0.03, fixo: 1200, por: 40, sal: 500, cli: 'assinantes' },
  consultoria: { name: 'consultoria', icon: '🧑‍💼', abre: 8000, ticket: 900, cac: 2500, churn: 0.04, fixo: 1000, por: 5, sal: 450, cli: 'contratos' },
};
// canais: anúncio traz cliente na hora; propaganda constrói a marca (o anúncio rende mais); marketing de conteúdo sobe a reputação (menos cancelamento, mais indicação)
export const CANAIS = { anuncio: '📱 anúncio pago', propaganda: '📺 propaganda (rádio, outdoor, TV)', marketing: '✍️ marketing de conteúdo e redes' };
export const PORTE = [[0, 'MEI'], [10, 'pequena empresa'], [100, 'média empresa'], [1000, 'grande empresa'], [10000, 'multinacional']];
export const porte = n => PORTE.filter(([m]) => n >= m).pop()[1];

export const ensure = s => (s.exterior.car ??= { exp: 0, dipl: {}, curso: null, emp: null });
export const cargo = c => (c.cargo == null ? null : CARGOS[c.cargo]);
const pais = s => COUNTRIES[s.exterior?.pais] || { pay: 1 };
export const salario = (s, i) => Math.round(CARGOS[i].usd * pais(s).pay * mult(s, 'salario'));
export const precoCurso = (s, k) => Math.round(CURSOS[k].usd * mult(s, 'estudo'));
export const anos = m => (m < 12 ? `${m} ${m === 1 ? 'mês' : 'meses'}` : `${Math.floor(m / 12)} ${m < 24 ? 'ano' : 'anos'}${m % 12 ? ` e ${m % 12} ${m % 12 === 1 ? 'mês' : 'meses'}` : ''}`);
// o que falta para o próximo cargo (lista vazia = pode pedir a promoção)
export function falta(c) {
  const nx = CARGOS[(c.cargo ?? -1) + 1]; if (!nx) return null;
  const out = []; if (c.exp < nx.exp) out.push(`${anos(nx.exp - c.exp)} de experiência`);
  for (const k of nx.need) if (!c.dipl[k]) out.push(`diploma de ${CURSOS[k].name}`);
  return { nx, out };
}
export const podeAbrir = c => (c.cargo ?? -1) >= ABRIR.cargo && ABRIR.need.every(k => c.dipl[k]);
export const faltaAbrir = c => [...((c.cargo ?? -1) < ABRIR.cargo ? [`chegar a diretor (mais ${anos(Math.max(0, CARGOS[ABRIR.cargo].exp - c.exp))} de carreira)`] : []), ...ABRIR.need.filter(k => !c.dipl[k]).map(k => `diploma de ${CURSOS[k].name}`)];

// ---------- ações (fx = câmbio do dia: { USD: reais por dólar }) ----------
const reais = (usd, fx) => Math.round(usd * (fx.USD || 5));
export function comecar(s) { const c = ensure(s); if (c.cargo != null) return 'você já trabalha.'; c.cargo = 0; c.desde = s.month || 0; return null; }
export function promover(s) { const c = ensure(s), f = falta(c); if (!f) return 'você já chegou ao topo da carreira.'; if (f.out.length) return `ainda falta: ${f.out.join(', ')}.`; c.cargo++; return null; }
export function matricular(s, k, fx) {
  const c = ensure(s), C = CURSOS[k]; if (!C) return 'curso inválido.';
  if (c.dipl[k]) return 'você já tem esse diploma.'; if (c.curso) return 'termine o curso atual antes de começar outro.';
  const v = reais(precoCurso(s, k), fx); if (s.money < v) return 'dinheiro insuficiente para a matrícula.';
  s.money -= v; c.curso = { k, fim: (s.month || 0) + C.meses, prova: 0 }; return null;
}
export const provaLiberada = (s, c = ensure(s)) => !!c.curso && (s.month || 0) >= c.curso.fim && (s.month || 0) >= (c.curso.prova || 0);
// sorteia a prova: guarda os índices das questões no save (a mesma prova até responder)
export function prova(s, rng = Math.random) {
  const c = ensure(s); if (!provaLiberada(s, c)) return null;
  if (!c.curso.qs) { const n = CURSOS[c.curso.k].q.length, idx = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } c.curso.qs = idx.slice(0, PROVA.n); }
  return c.curso.qs.map(i => CURSOS[c.curso.k].q[i]);
}
// corrige: resp = índices escolhidos; passou → diploma; reprovou → nova prova depois de 1 mês
export function corrigir(s, resp) {
  const c = ensure(s), qs = prova(s); if (!qs) return null;
  const nota = qs.reduce((t, q, i) => t + (Number(resp[i]) === q[2] ? 1 : 0), 0), k = c.curso.k, ok = nota >= PROVA.passa;
  if (ok) { c.dipl[k] = { nota, mes: s.month || 0 }; c.curso = null; } else c.curso = { ...c.curso, prova: (s.month || 0) + PROVA.espera, qs: null, rep: (c.curso.rep || 0) + 1 };
  return { ok, nota, k };
}
export function abrir(s, k, nome, fx) {
  const c = ensure(s), N = NICHOS[k]; if (!N) return 'nicho inválido.'; if (c.emp) return 'você já tem uma empresa.';
  if (!podeAbrir(c)) return `ainda falta: ${faltaAbrir(c).join(', ')}.`;
  const v = reais(N.abre, fx); if (s.money < v) return 'dinheiro insuficiente para abrir a empresa.';
  s.money -= v; c.emp = { k, nome: String(nome || '').trim().slice(0, 32) || `${N.name} de ${s.avatar?.name || 'você'}`, desde: s.month || 0, cli: 0, marca: 0, rep: 0.6, verba: { anuncio: 0, propaganda: 0, marketing: 0 }, total: 0, best: 0, last: null };
  return null;
}
export function verba(s, canal, usd) { const e = ensure(s).emp; if (!e || !(canal in CANAIS)) return 'empresa não encontrada.'; e.verba[canal] = Math.max(0, Math.min(1e7, Math.round(Number(usd) || 0))); return null; }
// valor da empresa: 2 anos do lucro de hoje (ou a abertura, se ainda não dá lucro)
export const valor = (s, fx) => { const e = ensure(s).emp; if (!e) return 0; const N = NICHOS[e.k]; return reais(Math.max(N.abre * 0.5, (e.last?.lucro || 0) * 24), fx); };
export function vender(s, fx) { const c = ensure(s); if (!c.emp) return { err: 'você não tem empresa.' }; const v = valor(s, fx); s.money += v; c.emp = null; return { value: v }; }

// mês da empresa: anúncio traz clientes (marca forte = anúncio mais barato), indicação vem da reputação, cancelamento cai com a reputação
export function mesEmpresa(e, rng = Math.random, mc = 1) {
  const N = NICHOS[e.k], V = e.verba;
  e.marca = Math.min(1, e.marca * 0.95 + V.propaganda / (N.cac * 25));
  e.rep = Math.max(0.3, Math.min(1, e.rep - 0.01 + V.marketing / (N.cac * 30)));
  const novos = Math.floor((V.anuncio / N.cac) * (1 + e.marca) * mc * (0.7 + rng() * 0.6)) + Math.floor(e.cli * 0.03 * e.rep * (0.5 + rng())) + (e.marca > 0.15 && rng() < e.marca ? 1 : 0);
  const saem = Math.min(e.cli, Math.round(e.cli * N.churn * (1.5 - e.rep) * (0.7 + rng() * 0.6)));
  const antes = e.cli; e.cli = Math.max(0, e.cli + novos - saem);
  const fat = e.cli * N.ticket, equipe = Math.ceil(e.cli / N.por), custo = N.fixo + equipe * N.sal + V.anuncio + V.propaganda + V.marketing;
  e.last = { novos, saem, fat, custo, lucro: fat - custo, equipe }; e.total += fat; e.best = Math.max(e.best, e.cli);
  return { antes, primeiro: antes === 0 && e.cli > 0 && !e.teve, ...e.last };
}
// fechamento do mês: salário do cargo, experiência e a conta da empresa (o que não dá para pagar corta a verba de propaganda)
export function monthly(s, fx, rng = Math.random) {
  if (!s.exterior?.pais) return [];
  const c = ensure(s), out = [], city = COUNTRIES[s.exterior.pais]?.city || 'lá fora';
  if (c.cargo != null) {
    c.exp++; const v = reais(salario(s, c.cargo), fx); s.money += v;
    out.push({ txt: `${city}: salário de ${CARGOS[c.cargo].name} (${anos(c.exp)} de carreira)`, val: v });
    const ex = c.exped; if (ex && !ex.pago && ex.ok >= BONUS) { ex.pago = 1; const b = reais(bonusMes(salario(s, c.cargo)), fx); s.money += b; out.push({ txt: `${city}: funcionário do mês! ${ex.ok} tarefas certas no expediente, bônus de meio salário`, val: b, marco: 'func' }); }
    const f = falta(c); if (f && !f.out.length && !c.avisou?.[f.nx.k]) { (c.avisou ??= {})[f.nx.k] = 1; out.push({ txt: `${city}: você já pode pedir a promoção para ${f.nx.name} (aba estudar)`, val: 0, promo: f.nx.name }); }
  }
  if (c.curso && (s.month || 0) + 1 === c.curso.fim) out.push({ txt: `curso de ${CURSOS[c.curso.k].name}: a prova final está liberada (aba estudar)`, val: 0 });
  if (c.emp) {
    const e = c.emp, r = mesEmpresa(e, rng, mult(s, 'cliente')), val = reais(r.lucro, fx);
    if (val < 0 && s.money + val < 0) { e.verba = { anuncio: 0, propaganda: 0, marketing: 0 }; out.push({ txt: `${e.nome}: sem caixa para a verba de marketing, campanhas paradas`, val: 0 }); }
    s.money += Math.max(val, -Math.max(0, s.money));
    out.push({ txt: `${e.nome}: ${e.cli} ${NICHOS[e.k].cli} (+${r.novos} / −${r.saem}), faturamento menos custos e marketing`, val });
    if (r.primeiro) { e.teve = 1; out.push({ txt: `${e.nome}: o PRIMEIRO CLIENTE chegou!`, val: 0, marco: 'primeiro' }); }
    const p = porte(e.cli); if (p !== e.porte) { if (e.porte) out.push({ txt: `${e.nome} agora é ${p}`, val: 0, marco: p }); e.porte = p; }
  }
  return out;
}
