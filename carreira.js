// Estudo, carreira e empresa própria de quem mora fora (regras puras; tela em carreira-ui.js). Lá fora a coleção de cartas não existe:
// no lugar, o imigrante estuda (cursos com prova), faz carreira (de motoboy a diretor, com anos de experiência e diplomas) e,
// com experiência e os diplomas certos, abre a própria empresa: escolhe o nicho, começa com 0 clientes e cresce com anúncio,
// propaganda e marketing. Valores em dólar (como a tabela dos empregos em emigra.js), pagos na moeda do país × renda do país.
// O mês do mundo dura 5 minutos: 12 meses (1 ano de carreira) = 1 hora de jogo.
import { COUNTRIES } from './emigra.js';
import { mult } from './perks.js';   // vantagens do país e dos diplomas: salário, preço dos cursos e clientes novos
import { BONUS, bonusMes } from './expediente.js';

// ---------- cursos: preço, duração em meses do mundo e banco de questões da prova (5 sorteadas, passa com 3) ----------
// As perguntas são sobre o próprio 21 World (regras e números do jogo, conferidos no código). q: [pergunta, [alternativas], índice da certa]
export const CURSOS = {
  idioma: { name: 'Idioma e vida de imigrante', icon: '🗣️', usd: 600, meses: 2, q: [
    ['No 21 World, quem mora fora do Brasil pode usar o Pix?', ['sim, normalmente', 'não manda nem recebe Pix, nem de quem está no Brasil', 'só recebe', 'só manda para o Brasil'], 1],
    ['O dinheiro que ficou no Brasil quando você emigrou:', ['vem junto na carteira', 'fica bloqueado no Banco Central do Brasil e não entra na carteira', 'é perdido', 'vira dólar automaticamente'], 1],
    ['Qual é o primeiro trabalho de todo imigrante no 21 World?', ['motorista de aplicativo', 'cozinheiro', 'lavar pratos', 'garçom'], 2],
    ['Sua barra de cansaço chegou a 100%. Você volta a trabalhar quando ela baixar para:', ['30%', '0%', '50%', '90%'], 0],
    ['O mural de empregos (garçom, entregador, vagas do que o país tem de famoso) abre quando você:', ['chega no país', 'junta US$ 10 mil ganhos trabalhando', 'compra uma empresa', 'passa na prova de idioma'], 1],
    ['As empresas locais do país (aba negócios) ficam liberadas para quem mora fora quando:', ['junta US$ 50 mil trabalhando', 'chega a diretor', 'paga o visto', 'tem 100 clientes'], 0],
    ['Morando fora, você ainda joga cassino, pôquer e artilharia com quem está no Brasil?', ['não, as mesas são separadas', 'sim, e a bandeira do país onde você mora aparece no perfil e nas mesas', 'só no fim de semana', 'só pagando taxa'], 1],
    ['Lá fora, as coleções de cartas:', ['continuam iguais', 'não existem: no lugar fica a aba estudar e carreira', 'valem o dobro', 'viram dinheiro'], 1],
    ['Albergue e comida lá fora:', ['são de graça', 'saem todo mês; sem dinheiro, você dorme na rua', 'só são pagos uma vez', 'o Brasil paga'], 1],
    ['"Acontece na cidade" é:', ['um acontecimento por mês do mundo que paga mais em certos trabalhos', 'o jornal do Brasil', 'uma multa', 'o chat do país'], 0],
  ] },
  vendas: { name: 'Vendas e atendimento', icon: '🤝', usd: 900, meses: 2, q: [
    ['Qual é a taxa do mercado do 21 World quando você vende a sua produção?', ['10%', '1%', '5%', 'não tem taxa'], 1],
    ['Por quanto a concessionária recompra o seu carro?', ['92% do valor de hoje', '50%', '100% do que você pagou', '70%'], 0],
    ['Cada acessório do personagem (chapéu, relógio, óculos...) tem quantas unidades para o jogo inteiro?', ['ilimitadas', '100', '35', '10'], 2],
    ['O frigorífico de terceiros paga quanto pela arroba e cobra quanto por cabeça?', ['arroba +4% e R$ 45 por cabeça', 'arroba −10% e nada', 'arroba +20% e R$ 200', 'só o couro'], 0],
    ['Quem tem caminhão vende gado:', ['com taxa dobrada', 'sem a taxa do mercado', 'só para o frigorífico', 'só no leilão'], 1],
    ['No 21 do cassino, o blackjack (21 com as duas primeiras cartas) paga:', ['1 para 1', '2 para 1', '3 para 2', '10 para 1'], 2],
    ['No trabalho lá fora, o imprevisto "cliente VIP" faz:', ['o próximo acerto perfeito valer 5 vezes', 'o turno acabar', 'o salário cair', 'nada'], 0],
    ['Combo no turno lá fora: a cada 10 acertos seguidos o turno paga:', ['10% a mais, até 30%', 'o dobro, sem limite', 'menos', '1% a mais'], 0],
    ['A "chuva de gorjeta" no turno faz cada acerto valer:', ['metade', 'o dobro', 'o triplo', 'nada'], 1],
  ] },
  admin: { name: 'Administração de empresas', icon: '🏢', usd: 1500, meses: 4, q: [
    ['Quanto dura, por padrão, um mês do mundo no 21 World?', ['24 horas', 'uns 5 minutos reais', '1 hora', '1 semana'], 1],
    ['Quando rodam as contas da empresa (ração, energia, salários, parcelas)?', ['quando o dono quiser', 'na virada de cada mês do mundo', 'uma vez por ano', 'nunca'], 1],
    ['No 21 World, cada marca da aba negócios (banco, provedor, supermercado, hotel...):', ['pode ter vários donos', 'é única: só um dono no mundo', 'é do governo', 'só existe no Brasil'], 1],
    ['Um galpão da granja perde quanto do valor por mês, e quanto vale na revenda?', ['0,5% por mês; revenda a 90%', '10% por mês; revenda a 10%', 'não desvaloriza', '5% por mês; revenda a 50%'], 0],
    ['Carros e máquinas no 21 World:', ['valorizam todo mês', 'perdem 1% ao mês e pagam 0,6% ao mês de IPVA e seguro', 'não têm custo', 'perdem 50% ao ano'], 1],
    ['O imposto de renda do 21 World é cobrado sobre:', ['o patrimônio inteiro', 'o lucro do mês; mês no prejuízo não paga', 'cada compra', 'o número de empresas'], 1],
    ['Quanto custa o contador no plano mensal?', ['R$ 2.500 por mês, subindo 2% a cada mês de contrato', 'é de graça', '10% do patrimônio', 'R$ 1 milhão por ano'], 0],
    ['O que o contador do jogo faz?', ['escolhe onde você vai investir', 'separa os gastos por produção e mostra o lucro real de cada atividade', 'compra empresas por você', 'paga as suas dívidas'], 1],
    ['Na sua empresa lá fora, o custo fixo inclui:', ['aluguel, sistema e contador, mais o salário de cada funcionário', 'só o anúncio', 'nada, só tem receita', 'o seu salário de diretor'], 0],
  ] },
  financas: { name: 'Finanças e contabilidade', icon: '📊', usd: 2000, meses: 4, q: [
    ['Quanto o banco do 21 World cobra de juros?', ['1,8% ao mês', '10% ao mês', '0%', '1,8% ao ano'], 0],
    ['O limite de empréstimo no banco é:', ['ilimitado', 'metade do valor das suas terras próprias + 20% do rebanho, menos o que você já deve', 'o dobro do dinheiro na carteira', 'R$ 1 milhão fixo'], 1],
    ['De onde sai a parcela do empréstimo?', ['do caixa das empresas', 'da carteira, na virada do mês', 'das fichas do cassino', 'da previdência'], 1],
    ['O que acontece com duas parcelas atrasadas seguidas?', ['nada', 'o banco toma a sua terra mais cara', 'a conta é banida', 'os juros zeram'], 1],
    ['Quanto vale 1 ficha do cassino?', ['R$ 10', 'R$ 2', 'R$ 1', 'R$ 100'], 1],
    ['Na Mesa Profissional, qual é o máximo por operação?', ['R$ 1 milhão', 'R$ 100 mil', 'R$ 10 mil', 'não tem limite'], 1],
    ['Na Mesa Profissional, quem acerta uma operação de 1 minuto recebe:', ['1,55× o valor', '2×', '10×', '1,1×'], 0],
    ['Qual é o lucro máximo por dia na Mesa Profissional?', ['R$ 300 mil', 'R$ 1 milhão', 'R$ 30 mil', 'não tem limite'], 0],
    ['Com uma operação "sobe" aberta na Mesa, abrir uma "desce" (proteção):', ['é permitido em outra moeda', 'não é permitido em nenhuma moeda até ela fechar', 'dobra o pagamento', 'cancela as duas'], 1],
    ['O patrimônio do ranking soma dinheiro, fichas, terras, gado, empresas e o resto e:', ['soma também as dívidas', 'desconta o que você deve ao banco', 'ignora as terras', 'só conta o dinheiro'], 1],
  ] },
  lideranca: { name: 'Gestão de pessoas e liderança', icon: '🧭', usd: 2500, meses: 5, q: [
    ['Na Central de Profissionais, o selo "★ top avaliado" vai para quem tem:', ['nota 4,7 ou mais com pelo menos 5 avaliações', 'qualquer nota', 'mais dinheiro', '1 avaliação 5 estrelas'], 0],
    ['O selo "🎖 veterano" exige:', ['20 contratos concluídos ou mais', '1 contrato', 'ser VIP', '1 ano de conta'], 0],
    ['O selo "⏱ pontual" é de quem:', ['entregou 95% ou mais dos períodos no prazo', 'nunca trabalhou', 'chegou ontem', 'cobra mais caro'], 0],
    ['Profissional que não cumpre contratos na Central:', ['ganha bônus', 'fica suspenso e não pode ser contratado por alguns dias', 'nada acontece', 'vira administrador'], 1],
    ['Com um contrato em disputa, o dinheiro em custódia:', ['vai todo para o profissional', 'fica parado até o administrador decidir', 'some', 'volta sempre para quem contratou'], 1],
    ['O selo "em observação" aparece para quem:', ['tem penalidades nos últimos 60 dias', 'é novo', 'tem nota 5', 'é verificado'], 0],
    ['No expediente da carreira lá fora, quem acerta 8 tarefas no mês vira:', ['diretor na hora', 'funcionário do mês, com meio salário de bônus', 'demitido', 'sócio'], 1],
    ['No expediente, fechar a janela no meio de uma tarefa:', ['conta a tarefa como perdida', 'paga a tarefa inteira', 'sorteia outra de graça', 'não muda nada'], 0],
    ['No turno lá fora, com "o chefe está olhando":', ['acerto vale 30% a mais e erro desconta em dobro', 'o turno é de graça', 'o chefe paga tudo', 'você não pode errar nem acertar'], 0],
  ] },
  marketing: { name: 'Marketing digital', icon: '📣', usd: 1800, meses: 3, q: [
    ['Na sua empresa lá fora, o anúncio pago:', ['traz cliente na hora, enquanto você paga', 'só funciona depois de 10 anos', 'não traz cliente', 'é de graça'], 0],
    ['A propaganda (rádio, outdoor, TV) na sua empresa:', ['fortalece a marca: o anúncio rende mais e aparece cliente sozinho', 'diminui a reputação', 'não faz nada', 'cancela clientes'], 0],
    ['O marketing de conteúdo e redes sobe a reputação, que traz:', ['mais cancelamento', 'menos cancelamento e mais indicação', 'mais impostos', 'menos clientes'], 1],
    ['Se no fechamento do mês não há caixa para a verba de marketing:', ['o banco empresta sozinho', 'as campanhas param', 'a empresa fecha na hora', 'a verba dobra'], 1],
    ['Qual nicho da empresa própria tem o cliente mais caro de conquistar (maior custo de anúncio por cliente)?', ['app de delivery', 'consultoria', 'loja online', 'salão de beleza'], 1],
    ['Qual nicho tem o menor cancelamento de clientes por mês?', ['restaurante', 'loja online', 'empresa de software', 'app de delivery'], 2],
    ['No "Acontece na cidade", a Black Friday paga mais para:', ['entregador e técnico de chips', 'queijeiro', 'instrutor de esqui', 'ninguém'], 0],
    ['Na Resenha (o chat do jogo), dá para destacar uma mensagem:', ['de graça', 'pagando uma taxa', 'só sendo administrador', 'não dá'], 1],
    ['O primeiro cliente de uma empresa nova chega por meio de:', ['anúncio, propaganda e marketing', 'sorte, sem investir nada', 'Pix', 'empréstimo'], 0],
  ] },
  empreender: { name: 'Empreendedorismo', icon: '🚀', usd: 3000, meses: 6, q: [
    ['Para abrir a sua própria empresa lá fora você precisa:', ['chegar a diretor e ter os diplomas de administração e empreendedorismo', 'só ter dinheiro', 'ser motoboy', 'morar no Brasil'], 0],
    ['Quantos anos de carreira leva para chegar a diretor?', ['1 ano', '12 anos', '3 anos', '50 anos'], 1],
    ['No 21 World, 1 ano de carreira equivale a:', ['12 meses do mundo, mais ou menos 1 hora de jogo', '1 ano real', '1 dia real', '5 minutos'], 0],
    ['Com quantos clientes toda empresa própria começa?', ['100', '10', '0', '1.000'], 2],
    ['Com 10 clientes, a sua empresa passa de MEI para:', ['multinacional', 'pequena empresa', 'grande empresa', 'média empresa'], 1],
    ['A partir de quantos clientes a empresa vira multinacional?', ['100', '1.000', '10.000', '50'], 2],
    ['Quanto vale a sua empresa na venda?', ['24 vezes o lucro do último mês (no mínimo metade do custo de abertura)', 'sempre zero', 'o dobro do que você pagou', '1 mês de faturamento'], 0],
    ['Qual nicho é o mais caro para abrir?', ['loja online', 'academia', 'app de delivery', 'agência de marketing'], 1],
    ['Qual nicho é o mais barato para abrir?', ['loja online', 'restaurante', 'academia', 'empresa de software'], 0],
    ['Quando os clientes da empresa crescem, a equipe:', ['cresce junto (cada funcionário atende um número de clientes)', 'diminui', 'fica igual para sempre', 'trabalha de graça'], 0],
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
// carreira de verdade tem fim: a experiência para de contar aos 35 anos (a pessoa chega ao auge e fica nele; antes passava de 99 anos)
export const TETO_EXP = 420;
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
  const mix = n => { const idx = [...Array(n).keys()]; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; } return idx; };
  const B = CURSOS[c.curso.k].q;
  if (!c.curso.qs) { c.curso.qs = mix(B.length).slice(0, PROVA.n); c.curso.ord = null; }
  c.curso.ord ??= c.curso.qs.map(i => mix(B[i][1].length));   // alternativas embaralhadas em cada prova (a certa não fica sempre no mesmo lugar)
  return c.curso.qs.map((i, n) => { const [t, ops, ok] = B[i], o = c.curso.ord[n]; return [t, o.map(j => ops[j]), o.indexOf(ok)]; });
}
// corrige: resp = índices escolhidos; passou → diploma; reprovou → nova prova depois de 1 mês
export function corrigir(s, resp) {
  const c = ensure(s), qs = prova(s); if (!qs) return null;
  const nota = qs.reduce((t, q, i) => t + (Number(resp[i]) === q[2] ? 1 : 0), 0), k = c.curso.k, ok = nota >= PROVA.passa;
  if (ok) { c.dipl[k] = { nota, mes: s.month || 0 }; c.curso = null; } else c.curso = { ...c.curso, prova: (s.month || 0) + PROVA.espera, qs: null, ord: null, rep: (c.curso.rep || 0) + 1 };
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

// quanto maior a empresa, mais complicado: o fisco aperta, a equipe pede mais, a burocracia come o caixa e anunciar rende menos.
// k = 0 até US$ 200 mil de faturamento por mês; cada x10 acima disso soma 1 (US$ 2 mi = 1, US$ 200 mi = 3, trilionário = 6 ou mais)
export const escala = fat => Math.max(0, Math.log10(Math.max(1, fat) / 2e5));
export const imposto = (lucro, k) => (lucro > 0 ? lucro * Math.min(0.55, 0.12 + 0.07 * k) : 0);
// o clima à sua volta: quanto mais rico, menos gente gosta de você (empresa grande ou fortuna de trilhões)
export const CLIMA = [
  null,
  ['🧾', 'O fisco já sabe o seu nome', 'Empresa grande chama atenção: o imposto sobre o lucro subiu e o contador não dorme mais.'],
  ['😠', 'A equipe quer a sua parte', 'Os funcionários sabem quanto você ganha e cobram aumento, bônus e benefícios. Tudo custa mais e o lucro não rende como antes.'],
  ['🗞️', 'A imprensa e a vizinhança torcem o nariz', 'Ninguém mais te chama de empreendedor: agora é "o bilionário". Fornecedores aumentam o preço quando você liga, e anunciar custa bem mais.'],
  ['🥶', 'As pessoas não gostam de você', 'Trilionário: ninguém te trata como antes. Os sócios desconfiam, o governo cobra o que pode, os funcionários pedem o mundo e todo contrato vira briga. O lucro já não é tão bom.'],
];
export const climaDe = (k, money = 0) => Math.max(k >= 6 ? 4 : k >= 4 ? 3 : k >= 3 ? 2 : k >= 1 ? 1 : 0, money >= 1e12 ? 4 : 0);
// ---------- freios lá fora (entram com o tempo; notícias 56 e 57 em news.js) ----------
// fase 1 (12/12): mercado da cidade. Cada cidade tem gente limitada para cada nicho: faturamento máximo de ~US$ 5 mi por mês
// num país rico (salário do país pesa: país pobre, mercado menor). Perto do teto o anúncio quase não traz ninguém; acima dele os
// clientes vão embora para a concorrência (a academia de 30 milhões de alunos em Zurique volta ao tamanho da cidade aos poucos).
const brlish = v => `R$ ${Math.round(v).toLocaleString('pt-BR')}`;
export const FASE2 = Date.UTC(2026, 11, 16, 22, 0);   // fase 2: crise econômica por país e antitruste
// concorrência: a partir de 12/12 outros empresários abrem redes no mesmo ramo da sua cidade, uma a cada ~3 dias (até 4 por cidade e ramo,
// decidido pela cidade e pelo ramo); cada rede abocanha 12% do mercado
const RIVAL_FROM = Date.UTC(2026, 11, 12, 2, 0);
const RIVAL_NOMES = { delivery: ['Rapidão', 'VaiJá', 'MotoBoy Club', 'Entrega Já'], lojaonline: ['ShopMax', 'Clique e Leve', 'MegaCart', 'Vitrine Global'],
  salao: ['Studio Glam', 'Bella Vista', 'Corte Fino', 'Espelho Meu'], restaurante: ['Cantina Nonna', 'Grill House', 'Sabor da Terra', 'Bistrô 21'],
  academia: ['Iron Gym', 'FitZone', 'Smart Body', 'Titan Fitness'], agencia: ['Pixel & Co', 'Viral Lab', 'Brava Mídia', 'Impacto Digital'],
  software: ['CloudNine', 'ByteWorks', 'Nexo Sistemas', 'Kode Labs'], consultoria: ['Strata Partners', 'Alpha Advisory', 'Norte Consult', 'Prisma Group'] };
const h01 = str => { let h = 11; for (const ch of String(str)) h = (h * 37 + ch.charCodeAt(0)) % 1000003; return h / 1000003; };
export const rivais = (pk, k, t = Date.now()) => { if (!pk || t < RIVAL_FROM) return 0; const d = (t - RIVAL_FROM) / 864e5; return Math.min(4, Math.floor(d / 3 + h01(`${pk}:${k}`) * 2)); };
export const rivalNome = (k, i, city) => `${(RIVAL_NOMES[k] || ['Concorrente'])[i % 4]} ${city}`;
export const mercado = (s, k) => Math.round(5e6 / NICHOS[k].ticket * Math.max(0.3, pais(s).pay || 1) * (1 - 0.12 * rivais(s.exterior?.pais, k)));
// crise: cada país tem uma semana ruim de vez em quando (igual para todos daquele país, decidido pela semana do ano)
const semana = t => Math.floor(t / (7 * 864e5));
export const crise = (pk, t = Date.now()) => { if (t < FASE2 || !pk) return false; let h = semana(t) * 31; for (const ch of pk) h = (h * 33 + ch.charCodeAt(0)) % 1000003; return h % 100 < 14; };
// mês da empresa: anúncio traz clientes (marca forte = anúncio mais barato), indicação vem da reputação, cancelamento cai com a reputação
export function mesEmpresa(e, rng = Math.random, mc = 1, cap = Infinity, ruim = false) {
  const N = NICHOS[e.k], V = e.verba;
  e.marca = Math.min(1, e.marca * 0.95 + V.propaganda / (N.cac * 25));
  e.rep = Math.max(0.3, Math.min(1, e.rep - 0.01 + V.marketing / (N.cac * 30)));
  const k0 = escala(e.cli * N.ticket), novos = Math.floor((V.anuncio / (N.cac * (1 + 0.25 * k0))) * (1 + e.marca) * mc * (0.7 + rng() * 0.6)) + Math.floor(e.cli * 0.03 * e.rep * (0.5 + rng())) + (e.marca > 0.15 && rng() < e.marca ? 1 : 0);
  const ocup = e.cli / cap, sat = Math.max(0, 1 - ocup) ** 2;   // mercado da cidade: perto do teto ninguém novo aparece
  const fora = Math.max(0, e.cli - cap), saem = Math.min(e.cli, Math.round(e.cli * N.churn * (1.5 - e.rep) * (0.7 + rng() * 0.6) * (ruim ? 1.5 : 1)) + Math.round(fora * 0.2));
  const antes = e.cli; e.cli = Math.max(0, e.cli + Math.floor(novos * sat * (ruim ? 0.5 : 1)) - saem);
  const fat = e.cli * N.ticket * (ruim ? 0.7 : 1), k = escala(fat), equipe = Math.ceil(e.cli / N.por), enc = 1 + 0.35 * k;   // equipe e custo fixo sobem com o porte
  let custo = (N.fixo + equipe * N.sal) * enc + V.anuncio + V.propaganda + V.marketing; const imp = imposto(fat - custo, k); custo += imp;
  e.last = { novos: Math.floor(novos * sat * (ruim ? 0.5 : 1)), saem, fat, custo, lucro: fat - custo, equipe, imposto: imp, k, cap: Number.isFinite(cap) ? cap : null, ruim }; e.total += fat; e.best = Math.max(e.best, e.cli);
  return { antes, primeiro: antes === 0 && e.cli > 0 && !e.teve, ...e.last };
}
// fechamento do mês: salário do cargo, experiência e a conta da empresa (o que não dá para pagar corta a verba de propaganda)
export function monthly(s, fx, rng = Math.random) {
  if (!s.exterior?.pais) return [];
  const c = ensure(s), out = [], city = COUNTRIES[s.exterior.pais]?.city || 'lá fora';
  if (c.cargo != null) {
    c.exp = Math.min(TETO_EXP, c.exp + 1); const v = reais(salario(s, c.cargo), fx); s.money += v;
    out.push({ txt: `${city}: salário de ${CARGOS[c.cargo].name} (${c.exp >= TETO_EXP ? 'carreira completa, 35 anos de estrada' : `${anos(c.exp)} de carreira`})`, val: v });
    const ex = c.exped; if (ex && !ex.pago && ex.ok >= BONUS) { ex.pago = 1; const b = reais(bonusMes(salario(s, c.cargo)), fx); s.money += b; out.push({ txt: `${city}: funcionário do mês! ${ex.ok} tarefas certas no expediente, bônus de meio salário`, val: b, marco: 'func' }); }
    const f = falta(c); if (f && !f.out.length && !c.avisou?.[f.nx.k]) { (c.avisou ??= {})[f.nx.k] = 1; out.push({ txt: `${city}: você já pode pedir a promoção para ${f.nx.name} (aba estudar)`, val: 0, promo: f.nx.name }); }
  }
  if (c.curso && (s.month || 0) + 1 === c.curso.fim) out.push({ txt: `curso de ${CURSOS[c.curso.k].name}: a prova final está liberada (aba estudar)`, val: 0 });
  if (c.emp) {
    const e = c.emp, cap = mercado(s, e.k), ruim = crise(s.exterior.pais), r = mesEmpresa(e, rng, mult(s, 'cliente'), cap, ruim);
    // fase 2, antitruste: dono de mais de 80% do mercado da cidade tem 4% de chance por mês de ser multado em 3 meses de lucro
    let multa = 0; if (Date.now() >= FASE2 && e.cli > cap * 0.8 && r.lucro > 0 && rng() < 0.04) { multa = r.lucro * 3; r.lucro -= multa; e.last.lucro = r.lucro; }
    const val = reais(r.lucro, fx);
    if (val < 0 && s.money + val < 0) { e.verba = { anuncio: 0, propaganda: 0, marketing: 0 }; out.push({ txt: `${e.nome}: sem caixa para a verba de marketing, campanhas paradas`, val: 0 }); }
    s.money += Math.max(val, -Math.max(0, s.money));
    out.push({ txt: `${e.nome}: ${e.cli} ${NICHOS[e.k].cli} (+${r.novos} / −${r.saem}), faturamento menos custos e marketing${ruim ? ` · ${city} em crise: consumo 30% menor` : ''}`, val });
    const nr = rivais(s.exterior.pais, e.k); if (nr > (e.rivais || 0)) { for (let i = e.rivais || 0; i < nr; i++) out.push({ txt: `${city}: a rede ${rivalNome(e.k, i, city)} abriu no seu ramo e disputa os mesmos ${NICHOS[e.k].cli} (o mercado para você encolheu 12%)`, val: 0, marco: 'rival' }); e.rivais = nr; }
    if (r.antes > cap && !e.avisoCap) { e.avisoCap = 1; out.push({ txt: `${e.nome}: ${city} não tem mais gente para ${NICHOS[e.k].cli}. O mercado da cidade comporta uns ${cap.toLocaleString('pt-BR')}; acima disso os clientes vão para a concorrência`, val: 0, marco: 'cap' }); }
    if (multa) out.push({ txt: `${e.nome}: autoridade antitruste de ${city} multou a empresa por dominar o mercado: ${brlish(reais(multa, fx))} (3 meses de lucro), já descontados acima`, val: 0, marco: 'antitruste' });
    if (r.primeiro) { e.teve = 1; out.push({ txt: `${e.nome}: o PRIMEIRO CLIENTE chegou!`, val: 0, marco: 'primeiro' }); }
    const cl = climaDe(r.k || 0, s.money), vistos = (e.clima ?? 0);
    if (cl > vistos) { e.clima = cl; out.push({ txt: `${CLIMA[cl][0]} ${CLIMA[cl][1]}: ${CLIMA[cl][2]}`, val: 0, marco: 'clima' }); }
    const p = porte(e.cli); if (p !== e.porte) { if (e.porte) out.push({ txt: `${e.nome} agora é ${p}`, val: 0, marco: p }); e.porte = p; }
  }
  return out;
}
