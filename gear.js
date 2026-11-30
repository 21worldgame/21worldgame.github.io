// Wallmarte (loja > 🏬 Wallmarte): equipamentos para empresas, fazenda e criação.
// per: onde se instala. 'empresa' (provedor, supermercado e redes que dependem de energia), 'mercado' (supermercado), 'banco',
// 'terra' (terra própria; preço por hectare), 'maquina' (trator, caminhão, máquina agrícola; % do preço de tabela), 'conta' (vale
// para a conta inteira) e 'pilha' (compra várias, cada uma soma). Instalado fica em obj.gear[chave] = preço pago (s.storm[chave] na
// conta; s.storm.silo = quantos). Estoque: STOCK por item por dia, igual para todos (supabase/wallmarte.sql).
// Sem imports de propósito: logic, negocios, granja, suinos, pomar, cana, stable e abate consultam daqui sem dependência circular.
export const SECS = { empresas: '🏢 para as suas empresas', fazenda: '🌾 para a fazenda', criacao: '🐄 para a criação e o haras' };
export const STOCK = 5;
const bg = (a, b) => `radial-gradient(circle at 35% 25%, ${a} 0, ${b} 35%, #0b1220 75%)`;
export const GEAR = {
  gen: { sec: 'empresas', per: 'empresa', name: 'gerador de energia', price: 30e6, icon: '🔋', bg: bg('#facc15', '#92400e'), does: 'Instalado em uma empresa: ela segue aberta e faturando quando a luz cai no apagão da tempestade.' },
  rod: { sec: 'empresas', per: 'empresa', name: 'para-raios', price: 20e6, icon: '⚡', bg: bg('#c7d2fe', '#1e3a8a'), does: 'Instalado em uma empresa: o raio não queima a placa, o servidor, o freezer nem o quadro de energia dela. Sem ele, a empresa atingida fica parada até você comprar a peça nova, que custa cerca de 20% do valor dela.' },
  antifurto: { sec: 'empresas', per: 'mercado', name: 'câmeras e antifurto', pct: 0.25, icon: '📹', bg: bg('#fca5a5', '#7f1d1d'), does: 'Instalado em um supermercado: câmeras, etiqueta eletrônica e segurança cortam pela metade a mercadoria perdida com furto e quebra.' },
  biro: { sec: 'empresas', per: 'banco', name: 'birô de crédito 21', pct: 0.15, icon: '📊', bg: bg('#a5b4fc', '#312e81'), does: 'Instalado em um banco: consulta de score antes de cada empréstimo e 40% menos calote.' },
  solar: { sec: 'empresas', per: 'conta', name: 'usina solar compartilhada', price: 6e6, icon: '☀️', bg: bg('#fde047', '#a16207'), does: 'Geração distribuída: os créditos da usina abatem a conta de energia dos seus supermercados, do frigorífico, da granja e dos barracões de suínos (30% mais barata).' },
  pivo: { sec: 'fazenda', per: 'terra', name: 'pivô central de irrigação', perHa: 3500, icon: '💧', bg: bg('#67e8f9', '#155e75'), does: 'Instalado em uma terra: a chance de quebra de safra por seca cai pela metade na soja e no milho plantados nela.' },
  geada: { sec: 'fazenda', per: 'terra', name: 'sistema antigeada do café', perHa: 12000, icon: '❄️', bg: bg('#e0f2fe', '#0c4a6e'), does: 'Instalado em uma terra: ventiladores e aspersão nas noites frias, e o café dessa terra não perde safra para a geada.' },
  brigada: { sec: 'fazenda', per: 'terra', name: 'brigada e caminhão-pipa', perHa: 1500, icon: '🚒', bg: bg('#fdba74', '#9a3412'), does: 'Instalado em uma terra: aceiros, brigadistas e caminhão-pipa na seca (julho a outubro), e o canavial dessa terra não pega fogo.' },
  greening: { sec: 'fazenda', per: 'terra', name: 'monitoramento de greening', perHa: 4000, icon: '🪤', bg: bg('#bef264', '#3f6212'), does: 'Instalado em uma terra: armadilhas, inspeção e erradicação das plantas doentes, e o greening ataca o pomar dela quatro vezes menos.' },
  frota: { sec: 'fazenda', per: 'maquina', name: 'plano de manutenção preventiva', pct: 0.35, icon: '🛠️', bg: bg('#86efac', '#166534'), does: 'Contratado para uma máquina: revisão todo mês e ela não quebra. Sem o plano, cada trator, caminhão ou máquina agrícola tem 3% de chance por mês de quebrar e fica parado, sem dar vantagem, até ir à oficina (15% do valor dela).' },
  silo: { sec: 'fazenda', per: 'pilha', name: 'silo-bolsa', price: 10e6, icon: '🧊', bg: bg('#e2e8f0', '#334155'), does: 'Cada silo-bolsa guarda 3.000 t no campo: mais espaço no armazém, sem vender a colheita com desconto quando o galpão lota. Compre quantos precisar.' },
  bio: { sec: 'criacao', per: 'conta', name: 'kit de biossegurança', price: 4e6, icon: '🧬', bg: bg('#f0abfc', '#701a75'), does: 'Arco de desinfecção, vestiário e controle de visitas na granja e na suinocultura: surto de doença acontece três vezes menos.' },
  fisio: { sec: 'criacao', per: 'conta', name: 'centro de fisioterapia equina', price: 3e6, icon: '🐎', bg: bg('#fcd34d', '#78350f'), does: 'Hidroterapia, laser e veterinário de plantão no haras: animal lesionado no treino ou na prova volta em 1 mês, sem lesão longa.' },
};
export const RESALE = 0.7, SILO_T = 3000;
export const on = (obj, k) => !!obj?.gear?.[k];                                     // instalado nessa empresa / terra / máquina
export const has = (s, k) => (k === 'silo' ? (s?.storm?.silo || 0) > 0 : !!s?.storm?.[k]);   // da conta
export const silos = s => Math.max(0, Math.floor(Number(s?.storm?.silo) || 0));
// preço para instalar em obj (base: preço de tabela da máquina, do supermercado ou do banco)
// v339: preços pensados para pagar a si mesmos em ~100+ meses de jogo (antes o antigeada pagava em ~14, o plano de manutenção em ~33 e o silo-bolsa saía 2x mais barato por tonelada que o armazém)
export function priceOf(k, obj, base = 0) {
  const G = GEAR[k]; if (!G) return 0;
  if (G.perHa) return Math.max(50000, Math.round((Number(obj?.ha) || 0) * G.perHa / 1000) * 1000);
  if (G.pct) return Math.max(20000, Math.round(base * G.pct / 1000) * 1000);
  return G.price;
}
export const priceTxt = k => { const G = GEAR[k]; return G.perHa ? `R$ ${G.perHa.toLocaleString('pt-BR')} por hectare` : G.pct ? `${Math.round(G.pct * 100)}% do preço ${G.per === 'mercado' ? 'do supermercado' : G.per === 'banco' ? 'do banco' : 'da máquina'}` : `R$ ${G.price.toLocaleString('pt-BR')}${G.per === 'conta' ? '' : G.per === 'pilha' ? ' cada' : ` por ${G.per === 'mercado' ? 'supermercado' : G.per === 'banco' ? 'banco' : 'empresa'}`}`; };
// instala: obj = a empresa/terra/máquina (null para conta e pilha). Quem chama confere se obj é alvo válido para o item.
export function install(s, k, obj, price) {
  const G = GEAR[k]; if (!G) return 'equipamento inválido.';
  if (!(price > 0)) return 'preço inválido.';
  if (G.per === 'conta' && has(s, k)) return `você já tem ${G.name}.`;
  if (obj && on(obj, k)) return `${G.name} já está instalado aí.`;
  if (!obj && G.per !== 'conta' && G.per !== 'pilha') return 'escolha onde instalar.';
  if (s.money < price) return `dinheiro insuficiente: custa R$ ${Math.round(price).toLocaleString('pt-BR')}.`;
  s.money -= price; s.storm ??= {};
  if (G.per === 'pilha') { s.storm.silo = silos(s) + 1; (s.storm.siloPaid ??= []).push(price); }
  else if (G.per === 'conta') s.storm[k] = price;
  else (obj.gear ??= {})[k] = price;
  return null;
}
// rescisão: serviço contratado para a conta (usina solar, biossegurança, fisioterapia) pode ser cancelado; a prestadora fica com a multa
// rescisória (o que passa de RESALE) e devolve o resto. É o mesmo valor que o serviço já contava no patrimônio: o patrimônio não muda.
export function rescind(s, k) {
  const G = GEAR[k]; if (!G || G.per !== 'conta' || !has(s, k)) return { err: 'esse contrato não está ativo.' };
  const v = Math.round(paid(s.storm[k]) * RESALE); delete s.storm[k]; s.money += v; return { value: v };
}
// patrimônio: 70% do que foi pago (equipamento instalado não tem revenda)
const paid = v => (typeof v === 'number' && v > 1000 ? v : 0);
export function value(s) {
  let t = 0;
  for (const [k, G] of Object.entries(GEAR)) if (G.per === 'conta') t += paid(s?.storm?.[k]);
  t += (s?.storm?.siloPaid || []).reduce((a, v) => a + paid(v), 0);
  const objs = [...Object.values(s?.biz || {}).filter(Array.isArray).flat(), ...(s?.lands || []), ...(s?.cars || [])];
  for (const o of objs) for (const v of Object.values(o?.gear || {})) t += paid(v);
  return Math.round(t * RESALE);
}
