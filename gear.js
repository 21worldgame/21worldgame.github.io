// Wallmarte (loja > 🏬 Wallmarte): equipamentos que se instalam uma vez e valem para a conta inteira. Ficam em s.storm[chave].
// Sem imports de propósito: logic, negocios, granja, suinos, pomar, cana, stable e abate consultam has() sem dependência circular.
// Cada efeito mora no módulo do risco (procure por has(s, 'chave')). Conta 70% do preço no patrimônio e não tem revenda.
export const SECS = { empresas: '🏢 para as suas empresas', fazenda: '🌾 para a fazenda', criacao: '🐄 para a criação e o haras' };
const bg = (a, b) => `radial-gradient(circle at 35% 25%, ${a} 0, ${b} 35%, #0b1220 75%)`;
export const GEAR = {
  gen: { sec: 'empresas', name: 'gerador de energia', price: 30e6, icon: '🔋', bg: bg('#facc15', '#92400e'), does: 'Liga sozinho quando a luz cai: todas as suas empresas seguem abertas e faturando durante o apagão.' },
  rod: { sec: 'empresas', name: 'para-raios', price: 20e6, icon: '⚡', bg: bg('#c7d2fe', '#1e3a8a'), does: 'Aterramento e para-raios em todas as suas empresas: o raio não queima placa, servidor, freezer nem quadro de energia. Sem ele, a empresa atingida fica parada até você comprar a peça nova, que custa quase o preço da empresa.' },
  solar: { sec: 'empresas', name: 'usina solar no telhado', price: 1.2e6, icon: '☀️', bg: bg('#fde047', '#a16207'), does: 'Placas solares em todos os seus imóveis de trabalho: a conta de energia dos supermercados, do frigorífico, da granja e dos barracões de suínos cai 30%.' },
  antifurto: { sec: 'empresas', name: 'câmeras e antifurto', price: 900000, icon: '📹', bg: bg('#fca5a5', '#7f1d1d'), does: 'Circuito de câmeras, etiqueta eletrônica e segurança nas lojas: os supermercados perdem metade da mercadoria que perdiam com furto e quebra.' },
  biro: { sec: 'empresas', name: 'birô de crédito 21', price: 2e6, icon: '📊', bg: bg('#a5b4fc', '#312e81'), does: 'Consulta de score antes de cada empréstimo: os seus bancos têm 40% menos calote.' },
  pivo: { sec: 'fazenda', name: 'pivô central de irrigação', price: 3e6, icon: '💧', bg: bg('#67e8f9', '#155e75'), does: 'Água na hora certa em todas as suas lavouras: a chance de quebra de safra por seca cai pela metade na soja e no milho.' },
  geada: { sec: 'fazenda', name: 'sistema antigeada do café', price: 2e6, icon: '❄️', bg: bg('#e0f2fe', '#0c4a6e'), does: 'Ventiladores e aspersão nas noites frias: o seu café não perde mais safra para a geada.' },
  brigada: { sec: 'fazenda', name: 'brigada e caminhão-pipa', price: 1.2e6, icon: '🚒', bg: bg('#fdba74', '#9a3412'), does: 'Aceiros, brigadistas e caminhão-pipa na seca (julho a outubro): o seu canavial não pega fogo.' },
  greening: { sec: 'fazenda', name: 'monitoramento de greening', price: 1.5e6, icon: '🪤', bg: bg('#bef264', '#3f6212'), does: 'Armadilhas, inspeção e erradicação das plantas doentes: o greening ataca o pomar quatro vezes menos.' },
  frota: { sec: 'fazenda', name: 'plano de manutenção preventiva da frota', price: 1.5e6, icon: '🛠️', bg: bg('#86efac', '#166534'), does: 'Mecânico do Wallmarte revisa todo mês tratores, caminhões, colheitadeiras e drones: nenhuma máquina da sua frota quebra. Sem o plano, cada máquina tem 3% de chance por mês de quebrar e fica parada, sem dar vantagem, até ir à oficina (15% do valor dela).' },
  silo: { sec: 'fazenda', name: 'silo-bolsa', price: 4e6, icon: '🧊', bg: bg('#e2e8f0', '#334155'), does: 'Bolsas de silagem no campo para 3.000 t: mais espaço no armazém, sem precisar vender a colheita com desconto quando o galpão lota.' },
  bio: { sec: 'criacao', name: 'kit de biossegurança', price: 1e6, icon: '🧬', bg: bg('#f0abfc', '#701a75'), does: 'Arco de desinfecção, vestiário e controle de visitas: surto de doença na granja e nos suínos acontece três vezes menos.' },
  fisio: { sec: 'criacao', name: 'centro de fisioterapia equina', price: 800000, icon: '🐎', bg: bg('#fcd34d', '#78350f'), does: 'Hidroterapia, laser e veterinário de plantão: animal lesionado no treino ou na prova volta em 1 mês, sem lesão longa.' },
};
export const RESALE = 0.7;
export const SILO_T = 3000;
export const has = (s, k) => !!s?.storm?.[k];
export const value = s => Object.keys(GEAR).reduce((t, k) => t + (has(s, k) ? GEAR[k].price * RESALE : 0), 0);
export function buy(s, k) {
  const G = GEAR[k]; if (!G) return 'equipamento inválido.';
  if (has(s, k)) return `você já tem ${G.name}.`;
  if (s.money < G.price) return `dinheiro insuficiente: ${G.name} custa R$ ${G.price.toLocaleString('pt-BR')}.`;
  s.money -= G.price; (s.storm ??= {})[k] = s.month || 1; return null;
}
