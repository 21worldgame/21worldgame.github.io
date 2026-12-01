// Aba "equipe": funcionários ativos no topo (com demitir) e a agência de contratação embaixo.
// O relatório do contador (contador-ui.js) aparece logo abaixo quando ele está na equipe.
import * as SF from './staff.js';
import * as CT from './contador.js';
import * as CTU from './contador-ui.js';
import * as AD from './advogado.js';
import * as MC from './mecanico.js';
import * as Auth from './auth.js';
import * as L from './logic.js';
import { avatarSVG } from './avatar.js';
import { G, $, esc, brl, say, save, note } from './store.js';

const stars = n => '★★★★★'.slice(0, n) + '☆☆☆☆☆'.slice(0, 5 - n);
const price = (s, x, worth) => (x.id === 'contador' ? `a partir de ${brl(CT.quote(worth, 'mensal'))}/mês` : x.price || '');

export function render() {
  const el = $('#eq-active'); if (!el) return;
  const s = G.S, worth = L.netWorth(s), act = SF.active(s);
  // funcionários ativos
  el.innerHTML = `<div class="eq-sec__h"><h3>funcionários ativos <small class="muted">${act.length} ${act.length === 1 ? 'contratado' : 'contratados'}</small></h3>${act.length ? `<span class="small">folha da equipe: <b class="bad">${brl(SF.payroll(s, worth))}</b> por mês</span>` : ''}</div>`
    + (act.length ? `<div class="eq-actives">${act.map(x => { const c = SF.contract(s, x.id, worth);
      return `<article class="eq-on glass"><span class="eq-on__av">${avatarSVG(x.look, { label: x.name })}</span>
        <div class="eq-on__b"><b>${esc(x.name)}</b><span class="eq-role">${esc(x.role)} · <span class="good">trabalhando</span></span>
          <span class="small">plano ${esc(c?.plan || '')} · ${c ? `${brl(c.cost)}${c.per === 'mês' ? '/mês' : ' pago'}` : ''} · ${esc(c?.until || '')}</span></div>
        <div class="eq-on__a">${x.id === 'contador' ? '<a class="btn btn--gold btn--sm" href="#ct-body" data-eq="open">ver relatório</a>' : x.id === 'advogado' ? '<a class="btn btn--gold btn--sm" href="#eq-adv" data-eq="adv">ver o processo</a>' : ''}<button class="btn btn--glass btn--sm" data-eq="fire" data-id="${x.id}">demitir</button></div></article>`; }).join('')}</div>`
      : '<p class="eq-empty glass">Ninguém trabalhando para você ainda. Contrate o primeiro funcionário na agência abaixo.</p>');
  // agência
  $('#eq-hire').innerHTML = `<div class="eq-sec__h"><h3>agência de funcionários</h3><span class="small muted">mais profissionais chegando em breve</span></div><div class="eq-grid">${SF.STAFF.map(x => { const on = SF.isActive(s, x.id);
    return `<article class="eq-card glass${x.soon ? ' is-soon' : ''}${on ? ' is-on' : ''}"><div class="eq-card__top"><span class="eq-card__av">${avatarSVG(x.look, { label: x.name })}</span>${x.soon ? '<span class="eq-tag">em breve</span>' : on ? '<span class="eq-tag eq-tag--on">na sua equipe</span>' : '<span class="eq-tag eq-tag--new">disponível</span>'}</div>
      <div class="eq-card__b"><span class="eq-role">${esc(x.role)}</span><h4>${esc(x.name)}</h4><span class="eq-stars" aria-label="${x.stars} estrelas">${stars(x.stars)}</span>
        <p class="small">${esc(x.does)}</p>${x.xp ? `<p class="small muted">${esc(x.xp)}</p>` : ''}
        ${x.soon ? '<button class="btn btn--glass btn--sm" disabled>em breve</button>' : on ? (x.id === 'advogado' ? '<a class="btn btn--glass btn--sm" href="#eq-adv" data-eq="adv">ver o processo</a>' : '<a class="btn btn--glass btn--sm" href="#ct-body" data-eq="open">ver relatório</a>') : x.id === 'mecanico' ? `<p class="eq-price">${brl(MC.salary(worth))} por mês</p><button class="btn btn--gold" data-eq="mec-hire">contratar o mecânico</button>` : x.id === 'advogado' ? `<p class="eq-price">${price(s, x, worth)}</p><a class="btn btn--gold" href="#eq-adv" data-eq="adv">ler o parecer da advogada</a>` : `<p class="eq-price">${price(s, x, worth)}</p><a class="btn btn--gold" href="#ct-body" data-eq="open">ver planos e contratar</a>`}</div></article>`; }).join('')}</div>`;
  CTU.render();
  renderAdv();
}
// cada profissional abre na sua janela, na frente da tela (a da advogada não mostra os planos do contador e vice-versa)
function abrir(v) {
  const d = document.getElementById(`dlg-${v}`); if (!d) return;
  for (const o of document.querySelectorAll('#dlg-adv[open], #dlg-ct[open]')) if (o !== d) o.close();
  render(); if (!d.open) d.showModal(); d.scrollTop = 0;
}
document.addEventListener('click', e => {   // fechar: botão ✕ ou clique fora da janela
  const d = e.target.closest?.('[data-eq-x]')?.closest('dialog') || (e.target.matches?.('#dlg-adv, #dlg-ct') ? e.target : null);
  if (d) d.close();
});

// ---------- advogada: diagnóstico na hora, contrato por mês de processo e o caso enviado ao painel ----------
let advRow = null, advRowAt = 0, advCase = null;
async function advLoad() {
  const sb = Auth.sbClient(), me = Auth.account()?.id; if (!sb || !me || Date.now() - advRowAt < 20000) return;
  advRowAt = Date.now();
  const pend = G.S.staff?.advogado?.pendente;   // contratou sem conexão: manda o caso agora
  if (pend) { const { error } = await sb.from('adv_casos').insert({ name: (G.S.avatar?.name || 'jogador').slice(0, 40), ...pend }); if (!error) { delete G.S.staff.advogado.pendente; save(); } }
  try {
    const [r, c] = await Promise.all([sb.from('emigra').select('*').eq('user_id', me).maybeSingle(), sb.from('adv_casos').select('id,status,answer,at,answered_at').eq('user_id', me).order('at', { ascending: false }).limit(1)]);
    advRow = r.data || null; advCase = c.data?.[0] || null;
  } catch {}
  renderAdv(true);
}
const mins = m => (m < 60 ? `${m} minutos` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
function renderAdv(loaded) {
  const el = $('#eq-adv'); if (!el) return;
  if (!loaded) advLoad();
  const s = G.S, x = SF.byId('advogado'), a = s.staff?.advogado, on = AD.ativo(s), p = AD.plano(s, advRow);
  const num = advCase?.id ? `nº ${new Date(advCase.at).getFullYear()}.21.${String(advCase.id).padStart(5, '0')}` : 'em protocolo';
  const caso = (c, i) => `<li class="adv-caso"><span class="adv-caso__n">${['I', 'II', 'III', 'IV', 'V', 'VI'][i] || i + 1}</span><b>${esc(c.t)}</b><span class="adv-caso__t">${c.meses} ${c.meses === 1 ? 'mês' : 'meses'} no fórum</span><p class="small">${esc(c.d)}</p><p class="small adv-caso__p"><b>a petição pede:</b> ${esc(c.pede)}</p></li>`;
  const head = `<div class="eq-sec__h"><h3>⚖️ Prado &amp; Associados <small class="muted">escritório da ${esc(x.name)}</small></h3><span class="small">honorários: <b>R$ 100 milhões por ano de processo</b>, em parcelas de <b>${brl(AD.FEE)}</b> por mês · a maioria dos processos termina em cerca de 1 ano (12 meses do mundo, ≈ 1 hora)</span></div>`;
  if (on || a?.fim) {
    const sent = a?.fim ? (a.ok ? '✅ <b>Sentença favorável.</b> O juiz do Fórum do 21 World acolheu a petição da Dra. Helena.' : '❌ <b>Pedido indeferido.</b> O juiz do Fórum do 21 World negou a petição.')
      : `📜 <b>Petição protocolada no Fórum do 21 World</b> · processo ${esc(num)} · <span class="good">concluso para o juiz</span>`;
    el.innerHTML = head + `<article class="adv glass"><p>${sent}${advCase?.answer ? `<br><span class="small"><b>despacho do juiz:</b> “${esc(advCase.answer)}”</span>` : ''}</p>
      <div class="adv-nums"><span>duração prevista<b>${a?.meses || 0} meses</b></span><span>honorários pagos<b class="bad">${brl(a?.pago || 0)}</b></span><span>parcelas restantes<b>${on ? `${AD.restam(s)} × ${brl(AD.proxima(s))}` : '—'}</b><small>${on && !AD.restam(s) ? 'tudo pago: aguardando a sentença' : on ? 'uma por mês, no fechamento' : ''}</small></span></div>
      ${a?.parado ? `<p class="bad small">Processo parado no cartório: no último fechamento faltou dinheiro para a parcela. A Dra. Helena volta a despachar quando houver ${brl(AD.proxima(s))} na sua carteira.</p>` : ''}
      <ul class="adv-casos">${(a?.casos || []).map((c, i) => `<li class="adv-caso"><span class="adv-caso__n">${['I', 'II', 'III', 'IV', 'V', 'VI'][i] || i + 1}</span><b>${esc(c.t)}</b></li>`).join('') || '<li class="adv-caso">revisão preventiva da sua pasta</li>'}</ul>
      ${a?.fim ? '<button class="btn btn--glass btn--sm" data-eq="adv-novo">abrir uma nova pasta no escritório</button>' : ''}</article>`;
    return;
  }
  el.innerHTML = head + `<article class="adv glass">
    <p class="adv-parecer"><b>Parecer preliminar.</b> ${p.casos.length ? `“Puxei a sua pasta no cartório, no banco e no consulado. Há <b>${p.casos.length} ${p.casos.length === 1 ? 'pendência' : 'pendências'}</b> pesando contra você. Com a procuração assinada, eu protocolo tudo numa petição só no Fórum do 21 World.”` : '“Puxei a sua pasta no cartório, no banco e no consulado e ela está limpa: nada pesa contra você hoje. Se quiser, faço uma revisão preventiva e deixo tudo registrado no fórum.”'} <span class="muted">— Dra. Helena Prado, OAB/21</span></p>
    ${p.casos.length ? `<ul class="adv-casos">${p.casos.map(caso).join('')}</ul>` : ''}
    <div class="adv-nums"><span>duração do processo<b>${p.meses} ${p.meses === 1 ? 'mês' : 'meses'} do mundo</b><small>≈ ${mins(p.minutos)} de verdade</small></span>
      <span>parcela mensal<b class="good">${brl(p.mensal)}</b><small>${p.meses} parcelas, uma por mês</small></span><span>total do processo<b>${brl(p.custo)}</b><small>${p.casos.length ? `${AD.BASE} meses de estudo e tramitação + ${p.meses - AD.BASE} das pendências` : 'revisão preventiva'}</small></span></div>
    <p class="small muted">“A maioria dos meus processos termina em cerca de 1 ano, e um ano de trabalho custa R$ 100 milhões. Você não paga de uma vez: é uma parcela por mês.” A 1ª parcela sai ao assinar a procuração e as outras no fechamento de cada mês. Sem dinheiro no fechamento, o processo para no cartório e não cobra. Se o juiz sentenciar antes do prazo, as parcelas que faltam não são cobradas. Revogar a procuração para a cobrança, mas as parcelas pagas não voltam.</p>
    <button class="btn btn--gold" data-eq="adv-hire" ${s.money < p.mensal ? 'disabled' : ''}>✍️ assinar a procuração e pagar a 1ª parcela: ${brl(p.mensal)}</button>${s.money < p.mensal ? `<p class="bad small">“Para eu começar, preciso da primeira parcela: ${brl(p.mensal)}.”</p>` : ''}</article>`;
}
async function advHire() {
  const s = G.S, p = AD.plano(s, advRow);
  if (!confirm(`PROCURAÇÃO\n\nNomeio a Dra. Helena Prado (OAB/21) minha advogada para ${p.casos.length ? `as ${p.casos.length} pendências da minha pasta` : 'a revisão preventiva da minha pasta'} no Fórum do 21 World.\n\nDuração prevista: ${p.meses} meses do mundo (≈ ${mins(p.minutos)}).\nHonorários: ${brl(p.custo)} no total (R$ 100 milhões por ano de processo),\nem ${p.meses} parcelas mensais de ${brl(p.mensal)}.\n\nAo assinar, sai só a 1ª parcela: ${brl(p.mensal)}.`)) return;
  const err = AD.contratar(s, p); if (err) return say(err, true);
  note(`Dra. Helena Prado: procuração assinada, parcela 1 de ${p.meses} dos honorários`, -p.mensal); save();
  const sb = Auth.sbClient();
  const { error } = sb ? await sb.from('adv_casos').insert({ name: (G.S.avatar?.name || 'jogador').slice(0, 40), casos: p.casos, meses: p.meses, custo: p.custo }) : { error: 'sem conexão' };
  say(error ? 'Procuração assinada. O fórum está fechado agora: a Dra. Helena protocola a petição assim que abrir.' : `⚖️ A Dra. Helena protocolou a petição no Fórum do 21 World. Duração prevista: ${p.meses} meses.`, !!error);
  if (error) s.staff.advogado.pendente = { casos: p.casos, meses: p.meses, custo: p.custo };
  advRowAt = 0; G.render();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-eq]'); if (!b) return;
  if (b.dataset.eq === 'open') { e.preventDefault(); return abrir('ct'); }
  if (b.dataset.eq === 'adv-hire') return advHire();
  if (b.dataset.eq === 'mec-hire') { const s = G.S, w = L.netWorth(s), q = (s.cars || []).filter(c => c.broken).length; if (!confirm(`Contratar ${SF.byId('mecanico').name} por ${brl(MC.salary(w))} por mês (0,06% do seu patrimônio)? Ele tenta consertar até ${MC.MAX_FIX} máquinas por mês, sem cobrar peça.${q ? ` Você tem ${q} quebrada(s) agora.` : ''}`)) return; const r = MC.hire(s, w); if (typeof r === 'string') return say(r[0].toUpperCase() + r.slice(1), true); note('mecânico contratado: primeiro mês de salário', -r.value); say('Mecânico contratado: os consertos começam no próximo fechamento do mês.'); save(); return G.render(); }
  if (b.dataset.eq === 'adv-novo') { AD.demitir(G.S); save(); advCase = null; return G.render(); }
  if (b.dataset.eq === 'adv') { e.preventDefault(); return abrir('adv'); }
  if (b.dataset.eq === 'fire') {
    const s = G.S, x = SF.byId(b.dataset.id); if (!x) return;
    const back = x.id === 'contador' ? CT.refundOf(s) : 0;
    if (!confirm(`Demitir ${x.name} (${x.role})?${back ? ` Você recebe de volta ${brl(back)} dos meses que não usou (70%).` : ''}`)) return;
    if (x.id === 'contador') { const r = CT.fire(s); if (r.err) return say(r.err, true); if (r.refund) note(`contador demitido: devolução de ${Math.round(CT.FIRE_KEEP * 100)}% dos meses não usados`, r.refund); }
    else if (x.id === 'advogado') AD.demitir(s);
    else if (x.id === 'mecanico') MC.fire(s);
    else if (s.staff) delete s.staff[x.id];
    say(`${x.name} foi demitido${back ? ` e você recebeu ${brl(back)} de volta` : ''}.`); save(); G.render();
  }
});
