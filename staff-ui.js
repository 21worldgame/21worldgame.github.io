// Aba "equipe": funcionários ativos no topo (com demitir) e a agência de contratação embaixo.
// O relatório do contador (contador-ui.js) aparece logo abaixo quando ele está na equipe.
import * as SF from './staff.js';
import * as CT from './contador.js';
import * as CTU from './contador-ui.js';
import * as AD from './advogado.js';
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
        ${x.soon ? '<button class="btn btn--glass btn--sm" disabled>em breve</button>' : on ? (x.id === 'advogado' ? '<a class="btn btn--glass btn--sm" href="#eq-adv" data-eq="adv">ver o processo</a>' : '<a class="btn btn--glass btn--sm" href="#ct-body" data-eq="open">ver relatório</a>') : x.id === 'advogado' ? `<p class="eq-price">${price(s, x, worth)}</p><a class="btn btn--gold" href="#eq-adv" data-eq="adv">ver o meu caso e contratar</a>` : `<p class="eq-price">${price(s, x, worth)}</p><a class="btn btn--gold" href="#ct-body" data-eq="open">ver planos e contratar</a>`}</div></article>`; }).join('')}</div>`;
  CTU.render();
  renderAdv();
}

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
  const caso = c => `<li class="adv-caso"><b>${esc(c.t)}</b><span class="adv-caso__t">${c.meses} ${c.meses === 1 ? 'mês' : 'meses'} de processo</span><p class="small">${esc(c.d)}</p><p class="small muted">pedido ao administrador: ${esc(c.pede)}</p></li>`;
  const head = `<div class="eq-sec__h"><h3>⚖️ ${esc(x.name)} <small class="muted">advogada</small></h3><span class="small"><b>R$ 100 milhões por mês de processo</b> · cada mês do mundo dura ${AD.MONTH_MIN} minutos</span></div>`;
  if (on || a?.fim) {
    const st = advCase?.status || (a?.fim ? (a.ok ? 'resolvido' : 'negado') : 'aberto');
    el.innerHTML = head + `<article class="adv glass"><p>${a?.fim ? (a.ok ? '✅ <b>Caso resolvido pelo administrador.</b>' : '❌ <b>O administrador negou o pedido.</b>') : `📨 <b>Caso enviado ao administrador</b> · situação: <b>${esc(st)}</b>`}${advCase?.answer ? `<br><span class="small">resposta: ${esc(advCase.answer)}</span>` : ''}</p>
      <div class="adv-nums"><span>processo<b>${a?.meses || 0} meses</b></span><span>já pago<b class="bad">${brl(a?.pago || 0)}</b></span><span>falta pagar<b>${on ? `${AD.restam(s)} × ${brl(AD.FEE)}` : '—'}</b></span></div>
      ${a?.parado ? '<p class="bad small">Processo parado: no último fechamento faltou dinheiro para o honorário. Ele volta a andar quando houver R$ 100 milhões na carteira.</p>' : ''}
      <ul class="adv-casos">${(a?.casos || []).map(c => `<li class="adv-caso"><b>${esc(c.t)}</b></li>`).join('') || '<li class="adv-caso">análise geral do perfil</li>'}</ul>
      ${a?.fim ? '<button class="btn btn--glass btn--sm" data-eq="adv-novo">abrir um caso novo</button>' : ''}</article>`;
    return;
  }
  el.innerHTML = head + `<article class="adv glass">
    <p>A Dra. Helena já leu o seu perfil. ${p.casos.length ? `Encontrou <b>${p.casos.length} ${p.casos.length === 1 ? 'questão' : 'questões'}</b>:` : 'Não encontrou nada travando a sua conta agora; o processo seria só a análise geral do perfil.'}</p>
    ${p.casos.length ? `<ul class="adv-casos">${p.casos.map(caso).join('')}</ul>` : ''}
    <div class="adv-nums"><span>tempo do processo<b>${p.meses} ${p.meses === 1 ? 'mês' : 'meses'} do mundo</b><small>≈ ${mins(p.minutos)} de verdade</small></span>
      <span>honorário<b>${brl(AD.FEE)}</b><small>por mês de processo</small></span><span>total do processo<b class="bad">${brl(p.custo)}</b><small>1 mês de análise + ${p.meses - 1} dos casos</small></span></div>
    <p class="small muted">O 1º mês é pago na contratação e os outros saem no fechamento de cada mês. Sem dinheiro no fechamento, o processo fica parado e não cobra. Se o administrador resolver antes, os meses que faltam não são cobrados. Demitir para a cobrança, mas o que já foi pago não volta.</p>
    <button class="btn btn--gold" data-eq="adv-hire" ${s.money < AD.FEE ? 'disabled' : ''}>contratar: pagar ${brl(AD.FEE)} agora e abrir o processo</button>${s.money < AD.FEE ? `<p class="bad small">Você precisa de ${brl(AD.FEE)} na carteira para o primeiro mês.</p>` : ''}</article>`;
}
async function advHire() {
  const s = G.S, p = AD.plano(s, advRow);
  if (!confirm(`Contratar a Dra. Helena Prado?\n\nProcesso: ${p.meses} meses do mundo (≈ ${mins(p.minutos)}).\nHonorário: ${brl(AD.FEE)} por mês de processo.\nTotal: ${brl(p.custo)}.\n\nAgora sai ${brl(AD.FEE)} (1º mês).`)) return;
  const err = AD.contratar(s, p); if (err) return say(err, true);
  note(`advogada: contratação e 1º mês de processo (${p.meses} meses previstos)`, -AD.FEE); save();
  const sb = Auth.sbClient();
  const { error } = sb ? await sb.from('adv_casos').insert({ name: (G.S.avatar?.name || 'jogador').slice(0, 40), casos: p.casos, meses: p.meses, custo: p.custo }) : { error: 'sem conexão' };
  say(error ? 'Advogada contratada. O caso será enviado ao administrador quando a conexão voltar.' : `A Dra. Helena abriu o processo: ${p.meses} meses. O caso já está com o administrador.`, !!error);
  if (error) s.staff.advogado.pendente = { casos: p.casos, meses: p.meses, custo: p.custo };
  advRowAt = 0; G.render();
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-eq]'); if (!b) return;
  if (b.dataset.eq === 'open') { e.preventDefault(); document.getElementById('ct-body')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (b.dataset.eq === 'adv-hire') return advHire();
  if (b.dataset.eq === 'adv-novo') { AD.demitir(G.S); save(); advCase = null; return G.render(); }
  if (b.dataset.eq === 'adv') { e.preventDefault(); document.getElementById('eq-adv')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
  if (b.dataset.eq === 'fire') {
    const s = G.S, x = SF.byId(b.dataset.id); if (!x) return;
    const back = x.id === 'contador' ? CT.refundOf(s) : 0;
    if (!confirm(`Demitir ${x.name} (${x.role})?${back ? ` Você recebe de volta ${brl(back)} dos meses que não usou (70%).` : ''}`)) return;
    if (x.id === 'contador') { const r = CT.fire(s); if (r.err) return say(r.err, true); if (r.refund) note(`contador demitido: devolução de ${Math.round(CT.FIRE_KEEP * 100)}% dos meses não usados`, r.refund); }
    else if (x.id === 'advogado') AD.demitir(s);
    else if (s.staff) delete s.staff[x.id];
    say(`${x.name} foi demitido${back ? ` e você recebeu ${brl(back)} de volta` : ''}.`); save(); G.render();
  }
});
