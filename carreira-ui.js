// Aba "estudar e carreira" (só para quem mora fora; no Brasil a aba não aparece e a de coleções de cartas segue igual).
// Regras em carreira.js: cursos com prova, carreira de motoboy a diretor e a empresa própria que começa com 0 clientes.
import * as CR from './carreira.js';
import * as EM from './emigra.js';
import * as X from './expediente.js';
import { G, $, esc, brl, int, say, save, note, confetti, FX } from './store.js';

const usd = v => brl(v * (FX.USD || 5));   // valor da tabela em dólar mostrado na moeda do país
const C = () => EM.COUNTRIES[G.S.exterior?.pais] || {};
let abrindo = null;   // nicho escolhido no formulário de abertura

function topoHTML(c) {
  const cg = CR.cargo(c), nd = Object.keys(c.dipl).length;
  return `<div class="listhead"><h2>estudar e carreira</h2><span class="muted small">Em ${esc(C().city)} ninguém conhece o seu passado: estude, passe nas provas, suba de cargo e abra a sua empresa.</span></div>
  <div class="tiles"><div class="tile glass"><span class="muted small">cargo</span><strong>${cg ? `${cg.icon} ${esc(cg.name)}` : 'sem carteira assinada'}</strong></div>
    <div class="tile glass"><span class="muted small">experiência</span><strong>${CR.anos(c.exp)}</strong></div>
    <div class="tile glass"><span class="muted small">salário</span><strong>${cg ? `${usd(CR.salario(G.S, c.cargo))}/mês` : '—'}</strong></div>
    <div class="tile glass"><span class="muted small">diplomas</span><strong>${nd} de ${Object.keys(CR.CURSOS).length}</strong></div></div>`;
}
function carreiraHTML(c) {
  const f = CR.falta(c);
  const steps = CR.CARGOS.map((x, i) => { const st = c.cargo == null ? 'off' : i < c.cargo ? 'done' : i === c.cargo ? 'now' : 'off';
    return `<li class="cr-step is-${st}"><span class="cr-step__i">${x.icon}</span><b>${esc(x.name)}</b><small>${usd(CR.salario(G.S, i))}/mês</small><small class="muted">${x.exp ? `${CR.anos(x.exp)} de carreira` : 'primeiro emprego'}${x.need.length ? ` · ${x.need.map(k => CR.CURSOS[k].icon).join(' ')}` : ''}</small></li>`; }).join('');
  const acao = c.cargo == null ? `<p>Todo imigrante começa de baixo. A empresa de entregas da cidade contrata motoboy com carteira assinada: <b>${usd(CR.salario(G.S, 0))} por mês</b>, pagos no fechamento de cada mês do mundo, e cada mês conta como experiência.</p><button class="btn btn--gold" data-cr="comecar">🛵 começar como motoboy</button>`
    : !f ? '<p class="good"><b>Você chegou ao topo: diretor.</b> Agora é crescer a sua empresa.</p>'
    : f.out.length ? `<p>Próximo cargo: <b>${f.nx.icon} ${esc(f.nx.name)}</b> (${usd(CR.salario(G.S, c.cargo + 1))}/mês). Falta: ${f.out.map(esc).join(' · ')}.</p>`
    : `<p class="good">Você tem a experiência e os diplomas para <b>${esc(f.nx.name)}</b>.</p><button class="btn btn--gold" data-cr="promover">📈 pedir a promoção para ${esc(f.nx.name)}</button>`;
  return `<section class="glass cr-box"><h3>💼 carreira</h3><ol class="cr-ladder">${steps}</ol>${acao}${expHTML(c)}
    <p class="small muted">1 ano de carreira = 12 meses do mundo (1 hora de jogo). O salário entra no fechamento do mês; o trabalho da aba trabalho continua valendo como bico.</p></section>`;
}
function cursosHTML(c) {
  const m = G.S.month || 0;
  return `<section class="glass cr-box"><h3>📚 cursos</h3><p class="small muted">Um curso por vez. A matrícula paga o curso inteiro; no fim vem a prova (${CR.PROVA.n} questões, passa com ${CR.PROVA.passa}). Reprovou: nova prova depois de ${CR.PROVA.espera} mês do mundo, sem pagar de novo.</p>
    <div class="cr-cursos">${Object.entries(CR.CURSOS).map(([k, x]) => { const d = c.dipl[k], cur = c.curso?.k === k, lib = cur && CR.provaLiberada(G.S, c);
      const st = d ? `<span class="tag tag--green">🎓 diploma · nota ${d.nota}/${CR.PROVA.n}</span>`
        : lib ? `<button class="btn btn--gold btn--sm" data-cr="prova">📝 fazer a prova${c.curso.rep ? ` (${c.curso.rep + 1}ª tentativa)` : ''}</button>`
        : cur ? `<span class="tag tag--gold">estudando: ${m < c.curso.fim ? `prova em ${c.curso.fim - m} ${c.curso.fim - m === 1 ? 'mês' : 'meses'}` : `nova prova em ${c.curso.prova - m} mês`}</span>`
        : `<button class="btn btn--glass btn--sm" data-cr="matricular" data-k="${k}" ${c.curso ? 'disabled title="termine o curso atual"' : ''}>matricular · ${usd(CR.precoCurso(G.S, k))}</button>`;
      return `<article class="cr-curso${d ? ' is-done' : cur ? ' is-on' : ''}"><span class="cr-curso__i">${x.icon}</span><div><h4>${esc(x.name)}</h4><small class="muted">${x.meses} meses do mundo · ${usd(CR.precoCurso(G.S, k))}</small></div>${st}</article>`; }).join('')}</div></section>`;
}
function empresaHTML(c) {
  if (!c.emp) {
    if (!CR.podeAbrir(c)) return `<section class="glass cr-box cr-lock"><h3>🚀 sua empresa</h3><p>Para abrir a própria empresa aqui você precisa <b>chegar a diretor</b> (${CR.anos(CR.CARGOS[CR.ABRIR.cargo].exp)} de carreira) e dos diplomas de <b>${CR.ABRIR.need.map(k => esc(CR.CURSOS[k].name)).join('</b> e <b>')}</b>.</p><p class="small muted">Falta: ${CR.faltaAbrir(c).map(esc).join(' · ')}.</p></section>`;
    return `<section class="glass cr-box"><h3>🚀 abra a sua empresa</h3><p>Escolha o nicho. Toda empresa começa com <b>0 clientes</b>: quem traz o primeiro cliente é o anúncio, a propaganda e o marketing.</p>
      <div class="cr-nichos">${Object.entries(CR.NICHOS).map(([k, n]) => `<button class="cr-nicho${abrindo === k ? ' is-on' : ''}" data-cr="nicho" data-k="${k}"><span>${n.icon}</span><b>${esc(n.name)}</b><small>abrir ${usd(n.abre)} · cada cliente paga ${usd(n.ticket)}/mês · anúncio ~${usd(n.cac)} por cliente</small></button>`).join('')}</div>
      ${abrindo ? `<div class="row cr-abrir"><label class="field"><span>nome da empresa</span><input class="input" id="cr-nome" maxlength="32" placeholder="${esc(CR.NICHOS[abrindo].name)} de ${esc(G.S.avatar?.name || 'você')}"></label><button class="btn btn--gold" data-cr="abrir">abrir ${esc(CR.NICHOS[abrindo].name)} · ${usd(CR.NICHOS[abrindo].abre)}</button></div>` : ''}</section>`;
  }
  const e = c.emp, N = CR.NICHOS[e.k], L = e.last;
  return `<section class="glass cr-box cr-emp"><h3>${N.icon} ${esc(e.nome)} <small class="muted">${esc(N.name)} · ${CR.porte(e.cli)}</small></h3>
    <div class="biz-kpis"><span><small>${esc(N.cli)}</small><b>${int(e.cli)}</b></span><span><small>último mês</small><b>${L ? `+${L.novos} / −${L.saem}` : '—'}</b></span>
      <span><small>faturamento</small><b>${L ? `${usd(L.fat)}/mês` : '—'}</b></span><span><small>custos + marketing</small><b class="bad">${L ? `${usd(L.custo)}/mês` : '—'}</b></span>
      <span><small>lucro</small><b class="${L && L.lucro >= 0 ? 'good' : 'bad'}">${L ? usd(L.lucro) : '—'}</b></span><span><small>equipe</small><b>${L ? L.equipe : 0}</b></span><span><small>recorde</small><b>${int(e.best)}</b></span></div>
    ${(() => { const cl = CR.climaDe(L?.k || 0, G.S.money), C = CR.CLIMA[cl]; return C ? `<p class="cr-zero">${C[0]} <b>${C[1]}.</b> ${C[2]}${L?.imposto ? ` <small class="muted">Imposto do mês: ${usd(L.imposto)}.</small>` : ''}</p>` : ''; })()}
    ${e.cli === 0 ? '<p class="cr-zero">🎯 <b>0 clientes.</b> Ponha verba no anúncio: no fechamento do mês o primeiro cliente pode chegar.</p>' : ''}
    <div class="cr-meters"><div><small>força da marca</small><span class="bar"><i style="transform:scaleX(${e.marca.toFixed(3)})"></i></span></div><div><small>reputação</small><span class="bar"><i style="transform:scaleX(${e.rep.toFixed(3)})"></i></span></div></div>
    <h4>verba por mês</h4><div class="cr-verbas">${Object.entries(CR.CANAIS).map(([k, lbl]) => `<label class="field"><span>${lbl}</span><input class="input" type="number" min="0" step="50" inputmode="numeric" data-cr-verba="${k}" value="${e.verba[k]}"><small class="muted">em dólar · ${usd(e.verba[k])}/mês</small></label>`).join('')}</div>
    <p class="small muted">Anúncio traz cliente na hora (~${usd(N.cac)} cada). Propaganda fortalece a marca: o anúncio rende mais e aparece cliente sozinho. Marketing de conteúdo sobe a reputação: menos cancelamento e mais indicação. A verba sai no fechamento do mês; sem caixa, as campanhas param.</p>
    <div class="row"><button class="btn btn--glass btn--sm" data-cr="vender">vender a empresa (${brl(CR.valor(G.S, FX))})</button></div></section>`;
}
function provaHTML() {
  const qs = CR.prova(G.S); if (!qs) return '';
  const k = CR.ensure(G.S).curso.k;
  return `<form class="cr-prova" id="cr-prova"><p class="em-stamp">PROVA FINAL · ${esc(CR.CURSOS[k].name)}</p><p class="small muted">${CR.PROVA.n} questões, passa com ${CR.PROVA.passa} acertos.</p>
    ${qs.map((q, i) => `<fieldset><legend><b>${i + 1}.</b> ${esc(q[0])}</legend>${q[1].map((o, j) => `<label><input type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join('')}</fieldset>`).join('')}
    <div class="row"><button class="btn btn--gold" type="submit">entregar a prova</button><button class="btn btn--glass" type="button" data-cr="fechar">depois</button></div></form>`;
}
export function render() {
  const el = $('#p-estudo'); if (!el) return;
  if (!EM.abroad(G.S)) { el.innerHTML = ''; return; }
  const c = CR.ensure(G.S);
  el.innerHTML = topoHTML(c) + carreiraHTML(c) + cursosHTML(c) + empresaHTML(c);
}
function dlgProva() {
  let d = $('#dlg-prova'); if (!d) { d = document.createElement('dialog'); d.id = 'dlg-prova'; d.className = 'dlg glass'; document.body.append(d); }
  d.innerHTML = provaHTML(); if (!d.innerHTML) return; d.showModal(); d.scrollTop = 0;
}
document.addEventListener('submit', e => {
  if (e.target.id !== 'cr-prova') return; e.preventDefault();
  const f = new FormData(e.target), r = CR.corrigir(G.S, [...Array(CR.PROVA.n).keys()].map(i => f.get(`q${i}`)));
  $('#dlg-prova')?.close(); if (!r) return;
  const N = CR.CURSOS[r.k].name;
  if (r.ok) { note(`diploma: ${N} (nota ${r.nota}/${CR.PROVA.n})`, 0); confetti(120); say(`🎓 Aprovado em ${N}: ${r.nota} de ${CR.PROVA.n}. O diploma é seu.`); }
  else say(`❌ Reprovado em ${N}: ${r.nota} de ${CR.PROVA.n}. Estude mais: nova prova daqui a ${CR.PROVA.espera} mês do mundo.`, true);
  save(); G.render?.();
});
document.addEventListener('change', e => {
  const k = e.target.dataset?.crVerba; if (!k) return;
  CR.verba(G.S, k, e.target.value); save(); G.render?.();
});
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cr]'); if (!b) return;
  const s = G.S, a = b.dataset.cr; let err = null;
  if (a === 'fechar') return $('#dlg-prova')?.close();
  if (a === 'prova') return dlgProva();
  if (a === 'exp') return abrirExp();
  if (a === 'nicho') { abrindo = b.dataset.k; return render(); }
  if (a === 'comecar') { err = CR.comecar(s); if (!err) { note(`${C().city}: contratado como motoboy de entregas (carteira assinada)`, 0); say('🛵 Contratado! O salário de motoboy entra no fechamento de cada mês do mundo.'); } }
  if (a === 'promover') { err = CR.promover(s); if (!err) { const cg = CR.cargo(CR.ensure(s)); note(`${C().city}: promovido a ${cg.name}`, 0); confetti(150); say(`📈 Promovido a ${cg.name}! Salário novo: ${usd(CR.salario(s, CR.ensure(s).cargo))} por mês.`); } }
  if (a === 'matricular') { const x = CR.CURSOS[b.dataset.k]; if (!confirm(`Matricular em ${x.name} por ${usd(CR.precoCurso(s, b.dataset.k))}? Dura ${x.meses} meses do mundo e termina com a prova.`)) return; err = CR.matricular(s, b.dataset.k, FX); if (!err) { note(`curso: matrícula em ${x.name}`, -Math.round(CR.precoCurso(s, b.dataset.k) * (FX.USD || 5))); say(`📚 Matriculado em ${x.name}. A prova fica liberada em ${x.meses} meses do mundo.`); } }
  if (a === 'abrir') { const N = CR.NICHOS[abrindo]; if (!N || !confirm(`Abrir ${N.name} por ${usd(N.abre)}? Começa com 0 clientes.`)) return; err = CR.abrir(s, abrindo, $('#cr-nome')?.value, FX); if (!err) { note(`abertura da empresa ${CR.ensure(s).emp.nome} (${N.name})`, -Math.round(N.abre * (FX.USD || 5))); abrindo = null; confetti(120); say(`🚀 ${CR.ensure(s).emp.nome} está aberta! Agora invista em anúncio para conquistar o primeiro cliente.`); } }
  if (a === 'vender') { if (!confirm(`Vender a empresa por ${brl(CR.valor(s, FX))}?`)) return; const nome = CR.ensure(s).emp?.nome, r = CR.vender(s, FX); err = r.err; if (!err) { note(`venda da empresa ${nome}`, r.value); say(`Empresa vendida por ${brl(r.value)}.`); } }
  if (err) return say(err[0].toUpperCase() + err.slice(1), true);
  save(); G.render?.();
});

// ---------- expediente: o trabalho de verdade de cada cargo (expediente.js) ----------
// motoboy faz entregas no mapa; os cargos de escritório resolvem tarefas da função com cronômetro. Cada tarefa certa paga na hora.
const DICA = { motoboy: 'entregas pela cidade: pegue o pedido no restaurante e leve até a casa 🏠 antes do tempo acabar. Obra 🚧 fecha a rua e semáforo 🚦 segura você',
  aprendiz: 'arquivar documentos, levar café, conferir validade', assistente: 'conferir notas fiscais, agenda e pedidos de compra', analista: 'planilhas, margens e variação das vendas',
  supervisor: 'distribuir o trabalho da equipe e resolver conflitos', gerente: 'decisões de gerente: clientes, equipe, verba e fornecedores', diretor: 'grandes decisões: expansão, investimento, crises' };
const pagaR = s => Math.round(X.pagaTarefa(CR.salario(s, CR.ensure(s).cargo)) * (FX.USD || 5));
function expHTML(c) {
  const cg = CR.cargo(c); if (!cg) return '';
  const e = X.mes(c, G.S.month || 0), resta = X.TAREFAS - e.n;
  return `<div class="cr-exp"><span class="cr-exp__i">${cg.icon}</span><div><b>expediente de ${esc(cg.name)}</b><small>${esc(DICA[cg.k] || '')}.</small>
    <small>Este mês: <b>${e.n}/${X.TAREFAS}</b> tarefas, ${e.ok} certas · cada uma certa paga <b>${brl(pagaR(G.S))}</b>${cg.k === 'motoboy' ? ' + gorjeta por rapidez' : ''} · ${X.BONUS} certas no mês = <b>funcionário do mês</b> (meio salário de bônus no fechamento)${e.pago ? ' ✅' : ''}</small></div>
    <button class="btn btn--gold" data-cr="exp" ${resta ? '' : 'disabled'}>${resta ? (cg.k === 'motoboy' ? '🛵 fazer entregas' : '▶ começar o expediente') : 'expediente do mês feito'}</button></div>`;
}
let ex = null;   // expediente aberto: { k, ganho, feitas, ok, cur (tarefa ou mapa), t0, lim, pen, iv, pos, fim }
const dlgExp = () => { let d = $('#dlg-exp'); if (!d) { d = document.createElement('dialog'); d.id = 'dlg-exp'; d.className = 'dlg glass ex-dlg'; document.body.append(d); d.addEventListener('close', fimExp); } return d; };
function abrirExp() {
  const s = G.S, c = CR.ensure(s), cg = CR.cargo(c); if (!cg) return;
  if (X.mes(c, s.month || 0).n >= X.TAREFAS) return say('Você já fez o expediente deste mês. Volte no próximo mês do mundo.', true);
  ex = { k: cg.k, ganho: 0, feitas: 0, ok: 0, pos: ex?.pos };
  dlgExp().showModal(); proxima();
}
const sobra = () => Math.max(0, ex.lim - (performance.now() - ex.t0) / 1000 - ex.pen);
function proxima() {
  const s = G.S, e = X.mes(CR.ensure(s), s.month || 0);
  if (e.n >= X.TAREFAS) return resumo();
  if (ex.k === 'motoboy') { ex.cur = X.mapa(Math.random, ex.pos); ex.lim = ex.cur.tempo; } else { ex.cur = X.tarefa(ex.k); ex.lim = X.SEG; }
  ex.t0 = performance.now(); ex.pen = 0; ex.msg = ''; ex.fim = false;
  pintar(); clearInterval(ex.iv); ex.iv = setInterval(relogio, 100);
}
function relogio() {
  if (!ex || ex.fim) return;
  const b = $('#ex-bar'), t = sobra(); if (b) { b.style.transform = `scaleX(${(t / ex.lim).toFixed(3)})`; b.classList.toggle('is-low', t < 4); }
  const n = $('#ex-seg'); if (n) n.textContent = `${Math.ceil(t)} s`;
  if (t <= 0) resolver(false, ex.k === 'motoboy' ? '⏰ Demorou demais: o cliente cancelou o pedido.' : '⏰ O tempo acabou.');
}
function pintar() {
  const d = $('#dlg-exp'); if (!d || !ex) return;
  const e = X.mes(CR.ensure(G.S), G.S.month || 0), cg = CR.cargo(CR.ensure(G.S)), num = Math.min(X.TAREFAS, e.n + (ex.fim ? 0 : 1));
  const head = `<div class="ex-head"><b>${cg.icon} ${ex.k === 'motoboy' ? 'entrega' : 'tarefa'} ${num} de ${X.TAREFAS}</b><span class="muted small">ganho hoje <b class="good">${brl(ex.ganho)}</b></span><span id="ex-seg" class="ex-seg">${Math.ceil(sobra())} s</span></div>
    <span class="ex-time"><i id="ex-bar"></i></span>`;
  let body;
  if (ex.k === 'motoboy') {
    const m = ex.cur, cells = [];
    for (let y = 0; y < X.MAPA.H; y++) for (let x = 0; x < X.MAPA.W; x++) { const v = X.celula(m, x, y);
      cells.push(`<button type="button" class="ex-c${X.rua(x, y) ? ' is-rua' : ' is-pred'}${v === '🛵' ? ' is-eu' : ''}${(v === '🏠' && m.tem) || (v === m.food && !m.tem) ? ' is-alvo' : ''}" data-ex-c="${x},${y}" tabindex="-1">${v}</button>`); }
    body = `<p class="ex-ped">${m.tem ? '📦 Pedido na bag: leve até a <b>casa 🏠</b>' : `📲 Novo pedido: busque o ${m.food} no restaurante`}</p>
      <div class="ex-map" style="--w:${X.MAPA.W}">${cells.join('')}</div>
      <div class="ex-pad"><button type="button" class="btn btn--glass" data-ex-mv="0,-1" aria-label="cima">▲</button><button type="button" class="btn btn--glass" data-ex-mv="-1,0" aria-label="esquerda">◀</button><button type="button" class="btn btn--glass" data-ex-mv="0,1" aria-label="baixo">▼</button><button type="button" class="btn btn--glass" data-ex-mv="1,0" aria-label="direita">▶</button></div>
      <p class="muted small">Setas do teclado, WASD, os botões ou toque na rua ao lado da moto.</p>`;
  } else {
    const t = ex.cur;
    body = `<p class="ex-q">${esc(t.t)}</p><div class="ex-ops">${t.ops.map((o, i) => `<button type="button" class="btn btn--glass${ex.fim && i === t.ok ? ' is-certa' : ''}" data-ex-op="${i}" ${ex.fim ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
  }
  d.innerHTML = head + body + `<p class="ex-msg" aria-live="polite">${ex.msg || ''}</p><div class="row"><button type="button" class="btn btn--glass btn--sm" data-ex="sair">encerrar o expediente</button></div>`;
  relogio();
}
function resolver(ok, msg) {
  if (!ex || ex.fim) return; ex.fim = true; clearInterval(ex.iv);
  const s = G.S, e = X.mes(CR.ensure(s), s.month || 0); e.n++; ex.feitas++;
  if (ok) { const base = pagaR(s), g = ex.k === 'motoboy' ? X.gorjeta(base, sobra() / ex.lim) : 0; e.ok++; ex.ok++; s.money += base + g; ex.ganho += base + g;
    ex.msg = `${msg} <b class="good">+${brl(base)}</b>${g ? ` e <b class="good">${brl(g)}</b> de gorjeta` : ''}`; }
  else ex.msg = `<span class="bad">${msg}</span>`;
  if (ex.k === 'motoboy') ex.pos = ex.cur.pos;
  save(); pintar(); setTimeout(() => { if (ex?.k && $('#dlg-exp')?.open) proxima(); }, ok ? 1300 : 1800);
}
function resumo() {
  const e = X.mes(CR.ensure(G.S), G.S.month || 0); clearInterval(ex.iv); ex.fim = true;
  $('#dlg-exp').innerHTML = `<h2>expediente encerrado</h2><p>${ex.ok} de ${ex.feitas} ${ex.k === 'motoboy' ? 'entregas' : 'tarefas'} certas hoje: <b class="good">${brl(ex.ganho)}</b>.</p>
    <p>${e.ok >= X.BONUS ? '🏆 <b>Funcionário do mês!</b> O bônus de meio salário entra no fechamento do mês.' : `Este mês: ${e.ok} certas de ${e.n}. Com ${X.BONUS} certas você vira funcionário do mês.`}</p>
    <div class="row"><button type="button" class="btn btn--gold" data-ex="sair">fechar</button></div>`;
  if (e.ok >= X.BONUS && ex.ok) confetti(120);
}
function fimExp() {
  if (!ex?.k) return; clearInterval(ex.iv);
  if (!ex.fim) { X.mes(CR.ensure(G.S), G.S.month || 0).n++; ex.feitas++; }   // saiu no meio: a tarefa conta como perdida (não dá para fugir da difícil)
  if (ex.feitas) note(`${C().city || 'lá fora'}: expediente de ${CR.cargo(CR.ensure(G.S))?.name}, ${ex.ok} de ${ex.feitas} certas`, ex.ganho);
  ex = { pos: ex.pos }; save(); G.render?.();
}
function mover(dx, dy) {
  if (!ex?.k || ex.fim || ex.k !== 'motoboy') return;
  const r = X.anda(ex.cur, dx, dy);
  if (r === 'bloq') { const m = $('.ex-map'); m?.classList.remove('is-bate'); void m?.offsetWidth; m?.classList.add('is-bate'); return; }
  if (r === 'entregou') return resolver(true, '✅ Entregue!');
  ex.msg = r === 'pegou' ? '📦 Pegou o pedido! Agora para a casa 🏠.' : r === 'sinal' ? `🚦 Sinal fechado: −${String(X.MAPA.SINAL).replace('.', ',')} s` : '';
  if (r === 'sinal') ex.pen += X.MAPA.SINAL;
  pintar();
}
document.addEventListener('keydown', e => {
  if (!ex?.k || ex.fim || ex.k !== 'motoboy' || !$('#dlg-exp')?.open) return;
  const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (d) { e.preventDefault(); mover(...d); }
});
document.addEventListener('click', e => {
  if (!e.target.closest('#dlg-exp')) return;
  const b = e.target.closest('[data-ex-mv],[data-ex-c],[data-ex-op],[data-ex]'); if (!b) return;
  if (b.dataset.ex === 'sair') return $('#dlg-exp').close();
  if (b.dataset.exMv) return mover(...b.dataset.exMv.split(',').map(Number));
  if (b.dataset.exC && ex?.cur?.pos) { const [x, y] = b.dataset.exC.split(',').map(Number), [px, py] = ex.cur.pos; if (Math.abs(x - px) + Math.abs(y - py) === 1) mover(x - px, y - py); return; }
  if (b.dataset.exOp != null && ex?.k && !ex.fim) { const ok = Number(b.dataset.exOp) === ex.cur.ok;
    resolver(ok, ok ? '✅ Certo!' : `❌ Errado. O certo era: ${esc(ex.cur.ops[ex.cur.ok])}.`); }
});
