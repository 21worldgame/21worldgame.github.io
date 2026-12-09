// Artilharia 21 (jogos > artilharia): duelo de artilharia por turnos contra bots. Original do 21 World (gênero artilharia:
// ângulo, força, vento, terreno que se destrói). Veículos da fazenda e da frota armados; cada vitória em arena paga dinheiro.
// Economia: entrada sai da carteira antes da partida (sair, recarregar ou perder = perde a entrada); vitória paga 1,8x.
// Treino é de graça e paga pouco. Teto de lucro e de partidas por dia (s.art), dificuldade do bot sobe com a entrada.
// Duelo online (1x1 entre jogadores): mesma semente nos dois aparelhos (terreno, vento, quem começa) e cada um manda só
// o que faz na sua vez (posição, ângulo, tiro); a física roda igual nos dois. Vitória online paga um prêmio fixo da casa.
import * as sfx from './sfx.js';
import { G, $, esc, brl, int, say, save, note, today, foraTag } from './store.js';
import { avatarSVG, NPC_LOOKS, BODY } from './avatar.js';

// ---------- regras ----------
export const ARENAS = {
  livre:   { label: 'jogo livre', entry: 0, pay: 0, prize: 0, err: 4.5, txt: 'grátis e sem limite, sem prêmio nem pontos', bot: 'Parceiro de treino', free: true },
  treino:  { label: 'campo de treino', entry: 0,    pay: 0,   prize: 2000, err: 9,   txt: 'para pegar o jeito', bot: 'Peão Zé' },
  varzea:  { label: 'várzea',          entry: 20e3, pay: 1.8, err: 5.5, txt: 'adversário fácil', bot: 'Cabo Tonho' },
  arena:   { label: 'arena 21',        entry: 200e3, pay: 1.8, err: 3,  txt: 'adversário bom de mira', bot: 'Sargento Bigode' },
  coliseu: { label: 'coliseu',         entry: 2e6,  pay: 1.8, err: 1.4, txt: 'adversário de elite: erra pouco', bot: 'Coronel Ferraz' },
  online:  { label: 'duelo online',    entry: 0,    pay: 0,   prize: 10000, online: true },
  amistoso: { label: 'amistoso', entry: 0, pay: 0, prize: 0, online: true, free: true },
  rk1:     { label: 'ranqueada bronze', entry: 100e3, pay: 1.9, online: true, rank: true, err: 7 },
  rk2:     { label: 'ranqueada ouro',   entry: 1e6,   pay: 1.9, online: true, rank: true, err: 6 },
  rk3:     { label: 'ranqueada diamante', entry: 10e6, pay: 1.9, online: true, rank: true, err: 5 },
};
// aposta entre jogadores: cada um paga o valor e quem vence leva 1,9x (5% fica com a casa). Chave bet<valor>, criada quando aparece.
export const BETS = [50e3, 500e3, 5e6, 50e6];
export function arK(ar) {
  const m = /^bet(\d+)$/.exec(String(ar || '')); if (!m) return ARENAS[ar] ? ar : 'online';
  const v = Math.max(10e3, Math.min(100e6, Math.round(Number(m[1]) / 1000) * 1000)), k = `bet${v}`;
  ARENAS[k] ??= { label: `aposta de ${brl(v)}`, entry: v, pay: 1.9, online: true, bet: true }; return k;
}
export const DAY_PAID = 20, DAY_CAP = 2e6, FREE_WINS = 10, RANK_DAY = 30;
// tiros: dmg = dano no centro; r = raio da cratera; kind: single, triple, five, bounce, drill; nowind = vento não pega
// a0..a1 = ângulo mínimo e máximo do canhão
export const VEH = {
  trator:   { label: 'Trator Bombarda', hp: 1000, fuel: 100, col: '#dc2626', txt: 'equilibrado', a0: 5, a1: 85,
    shots: [{ n: 'bala', dmg: 260, r: 34, kind: 'single' }, { n: 'tripla', dmg: 115, r: 22, kind: 'triple' }, { n: 'SAFRA EXPLOSIVA', dmg: 520, r: 66, kind: 'single' }] },
  jipe:     { label: 'Jipe Morteiro', hp: 820, fuel: 160, col: '#4d7c0f', txt: 'leve e rápido, anda muito', a0: 20, a1: 90,
    shots: [{ n: 'morteiro', dmg: 235, r: 30, kind: 'single' }, { n: 'quicante', dmg: 270, r: 34, kind: 'bounce' }, { n: 'RAJADA DE 5', dmg: 125, r: 26, kind: 'five' }] },
  blindado: { label: 'Blindado Rural', hp: 1280, fuel: 70, col: '#64748b', txt: 'muita vida, anda pouco', a0: 0, a1: 70,
    shots: [{ n: 'obus', dmg: 300, r: 40, kind: 'single' }, { n: 'perfurante', dmg: 320, r: 36, kind: 'drill' }, { n: 'BOMBA DE SILO', dmg: 600, r: 82, kind: 'single' }] },
  colhe:    { label: 'Colheitadeira de Guerra', hp: 950, fuel: 100, col: '#eab308', txt: 'tiro que ignora o vento', a0: 15, a1: 88,
    shots: [{ n: 'grão', dmg: 245, r: 32, kind: 'single' }, { n: 'reta (sem vento)', dmg: 215, r: 28, kind: 'single', nowind: true }, { n: 'BROCA GIGANTE', dmg: 540, r: 62, kind: 'drill' }] },
  monster:  { label: 'Monster Truck', hp: 1250, fuel: 110, col: '#7c3aed', txt: 'rodas gigantes: passa por cima de tudo', a0: 10, a1: 80, price: 3e6, climb: 10,
    shots: [{ n: 'pneu bomba', dmg: 280, r: 34, kind: 'bounce' }, { n: 'tripla', dmg: 120, r: 24, kind: 'triple' }, { n: 'ESMAGADOR', dmg: 600, r: 76, kind: 'single' }] },
  hover:    { label: 'Aerobarco', hp: 900, fuel: 200, col: '#0891b2', txt: 'flutua e corre muito', a0: 15, a1: 88, price: 5e6, climb: 12,
    shots: [{ n: 'torpedo', dmg: 250, r: 30, kind: 'single', nowind: true }, { n: 'rajada', dmg: 110, r: 22, kind: 'five' }, { n: 'ONDA DE CHOQUE', dmg: 560, r: 80, kind: 'single' }] },
  mecha:    { label: 'Robô Ceifador', hp: 1500, fuel: 70, col: '#475569', txt: 'o mais blindado do jogo', a0: 0, a1: 80, price: 8e6, climb: 7,
    shots: [{ n: 'canhão', dmg: 300, r: 36, kind: 'single' }, { n: 'perfurante', dmg: 330, r: 34, kind: 'drill' }, { n: 'LASER CEIFADOR', dmg: 640, r: 84, kind: 'drill' }] },
  // garagem: comprados uma vez com dinheiro do jogo (price); mount = montaria (dinossauro); climb = degrau que sobe andando
  moto:     { label: 'Moto Bazuca', hp: 720, fuel: 190, col: '#f97316', txt: 'a mais rápida, pouca blindagem', a0: 10, a1: 80, price: 900e3,
    shots: [{ n: 'foguete', dmg: 240, r: 30, kind: 'single' }, { n: 'quicante', dmg: 255, r: 32, kind: 'bounce' }, { n: 'FOGUETÃO', dmg: 560, r: 62, kind: 'single' }] },
  caminhao: { label: 'Caminhão Canhão', hp: 1400, fuel: 60, col: '#0f766e', txt: 'o mais resistente, quase não anda', a0: 5, a1: 75, price: 1.8e6,
    shots: [{ n: 'obus', dmg: 290, r: 38, kind: 'single' }, { n: 'carga de 5', dmg: 110, r: 24, kind: 'five' }, { n: 'CARGA DE CALCÁRIO', dmg: 640, r: 86, kind: 'single' }] },
  raptor:   { label: 'Raptor', hp: 880, fuel: 175, col: '#65a30d', txt: 'dinossauro ágil: sobe degraus altos', a0: 15, a1: 88, price: 3e6, mount: true, climb: 9,
    shots: [{ n: 'espinho', dmg: 250, r: 30, kind: 'single' }, { n: 'tripla', dmg: 120, r: 22, kind: 'triple' }, { n: 'BOTE DO RAPTOR', dmg: 540, r: 60, kind: 'bounce' }] },
  tricera:  { label: 'Triceratops', hp: 1350, fuel: 90, col: '#b45309', txt: 'dinossauro tanque: chifres de aço', a0: 0, a1: 72, price: 5e6, mount: true, climb: 6,
    shots: [{ n: 'chifrada', dmg: 300, r: 36, kind: 'single' }, { n: 'perfurante', dmg: 300, r: 34, kind: 'drill' }, { n: 'ESTOURO DA MANADA', dmg: 130, r: 30, kind: 'five' }] },
  rex:      { label: 'T-Rex', hp: 1200, fuel: 120, col: '#15803d', txt: 'o rei: o especial mais forte do jogo', a0: 10, a1: 85, price: 12e6, mount: true, climb: 7,
    shots: [{ n: 'rugido', dmg: 270, r: 34, kind: 'single' }, { n: 'quicante', dmg: 280, r: 34, kind: 'bounce' }, { n: 'METEORO', dmg: 660, r: 86, kind: 'single' }] },
  escorpiao: { label: 'Escorpião Gigante', hp: 1150, fuel: 120, col: '#7f1d1d', txt: 'carapaça dura e ferrão que fura o chão', a0: 20, a1: 88, price: 6e6, mount: true, climb: 8,
    shots: [{ n: 'ferrão', dmg: 270, r: 32, kind: 'single' }, { n: 'perfurante', dmg: 300, r: 32, kind: 'drill' }, { n: 'VENENO MORTAL', dmg: 140, r: 32, kind: 'five' }] },
  aranha:   { label: 'Aranha Viúva', hp: 950, fuel: 170, col: '#27272a', txt: 'escala paredões: sobe qualquer degrau', a0: 15, a1: 88, price: 8e6, mount: true, climb: 16,
    shots: [{ n: 'teia', dmg: 250, r: 30, kind: 'bounce' }, { n: 'tripla', dmg: 125, r: 24, kind: 'triple' }, { n: 'NINHO EXPLOSIVO', dmg: 580, r: 70, kind: 'single' }] },
  cobra:    { label: 'Naja Colossal', hp: 1050, fuel: 150, col: '#3f6212', txt: 'bote certeiro: tiro que ignora o vento', a0: 10, a1: 85, price: 10e6, mount: true, climb: 9,
    shots: [{ n: 'bote', dmg: 260, r: 30, kind: 'single', nowind: true }, { n: 'cuspe ácido', dmg: 120, r: 24, kind: 'triple' }, { n: 'ABRAÇO DA NAJA', dmg: 620, r: 74, kind: 'drill' }] },
};
export const owns = (a, k) => !!VEH[k] && (!VEH[k].price || !!a.own?.[k]);
// equipamentos da garagem (visual: aparecem para você e para o adversário; não mudam a física, o duelo online fica igual nos dois aparelhos)
export const GEAR = {
  asas:     { label: 'asas', ic: '🪽', items: {   // fx: partículas que soltam das asas na partida (brilho, faísca, brasa, névoa)
    anjo: { n: 'Asas de anjo', price: 800e3, c: ['#ffffff', '#bae6fd'], fx: { c: '255,255,255', k: 'spark' }, txt: 'penas brancas com brilho de luz' },
    morcego: { n: 'Asas de morcego', price: 1.2e6, c: ['#2e1065', '#7e22ce'], bat: true, fx: { c: '168,85,247', k: 'mist' }, txt: 'membrana roxa que solta névoa sombria' },
    borboleta: { n: 'Asas de borboleta', price: 1.8e6, c: ['#f472b6', '#fde047'], fx: { c: '244,114,182', k: 'spark' }, txt: 'pó de fada cor-de-rosa e dourado' },
    dragao: { n: 'Asas de dragão', price: 4e6, c: ['#7f1d1d', '#f97316'], bat: true, fx: { c: '249,115,22', k: 'ember' }, txt: 'membrana de dragão soltando brasas' },
    cristal: { n: 'Asas de cristal', price: 10e6, c: ['#e0f2fe', '#67e8f9'], glow: true, fx: { c: '165,243,252', k: 'spark' }, txt: 'cristais de gelo brilhando a cada batida' },
    trovao: { n: 'Asas do trovão', price: 14e6, c: ['#1e3a8a', '#facc15'], bat: true, glow: true, fx: { c: '253,224,71', k: 'spark', big: true }, txt: 'membrana elétrica soltando faíscas' },
    trevas: { n: 'Asas das trevas', price: 16e6, c: ['#030712', '#4c1d95'], glow: true, fx: { c: '139,92,246', k: 'mist', big: true }, txt: 'penas negras envoltas em névoa roxa' },
    arcoiris: { n: 'Asas arco-íris', price: 20e6, c: ['#f43f5e', '#22d3ee'], glow: true, fx: { c: '244,114,182', k: 'spark', big: true }, txt: 'penas de todas as cores com pó brilhante' },
    fenix: { n: 'Asas de fênix', price: 8e6, c: ['#f59e0b', '#ef4444'], glow: true, fx: { c: '251,146,60', k: 'ember', big: true }, txt: 'asas de fogo vivo: chamas e brasas o tempo todo' } } },
  pintura:  { label: 'pintura', ic: '🎨', items: {
    gelo: { n: 'Azul gelo', price: 500e3, col: '#38bdf8' }, camuflado: { n: 'Camuflado', price: 400e3, col: '#4d5d2a' }, neon: { n: 'Neon rosa', price: 700e3, col: '#ec4899' },
    carbono: { n: 'Fibra de carbono', price: 1e6, col: '#3f3f46' }, ouro: { n: 'Ouro 24k', price: 5e6, col: '#d4a017' },
    lava: { n: 'Lava', price: 2e6, col: '#b91c1c' }, esmeralda: { n: 'Esmeralda', price: 2e6, col: '#059669' }, real: { n: 'Roxo real', price: 2.5e6, col: '#6d28d9' },
    cromado: { n: 'Cromado', price: 4e6, col: '#cbd5e1' }, galaxia: { n: 'Galáxia', price: 6e6, col: '#312e81' }, arcoiris: { n: 'Arco-íris animado', price: 10e6, col: '#ef4444', anim: true } } },
  aura:     { label: 'auras', ic: '🔥', items: {   // efeito em volta do veículo na partida (tira do ParticleFX em loop)
    anel: { n: 'Anel de fogo', price: 3e6, c: '249,115,22', txt: 'chamas girando em volta do veículo', fx: { n: 'fireShieldBuff', ay: 0.56, s: 150 } },
    dourada: { n: 'Aura dourada', price: 6e6, c: '250,204,21', txt: 'energia dourada subindo como chama', fx: { n: 'animeGoldenAura', ay: 0.74, s: 170 } },
    azul: { n: 'Aura espiritual azul', price: 6e6, c: '96,165,250', txt: 'chamas azuis de energia', fx: { n: 'animeBlueSpiritAura', ay: 0.74, s: 170 } },
    furia: { n: 'Aura de fúria', price: 8e6, c: '239,68,68', txt: 'fogo vermelho com raios', fx: { n: 'animeRedRageAura', ay: 0.74, s: 170 } },
    infernal: { n: 'Fogueira infernal', price: 12e6, c: '234,88,12', txt: 'o chão em chamas por onde passa', fx: { n: 'darkPactAura', ay: 0.7, s: 170 } },
    sombria: { n: 'Chama sombria', price: 9e6, c: '168,85,247', txt: 'fogo roxo e fumaça negra subindo', fx: { n: 'umbralFlame', ay: 0.74, s: 160 } },
    divina: { n: 'Tempestade divina', price: 18e6, c: '253,224,71', txt: 'anéis de ouro girando em volta', fx: { n: 'divineStorm', ay: 0.72, s: 180 } },
    sagrado: { n: 'Fogo sagrado', price: 22e6, c: '254,240,138', txt: 'labareda dourada com círculo de luz', fx: { n: 'holyFire', ay: 0.82, s: 170 } },
    pilar: { n: 'Pilar de poder', price: 15e6, c: '134,239,172', txt: 'coluna de luz verde e branca', fx: { n: 'animePowerUpPillar', ay: 0.82, s: 170, f0: 1, f1: 6 } } } },
  bandeira: { label: 'bandeira', ic: '🚩', items: {
    br: { n: 'Brasil', price: 200e3, f: ['#16a34a', '#facc15', '#1d4ed8'] }, t21: { n: '21 World', price: 300e3, f: ['#111827', '#fbbf24', '#fbbf24'] },
    pirata: { n: 'Pirata', price: 500e3, f: ['#0a0a0a', '#0a0a0a', '#f5f5f5'] }, chamas: { n: 'Chamas', price: 800e3, f: ['#dc2626', '#f97316', '#fde047'] } } },
  poder:    { label: 'poderes', ic: '✨', items: {   // fx: tira em assets/fx (quadros f0..f1, ay = altura do ponto de impacto no quadro, s = tamanho x raio, d = duração)
    fogo: { snd: 'boom', n: 'Bola de fogo', price: 1e6, c: '249,115,22', hue: 190, txt: 'orbe de fogo que explode em chamas', fx: { n: 'fireball', f0: 4, f1: 7, ay: 0.62, s: 3.4, d: 0.5 } },
    gelo: { snd: 'ice', n: 'Nova gélida', price: 1e6, c: '125,211,252', hue: 0, txt: 'anel de cristais de gelo no impacto', fx: { n: 'frostNova', f0: 0, f1: 7, ay: 0.5, s: 3.6, d: 0.8 } },
    veneno: { snd: 'slime', n: 'Nuvem pestilenta', price: 1.5e6, c: '132,204,22', hue: 260, txt: 'nuvem verde que borbulha no chão', fx: { n: 'plagueCloud', f0: 0, f1: 7, ay: 0.62, s: 3.4, d: 1.4, loop: 2 } },
    raio: { snd: 'zap', n: 'Golpe do deus do trovão', price: 2e6, c: '147,197,253', hue: 20, txt: 'um raio cai do céu em cima da explosão', fx: { n: 'thunderGod', f0: 2, f1: 7, ay: 0.84, s: 4.2, d: 0.75 } },
    estrelas: { snd: 'star', n: 'Chuva de estrelas', price: 3e6, c: '196,181,253', hue: 65, txt: 'estrelas despencam em cima do alvo', fx: { n: 'starfallBarrage', f0: 2, f1: 7, ay: 0.72, s: 4.2, d: 0.9 } },
    espirito: { snd: 'boomBig', n: 'Bomba espiritual', price: 4e6, c: '125,211,252', hue: 0, txt: 'esfera de energia que estoura em onda', fx: { n: 'spiritBomb', f0: 2, f1: 7, ay: 0.68, s: 4, d: 0.85 } },
    meteoro: { snd: 'boomBig', n: 'Impacto de meteoro', price: 5e6, c: '239,68,68', hue: 165, txt: 'meteoro em chamas cai e explode', fx: { n: 'meteorStrike', f0: 1, f1: 7, ay: 0.74, s: 4.4, d: 0.9 } },
    fenix: { snd: 'boomBig', n: 'Mergulho da fênix', price: 6e6, c: '251,146,60', hue: 190, txt: 'a fênix mergulha e incendeia o chão', fx: { n: 'phoenixDive', f0: 1, f1: 7, ay: 0.78, s: 4.4, d: 0.9 } },
    chamas: { snd: 'boom', n: 'Inferno de chamas negras', price: 8e6, c: '168,85,247', hue: 80, txt: 'fogo roxo e negro que sobe do chão', fx: { n: 'blackFlame', f0: 1, f1: 7, ay: 0.66, s: 3.8, d: 0.9 } },
    abismo: { snd: 'boomBig', n: 'Erupção do abismo', price: 8e6, c: '217,70,239', hue: 110, txt: 'espinhos de energia rasgam o chão', fx: { n: 'abyssEruption', f0: 1, f1: 7, ay: 0.66, s: 3.8, d: 0.9 } },
    divino: { snd: 'zap', n: 'Golpe divino', price: 4e6, c: '253,224,71', hue: 230, txt: 'um raio dourado desce do céu no alvo', fx: { n: 'divineSmite', f0: 1, f1: 7, ay: 0.8, s: 4.4, d: 0.8 } },
    pilares: { snd: 'boomBig', n: 'Pilares do inferno', price: 5e6, c: '239,68,68', hue: 165, txt: 'colunas de fogo explodem do chão', fx: { n: 'infernoPillars', f0: 1, f1: 7, ay: 0.64, s: 4.4, d: 0.95 } },
    kaboom: { snd: 'boomBig', n: 'KABOOM!', price: 3.5e6, c: '251,146,60', hue: 190, txt: 'explosão de gibi com letreiro', fx: { n: 'comicKaboom', f0: 0, f1: 7, ay: 0.56, s: 3.8, d: 0.9 } },
    dragao: { snd: 'ice', n: 'Dragão de água', price: 6e6, c: '103,232,249', hue: 0, txt: 'um dragão de água mergulha no alvo', fx: { n: 'animeWaterDragon', f0: 1, f1: 6, ay: 0.76, s: 4.2, d: 0.85 } },
    vazio: { snd: 'void', n: 'Colapso do vazio', price: 7e6, c: '192,132,252', hue: 80, txt: 'o espaço implode num globo roxo', fx: { n: 'voidCollapse', f0: 1, f1: 7, ay: 0.5, s: 3.8, d: 0.95 } },
    ultimate: { snd: 'boomBig', n: 'Meteoro supremo', price: 12e6, c: '249,115,22', hue: 190, txt: 'o golpe final: meteoro gigante em chamas', fx: { n: 'animeMeteorUltimate', f0: 1, f1: 6, ay: 0.74, s: 4.8, d: 0.95 } },
    granada: { snd: 'boom', n: 'Granada', price: 600e3, c: '251,191,36', hue: 200, txt: 'estouro seco com fumaça', fx: { n: 'fragGrenade', f0: 0, f1: 5, ay: 0.5, s: 3.2, d: 0.7 } },
    cortes: { snd: 'zap', n: 'Mil cortes', price: 4.5e6, c: '224,242,254', hue: 0, txt: 'lâminas de luz retalham o alvo', fx: { n: 'thousandCuts', f0: 2, f1: 7, ay: 0.5, s: 3.8, d: 0.8 } },
    sagrada: { snd: 'power', n: 'Nova sagrada', price: 5e6, c: '253,224,71', hue: 230, txt: 'anel de luz dourada se abre no chão', fx: { n: 'holyNova', f0: 0, f1: 6, ay: 0.55, s: 4, d: 0.8 } },
    plasma: { snd: 'boomBig', n: 'Explosão de plasma', price: 5.5e6, c: '125,211,252', hue: 0, txt: 'bolha de plasma que estoura em tentáculos', fx: { n: 'plasmaExplosion', f0: 0, f1: 6, ay: 0.5, s: 4, d: 0.8 } },
    detonacao: { snd: 'zap', n: 'Detonação elétrica', price: 6.5e6, c: '165,180,252', hue: 20, txt: 'clarão e raios para todo lado', fx: { n: 'plasmaDetonation', f0: 0, f1: 5, ay: 0.5, s: 4.2, d: 0.8 } },
    almas: { snd: 'void', n: 'Colheita de almas', price: 9e6, c: '129,140,248', hue: 30, txt: 'cúpula de almas azuis prende o alvo', fx: { n: 'soulHarvest', f0: 0, f1: 7, ay: 0.62, s: 4, d: 1.3, loop: 2 } },
    ritual: { snd: 'void', n: 'Ritual carmesim', price: 11e6, c: '239,68,68', hue: 160, txt: 'círculo de sangue pulsando no chão', fx: { n: 'crimsonRitual', f0: 0, f1: 7, ay: 0.7, s: 4, d: 1.3, loop: 2 } },
    espiritual: { snd: 'boomBig', n: 'Chama do espírito', price: 14e6, c: '232,121,249', hue: 100, txt: 'labareda rosa de energia sobe do chão', fx: { n: 'animeAuraFlare', f0: 1, f1: 6, ay: 0.8, s: 4.4, d: 0.9 } },
    buraco: { snd: 'void', n: 'Vórtice de buraco negro', price: 10e6, c: '147,51,234', hue: 85, txt: 'abre um buraco negro girando no alvo', fx: { n: 'blackHoleVortex', f0: 0, f1: 7, ay: 0.5, s: 3.6, d: 1.3, loop: 2 } } } },
  rastro:   { label: 'rastro do tiro', ic: '☄️', items: {
    fogo: { n: 'Rastro de fogo', price: 400e3, c: '249,115,22' }, gelo: { n: 'Rastro de gelo', price: 400e3, c: '125,211,252' },
    ouro: { n: 'Rastro de ouro', price: 1.2e6, c: '250,204,21' }, arco: { n: 'Arco-íris', price: 2.5e6, rainbow: true } } },
};
// compra de veículo, montaria ou equipamento: sai da carteira e vai para o livro-caixa
export function buyGear(s, slot, k) {
  const a = ensure(s), V = slot === 'veh' ? VEH[k] : GEAR[slot]?.items[k]; if (!V || !V.price) return 'item inválido.';
  const own = slot === 'veh' ? (a.own ??= {}) : ((a.gear ??= {})[slot] ??= {}); if (own[k]) return 'você já tem.';
  if (s.money < V.price) return `dinheiro insuficiente: ${brl(V.price)}.`;
  s.money -= V.price; own[k] = 1; note(`artilharia: comprou ${(V.label || V.n).toLowerCase()} na garagem`, -V.price); return null;
}
// sky: céu de cima para baixo; hill: silhueta ao longe; grass/dirt/rock: chão; sea: água do fundo (cair nela = destruído)
// shape: serra (morros), canyon (fenda no meio), ilhas (três ilhas soltas), ponte (dois penhascos e uma ponte de terra), degraus
const MAPS = {
  canavial: { label: 'Canavial ao pôr do sol', sky: ['#312e81', '#c2410c', '#fed7aa'], hill: '#4c1d95', grass: [132, 204, 22], dirt: [133, 77, 40], rock: [87, 60, 46], sea: ['#7c2d12', '#431407'], shape: 'serra', deco: 'farm', sun: '#fb923c' },
  mina:     { label: 'Mina a céu aberto', sky: ['#075985', '#38bdf8', '#e0f2fe'], hill: '#475569', grass: [190, 160, 110], dirt: [150, 88, 52], rock: [100, 90, 84], sea: ['#1c1917', '#0c0a09'], shape: 'canyon', deco: 'mine', sun: '#fef3c7' },
  cafe:     { label: 'Ilhas da serra do café', sky: ['#0369a1', '#7dd3fc', '#ecfeff'], hill: '#15803d', grass: [74, 222, 128], dirt: [110, 62, 34], rock: [80, 70, 64], sea: ['#0ea5e9', '#075985'], shape: 'ilhas', deco: 'mountain', sun: '#fef9c3' },
  salina:   { label: 'Salina de noite', sky: ['#020617', '#1e293b', '#475569'], hill: '#1e293b', grass: [226, 232, 240], dirt: [100, 116, 139], rock: [71, 85, 105], sea: ['#1e3a8a', '#0b1336'], shape: 'degraus', deco: 'night' },
  avenida:  { label: 'Avenida 21 ao entardecer', sky: ['#1e1b4b', '#7e22ce', '#f9a8d4'], hill: '#2e1065', grass: [148, 163, 184], dirt: [82, 82, 110], rock: [55, 65, 81], sea: ['#581c87', '#1e0b3a'], shape: 'ponte', deco: 'city', sun: '#fda4af' },
  deserto:  { label: 'Dunas do deserto', sky: ['#9a3412', '#f59e0b', '#fef3c7'], hill: '#b45309', grass: [234, 196, 120], dirt: [196, 140, 80], rock: [140, 92, 52], sea: ['#a16207', '#713f12'], shape: 'serra', deco: 'desert', sun: '#fff7ed', amb: 'sand' },
  vulcao:   { label: 'Vulcão em erupção', sky: ['#1c0a0a', '#7f1d1d', '#ea580c'], hill: '#3f0d0d', grass: [87, 83, 78], dirt: [92, 55, 42], rock: [41, 37, 36], sea: ['#f97316', '#7c2d12'], shape: 'canyon', deco: 'volcano', amb: 'ash' },
  geleira:  { label: 'Geleira ártica', sky: ['#0c4a6e', '#7dd3fc', '#f0f9ff'], hill: '#94a3b8', grass: [241, 245, 249], dirt: [148, 163, 184], rock: [100, 116, 139], sea: ['#38bdf8', '#0c4a6e'], shape: 'ilhas', deco: 'ice', sun: '#ffffff', amb: 'snow' },
  pantano:  { label: 'Pântano assombrado', sky: ['#020617', '#14532d', '#4d7c0f'], hill: '#052e16', grass: [77, 124, 15], dirt: [63, 47, 32], rock: [41, 37, 30], sea: ['#4d7c0f', '#1a2e05'], shape: 'degraus', deco: 'swamp', amb: 'fireflies' },
  praia:    { label: 'Praia tropical', sky: ['#0369a1', '#38bdf8', '#fef9c3'], hill: '#0e7490', grass: [250, 224, 140], dirt: [214, 170, 100], rock: [161, 110, 50], sea: ['#06b6d4', '#155e75'], shape: 'ilhas', deco: 'beach', sun: '#fef08a' },
  canion:   { label: 'Cânion vermelho', sky: ['#7c2d12', '#fb923c', '#fed7aa'], hill: '#9a3412', grass: [217, 92, 40], dirt: [160, 60, 25], rock: [120, 45, 22], sea: ['#451a03', '#1c0a00'], shape: 'canyon', deco: 'mesa', sun: '#ffedd5', amb: 'sand' },
  tempestade: { label: 'Tempestade elétrica', sky: ['#020617', '#1e1b4b', '#4c1d95'], hill: '#1e1b4b', grass: [52, 211, 153], dirt: [55, 48, 80], rock: [30, 27, 50], sea: ['#312e81', '#0b1336'], shape: 'serra', deco: 'storm', amb: 'rain', vort: 2 },
  outono:   { label: 'Floresta de outono', sky: ['#1e3a8a', '#f59e0b', '#fde68a'], hill: '#7c2d12', grass: [217, 119, 6], dirt: [120, 53, 15], rock: [87, 45, 20], sea: ['#0e7490', '#164e63'], shape: 'ponte', deco: 'autumn', sun: '#fef3c7', amb: 'leaves' },
  cemiterio: { label: 'Cemitério à meia-noite', sky: ['#020617', '#1e1b4b', '#312e81'], hill: '#0f172a', grass: [63, 98, 18], dirt: [55, 45, 40], rock: [35, 30, 30], sea: ['#1e1b4b', '#020617'], shape: 'degraus', deco: 'graveyard', amb: 'bats' },
  neon:     { label: 'Cidade neon', sky: ['#0f0326', '#3b0764', '#be185d'], hill: '#1e0533', grass: [34, 211, 238], dirt: [49, 46, 80], rock: [30, 27, 60], sea: ['#7e22ce', '#1e0b3a'], shape: 'ponte', deco: 'neon', amb: 'rain' },
  lua:      { label: 'Base lunar', sky: ['#000000', '#020617', '#0f172a'], hill: '#334155', grass: [203, 213, 225], dirt: [148, 163, 184], rock: [100, 116, 139], sea: ['#0f172a', '#000000'], shape: 'ilhas', deco: 'moon', amb: 'sparkle' },
  cristais: { label: 'Caverna de cristais', sky: ['#1e1b4b', '#4c1d95', '#7c3aed'], hill: '#2e1065', grass: [192, 132, 252], dirt: [76, 29, 149], rock: [46, 16, 101], sea: ['#7c3aed', '#2e1065'], shape: 'canyon', deco: 'crystal', amb: 'sparkle', vort: 1 },
  cachoeira: { label: 'Cachoeira na selva', sky: ['#064e3b', '#10b981', '#d1fae5'], hill: '#065f46', grass: [34, 197, 94], dirt: [101, 67, 33], rock: [68, 64, 60], sea: ['#0ea5e9', '#075985'], shape: 'serra', deco: 'jungle', sun: '#fef9c3', amb: 'mist' },
  pomar:    { label: 'Pomar das laranjeiras', sky: ['#0e7490', '#67e8f9', '#fefce8'], hill: '#3f6212', grass: [101, 196, 60], dirt: [146, 90, 48], rock: [120, 98, 80], sea: ['#14b8a6', '#115e59'], shape: 'ilhas', deco: 'orchard', sun: '#fde047' },
};
// itens de batalha: comprados na loja do lobby, 3 na mochila, 1 por turno; gasta 1 da mochila quando usa
export const ITEMS = {
  reparo:   { n: 'Kit de reparo', ic: '🔧', price: 120e3, txt: 'recupera 300 de vida' },
  grande:   { n: 'Kit de reparo grande', ic: '🧰', price: 300e3, txt: 'recupera 600 de vida' },
  duplo:    { n: 'Tiro duplo', ic: '⏩', price: 200e3, txt: 'o mesmo tiro sai duas vezes neste turno' },
  reforco:  { n: 'Pólvora reforçada', ic: '💥', price: 150e3, txt: '+35% de dano neste turno' },
  furia:    { n: 'Pólvora de fúria', ic: '🔥', price: 400e3, txt: '+70% de dano neste turno' },
  carga:    { n: 'Carga especial', ic: '⚡', price: 350e3, txt: 'enche o especial ★ na hora' },
  escudo:   { n: 'Escudo de chapa', ic: '🛡️', price: 130e3, txt: 'o próximo dano que você levar cai pela metade' },
  bunker:   { n: 'Bunker', ic: '🏰', price: 450e3, txt: 'o próximo dano que você levar é anulado' },
  calmaria: { n: 'Calmaria', ic: '🍃', price: 90e3, txt: 'zera o vento neste turno' },
  favor:    { n: 'Vento a favor', ic: '🌬️', price: 180e3, txt: 'vira o vento a seu favor neste turno' },
  tanque:   { n: 'Galão extra', ic: '⛽', price: 60e3, txt: 'enche o combustível de novo neste turno' },
};
export const SLOTS = 3;
// compra na loja: dinheiro sai da carteira na hora
export function buyItem(s, k, n = 1) {
  const I = ITEMS[k], a = ensure(s); if (!I || n < 1) return 'item inválido.';
  const cost = I.price * n; if (s.money < cost) return `dinheiro insuficiente: ${brl(cost)}.`;
  s.money -= cost; a.inv[k] = (a.inv[k] || 0) + n; return null;
}

// ---------- conta (s.art) ----------
export function ensure(s) {
  const a = (s.art ??= { day: '', paid: 0, net: 0, free: 0, w: 0, l: 0, earned: 0, streak: 0, best: 0 });
  if (a.day !== today()) Object.assign(a, { day: today(), paid: 0, net: 0, free: 0, onl: 0, rk: 0, fw: 0 });
  a.inv ??= {}; a.bag ??= ['reparo', 'reforco', 'calmaria'];
  a.own ??= {}; a.gear ??= {}; a.eq ??= {};
  for (const k of ['w', 'l', 'earned', 'streak', 'best', 'paid', 'net', 'free']) a[k] = Number(a[k]) || 0;   // garagem: veículos comprados, equipamentos comprados e os equipados   // estoque de itens e os 3 da mochila
  if (a.pts == null) a.pts =Math.max(0, (a.ow || 0) * 25 - (a.ol || 0) * 10 + Math.max(0, (a.w || 0) - (a.ow || 0)) * 2);   // quem jogou antes do ranking começa com o que já ganhou
  return a;
}
// pode entrar? devolve o motivo do não
export function canEnter(s, k) {
  const A = ARENAS[k], a = ensure(s); if (!A) return 'arena inválida.';
  if (!A.entry) return null;
  if (A.rank || A.bet) return (a.rk || 0) >= RANK_DAY ? `limite de ${RANK_DAY} ranqueadas por dia: volte amanhã.` : s.money < A.entry ? `dinheiro insuficiente: a entrada é ${brl(A.entry)}.` : null;
  if (a.paid >= DAY_PAID) return `limite de ${DAY_PAID} partidas pagas por dia: volte amanhã.`;
  if (a.net >= DAY_CAP) return `você já lucrou ${brl(a.net)} hoje (teto de ${brl(DAY_CAP)}): as arenas pagas abrem amanhã.`;
  if (s.money < A.entry) return `dinheiro insuficiente: a entrada é ${brl(A.entry)}.`;
  return null;
}
// cobra a entrada (antes da partida)
export function enter(s, k) {
  const e = canEnter(s, k); if (e) return e;
  const A = ARENAS[k], a = ensure(s);
  if (A.entry) { s.money -= A.entry; if (A.rank || A.bet) a.rk = (a.rk || 0) + 1; else a.paid++; a.net -= A.entry; }
  return null;
}
// fim da partida: paga a vitória
export function finish(s, k, won) {
  const A = ARENAS[k], a = ensure(s); let v = 0;
  if (won) { a.w++; a.streak++; if (A.entry) v = Math.floor(A.entry * A.pay); else if (!A.free && (A.online ? (a.onl || 0) < FREE_WINS : a.free < FREE_WINS)) { v = A.prize; if (A.online) a.onl = (a.onl || 0) + 1; else a.free++; } }
  else { a.l++; a.streak = 0; }
  const pat0 = patOf(a.pts || 0);
  if (!A.free && !A.bet) a.pts = Math.max(0, (a.pts || 0) + (won ? (A.rank ? PTS.rank : A.online ? PTS.online : PTS[k] || 0) : A.rank ? PTS.rankLoss : A.online ? PTS.onlineLoss : 0));
  { const pat1 = patOf(a.pts || 0); if (pat1 > pat0) a.promo = pat1; }
  if (won && !a.fw && k !== 'treino' && !A.free) { a.fw = 1; const b = 50e3; s.money += b; a.earned += b; note('artilharia: bônus da primeira vitória do dia', b); }
  if (v) { s.money += v; a.net += v; a.earned += v; a.best = Math.max(a.best, v - A.entry); }
  return v;
}

// ---------- mundo ----------
const W = 1600, H = 900, GRAV = 0.2, VMAX = 18.5, WIND_K = 0.0032, TURN_S = 20, SEA_Y = H - 46;
let M = null;                       // partida em andamento
let cv, ctx, terr, tctx, solid, raf = 0, last = 0, acc = 0;
const keys = {};
const rnd = (a, b) => a + Math.random() * (b - a);   // só efeito visual
// sorteios que mudam a partida saem da semente (igual nos dois aparelhos no duelo online)
let SR = Math.random;
const seeded = a => () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const srnd = (a, b) => a + SR() * (b - a);
const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
// boca do canhão acima do chão e alvo (centro e meia altura extra): dinossauro é alto
const OY = t => (VEH[t.veh].mount ? -GUN[t.veh][1] : 16), HC = t => (VEH[t.veh].mount ? 44 : 12), HH = t => (VEH[t.veh].mount ? 26 : 0);
const hitD = (t, x, y) => Math.hypot(t.x - x, Math.max(0, Math.abs(t.y - HC(t) - y) - HH(t)));
const isSolid = (x, y) => { x |= 0; y |= 0; return x >= 0 && x < W && y >= 0 && y < H && solid[y * W + x] === 1; };

// colunas de chão de cada formato: lista de [topo, fundo] por x (tudo da semente: igual nos dois aparelhos)
function columns(map) {
  const p = [srnd(0, 6), srnd(0, 6), srnd(0, 6), srnd(0, 6)];
  const wave = (x, a0, a1, a2) => a0 * Math.sin(x * 0.0045 + p[0]) + a1 * Math.sin(x * 0.011 + p[1]) + a2 * Math.sin(x * 0.031 + p[2]);
  const lump = (x, c, w, top, th) => { const u = (x - c) / w; if (Math.abs(u) >= 1) return null; const k = Math.sqrt(1 - u * u);   // ilha: topo levemente abaulado, fundo em ponta de rocha
    return [top - 26 * k + wave(x, 12, 8, 4), top + th * Math.pow(k, 0.8) * (0.8 + 0.2 * Math.sin(x * 0.013 + p[3])) + (16 * Math.sin(x * 0.045 + p[3]) + 7 * Math.sin(x * 0.17)) * k]; };
  const clamp = t => Math.max(H * 0.28, Math.min(SEA_Y - 30, t));
  return x => {
    if (map.shape === 'ilhas') return [lump(x, W * 0.16, W * 0.17, H * 0.58, 260), lump(x, W * 0.5, W * 0.13, H * 0.42, 150), lump(x, W * 0.84, W * 0.17, H * 0.58, 260)].filter(Boolean);
    if (map.shape === 'ponte') {
      const d = Math.abs(x - W / 2);
      if (d > W * 0.13) { const t = clamp(H * 0.55 + wave(x, 55, 30, 10) - Math.max(0, 140 - (d - W * 0.13)) * 0.35); return [[t, H]]; }
      const sag = Math.cos(d / (W * 0.13) * Math.PI / 2) * 24; return [[H * 0.5 + sag, H * 0.5 + sag + 30]];   // ponte de terra fina: dá para derrubar
    }
    let t = clamp(H * 0.6 + wave(x, map.shape === 'serra' ? 95 : 60, 45, 16));
    if (map.shape === 'degraus') t = clamp(Math.round((H * 0.6 + wave(x, 120, 30, 0)) / 56) * 56 + wave(x, 0, 0, 5));
    if (map.shape === 'canyon') { const d = Math.abs(x - W / 2); if (d < 55) return []; if (d < 190) t += (190 - d) * 0.85; }   // fenda no meio: cair aqui é morte
    return [[t, H]];
  };
}
function genTerrain(map) {
  solid = new Uint8Array(W * H);
  const col = columns(map);
  for (let x = 0; x < W; x++) for (const [a, b] of col(x)) for (let y = Math.max(0, a | 0); y < Math.min(H, b); y++) solid[y * W + x] = 1;
  // textura: grama com brilho em cima, terra em camadas que escurece com a profundidade, rocha embaixo das ilhas e contorno escuro
  const img = tctx.createImageData(W, H), d = img.data, [gr, gg, gb] = map.grass, [dr, dg, db] = map.dirt, [rr, rg, rb] = map.rock;
  const run = new Uint16Array(H + 1);
  for (let x = 0; x < W; x++) {
    run[H] = 999; for (let y = H - 1; y >= 0; y--) run[y] = solid[y * W + x] ? Math.min(999, run[y + 1] + 1) : 0;   // distância até o fundo (ilhas)
    let air = -1;
    for (let y = 0; y < H; y++) {
      const i = y * W + x; if (!solid[i]) { air = y; continue; }
      const below = run[y] - 1, dep = y - air, o = i * 4;
      const n = 5 * Math.sin(x * 0.045 + y * 0.018) + 4 * Math.sin(x * 0.012 - y * 0.06 + 1.3) + 3 * Math.sin((x + y * 0.5) * 0.11) * Math.sin(y * 0.09 - x * 0.03) + rnd(-4, 4);   // manchas suaves, sem listra
      const tuft = 11 + 3 * Math.sin(x * 0.21) + 2 * Math.sin(x * 0.057 + 2);   // borda da grama ondulada
      let r, g, b;
      if (dep < 2) { r = gr + 60; g = gg + 50; b = gb + 40; }
      else if (dep < tuft) { r = gr + n; g = gg + n; b = gb + n; }
      else if (dep < tuft + 4) { r = gr * 0.5 + n; g = gg * 0.5 + n; b = gb * 0.45 + n; }
      else {
        const sh = Math.max(0.42, 1 - dep * 0.0022), band = Math.sin(dep * 0.09 + Math.sin(x * 0.01) * 2) * 9;
        const rk = below < 30 ? 1 - below / 30 : 0;   // perto do fundo vira rocha
        r = ((dr + band) * (1 - rk) + rr * rk) * sh + n; g = ((dg + band) * (1 - rk) + rg * rk) * sh + n; b = ((db + band) * (1 - rk) + rb * rk) * sh + n;
      }
      if (below < 3) { r *= 0.45; g *= 0.45; b *= 0.45; }   // contorno de baixo
      if (x > 0 && x < W - 1 && (!solid[i - 1] || !solid[i + 1])) { r *= 0.55; g *= 0.55; b *= 0.55; }   // contorno dos lados
      d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
    }
  }
  tctx.putImageData(img, 0, 0);
  // pedras enterradas e tufos de capim (só enfeite: o chão de verdade é o solid)
  const R = seeded(99);
  tctx.save(); tctx.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 140; i++) {
    const x = R() * W, y = R() * H, s = 4 + R() * 12; if (!isSolid(x, y - 20)) continue;
    tctx.fillStyle = `rgba(${map.rock.map(v => v * 0.8 | 0).join(',')},.85)`; tctx.beginPath(); tctx.ellipse(x, y, s, s * 0.7, R() * 3, 0, 7); tctx.fill();
    tctx.fillStyle = 'rgba(255,255,255,.14)'; tctx.beginPath(); tctx.ellipse(x - s * 0.25, y - s * 0.25, s * 0.45, s * 0.25, 0, 0, 7); tctx.fill();
  }
  tctx.restore();
  const tc = `rgb(${map.grass.map(v => Math.min(255, v + 40)).join(',')})`;
  for (let x = 3; x < W - 3; x += 5 + R() * 9) {
    const y = groundY(x, 0); if (y == null || y > SEA_Y) continue;
    tctx.strokeStyle = tc; tctx.lineWidth = 1.6; tctx.beginPath();
    for (let k = -1; k <= 1; k++) { tctx.moveTo(x + k * 2, y + 1); tctx.lineTo(x + k * 3.5 + R() * 2 - 1, y - 4 - R() * 6); }
    tctx.stroke();
    if (R() < 0.06) { tctx.fillStyle = ['#f472b6', '#facc15', '#f8fafc', '#fb923c'][R() * 4 | 0]; tctx.beginPath(); tctx.arc(x, y - 7, 2.6, 0, 7); tctx.fill(); }   // florzinha
  }
}
// buraco da explosão: tira o chão e queima a borda
function crater(x, y, r) {
  const r2 = r * r;
  for (let yy = Math.max(0, y - r | 0); yy < Math.min(H, y + r + 1); yy++) for (let xx = Math.max(0, x - r | 0); xx < Math.min(W, x + r + 1); xx++) if ((xx - x) ** 2 + (yy - y) ** 2 <= r2) solid[yy * W + xx] = 0;
  tctx.save(); tctx.globalCompositeOperation = 'source-atop'; tctx.fillStyle = 'rgba(20,12,8,.55)'; tctx.beginPath(); tctx.arc(x, y, r + 6, 0, 7); tctx.fill();
  tctx.globalCompositeOperation = 'destination-out'; tctx.beginPath(); tctx.arc(x, y, r, 0, 7); tctx.fill(); tctx.restore();
}
const groundY = (x, from) => { for (let y = Math.max(0, from | 0); y < H; y++) if (isSolid(x, y)) return y; return null; };

// ---------- partida ----------
function tank(id, name, veh, x, bot) {
  const V = VEH[veh]; return { id, name, veh, x, y: (groundY(x, 0) ?? H) - 1, vy: 0, hp: V.hp, max: V.hp, fuel: V.fuel, ang: 45, dir: 1, ss: 0, bot, dead: false, shot: 0, tilt: 0, lastPow: null, flash: 0,
    bag: [], used: false, mul: 1, dual: false, shield: false };
}
const splash = x => { for (let i = 0; i < 30; i++) M.parts.push({ x: x + rnd(-14, 14), y: SEA_Y, vx: rnd(-2.5, 2.5), vy: rnd(-8, -3), life: rnd(0.6, 1.1), c: i % 2 ? '#e0f2fe' : M.map.sea[0], s: rnd(2, 5) }); sfx.boom?.(); };
// usa o item do espaço i da mochila (1 por turno). Também chega do adversário no duelo online.
function useItem(t, i) {
  const k = t.bag[i]; if (!k || t.used || M.phase !== 'aim' || M.t[M.turn] !== t) return false;
  t.bag[i] = null; t.used = true;
  if (k === 'reparo' || k === 'grande') { const v = Math.min(k === 'grande' ? 600 : 300, t.max - t.hp); t.hp += v; M.nums.push({ x: t.x, y: t.y - 40, v: `+${Math.round(v)}`, life: 1.2, heal: true }); }
  if (k === 'duplo') t.dual = true;
  if (k === 'reforco') t.mul = 1.35;
  if (k === 'furia') t.mul = 1.7;
  if (k === 'carga') t.ss = 100;
  if (k === 'bunker') t.shield = 2;
  if (k === 'favor') M.wind = Math.abs(M.wind || 6) * t.dir;
  if (k === 'calmaria') M.wind = 0;
  if (k === 'escudo') t.shield = true;
  if (k === 'tanque') t.fuel = VEH[t.veh].fuel;
  M.parts.push({ x: t.x, y: t.y - 20, ring: true, life: 0.35, r: 30, col: '125,211,252' });
  banner(`${t.name}: ${ITEMS[k].n.toLowerCase()}`); sfx.play('power', 0.5);
  if (t === M.t[M.me] && !t.bot) { const a = ensure(G.S); a.inv[k] = Math.max(0, (a.inv[k] || 0) - 1); save(); }   // gasta da mochila de verdade
  if (M.room && (t === M.t[M.me] || t.relay)) send({ k: 'item', s: seatOfT(t), it: k, x: t.x, ang: t.ang, dir: t.dir, shot: t.shot });
  return true;
}
const pickOf = o => { const k = Object.keys(o); return k[Math.random() * k.length | 0]; };
const botLook = A => ({ ...Object.values(NPC_LOOKS)[Math.random() * Object.keys(NPC_LOOKS).length | 0], ar: A.entry ? cheapGear(A.entry >= 2e6 ? 30 : 15, () => Math.random()) : {} });
const myName = () => G.S.avatar?.name || 'você';
const myLook = () => ({ ...G.S.avatar, ar: { ...ensure(G.S).eq } });   // avatar + equipamentos da garagem (ar): aparece igual no aparelho do adversário
export function start(arena, veh) {
  const s = G.S, err = enter(s, arena); if (err) return say(err, true);
  const A = ARENAS[arena];
  if (A.entry) note(`artilharia: entrada na ${A.label}`, -A.entry);
  save(); G.render?.();
  begin(arena, (Math.random() * 2 ** 31) | 0, 0, [{ name: myName(), veh, look: myLook() }, { name: A.bot, veh: (vs => vs[Math.random() * vs.length | 0])(Object.keys(VEH).filter(k => (VEH[k].price || 0) <= capOf(A.entry >= 2e6 ? 30 : 10))), bot: true, look: botLook(A) }]);
}
// seats: cada um com team (0 esquerda, 1 direita; sem team = alterna), pid (aparelho) e bot; me = índice deste aparelho.
// Sala online: o dono (room.boss) joga pelos jogadores do mundo e manda os lances deles; os outros aparelhos só recebem.
// chão firme para nascer: grosso (não é ponte fina), sem buraco nem beirada por perto e longe de quem já nasceu (3x3, 4x4, 5x5)
const firm = x => { let lo = H, hi = 0; for (let d = -26; d <= 26; d += 6) { const y = groundY(x + d, 0); if (y == null || y > SEA_Y - 30 || !isSolid(x + d, y + 40)) return false; lo = Math.min(lo, y); hi = Math.max(hi, y); } return hi - lo < 48; };
let taken = [];
function spot(tm, want) {
  const a0 = tm ? W / 2 + 90 : 40, a1 = tm ? W - 40 : W / 2 - 90, cand = [];
  for (let x = a0; x <= a1; x += 4) if (firm(x)) cand.push(x);
  if (!cand.length) for (let x = a0; x <= a1; x += 4) { const y = groundY(x, 0); if (y != null && y < SEA_Y) cand.push(x); }
  const score = x => Math.abs(x - want) + (taken.some(o => Math.abs(o - x) < 64) ? 5000 : 0);
  const x = cand.length ? cand.reduce((b, x) => (score(x) < score(b) ? x : b)) : want;
  taken.push(x); return x;
}
function begin(arena, seed, me, seats, room = null, mapKey = null) {
  SR = seeded(seed);
  const keys = Object.keys(MAPS), rk = keys[SR() * keys.length | 0], mk = MAPS[mapKey] ? mapKey : rk, map = MAPS[mk];
  setup();
  genTerrain(map); buildBg(map);
  taken = [];
  const teamOf = i => seats[i].team ?? (i % 2), side = [0, 1].map(tm => seats.map((_, i) => i).filter(i => teamOf(i) === tm));
  const T = seats.map((st, i) => {
    const tm = teamOf(i), list = side[tm], k = list.indexOf(i), m = list.length;
    const x0 = m === 1 ? srnd(180, 330) : 140 + (k + 0.5) * ((W / 2 - 300) / m) + srnd(-22, 22);
    const t = tank(i, st.name, st.veh, spot(tm, tm ? W - x0 : x0), !!st.bot);
    Object.assign(t, { team: tm, dir: tm ? -1 : 1, ang: tm ? 50 : 45, pid: st.pid || null, lv: st.lv || 1, inbox: [], npc: !!st.bot && !!st.npc || !!st.bot && !!room });
    t.look = st.look || Object.values(NPC_LOOKS)[i * 3 % Object.keys(NPC_LOOKS).length]; t.img = face(t.look);
    if (room && i !== me) { if (st.bot && room.boss) t.relay = true; else { t.bot = false; t.remote = true; } }
    if (st.bot && (!room || room.boss)) t.err = st.err ?? Math.max(4.5, 9 - (st.lv || 5) / 4);
    return t;
  });
  // mochila: a minha sai do estoque (cada espaço precisa de uma unidade); bot de arena paga leva itens; o do adversário online chega no uso
  const mine = T[me], a = ensure(G.S), left = { ...a.inv };
  mine.bag = a.bag.slice(0, SLOTS).map(k => (k && left[k] > 0 ? (left[k]--, k) : null));
  for (const t of T) if (t.bot) t.bag = ARENAS[arena].entry || t.relay ? ['reparo', ['reforco', 'escudo', 'duplo'][Math.random() * 3 | 0], 'calmaria'] : [];
  const nV = map.vort ?? (SR() < 0.45 ? 1 : 0), vort = Array.from({ length: nV }, (_, i) => { const x = nV === 1 ? srnd(W * 0.38, W * 0.62) : srnd(W * (0.28 + i * 0.3), W * (0.42 + i * 0.3)); return { i, x, top: 60, bot: Math.min(SEA_Y, (groundY(x, 0) ?? SEA_Y) - 4) }; });
  M = { vort, arena, map, mk, me, room, inbox: [], t: T, turn: T.length === 2 ? (SR() < 0.5 ? 0 : 1) : SR() * T.length | 0, wind: 0, proj: [], parts: [], nums: [], shake: 0, phase: 'aim', left: TURN_S, pow: 0, charging: false, settle: 0, over: false, ai: null, msg: '', msgT: 0, round: 0, sent: 0 };
  newTurn(true);
  if (room) { M.phase = 'wait'; banner('esperando os jogadores…'); }
  $('#ar-stage')?.classList.toggle('is-online', !!room);
  show(true);
  if (!a.help) { a.help = 1; save(); help(true); }   // primeira partida: mostra as teclas
  if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
  sfx.ambient?.(AMB_SND[map.amb] || AMB_SND[map.deco] || 'vento');
  sfx.preload?.('shot', 'shotPow', 'boom', 'boomBig', 'metal', 'punch', 'power', ...new Set(T.map(t => EQ(t.look, 'poder')?.snd).filter(Boolean)));
}
const AMB_SND = { bats: 'noite', sparkle: 'vento', mist: 'ondas', graveyard: 'noite', neon: 'cidade', moon: 'vento', crystal: 'vento', jungle: 'passaros', rain: 'chuva', sand: 'vento', snow: 'vento', ash: 'lava', fireflies: 'noite', leaves: 'passaros', farm: 'passaros', orchard: 'passaros', beach: 'ondas', city: 'cidade', night: 'noite', mine: 'vento', mountain: 'passaros' };
const seatOfT = t => M.t.indexOf(t);
const foeOf = t => M.t.filter(o => o.team !== t.team && !o.dead).sort((a, b) => Math.abs(a.x - t.x) - Math.abs(b.x - t.x))[0];
function newTurn(first) {
  if (!first) { let k = M.turn; do k = (k + 1) % M.t.length; while (M.t[k].dead && k !== M.turn); M.turn = k; }   // próximo vivo, na ordem
  const t = M.t[M.turn]; t.fuel = VEH[t.veh].fuel; t.shot = 0; M.round++;
  Object.assign(t, { used: false, mul: 1, dual: false, shield: false });   // o escudo vale até a próxima vez do dono
  M.wind = Math.round(srnd(-10, 10)); M.left = TURN_S; M.pow = 0; M.charging = false; M.phase = 'aim'; M.ai = t.bot ? planAI(t) : null;
  banner(t === M.t[M.me] ? 'sua vez!' : `vez de ${t.name}`);
}
const banner = txt => { M.msg = txt; M.msgT = 1.6; };

// tiro: ângulo em graus (0 = horizontal), força 0..100
function fire(t, pow) {
  if (M.room && (t === M.t[M.me] || t.relay)) send({ k: 'fire', s: seatOfT(t), x: t.x, y: t.y, ang: t.ang, dir: t.dir, shot: t.shot, pow });
  const S = VEH[t.veh].shots[t.shot], v = Math.max(0.05, pow / 100) * VMAX;
  const angs = S.kind === 'triple' ? [-4, 0, 4] : S.kind === 'five' ? [-6, -3, 0, 3, 6] : [0];
  for (const wait of t.dual ? [0, 45] : [0]) for (const da of angs) { const a = (t.ang + da) * Math.PI / 180; M.proj.push({ x: t.x + t.dir * 14 * Math.cos(a), y: t.y - OY(t) - 14 * Math.sin(a), vx: t.dir * Math.cos(a) * v, vy: -Math.sin(a) * v, S, from: t, mul: t.mul, wait, bounced: false, drill: 0, trail: [] }); }
  if (t.shot === 2) { t.ss = 0; const P = EQ(t.look, 'poder');   // especial: cena (só visual)
    M.dark = { t: 2.4, max: 2.4, c: P?.c || '125,211,252', x: t.x, y: t.y - HC(t), who: t.name, n: (P?.n || VEH[t.veh].shots[2].n).toUpperCase() };
    sfx.play('power', 0.9); M.shake = Math.max(M.shake, 6);
    M.parts.push({ x: t.x, y: t.y - HC(t), fx: true, spr: 'animePowerUpPillar', f0: 1, f1: 6, ay: 0.8, size: 220, life: 0.9, max: 0.9 }); }
  t.lastPow = pow; M.phase = 'fly'; M.charging = false;
  { const P = EQ(t.look, 'poder'), ss = t.shot === 2 || P; sfx.play(ss ? 'shotPow' : 'shot', ss ? 0.5 : 0.45);   // clarão na boca do canhão
    const a = t.ang * Math.PI / 180, mx = t.x + t.dir * 30 * Math.cos(a), my = t.y - OY(t) - 30 * Math.sin(a), c = P?.c || '253,186,116';
    M.parts.push({ x: mx, y: my, fx: true, flash: true, r: ss ? 34 : 22, life: 0.18, max: 0.18, c, c2: '255,255,255' });
    for (let i = 0; i < 8; i++) M.parts.push({ x: mx, y: my, vx: t.dir * rnd(0.5, 3) + rnd(-1, 1), vy: rnd(-1.5, 0.5), life: rnd(0.3, 0.7), c: 'rgba(148,163,184,.7)', s: rnd(3, 6), g: -0.15 }); }
}
function explode(p, x, y) {
  const S = p.S; crater(x, y, S.r); M.shake = Math.min(18, S.r / 4);
  { const P = EQ(p.from.look, 'poder'); if (P?.snd) sfx.play(P.snd, 0.7); else if (S.r > 60) sfx.play('boomBig', 0.7); else sfx.play('boom', 0.55); }
  for (let i = 0; i < 26; i++) M.parts.push({ x, y, vx: rnd(-4, 4), vy: rnd(-6, 1), life: rnd(0.5, 1.2), c: i % 3 ? `rgb(${M.map.dirt.join(',')})` : '#f97316', s: rnd(2, 5) });
  M.parts.push({ x, y, ring: true, life: 0.35, r: S.r });
  boomFx(p, x, y, S.r); if (M.dark && isSS(p)) M.dark.t = Math.min(M.dark.t, 0.3);
  for (const t of M.t) {
    if (t.dead) continue;
    const d = hitD(t, x, y), reach = S.r + 22;
    if (d >= reach) continue;
    const direct = d < 14 && t !== p.from;   // acerto em cheio: +20%
    let dmg = Math.round(S.dmg * (p.mul || 1) * (direct ? 1.2 : 1) * Math.pow(1 - d / reach, 0.6));
    if (t.shield && dmg > 0) { dmg = t.shield === 2 ? 0 : Math.round(dmg / 2); t.shield = false; }
    if (dmg <= 0) continue;
    t.hp = Math.max(0, t.hp - dmg); t.flash = 0.3;
    if (dmg >= 240) { M.shake = Math.max(M.shake, Math.min(30, dmg / 12)); const meHit = t === M.t[M.me]; M.flashFx = { c: meHit ? '239,68,68' : '255,255,255', t: meHit ? 0.45 : 0.25, max: meHit ? 0.45 : 0.25, a: meHit ? 0.42 : 0.22 }; } if (dmg > 40) sfx.play(VEH[t.veh].mount ? 'punch' : 'metal', 0.5);
    M.nums.push({ x: t.x, y: t.y - 40, v: dmg, life: 1.2, self: t === p.from });
    if (direct) banner('acerto em cheio!');
    if (t !== p.from) { p.from.ss = Math.min(100, p.from.ss + dmg / 5); t.ss = Math.min(100, t.ss + dmg / 4); if (dmg > 120) botTalk(t.npc ? 'hurt' : 'hit', 0.18); }
  }
}
function stepProj(p) {
  if (p.wait > 0) { p.wait--; return false; }   // segundo tiro do tiro duplo
  const wind = p.S.nowind ? 0 : M.wind * WIND_K;
  for (let k = 0; k < 2; k++) {
    if (p.spin) { if (spinStep(p)) continue; }
    p.vx += wind / 2; p.vy += GRAV / 2; p.x += p.vx / 2; p.y += p.vy / 2;
    if (p.x < -300 || p.x > W + 300 || p.y > H + 20) return true;
    if (M.vort?.length && vortexHit(p, p.x, p.y)) { sfx.play('zap', 0.4); continue; }
    // acertou um veículo
    for (const t of M.t) if (!t.dead && (t !== p.from || p.trail.length > 12) && hitD(t, p.x, p.y) < 18) { explode(p, p.x, p.y); return true; }
    if (isSolid(p.x, p.y)) {
      if (p.S.kind === 'bounce' && !p.bounced) { p.bounced = true; p.vy = -Math.abs(p.vy) * 0.55; p.vx *= 0.7; p.y -= 3; continue; }
      if (p.S.kind === 'drill' && p.drill < 46) { p.drill += 1; crater(p.x, p.y, 7); continue; }
      explode(p, p.x, p.y); return true;
    }
    if (p.y > SEA_Y + 4) { for (let i = 0; i < 12; i++) M.parts.push({ x: p.x, y: SEA_Y, vx: rnd(-2, 2), vy: rnd(-6, -2), life: rnd(0.4, 0.8), c: '#e0f2fe', s: rnd(2, 4) }); return true; }   // caiu na água
  }
  if (p.trail.push({ x: p.x, y: p.y }) > 40) p.trail.shift();
  return false;
}
// veículo cai quando o chão some; fora da tela = destruído
function physics(t) {
  if (t.dead) return;
  if (!isSolid(t.x, t.y + 1)) { t.vy = Math.min(9, t.vy + GRAV * 1.4); t.y += t.vy; const gy = groundY(t.x, t.y - t.vy); if (gy !== null && gy <= t.y + 1) { t.y = gy - 1; t.vy = 0; } }
  else { t.vy = 0; while (isSolid(t.x, t.y) && t.y > 0) t.y--; }
  if (t.y > SEA_Y + 10) { t.dead = true; t.hp = 0; banner(`${t.name} caiu na água!`); splash(t.x); }
  if (t.hp <= 0) t.dead = true;
  const a = groundY(t.x - 12, t.y - 25) ?? t.y, b = groundY(t.x + 12, t.y - 25) ?? t.y;
  t.tilt += (Math.atan2(b - a, 24) - t.tilt) * 0.3;
}
function move(t, dir) {
  if (t.fuel <= 0) return;
  t.dir = dir; const nx = t.x + dir * 1.1; if (nx < 12 || nx > W - 12) return;
  const up = VEH[t.veh].climb || 5; let ny = t.y; if (isSolid(nx, ny)) { let k = 1; while (k <= up && isSolid(nx, ny - k)) k++; if (k > up) return; ny -= k; }
  t.ph = (t.ph || 0) + 0.16; t.x = nx; t.y = ny; t.fuel = Math.max(0, t.fuel - 0.55);
}

// ---------- bot: simula o tiro com o vento e o terreno de agora e erra conforme a arena ----------
function simulate(t, ang, pow, S) {
  const a = ang * Math.PI / 180, v = pow / 100 * VMAX, wind = S.nowind ? 0 : M.wind * WIND_K;
  let x = t.x + t.dir * 14 * Math.cos(a), y = t.y - OY(t) - 14 * Math.sin(a), vx = t.dir * Math.cos(a) * v, vy = -Math.sin(a) * v;
  const sp = { inV: null };
  for (let i = 0; i < 1600; i++) { vx += wind; vy += GRAV; x += vx; y += vy; if (M.vort?.length) { const q = { x, y, vx, vy, inV: sp.inV }; if (vortexHit(q, x, y)) { while (q.spin) spinStep(q); x = q.x; y = q.y; vx = q.vx; vy = q.vy; } sp.inV = q.inV; } if (x < -300 || x > W + 300 || y > H) return { x, y }; if (isSolid(x, y) && i > 4) return { x, y }; }
  return { x, y };
}
function planAI(t) {
  const foe = foeOf(t); if (!foe) return null;
  const err = t.err ?? ARENAS[M.arena].err ?? 3;
  t.dir = foe.x > t.x ? 1 : -1;
  t.shot = t.ss >= 100 ? 2 : Math.random() < 0.35 ? 1 : 0;
  const S = VEH[t.veh].shots[t.shot];
  let best = null;
  const V = VEH[t.veh];
  for (const ang of [30, 40, 48, 55, 62, 70].map(a => Math.max(V.a0 + 3, Math.min(V.a1 - 3, a)))) for (let pow = 25; pow <= 100; pow += 1) {
    const h = simulate(t, ang, pow, S), c = Math.hypot(h.x - foe.x, h.y - foe.y + 10);
    if (!best || c < best.c) best = { ang, pow, c };
  }
  const ang = Math.round(best.ang + gauss() * err * 0.6), pow = Math.max(10, Math.min(100, best.pow + gauss() * err));
  return { ang: Math.max(V.a0, Math.min(V.a1, ang)), pow, wait: t.npc ? rnd(1.8, 5.5) : rnd(0.8, 1.6), walk: Math.random() < (t.npc ? 0.45 : 0.3) ? rnd(-40, 40) : 0 };
}
function runAI(t, dt) {
  const ai = M.ai; if (!ai || !Number.isFinite(ai.ang) || !Number.isFinite(ai.pow)) return fire(t, 45 + Math.random() * 30);   // sem plano: atira assim mesmo
  ai.spent = (ai.spent || 0) + dt;
  if (ai.spent > (ai.wait0 ??= (ai.wait || 0)) + 9) { M.charging = true; return fire(t, Math.max(10, Math.min(100, ai.pow))); }   // trava de segurança: nunca passa a vez sem atirar
  if (ai.wait > 0) { ai.wait -= dt; return; }
  if (!t.used && t.bag.length) {   // bot de arena: conserta quando está mal, senão às vezes reforça o tiro
    const want = t.hp < t.max * 0.45 ? 'reparo' : Math.random() < 0.3 ? t.bag.find(k => k && k !== 'reparo' && k !== 'calmaria') : null, i = want ? t.bag.indexOf(want) : -1;
    const ok = i >= 0 && useItem(t, i); t.used = true;   // decide uma vez por turno (antes podia ficar tentando)
    if (ok) { ai.wait = 0.5; return; }
  }
  if (Math.abs(ai.walk) > 1 && t.fuel > 0) {
    const d = Math.sign(ai.walk), x0 = t.x; move(t, d); ai.walk -= d * 1.1; t.dir = (foeOf(t)?.x ?? t.x) > t.x ? 1 : -1;
    if (t.x === x0) ai.walk = 0;   // bateu num degrau: para de andar
    if (Math.abs(ai.walk) <= 1) { const n = planAI(t); if (n) Object.assign(ai, { ang: n.ang, pow: n.pow }); ai.walk = 0; ai.wait = 0.4; }
    return;
  }
  const da = ai.ang - t.ang; if (Math.abs(da) > 0.5) { t.ang += Math.max(-1.2, Math.min(1.2, da)); return; }   // chega no ângulo sem passar do ponto
  M.charging = true; M.pow = Math.min(100, M.pow + 70 * dt);
  if (M.pow >= Math.min(100, ai.pow)) fire(t, M.pow);
}

// ---------- ciclo ----------
function update(dt) {
  if (!M) return;
  if (M.msgT > 0) M.msgT -= dt;
  M.shake = Math.max(0, M.shake - dt * 30);
  for (const t of M.t) { physics(t); t.flash = Math.max(0, t.flash - dt); if (t.emoT > 0) t.emoT -= dt; }
  M.parts = M.parts.filter(p => { p.life -= dt; if (p.pull) { p.vx += (p.pull.x - p.x) * 0.02; p.vy += (p.pull.y - p.y) * 0.02; p.vx *= 0.92; p.vy *= 0.92; } if (!p.ring && !p.fx) { p.vy += 0.25 * (p.g ?? 1); p.x += p.vx; p.y += p.vy; } return p.life > 0; });
  M.nums = M.nums.filter(n => { n.life -= dt; n.y -= 0.6; return n.life > 0; });
  if (M.over) return;
  if (M.phase === 'wait') return;
  const t = M.t[M.turn];
  if (M.phase === 'aim') {
    M.left -= dt;
    if (t.bot) runAI(t, dt);
    else if (t.remote) { inbox(t); if (M.left < -25) { banner(`${t.name} sumiu`); t.dead = true; t.hp = 0; M.phase = 'settle'; M.settle = 0.4; } return; }
    else {
      if (keys.left) move(t, -1);
      if (keys.right) move(t, 1);
      const V = VEH[t.veh], sp = keys.fine ? 8 : 40;   // SHIFT segurado: ajuste fino
      if (keys.up) t.ang = Math.min(V.a1, t.ang + sp * dt);
      if (keys.down) t.ang = Math.max(V.a0, t.ang - sp * dt);
      t.ang = Math.max(V.a0, Math.min(V.a1, t.ang));
      if (M.charging) { M.pow = Math.min(100, M.pow + 62 * dt); if (M.pow >= 100) fire(t, 100); }
      if (M.room && M.phase === 'aim' && performance.now() - M.sent > 120) { M.sent = performance.now(); send({ k: 'mv', s: M.me, x: t.x, ang: t.ang, dir: t.dir, shot: t.shot }); }
    }
    if (M.left <= 0 && M.phase === 'aim') { if (M.charging) fire(t, M.pow); else { if (M.room && (t === M.t[M.me] || t.relay)) send({ k: 'skip', s: M.turn, x: t.x, y: t.y, ang: t.ang, dir: t.dir, shot: t.shot }); banner('tempo esgotado'); M.phase = 'settle'; M.settle = 0.6; } }
  } else if (M.phase === 'fly') {
    M.proj = M.proj.filter(p => !stepProj(p));
    if (!M.proj.length) { M.phase = 'settle'; M.settle = 1; }
  } else if (M.phase === 'settle') {
    M.settle -= dt;
    if (M.settle <= 0 && M.t.every(x => x.dead || x.vy === 0)) {
      const alive = M.t.filter(x => !x.dead), teams = new Set(alive.map(x => x.team));
      if (teams.size <= 1) return end(!!alive.length && alive[0].team === M.t[M.me].team);
      newTurn(false);
    }
  }
}
function end(won) {
  M.over = true;
  talkAt = 0; setTimeout(() => botTalk(won ? 'lose' : 'win', 0.7), 1200);
  const s = G.S, A = ARENAS[M.arena], v = finish(s, M.arena, won);
  if (v) note(`artilharia: vitória ${A.online ? `${A.label} contra ${M.t.filter(x => x.team !== M.t[M.me].team).map(x => x.name).join(', ')}` : `na ${A.label}`}`, v);
  if (M.room) { send({ k: 'bye', s: M.me }); const rm = M.room; setTimeout(() => rm.leave?.(), 1500); }
  save(); G.render?.();
  if (won) { sfx.cash?.(v > 1e5); sfx.fanfare?.(); }
  if (A.online && !A.free) { const o = ensure(s); o.ow = (o.ow || 0) + (won ? 1 : 0); o.ol = (o.ol || 0) + (won ? 0 : 1); save(); }
  pushRank();
  const a = ensure(s), el = $('#ar-end');
  el.innerHTML = `<div class="ar-end__box glass"><h3>${won ? '🏆 vitória!' : '💥 derrota'}</h3>
    <p>${won ? (A.free ? 'Vitória! Partida amistosa: sem prêmio e sem pontos.' : v ? `Você recebeu <b class="good">${brl(v)}</b>${A.entry ? ` (entrada de ${brl(A.entry)})` : ''}.` : (A.online ? 'Vitória! Os prêmios dos duelos de hoje já acabaram.' : 'Treino vencido. Os prêmios do treino de hoje já acabaram.')) : A.entry ? `A entrada de ${brl(A.entry)} ficou com a arena.` : 'Faz parte do treino: ajuste a força com o vento.'}</p>
    <p class="muted small">${a.w} vitórias · ${a.l} derrotas${a.streak > 1 ? ` · ${a.streak} seguidas` : ''} · lucro de hoje ${brl(a.net)}</p>
    <div class="ar-end__btns">${A.online ? (M.peer ? '<button class="btn btn--gold" data-ar="rematch">⚔️ pedir revanche</button>' : '') : '<button class="btn btn--gold" data-ar="again">jogar de novo</button>'}<button class="btn btn--glass" data-ar="leave">voltar à sala</button></div><div class="ar-end__rm" id="ar-rm"></div></div>`;
  if (a.promo != null) { const [, pn, pc] = PATS[a.promo]; delete a.promo; save();
    el.querySelector('.ar-end__box')?.insertAdjacentHTML('afterbegin', `<div class="ar-promo" style="--pc:${pc}"><span>🎖️</span><b>PROMOVIDO!</b><small>agora você é <strong>${esc(pn)}</strong></small></div>`);
    setTimeout(() => { sfx.fanfare?.(); sfx.play('power', 0.8); }, 400); say(`🎖️ Promovido a ${pn}!`); }
  el.hidden = false;
}

// ---------- desenho ----------
function setup() {
  cv = $('#ar-cv'); ctx = cv.getContext('2d');
  terr = document.createElement('canvas'); terr.width = W; terr.height = H; tctx = terr.getContext('2d');
  resize();
}
function resize() {
  if (!cv) return;
  const box = cv.parentElement.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
  const full = !!document.fullscreenElement || cv.closest('.is-fs'), sc = Math.min(box.width / W, (full ? box.height : Math.max(240, innerHeight - 150)) / H);   // fora da tela cheia: cabe na altura da janela (celular deitado)
  cv.width = W * sc * dpr; cv.height = H * sc * dpr; cv.style.width = `${W * sc}px`; cv.style.height = `${H * sc}px`;
  cv._k = sc * dpr;
}
// ---------- arte: piloto (o boneco do jogador, avatar.js) e os veículos desenhados à mão ----------
const faces = new Map();
function face(look) {
  if (typeof Image === 'undefined' || !look) return null;
  const k = JSON.stringify(look); if (faces.has(k)) return faces.get(k);
  // o boneco usa as cores do tema (var(--skin-3)...): numa imagem elas não existem, então entram as cores de verdade
  const css = getComputedStyle(document.documentElement);
  let svg = avatarSVG(look, { full: true }).replace(/var\((--[\w-]+)\)/g, (m, v) => css.getPropertyValue(v).trim() || '#999');
  if (!/xmlns=/.test(svg)) svg = svg.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  faces.set(k, img); return img;
}
const mix = (hex, to, a) => { const n = parseInt(hex.slice(1), 16), t = to ? 255 : 0, ch = v => Math.round(v + (t - v) * a); return `rgb(${ch(n >> 16 & 255)},${ch(n >> 8 & 255)},${ch(n & 255)})`; };
const shade = (c, hex, y0, y1) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, mix(hex, 1, 0.3)); g.addColorStop(1, mix(hex, 0, 0.35)); return g; };
function wheel(c, x, y, r, rim = '#9ca3af') {
  c.fillStyle = '#111827'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.strokeStyle = '#374151'; c.lineWidth = Math.max(1, r / 5); c.beginPath(); c.arc(x, y, r - r / 6, 0, 7); c.stroke();
  c.fillStyle = rim; c.beginPath(); c.arc(x, y, r * 0.5, 0, 7); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1; for (let i = 0; i < 5; i++) { const a = i * 1.2566; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.5); c.stroke(); }
  c.fillStyle = '#e5e7eb'; c.beginPath(); c.arc(x, y, r * 0.14, 0, 7); c.fill();
}
// ---------- piloto de lado (perfil virado para a frente do veículo), com as cores e o cabelo do avatar ----------
let cssC = null;
const cv0 = (v, d) => { if (typeof document === 'undefined') return d; cssC ??= getComputedStyle(document.documentElement); return cssC.getPropertyValue(v).trim() || d; };
const SKIN = ['#f6d7b8', '#e9b98f', '#c98b5f', '#8d5a3b', '#5b3a29'], HAIRC = ['#2b1d14', '#5a3a22', '#a0662f', '#d9b25f', '#8a8a8a'];
function riderCols(look) {
  const a = { skin: 3, hairColor: 1, cloth: 1, outfit: 'camiseta', hair: 'curto', beard: 'nenhuma', ...look };
  const suit = a.outfit === 'terno' || a.outfit === 'colete';
  const cl = a.outfit === 'jaleco' ? '#f1f5f9' : a.outfit === 'macacão' ? cv0('--shirt', '#e5e7eb') : cv0(`--cloth-${a.cloth}`, '#2563eb');
  return { a, bx: (BODY[a.body] || BODY.normal).x, skin: cv0(`--skin-${a.skin}`, SKIN[(a.skin - 1) % 5] || SKIN[2]), hair: cv0(`--hair-${a.hairColor}`, HAIRC[(a.hairColor - 1) % 5] || HAIRC[0]),
    cloth: suit ? cv0('--suit', '#1f2937') : a.outfit === 'jaleco' ? '#f1f5f9' : cv0(`--cloth-${a.cloth}`, '#2563eb'), sleeve: ['regata', 'cropped', 'vestido'].includes(a.outfit) ? null : suit ? cv0('--suit', '#1f2937') : cl,
    pants: a.outfit === 'terno' ? cv0('--suit', '#1f2937') : ['vestido', 'macacão', 'agasalho'].includes(a.outfit) ? cv0(`--cloth-${a.cloth}`, '#2563eb') : '#2f3d63', accs: [].concat(a.acc ?? []).filter(x => typeof x === 'string') };
}
// sentado no banco em (x, seatY), virado para a direita; k = escala (1 = cabeça com ~16 px)
function rider(c, x, seatY, look, k = 1, ph = 0) {
  const R = riderCols(look), a = R.a, ink = 'rgba(20,14,10,.75)';
  c.save(); c.translate(x, seatY); c.scale(k, k); c.lineJoin = 'round'; c.lineCap = 'round';
  // perna: coxa para a frente no banco, canela para baixo, bota
  c.strokeStyle = R.pants; c.lineWidth = 6.5; c.beginPath(); c.moveTo(-2, -2); c.lineTo(9, -2); c.lineTo(11, 9); c.stroke();
  c.fillStyle = R.accs.includes('bota de borracha') ? '#1f3a2a' : '#3b2416'; c.beginPath(); c.roundRect(8, 7, 9, 5, 2); c.fill();
  // tronco levemente inclinado para a frente
  c.save(); c.scale(R.bx, 1);   // corpo largo ou fino (raquítico a fisiculturista)
  if ((BODY[a.body] || {}).b) { c.fillStyle = R.cloth; c.beginPath(); c.ellipse(3, -6, 6.5, 5.5, 0, 0, 7); c.fill(); }   // barriga do gordinho
  c.fillStyle = R.cloth; c.strokeStyle = ink; c.lineWidth = 1.1; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-5, -15); c.quadraticCurveTo(-2, -20, 4, -18); c.lineTo(6, -3); c.quadraticCurveTo(2, 1, -6, 0); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.14)'; c.beginPath(); c.moveTo(-4, -15); c.quadraticCurveTo(-1, -18, 2, -17); c.lineTo(-3, -4); c.fill();   // luz no ombro
  if (a.outfit === 'terno') { c.fillStyle = '#e5e7eb'; c.beginPath(); c.moveTo(3, -17); c.lineTo(5.5, -12); c.lineTo(3, -10); c.fill(); }
  if (a.outfit === 'cropped') { c.fillStyle = R.skin; c.beginPath(); c.moveTo(-6, 0); c.lineTo(-5.6, -6); c.lineTo(5.4, -6); c.lineTo(6, -3); c.quadraticCurveTo(2, 1, -6, 0); c.fill(); }
  c.restore();
  // braço esticado segurando o comando, mexe um pouco
  const sw = Math.sin(ph * 2) * 0.8;
  c.strokeStyle = R.sleeve || R.skin; c.lineWidth = 4.2 * Math.min(1.35, Math.max(0.75, R.bx)); c.beginPath(); c.moveTo(0, -15); c.lineTo(6, -9 + sw); c.lineTo(12, -11 + sw); c.stroke();
  if (R.sleeve && ['camiseta', 'blusa', 'camisa de time', 'havaiana', 'polo', 'macacão'].includes(a.outfit)) { c.strokeStyle = R.skin; c.beginPath(); c.moveTo(5, -10 + sw); c.lineTo(12, -11 + sw); c.stroke(); }
  c.fillStyle = R.accs.includes('luvas de colheita') ? '#9a6a35' : R.skin; c.beginPath(); c.arc(12.5, -11 + sw, 2.2, 0, 7); c.fill();
  // pescoço e cabeça de perfil
  c.fillStyle = R.skin; c.fillRect(-0.5, -21, 4, 4);
  c.beginPath(); c.moveTo(-6, -28); c.quadraticCurveTo(-6, -36, 1, -36.5); c.quadraticCurveTo(8, -37, 8.5, -30); c.lineTo(10.5, -27.5); c.lineTo(8.5, -26.5); c.quadraticCurveTo(9, -23, 6, -21.5); c.quadraticCurveTo(-4, -20, -6, -28); c.fill();
  c.strokeStyle = ink; c.lineWidth = 0.9; c.stroke();
  c.fillStyle = 'rgba(0,0,0,.12)'; c.beginPath(); c.ellipse(-0.5, -27.5, 2, 2.6, 0, 0, 7); c.fill();   // orelha
  c.fillStyle = '#1c1917'; c.beginPath(); c.ellipse(5.6, -29.6, 0.9, 1.2, 0, 0, 7); c.fill();   // olho
  c.strokeStyle = R.hair; c.lineWidth = 1; c.beginPath(); c.moveTo(4, -31.8); c.lineTo(7.2, -31.6); c.stroke();   // sobrancelha
  c.strokeStyle = 'rgba(80,30,20,.7)'; c.beginPath(); c.moveTo(6.4, -24.6); c.lineTo(8.4, -24.8); c.stroke();   // boca
  if (a.sex !== 'menina' && a.beard && a.beard !== 'nenhuma') { c.fillStyle = R.hair; c.globalAlpha = a.beard === 'por fazer' ? 0.35 : 0.95; c.beginPath(); if (a.beard === 'bigode') { c.ellipse(7.5, -25.8, 2.2, 0.9, 0, 0, 7); } else { c.moveTo(-1, -26); c.quadraticCurveTo(0, -21, 5, -21); c.quadraticCurveTo(9, -22, 8.8, -25.5); c.lineTo(5, -25); c.quadraticCurveTo(2, -24, 1, -26.5); } c.fill(); c.globalAlpha = 1; }
  // cabelo (atrás e no topo) conforme o estilo
  c.fillStyle = R.hair; const hs = a.hair;
  if (hs !== 'raspado' && hs !== 'boné') { c.beginPath(); c.moveTo(-6.5, -27); c.quadraticCurveTo(-7, -38, 1, -38.5); c.quadraticCurveTo(8.5, -38.5, 9, -32); c.quadraticCurveTo(4, -35, 1, -33); c.quadraticCurveTo(-1, -29, -3, -26); c.closePath(); c.fill(); }
  if (a.sex === 'menina') { c.strokeStyle = '#1c1917'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(6.2, -30.4); c.lineTo(7.4, -31.4); c.stroke(); c.fillStyle = 'rgba(194,24,91,.55)'; c.fillRect(6.2, -25.2, 2.3, 0.9); c.fillStyle = R.hair; }   // cílio e batom
  if (hs === 'cacheado') { for (const [hx, hy] of [[-7, -33], [-4, -38], [2, -39], [7, -36], [-8, -27], [-7, -21]]) { c.beginPath(); c.arc(hx, hy, 3.4, 0, 7); c.fill(); } }
  if (hs === 'rabo de cavalo') { c.beginPath(); c.moveTo(-6, -33); c.quadraticCurveTo(-14, -30, -12, -18); c.quadraticCurveTo(-9, -24, -5, -29); c.fill(); }
  if (hs === 'longo' || hs === 'franja longa') { c.beginPath(); c.moveTo(-6.5, -30); c.quadraticCurveTo(-9, -22, -7, -14); c.lineTo(-3, -16); c.quadraticCurveTo(-4, -22, -2.5, -27); c.fill(); }
  if (hs === 'coque') { c.beginPath(); c.arc(-6, -35, 3.4, 0, 7); c.fill(); }
  if (hs === 'raspado') { c.globalAlpha = 0.45; c.beginPath(); c.moveTo(-6, -29); c.quadraticCurveTo(-6, -37.5, 1, -37.5); c.quadraticCurveTo(7.5, -37.5, 8, -33); c.quadraticCurveTo(1, -35, -6, -29); c.fill(); c.globalAlpha = 1; }
  // chapéu, boné ou capacete
  const hat = R.accs.find(x => /chapéu|boné|capacete/.test(x)) || (hs === 'boné' ? 'boné' : null);
  if (hat) {
    c.strokeStyle = ink; c.lineWidth = 0.9;
    if (/capacete/.test(hat)) { c.fillStyle = '#facc15'; c.beginPath(); c.moveTo(-7.5, -30); c.quadraticCurveTo(-7, -41, 1.5, -41); c.quadraticCurveTo(10, -41, 10, -31); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fef9c3'; c.beginPath(); c.arc(8.5, -35, 1.8, 0, 7); c.fill(); }
    else if (/boné/.test(hat)) { c.fillStyle = /marca/.test(hat) ? '#dc2626' : '#1d4ed8'; c.beginPath(); c.moveTo(-6.5, -31); c.quadraticCurveTo(-6, -40, 1.5, -40); c.quadraticCurveTo(8.5, -40, 8.5, -32); c.closePath(); c.fill(); c.stroke(); c.beginPath(); c.moveTo(7, -32.5); c.lineTo(14, -31.5); c.lineTo(13.5, -30.2); c.lineTo(7, -31); c.fill(); c.stroke(); }
    else { c.fillStyle = /palha/.test(hat) ? '#e5c07b' : /granjeiro/.test(hat) ? '#a16207' : '#7c4a21'; c.beginPath(); c.ellipse(1, -34.5, 12, 2.3, -0.06, 0, 7); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-5, -34.5); c.quadraticCurveTo(-5, -43, 1, -43); c.quadraticCurveTo(7, -43, 7, -34.5); c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(-5, -36.5, 12, 1.6); }
  }
  c.restore();
}
// rosto do piloto num círculo (placa do HUD): recorta a cabeça do avatar inteiro (cabeça em ~100,85 de 200x404)
function pilot(c, x, y, r, img) {
  c.save(); c.beginPath(); c.arc(x, y, r, 0, 7); c.clip();
  if (img?.complete && img.naturalWidth) { const k = r / 48; c.drawImage(img, x - 100 * k, y - 88 * k, 200 * k, 404 * k); }
  else { c.fillStyle = '#d4a373'; c.fill(); }
  c.restore(); c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke();
}
// onde senta o piloto (no veículo) e de onde sai o canhão (só desenho: a física do tiro é a mesma para todos)
const DINO_K = 1.45;   // dinossauros maiores que os veículos
const SEAT = { monster: [-8, -40], hover: [-6, -30], mecha: [-4, -52], escorpiao: [-12, -22], aranha: [-16, -40], cobra: [-22, -18], trator: [-12, -26], jipe: [-9, -22], blindado: [-4, -36], colhe: [6, -38], moto: [-6, -24], caminhao: [-16, -34], raptor: [-6, -38], tricera: [-10, -36], rex: [-8, -47] };
const GUN = { monster: [8, -36], hover: [8, -26], mecha: [8, -46], escorpiao: [2, -42], aranha: [2, -66], cobra: [0, -40], raptor: [6, -60], tricera: [4, -58], rex: [6, -74], moto: [8, -22], caminhao: [8, -30] };
const seatOf = veh => { const [x, y] = SEAT[veh] || [0, -30]; return VEH[veh]?.mount ? [x * DINO_K, y * DINO_K] : [x, y]; };
const EQ = (look, slot) => GEAR[slot].items[look?.ar?.[slot]] || null;
const trailCol = (c, R, x0, x1) => { if (!R.rainbow) return `rgb(${R.c})`; const g = c.createLinearGradient(x0, 0, x1, 0); ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'].forEach((h, i) => g.addColorStop(i / 4, h)); return g; };
// asa de lado: presa nas costas, abre para trás e para cima, bate (far = a asa do outro lado, mais escura e atrás)
function wing(c, x, y, W0, ph, far) {
  const f = Math.sin(ph * 5 + (far ? 0.5 : 0)) * 0.32, [c0, c1] = far ? W0.c.map(h => mixH(h, 0, 0.3)) : W0.c;
  c.save(); c.translate(x, y); c.rotate(-0.15 + f - (far ? 0.25 : 0)); c.scale(far ? 0.88 : 1, far ? 0.88 : 1);
  const g = c.createLinearGradient(0, 0, -46, -30); g.addColorStop(0, c0); g.addColorStop(1, c1); c.fillStyle = g;
  c.shadowColor = c1; c.shadowBlur = W0.glow ? 18 : 9;
  c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1.1;
  if (W0.bat) {   // morcego e dragão: dedos de osso com membrana recortada
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-14, -30, -30, -36); c.lineTo(-50, -26); c.quadraticCurveTo(-42, -22, -44, -14); c.quadraticCurveTo(-34, -14, -32, -6); c.quadraticCurveTo(-22, -8, -18, 0); c.quadraticCurveTo(-10, -4, 0, 4); c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.6; for (const [tx, ty] of [[-50, -26], [-44, -14], [-32, -6], [-18, 0]]) { c.beginPath(); c.moveTo(-30, -36); c.lineTo(tx, ty); c.stroke(); }
    c.fillStyle = '#e5e7eb'; c.beginPath(); c.moveTo(-30, -36); c.lineTo(-33, -41); c.lineTo(-28, -37); c.fill();   // garra da asa
  } else {   // penas: cobertura curva e penas longas em leque
    for (let i = 5; i >= 0; i--) { const L = 30 + i * 4, a0 = -0.25 - i * 0.16; c.beginPath(); c.moveTo(-6 - i * 3, -6 - i * 3.2); c.quadraticCurveTo(-6 - i * 3 + Math.cos(Math.PI + a0) * L * 0.6, -6 - i * 3.2 + Math.sin(Math.PI + a0) * L * 0.6 - 4, -6 - i * 3 + Math.cos(Math.PI + a0) * L, -6 - i * 3.2 + Math.sin(Math.PI + a0) * L);
      c.quadraticCurveTo(-6 - i * 3 + Math.cos(Math.PI + a0) * L * 0.55, -6 - i * 3.2 + Math.sin(Math.PI + a0) * L * 0.55 + 5, -2 - i * 3, -2 - i * 3.2); c.closePath(); c.fill(); c.stroke(); }
    c.beginPath(); c.moveTo(2, 2); c.quadraticCurveTo(-6, -26, -26, -30); c.quadraticCurveTo(-20, -14, -4, 4); c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke();   // cobertura (ombro da asa)
  }
  c.restore();
}
// bandeira no mastro atrás do veículo, tremulando
function flag(c, x, y, F0, ph) {
  c.strokeStyle = '#1f2937'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 42); c.stroke(); c.fillStyle = '#fbbf24'; c.beginPath(); c.arc(x, y - 43, 2, 0, 7); c.fill();
  const [b, m, e] = F0.f, wv = k => Math.sin(ph * 6 + k) * 2.2;
  c.save(); c.beginPath(); c.moveTo(x, y - 40); for (let k = 0; k <= 4; k++) c.lineTo(x - k * 6, y - 40 + wv(k)); for (let k = 4; k >= 0; k--) c.lineTo(x - k * 6, y - 25 + wv(k)); c.closePath();
  c.fillStyle = b; c.fill(); c.clip();
  c.fillStyle = m; c.beginPath(); c.moveTo(x - 12, y - 39); c.lineTo(x - 23, y - 32.5); c.lineTo(x - 12, y - 26); c.lineTo(x - 1, y - 32.5); c.fill();
  c.fillStyle = e; c.beginPath(); c.arc(x - 12, y - 32.5 + wv(2), 3.6, 0, 7); c.fill();
  c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(x - 26, y - 40, 26, 4); c.restore();
}
// ---------- dinossauros (montaria), virados para a direita, pés no chão em y = 0; ph anda as pernas ----------
// perna de dinossauro: coxa grossa, canela, pé com 3 garras
function dleg(c, x, y, len, a, col, dk, w = 1) {
  const kx = x + Math.sin(a) * len * 0.35 + len * 0.12, ky = y + len * 0.5, ax = x + Math.sin(a) * len * 0.55 - len * 0.05, ay = -len * 0.16;
  c.fillStyle = shade(c, col, y - len * 0.3, y + len * 0.4); c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 1.2;
  c.beginPath(); c.ellipse(x + len * 0.05, y + len * 0.12, len * 0.26 * w, len * 0.4, a * 0.4 - 0.2, 0, 7); c.fill(); c.stroke();   // coxa
  c.strokeStyle = dk; c.lineCap = 'round'; c.lineWidth = len * 0.2 * w; c.beginPath(); c.moveTo(kx, ky); c.lineTo(ax, ay); c.stroke();   // canela
  c.lineWidth = len * 0.13 * w; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax + len * 0.08, -1.5); c.stroke();
  c.strokeStyle = '#f5f5f4'; c.lineWidth = 1.4; for (const d of [-2, 2.5, 7]) { c.beginPath(); c.moveTo(ax + d, -1.5); c.lineTo(ax + d + 2.5, 0); c.stroke(); }   // garras
  c.lineCap = 'butt';
}
const hslHex = h => { const f = n => { const k = (n + h / 30) % 12, a = 0.65 * Math.min(0.5, 1 - 0.5); return Math.round(255 * (0.5 - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return `#${f(0)}${f(8)}${f(4)}`; };
const mixH = (hex, to, a) => { const n = parseInt(hex.slice(1), 16), t = to ? 255 : 0, ch = v => Math.round(v + (t - v) * a).toString(16).padStart(2, '0'); return `#${ch(n >> 16 & 255)}${ch(n >> 8 & 255)}${ch(n & 255)}`; };   // como mix, mas devolve #hex (shade precisa de hex)
const dots = (c, pts, col) => { c.fillStyle = col; for (const [x, y, r] of pts) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } };
function dino(c, veh, col, ph) {
  const dk = mixH(col, 0, 0.32), dk2 = mixH(col, 0, 0.5), far = mixH(col, 0, 0.22), lt = mixH(col, 1, 0.45), st = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * 1.2, ink = 'rgba(0,0,0,.55)';
  c.lineJoin = 'round';
  const body = (path, y0, y1) => { c.fillStyle = shade(c, col, y0, y1); c.strokeStyle = ink; c.lineWidth = 1.4; c.beginPath(); path(); c.fill(); c.stroke(); };
  if (veh === 'rex') {
    dleg(c, -8, -30, 30, -st * 0.5, far, dk2, 1.05);
    c.save(); c.translate(0, -bob);
    body(() => { c.moveTo(-62, -36); c.quadraticCurveTo(-40, -44, -22, -52); c.quadraticCurveTo(-2, -60, 14, -56); c.quadraticCurveTo(24, -50, 22, -38); c.quadraticCurveTo(16, -26, 0, -24); c.quadraticCurveTo(-16, -24, -26, -32); c.quadraticCurveTo(-44, -34, -62, -36); }, -60, -24);   // corpo e cauda
    c.fillStyle = lt; c.globalAlpha = 0.55; c.beginPath(); c.moveTo(-24, -30); c.quadraticCurveTo(-6, -24, 12, -28); c.quadraticCurveTo(20, -34, 20, -40); c.quadraticCurveTo(8, -32, -24, -30); c.fill(); c.globalAlpha = 1;   // barriga
    c.fillStyle = dk; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(-44 + k * 9, -43 - k * 2.2); c.lineTo(-40 + k * 9, -36 - k * 2.2); c.lineTo(-37 + k * 9, -44 - k * 2.4); c.fill(); }   // listras do lombo
    dots(c, [[-30, -40, 1], [-18, -46, 1.2], [-8, -48, 1], [2, -44, 1.1], [-22, -38, 0.9]], 'rgba(0,0,0,.18)');
    // pescoço e cabeça grande com a boca entreaberta
    body(() => { c.moveTo(8, -54); c.quadraticCurveTo(14, -70, 28, -74); c.lineTo(50, -71); c.quadraticCurveTo(56, -69, 55, -64); c.lineTo(42, -62); c.lineTo(52, -58); c.quadraticCurveTo(50, -53, 40, -53); c.quadraticCurveTo(28, -52, 22, -46); c.quadraticCurveTo(16, -44, 12, -46); }, -76, -46);
    c.fillStyle = '#7f1d1d'; c.beginPath(); c.moveTo(40, -62); c.lineTo(54, -63.5); c.lineTo(51, -58.5); c.lineTo(40, -59); c.fill();   // boca
    c.fillStyle = '#fff'; for (let k = 0; k < 5; k++) { c.beginPath(); c.moveTo(41 + k * 2.6, -62.5); c.lineTo(42.2 + k * 2.6, -60); c.lineTo(43.4 + k * 2.6, -62.5); c.fill(); }
    c.fillStyle = dk; c.beginPath(); c.moveTo(26, -73); c.quadraticCurveTo(33, -77, 38, -72); c.lineTo(28, -70); c.fill();   // sobrancelha óssea
    c.fillStyle = '#f97316'; c.shadowColor = '#ef4444'; c.shadowBlur = 5; c.beginPath(); c.ellipse(33, -69, 2.6, 1.7, -0.25, 0, 7); c.fill(); c.shadowBlur = 0; c.fillStyle = '#111'; c.beginPath(); c.ellipse(33.8, -69, 0.8, 1.6, 0, 0, 7); c.fill();
    c.strokeStyle = '#1c1917'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(29, -73.5); c.lineTo(37.5, -70.2); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#111'; c.beginPath(); c.arc(51, -68.5, 0.9, 0, 7); c.fill();   // narina
    c.strokeStyle = dk; c.lineWidth = 3.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(18, -42); c.lineTo(25, -37); c.lineTo(28, -39); c.stroke(); c.lineCap = 'butt';   // bracinho
    c.restore(); dleg(c, 6, -30, 30, st * 0.5, col, dk, 1.05);
  } else if (veh === 'tricera') {
    dleg(c, -24, -18, 20, -st * 0.4, far, dk2, 1.5); dleg(c, 14, -18, 20, st * 0.4, far, dk2, 1.5);
    c.save(); c.translate(0, -bob * 0.6);
    body(() => { c.moveTo(-54, -22); c.quadraticCurveTo(-44, -30, -34, -34); c.quadraticCurveTo(-14, -46, 10, -42); c.quadraticCurveTo(26, -38, 26, -24); c.quadraticCurveTo(14, -12, -18, -14); c.quadraticCurveTo(-38, -15, -54, -22); }, -46, -12);
    c.fillStyle = lt; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-30, -16); c.quadraticCurveTo(0, -11, 22, -20); c.quadraticCurveTo(0, -18, -30, -16); c.fill(); c.globalAlpha = 1;
    dots(c, [[-28, -32, 2], [-14, -38, 2.3], [0, -38, 2], [-20, -26, 1.6], [-6, -28, 1.8], [8, -32, 1.6]], 'rgba(0,0,0,.16)');
    // babado com pontas, cabeça, bico e três chifres
    c.fillStyle = shade(c, lt, -60, -20); c.strokeStyle = ink; c.lineWidth = 1.3; c.beginPath();
    for (let k = 0; k <= 12; k++) { const q = -2.6 + k * 0.26, r = k % 2 ? 20 : 23; c.lineTo(24 + Math.cos(q) * r, -36 + Math.sin(q) * r); } c.lineTo(30, -22); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = mix(col, 1, 0.15); c.beginPath(); c.ellipse(24, -38, 13, 15, 0.3, 0, 7); c.globalAlpha = 0.5; c.fill(); c.globalAlpha = 1;
    body(() => { c.moveTo(20, -36); c.quadraticCurveTo(38, -40, 50, -26); c.lineTo(46, -18); c.quadraticCurveTo(36, -16, 28, -18); c.quadraticCurveTo(20, -22, 20, -30); }, -40, -16);
    c.fillStyle = '#44403c'; c.beginPath(); c.moveTo(46, -27); c.lineTo(54, -22); c.lineTo(46, -18); c.fill();   // bico
    c.fillStyle = '#f5f5f4'; c.strokeStyle = ink; c.lineWidth = 1;
    for (const [x0, y0, x1, y1] of [[30, -40, 60, -58], [26, -40, 54, -60], [44, -30, 50, -40]]) { c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + 4, (y0 + y1) / 2 + 6, x1, y1); c.lineTo(x0 + 5, y0 + 3); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = '#ef4444'; c.beginPath(); c.ellipse(36, -30, 1.8, 1.2, -0.3, 0, 7); c.fill(); c.strokeStyle = '#1c1917'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(33, -33.5); c.lineTo(39, -31.2); c.stroke();
    c.restore(); dleg(c, -16, -18, 20, st * 0.4, col, dk, 1.5); dleg(c, 20, -18, 20, -st * 0.4, col, dk, 1.5);
  } else if (veh === 'escorpiao') {   // carapaça baixa, oito patas, pinças à frente e a cauda em arco com o ferrão por cima
    c.strokeStyle = dk2; c.lineWidth = 2.6; c.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const x = -16 + k * 8, sw = Math.sin(ph * 2 + k) * 2.5; c.beginPath(); c.moveTo(x, -12); c.lineTo(x - 6 + sw, -16); c.lineTo(x - 9 + sw, 0); c.stroke(); }
    c.save(); c.translate(0, -bob * 0.4);
    c.strokeStyle = ink; c.lineWidth = 1.2;
    for (let k = 0; k < 5; k++) { c.fillStyle = shade(c, col, -22, -6); c.beginPath(); c.ellipse(-20 + k * 7, -13 - Math.sin(k * 0.6) * 1.5, 6.5, 7.5 - k * 0.3, 0, 0, 7); c.fill(); c.stroke(); }   // segmentos
    const tail = [[-24, -14], [-34, -22], [-38, -36], [-32, -50], [-20, -58], [-8, -58]];
    c.strokeStyle = ink; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); tail.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke(); c.strokeStyle = dk; c.lineWidth = 9; c.stroke(); c.lineWidth = 1.2; c.strokeStyle = ink;
    tail.forEach(([x, y], k) => { c.fillStyle = shade(c, k % 2 ? col : dk, y - 6, y + 6); c.beginPath(); c.ellipse(x, y + Math.sin(ph * 3 + k) * 0.8, 6 - k * 0.4, 5 - k * 0.3, Math.atan2(y + 30, x + 20), 0, 7); c.fill(); c.stroke(); });
    c.fillStyle = '#18181b'; c.beginPath(); c.moveTo(-6, -60); c.quadraticCurveTo(2, -60, 4, -52); c.lineTo(-1, -56); c.closePath(); c.fill();   // ferrão
    c.fillStyle = '#84cc16'; c.beginPath(); c.arc(4, -52, 1.3, 0, 7); c.fill();   // gota de veneno
    for (const dy of [-4, 4]) { c.fillStyle = shade(c, col, -24, -4); c.beginPath(); c.ellipse(18, -14 + dy, 7, 3, 0.2, 0, 7); c.fill(); c.stroke();   // braço e pinça
      c.beginPath(); c.moveTo(24, -16 + dy); c.quadraticCurveTo(34, -22 + dy, 36, -14 + dy); c.lineTo(30, -14 + dy); c.quadraticCurveTo(32, -8 + dy, 24, -10 + dy); c.closePath(); c.fill(); c.stroke(); }
    c.fillStyle = '#ef4444'; c.shadowColor = '#ef4444'; c.shadowBlur = 6; for (const [x, y] of [[12, -19], [15, -18]]) { c.beginPath(); c.arc(x, y, 1.3, 0, 7); c.fill(); } c.shadowBlur = 0;
    c.restore(); c.lineCap = 'butt';
  } else if (veh === 'aranha') {   // abdômen grande com a marca vermelha, oito patas compridas dobradas, presas e olhos vermelhos
    c.strokeStyle = dk2; c.lineWidth = 2.4; c.lineCap = 'round';
    for (let k = 0; k < 4; k++) { const sw = Math.sin(ph * 2.4 + k * 1.3) * 3, bx = -2 + k * 4; c.beginPath(); c.moveTo(bx, -22); c.lineTo(bx - 14 + k * 8 + sw, -44 + k * 2); c.lineTo(bx - 22 + k * 14 + sw, 0); c.stroke(); }
    c.save(); c.translate(0, -bob * 0.5);
    c.strokeStyle = ink; c.lineWidth = 1.3;
    c.fillStyle = shade(c, col, -48, -14); c.beginPath(); c.ellipse(-18, -30, 17, 14, -0.2, 0, 7); c.fill(); c.stroke();   // abdômen
    c.fillStyle = '#dc2626'; c.beginPath(); c.moveTo(-22, -40); c.lineTo(-16, -34); c.lineTo(-22, -28); c.lineTo(-28, -34); c.closePath(); c.fill();   // marca
    dots(c, [[-12, -38, 1.4], [-26, -24, 1.2], [-10, -24, 1]], 'rgba(255,255,255,.12)');
    c.fillStyle = shade(c, col, -32, -12); c.beginPath(); c.ellipse(4, -22, 10, 8, 0, 0, 7); c.fill(); c.stroke();   // cabeça e tórax
    c.fillStyle = '#18181b'; for (const dy of [-1, 3]) { c.beginPath(); c.moveTo(12, -18 + dy); c.quadraticCurveTo(17, -15 + dy, 14, -10 + dy); c.lineTo(12, -14 + dy); c.fill(); }   // presas
    c.fillStyle = '#ef4444'; c.shadowColor = '#ef4444'; c.shadowBlur = 6; for (const [x, y, r] of [[10, -26, 1.6], [12.5, -24, 1.4], [8, -27.5, 1], [13.5, -27, 1]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.shadowBlur = 0;
    c.restore();
    c.strokeStyle = mixH(col, 0, 0.15); c.lineWidth = 2.6;
    for (let k = 0; k < 4; k++) { const sw = Math.sin(ph * 2.4 + k * 1.3 + 2) * 3, bx = 0 + k * 4; c.beginPath(); c.moveTo(bx, -20); c.lineTo(bx - 10 + k * 9 + sw, -40 + k * 2); c.lineTo(bx - 16 + k * 15 + sw, 0); c.stroke(); }
    c.lineCap = 'butt';
  } else if (veh === 'cobra') {   // corpo grosso em ondas no chão, pescoço erguido com capelo aberto, presas e língua bifurcada
    c.save(); c.lineCap = 'round';
    const pts = []; for (let k = 0; k <= 14; k++) { const x = -46 + k * 4.4; pts.push([x, -6 - Math.sin(k * 0.8 + ph * 2) * 3 - (k > 10 ? (k - 10) * 7 : 0)]); }
    c.strokeStyle = ink; c.lineWidth = 13; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke();
    c.strokeStyle = col; c.lineWidth = 11; c.stroke();
    c.strokeStyle = lt; c.lineWidth = 3; c.globalAlpha = 0.6; c.beginPath(); pts.forEach(([x, y], k) => (k ? c.lineTo(x, y + 3) : c.moveTo(x, y + 3))); c.stroke(); c.globalAlpha = 1;   // barriga
    c.fillStyle = dk; pts.forEach(([x, y], k) => { if (k % 2) { c.beginPath(); c.moveTo(x - 2, y - 4); c.lineTo(x + 2, y - 4); c.lineTo(x, y - 1); c.fill(); } });   // losangos
    const [hx, hy] = pts[14];
    c.strokeStyle = ink; c.lineWidth = 12; c.beginPath(); c.moveTo(hx, hy); c.quadraticCurveTo(hx + 4, hy - 16, hx + 2, hy - 26); c.stroke(); c.strokeStyle = col; c.lineWidth = 10; c.stroke();   // pescoço
    c.fillStyle = shade(c, col, hy - 40, hy - 14); c.strokeStyle = ink; c.lineWidth = 1.2; c.beginPath(); c.ellipse(hx + 1, hy - 26, 9, 13, 0, 0, 7); c.fill(); c.stroke();   // capelo
    c.fillStyle = lt; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(hx + 2, hy - 25, 4, 8, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    c.fillStyle = shade(c, col, hy - 42, hy - 30); c.beginPath(); c.moveTo(hx - 2, hy - 36); c.quadraticCurveTo(hx + 6, hy - 42, hx + 16, hy - 36); c.lineTo(hx + 14, hy - 32); c.quadraticCurveTo(hx + 6, hy - 30, hx - 1, hy - 32); c.closePath(); c.fill(); c.stroke();   // cabeça
    c.fillStyle = '#fff'; c.beginPath(); c.moveTo(hx + 12, hy - 33); c.lineTo(hx + 12.6, hy - 29.5); c.lineTo(hx + 13.4, hy - 33); c.fill();
    c.strokeStyle = '#dc2626'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx + 15, hy - 34); c.lineTo(hx + 20 + Math.sin(ph * 9) * 1.5, hy - 34); c.lineTo(hx + 22, hy - 36); c.moveTo(hx + 20 + Math.sin(ph * 9) * 1.5, hy - 34); c.lineTo(hx + 22, hy - 32); c.stroke();   // língua
    c.fillStyle = '#facc15'; c.beginPath(); c.ellipse(hx + 6, hy - 37, 1.8, 1.4, 0, 0, 7); c.fill(); c.fillStyle = '#111'; c.fillRect(hx + 5.8, hy - 38.3, 0.7, 2.6);
    c.strokeStyle = '#111'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(hx + 3, hy - 39.5); c.lineTo(hx + 9, hy - 37.6); c.stroke();   // sobrancelha
    c.restore();
  } else {   // raptor: magro, cauda reta, pescoço em S, penas na cabeça e garra grande
    dleg(c, -4, -26, 26, -st * 0.7, far, dk2, 0.85);
    c.save(); c.translate(0, -bob);
    body(() => { c.moveTo(-64, -44); c.quadraticCurveTo(-36, -42, -20, -46); c.quadraticCurveTo(0, -52, 14, -44); c.quadraticCurveTo(14, -30, -2, -28); c.quadraticCurveTo(-18, -28, -28, -38); c.quadraticCurveTo(-46, -40, -64, -44); }, -52, -28);
    c.fillStyle = dk; for (let k = 0; k < 6; k++) c.fillRect(-46 + k * 8, -44 + k * 0.4, 4.5, 2.2);   // listras
    c.fillStyle = lt; c.globalAlpha = 0.5; c.beginPath(); c.moveTo(-20, -32); c.quadraticCurveTo(0, -27, 12, -36); c.quadraticCurveTo(0, -31, -20, -32); c.fill(); c.globalAlpha = 1;
    body(() => { c.moveTo(6, -46); c.quadraticCurveTo(16, -52, 14, -60); c.quadraticCurveTo(14, -70, 26, -70); c.lineTo(42, -66); c.quadraticCurveTo(44, -63, 40, -62); c.lineTo(28, -61); c.quadraticCurveTo(22, -58, 20, -48); c.quadraticCurveTo(16, -42, 10, -40); }, -72, -40);
    c.fillStyle = '#ef4444'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(16 + k * 3, -69); c.lineTo(12 + k * 3, -76 + k); c.lineTo(19 + k * 3, -70); c.fill(); }   // penas
    c.strokeStyle = '#fff'; c.lineWidth = 1; c.beginPath(); c.moveTo(30, -62); c.lineTo(40, -63.5); c.stroke();
    c.fillStyle = '#facc15'; c.beginPath(); c.ellipse(27, -66.6, 2, 1.3, -0.25, 0, 7); c.fill(); c.fillStyle = '#111'; c.fillRect(27.1, -68, 0.8, 2.8);
    c.strokeStyle = '#1c1917'; c.lineWidth = 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(24, -69.6); c.lineTo(30, -67.6); c.stroke(); c.lineCap = 'butt';
    c.strokeStyle = dk; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(12, -40); c.lineTo(18, -34); c.lineTo(22, -36); c.stroke(); c.lineCap = 'butt';
    c.restore(); dleg(c, 6, -26, 26, st * 0.7, col, dk, 0.85);
  }
  // sela de couro com estribo
  const [sx, sy] = SEAT[veh]; c.fillStyle = '#7c2d12'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(sx - 12, sy - bob + 1); c.quadraticCurveTo(sx - 13, sy - bob - 6, sx - 8, sy - bob - 5); c.lineTo(sx + 8, sy - bob - 1); c.quadraticCurveTo(sx + 12, sy - bob - 4, sx + 12, sy - bob + 1); c.quadraticCurveTo(sx, sy - bob + 6, sx - 12, sy - bob + 1); c.fill(); c.stroke();
  c.fillStyle = '#fbbf24'; c.fillRect(sx - 1, sy - bob + 2, 2, 7);
}
// veículo completo: bandeira e asa de trás, corpo (ou dinossauro), asa da frente, piloto em cima
function rig(c, veh, img, look, ph = 0) {
  const V = VEH[veh], [sx, sy0] = seatOf(veh), A = EQ(look, 'asas'), F = EQ(look, 'bandeira'), P0 = EQ(look, 'pintura'), col = P0?.anim ? hslHex((Date.now() / 12) % 360) : P0?.col || V.col, bob = V.mount ? Math.abs(Math.cos(ph)) * 1.2 * DINO_K : 0, sy = sy0 - bob;
  if (F) flag(c, V.mount ? -40 : -28, V.mount ? -40 : -14, F, ph);
  if (A) wing(c, sx - 3, sy - 15, A, ph, true);
  if (V.mount) { c.save(); c.scale(DINO_K, DINO_K); dino(c, veh, col, ph); c.restore(); } else body(c, veh, col);
  if (A) wing(c, sx - 5, sy - 14, A, ph, false);
  rider(c, sx, sy, look, V.mount ? 1.25 : 1, ph);
}
// corpo do veículo virado para a direita, chão em y = 0 (cabe em x -30..32, y -48..0)
function body(c, veh, col) {
  c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
  if (veh === 'trator') {
    c.fillStyle = shade(c, col, -26, -10); c.beginPath(); c.roundRect(-4, -26, 26, 14, [3, 6, 3, 3]); c.fill(); c.stroke();   // capô
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 4; i++) c.fillRect(8 + i * 3.4, -23, 1.6, 8);   // grade
    c.fillStyle = '#4b5563'; c.fillRect(13, -36, 3, 11); c.fillStyle = '#1f2937'; c.fillRect(12, -38, 5, 3);   // escapamento
    c.fillStyle = shade(c, col, -28, -12); c.beginPath(); c.roundRect(-22, -28, 22, 16, 3); c.fill(); c.stroke();   // carroceria aberta: o piloto vai sentado em cima
    c.fillStyle = '#111827'; c.beginPath(); c.roundRect(-20, -42, 5, 16, 2); c.fill();   // encosto do banco
    c.strokeStyle = '#111827'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, -27); c.lineTo(-3, -33); c.stroke(); c.beginPath(); c.ellipse(-3, -33, 4.5, 1.6, -0.3, 0, 7); c.stroke();   // volante
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    wheel(c, -12, -13, 13, '#f59e0b'); wheel(c, 16, -8, 8, '#f59e0b');
  } else if (veh === 'jipe') {
    c.fillStyle = '#1f2937'; c.beginPath(); c.arc(-27, -18, 7, 0, 7); c.fill();   // estepe
    c.fillStyle = shade(c, col, -28, -8); c.beginPath(); c.moveTo(-25, -10); c.lineTo(-25, -24); c.lineTo(4, -24); c.lineTo(10, -20); c.lineTo(26, -18); c.lineTo(27, -10); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#111827'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-18, -24); c.lineTo(-16, -40); c.lineTo(2, -40); c.lineTo(4, -24); c.stroke();   // santantônio
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    c.fillStyle = 'rgba(186,230,253,.6)'; c.beginPath(); c.moveTo(4, -24); c.lineTo(8, -34); c.lineTo(10, -34); c.lineTo(8, -24); c.fill();   // para-brisa
    c.fillStyle = '#fff'; c.font = 'bold 9px sans-serif'; c.fillText('★', -16, -13);
    c.fillStyle = '#fde68a'; c.beginPath(); c.arc(25, -16, 2.2, 0, 7); c.fill();   // farol
    wheel(c, -14, -8, 8.5); wheel(c, 16, -8, 8.5);
  } else if (veh === 'blindado') {
    c.fillStyle = '#1f2937'; c.beginPath(); c.roundRect(-28, -13, 56, 13, 6.5); c.fill(); c.stroke();   // esteira
    for (let i = -22; i <= 22; i += 9) wheel(c, i, -6.5, 4.6, '#6b7280');
    c.fillStyle = shade(c, col, -28, -12); c.beginPath(); c.moveTo(-26, -13); c.lineTo(-20, -27); c.lineTo(20, -27); c.lineTo(28, -13); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = -14; i <= 14; i += 7) { c.beginPath(); c.arc(i, -20, 1.3, 0, 7); c.fill(); }   // rebites
    c.fillStyle = shade(c, col, -40, -26); c.beginPath(); c.ellipse(0, -28, 14, 11, 0, Math.PI, 0); c.fill(); c.stroke();   // torre
    c.fillStyle = '#374151'; c.beginPath(); c.ellipse(-2, -36, 9, 3, 0, 0, 7); c.fill();   // escotilha
  } else if (veh === 'monster') {   // carroceria alta e quatro rodas gigantes
    for (const x of [-18, 18]) { wheel(c, x, -14, 14, '#a3a3a3'); c.strokeStyle = '#111'; c.lineWidth = 2; for (let k = 0; k < 8; k++) { const a = k * 0.785; c.beginPath(); c.moveTo(x + Math.cos(a) * 12, -14 + Math.sin(a) * 12); c.lineTo(x + Math.cos(a) * 15, -14 + Math.sin(a) * 15); c.stroke(); } }
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    c.fillStyle = '#374151'; c.fillRect(-20, -32, 40, 5);
    c.fillStyle = shade(c, col, -46, -28); c.beginPath(); c.moveTo(-28, -30); c.lineTo(-26, -42); c.lineTo(4, -44); c.lineTo(14, -38); c.lineTo(30, -36); c.lineTo(30, -28); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(186,230,253,.6)'; c.beginPath(); c.moveTo(4, -43); c.lineTo(13, -38); c.lineTo(4, -37); c.fill();
    c.fillStyle = '#fde047'; for (const x of [-20, -12]) { c.beginPath(); c.arc(x, -46, 2.2, 0, 7); c.fill(); }
    c.fillStyle = '#fff'; c.font = 'bold 8px sans-serif'; c.fillText('⚡', -10, -33);
  } else if (veh === 'hover') {   // casco sobre colchão de ar e hélice atrás
    c.fillStyle = 'rgba(186,230,253,.35)'; c.beginPath(); c.ellipse(0, -5, 34, 6, 0, 0, 7); c.fill();
    c.fillStyle = '#1f2937'; c.beginPath(); c.roundRect(-30, -14, 60, 9, 4.5); c.fill(); c.stroke();
    c.fillStyle = shade(c, col, -30, -12); c.beginPath(); c.moveTo(-28, -14); c.lineTo(-22, -26); c.lineTo(16, -26); c.lineTo(30, -16); c.lineTo(30, -14); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#334155'; c.lineWidth = 3; c.beginPath(); c.arc(-26, -36, 10, 0, 7); c.stroke(); c.strokeStyle = 'rgba(148,163,184,.7)'; c.lineWidth = 2; const a = Date.now() / 40; c.beginPath(); c.moveTo(-26 + Math.cos(a) * 9, -36 + Math.sin(a) * 9); c.lineTo(-26 - Math.cos(a) * 9, -36 - Math.sin(a) * 9); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
  } else if (veh === 'mecha') {   // robô bípede com cabine aberta
    c.fillStyle = '#334155'; for (const x of [-10, 10]) { c.beginPath(); c.roundRect(x - 5, -24, 10, 22, 3); c.fill(); c.stroke(); c.fillStyle = '#1f2937'; c.beginPath(); c.roundRect(x - 8, -4, 16, 4, 2); c.fill(); c.fillStyle = '#334155'; }
    c.fillStyle = shade(c, col, -52, -22); c.beginPath(); c.roundRect(-20, -50, 40, 28, 6); c.fill(); c.stroke();
    c.fillStyle = '#ef4444'; c.shadowColor = '#ef4444'; c.shadowBlur = 8; c.fillRect(8, -44, 8, 3); c.shadowBlur = 0;
    c.fillStyle = 'rgba(0,0,0,.25)'; for (let i = -14; i <= 4; i += 6) c.fillRect(i, -32, 3, 8);
    c.fillStyle = '#64748b'; c.beginPath(); c.roundRect(-28, -46, 8, 20, 3); c.fill(); c.stroke();
  } else if (veh === 'moto') {
    c.fillStyle = '#374151'; c.fillRect(-20, -14, 36, 3);   // chassi
    c.fillStyle = shade(c, col, -26, -12); c.beginPath(); c.moveTo(-16, -14); c.lineTo(-12, -24); c.lineTo(8, -26); c.lineTo(16, -18); c.lineTo(10, -12); c.closePath(); c.fill(); c.stroke();   // tanque
    c.fillStyle = '#111827'; c.beginPath(); c.roundRect(-14, -26, 14, 4, 2); c.fill();   // banco
    c.strokeStyle = '#9ca3af'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(12, -22); c.lineTo(18, -10); c.stroke(); c.beginPath(); c.moveTo(10, -26); c.lineTo(14, -32); c.lineTo(18, -32); c.stroke();   // garfo e guidão
    c.fillStyle = '#9ca3af'; c.fillRect(-26, -16, 12, 3); c.fillStyle = '#fb923c'; c.beginPath(); c.arc(-27, -14.5, 2, 0, 7); c.fill();   // escapamento
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    wheel(c, -16, -9, 9); wheel(c, 18, -9, 9);
  } else if (veh === 'caminhao') {
    c.fillStyle = shade(c, col, -34, -12); c.beginPath(); c.roundRect(-30, -34, 40, 22, 2); c.fill(); c.stroke();   // carroceria
    c.fillStyle = 'rgba(0,0,0,.2)'; for (let i = -26; i < 8; i += 6) c.fillRect(i, -32, 2, 18);
    c.fillStyle = shade(c, mix(col, 1, 0.15), -38, -12); c.beginPath(); c.moveTo(12, -12); c.lineTo(12, -36); c.lineTo(24, -36); c.lineTo(32, -24); c.lineTo(32, -12); c.closePath(); c.fill(); c.stroke();   // cabine
    c.fillStyle = 'rgba(186,230,253,.6)'; c.beginPath(); c.moveTo(16, -33); c.lineTo(23, -33); c.lineTo(29, -25); c.lineTo(16, -25); c.fill();
    c.fillStyle = '#fde68a'; c.fillRect(30, -18, 3, 4);
    c.fillStyle = '#111827'; c.fillRect(-32, -14, 66, 3);
    wheel(c, -22, -9, 9); wheel(c, -4, -9, 9); wheel(c, 22, -9, 9);
  } else {
    c.fillStyle = '#a16207'; c.beginPath(); c.roundRect(14, -20, 18, 14, 3); c.fill(); c.stroke();   // plataforma de corte
    c.strokeStyle = '#78350f'; c.lineWidth = 1.4; for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(16 + i * 3.5, -20); c.lineTo(16 + i * 3.5, -6); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.6;
    c.fillStyle = shade(c, col, -36, -10); c.beginPath(); c.roundRect(-26, -36, 40, 26, 4); c.fill(); c.stroke();   // corpo
    c.fillStyle = '#4b5563'; c.beginPath(); c.moveTo(-22, -36); c.lineTo(-30, -46); c.lineTo(-27, -48); c.lineTo(-18, -36); c.fill();   // tubo de descarga
    c.fillStyle = shade(c, col, -40, -34); c.beginPath(); c.roundRect(-2, -40, 20, 5, 2); c.fill(); c.stroke();   // plataforma do piloto
    c.fillStyle = '#111827'; c.fillRect(-22, -22, 30, 2);   // faixa
    wheel(c, 6, -11, 11, '#facc15'); wheel(c, -18, -7, 7, '#facc15');
  }
}
// retrato do veículo com o piloto (cartões do lobby e das salas)
const pics = new Map();
export function vehPic(veh, look) {
  if (typeof document === 'undefined') return '';
  const k = veh + JSON.stringify(look || {}); if (pics.has(k)) return pics.get(k);
  const img = face(look), make = () => {
    const c = document.createElement('canvas'); c.width = 260; c.height = 220; const x = c.getContext('2d'), k = VEH[veh].mount ? 1.18 : 1.75;
    x.translate(VEH[veh].mount ? 128 : 124, 212); x.scale(k, k);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(0, 0, 30, 3.5, 0, 0, 7); x.fill();
    const U = EQ(look, 'aura');
    if (U) {   // aura embaixo do personagem: luz no chão e a chama (quadro do meio da tira)
      const c = U.c || '253,224,71', g = x.createRadialGradient(0, 0, 2, 0, 0, 44);
      x.save(); x.globalCompositeOperation = 'lighter'; g.addColorStop(0, `rgba(${c},.75)`); g.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, 44, 10, 0, 0, 7); x.fill(); x.strokeStyle = `rgba(${c},.7)`; x.lineWidth = 1.5; x.beginPath(); x.ellipse(0, 0, 36, 8, 0, 0, 7); x.stroke(); x.restore();
      const f0 = U.fx.f0 || 0, f = f0 + (((U.fx.f1 ?? 7) - f0) >> 1);
      if (!sprite(x, U.fx.n, f, 0, 4, Math.min(118, U.fx.s * 0.7), U.fx.ay, 0.9)) fxImg(U.fx.n)?.addEventListener?.('load', () => { pics.set(veh + JSON.stringify(look || {}), make()); render(); }, { once: true });
    }
    const [gx, gy] = GUN[veh] || [4, -24], R = EQ(look, 'rastro');
    if (R) { x.save(); x.lineWidth = 3; x.lineCap = 'round'; x.setLineDash([2, 5]); x.strokeStyle = trailCol(x, R, gx, 44); x.beginPath(); x.moveTo(gx + 26, gy - 16); x.quadraticCurveTo(38, gy - 40, 44, gy - 30); x.stroke(); x.restore(); }
    x.save(); x.translate(gx, gy); x.rotate(-0.6); x.fillStyle = '#1f2937'; x.fillRect(0, -2.5, 26, 5); x.fillStyle = '#9ca3af'; x.fillRect(22, -3.5, 6, 7); x.restore();
    rig(x, veh, img, look); return c.toDataURL();
  };
  let url = make(); pics.set(k, url);
  if (img && !img.complete) img.onload = () => { pics.set(k, make()); paintOnline(); paintRoom(); };
  return url;
}
// aura: embaixo do veículo (atrás dele), em coordenadas do mundo: brilho no chão, a chama em loop e faíscas subindo na cor da aura
function drawAura(t) {
  const U = EQ(t.look, 'aura'); if (!U) return;
  const big = VEH[t.veh].mount ? 1.25 : 1, c = U.c || '253,224,71', pulse = 0.5 + 0.5 * Math.sin(tSea * 4);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(t.x, t.y + 2, 4, t.x, t.y + 2, 46 * big);
  g.addColorStop(0, `rgba(${c},${0.55 + 0.2 * pulse})`); g.addColorStop(1, `rgba(${c},0)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(t.x, t.y + 2, 46 * big, 11 * big, 0, 0, 7); ctx.fill();   // poça de luz no chão
  ctx.strokeStyle = `rgba(${c},${0.35 + 0.35 * pulse})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(t.x, t.y + 2, (34 + pulse * 8) * big, (7 + pulse * 2) * big, 0, 0, 7); ctx.stroke();   // anel que pulsa
  ctx.restore();
  const f0 = U.fx.f0 || 0, n = (U.fx.f1 ?? 7) - f0 + 1;
  sprite(ctx, U.fx.n, f0 + Math.floor(tSea * 14) % n, t.x, t.y + 6, U.fx.s * big, U.fx.ay, 0.85);
  if (M.parts.length < 420 && Math.random() < 0.5) M.parts.push({ x: t.x + rnd(-26, 26) * big, y: t.y - rnd(0, 8), vx: rnd(-0.2, 0.2), vy: rnd(-1.6, -0.6), life: rnd(0.5, 1), glow: true, c, s: rnd(1.5, 3), g: -0.02 });
}
function drawVeh(t) {
  drawAura(t);
  ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(t.tilt);
  if (t.flash > 0) ctx.filter = 'brightness(2)';
  ctx.scale(t.dir, 1);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 1, 28, 3, 0, 0, 7); ctx.fill();
  const [gx, gy] = GUN[t.veh] || [4, -24];
  ctx.save(); ctx.translate(gx, gy); ctx.rotate(-t.ang * Math.PI / 180 - t.tilt * t.dir);   // canhão no ângulo do mundo, como sai o tiro
  ctx.fillStyle = '#1f2937'; ctx.fillRect(0, -3, 27, 6); ctx.fillStyle = '#9ca3af'; ctx.fillRect(23, -4, 6, 8); ctx.restore();
  { const A = EQ(t.look, 'asas'); if (A?.fx && M.parts.length < 420 && Math.random() < (A.fx.big ? 0.9 : 0.45)) {
    const [sx, sy] = seatOf(t.veh), wx = t.x + t.dir * (sx - 5 + rnd(-38, -6)), wy = t.y + sy - 14 + rnd(-34, -2), F = A.fx;
    M.parts.push({ x: wx, y: wy, vx: rnd(-0.4, 0.4) - t.dir * 0.3, vy: F.k === 'ember' ? rnd(-1.4, -0.4) : rnd(-0.5, 0.3), life: rnd(0.4, F.k === 'mist' ? 1.1 : 0.8), glow: F.k !== 'mist', fxmist: F.k === 'mist', c: F.c, s: F.k === 'mist' ? rnd(5, 9) : rnd(1.5, F.big ? 4 : 3), g: F.k === 'ember' ? -0.05 : 0 }); } }
  rig(ctx, t.veh, t.img, t.look, VEH[t.veh].mount ? (t.ph || 0) + Math.sin(tSea * 2) * 0.08 : tSea);
  ctx.restore();
  if (t.shield) { ctx.strokeStyle = 'rgba(125,211,252,.85)'; ctx.fillStyle = 'rgba(125,211,252,.12)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(t.x, t.y - HC(t) - 10, 38 + HH(t), 0, 7); ctx.fill(); ctx.stroke(); }
  if (t.shot === 2 && M.t[M.turn] === t && !M.over) { const c = EQ(t.look, 'poder')?.c || '125,211,252'; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(${c},${0.5 + 0.3 * Math.sin(tSea * 10)})`; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(t.x, t.y - HC(t) - 10, 40 + HH(t) + Math.sin(tSea * 6) * 4, 0, 7); ctx.stroke(); ctx.restore(); }
  if (t.mul > 1 && M.t[M.turn] === t) { ctx.fillStyle = 'rgba(248,113,113,.25)'; ctx.beginPath(); ctx.arc(t.x, t.y - HC(t) - 10, 34 + HH(t) + Math.sin(tSea * 8) * 3, 0, 7); ctx.fill(); }
  // nome e vida em cima do veículo
  const bw = 74, f = t.hp / t.max;
  const top = t.y - (VEH[t.veh].mount ? 126 : 84);   // acima do piloto
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(t.x - bw / 2 - 1, top, bw + 2, 10);
  ctx.fillStyle = f > 0.5 ? '#22c55e' : f > 0.25 ? '#eab308' : '#ef4444'; ctx.fillRect(t.x - bw / 2, top + 1, bw * f, 8);
  ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = t.team !== M.t[M.me].team ? '#fecaca' : t === M.t[M.me] ? '#fde68a' : '#bbf7d0';
  ctx.fillText(t.name.slice(0, 16), t.x, top - 6);
  if (M.t[M.turn] === t && !M.over) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(t.x - 7, top - 40); ctx.lineTo(t.x + 7, top - 40); ctx.lineTo(t.x, top - 30); ctx.fill(); }
}
// transferidor em volta do veículo da vez: faixa de ângulo do veículo, linha da mira e o número
function aimGuide() {
  if (M.over || M.phase !== 'aim') return;
  const t = M.t[M.turn], V = VEH[t.veh]; if (t.dead) return;
  const cx = t.x + t.dir * 4, cy = t.y - 24, R = 62, wa = a => (t.dir > 0 ? -a : Math.PI + a) * 1;   // ângulo do mundo (canvas: y para baixo)
  const rad = d => d * Math.PI / 180;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 10; ctx.beginPath();
  t.dir > 0 ? ctx.arc(cx, cy, R, wa(rad(V.a1)), wa(rad(V.a0))) : ctx.arc(cx, cy, R, wa(rad(V.a0)), wa(rad(V.a1)));
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
  for (let a = Math.ceil(V.a0 / 10) * 10; a <= V.a1; a += 10) { const w = wa(rad(a)); ctx.beginPath(); ctx.moveTo(cx + Math.cos(w) * (R - 5), cy + Math.sin(w) * (R - 5)); ctx.lineTo(cx + Math.cos(w) * (R + 5), cy + Math.sin(w) * (R + 5)); ctx.stroke(); }
  const w = wa(rad(t.ang));
  ctx.setLineDash([6, 6]); ctx.strokeStyle = t === M.t[M.me] ? '#fde047' : 'rgba(254,202,202,.8)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(cx + Math.cos(w) * 30, cy + Math.sin(w) * 30); ctx.lineTo(cx + Math.cos(w) * (R + 34), cy + Math.sin(w) * (R + 34)); ctx.stroke(); ctx.setLineDash([]);
  ctx.font = '900 17px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.7)';
  const lx = cx + Math.cos(w) * (R + 52), ly = cy + Math.sin(w) * (R + 52); ctx.strokeText(`${Math.round(t.ang)}°`, lx, ly + 6); ctx.fillStyle = '#fff'; ctx.fillText(`${Math.round(t.ang)}°`, lx, ly + 6);
  ctx.restore();
}
// cenário de fundo de cada mapa: desenhado uma vez por partida
let bgc = null;
function buildBg(m) {
  bgc = document.createElement('canvas'); bgc.width = W; bgc.height = H; const c = bgc.getContext('2d'), R = seeded(7);
  const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, m.sky[0]); g.addColorStop(0.62, m.sky[1]); g.addColorStop(1, m.sky[2]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  if (m.deco === 'night') {
    for (let i = 0; i < 160; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.fillRect(R() * W, R() * H * 0.55, R() < 0.1 ? 2.5 : 1.5, R() < 0.1 ? 2.5 : 1.5); }
    c.fillStyle = '#f8fafc'; c.shadowColor = '#e2e8f0'; c.shadowBlur = 40; c.beginPath(); c.arc(W * 0.78, 170, 46, 0, 7); c.fill(); c.shadowBlur = 0;
    c.fillStyle = m.sky[0]; c.beginPath(); c.arc(W * 0.78 + 18, 160, 42, 0, 7); c.fill();
  } else {
    c.fillStyle = m.sun || '#fde68a'; c.shadowColor = m.sun || '#fde68a'; c.shadowBlur = 60; c.globalAlpha = 0.9; c.beginPath(); c.arc(W * 0.72, m.deco === 'farm' ? 400 : 190, 70, 0, 7); c.fill(); c.shadowBlur = 0; c.globalAlpha = 1;
  }
  // morros ao longe (três camadas: a de trás clareia na névoa do horizonte)
  for (const [a, base, amp, f, haze] of [[0.5, 0.46, 80, 0.0025, 0.55], [0.7, 0.53, 60, 0.0045, 0.32], [0.85, 0.6, 40, 0.008, 0.12]]) {
    c.globalAlpha = a; c.fillStyle = mix(m.hill, 1, haze); c.beginPath(); c.moveTo(0, H);
    for (let x = 0; x <= W; x += 12) c.lineTo(x, H * base + amp * Math.sin(x * f + base * 9) + amp * 0.4 * Math.sin(x * f * 3.1) + 6 * Math.sin(x * 0.05));
    c.lineTo(W, H); c.fill();
  }
  c.globalAlpha = 1;
  const hz = c.createLinearGradient(0, H * 0.42, 0, H * 0.75); hz.addColorStop(0, 'rgba(255,255,255,0)'); hz.addColorStop(1, mix(m.sky[2], 1, 0.2).replace('rgb', 'rgba').replace(')', ',.35)'));
  c.fillStyle = hz; c.fillRect(0, H * 0.42, W, H * 0.58);
  c.globalAlpha = 0.55; c.fillStyle = m.hill;
  const sil = (fn) => { c.beginPath(); fn(); c.fill(); };
  if (m.deco === 'farm') {   // silos, celeiro e cata-vento
    for (const [x, h] of [[220, 160], [262, 130]]) sil(() => { c.rect(x, H * 0.5 - h, 34, h); c.ellipse(x + 17, H * 0.5 - h, 17, 12, 0, Math.PI, 0); });
    sil(() => { c.moveTo(1180, H * 0.53); c.lineTo(1180, H * 0.45); c.lineTo(1230, H * 0.4); c.lineTo(1280, H * 0.45); c.lineTo(1280, H * 0.53); });
    sil(() => { c.rect(1400, H * 0.36, 6, H * 0.18); }); c.strokeStyle = m.hill; c.lineWidth = 5; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; c.beginPath(); c.moveTo(1403, H * 0.36); c.lineTo(1403 + Math.cos(a) * 46, H * 0.36 + Math.sin(a) * 46); c.stroke(); }
  } else if (m.deco === 'mine') {   // escavadeira e torre de mina
    sil(() => { c.rect(300, H * 0.3, 14, H * 0.25); c.moveTo(270, H * 0.3); c.lineTo(345, H * 0.3); c.lineTo(307, H * 0.22); });
    sil(() => { c.rect(1150, H * 0.47, 120, 36); c.moveTo(1240, H * 0.47); c.lineTo(1330, H * 0.33); c.lineTo(1345, H * 0.35); c.lineTo(1262, H * 0.47); c.rect(1325, H * 0.33, 34, 34); });
  } else if (m.deco === 'mountain') {   // picos com neve
    for (const [x, h, w2] of [[260, 300, 260], [620, 360, 300], [1250, 330, 280]]) { c.globalAlpha = 0.85; c.fillStyle = mix(m.hill, 0, 0.25); sil(() => { c.moveTo(x - w2, H * 0.6); c.lineTo(x, H * 0.6 - h); c.lineTo(x + w2, H * 0.6); }); c.globalAlpha = 0.7; c.fillStyle = '#f1f5f9'; sil(() => { c.moveTo(x - 50, H * 0.6 - h + 60); c.lineTo(x, H * 0.6 - h); c.lineTo(x + 50, H * 0.6 - h + 60); }); c.fillStyle = m.hill; }
  } else if (m.deco === 'city') {   // prédios com janelas acesas
    for (let x = 0; x < W; x += 52 + R() * 40) { const w2 = 40 + R() * 46, h = 120 + R() * 260; c.globalAlpha = 0.75; c.fillStyle = m.hill; c.fillRect(x, H * 0.6 - h, w2, h);
      c.globalAlpha = 0.6; c.fillStyle = '#fde68a'; for (let y = H * 0.6 - h + 12; y < H * 0.6 - 10; y += 16) for (let xx = x + 6; xx < x + w2 - 8; xx += 12) if (R() < 0.35) c.fillRect(xx, y, 5, 7); }
  } else if (m.deco === 'night') {   // salinas: montes de sal
    for (let i = 0; i < 7; i++) { const x = 120 + i * 220, h = 40 + R() * 50; c.globalAlpha = 0.45; c.fillStyle = '#cbd5e1'; sil(() => { c.moveTo(x - 60, H * 0.56); c.lineTo(x, H * 0.56 - h); c.lineTo(x + 60, H * 0.56); }); }
  } else if (m.deco === 'desert') {   // mesas de pedra, pirâmide e cactos
    c.globalAlpha = 0.6; for (const [x, w2, h] of [[260, 220, 120], [1260, 260, 150]]) sil(() => { c.moveTo(x - w2 / 2, H * 0.58); c.lineTo(x - w2 / 2 + 30, H * 0.58 - h); c.lineTo(x + w2 / 2 - 30, H * 0.58 - h); c.lineTo(x + w2 / 2, H * 0.58); });
    sil(() => { c.moveTo(640, H * 0.58); c.lineTo(760, H * 0.58 - 150); c.lineTo(880, H * 0.58); });
    c.globalAlpha = 0.75; c.fillStyle = mix(m.hill, 0, 0.35); for (const x of [120, 470, 1000, 1480]) { c.fillRect(x, H * 0.5, 10, 60); c.fillRect(x - 14, H * 0.52, 14, 6); c.fillRect(x - 14, H * 0.48, 6, 26); c.fillRect(x + 10, H * 0.54, 12, 6); c.fillRect(x + 16, H * 0.5, 6, 26); }
  } else if (m.deco === 'volcano') {   // vulcão com lava escorrendo e brilho
    c.globalAlpha = 0.95; c.fillStyle = '#1c0a0a'; sil(() => { c.moveTo(500, H * 0.62); c.lineTo(760, H * 0.22); c.lineTo(840, H * 0.22); c.lineTo(1100, H * 0.62); });
    const gl = c.createRadialGradient(800, H * 0.22, 0, 800, H * 0.22, 220); gl.addColorStop(0, 'rgba(251,146,60,.9)'); gl.addColorStop(1, 'rgba(251,146,60,0)'); c.fillStyle = gl; c.fillRect(560, 0, 480, H * 0.5);
    c.strokeStyle = '#f97316'; c.lineWidth = 6; c.globalAlpha = 0.8; for (const dx of [-20, 18]) { c.beginPath(); c.moveTo(800 + dx, H * 0.23); c.quadraticCurveTo(800 + dx * 4, H * 0.4, 800 + dx * 7, H * 0.6); c.stroke(); }
  } else if (m.deco === 'ice') {   // icebergs e aurora
    c.globalAlpha = 0.35; for (let i = 0; i < 3; i++) { const g2 = c.createLinearGradient(0, 60 + i * 40, W, 120 + i * 30); g2.addColorStop(0, 'rgba(74,222,128,0)'); g2.addColorStop(0.5, i % 2 ? 'rgba(167,139,250,.7)' : 'rgba(74,222,128,.7)'); g2.addColorStop(1, 'rgba(74,222,128,0)'); c.fillStyle = g2; c.beginPath(); c.moveTo(0, 90 + i * 40); for (let x = 0; x <= W; x += 40) c.lineTo(x, 90 + i * 40 + 30 * Math.sin(x * 0.006 + i)); c.lineTo(W, 150 + i * 40); c.lineTo(0, 150 + i * 40); c.fill(); }
    c.globalAlpha = 0.8; c.fillStyle = '#e0f2fe'; for (const [x, w2, h] of [[200, 160, 120], [760, 120, 90], [1340, 200, 150]]) sil(() => { c.moveTo(x - w2 / 2, H * 0.6); c.lineTo(x - w2 / 4, H * 0.6 - h); c.lineTo(x + w2 / 6, H * 0.6 - h * 0.8); c.lineTo(x + w2 / 2, H * 0.6); });
  } else if (m.deco === 'swamp') {   // árvores mortas e névoa
    c.globalAlpha = 0.7; c.strokeStyle = '#020617'; for (const x of [140, 420, 900, 1220, 1500]) { c.lineWidth = 9; c.beginPath(); c.moveTo(x, H * 0.62); c.lineTo(x + 8, H * 0.36); c.stroke(); c.lineWidth = 4; for (const [dx, dy] of [[-40, -30], [36, -46], [-24, -70], [30, -84]]) { c.beginPath(); c.moveTo(x + 6, H * 0.46 + dy * 0.3); c.quadraticCurveTo(x + dx * 0.4, H * 0.46 + dy * 0.6, x + dx, H * 0.46 + dy); c.stroke(); } }
    c.globalAlpha = 0.25; c.fillStyle = '#a3e635'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(R() * W, H * 0.56 + R() * 40, 220, 22, 0, 0, 7); c.fill(); }
  } else if (m.deco === 'beach') {   // coqueiros e veleiro
    c.globalAlpha = 0.85; for (const x of [130, 330, 1270, 1480]) { c.strokeStyle = '#78350f'; c.lineWidth = 8; c.beginPath(); c.moveTo(x, H * 0.62); c.quadraticCurveTo(x + 20, H * 0.48, x + 8, H * 0.38); c.stroke();
      c.fillStyle = '#166534'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.55; c.beginPath(); c.moveTo(x + 8, H * 0.38); c.quadraticCurveTo(x + 8 + Math.cos(a) * 40, H * 0.38 + Math.sin(a) * 40 - 10, x + 8 + Math.cos(a) * 70, H * 0.38 + Math.sin(a) * 50 + 20); c.lineTo(x + 8 + Math.cos(a) * 30, H * 0.38 + Math.sin(a) * 26); c.fill(); } }
    c.globalAlpha = 0.6; c.fillStyle = '#f8fafc'; sil(() => { c.moveTo(800, H * 0.47); c.lineTo(800, H * 0.36); c.lineTo(850, H * 0.47); }); c.fillStyle = '#7c2d12'; sil(() => { c.moveTo(770, H * 0.47); c.lineTo(860, H * 0.47); c.lineTo(845, H * 0.49); c.lineTo(785, H * 0.49); });
  } else if (m.deco === 'mesa') {   // mesas vermelhas em camadas
    for (const [x, w2, h, a] of [[200, 300, 200, 0.5], [800, 360, 260, 0.6], [1380, 300, 180, 0.5]]) { c.globalAlpha = a; c.fillStyle = mix(m.hill, 0, 0.15); sil(() => { c.moveTo(x - w2 / 2, H * 0.6); c.lineTo(x - w2 / 2 + 20, H * 0.6 - h); c.lineTo(x + w2 / 2 - 20, H * 0.6 - h); c.lineTo(x + w2 / 2, H * 0.6); });
      c.fillStyle = 'rgba(0,0,0,.15)'; for (let y = H * 0.6 - h + 30; y < H * 0.6; y += 34) c.fillRect(x - w2 / 2 + 10, y, w2 - 20, 6); }
  } else if (m.deco === 'storm') {   // torres de energia e nuvens carregadas
    c.globalAlpha = 0.7; c.strokeStyle = '#0f172a'; c.lineWidth = 4; for (const x of [260, 820, 1380]) { c.beginPath(); c.moveTo(x - 30, H * 0.6); c.lineTo(x, H * 0.3); c.lineTo(x + 30, H * 0.6); c.moveTo(x - 40, H * 0.36); c.lineTo(x + 40, H * 0.36); c.stroke(); }
    c.globalAlpha = 0.5; c.fillStyle = '#0f0a2e'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(R() * W, 40 + R() * 120, 160, 50, 0, 0, 7); c.fill(); }
  } else if (m.deco === 'autumn') {   // árvores de outono
    for (let x = 20; x < W; x += 80 + R() * 60) { const y = H * 0.58 + R() * 24, s0 = 34 + R() * 22; c.globalAlpha = 0.7; c.fillStyle = '#451a03'; c.fillRect(x - 4, y - 6, 8, 36);
      c.fillStyle = ['#c2410c', '#d97706', '#b91c1c', '#ca8a04'][(R() * 4) | 0]; c.beginPath(); c.arc(x, y - s0 * 0.7, s0, 0, 7); c.arc(x - s0 * 0.6, y - s0 * 0.3, s0 * 0.7, 0, 7); c.arc(x + s0 * 0.6, y - s0 * 0.3, s0 * 0.7, 0, 7); c.fill(); }
  } else if (m.deco === 'graveyard') {   // lua cheia, lápides, cruzes e árvore torta
    c.globalAlpha = 0.9; c.fillStyle = '#e2e8f0'; c.shadowColor = '#cbd5e1'; c.shadowBlur = 50; c.beginPath(); c.arc(W * 0.7, 170, 62, 0, 7); c.fill(); c.shadowBlur = 0;
    c.globalAlpha = 0.75; c.fillStyle = '#0b1120'; for (let x = 60; x < W; x += 70 + R() * 70) { const h = 30 + R() * 30, y = H * 0.6; if (R() < 0.5) { c.beginPath(); c.roundRect(x, y - h, 26, h, [13, 13, 0, 0]); c.fill(); } else { c.fillRect(x + 10, y - h - 10, 6, h + 10); c.fillRect(x, y - h, 26, 6); } }
    c.strokeStyle = '#0b1120'; c.lineWidth = 8; c.beginPath(); c.moveTo(1200, H * 0.6); c.quadraticCurveTo(1180, H * 0.45, 1230, H * 0.35); c.stroke(); c.lineWidth = 4; for (const [dx, dy] of [[-50, -30], [40, -50], [-30, -70]]) { c.beginPath(); c.moveTo(1215, H * 0.42); c.lineTo(1215 + dx, H * 0.42 + dy); c.stroke(); }
  } else if (m.deco === 'neon') {   // prédios escuros com letreiros e contornos de neon
    for (let x = 0; x < W; x += 60 + R() * 50) { const w2 = 44 + R() * 50, h = 160 + R() * 280, col = ['#22d3ee', '#f472b6', '#a78bfa', '#facc15'][(R() * 4) | 0]; c.globalAlpha = 0.9; c.fillStyle = '#0b0420'; c.fillRect(x, H * 0.62 - h, w2, h);
      c.globalAlpha = 0.85; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 14; c.lineWidth = 2; c.strokeRect(x + 1, H * 0.62 - h + 1, w2 - 2, h); if (R() < 0.5) { c.fillStyle = col; c.fillRect(x + 6, H * 0.62 - h + 20, w2 - 12, 8); } c.shadowBlur = 0; }
  } else if (m.deco === 'moon') {   // estrelas, a Terra no céu e crateras
    for (let i = 0; i < 220; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + R() * 0.7})`; c.fillRect(R() * W, R() * H * 0.6, R() < 0.1 ? 2 : 1.2, R() < 0.1 ? 2 : 1.2); }
    const g2 = c.createRadialGradient(W * 0.25, 160, 10, W * 0.25, 170, 70); g2.addColorStop(0, '#60a5fa'); g2.addColorStop(0.6, '#1d4ed8'); g2.addColorStop(1, '#0c1e4a'); c.globalAlpha = 1; c.fillStyle = g2; c.beginPath(); c.arc(W * 0.25, 170, 64, 0, 7); c.fill();
    c.fillStyle = '#16a34a'; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(W * 0.25 - 14, 160, 22, 14, 0.4, 0, 7); c.ellipse(W * 0.25 + 20, 190, 14, 10, 0, 0, 7); c.fill();
    c.globalAlpha = 0.5; c.fillStyle = '#475569'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(150 + i * 260, H * 0.57, 50, 10, 0, 0, 7); c.fill(); }
  } else if (m.deco === 'crystal') {   // cristais brilhando nas paredes da caverna
    c.globalAlpha = 0.7; c.fillStyle = '#1e0b3a'; c.fillRect(0, 0, W, 60); for (let x = 0; x < W; x += 40) { c.beginPath(); c.moveTo(x, 60); c.lineTo(x + 20, 60 + 30 + R() * 50); c.lineTo(x + 40, 60); c.fill(); }
    for (let i = 0; i < 14; i++) { const x = R() * W, y = H * 0.45 + R() * H * 0.15, h = 40 + R() * 70, col = R() < 0.5 ? '#c084fc' : '#67e8f9'; c.globalAlpha = 0.8; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 20; c.beginPath(); c.moveTo(x - 10, y); c.lineTo(x, y - h); c.lineTo(x + 10, y); c.fill(); c.shadowBlur = 0; }
  } else if (m.deco === 'jungle') {   // cachoeiras e cipós
    for (const x of [300, 1250]) { c.globalAlpha = 0.85; const g3 = c.createLinearGradient(0, H * 0.25, 0, H * 0.62); g3.addColorStop(0, 'rgba(224,242,254,.9)'); g3.addColorStop(1, 'rgba(186,230,253,.4)'); c.fillStyle = g3; c.fillRect(x - 24, H * 0.25, 48, H * 0.37);
      c.fillStyle = mix(m.hill, 0, 0.2); c.fillRect(x - 70, H * 0.22, 140, 24); c.globalAlpha = 0.4; c.fillStyle = '#fff'; c.beginPath(); c.ellipse(x, H * 0.62, 70, 14, 0, 0, 7); c.fill(); }
    c.globalAlpha = 0.6; c.strokeStyle = '#14532d'; c.lineWidth = 3; for (let x = 20; x < W; x += 60 + R() * 60) { c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 20, 60 + R() * 60, x - 10, 120 + R() * 80); c.stroke(); }
  } else if (m.deco === 'orchard') {   // laranjeiras ao longe
    for (let x = 30; x < W; x += 70 + R() * 50) { const y = H * 0.58 + R() * 20, s = 26 + R() * 16; c.globalAlpha = 0.6; c.fillStyle = mix(m.hill, 0, 0.2); c.fillRect(x - 3, y - 4, 6, 26); sil(() => c.arc(x, y - s * 0.6, s, 0, 7));
      c.globalAlpha = 0.75; c.fillStyle = '#fb923c'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + (R() - 0.5) * s * 1.4, y - s * 0.6 + (R() - 0.5) * s * 1.2, 3.2, 0, 7); c.fill(); } }
  }
  c.globalAlpha = 1;
  // nuvens: desenhadas uma vez e andam com o vento no draw
  clouds = Array.from({ length: 7 }, (_, i) => ({ x: R() * W, y: 60 + R() * 220, s: 30 + R() * 40, a: ['night', 'storm', 'swamp', 'volcano', 'graveyard', 'neon', 'moon', 'crystal'].includes(m.deco) ? 0.08 : 0.5 + R() * 0.3, z: 0.4 + i / 10 }));
}
let clouds = [], tSea = 0;
function cloud(x, y, s, a) {
  ctx.globalAlpha = a; ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.ellipse(x, y, s * 1.9, s * 0.55, 0, 0, 7); ctx.arc(x - s * 0.7, y - s * 0.25, s * 0.6, 0, 7); ctx.arc(x + s * 0.2, y - s * 0.5, s * 0.8, 0, 7); ctx.arc(x + s * 1.0, y - s * 0.2, s * 0.55, 0, 7); ctx.fill();
  ctx.globalAlpha = a * 0.35; ctx.fillStyle = '#94a3b8'; ctx.beginPath(); ctx.ellipse(x, y + s * 0.3, s * 1.7, s * 0.25, 0, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
}
// água do fundo com ondas que andam
function sea() {
  const m = M.map, g = ctx.createLinearGradient(0, SEA_Y, 0, H); g.addColorStop(0, m.sea[0]); g.addColorStop(1, m.sea[1]);
  ctx.globalAlpha = 0.92; ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 10) ctx.lineTo(x, SEA_Y + 4 * Math.sin(x * 0.02 + tSea * 2) + 2 * Math.sin(x * 0.05 - tSea * 3));
  ctx.lineTo(W, H); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2; ctx.beginPath();
  for (let x = 0; x <= W; x += 10) { const y = SEA_Y + 4 * Math.sin(x * 0.02 + tSea * 2) + 2 * Math.sin(x * 0.05 - tSea * 3); x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 18; i++) { const x = (i * 97 + tSea * 22) % W; ctx.fillRect(x, SEA_Y + 14 + (i % 3) * 9, 18 + (i % 4) * 6, 2); }
}
// ---------- poderes (garagem > poderes): efeitos do ParticleFX Studio (assets/fx, uso comercial livre e sem crédito),
// tiras de 8 quadros de 160 px sem fundo. Só visual: nada aqui mexe na partida (sorteios com rnd). ----------
const FXIMG = {};
const fxImg = n => (FXIMG[n] ??= typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: `assets/fx/${n}.webp` }));
const glowC = (c, a) => `rgba(${c},${a})`;
const VHUE = { trator: 0, jipe: 24, blindado: -28, colhe: 48, moto: 92, caminhao: -62, monster: 140, hover: 180, mecha: -118, raptor: 70, tricera: -40, rex: 160, escorpiao: -150, aranha: 210, cobra: 115 };
const VSIZE = v => (VEH[v]?.mount ? 1.18 : ['caminhao', 'mecha', 'monster', 'blindado'].includes(v) ? 1.1 : v === 'moto' || v === 'hover' ? 0.92 : 1);
const WFX = { anjo: ['divineSmite', 1, 7, 0.8], morcego: ['voidCollapse', 1, 7, 0.5], borboleta: ['starfallBarrage', 2, 7, 0.72], dragao: ['fireball', 4, 7, 0.62], fenix: ['phoenixDive', 1, 7, 0.78], cristal: ['frostNova', 0, 7, 0.5], trovao: ['thunderGod', 2, 7, 0.84], trevas: ['blackHoleVortex', 0, 7, 0.5], arcoiris: ['spiritBomb', 2, 7, 0.68] };
const hueOf = t => VHUE[t.veh] || 0;
const isSS = p => p.S === VEH[p.from.veh]?.shots[2];   // especial: orbe brilhante mesmo sem poder
const powKey = look => (GEAR.poder.items[look?.ar?.poder] ? look.ar.poder : null);
// quadro da tira: f0..f1 ao longo da vida da partícula (loop = repete)
function sprite(c, n, f, x, y, size, ay = 0.5, alpha = 1, filter = '') {
  const im = fxImg(n); if (!im?.complete || !im.naturalWidth) return false;
  c.save(); c.globalAlpha = alpha; if (filter) c.filter = filter; c.drawImage(im, (f & 7) * 160, 0, 160, 160, x - size / 2, y - size * ay, size, size); c.restore(); return true;
}
// tiro no ar: rastro, orbe (o especial e os poderes usam a esfera de energia do ParticleFX tingida na cor do poder)
function projFx(p) {
  const k = powKey(p.from.look), P = k && GEAR.poder.items[k], R = EQ(p.from.look, 'rastro'), ss = isSS(p), r = p.S.r > 50 ? 7 : 5, t0 = p.trail[0] || p;
  const tc = R ? null : P ? P.c : ss ? '186,230,253' : null;
  if (R?.rainbow) ctx.strokeStyle = trailCol(ctx, R, t0.x, p.x);
  else { const tr = ctx.createLinearGradient(t0.x, t0.y, p.x, p.y), c = R ? R.c : tc || '255,237,213'; tr.addColorStop(0, glowC(c, 0)); tr.addColorStop(1, glowC(c, 0.85)); ctx.strokeStyle = tr; }
  ctx.lineWidth = P || ss || R ? 5 : 3; ctx.lineCap = 'round'; ctx.beginPath(); p.trail.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y))); ctx.stroke(); ctx.lineCap = 'butt';
  if (p.y < 0) { ctx.fillStyle = '#fde047'; ctx.beginPath(); ctx.moveTo(p.x, 6); ctx.lineTo(p.x - 8, 20); ctx.lineTo(p.x + 8, 20); ctx.fill(); }
  if (!P && !ss) {   // bala comum
    ctx.fillStyle = p.mul > 1 ? '#7f1d1d' : '#111'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(p.x - r * 0.35, p.y - r * 0.35, r * 0.35, 0, 7); ctx.fill();
    ctx.fillStyle = '#f97316'; ctx.shadowColor = '#f97316'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(p.x - Math.sign(p.vx) * r, p.y - Math.sign(p.vy) * r * 0.5, 2.5, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    return;
  }
  const size = ss ? 74 : 54, f = Math.floor(tSea * 16);
  const hue = (P?.hue || 0) + hueOf(p.from);
  if (!sprite(ctx, 'animeSpiralEnergySphere', f, p.x, p.y, size * VSIZE(p.from.veh), 0.5, 1, hue ? `hue-rotate(${hue}deg) saturate(1.4)` : '')) {
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3); g.addColorStop(0, '#fff'); g.addColorStop(0.4, glowC(P?.c || '186,230,253', 0.9)); g.addColorStop(1, glowC(P?.c || '186,230,253', 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, r * 3, 0, 7); ctx.fill();
  }
  if (k === 'meteoro') { ctx.fillStyle = '#44403c'; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.2, 0, 7); ctx.fill(); }
  if (M.parts.length < 400) M.parts.push({ x: p.x + rnd(-3, 3), y: p.y + rnd(-3, 3), vx: rnd(-0.6, 0.6), vy: rnd(-0.6, 0.6), life: rnd(0.25, 0.5), glow: true, c: P?.c || '186,230,253', s: rnd(2, 4), g: 0.1 });
}
// explosão: o efeito do poder (tira animada) por cima do clarão, mais faíscas
function boomFx(p, x, y, r) {
  const k = powKey(p.from.look), P = k && GEAR.poder.items[k], ss = isSS(p); if (!P && !ss) return;
  const c = P?.c || '186,230,253', big = ss ? 1.35 : 1;
  M.parts.push({ x, y, fx: true, flash: true, r: r * 1.5 * big, life: 0.4, max: 0.4, c, c2: '255,255,255' });
  const F = P?.fx || { n: 'spiritBomb', f0: 4, f1: 7, ay: 0.7, s: 3.2, d: 0.55 };
  const vh = hueOf(p.from), sz = VSIZE(p.from.veh);
  M.parts.push({ x, y, fx: true, spr: F.n, f0: F.f0, f1: F.f1, ay: F.ay, size: Math.max(150, r * F.s * big) * sz, life: F.d, max: F.d, loop: F.loop || 0, filt: vh ? `hue-rotate(${vh}deg) saturate(1.25)` : '' });
  const wk = p.from.look?.ar?.asas, Wx = WFX[wk];   // asas: segunda camada por cima (menor, um pouco depois)
  if (Wx) setTimeout(() => { if (M) M.parts.push({ x, y, fx: true, spr: Wx[0], f0: Wx[1], f1: Wx[2], ay: Wx[3], size: Math.max(110, r * 2.6 * big), life: 0.75, max: 0.75, filt: '' }); }, 160);
  for (let i = 0; i < 18 * big; i++) M.parts.push({ x, y, vx: rnd(-5, 5), vy: rnd(-7, 1), life: rnd(0.4, 0.9), glow: true, s: rnd(2, 4), c, g: -0.1 });
  if (k === 'meteoro' || k === 'abismo' || k === 'raio') M.shake = Math.min(26, M.shake + 8);
  if (ss) { M.shake = Math.max(M.shake, 26); M.flashFx = { c, t: 0.55, max: 0.55, a: 0.65 }; }
}
// partículas de efeito: tira animada, clarão e brilho
function partFx(p) {
  if (p.spr) { const t = 1 - p.life / p.max, n = p.f1 - p.f0 + 1, f = p.f0 + (p.loop ? Math.floor(t * n * p.loop) % n : Math.min(n - 1, Math.floor(t * n)));
    sprite(ctx, p.spr, f, p.x, p.y, p.size, p.ay, Math.min(1, p.life / Math.min(0.25, p.max) + 0.2), p.filt || ''); return; }
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  if (p.flash) { const f = p.life / p.max, g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * (1.3 - f * 0.5)); g.addColorStop(0, glowC(p.c2, f)); g.addColorStop(0.4, glowC(p.c, f * 0.8)); g.addColorStop(1, glowC(p.c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.3, 0, 7); ctx.fill(); }
  else { ctx.globalAlpha = Math.min(1, p.life * 2.2); const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 2); g.addColorStop(0, glowC(p.c, 1)); g.addColorStop(1, glowC(p.c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * 2, 0, 7); ctx.fill(); }
  ctx.restore();
}
// ---------- vida no mapa: clima (partículas), redemoinho de raios e câmera ----------
// redemoinho: coluna de vento elétrico que pega o tiro, gira com ele subindo e solta para o outro lado (igual em todo aparelho:
// depende só da posição e da velocidade do tiro). spinStep anda um passo do giro; devolve false quando solta.
const SPIN_N = 64;
function spinStep(p) {
  const S = p.spin; S.k++; S.cy = Math.max(40, S.cy - 1.5);
  const a = S.a + S.k * 0.24; p.x = S.v.x + Math.cos(a) * 30; p.y = S.cy + Math.sin(a) * 12;
  if (S.k < SPIN_N) return true;
  p.vx = -(S.vx0 || 2) * 0.85; p.vy = -Math.abs(S.vy0) * 0.45 - 4.5; p.spin = null; return false;
}
function vortexHit(p, x, y) {
  for (const v of M.vort || []) if (!p.inV?.includes(v.i) && Math.abs(x - v.x) < 34 && y > v.top && y < v.bot) {
    (p.inV ??= []).push(v.i); p.spin = { v, k: 0, a: x < v.x ? Math.PI : 0, cy: y, vx0: p.vx, vy0: p.vy }; return true;   // pega o tiro: gira subindo e solta para o outro lado
  }
  return false;
}
function drawVortex() {
  for (const v of M.vort || []) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 14; k++) { const y = v.top + (v.bot - v.top) * (k / 13), w = 16 + k * 2.6 + Math.sin(tSea * 3 + k) * 3, a = tSea * 6 + k * 0.7;
      ctx.strokeStyle = `rgba(${k % 2 ? '125,211,252' : '196,181,253'},${0.16 + 0.1 * Math.sin(a)})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(v.x + Math.sin(a * 0.5) * 6, y, w, 5, 0, a % 6.28, a % 6.28 + 4); ctx.stroke(); }
    if (Math.random() < 0.35) { ctx.strokeStyle = 'rgba(224,242,254,.9)'; ctx.shadowColor = '#7dd3fc'; ctx.shadowBlur = 12; ctx.lineWidth = 2; ctx.beginPath(); let x = v.x + rnd(-16, 16), y = v.top; ctx.moveTo(x, y);
      while (y < v.bot) { y += rnd(16, 34); x = v.x + rnd(-30, 30); ctx.lineTo(x, Math.min(y, v.bot)); } ctx.stroke(); }
    ctx.restore();
  }
}
// clima: partículas de fundo (só visual), conforme o mapa
function ambient() {
  const m = M.map, k = m.amb; if (!k) return;
  M.amb ??= [];
  const want = k === 'rain' ? 110 : k === 'fireflies' ? 26 : k === 'bats' ? 12 : 70;
  while (M.amb.length < want) M.amb.push({ x: rnd(0, W), y: rnd(-H, H), s: rnd(0.6, 1.4), o: rnd(0, 6) });
  ctx.save();
  for (const q of M.amb) {
    const w = M.wind * 0.12;
    if (k === 'snow') { q.y += 0.9 * q.s; q.x += w + Math.sin(tSea + q.o) * 0.4; ctx.fillStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(q.x, q.y, 2.2 * q.s, 0, 7); ctx.fill(); }
    else if (k === 'ash') { q.y -= 0.7 * q.s; q.x += w * 0.6 + Math.sin(tSea * 2 + q.o) * 0.5; ctx.fillStyle = `rgba(251,${120 + q.s * 60 | 0},60,${0.5 + 0.4 * Math.sin(tSea * 5 + q.o)})`; ctx.fillRect(q.x, q.y, 2.4 * q.s, 2.4 * q.s); if (q.y < -10) { q.y = H + 10; q.x = rnd(0, W); } continue; }
    else if (k === 'rain') { q.y += 14 * q.s; q.x += w * 3; ctx.strokeStyle = 'rgba(186,230,253,.45)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - w * 4, q.y - 16 * q.s); ctx.stroke(); }
    else if (k === 'leaves') { q.y += 0.8 * q.s; q.x += w + Math.sin(tSea * 1.5 + q.o) * 1.2; ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(tSea * 2 + q.o); ctx.fillStyle = ['#ea580c', '#f59e0b', '#b91c1c'][q.o | 0 % 3] || '#ea580c'; ctx.beginPath(); ctx.ellipse(0, 0, 5 * q.s, 2.4 * q.s, 0, 0, 7); ctx.fill(); ctx.restore(); }
    else if (k === 'fireflies') { q.x += Math.sin(tSea * 0.7 + q.o) * 0.6; q.y += Math.cos(tSea * 0.5 + q.o) * 0.4; const a = 0.4 + 0.6 * Math.max(0, Math.sin(tSea * 2 + q.o * 3)); ctx.fillStyle = `rgba(217,249,157,${a})`; ctx.shadowColor = '#bef264'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(q.x, q.y, 2.2, 0, 7); ctx.fill(); ctx.shadowBlur = 0; if (q.y > H || q.y < 0) q.y = rnd(100, SEA_Y); continue; }
    else if (k === 'bats') { q.x += 2.2 * q.s + w; q.y += Math.sin(tSea * 4 + q.o) * 1.4; const f = Math.sin(tSea * 18 + q.o) * 4; ctx.fillStyle = 'rgba(2,6,23,.85)'; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 7, q.y - f); ctx.lineTo(q.x - 3, q.y); ctx.lineTo(q.x + 3, q.y); ctx.lineTo(q.x + 7, q.y - f); ctx.fill(); if (q.x > W + 20) { q.x = -20; q.y = rnd(40, H * 0.5); } continue; }
    else if (k === 'sparkle' || k === 'mist') { q.y -= 0.35 * q.s; q.x += w * 0.4 + Math.sin(tSea + q.o) * 0.3; const a = 0.3 + 0.5 * Math.max(0, Math.sin(tSea * 2.5 + q.o * 4)); ctx.fillStyle = k === 'mist' ? `rgba(236,254,255,${a * 0.6})` : `rgba(${q.o > 3 ? '103,232,249' : '216,180,254'},${a})`; ctx.beginPath(); ctx.arc(q.x, q.y, (k === 'mist' ? 3 : 1.8) * q.s, 0, 7); ctx.fill(); if (q.y < -10) { q.y = H + 10; q.x = rnd(0, W); } continue; }
    else if (k === 'sand') { q.x += 3 * q.s + w * 3; q.y += Math.sin(tSea + q.o) * 0.3; ctx.strokeStyle = 'rgba(253,230,138,.35)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - 14 * q.s, q.y); ctx.stroke(); if (q.x > W + 20) { q.x = -20; q.y = rnd(0, SEA_Y); } continue; }
    if (q.y > H + 10) { q.y = -10; q.x = rnd(-50, W + 50); } if (q.x > W + 60) q.x = -50; if (q.x < -60) q.x = W + 50;
  }
  ctx.restore();
  if (m.deco === 'storm' && Math.random() < 0.006) { M.flash = 0.25; setTimeout(() => sfx.play('boomBig', 0.35), 400 + Math.random() * 900); }   // relâmpago ao longe
  if (M.flash > 0) { ctx.fillStyle = `rgba(224,231,255,${M.flash})`; ctx.fillRect(0, 0, W, H); M.flash -= 0.02; }
}
// câmera: o jogador escolhe a distância (mapa inteiro, médio ou perto); perto e médio seguem o tiro ou o veículo da vez
const ZOOMS = [[1, 'mapa inteiro'], [1.25, 'médio'], [1.55, 'perto']];
function zoomNext() { const a = ensure(G.S); a.zoom = ((a.zoom || 0) + 1) % ZOOMS.length; save(); if (M) { M.cam = null; banner(`câmera: ${ZOOMS[a.zoom][1]}`); } }
function camera() {
  const z = ZOOMS[ensure(G.S).zoom || 0]?.[0] || 1; if (z === 1) return [1, 0, 0];
  const p = M.proj.find(q => !q.wait), t = M.t[M.turn], fx = p ? p.x : t.x, fy = p ? p.y : t.y - 60;
  M.cam ??= { x: fx, y: fy }; M.cam.x += (fx - M.cam.x) * 0.08; M.cam.y += (fy - M.cam.y) * 0.08;
  const vw = W / z, vh = H / z, x = Math.max(0, Math.min(W - vw, M.cam.x - vw / 2)), y = Math.max(0, Math.min(H - vh, M.cam.y - vh / 2));
  return [z, x, y];
}
function draw() {
  const k = cv._k || 1, m = M.map;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  if (bgc) ctx.drawImage(bgc, 0, 0); else { ctx.fillStyle = m.sky[1]; ctx.fillRect(0, 0, W, H); }
  tSea += 1 / 60;
  for (const c of clouds) { c.x += (0.05 + M.wind * 0.04) * c.z; if (c.x > W + 120) c.x = -120; if (c.x < -120) c.x = W + 120; cloud(c.x, c.y, c.s, c.a); }   // nuvens andam com o vento
  { const [z, cx, cy] = camera(); if (z !== 1) { ctx.setTransform(k * z, 0, 0, k * z, -cx * k * z, -cy * k * z); if (bgc) ctx.drawImage(bgc, 0, 0); } }
  ambient();
  if (M.shake) ctx.translate(rnd(-M.shake, M.shake), rnd(-M.shake, M.shake));
  ctx.drawImage(terr, 0, 0);
  drawVortex();
  aimGuide();
  if (M.dark?.t > 0) {   // escuridão do especial: o mapa apaga e só quem atira brilha
    const D = M.dark, f = Math.min(1, D.t / 0.35, (D.max - D.t) / 0.25 + 0.2); D.t -= 1 / 60;
    ctx.fillStyle = `rgba(2,6,23,${0.62 * f})`; ctx.fillRect(-W, -H, W * 3, H * 3);
    const g = ctx.createRadialGradient(D.x, D.y, 0, D.x, D.y, 260); g.addColorStop(0, `rgba(${D.c},${0.55 * f})`); g.addColorStop(1, `rgba(${D.c},0)`);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(D.x - 260, D.y - 260, 520, 520); ctx.restore();
  }
  for (const t of M.t) if (!t.dead) drawVeh(t);
  for (const p of M.proj) { if (p.wait > 0) continue; projFx(p); }
  for (const p of M.parts) {
    if (p.ring) { ctx.strokeStyle = `rgba(${p.col || '253,224,71'},${p.life * 2.5})`; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (1.4 - p.life), 0, 7); ctx.stroke();
      if (!p.col) { ctx.fillStyle = `rgba(255,200,80,${p.life * 1.6})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.8 * (1.2 - p.life), 0, 7); ctx.fill(); }   // clarão da explosão
      continue; }
    if (p.fxmist) { ctx.globalAlpha = Math.min(0.45, p.life * 0.6); ctx.fillStyle = `rgba(${p.c},.5)`; ctx.beginPath(); ctx.arc(p.x, p.y, p.s * (1.6 - p.life), 0, 7); ctx.fill(); ctx.globalAlpha = 1; continue; }
    if (p.fx || p.glow) { partFx(p); continue; }
    ctx.globalAlpha = Math.min(1, p.life * 2); ctx.fillStyle = p.c; ctx.fillRect(p.x, p.y, p.s, p.s); ctx.globalAlpha = 1;
  }
  sea();
  ctx.textAlign = 'center';
  for (const n of M.nums) { const s = n.heal ? n.v : `-${n.v}`; ctx.font = '900 24px system-ui, sans-serif'; ctx.lineWidth = 5; ctx.strokeStyle = '#000'; ctx.strokeText(s, n.x, n.y); ctx.fillStyle = n.heal ? '#86efac' : n.self ? '#fca5a5' : '#fde047'; ctx.fillText(s, n.x, n.y); }
  ctx.setTransform(k, 0, 0, k, 0, 0);
  hud();
}
// placa de jogador: nome, veículo, vida em número e barra, especial; brilha na vez dele
function plate(p, x, turn, mine, ally = mine) {
  ctx.textAlign = 'left';
  const w = 380, h = 96, V = VEH[p.veh], f = Math.max(0, p.hp / p.max);
  ctx.fillStyle = 'rgba(2,6,23,.78)'; ctx.beginPath(); ctx.roundRect(x, 14, w, h, 16); ctx.fill();
  ctx.globalAlpha = p.dead ? 0.45 : 1; ctx.strokeStyle = turn ? '#fde047' : ally ? 'rgba(74,222,128,.45)' : 'rgba(248,113,113,.45)'; ctx.lineWidth = turn ? 4 : 2; ctx.stroke();
  ctx.fillStyle = V.col; ctx.beginPath(); ctx.arc(x + 46, 62, 32, 0, 7); ctx.fill();
  pilot(ctx, x + 46, 62, 29, p.img);
  ctx.strokeStyle = V.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x + 46, 62, 31, 0, 7); ctx.stroke();
  ctx.fillStyle = ally ? '#bbf7d0' : '#fecaca'; ctx.font = '900 21px system-ui, sans-serif'; ctx.fillText(p.name.slice(0, 16) + (mine ? '  (você)' : ''), x + 88, 42);
  ctx.fillStyle = '#94a3b8'; ctx.font = '700 14px system-ui, sans-serif'; ctx.fillText(V.label + (mine ? `  · ${PATS[patOf(ensure(G.S).pts || 0)][1]}` : '') + (turn ? '  · na vez' : ''), x + 88, 62);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(x + 88, 72, 230, 14);
  ctx.fillStyle = f > 0.5 ? '#22c55e' : f > 0.25 ? '#eab308' : '#ef4444'; ctx.fillRect(x + 88, 72, 230 * f, 14);
  ctx.fillStyle = '#a855f7'; ctx.fillRect(x + 88, 90, 230 * p.ss / 100, 5);
  ctx.fillStyle = '#f8fafc'; ctx.font = '800 14px system-ui, sans-serif'; ctx.fillText(`${Math.ceil(p.hp)}`, x + 326, 85); ctx.globalAlpha = 1;
}
function darkBanner() {
  const D = M.dark; if (!(D?.t > 0)) return; const f = Math.min(1, D.t / 0.35, (D.max - D.t) / 0.2);
  ctx.save(); ctx.globalAlpha = f; ctx.textAlign = 'center';
  const g = ctx.createLinearGradient(0, H * 0.3, 0, H * 0.42); g.addColorStop(0, `rgba(${D.c},0)`); g.addColorStop(0.5, `rgba(${D.c},.35)`); g.addColorStop(1, `rgba(${D.c},0)`);
  ctx.fillStyle = g; ctx.fillRect(0, H * 0.3, W, H * 0.12);
  ctx.font = '900 54px system-ui, sans-serif'; ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.strokeText(`★ ${D.n}`, W / 2, H * 0.38); ctx.fillStyle = '#fff'; ctx.shadowColor = `rgb(${D.c})`; ctx.shadowBlur = 24; ctx.fillText(`★ ${D.n}`, W / 2, H * 0.38);
  ctx.shadowBlur = 0; ctx.font = '800 20px system-ui, sans-serif'; ctx.fillStyle = `rgb(${D.c})`; ctx.fillText(`especial de ${D.who}`, W / 2, H * 0.38 + 30); ctx.restore();
}
function hud() {
  if (M.flashFx?.t > 0) { const F = M.flashFx; F.t -= 1 / 60; ctx.fillStyle = `rgba(${F.c},${F.a * Math.max(0, F.t / F.max)})`; ctx.fillRect(0, 0, W, H); }
  darkBanner();
  const t = M.t[M.turn], me = M.t[M.me], V = VEH[me.veh], mine = t === me && !M.over;
  // placas dos jogadores (esquerda e direita)
  [0, 1].forEach(sd => { const list = M.t.filter(x => x.team === sd), k = list.length > 1 ? Math.max(0.4, 0.62 - (list.length - 2) * 0.06) : 1;
    list.forEach((p, j) => { ctx.save(); ctx.translate(sd ? W - 18 - 380 * k : 18, j * 102 * k); ctx.scale(k, k); plate(p, 0, seatOfT(p) === M.turn && !M.over, p === me, p.team === me.team); ctx.restore(); }); });
  // meio: bússola do vento e relógio do turno
  ctx.fillStyle = 'rgba(2,6,23,.8)'; ctx.beginPath(); ctx.roundRect(W / 2 - 150, 14, 300, 100, 16); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.stroke();
  const wx = W / 2 - 72, wy = 58;
  ctx.fillStyle = '#0b1220'; ctx.beginPath(); ctx.arc(wx, wy, 32, 0, 7); ctx.fill(); ctx.strokeStyle = '#334155'; ctx.lineWidth = 3; ctx.stroke();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; ctx.strokeStyle = 'rgba(148,163,184,.5)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(wx + Math.cos(a) * 26, wy + Math.sin(a) * 26); ctx.lineTo(wx + Math.cos(a) * 30, wy + Math.sin(a) * 30); ctx.stroke(); }
  if (M.wind) {
    const s = Math.sign(M.wind), L = 6 + Math.abs(M.wind) * 1.4, wc = Math.abs(M.wind) > 6 ? '#f87171' : Math.abs(M.wind) > 3 ? '#fbbf24' : '#38bdf8';
    ctx.strokeStyle = wc; ctx.fillStyle = wc; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(wx - s * L, wy); ctx.lineTo(wx + s * L, wy); ctx.stroke(); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(wx + s * (L + 9), wy); ctx.lineTo(wx + s * (L - 2), wy - 8); ctx.lineTo(wx + s * (L - 2), wy + 8); ctx.fill();
  }
  ctx.textAlign = 'center'; ctx.font = '900 12px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.fillText('VENTO', wx, 22);
  ctx.font = '900 15px system-ui, sans-serif'; ctx.fillStyle = '#f8fafc'; ctx.fillText(M.wind ? String(Math.abs(M.wind)) : 'calmo', wx, 106);
  // relógio em anel
  const cx = W / 2 + 72, cy = 58, f = M.phase === 'aim' && !M.over ? Math.max(0, M.left) / TURN_S : 0;
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(cx, cy, 30, 0, 7); ctx.stroke();
  ctx.strokeStyle = M.left < 6 ? '#ef4444' : '#22c55e'; ctx.beginPath(); ctx.arc(cx, cy, 30, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); ctx.stroke();
  ctx.font = '900 28px system-ui, sans-serif'; ctx.fillStyle = f ? (M.left < 6 ? '#ef4444' : '#f8fafc') : '#475569'; ctx.fillText(f ? String(Math.ceil(M.left)) : '–', cx, cy + 10);
  ctx.font = '900 12px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.fillText('TEMPO', cx, 106);
  ctx.font = '700 13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(241,245,249,.85)'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)';
  const lab = `${M.map.label} · ${ARENAS[M.arena].label}`; ctx.strokeText(lab, W / 2, 134); ctx.fillText(lab, W / 2, 134);
  ctx.textAlign = 'left';
  // balões de emote em cima dos veículos
  for (const p of M.t) if (p.emo && p.emoT > 0 && !p.dead) {
    const big = [...p.emo].length <= 3, fs = big ? 26 : 17; ctx.font = `800 ${fs}px system-ui, sans-serif`;
    const words = p.emo.split(' '), lines = ['']; for (const w of words) { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (ctx.measureText(t).width > 230 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; } if (lines.length > 2) { lines.length = 2; lines[1] = lines[1].slice(0, 28) + '…'; }
    const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + 26, hgt = lines.length * (fs + 6) + 16, top = p.y - (VEH[p.veh]?.mount ? 150 : 108) - hgt;
    const bx = Math.max(6, Math.min(W - w - 6, p.x - w / 2)), byy = Math.max(6, top);
    ctx.globalAlpha = Math.min(1, p.emoT * 2); ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.roundRect(bx, byy, w, hgt, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(p.x - 8, byy + hgt); ctx.lineTo(p.x + 8, byy + hgt); ctx.lineTo(p.x, byy + hgt + 12); ctx.fill();
    ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; lines.forEach((l, k) => ctx.fillText(l, bx + w / 2, byy + 8 + fs + k * (fs + 6))); ctx.textAlign = 'left'; ctx.globalAlpha = 1;
  }

  // console de baixo: tiros | força | itens | motor e ângulo
  const by = H - 118, bh = 106;
  const pg0 = ctx.createLinearGradient(0, by, 0, by + bh); pg0.addColorStop(0, 'rgba(15,23,42,.94)'); pg0.addColorStop(1, 'rgba(2,6,23,.97)');
  ctx.fillStyle = pg0; ctx.beginPath(); ctx.roundRect(14, by, W - 28, bh, 16); ctx.fill();
  ctx.strokeStyle = mine ? 'rgba(253,224,71,.6)' : 'rgba(255,255,255,.1)'; ctx.lineWidth = 2; ctx.stroke();
  const key = (k, x, y) => { ctx.font = '900 12px system-ui, sans-serif'; const w = Math.max(18, ctx.measureText(k).width + 10); ctx.fillStyle = '#e2e8f0'; ctx.beginPath(); ctx.roundRect(x, y, w, 18, 4); ctx.fill(); ctx.fillStyle = '#0f172a'; ctx.textAlign = 'center'; ctx.fillText(k, x + w / 2, y + 13); ctx.textAlign = 'left'; return w; };
  // tiros 1 2 3
  V.shots.forEach((S, i) => {
    const x = 30 + i * 128, y = by + 12, on = me.shot === i, lock = i === 2 && me.ss < 100;
    ctx.fillStyle = on ? 'rgba(253,224,71,.18)' : 'rgba(255,255,255,.04)'; ctx.beginPath(); ctx.roundRect(x, y, 120, 54, 10); ctx.fill();
    ctx.strokeStyle = on ? '#fde047' : i === 2 ? 'rgba(232,121,249,.5)' : 'rgba(255,255,255,.12)'; ctx.lineWidth = on ? 2.5 : 1.5; ctx.stroke();
    key(String(i + 1), x + 6, y + 6);
    ctx.font = '800 13px system-ui, sans-serif'; ctx.fillStyle = lock ? '#64748b' : i === 2 ? '#f0abfc' : '#f8fafc'; ctx.fillText(S.n.length > 12 ? S.n.slice(0, 11) + '…' : S.n, x + 30, y + 20);
    ctx.font = '700 12px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.fillText(lock ? `carrega ${Math.floor(me.ss)}%` : `dano ${S.kind === 'triple' ? `3×${S.dmg}` : S.kind === 'five' ? `5×${S.dmg}` : S.dmg}`, x + 8, y + 44);
  });
  // barra do especial embaixo dos tiros
  ctx.fillStyle = '#1e293b'; ctx.fillRect(30, by + 76, 376, 8); ctx.fillStyle = me.ss >= 100 ? '#e879f9' : '#a855f7'; ctx.fillRect(30, by + 76, 376 * me.ss / 100, 8);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#94a3b8'; ctx.fillText(`ESPECIAL ${Math.floor(me.ss)}% · enche com o dano que você dá e leva`, 30, by + 99);
  // força: régua 0..100 com a marca do último tiro
  const px = 432, pw = W - 432 - 528, py = by + 38;
  ctx.font = '900 14px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1'; ctx.fillText('FORÇA', px, by + 25);
  key('segure ESPAÇO', px + 58, by + 11);
  ctx.textAlign = 'right'; ctx.font = '900 18px system-ui, sans-serif'; ctx.fillStyle = M.charging ? '#fde047' : '#64748b'; ctx.fillText(M.charging || mine ? String(Math.round(M.pow)) : '', px + pw, by + 27); ctx.textAlign = 'left';
  ctx.fillStyle = '#0b1220'; ctx.beginPath(); ctx.roundRect(px, py, pw, 30, 8); ctx.fill();
  const pg = ctx.createLinearGradient(px, 0, px + pw, 0); pg.addColorStop(0, '#22c55e'); pg.addColorStop(0.55, '#eab308'); pg.addColorStop(1, '#ef4444');
  const pv = t === me || M.charging ? M.pow : 0;
  ctx.save(); ctx.beginPath(); ctx.roundRect(px, py, pw, 30, 8); ctx.clip(); ctx.fillStyle = pg; ctx.fillRect(px, py, pw * pv / 100, 30); ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fillRect(px, py, pw * pv / 100, 10); ctx.restore();
  ctx.font = '700 11px system-ui, sans-serif'; ctx.textAlign = 'center';
  for (let i = 0; i <= 10; i++) { const x = px + pw * i / 10; ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fillRect(x, py + (i % 5 ? 20 : 14), 1, i % 5 ? 10 : 16); if (i % 2 === 0) { ctx.fillStyle = '#64748b'; ctx.fillText(String(i * 10), x, py + 46); } }
  ctx.textAlign = 'left';
  if (me.lastPow != null) { const x = px + pw * me.lastPow / 100; ctx.fillStyle = '#f8fafc'; ctx.beginPath(); ctx.moveTo(x - 6, py - 8); ctx.lineTo(x + 6, py - 8); ctx.lineTo(x, py - 1); ctx.fill(); ctx.fillRect(x - 1, py, 2, 30); }
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#64748b'; ctx.fillText('▼ branco = força do seu último tiro', px, by + 99);
  // itens Q W E
  const ix = W - 506;
  ctx.font = '900 14px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1'; ctx.fillText('ITENS', ix, by + 25); ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#64748b'; ctx.fillText(me.used ? 'já usou neste turno' : '1 por turno', ix + 52, by + 25);
  for (let i = 0; i < SLOTS; i++) {
    const k = me.bag[i], x = ix + i * 74, y = by + 36, I = ITEMS[k], ok = I && !me.used && mine;
    ctx.fillStyle = I ? (ok ? 'rgba(125,211,252,.14)' : 'rgba(255,255,255,.05)') : 'rgba(255,255,255,.02)'; ctx.beginPath(); ctx.roundRect(x, y, 66, 58, 10); ctx.fill();
    ctx.strokeStyle = ok ? 'rgba(125,211,252,.65)' : 'rgba(255,255,255,.1)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.globalAlpha = I ? (ok ? 1 : 0.4) : 0.25; ctx.font = '28px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff'; ctx.fillText(I ? I.ic : '·', x + 33, y + 42); ctx.globalAlpha = 1; ctx.textAlign = 'left';
    key('QWE'[i], x + 3, y + 3);
  }
  // motor e ângulo
  const fx = W - 274;
  ctx.font = '900 14px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1'; ctx.fillText('MOTOR', fx, by + 25); key('← →', fx + 60, by + 11);
  ctx.fillStyle = '#0b1220'; ctx.beginPath(); ctx.roundRect(fx, by + 34, 236, 16, 6); ctx.fill(); ctx.fillStyle = '#f59e0b'; ctx.beginPath(); ctx.roundRect(fx, by + 34, Math.max(0, 236 * me.fuel / V.fuel), 16, 6); ctx.fill();
  ctx.font = '900 14px system-ui, sans-serif'; ctx.fillStyle = '#cbd5e1'; ctx.fillText(`ÂNGULO ${Math.round(me.ang)}°`, fx, by + 78); key('↑ ↓', fx + 116, by + 64); key('SHIFT fino', fx + 152, by + 64);
  ctx.font = '700 11px system-ui, sans-serif'; ctx.fillStyle = '#64748b'; ctx.fillText(`faixa do veículo: ${V.a0}° a ${V.a1}° · H = ajuda`, fx, by + 99);
  // aviso no meio
  if (M.msgT > 0) { ctx.globalAlpha = Math.min(1, M.msgT * 2); ctx.textAlign = 'center'; ctx.font = '900 44px system-ui, sans-serif'; ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.strokeText(M.msg.toUpperCase(), W / 2, H * 0.3); ctx.fillStyle = '#fde047'; ctx.fillText(M.msg.toUpperCase(), W / 2, H * 0.3); ctx.globalAlpha = 1; ctx.textAlign = 'left'; }
  // botões de toque acompanham
  document.querySelectorAll('[data-ar="shot"]').forEach(b => { const i = +b.dataset.id; b.classList.toggle('is-on', me.shot === i); b.disabled = i === 2 && me.ss < 100; });
  document.querySelectorAll('[data-ar="item"]').forEach(b => { const k = me.bag[+b.dataset.id]; b.textContent = k ? ITEMS[k].ic : '·'; b.disabled = !k || me.used || !mine; b.title = k ? ITEMS[k].n : 'vazio'; });
}
function visible() { const p = $('#p-artilharia'); return p && !p.hidden; }
function loop(ts) {
  raf = 0; if (!M) return;
  if (visible()) {
    const dt = last ? Math.min(0.05, (ts - last) / 1000) : 0; last = ts; acc += dt;
    while (acc >= 1 / 60) { update(1 / 60); acc -= 1 / 60; }
    draw();
  } else last = 0;
  raf = requestAnimationFrame(loop);
}

// ---------- tela ----------
function show(play) { if (!play) sfx.ambient?.(null); const sb = document.querySelector('[data-ar="snd"]'); if (sb) sb.textContent = sfx.isMuted() ? '🔇 som' : '🔊 som'; $('#ar-lobby').hidden = play; $('#ar-stage').hidden = !play; $('#ar-end').hidden = true; if (!play && $('#ar-help')) $('#ar-help').hidden = true; if (play) requestAnimationFrame(resize); }
function leave() {
  if (M && !M.over && !confirm(ARENAS[M.arena].entry ? 'Sair agora conta como derrota e a entrada fica com a arena. Sair?' : M.room || M.botp ? 'Sair do duelo conta como derrota. Sair?' : 'Sair do treino?')) return;
  if (M && !M.over) { finish(G.S, M.arena, false); if (M.room || M.botp) { const o = ensure(G.S); o.ol = (o.ol || 0) + 1; } save(); pushRank(); }
  if (M?.room && !M.over) { send({ k: 'bye' }); M.room.leave?.(); }
  M = null; if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); $('#ar-stage').classList.remove('is-fs'); show(false); render(); G.render?.(); lobby?.hi.send(hello());
}
let pick = { arena: 'treino', veh: 'trator', mode: 'online' };
const hue = t => { let h = 0; for (const c of String(t)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % 360; };
const ava = (name, cls = '') => `<i class="ar-ava ${cls}" style="--h:${hue(name)}" aria-hidden="true">${esc((name || '?')[0].toUpperCase())}</i>`;
const pct = (w, l) => (w + l ? Math.round(w / (w + l) * 100) : 0);
// barras de atributo do veículo (0 a 1)
const bars = V => { const dmg = Math.max(...V.shots.map(S => S.dmg * (S.kind === 'triple' ? 3 : S.kind === 'five' ? 5 : 1))); return [['vida', V.hp / 1300], ['mobilidade', V.fuel / 160], ['poder', dmg / 700]]; };
export function render() {
  const el = $('#ar-lobby'); if (!el || M) return;
  { const a0 = ensure(G.S); if (!pick.vset) { pick.vset = 1; if (owns(a0, a0.veh)) pick.veh = a0.veh; } if (!owns(a0, pick.veh)) pick.veh = 'trator'; }
  if (!lobbyP && visible()) openLobby().then(paintOnline);
  if (!pushedOnce && visible() && (ensure(G.S).w + ensure(G.S).l)) { pushedOnce = true; pushRank(); }   // quem já jogou entra no ranking sem precisar de outra partida
  paintBag();
  if (room) { el.innerHTML = roomHTML(); return; }
  const s = G.S, a = ensure(s), md = pick.mode === 'loja' ? 'online' : pick.mode, pts = Math.round(a.pts || 0), pi = patOf(pts), [, patN, patC] = PATS[pi];
  const tiles = [['vitórias', int(a.w)], ['derrotas', int(a.l)], ['aproveitamento', `${pct(a.w, a.l)}%`], ['online', `${int(a.ow || 0)}V ${int(a.ol || 0)}D`], ['sequência', `${int(a.streak || 0)}🔥`], ['ganhos', brl(a.earned)]];
  const MODES = [['online', '⚔️', 'normal', 'grátis · prêmio por vitória'], ['ranked', '🏆', 'ranqueada', 'vale dinheiro e pontos'], ['salas', '🏠', 'salas', '1x1 até 5x5, duo e times'], ['bots', '🎯', 'treino', 'treino e arenas']];
  const UTIL = [['garagem', '🧰', 'garagem'], ['bag', '🎒', 'mochila'], ['rank', '🏆', 'ranking']];
  el.innerHTML = `<header class="ar-prof" style="--pc:${patC}">
      <div class="ar-prof__pic"><img src="${vehPic(pick.veh, myLook())}" alt="${esc(myName())} no ${esc(VEH[pick.veh].label)}"></div>
      <div class="ar-prof__id"><b>${esc(myName())}</b>${patTag(pts)}<small>nível ${int(s.level || 1)} · ${int(pts)} pontos · ${esc(VEH[pick.veh].label)}</small>
        <div class="ar-prof__live"><span class="ar-dot"></span><b id="ar-count">${lobby ? peers.size + 1 : '…'}</b> online na artilharia</div></div>
      <div class="ar-prof__tiles">${tiles.map(([k, v]) => `<span><b>${v}</b><small>${k}</small></span>`).join('')}</div>
      <nav class="ar-util" aria-label="garagem, mochila e ranking">${UTIL.map(([k, ic, n]) => `<button class="ar-util__b${md === k ? ' is-on' : ''}" data-ar="${k === 'bag' ? 'bag' : 'mode'}" data-id="${k}" aria-label="${n}"><span>${ic}</span><small>${n}</small>${k === 'bag' ? `<i class="ar-util__n">${Object.values(a.inv).reduce((t, n) => t + n, 0)}</i>` : ''}</button>`).join('')}</nav>
    </header>
    <div class="ar-modes2" role="tablist">${MODES.map(([k, ic, n, t]) => `<button role="tab" aria-selected="${md === k}" class="ar-mode2 ar-mode2--${k}${md === k ? ' is-on' : ''}" data-ar="mode" data-id="${k}"><span class="ar-mode2__ic">${ic}</span><b>${n}</b><small>${t}</small></button>`).join('')}</div>
    ${md === 'garagem' ? garageHTML() : md === 'rank' ? rankHTML() : `<section class="ar-sec"><div class="ar-rhead"><h3 class="ar-h">seu veículo</h3><button class="btn btn--glass btn--sm" data-ar="mode" data-id="garagem">🧰 trocar na garagem</button></div>${vehsHTML()}</section>${modeHTML(md, a, s)}`}`;
}
const duelAr = () => (pick.mode === 'ranked' ? pick.tier || 'rk1' : pick.duel === 'amistoso' ? 'amistoso' : pick.duel === 'bet' ? arK(`bet${pick.bet || BETS[0]}`) : 'online');
function duelHTML() {
  const d = pick.duel || 'online';
  return `<div class="ar-duel"><span class="ar-lbl">valendo</span><div class="ar-chips">
    <button class="${d === 'amistoso' ? 'is-on' : ''}" data-ar="duel" data-id="amistoso">🤝 amistoso grátis</button>
    <button class="${d === 'online' ? 'is-on' : ''}" data-ar="duel" data-id="online">⚔️ normal (prêmio ${brl(ARENAS.online.prize)})</button>
    ${BETS.map(v => `<button class="${d === 'bet' && (pick.bet || BETS[0]) === v ? 'is-on' : ''}" data-ar="bet" data-id="${v}">💰 aposta ${brl(v)}</button>`).join('')}</div>
    <small class="muted">${d === 'amistoso' ? 'Jogue com amigos de graça: sem prêmio e sem pontos.' : d === 'bet' ? `Cada um paga ${brl(pick.bet || BETS[0])} quando a partida começa; quem vence leva ${brl((pick.bet || BETS[0]) * 1.9)}.` : 'Grátis, com prêmio pequeno por vitória e pontos no ranking.'} Vale para a partida rápida e para os desafios da lista.</small></div>`;
}
function modeHTML(md, a, s) {
  const side = `<aside class="ar-lob__side"><h3 class="ar-h">jogadores online</h3><div id="ar-online">${onlineHTML()}</div></aside>`;
  if (md === 'online') return `<div class="ar-lob"><section class="ar-lob__main">${duelHTML()}<div class="ar-quick" id="ar-quick">${quickHTML()}</div>
      <p class="muted small">Partida normal: grátis. Vitória paga ${brl(ARENAS.online.prize)} (${Math.max(0, FREE_WINS - (a.onl || 0))} prêmios hoje), +${PTS.online} pontos. Primeira vitória do dia: bônus de ${brl(50e3)}.</p></section>${side}</div>`;
  if (md === 'ranked') { const tk = RANKS.includes(pick.tier) ? pick.tier : 'rk1';
    return `<div class="ar-lob"><section class="ar-lob__main">
      <div class="ar-tiers">${RANKS.map((k, i) => { const A = ARENAS[k], e = canEnter(s, k); return `<button class="ar-tier ar-tier--${i}${tk === k ? ' is-on' : ''}" data-ar="tier" data-id="${k}"><span class="ar-tier__ic">${['🥉', '🥇', '💎'][i]}</span><b>${esc(A.label.replace('ranqueada ', ''))}</b><span>entrada <b>${brl(A.entry)}</b></span><span class="good">vitória paga ${brl(A.entry * A.pay)}</span>${e ? `<small class="bad">${esc(e)}</small>` : ''}</button>`; }).join('')}</div>
      <div class="ar-quick" id="ar-quick">${quickHTML(tk)}</div>
      <p class="muted small">Ranqueada vale dinheiro: a entrada sai da carteira quando a partida começa e a vitória paga ${ARENAS.rk1.pay}x. Vitória +${PTS.rank} pontos, derrota ${PTS.rankLoss}. Até ${RANK_DAY} por dia (${int(a.rk || 0)} hoje).</p></section>${side}</div>`; }
  if (md === 'salas') return `<div class="ar-lob"><section class="ar-lob__main"><h3 class="ar-h">criar sala</h3>${roomFormHTML()}
      <h3 class="ar-h">salas abertas</h3><div id="ar-rooms">${roomsHTML()}</div></section>${side}</div>`;
  return `<section class="ar-sec"><h3 class="ar-h">arena</h3>
      <div class="ar-arenas">${Object.entries(ARENAS).filter(([, A]) => !A.online).map(([k, A]) => { const e = canEnter(s, k); return `<button class="ar-arena${pick.arena === k ? ' is-on' : ''}" data-ar="arena" data-id="${k}" ${e && A.entry ? 'aria-disabled="true"' : ''}>
        <b>${esc(A.label)}</b><span class="ar-arena__in">${A.entry ? `entrada ${brl(A.entry)}` : 'grátis'}</span><span class="good">${A.entry ? `vitória paga ${brl(A.entry * A.pay)}` : A.free ? 'sem prêmio' : `vitória: ${brl(A.prize)} (${Math.max(0, FREE_WINS - a.free)} hoje)`}</span>
        <small class="muted">${esc(A.txt)} · contra ${esc(A.bot)}</small>${e && A.entry ? `<small class="bad">${esc(e)}</small>` : ''}</button>`; }).join('')}</div>
      <div class="ar-stats"><span>lucro hoje <b class="${a.net >= 0 ? 'good' : 'bad'}">${brl(a.net)}</b> <small class="muted">(teto ${brl(DAY_CAP)})</small></span><span><b>${a.paid}/${DAY_PAID}</b> partidas pagas hoje</span></div>
      <button class="btn btn--gold btn--lg ar-go" data-ar="go">${ARENAS[pick.arena].entry ? `pagar ${brl(ARENAS[pick.arena].entry)} e lutar` : ARENAS[pick.arena].free ? 'jogar de graça' : 'treinar'}</button></section>`;
}
// mochila numa janela própria (ícone 🎒), fora da tela principal
function paintBag() {
  const d = document.getElementById('ar-bagdlg'); if (!d?.open) return;
  const sc = d.querySelector('.ar-bagdlg__body')?.scrollTop || 0;
  d.innerHTML = `<div class="ar-bagdlg__head"><b>🎒 mochila de batalha</b><button class="btn btn--glass btn--sm" data-ar="bag-x" aria-label="fechar">✕</button></div><div class="ar-bagdlg__body">${shopHTML()}</div>`;
  d.querySelector('.ar-bagdlg__body').scrollTop = sc;
}
function openBag() {
  let d = document.getElementById('ar-bagdlg');
  if (!d) { d = Object.assign(document.createElement('dialog'), { id: 'ar-bagdlg', className: 'ar-bagdlg' }); d.addEventListener('click', e => { if (e.target === d) d.close(); }); document.body.append(d); }
  if (!d.open) d.showModal(); paintBag();
}
// mochila: 3 espaços (Q W E) em cima e o estoque separado por categoria embaixo; comprar e equipar no mesmo cartão
const ICATS = [['ataque', '⚔️', 'ataque', 'mais dano ou mais tiros neste turno'], ['defesa', '🛡️', 'defesa', 'segura o próximo golpe'], ['cura', '❤️', 'cura', 'recupera vida'], ['tatica', '🧭', 'tática', 'vento e combustível a seu favor']];
const ICAT = { duplo: 'ataque', reforco: 'ataque', furia: 'ataque', carga: 'ataque', escudo: 'defesa', bunker: 'defesa', reparo: 'cura', grande: 'cura', calmaria: 'tatica', favor: 'tatica', tanque: 'tatica' };
function slotsHTML(compact) {
  const a = ensure(G.S), sel = pick.slot ?? 0;
  return `<div class="ar-slots${compact ? ' is-compact' : ''}">${Array.from({ length: SLOTS }, (_, i) => { const k = a.bag[i], I = ITEMS[k], n = a.inv[k] || 0, need = a.bag.slice(0, i + 1).filter(x => x === k).length, ok = I && n >= need;
    return `<button class="ar-slot2${ok ? '' : ' is-empty'}${!compact && sel === i ? ' is-sel' : ''}" data-ar="${compact ? 'mode' : 'slot'}" data-id="${compact ? 'loja' : i}" aria-label="espaço ${'QWE'[i]}: ${I ? esc(I.n) : 'vazio'}">
      <kbd>${'QWE'[i]}</kbd><span class="ar-slot2__ic">${I ? I.ic : '＋'}</span><b>${I ? esc(I.n) : 'vazio'}</b><small>${I ? (ok ? `${int(n)} no estoque` : 'sem estoque') : compact ? 'escolher' : 'escolha abaixo'}</small>
      ${!compact && I ? `<i class="ar-slot2__x" data-ar="unslot" data-id="${i}" role="button" aria-label="esvaziar">✕</i>` : ''}</button>`; }).join('')}</div>`;
}
function bagHTML() {
  return `<section class="ar-sec"><div class="ar-rhead"><h3 class="ar-h">mochila <small class="muted">1 item por turno · teclas Q W E</small></h3><button class="btn btn--glass btn--sm" data-ar="mode" data-id="loja">🎒 abrir mochila</button></div>${slotsHTML(true)}</section>`;
}
function shopHTML() {
  const a = ensure(G.S), sel = pick.slot ?? 0;
  return `<section class="ar-sec ar-bagx">
    <div class="ar-rhead"><h3 class="ar-h">mochila de batalha</h3><span class="muted small">carteira: <b>${brl(G.S.money)}</b></span></div>
    <p class="muted small">Toque num espaço e depois em <b>equipar</b> no item. O item só sai do estoque quando você usa na partida.</p>
    ${slotsHTML(false)}
    ${ICATS.map(([cat, ic, n, txt]) => `<div class="ar-icat"><h4><span>${ic}</span>${n}<small class="muted">${txt}</small></h4><div class="ar-shop">${Object.entries(ITEMS).filter(([k]) => ICAT[k] === cat).map(([k, I]) => `<article class="ar-item ar-item--${cat}">
      <span class="ar-item__ic">${I.ic}</span><div><b>${esc(I.n)}</b><small class="muted">${esc(I.txt)}</small></div>
      <span class="ar-item__own">estoque <b>${int(a.inv[k] || 0)}</b></span>
      <div class="ar-item__buy"><button class="btn btn--gold btn--sm" data-ar="buy" data-id="${k}" data-n="1" ${G.S.money < I.price ? 'disabled' : ''}>${brl(I.price)}</button><button class="btn btn--glass btn--sm" data-ar="buy" data-id="${k}" data-n="5" ${G.S.money < I.price * 5 ? 'disabled' : ''}>5 por ${brl(I.price * 5)}</button>
        <button class="btn btn--sm ${a.bag[sel] === k ? 'btn--glass' : 'btn--gold'}" data-ar="toslot" data-id="${k}" ${a.inv[k] ? '' : 'disabled'}>${a.bag[sel] === k ? `no ${'QWE'[sel]}` : `equipar no ${'QWE'[sel]}`}</button></div></article>`).join('')}</div></div>`).join('')}
  </section>`;
}
document.addEventListener('change', e => { const s = e.target.closest?.('[data-ar-bag]'); if (!s) return; const a = ensure(G.S); a.bag[+s.dataset.arBag] = s.value || null; save(); render(); });
function vehsHTML() {
  const a = ensure(G.S);
  return `<div class="ar-vehs">${Object.entries(VEH).filter(([k]) => owns(a, k)).map(([k, V]) => `<button class="ar-veh${pick.veh === k ? ' is-on' : ''}" data-ar="veh" data-id="${k}" style="--c:${V.col}">
    <span class="ar-veh__pic"><img src="${vehPic(k, myLook())}" alt=""></span>
    <span class="ar-veh__top"><b>${esc(V.label)}</b><small class="muted">${esc(V.txt)}</small></span>
    <span class="ar-bars">${bars(V).map(([n, v]) => `<span><em>${n}</em><i><u style="width:${Math.round(Math.min(1, v) * 100)}%"></u></i></span>`).join('')}</span>
    <span class="ar-veh__sh">${V.shots.map((S, i) => `<em class="${i === 2 ? 'ss' : ''}">${i === 2 ? '★' : i + 1} ${esc(S.n)} <small>${S.kind === 'triple' ? `3×${S.dmg}` : S.kind === 'five' ? `5×${S.dmg}` : S.dmg}</small></em>`).join('')}</span></button>`).join('')}
    <button class="ar-veh ar-veh--more" data-ar="mode" data-id="garagem"><span class="ar-veh__more">🧰</span><b>garagem</b><small class="muted">mais veículos, dinossauros, asas e poderes</small></button></div>`;
}
// ---------- garagem (mochila de batalha): categorias > abas, seus itens primeiro, depois à venda ----------
const GCATS = [
  ['montar', '🚜', 'veículos', 'o que você pilota', [['veiculos', '🚜', 'veículos'], ['dinos', '🦖', 'montarias']]],
  ['efeitos', '🔥', 'efeitos', 'em volta e embaixo do personagem', [['aura', '🔥', 'auras'], ['asas', '🪽', 'asas'], ['rastro', '☄️', 'rastro do tiro']]],
  ['poderes', '✨', 'poderes', 'a explosão do seu tiro', [['poder', '✨', 'poderes']]],
  ['visual', '🎨', 'visual', 'cor e bandeira', [['pintura', '🎨', 'pintura'], ['bandeira', '🚩', 'bandeira']]],
];
const GTABS = GCATS.flatMap(c => c[4]);
const catOf = tab => GCATS.find(c => c[4].some(([k]) => k === tab)) || GCATS[0];
const TABTXT = { asas: 'nas costas do piloto, batendo', pintura: 'cor do veículo ou do dinossauro', bandeira: 'mastro atrás do veículo', rastro: 'cor do caminho do tiro' };
function garList(tab) { const veh = tab === 'veiculos' || tab === 'dinos'; return veh ? Object.entries(VEH).filter(([, X]) => !!X.mount === (tab === 'dinos')) : Object.entries(GEAR[tab].items); }
function garOwn(a, tab, k) { return tab === 'veiculos' || tab === 'dinos' ? owns(a, k) : !!a.gear[tab]?.[k]; }
function garCard(a, tab, k, X, look) {
  const veh = tab === 'veiculos' || tab === 'dinos', slot = veh ? 'veh' : tab, own = garOwn(a, tab, k), on = veh ? pick.veh === k : a.eq[tab] === k;
  // poder mostra a explosão animada; o resto mostra o seu veículo com o item (aura aparece embaixo do personagem)
  const pic = tab === 'poder' ? `<i class="ar-gi__fx" style="background-image:url(assets/fx/${X.fx.n}.webp)"></i>`
    : `<img src="${veh ? vehPic(k, look) : vehPic(pick.veh, { ...look, ar: { ...look.ar, [tab]: k } })}" alt="" loading="lazy">`;
  const sub = veh ? `${int(X.hp)} de vida · ${X.txt}` : X.txt || TABTXT[tab] || '';
  const btn = own ? (veh ? `<button class="btn btn--sm ${on ? 'btn--glass' : 'btn--gold'}" data-ar="veh" data-id="${k}" ${on ? 'disabled' : ''}>${on ? '✓ em uso' : 'usar'}</button>`
    : `<button class="btn btn--sm ${on ? 'btn--glass' : 'btn--gold'}" data-ar="geq" data-slot="${tab}" data-id="${k}">${on ? '✓ equipado · tirar' : 'equipar'}</button>`)
    : `<button class="btn btn--gold btn--sm" data-ar="gbuy" data-slot="${slot}" data-id="${k}" ${G.S.money < X.price ? 'disabled' : ''}>comprar ${brl(X.price)}</button>`;
  return `<article class="ar-gi${on ? ' is-on' : ''}${own ? ' is-own' : ''}"${X.c ? ` style="--gc:${X.c}"` : ''}>${on ? '<span class="ar-gi__on">em uso</span>' : own ? '' : '<span class="ar-gi__lock">🔒</span>'}
    <span class="ar-gi__pic${tab === 'aura' ? ' is-aura' : ''}">${pic}</span><b>${esc(X.label || X.n)}</b><small class="muted">${esc(sub)}</small>${btn}</article>`;
}
function garageHTML() {
  const a = ensure(G.S), tab = GTABS.some(([k]) => k === pick.gtab) ? pick.gtab : 'veiculos', cat = catOf(tab), V = VEH[pick.veh], look = myLook();
  const list = garList(tab), mine = list.filter(([k]) => garOwn(a, tab, k)), shop = list.filter(([k]) => !garOwn(a, tab, k)).sort(([, x], [, y]) => (x.price || 0) - (y.price || 0));
  const count = t => { const l = garList(t); return `${l.filter(([k]) => garOwn(a, t, k)).length}/${l.length}`; };
  // o que está equipado, por categoria, com botão de tirar
  const eqBox = GCATS.filter(c => c[0] !== 'montar').map(([, ic, n, , tabs]) => `<div class="ar-gar__eqc"><h4>${ic} ${n}</h4>${tabs.map(([t, , tn]) => { const it = GEAR[t].items[a.eq[t]];
    return `<div class="ar-gar__eqi"><span class="muted">${tn}</span>${it ? `<b>${esc(it.n)}</b><button class="ar-x" data-ar="geq" data-slot="${t}" data-id="${a.eq[t]}" title="tirar" aria-label="tirar ${esc(it.n)}">✕</button>` : `<button class="ar-link" data-ar="gtab" data-id="${t}">escolher</button>`}</div>`; }).join('')}</div>`).join('');
  return `<section class="ar-gar">
    <div class="ar-gar__stage" style="--c:${EQ(look, 'pintura')?.col || V.col}">
      <div class="ar-gar__show"><img src="${vehPic(pick.veh, look)}" alt="${esc(V.label)} com ${esc(myName())}"></div>
      <h3>${esc(V.label)} <small class="muted">${V.mount ? 'montaria' : 'veículo'}</small></h3>
      <span class="ar-bars">${bars(V).map(([n, v]) => `<span><em>${n}</em><i><u style="width:${Math.round(Math.min(1, v) * 100)}%"></u></i></span>`).join('')}</span>
      <div class="ar-gar__eq">${eqBox}</div>
      <p class="muted small">Auras, asas, poderes, pintura, bandeira e rastro são só visuais: o adversário vê tudo, mas não mudam dano nem vida.</p>
    </div>
    <div class="ar-gar__inv">
      <div class="ar-gar__cats" role="tablist">${GCATS.map(([id, ic, n, d, tabs]) => `<button role="tab" aria-selected="${cat[0] === id}" class="${cat[0] === id ? 'is-on' : ''}" data-ar="gtab" data-id="${tabs[0][0]}"><span>${ic}</span><b>${n}</b><small>${d}</small></button>`).join('')}</div>
      ${cat[4].length > 1 ? `<div class="ar-gar__tabs" role="tablist">${cat[4].map(([k, ic, n]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'is-on' : ''}" data-ar="gtab" data-id="${k}">${ic} ${n} <small>${count(k)}</small></button>`).join('')}</div>` : ''}
      <p class="muted small">carteira: <b>${brl(G.S.money)}</b></p>
      <h4 class="ar-gar__h">seus itens <small class="muted">${mine.length}</small></h4>
      ${mine.length ? `<div class="ar-gar__grid">${mine.map(([k, X]) => garCard(a, tab, k, X, look)).join('')}</div>` : '<p class="ar-empty">Você ainda não tem nada aqui. Veja abaixo o que está à venda.</p>'}
      ${shop.length ? `<h4 class="ar-gar__h">à venda <small class="muted">${shop.length} · do mais barato ao mais caro</small></h4><div class="ar-gar__grid">${shop.map(([k, X]) => garCard(a, tab, k, X, look)).join('')}</div>` : ''}
    </div></section>`;
}
function fsToggle() {
  const el = $('#ar-stage');
  if (document.fullscreenElement) return document.exitFullscreen().catch(() => {});
  if (el.classList.contains('is-fs')) { el.classList.remove('is-fs'); return setTimeout(resize, 50); }
  if (el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => { el.classList.add('is-fs'); setTimeout(resize, 50); });
  else { el.classList.add('is-fs'); setTimeout(resize, 50); }
}
document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));
addEventListener('resize', () => { if (M) resize(); });

const myTurn = () => M && !M.over && M.phase === 'aim' && M.turn === M.me;
function chargeOn() { if (myTurn() && !M.charging) { M.charging = true; M.pow = 0; } }
function chargeOff() { if (myTurn() && M.charging) fire(M.t[M.turn], M.pow); }
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
addEventListener('keydown', e => {
  if (!M || !visible() || /input|textarea|select/i.test(e.target.tagName)) return;
  if (KEYMAP[e.key]) { keys[KEYMAP[e.key]] = myTurn(); e.preventDefault(); }
  if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) chargeOn(); }
  if (['1', '2', '3'].includes(e.key) && myTurn()) { const i = +e.key - 1, me = M.t[M.me]; if (i < 2 || me.ss >= 100) me.shot = i; }
  const slot = { KeyQ: 0, KeyW: 1, KeyE: 2 }[e.code]; if (slot != null && myTurn() && !e.repeat) useItem(M.t[M.me], slot);
  if (e.key === 'Shift') keys.fine = true;
  if (e.key === 'Enter' && (M.room || M.botp) && !M.over) { e.preventDefault(); $('#ar-say-in')?.focus(); }
  if (e.code === 'KeyH' && !e.repeat) help();
  if (e.code === 'KeyF' && !e.repeat) fsToggle();
  if (e.code === 'KeyZ' && !e.repeat) zoomNext();
  if (e.key === 'Escape' && !$('#ar-help')?.hidden) help(false);
});
addEventListener('keyup', e => { if (KEYMAP[e.key]) keys[KEYMAP[e.key]] = false; if (e.key === 'Shift') keys.fine = false; if (e.code === 'Space' && M && visible()) { e.preventDefault(); chargeOff(); } });
// ajuda com as teclas: tecla H, botão ❔ e sozinha na primeira partida
const KEYS_HELP = [['← →', 'anda (gasta o combustível do turno)'], ['↑ ↓', 'sobe e desce o canhão'], ['SHIFT + ↑ ↓', 'ajuste fino do ângulo'], ['ESPAÇO', 'segure para encher a força, solte para atirar'],
  ['1  2  3', 'troca o tiro (o 3 é o especial ★: enche com o dano)'], ['Q  W  E', 'usa o item da mochila (1 por turno)'], ['F', 'tela cheia'], ['Z', 'distância da câmera (mapa inteiro, médio, perto)'], ['Enter', 'escreve no chat da luta'], ['H', 'abre e fecha esta ajuda']];
function help(open) {
  const el = $('#ar-help'); if (!el) return;
  open ??= el.hidden;
  if (open) el.innerHTML = `<div class="ar-help__box glass"><h3>⌨️ teclas e regras</h3><dl>${KEYS_HELP.map(([k, v]) => `<dt>${k.split('  ').map(x => `<kbd>${esc(x)}</kbd>`).join(' ')}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
    <ul class="ar-help__tips"><li>A seta do <b>vento</b> no alto mostra o lado e a força; as nuvens andam junto. Vento contra = mais força.</li><li>O <b>transferidor</b> em volta do veículo mostra a faixa de ângulo dele; a marca branca na régua é a força do seu último tiro.</li>
    <li>Tiro no veículo em cheio dá <b>+20%</b> de dano. Tire o chão debaixo do inimigo: <b>cair na água</b> é derrota na hora.</li><li>No celular use os botões embaixo do campo.</li></ul>
    <button class="btn btn--gold" data-ar="help">entendi</button></div>`;
  el.hidden = !open;
}
// botões de toque: segurar = repetir
const holdKey = { 'mv-l': 'left', 'mv-r': 'right', 'an-u': 'up', 'an-d': 'down' };
document.addEventListener('pointerdown', e => {
  const b = e.target.closest('[data-arh]'); if (!b || !M) return; e.preventDefault();
  const k = b.dataset.arh; if (k === 'fire') chargeOn(); else if (myTurn()) keys[holdKey[k]] = true;
  b.setPointerCapture?.(e.pointerId);
});
const release = e => { const b = e.target.closest?.('[data-arh]'); if (!b || !M) return; const k = b.dataset.arh; if (k === 'fire') chargeOff(); else keys[holdKey[k]] = false; };
document.addEventListener('pointerup', release); document.addEventListener('pointercancel', release);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-ar]'); if (!b) return;
  const a = b.dataset.ar, id = b.dataset.id;
  if (a === 'arena') { pick.arena = id; render(); }
  else if (a === 'mode') { pick.mode = id; if (id !== 'online') quickStop(); render(); }
  else if (a === 'quick') quickGo(duelAr());
  else if (a === 'duel') { pick.duel = id; render(); }
  else if (a === 'bet') { pick.bet = +id; pick.duel = 'bet'; render(); }
  else if (a === 'nr-bet') { newRoom.ar = arK(`bet${id}`); render(); }
  else if (a === 'quick-x') { quickStop(); }
  else if (a === 'rematch') rematch();
  else if (a === 'emo' && (M?.room || M?.botp) && !M.over) { talk(M.me, b.dataset.e); if (M.room) send({ k: 'emo', s: M.me, e: b.dataset.e }); else botTalk('reply', 0.3); }
  else if (a === 'bag') openBag();
  else if (a === 'bag-x') document.getElementById('ar-bagdlg')?.close();
  else if (a === 'tier') { pick.tier = id; render(); }
  else if (a === 'quick-rk') quickGo(pick.tier || 'rk1');
  else if (a === 'slot') { pick.slot = +id; render(); paintBag(); }
  else if (a === 'unslot') { e.stopPropagation(); ensure(G.S).bag[+id] = null; save(); render(); paintBag(); }
  else if (a === 'toslot') { setTimeout(paintBag); const g = ensure(G.S), i = pick.slot ?? 0; g.bag[i] = id; if (i < SLOTS - 1 && !g.bag[i + 1]) pick.slot = i + 1; save(); render(); }
  else if (a === 'rsort') { rankSort = id; rankRows = null; loadRank(true); render(); }
  else if (a === 'gtab') { pick.gtab = id; render(); }
  else if (a === 'gbuy') { const sl = b.dataset.slot, err = buyGear(G.S, sl, id); if (err) say(err, true); else { if (sl === 'veh') { pick.veh = id; ensure(G.S).veh = id; } else ensure(G.S).eq[sl] = id; save(); sfx.cash?.(); say(`${sl === 'veh' ? VEH[id].label : GEAR[sl].items[id].n}: comprado e equipado.`); G.render?.(); render(); lobby?.hi.send(hello()); } }
  else if (a === 'geq') { const sl = b.dataset.slot, e = ensure(G.S).eq; if (e[sl] === id) delete e[sl]; else e[sl] = id; save(); render(); lobby?.hi.send(hello()); }
  else if (a === 'veh') { if (!owns(ensure(G.S), id)) return; pick.veh = id; ensure(G.S).veh = id; save(); if (room) { const me = mySlot(room); if (me) { me.veh = id; me.look = myLook(); } roomSet({ veh: id }); } else render(); lobby?.hi.send(hello()); }
  else if (a === 'room-new') roomNew();
  else if (a === 'room-join') roomJoin(id);
  else if (a === 'room-leave') roomLeave();
  else if (a === 'room-ready') { const me = room && mySlot(room); if (me) { const rk = arK(room.ar), A = ARENAS[rk]; if (!me.ready && A?.entry) { const e = canEnter(G.S, rk); if (e) return say(e, true); } roomSet({ ready: !me.ready }); } }
  else if (a === 'room-map' && isHost()) { room.map = id; pushRoom(); }
  else if (a === 'room-ok') roomAnswer(id, true);
  else if (a === 'room-no') roomAnswer(id, false);
  else if (a === 'room-bot') { const [tm, i] = id.split(':').map(Number); roomSearch(tm, i); }
  else if (a === 'room-unsearch') { const [tm, i] = id.split(':').map(Number); if (isHost() && room.teams[tm][i]?.searching) { room.teams[tm][i] = null; pushRoom(); } }
  else if (a === 'room-kick') { const [tm, i] = id.split(':').map(Number); roomKick(tm, i); }
  else if (a === 'room-team') roomSet({ team: +id });
  else if (a === 'nr-size') { newRoom.size = +id; render(); }
  else if (a === 'nr-ar') { newRoom.ar = id; render(); }
  else if (a === 'nr-map') { newRoom.map = id; render(); }
  else if (a === 'room-go') roomGo();
  else if (a === 'go') start(pick.arena, pick.veh);
  else if (a === 'again') { M = null; start(pick.arena, pick.veh); if (!M) { show(false); render(); } }
  else if (a === 'leave') leave();
  else if (a === 'inv') invite(id);
  else if (a === 'acc') accept(id);
  else if (a === 'rej') { const d = invites.get(id); invites.delete(id); if (d) lobby?.no.send({ id: d.id, why: 'recusou' }, { target: id }); paintOnline(); }
  else if (a === 'fs') fsToggle();
  else if (a === 'zoom') zoomNext();
  else if (a === 'snd') { const off = sfx.toggleMute(); b.textContent = off ? '🔇 som' : '🔊 som'; if (!off) { sfx.play('boom', 0.8); if (M) sfx.ambient?.(AMB_SND[M.map.amb] || AMB_SND[M.map.deco] || 'vento'); } say(off ? 'Som desligado.' : 'Som ligado.'); document.getElementById('mute-btn')?.classList.toggle('is-off', off); }
  else if (a === 'shot' && myTurn()) { const i = +id, me = M.t[M.me]; if (i < 2 || me.ss >= 100) me.shot = i; }
  else if (a === 'item' && myTurn()) useItem(M.t[M.me], +id);
  else if (a === 'help') help();
  else if (a === 'buy') { const err = buyItem(G.S, id, +b.dataset.n || 1); setTimeout(paintBag); if (err) say(err, true); else { const I = ITEMS[id], n = +b.dataset.n || 1; note(`artilharia: compra de ${n}× ${I.n.toLowerCase()}`, -I.price * n); save(); sfx.cash?.(); say(`${n}× ${I.n} na sua mochila.`); G.render?.(); render(); } }});

// ---------- duelo online: sala de espera (quem está nesta tela), salas, partida rápida, convites e a partida ----------
// Tudo passa pelo canal art-lobby (net.js). Sala: quem cria é o dono e manda no estado (vagas, pronto, mapa); o outro só pede.
const peers = new Map(), invites = new Map(), sentInv = new Map();
let quickAr = 'online';
let lobby = null, lobbyP = null, quick = 0, inviteTick = 0, room = null;
function send(d) { try { M?.room?.g?.send(d); } catch {} }
const meSeat = () => ({ name: myName(), veh: pick.veh, look: myLook(), lv: G.S.level || 1 });
const hello = () => { const a = ensure(G.S); return { name: myName(), veh: pick.veh, look: myLook(), busy: !!M && !M.over, q: quick && !M ? quickAr : false, inRoom: !!room, lv: G.S.level || 1, w: a.ow || 0, l: a.ol || 0, at: Date.now(),
  room: room && room.host === lobby?.selfId && !room.botHost && !M ? roomSum(room) : null }; };
const EMO = ['👍', '😂', '😮', '😡', 'boa!', 'gg'];
function emote(seat, e) { if (!M || !EMO.includes(e)) return; talk(seat, e); }
const isHost = () => room && lobby && room.host === lobby.selfId;
function openLobby() {
  lobbyP ??= (async () => {
    const { openTableRoom } = await import('./net.js'); if ((await import('./auth.js')).HIDDEN.on) return null;   // conta de teste: ninguém vê no saguão
    const r = await openTableRoom(/^(localhost|127\.)/.test(location.hostname) ? 'art-lobby-dev' : 'art-lobby'); if (!r) return null;   // teste no computador não cai na sala de verdade
    const A = n => r.room.makeAction(n);
    const hi = A('hi'), inv = A('inv'), acc = A('acc'), no = A('no'), rj = A('rj'), rs = A('rs'), rset = A('rset'), rchat = A('rchat'), rbye = A('rbye'), rgo = A('rgo');
    hi.onMessage = (d, { peerId }) => { if (!d?.name) return; peers.set(peerId, { ...d, seen: Date.now() }); paintOnline(); quickTry(); };
    inv.onMessage = (d, { peerId }) => {
      if (!d?.id || (M && !M.over) || room) return no.send({ id: d?.id, why: 'jogando' }, { target: peerId });
      invites.set(peerId, { ...d, at: Date.now() });
      if (d.auto && quick) return accept(peerId);   // partida rápida dos dois lados: entra direto
      if (M?.over) paintRematch(); else { paintOnline(); say(`⚔️ ${d.name} te desafiou na artilharia!`); sfx.tick?.(0.7); }
      ensureTick();
    };
    acc.onMessage = (d, { peerId }) => {
      const mine = sentInv.get(peerId); if (!mine || mine.id !== d?.id || (M && !M.over)) return;
      sentInv.clear(); quick = 0;
      match(mine.id, mine.seed, 0, [{ ...meSeat(), veh: mine.veh }, { name: d.name, veh: d.veh, look: d.look }], peerId, null, arK(mine.ar));
    };
    no.onMessage = (d, { peerId }) => {
      if (d?.why === 'cheia' || d?.why === 'fechada' || d?.why === 'recusado') { joining = null; paintOnline(); return say(d.why === 'cheia' ? 'Essa sala acabou de encher.' : d.why === 'recusado' ? 'O dono da sala não aceitou o pedido.' : 'Essa sala fechou.'); }
      const mine = sentInv.get(peerId); if (!mine || mine.id !== d?.id) return; sentInv.delete(peerId); paintOnline(); if (!mine.auto) say(d.why === 'jogando' ? 'Esse jogador está numa partida agora.' : 'Desafio recusado.');
    };
    // salas: o dono recebe os pedidos e manda o estado inteiro (rs) para o convidado
    rj.onMessage = (d, { peerId }) => {   // pedido para entrar: vai para a lista do dono
      if (!isHost() || room.id !== d?.rid) return no.send({ why: 'fechada' }, { target: peerId });
      if (slotsOf(room).every(Boolean)) return no.send({ why: 'cheia' }, { target: peerId });
      if (!room.pend.some(q => q.pid === peerId)) room.pend.push({ pid: peerId, name: String(d.name || '?').slice(0, 18), veh: VEH[d.veh] ? d.veh : 'trator', look: d.look, lv: d.lv || 1 });
      const sv = d.via === 'chat' && slotsOf(room).find(x => x?.searching);   // veio do convite da Resenha e há vaga procurando: entra direto
      if (sv) { for (const t of room.teams) { const i = t.indexOf(sv); if (i >= 0) t[i] = null; } return roomAnswer(peerId, true); }
      chatSys(`${String(d.name || '?').slice(0, 18)} pediu para entrar.`); paintRoom(); sfx.tick?.(0.7); say(`🚪 ${String(d.name || '?').slice(0, 18)} quer entrar na sua sala.`);
    };
    rs.onMessage = (d, { peerId }) => {
      if (!d?.id || (room && room.id !== d.id) || (!room && joining !== d.id && !(joining && d.id))) return;
      if (!room && !d.teams?.flat().some(x => x?.pid === r.selfId)) return;
      joining = null; room = { ...d, host: peerId }; paintRoom(true); render();
    };
    rset.onMessage = (d, { peerId }) => {
      if (!room || !isHost()) return; const x = slotsOf(room).find(y => y?.pid === peerId); if (!x) return;
      if (VEH[d.veh]) x.veh = d.veh; if (d.look) x.look = d.look; if ('ready' in d) x.ready = !!d.ready;
      if (d.team === 0 || d.team === 1) { const i = roomFree(room, d.team); if (i >= 0 && !room.teams[d.team].includes(x)) { roomDrop(room, peerId); room.teams[d.team][i] = x; } }
      pushRoom();
    };
    rchat.onMessage = (d, { peerId }) => { if (!room || !isHost() || !slotsOf(room).some(x => x?.pid === peerId) || !d?.t) return; room.chat.push({ n: String(d.n || '').slice(0, 18), t: String(d.t).slice(0, 140) }); room.chat = room.chat.slice(-40); pushRoom(); };
    rbye.onMessage = (d, { peerId }) => {
      if (!room) return;
      if (isHost()) { const x = slotsOf(room).find(y => y?.pid === peerId); room.pend = room.pend.filter(q => q.pid !== peerId); if (x) { roomDrop(room, peerId); chatSys(`${x.name} saiu da sala.`); } pushRoom(); }
      else if (room.host === peerId) { room = null; say(d?.kick ? 'O dono tirou você da sala.' : 'O dono fechou a sala.'); render(); }
    };
    rgo.onMessage = (d, { peerId }) => {
      if (!room || isHost() || room.host !== peerId || !d?.id || !Array.isArray(d.seats)) return;
      const me = d.seats.findIndex(x => x.pid === r.selfId); room = null; if (me < 0) return render();
      match(d.id, d.seed, me, d.seats, null, d.map, arK(d.ar), false, peerId);
    };
    r.room.onPeerJoin = id => hi.send(hello(), { target: id });
    r.room.onPeerLeave = id => {
      peers.delete(id); invites.delete(id); sentInv.delete(id);
      if (room && isHost()) { const x = slotsOf(room).find(y => y?.pid === id); room.pend = room.pend.filter(q => q.pid !== id); if (x) { roomDrop(room, id); chatSys(`${x.name} caiu.`); } pushRoom(); }
      else if (room && room.host === id) { room = null; say('O dono da sala caiu.'); render(); }
      paintOnline();
    };
    setInterval(() => { botsSync(); hi.send(hello()); const old = Date.now() - 16000; for (const [k, p] of peers) if (p.seen < old) peers.delete(k); paintOnline(); quickTry(); }, 5000);
    botsSync().then(paintOnline); hi.send(hello());
    return (lobby = { ...r, hi, inv, acc, no, rj, rs, rset, rchat, rbye, rgo });
  })().catch(() => null);
  return lobbyP;
}
let joining = null;
// ---------- salas ----------
const MAP_KEYS = () => Object.keys(MAPS);
function mapThumb(k) { const m = MAPS[k] || MAPS.canavial; return `background:linear-gradient(180deg, ${m.sky[0]}, ${m.sky[1]} 55%, ${m.sky[2]} 70%, rgb(${m.dirt.join(',')}) 71%, rgb(${m.dirt.map(v => v * 0.6 | 0).join(',')}))`; }
// ---------- salas (1x1 até 5x5): o dono manda no estado; quem quer entrar pede e o dono aceita ou recusa ----------
// room = { id, name, host, size, map, ar (online ou ranqueada), teams: [[vaga...], [vaga...]], pend: [pedidos], chat }
// vaga = null ou { pid, name, veh, look, lv, ready, bot, err }. Vaga de jogador do mundo: o aparelho do dono joga por ele.
const RANKS = ['rk1', 'rk2', 'rk3'];
const slotsOf = r => r.teams.flat();
const humans = r => slotsOf(r).filter(x => x && !x.bot);
const myPid = () => lobby?.selfId;
const mySlot = r => slotsOf(r).find(x => x && x.pid === myPid());
const roomSum = r => ({ id: r.id, name: r.name, map: r.map, size: r.size, n: slotsOf(r).filter(Boolean).length, cap: r.size * 2, ar: r.ar, h: r.teams[0].find(x => x?.pid === r.host)?.name || '' });
const ROOM_NAMES = ['x1 rapidinho', 'só os bons', 'bora jogar', 'treino de mira', 'duo da madrugada', 'quem perder paga', 'sala tranquila', 'valendo nada kkk', 'chega mais', 'x1 sem choro', 'time do agro', 'amistoso'];
function botRooms(t = Date.now()) {   // muda a cada 4 min, igual para todos; nome e dono são jogadores do mundo
  if (!NPCm) return [];
  const slot = Math.floor(t / 240e3), mk = Object.keys(MAPS), out = [];
  for (let k = 0; k < 7; k++) { const g = seeded(slot * 7919 + k * 104729 + 17), v = Array.from({ length: 12 }, () => g()), r = x => v[x]; if (r(1) < 0.25) continue;
    const n = NPCm.NPCS[Math.floor(r(2) * Math.min(150, NPCm.NPCS.length))], size = r(3) < 0.55 ? 1 : r(3) < 0.85 ? 2 : 3, cap = size * 2, playing = r(4) < 0.5;
    const ar = r(5) < 0.7 ? (r(6) < 0.5 ? 'online' : 'amistoso') : arK('bet50000');
    out.push([`broom:${slot}:${k}`, { name: n.nick, lv: botOf(n).lv, busy: playing, bot: true, npc: n.id, room: { id: `broom:${slot}:${k}`, name: ROOM_NAMES[Math.floor(r(7) * ROOM_NAMES.length)], map: r(8) < 0.3 ? 'aleatorio' : mk[Math.floor(r(9) * mk.length)], size, cap, n: playing ? cap : 1 + Math.floor(r(10) * (cap - 1)), ar, h: n.nick } }]); }
  return out;
}
function botRoomJoin(id) {   // pede para entrar na sala de um jogador do mundo: ele aceita e as vagas vão enchendo
  const e0 = botRooms().find(([k]) => k === id); if (!e0 || !lobby) return; const [, p] = e0, R = p.room, rk = arK(R.ar), A = ARENAS[rk];
  if (A.entry) { const e = canEnter(G.S, rk); if (e) return say(e, true); }
  quickStop(); joining = R.id; paintOnline();
  setTimeout(() => {
    if (joining !== R.id || room || (M && !M.over)) return; joining = null;
    if (Math.random() < 0.1) { paintOnline(); return say('O dono da sala não aceitou o pedido.'); }
    const owner = botOf(NPCm.NPCS.find(n => n.id === p.npc));
    const seat = x => ({ pid: null, bot: true, npc: x.npc, name: x.name, veh: x.veh, look: x.look, lv: x.lv, ready: true, err: Math.max(4.5, 9 - x.lv / 4) });
    room = { id: R.id, name: R.name, host: myPid(), botHost: owner.name, size: R.size, map: R.map, ar: rk, teams: [Array(R.size).fill(null), Array(R.size).fill(null)], pend: [], chat: [] };
    room.teams[0][0] = { ...seat(owner), owner: true };
    const others = [...peers].filter(([k, q]) => isBot(k) && q.npc !== owner.npc).map(([, q]) => q); let k = 0;
    for (let i = 1; i < R.n && others[k]; i++, k++) roomPut(room, seat(others[k]));
    roomPut(room, { ...meSeat(), pid: myPid(), ready: false });
    chatSys(`Você entrou na sala de ${owner.name}.`); render();
    room.teams.forEach((t, tm) => t.forEach((x, i) => { if (!x) { const d = 15e3 + Math.random() * 75e3; room.teams[tm][i] = { searching: true, bot: true, at: Date.now(), ready: false }; setTimeout(() => { if (room?.id === R.id && room.teams[tm][i]?.searching) { room.teams[tm][i] = null; roomBot(tm, i); } }, d); } }));
    searchTick ||= setInterval(() => { if (!room || !slotsOf(room).some(x => x?.searching)) { clearInterval(searchTick); searchTick = 0; return; } paintRoom(); }, 1000);
    if (Math.random() < 0.5) setTimeout(() => { if (room?.id === R.id) { room.chat.push({ n: owner.name, t: ['blz', 'eae', 'bora', 'pronto quando quiser', 'salve'][Math.floor(Math.random() * 5)] }); paintRoom(); } }, 4000 + Math.random() * 8000);
  }, 4000 + Math.random() * 11000);
}
// dono jogador do mundo: começa quando você está pronto e as vagas encheram
setInterval(() => { if (!room?.botHost || M) return; const me = mySlot(room); if (!me?.ready || slotsOf(room).some(x => !x || x.searching)) return; if (!room.goAt) room.goAt = Date.now() + 3000 + Math.random() * 5000; if (Date.now() >= room.goAt) roomGo(); }, 1000);
function roomsHTML() {
  if (!lobby) return '<p class="ar-empty">conectando…</p>';
  const list = [...[...peers].filter(([, p]) => p.room), ...botRooms()];
  if (!list.length) return '<p class="ar-empty">Nenhuma sala aberta agora. Crie a sua: escolha o tamanho, o mapa e o modo.</p>';
  return `<div class="ar-rooms">${list.map(([id, p]) => { const R = p.room, cap = R.cap || 2, n = R.n || 1, full = n >= cap || p.busy, A = ARENAS[arK(R.ar)];
    return `<div class="ar-room${full ? ' is-full' : ''}">
    <span class="ar-room__map" style="${mapThumb(R.map)}"><small>${esc(MAPS[R.map]?.label || 'mapa aleatório')}</small></span>
    <div class="ar-room__info"><b>${esc(R.name)}</b><small>${R.size || 1}x${R.size || 1} · ${A.entry ? `<span class="ar-badge ar-badge--rk">${esc(A.label)}</span>` : `<span class="ar-badge">${A.free ? 'amistoso' : 'normal'}</span>`} · dono: ${esc(R.h || p.name)}</small>
      <span class="ar-room__slots">${Array.from({ length: cap }, (_, k) => `<i class="${k < n ? 'on' : ''}"></i>`).join('')} ${n}/${cap}</span></div>
    ${full ? '<span class="ar-wait">cheia</span>' : `<button class="btn btn--gold btn--sm" data-ar="room-join" data-id="${esc(id)}" ${joining ? 'disabled' : ''}>${joining === R.id ? 'aguardando o dono…' : 'pedir para entrar'}</button>`}</div>`; }).join('')}</div>`;
}
// formulário de criar sala (tamanho, mapa, modo)
const newRoom = { size: 1, map: 'aleatorio', ar: 'online', name: '' };
function roomFormHTML() {
  return `<div class="ar-newroom">
    <label class="field"><span>nome da sala</span><input class="input" id="ar-rname" maxlength="28" placeholder="sala de ${esc(myName())}" value="${esc(newRoom.name)}"></label>
    <div><span class="ar-lbl">tamanho</span><div class="ar-chips">${[1, 2, 3, 4, 5].map(k => `<button class="${newRoom.size === k ? 'is-on' : ''}" data-ar="nr-size" data-id="${k}">${k}x${k}</button>`).join('')}</div></div>
    <div><span class="ar-lbl">modo</span><div class="ar-chips"><button class="${newRoom.ar === 'amistoso' ? 'is-on' : ''}" data-ar="nr-ar" data-id="amistoso">🤝 amistoso grátis</button><button class="${newRoom.ar === 'online' ? 'is-on' : ''}" data-ar="nr-ar" data-id="online">⚔️ normal</button>${RANKS.map(k => `<button class="${newRoom.ar === k ? 'is-on' : ''}" data-ar="nr-ar" data-id="${k}">🏆 ${brl(ARENAS[k].entry)}</button>`).join('')}${BETS.map(v => `<button class="${newRoom.ar === `bet${v}` ? 'is-on' : ''}" data-ar="nr-bet" data-id="${v}">💰 aposta ${brl(v)}</button>`).join('')}</div>
      <small class="muted">${ARENAS[newRoom.ar]?.free ? 'Amistoso: todo mundo joga de graça, sem prêmio e sem pontos.' : ARENAS[newRoom.ar]?.bet ? `Aposta: cada jogador paga ${brl(ARENAS[newRoom.ar].entry)} quando a partida começa; o time que vencer leva ${brl(ARENAS[newRoom.ar].entry * 1.9)} por jogador.` : ARENAS[newRoom.ar]?.rank ? 'Ranqueada: vale dinheiro e pontos.' : 'Normal: grátis, prêmio pequeno por vitória.'}</small></div>
    <div><span class="ar-lbl">mapa</span><div class="ar-maps ar-maps--sm">${['aleatorio', ...MAP_KEYS()].map(k => `<button class="ar-mapb${newRoom.map === k ? ' is-on' : ''}" data-ar="nr-map" data-id="${k}" style="${k === 'aleatorio' ? 'background:linear-gradient(135deg,#334155,#0f172a)' : mapThumb(k)}"><span>${k === 'aleatorio' ? '🎲 aleatório' : esc(MAPS[k].label)}</span></button>`).join('')}</div></div>
    <button class="btn btn--gold btn--lg" data-ar="room-new">＋ criar sala ${newRoom.size}x${newRoom.size}</button></div>`;
}
document.addEventListener('input', e => { if (e.target.id === 'ar-rname') newRoom.name = e.target.value; });
async function roomNew(size = newRoom.size) {
  if (!(await openLobby())) return say('sem conexão com a sala online.', true);
  const A = ARENAS[newRoom.ar]; if (A.entry) { const e = canEnter(G.S, newRoom.ar); if (e) return say(e, true); }
  quickStop();
  const me = { ...meSeat(), pid: myPid(), ready: true };
  room = { id: Math.random().toString(36).slice(2, 10), name: (newRoom.name.trim() || `sala de ${myName()}`).slice(0, 28), host: myPid(), size, map: newRoom.map, ar: newRoom.ar,
    teams: [[me, ...Array(size - 1).fill(null)], Array(size).fill(null)], pend: [], chat: [] };
  chatSys(`Sala ${size}x${size} criada. Quem quiser entrar pede e você aceita. Vagas vazias podem ser completadas com jogadores do mundo.`);
  lobby.hi.send(hello()); render();
}
function roomJoin(hostId, via) {
  if (String(hostId).startsWith('broom:')) return botRoomJoin(hostId);
  const p = peers.get(hostId); if (!p?.room || !lobby) return;
  const rk = arK(p.room.ar), A = ARENAS[rk]; if (A?.entry) { const e = canEnter(G.S, rk); if (e) return say(e, true); }
  quickStop(); joining = p.room.id; paintOnline();
  lobby.rj.send({ rid: p.room.id, ...meSeat(), via }, { target: hostId });
  setTimeout(() => { if (joining === p.room.id) { joining = null; paintOnline(); say('O dono da sala não respondeu.'); } }, 45000);
}
// ---------- convite na Resenha (Geral) ----------
// Quem procura jogador anuncia a sala; quem clica no convite entra direto (o dono estava procurando).
// Os jogadores do mundo também anunciam as salas deles (as mesmas da lista de salas, iguais em todos os aparelhos).
const announced = new Map();   // sala -> hora do último anúncio (no máximo 1 a cada 2 min por sala)
const curto = v => (v >= 1e6 ? `${(v / 1e6).toLocaleString('pt-BR')} mi` : `${Math.round(v / 1e3)} mil`);   // como gente escreve: 50 mil, 5 mi
const modo = ar => { const A = ARENAS[arK(ar)]; return A.free ? 'amistoso' : A.bet ? `valendo ${curto(A.entry)}` : A.entry ? A.label : 'normal'; };
function announceRoom() {
  if (!room || !isHost() || room.botHost || !G.chatInvite || Date.now() - (announced.get(room.id) || 0) < 120e3) return;
  announced.set(room.id, Date.now());
  const n = slotsOf(room).filter(x => x && !x.searching).length, cap = room.size * 2, s = room.size;
  G.chatInvite(`🔎 procurando jogador: artilharia ${s}x${s} (${modo(room.ar)}), ${cap - n} ${cap - n === 1 ? 'vaga' : 'vagas'}. Entra aí!`,
    { g: 'art', host: myPid(), rid: room.id, name: room.name, size: s, map: MAPS[room.map]?.label || 'mapa aleatório', ar: room.ar, n, cap });
}
const wait = ms => new Promise(r => setTimeout(r, ms));
export async function joinInvite(inv) {
  if (!inv?.rid) return;
  G.goto?.('artilharia');
  if (room?.id === inv.rid) return;
  if (room || (M && !M.over)) return say('Saia da sala ou da partida em que você está para entrar em outra.', true);
  if (!(await openLobby())) return say('Sem conexão com a artilharia online agora. Tente de novo em instantes.', true);
  if (String(inv.rid).startsWith('broom:')) {
    await botsSync(); const r = botRooms().find(([k]) => k === inv.rid);
    if (!r || r[1].busy || r[1].room.n >= r[1].room.cap) return say('Essa sala já começou a partida ou encheu. Veja as outras salas abertas.', true);
    return botRoomJoin(inv.rid);
  }
  if (inv.host === myPid()) return;
  lobby.hi.send(hello());
  for (let k = 0; k < 24; k++) { const p = peers.get(inv.host); if (p?.room?.id === inv.rid) return roomJoin(inv.host, 'chat'); await wait(500); }
  say('Essa sala já fechou ou encheu. Veja as outras salas abertas.', true);
}
// convite dos jogadores do mundo no chat: cada um fala de um jeito (gíria, erro de digitação, sem pontuação), e o valor da aposta
// entra no meio da frase quando tem (v = "50 mil"), em vez de um "(valendo X)" igual no fim de tudo
const INV_TXT = [
  (s, f, R, v) => (s === 1 ? `alguém aí pra um x1${v ? ` de ${v}` : ''}? to entediado` : `falta ${f} no ${s}x${s}, quem vem`),
  (s, f, R, v) => (v ? `abri sala de ${v}, quem tiver coragem entra kkkk` : 'abri sala, só entrar'),
  (s, f, R, v) => (s === 1 ? `bora um x1 rapidinho${v ? `, ${v} pra quem ganhar` : ''}` : `fechando um ${s}x${s}, falta ${f === 1 ? 'só um' : f}`),
  (s, f, R, v) => `${R.name} aberta${v ? ` (${v})` : ''}, tô esperando lá`,
  (s, f, R, v) => (s === 1 ? 'qm tá on pra artilharia? perdi a última e quero revanche' : `preciso de ${f === 1 ? 'mais 1' : `mais ${f}`} pro ${s}x${s} sair`),
  (s, f, R, v) => (v ? `${v} na mesa, artilharia, alguém?` : 'artilharia amistoso alguém? só pra treinar a mira'),
  (s, f, R, v) => (s === 1 ? 'x1 eu vs qualquer um, vem' : `time ${s}x${s} montando, entra q é rapidão`),
  (s, f, R, v) => `to na sala ${R.name}${v ? `, apostando ${v}` : ''}. alguém aparece aí`,
  (s, f, R, v) => (s === 1 ? `bora x1? prometo que não erro o primeiro tiro dessa vez 😂${v ? ` (${v})` : ''}` : `${s}x${s} quase cheio, falta ${f}`),
  (s, f, R, v) => (v ? `quem quer perder ${v} pra mim hj` : 'vamo jogar uma artilharia aí galera'),
  (s, f, R, v) => (s === 1 ? 'alguem joga artilharia? sala aberta' : `bora ${s}x${s}, o mapa tá bom hoje`),
  (s, f, R, v) => `vento tá fraco, ótimo pra uma partida${v ? `. sala de ${v}` : ''}`,
  (s, f, R, v) => (s === 1 ? `x1? ${v ? `${v}, ` : ''}sem chorar depois hein` : `entra aí no ${s}x${s} q a gente começa`),
  (s, f, R, v) => (v ? `${v} e um tanque, quem vem` : 'artilharia de boa, sem aposta, quem quiser entra'),
];
export async function botInvites(now = Date.now()) {
  NPCm ??= await import('./npcs.js').catch(() => null); if (!NPCm) return [];
  const out = [], cur = Math.floor(now / 240e3);
  for (let sl = cur - 1; sl <= cur; sl++) {
    const g = seeded(sl * 48271 + 911); if (g() > 0.45) continue;   // ~1 convite a cada 9 min
    const t = sl * 240e3, on = NPCm.onlineSet(t), rooms = botRooms(t).filter(([, p]) => !p.busy && p.room.n < p.room.cap && on.has(p.npc));
    if (!rooms.length) continue;
    const [rid, p] = rooms[Math.floor(g() * rooms.length)], R = p.room, at = t + 15e3 + Math.floor(g() * 150e3);
    if (at > now) continue;
    const f = R.cap - R.n, A = ARENAS[arK(R.ar)], txt = INV_TXT[Math.floor(g() * INV_TXT.length)](R.size, f, R, A.bet ? curto(A.entry) : '');
    out.push({ id: `ainv${sl}`, name: p.name, npc: p.npc, lv: p.lv, text: txt, at, inv: { g: 'art', host: '', rid, name: R.name, size: R.size, map: MAPS[R.map]?.label || 'mapa aleatório', ar: R.ar, n: R.n, cap: R.cap } });
  }
  return out;
}
function pushRoom() {
  if (!isHost()) return; const { chat, ...st } = room;
  for (const x of humans(room)) if (x.pid !== myPid()) lobby.rs.send({ ...st, chat: chat.slice(-30) }, { target: x.pid });
  paintRoom(); lobby.hi.send(hello());
}
function chatSys(t) { if (!room) return; room.chat.push({ sys: true, t }); room.chat = room.chat.slice(-40); }
function roomLeave() {
  if (!room) return;
  if (isHost()) for (const x of humans(room)) if (x.pid !== myPid()) lobby?.rbye.send({ rid: room.id }, { target: x.pid });
  else lobby?.rbye.send({ rid: room.id }, { target: room.host });
  room = null; lobby?.hi.send(hello()); render();
}
const roomFree = (r, tm) => r.teams[tm].findIndex(x => !x);
function roomPut(r, seat, tm = null) {   // coloca no time com menos gente (ou no pedido), na primeira vaga
  const order = tm != null ? [tm] : [0, 1].sort((a, b) => r.teams[a].filter(Boolean).length - r.teams[b].filter(Boolean).length);
  for (const t of order) { const i = roomFree(r, t); if (i >= 0) { r.teams[t][i] = seat; return true; } }
  return false;
}
function roomDrop(r, pid) { for (const t of r.teams) { const i = t.findIndex(x => x?.pid === pid); if (i >= 0) t[i] = null; } }
function roomSet(patch) {
  if (!room) return; const me = mySlot(room); if (!me) return;
  if (isHost()) { Object.assign(me, patch); pushRoom(); }
  else { lobby.rset.send({ ...patch, veh: pick.veh, look: myLook() }, { target: room.host }); Object.assign(me, patch); paintRoom(); }
}
// pedido de entrada (dono)
function roomAnswer(pid, ok) {
  if (!isHost()) return; const q = room.pend.find(x => x.pid === pid); room.pend = room.pend.filter(x => x.pid !== pid); if (!q) return;
  if (!ok) { lobby.no.send({ why: 'recusado' }, { target: pid }); chatSys(`${q.name} não foi aceito.`); return pushRoom(); }
  if (!roomPut(room, { ...q, ready: false })) { lobby.no.send({ why: 'cheia' }, { target: pid }); return pushRoom(); }
  chatSys(`${q.name} entrou na sala.`); sfx.tick?.(0.6); pushRoom();
}
const mmss = ms => { const t = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; };
let searchTick = 0;
function roomSearch(tm, i) {   // vaga vazia: procura um jogador (de 30 s a 4 min) e só então ele entra
  if (!isHost() || room.teams[tm][i]) return;
  const rid = room.id, at = Date.now(), wait = 30e3 + Math.random() * 210e3;
  room.teams[tm][i] = { searching: true, bot: true, at, name: 'procurando…', ready: false }; pushRoom(); announceRoom();
  searchTick ||= setInterval(() => { if (!room || !slotsOf(room).some(x => x?.searching)) { clearInterval(searchTick); searchTick = 0; return; } paintRoom(); }, 1000);
  setTimeout(() => { if (!room || room.id !== rid || !room.teams[tm][i]?.searching || room.teams[tm][i].at !== at) return; room.teams[tm][i] = null; roomBot(tm, i); }, wait);
}
async function roomBot(tm, i) {   // vaga vazia: chama um jogador do mundo
  if (!isHost() || room.teams[tm][i]) return; await botsSync();
  const used = new Set(slotsOf(room).filter(x => x?.bot && !x.searching).map(x => x.npc));
  const b = [...peers].filter(([k, p]) => isBot(k) && !used.has(p.npc)); if (!b.length) return say('Nenhum jogador do mundo livre agora.');
  const [, p] = b[Math.floor(Math.random() * b.length)];
  room.teams[tm][i] = { pid: null, bot: true, npc: p.npc, name: p.name, veh: p.veh, look: p.look, lv: p.lv, ready: true, err: Math.max(4.5, 9 - p.lv / 4) };
  chatSys(`${p.name} entrou na vaga.`); pushRoom();
}
function roomKick(tm, i) { if (!isHost()) return; const x = room.teams[tm][i]; if (!x || x.pid === myPid()) return; room.teams[tm][i] = null; if (x.pid) lobby.rbye.send({ rid: room.id, kick: true }, { target: x.pid }); chatSys(`${x.name} saiu da vaga.`); pushRoom(); }
function roomGo() {
  if (!isHost()) return;
  const hs = humans(room), ok = hs.every(x => x.ready), t0 = room.teams[0].filter(x => x && !x.searching).length, t1 = room.teams[1].filter(x => x && !x.searching).length;
  if (!ok || !t0 || !t1) return say(!t0 || !t1 ? 'Os dois times precisam de pelo menos um jogador.' : 'Espere todos ficarem prontos.', true);
  const id = Math.random().toString(36).slice(2, 10), seed = (Math.random() * 2 ** 31) | 0, map = room.map === 'aleatorio' ? null : room.map, ar = room.ar;
  const seats = []; for (let k = 0; k < room.size; k++) for (const tm of [0, 1]) { const x = room.teams[tm][k]; if (x && !x.searching) seats.push({ name: x.name, veh: VEH[x.veh] ? x.veh : 'trator', look: x.look, lv: x.lv, team: tm, pid: x.pid, bot: !!x.bot, npc: x.npc, err: x.err }); }
  for (const x of hs) if (x.pid !== myPid()) lobby.rgo.send({ id, seed, map, seats, ar }, { target: x.pid });
  room = null;
  match(id, seed, seats.findIndex(x => x.pid === myPid()), seats, null, map, ar, true);
}
function slotHTML(x, tm, i, host) {
  const mine = x && x.pid === myPid();
  if (x?.searching) return `<div class="ar-slot is-empty is-search"><span class="ar-slot__pic"><span class="ar-spin"></span></span><b>procurando jogador… ${mmss(Date.now() - x.at)}</b>${host ? `<button class="btn btn--glass btn--sm" data-ar="room-unsearch" data-id="${tm}:${i}">cancelar</button>` : '<small>o dono está procurando alguém</small>'}</div>`;
  if (!x) return `<div class="ar-slot is-empty"><span class="ar-slot__pic">＋</span><b>vaga livre</b>
    ${host ? `<button class="btn btn--glass btn--sm" data-ar="room-bot" data-id="${tm}:${i}">🔎 procurar jogador</button>` : mySlot(room) && mySlot(room) && !room.teams[tm].includes(mySlot(room)) ? `<button class="btn btn--glass btn--sm" data-ar="room-team" data-id="${tm}">trocar para este time</button>` : '<small>esperando…</small>'}</div>`;
  return `<div class="ar-slot${x.ready ? ' is-ready' : ''}${mine ? ' is-me' : ''}" style="--c:${VEH[x.veh]?.col || '#64748b'}">
    <span class="ar-slot__badge">${x.owner || (x.pid === room.host && !room.botHost) ? '👑 dono' : 'jogador'}</span>
    ${host && !mine ? `<button class="ar-slot__x" data-ar="room-kick" data-id="${tm}:${i}" aria-label="tirar ${esc(x.name)} da vaga">✕</button>` : ''}
    <span class="ar-slot__pic"><img src="${vehPic(VEH[x.veh] ? x.veh : 'trator', x.look)}" alt=""></span>
    <b>${esc(x.name)}${mine ? ' <small>(você)</small>' : ''}</b>${foraTag(x.look)}<small>nível ${int(x.lv || 1)} · ${esc(VEH[x.veh]?.label || '')}</small>
    <span class="ar-slot__st">${x.ready ? '✔ PRONTO' : 'escolhendo…'}</span></div>`;
}
function roomHTML() {
  const host = isHost() && !room.botHost, me = mySlot(room), A = ARENAS[arK(room.ar)], hs = humans(room), allReady = hs.every(x => x.ready);
  return `<div class="ar-roomv">
    <header class="ar-roomv__top"><div><small class="muted">sala ${room.size}x${room.size} · ${A.entry ? `${esc(A.label)}: entrada ${brl(A.entry)}, vitória paga ${brl(A.entry * A.pay)}` : A.free ? 'amistoso grátis' : 'normal'}</small><h3>${esc(room.name)}</h3></div><button class="btn btn--glass btn--sm" data-ar="room-leave">sair da sala</button></header>
    ${host && room.pend.length ? `<div class="ar-pend"><b>pedidos para entrar</b>${room.pend.map(q => `<div class="ar-pend__r"><span><b>${esc(q.name)}</b> <small class="muted">nível ${int(q.lv || 1)}</small></span><button class="btn btn--gold btn--sm" data-ar="room-ok" data-id="${esc(q.pid)}">aceitar</button><button class="btn btn--glass btn--sm" data-ar="room-no" data-id="${esc(q.pid)}">recusar</button></div>`).join('')}</div>` : ''}
    <div class="ar-roomv__grid">
      <div class="ar-teams">${[0, 1].map(tm => `<section class="ar-team ar-team--${tm}"><h4>${tm ? '🟥 time vermelho' : '🟦 time azul'}</h4><div class="ar-team__slots">${room.teams[tm].map((x, i) => slotHTML(x, tm, i, host)).join('')}</div></section>`).join('<span class="ar-vs__x">VS</span>')}</div>
      <aside class="ar-roomv__side">
        <h4>mapa ${host ? '' : '<small class="muted">(o dono escolhe)</small>'}</h4>
        <div class="ar-maps ar-maps--sm">${['aleatorio', ...MAP_KEYS()].map(k => `<button class="ar-mapb${room.map === k ? ' is-on' : ''}" ${host ? `data-ar="room-map" data-id="${k}"` : 'disabled'} style="${k === 'aleatorio' ? 'background:linear-gradient(135deg,#334155,#0f172a)' : mapThumb(k)}"><span>${k === 'aleatorio' ? '🎲 aleatório' : esc(MAPS[k].label)}</span></button>`).join('')}</div>
        <h4>chat da sala</h4>
        <div class="ar-chat" id="ar-chat">${room.chat.map(c => (c.sys ? `<p class="sys">${esc(c.t)}</p>` : `<p><b>${esc(c.n)}:</b> ${esc(c.t)}</p>`)).join('')}</div>
        <form class="ar-chatf" data-ar-chat><input class="input" name="t" maxlength="140" placeholder="mensagem…" autocomplete="off"><button class="btn btn--glass btn--sm">enviar</button></form>
      </aside>
    </div>
    <h4 class="ar-h">seu veículo</h4>${vehsHTML()}
    <div class="ar-roomv__act">
      ${host ? `<button class="btn btn--gold btn--lg" data-ar="room-go" ${allReady ? '' : 'disabled'}>⚔️ começar partida</button><small class="muted">${allReady ? 'todos prontos: pode começar!' : 'esperando todos ficarem prontos'}</small>`
        : `<button class="btn ${me?.ready ? 'btn--glass' : 'btn--gold'} btn--lg" data-ar="room-ready">${me?.ready ? 'cancelar pronto' : '✔ estou pronto'}</button><small class="muted">${allReady ? 'esperando o dono começar…' : 'marque pronto; o dono começa a partida'}</small>`}
    </div></div>`;
}
function paintRoom(force) {
  if (M && !M.over) return;
  const el = $('#ar-lobby'); if (!el || (!room && !force)) return;
  const typing = document.activeElement?.closest?.('[data-ar-chat]') ? document.activeElement.value : null;
  if (room) el.innerHTML = roomHTML();
  const c2 = $('#ar-chat'); if (c2) c2.scrollTop = c2.scrollHeight;
  if (typing !== null) { const i = $('[data-ar-chat] input'); if (i) { i.value = typing; i.focus(); } }
}
document.addEventListener('submit', async e => {
  const f = e.target.closest?.('[data-ar-chat]'); if (!f) return; e.preventDefault();
  const raw = f.t.value.trim().slice(0, 140); if (!raw || !room) return; const t = await cleanTxt(raw);
  room.chat.push({ n: myName(), t }); room.chat = room.chat.slice(-40);
  if (isHost()) pushRoom(); else lobby?.rchat.send({ n: myName(), t }, { target: room.host });
  f.t.value = ''; paintRoom();
});
// convites vencem em 30 s: um relógio só, que repinta as contagens
function ensureTick() {
  if (inviteTick) return;
  inviteTick = setInterval(() => {
    const now = Date.now();
    for (const [k, d] of invites) if (now - d.at > 30000) invites.delete(k);
    for (const [k, d] of sentInv) if (now - d.at > 30000) sentInv.delete(k);
    paintOnline(); if (M?.over) paintRematch();
    if (!invites.size && !sentInv.size && !quick) { clearInterval(inviteTick); inviteTick = 0; }
  }, 1000);
}
const left = d => Math.max(0, 30 - Math.floor((Date.now() - d.at) / 1000));
function quickHTML(tk = null) {
  if (!quick) return `<div><b>⚡ ${tk ? `ranqueada ${esc(ARENAS[tk].label.replace('ranqueada ', ''))}` : 'partida rápida'}</b><small>${tk ? `entrada ${brl(ARENAS[tk].entry)}, vitória paga ${brl(ARENAS[tk].entry * ARENAS[tk].pay)}` : 'entra na fila e começa sozinho com o primeiro adversário que aparecer'}</small></div><button class="btn btn--gold btn--lg" data-ar="${tk ? 'quick-rk' : 'quick'}" ${lobby ? '' : 'disabled'}>${tk ? 'procurar ranqueada' : 'procurar adversário'}</button>`;
  const secs = Math.floor((Date.now() - quick) / 1000), n = [...peers.values()].filter(p => p.q).length;
  return `<div><b><span class="ar-spin"></span> procurando adversário… <span class="muted">${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}</span></b><small>${n ? `${n} ${n === 1 ? 'jogador procurando' : 'jogadores procurando'}: conectando…` : 'ninguém mais na fila agora. Você também pode entrar numa sala ou desafiar alguém.'}</small></div><button class="btn btn--glass" data-ar="quick-x">cancelar</button>`;
}
function onlineHTML() {
  if (!lobby) return '<p class="ar-empty">conectando à sala…</p>';
  const inc = [...invites].map(([id, d]) => `<div class="ar-inv">${ava(d.name)}<span><b>${esc(d.name)}</b> te desafiou${(A => A.entry ? ` <span class="ar-badge ar-badge--rk">${esc(A.label)}</span>` : A.free ? ' <span class="ar-badge">amistoso</span>' : '')(ARENAS[arK(d.ar)])}<small>${esc(VEH[d.veh]?.label || '')} · ${left(d)} s para responder</small></span><i class="ar-inv__bar" style="--p:${left(d) / 30}"></i><button class="btn btn--gold btn--sm" data-ar="acc" data-id="${esc(id)}">aceitar</button><button class="btn btn--glass btn--sm" data-ar="rej" data-id="${esc(id)}">recusar</button></div>`).join('');
  const list = [...peers].sort(([, x], [, y]) => (x.busy - y.busy) || (y.q - x.q) || x.name.localeCompare(y.name));
  return inc + (list.length ? `<div class="ar-players">${list.map(([id, p]) => { const st = p.busy ? ['jogando', 'busy'] : p.inRoom ? ['numa sala', 'busy'] : p.q ? ['procurando', 'q'] : ['disponível', 'ok'], sent = sentInv.get(id);
    return `<div class="ar-pl"><span class="ar-pl__pic"><img src="${vehPic(VEH[p.veh] ? p.veh : 'trator', p.look)}" alt=""></span><div class="ar-pl__info"><b>${esc(p.name)}</b>${foraTag(p.look)}<small>nível ${int(p.lv || 1)} · ${int(p.w || 0)}V ${int(p.l || 0)}D online</small><small><span class="ar-st ar-st--${st[1]}">${st[0]}</span></small></div>
      ${sent ? `<span class="ar-wait">${left(sent)} s…</span>` : `<button class="btn btn--glass btn--sm" data-ar="inv" data-id="${esc(id)}" ${p.busy || p.inRoom ? 'disabled' : ''} title="desafiar">⚔️</button>`}</div>`; }).join('')}</div>`
    : '<p class="ar-empty">Só você por aqui agora. Crie uma sala ou entre na partida rápida: quem abrir a artilharia aparece aqui na hora.</p>');
}
function paintOnline() {
  if ((M && !M.over) || room) return;
  const el = $('#ar-online'); if (el) el.innerHTML = onlineHTML();
  const q = $('#ar-quick'); if (q) q.innerHTML = quickHTML();
  const rr = $('#ar-rooms'); if (rr) rr.innerHTML = roomsHTML();
  const c = $('#ar-count'); if (c) c.textContent = lobby ? peers.size + 1 : '…';
}
function paintRematch() {
  const el = $('#ar-rm'); if (!el || !M?.over) return;
  const d = M.peer && invites.get(M.peer), mine = M.peer && sentInv.get(M.peer);
  el.innerHTML = d ? `<p><b>${esc(d.name)}</b> quer revanche (${left(d)} s)</p><button class="btn btn--gold" data-ar="acc" data-id="${esc(M.peer)}">aceitar revanche</button>` : mine ? `<p class="muted small">revanche pedida… ${left(mine)} s</p>` : '';
}
async function invite(id, auto = false) {
  if (isBot(id)) return botInvite(id, auto, auto ? quickAr : duelAr());
  const l = await openLobby(); if (!l) return say('sem conexão com a sala online.', true);
  const ar = auto ? quickAr : duelAr(); if (ARENAS[ar]?.entry) { const e = canEnter(G.S, ar); if (e) return say(e, true); }
  const d = { id: Math.random().toString(36).slice(2, 10), seed: (Math.random() * 2 ** 31) | 0, name: myName(), veh: pick.veh, look: myLook(), auto, ar, at: Date.now() };
  sentInv.set(id, d); l.inv.send(d, { target: id }); paintOnline(); ensureTick();
}
function rematch() { if (!M?.peer) return; const p = M.peer; if (invites.has(p)) return accept(p); invite(p); paintRematch(); }
async function accept(id) {
  const d = invites.get(id), l = await openLobby(); if (!d || !l) return;
  invites.clear(); sentInv.clear(); quick = 0;
  l.acc.send({ id: d.id, name: myName(), veh: pick.veh, look: myLook() }, { target: id });
  const ar = arK(d.ar); if (ARENAS[ar].entry) { const e = canEnter(G.S, ar); if (e) { l.no.send({ id: d.id, why: 'sem dinheiro' }, { target: id }); return say(e, true); } }
  match(d.id, d.seed, 1, [{ name: d.name, veh: d.veh, look: d.look }, { ...meSeat() }], id, null, ar);
}
// partida rápida: quem está na fila chama o outro da fila; só o de id menor chama, para os dois não se chamarem juntos
function quickGo(ar = 'online') { ar = arK(ar); if (ARENAS[ar]?.entry) { const e = canEnter(G.S, ar); if (e) return say(e, true); } quickAr = ar; quick = Date.now(); const q0 = quick; setTimeout(() => { if (quick !== q0 || (M && !M.over) || room) return; const b = [...peers].filter(([k, p]) => isBot(k) && !p.busy); if (b.length) botInvite(b[Math.floor(Math.random() * b.length)][0], true, quickAr); }, 30e3 + Math.random() * 210e3); lobby?.hi.send(hello()); ensureTick(); paintOnline(); quickTry(); }
function quickStop() { if (!quick) return; quick = 0; lobby?.hi.send(hello()); paintOnline(); }
function quickTry() {
  if (!quick || !lobby || (M && !M.over) || room || [...sentInv.values()].some(d => d.auto)) return;
  const o = [...peers].find(([id, p]) => !isBot(id) && (p.q === quickAr || (p.q === true && quickAr === 'online')) && !p.busy && lobby.selfId < id);
  if (o) invite(o[0], true);
}
// partida online: todos os aparelhos rodam a mesma física (mesma semente); cada um manda só os seus lances (e o dono da sala os
// dos jogadores do mundo). Começa quando todos entram no canal (ou em 12 s); quem cai perde a vez e sai da partida.
async function match(id, seed, me, seats, peer, map = null, arena = 'online', boss = false, bossPid = null) {
  arena = arK(arena);
  const { openTableRoom } = await import('./net.js');
  const r = await openTableRoom(`art-${id}`); if (!r) return say('não deu para abrir a partida online.', true);
  const A = ARENAS[arena] || ARENAS.online;
  if (A.entry) { const e = enter(G.S, arena); if (e) { r.room.leave(); return say(e, true); } note(`artilharia: entrada na ${A.label}`, -A.entry); save(); G.render?.(); }
  const g = r.room.makeAction('g'), rm = { g, boss, leave: () => r.room.leave() };
  M = null;
  begin(ARENAS[arena] ? arena : 'online', seed, me, seats, rm, map); M.peer = peer;
  const need = new Set(seats.filter((x, i) => i !== me && !x.bot).map((x, i) => x.pid || `p${i}`)), joined = new Set();
  const go = () => { if (M?.room === rm && M.phase === 'wait') { M.phase = 'aim'; M.left = TURN_S; banner(M.turn === M.me ? 'sua vez!' : `vez de ${M.t[M.turn].name}`); } };
  if (!need.size) go(); else setTimeout(go, 12000);
  show(true); if (!raf) { last = 0; raf = requestAnimationFrame(loop); }
  lobby?.hi.send(hello());
  const out = (pid, why) => {
    if (!M || M.room !== rm || M.over) return;
    for (const t of M.t) { if (t.dead) continue; const his = t.pid ? t.pid === pid : t.remote && !seats.some(x => x.pid), bossBot = t.npc && !boss && pid === bossPid; if (his || bossBot) { t.dead = true; t.hp = 0; banner(`${t.name} ${why}`); } }
    const al = M.t.filter(x => !x.dead); if (new Set(al.map(x => x.team)).size <= 1) return end(!!al.length && al[0].team === M.t[M.me].team);
    if (M.phase === 'aim' && M.t[M.turn].dead) { M.phase = 'settle'; M.settle = 0.4; }
  };
  g.onMessage = (d, meta) => {
    if (!M || M.room !== rm || M.over && d?.k !== 'say') return;   // o 'gg' do bot chega depois do fim
    if (d?.k === 'bye') return out(meta?.peerId, 'saiu');
    const st = Number.isInteger(d?.s) && M.t[d.s] && d.s !== M.me ? d.s : 1 - M.me;
    if (d?.k === 'emo') { emote(st, d.e); if (!M.t[st].npc) botTalk('reply', 0.3); return; }
    if (d?.k === 'say') return cleanTxt(String(d.t || '').slice(0, 60)).then(t => { talk(st, t); if (!M.t[st].npc) botTalk('reply', 0.7); });   // humano falou: o bot responde (só no aparelho que joga por ele)
    M.t[st].inbox.push(d);
  };
  r.room.onPeerJoin = pid => { joined.add(pid); if ([...need].every(x => joined.has(x)) || joined.size >= need.size) go(); };
  r.room.onPeerLeave = pid => { if (M?.room === rm && !M.over) setTimeout(() => out(pid, 'caiu'), 4000); };
}
// vez do adversário: aplica o que ele mandou (movimento, tiro ou tempo esgotado)
// ---------- jogadores do mundo na sala online: aparecem na lista, aceitam desafio e entram na partida rápida ----------
// Duelo com eles vale como duelo online (prêmio, pontos, retrospecto online). Mira pelo nível: quanto maior, menos erra.
const hh = (s, k = 0) => { let h = 2166136261 ^ k; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };
const BOTV = Object.keys(VEH);
// teto de gasto dos jogadores do mundo na artilharia (realidade do 21 World: nada de T-Rex de R$ 12 mi): R$ 100 mil + 25 mil por nível
const capOf = lv => 100e3 + lv * 25e3;
function cheapGear(lv, h) {   // poucos itens, baratos, mais comuns nos níveis altos
  const out = {}; Object.keys(GEAR).forEach((g, i) => { if (h(10 + i) > 0.12 + lv / 160) return; const ks = Object.keys(GEAR[g].items).filter(k => GEAR[g].items[k].price <= capOf(lv)); if (ks.length) out[g] = ks[Math.floor(h(20 + i) * ks.length)]; });
  return out;
}
function botOf(n, now = Date.now()) {
  const h = k => hh(n.id, k), lv = 1 + Math.floor(Math.pow(h(1), 1.6) * 12), w = Math.floor(lv * (0.5 + h(2) * 1.3)), l = Math.floor(lv * (0.5 + h(3) * 1.2));
  const ar = cheapGear(lv, h), vs = BOTV.filter(k => (VEH[k].price || 0) <= capOf(lv));
  return { bot: true, npc: n.id, name: n.nick, veh: vs[Math.floor(h(4) * vs.length)], look: { ...(n.look || NPC_LOOKS.dealer), ar }, lv, w, l, seen: Infinity, q: false, at: now,
    busy: hh(n.id, Math.floor(now / 150000)) < 0.28 };   // de vez em quando está "jogando"
}
let NPCm = null;
async function botsSync() {
  NPCm ??= await import('./npcs.js').catch(() => null); if (!NPCm) return;
  const now = Date.now(), on = NPCm.onlineNow(now, 30), keep = new Set(on.map(n => `bot:${n.id}`));
  for (const k of [...peers.keys()]) if (k.startsWith('bot:') && !keep.has(k) && !sentInv.has(k)) peers.delete(k);
  for (const n of on) peers.set(`bot:${n.id}`, botOf(n, now));
}
const isBot = id => String(id).startsWith('bot:');
function botInvite(id, auto, ar = 'online') {
  const p = peers.get(id); if (!p) return;
  const d = { id: Math.random().toString(36).slice(2, 10), seed: (Math.random() * 2 ** 31) | 0, auto, ar, at: Date.now() };
  sentInv.set(id, d); paintOnline(); ensureTick();
  setTimeout(() => {
    if (sentInv.get(id) !== d || (M && !M.over) || room) return;
    if (!auto && Math.random() < 0.25) { sentInv.delete(id); paintOnline(); const nm = peers.get(id)?.name || 'O jogador'; return say([`${nm} recusou o desafio.`, `${nm} recusou o desafio.`, 'Esse jogador está numa partida agora.', `${nm} não respondeu ao desafio.`][Math.floor(Math.random() * 4)]); }
    botStart(id, d);
  }, auto ? 600 : 3500 + Math.random() * 7500);
}
function botStart(id, d) {
  const p = peers.get(id); if (!p) return;
  sentInv.clear(); invites.clear(); quick = 0; M = null;
  const ar = arK(d.ar), A = ARENAS[ar];
  if (A.entry) { const e = enter(G.S, ar); if (e) return say(e, true); note(`artilharia: entrada na ${A.label}`, -A.entry); save(); G.render?.(); }
  begin(ar, d.seed, 0, [{ ...meSeat() }, { name: p.name, veh: p.veh, look: p.look, bot: true }]);
  const b = M.t[1]; b.err = Math.max(Math.max(4.5, 9 - p.lv / 4), A.err ?? 0); b.npc = true;
  b.bag = p.lv > 12 ? ['reparo', ['reforco', 'escudo', 'duplo'][Math.floor(Math.random() * 3)], 'calmaria'] : ['reparo'];
  M.peer = id; M.botp = p; $('#ar-stage')?.classList.add('is-online');
  setTimeout(() => botTalk('start', 0.35), 2500 + Math.random() * 5000);
}
// fala dos jogadores do mundo (balão em cima do veículo e no chat da luta)
const BOT_SAY = {
  start: ['boa sorte', 'bora', 'vamo q vamo', 'oi bom jogo', 'gl', 'eae', 'bora uma', 'salve', 'vamo ver'],
  hit: ['toma', 'pegou kkk', 'essa doeu', 'acertei', 'na mosca', 'kkkkk', 'boa minha'],
  hurt: ['aff', 'sorte sua', 'raspão isso', 'eita', 'boa', 'putz', 'ok ok', 'pqp kkk', 'nossa'],
  win: ['gg', 'gg wp', 'ggs', 'boa partida', 'gg mano', 'gg, revanche?'],
  lose: ['gg', 'gg mandou bem', 'ggs', 'boa, me pegou', 'gg wp', 'vou treinar kkk', 'droga gg'],
  reply: ['kkkk', 'kkk', 'veremos', 'foco', 'calma', 'haha', 'tmj', 'blz', 'sei', 'vamo ver', 'aham', 'kkkkk confia', 'pode ser'],
};
// escreve como gente: às vezes sem acento, às vezes em maiúscula, às vezes sem nada
const human = t => { let x = t; if (Math.random() < 0.35) x = x.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); if (Math.random() < 0.1) x = x.toUpperCase(); return x; };
let talkAt = 0, replyAt = 0;
function botTalk(kind, p = 0.6) {
  if (!M || M.room && !M.room.boss) return;   // sala online: só o aparelho que joga pelos bots fala por eles e manda para todos
  if (!M.t.some(t => t.npc) || M.over && kind !== 'win' && kind !== 'lose' || Math.random() > p) return;
  if (kind === 'reply' ? Date.now() - replyAt < 7000 : Date.now() - talkAt < 28000) return;   // não fala toda hora
  const me = M.t[M.me], b = M.t.find(t => t.npc && !t.dead && t.team !== me.team) || M.t.find(t => t.npc); if (!b) return;
  const l = BOT_SAY[kind], txt = human(l[Math.floor(Math.random() * l.length)]), m0 = M;
  if (kind === 'reply') replyAt = Date.now(); else talkAt = Date.now();
  setTimeout(() => { if (M !== m0) return; const sb = seatOfT(b); talk(sb, txt); if (M.room) send({ k: 'say', s: sb, t: txt }); }, (kind === 'reply' ? 5000 : 2000) + txt.length * 320 + Math.random() * (kind === 'reply' ? 9000 : 4000));   // tempo de digitar
}
// ---------- chat da luta: balão sobre o veículo e as últimas mensagens no canto do campo ----------
let CH = null;
async function cleanTxt(t) { CH ??= await import('./chat.js').catch(() => null); return CH ? CH.clean(t) : t; }
function talk(seat, raw) {
  if (!M) return; const t = M.t[seat], txt = String(raw || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (!txt || !t) return;
  t.emo = txt; t.emoT = Math.min(6, 2.4 + txt.length * 0.06);
  M.chat = [...(M.chat || []), { n: t.name, t: txt, me: seat === M.me }].slice(-5); paintLog();
}
function paintLog() {
  const el = $('#ar-log'); if (!el) return;
  el.innerHTML = (M?.chat || []).map(m => `<p class="${m.me ? 'is-me' : ''}"><b>${esc(m.n)}:</b> ${esc(m.t)}</p>`).join('');
}
document.addEventListener('submit', async e => {
  if (e.target.id !== 'ar-say') return; e.preventDefault();
  const i = $('#ar-say-in'), raw = i.value.trim(); if (!raw || !M) return; i.value = ''; i.blur();
  const txt = await cleanTxt(raw.slice(0, 60)); talk(M.me, txt);
  if (M.room) send({ k: 'say', s: M.me, t: txt });
  botTalk('reply', 0.7);
});
function inbox(t) {
  while (t.inbox.length && M.phase === 'aim') {
    const d = t.inbox.shift();
    if (!['mv', 'fire', 'skip', 'item'].includes(d?.k)) continue;
    t.x = d.x; t.ang = d.ang; t.dir = d.dir; t.shot = d.shot;
    if (d.k === 'item' && ITEMS[d.it]) { t.bag = [d.it]; useItem(t, 0); continue; }
    if (d.k === 'mv') t.y = (groundY(t.x, t.y - 8) ?? t.y + 1) - 1;
    if (d.k === 'fire') { t.y = d.y; fire(t, d.pow); }
    if (d.k === 'skip') { t.y = d.y; banner('tempo esgotado'); M.phase = 'settle'; M.settle = 0.6; }
  }
}

// ---------- ranking da artilharia (supabase/artilharia.sql: art_rank) ----------
// Pontos: vitória online 25, derrota online -10; contra bots: treino 1, várzea 2, arena 21 5, coliseu 10.
export const PTS = { rank: 35, rankLoss: -15, online: 25, onlineLoss: -10, treino: 1, varzea: 2, arena: 5, coliseu: 10 };
// patentes pelos pontos (insígnia no ranking e no seu cartão)
export const PATS = [[0, 'Recruta', '#94a3b8'], [10, 'Soldado', '#a3e635'], [30, 'Cabo', '#4ade80'], [60, 'Sargento', '#22d3ee'], [120, 'Subtenente', '#38bdf8'], [200, 'Tenente', '#818cf8'], [350, 'Capitão', '#c084fc'], [600, 'Major', '#f472b6'], [1000, 'Coronel', '#fb923c'], [1600, 'General', '#facc15'], [2500, 'Marechal', '#fde68a']];
export const patOf = pts => { let i = 0; while (i + 1 < PATS.length && pts >= PATS[i + 1][0]) i++; return i; };
function patTag(pts) { return patTag0(pts); }
const patTag0 = pts => { const i = patOf(pts), [, n, c] = PATS[i]; return `<span class="ar-pat" style="--pc:${c}" title="patente ${n}"><i>${'★'.repeat(Math.max(1, Math.ceil((i + 1) / 2)))}</i>${n}</span>`; };
const RSORT = { pts: ['pts', '🏆 geral', 'pontos'], ow: ['ow', '⚔️ online', 'vitórias online'], earned: ['earned', '💰 prêmios', 'ganhou em prêmios'] };
let pushedOnce = false, rankRows = null, rankAt = 0, rankMine = null, rankBusy = false, rankMeId = null, rankSort = 'pts', rankQ = '';
async function pushRank() {
  try {
    const Auth = await import('./auth.js'), sb = Auth.world(), me = Auth.account(); if (!sb || !me) return;
    const a = ensure(G.S);
    await sb.from('art_rank').upsert({ user_id: me.id, name: myName().slice(0, 24), look: myLook(), veh: pick.veh, pts: Math.max(0, Math.round(a.pts || 0)), w: a.w, l: a.l, ow: a.ow || 0, ol: a.ol || 0, earned: Math.round(a.earned || 0), updated_at: new Date().toISOString() });
    rankAt = 0;
  } catch {}
}
// jogadores do mundo no ranking: 80 artilheiros com pontos que crescem por dia (mesma conta em todo aparelho)
const RANK0 = Date.UTC(2026, 10, 30);
async function rankBots() {   // irregular de propósito: pontos sem sequência, muitos com mais derrotas que vitórias, alguns quase zerados
  NPCm ??= await import('./npcs.js').catch(() => null); if (!NPCm) return [];
  const days = Math.max(0, (Date.now() - RANK0) / 864e5);
  return NPCm.NPCS.filter((n, i) => seeded(i * 131 + 7)() < 0.55).slice(0, 70).map(n => {
    const g = seeded(n.i * 7919 + 1013), v = Array.from({ length: 12 }, () => g()), h = k => v[k % 12];
    const skill = h(1) ** 1.8, grow = 1 + days * (0.005 + h(2) * 0.03);
    const w = Math.round((h(3) * 8 + skill * 13) * grow), l = Math.round((h(4) * 10 + (1 - skill) * 6) * grow);   // derrotas independentes: muitos no negativo
    const pts = Math.max(0, Math.round((w * (2 + h(5) * 2.5) - l * (0.8 + h(6) * 1.2)) + h(7) * 9));
    const ow = Math.round(w * h(8) * 0.8), ol = Math.round(l * h(9) * 0.8);
    const b = botOf(n); return { user_id: `bot:${n.id}`, name: n.nick, look: b.look, veh: b.veh, pts, w, l, ow, ol, earned: Math.round((w * (1e3 + h(10) * 9e3)) / 1000) * 1000 };
  });
}
async function loadRank(force) {
  if (rankBusy || (!force && rankRows && Date.now() - rankAt < 30000)) return;
  rankBusy = true;
  try {
    const Auth = await import('./auth.js'), sb = Auth.sbClient(); if (!sb) return;
    const col = RSORT[rankSort][0];
    const { data } = await sb.from('art_rank').select('user_id,name,look,veh,pts,w,l,ow,ol,earned').order(col, { ascending: false }).order('pts', { ascending: false }).limit(100);
    const real = data || [], bots = await rankBots(), byCol = (x, y) => (y[col] || 0) - (x[col] || 0) || (y.pts || 0) - (x.pts || 0);
    rankRows = [...real, ...bots].sort(byCol).slice(0, 100); rankAt = Date.now();
    const me = Auth.account(), mine = me ? rankRows.findIndex(r => r.user_id === me.id) : -1; rankMeId = me?.id || null;
    if (me && mine < 0) {   // fora do top 100: conta quantos estão na frente
      const a = ensure(G.S), v = Math.round(col === 'pts' ? a.pts || 0 : col === 'ow' ? a.ow || 0 : a.earned || 0), { count } = await sb.from('art_rank').select('user_id', { count: 'exact', head: true }).gt(col, v);
      rankMine = count != null ? count + 1 + bots.filter(b => (b[col] || 0) > v).length : null;
    } else rankMine = me && mine >= 0 ? mine + 1 : null;
  } catch {} finally { rankBusy = false; if (pick.mode === 'rank' && !M && !room) render(); }
}
document.addEventListener('input', e => { if (e.target.id !== 'ar-rq') return; rankQ = e.target.value.trim().toLowerCase(); const ol = document.querySelector('.ar-rlist'); if (ol) for (const li of ol.children) li.hidden = !!rankQ && !li.dataset.n.includes(rankQ); });
function rankHTML() {
  loadRank();
  const a = ensure(G.S), pts = Math.round(a.pts || 0), pi = patOf(pts), next = PATS[pi + 1], cur = PATS[pi];
  const prog = next ? Math.round((pts - cur[0]) / (next[0] - cur[0]) * 100) : 100;
  const me = `<div class="ar-mecard" style="--pc:${cur[2]}">
    <span class="ar-mecard__pic"><img src="${vehPic(pick.veh, myLook())}" alt=""></span>
    <div class="ar-mecard__info"><b>${esc(myName())}</b>${patTag(pts)}
      <div class="ar-mecard__bar"><i style="width:${prog}%"></i></div>
      <small>${next ? `${int(next[0] - pts)} pts para <b>${next[1]}</b>` : 'patente máxima'}</small></div>
    <div class="ar-mecard__nums"><span><b>${rankMine ? `${int(rankMine)}º` : '—'}</b><small>posição</small></span><span><b>${int(pts)}</b><small>pontos</small></span><span><b>${int(a.ow || 0)}V ${int(a.ol || 0)}D</b><small>online</small></span><span><b>${pct(a.w, a.l)}%</b><small>vitórias</small></span></div></div>`;
  const tabs = `<div class="ar-rtabs" role="tablist">${Object.entries(RSORT).map(([k, [, n]]) => `<button role="tab" aria-selected="${rankSort === k}" class="${rankSort === k ? 'is-on' : ''}" data-ar="rsort" data-id="${k}">${n}</button>`).join('')}
    <input id="ar-rq" class="input" type="search" placeholder="procurar jogador" value="${esc(rankQ)}" aria-label="procurar jogador no ranking"></div>`;
  if (!rankRows) return `<div class="ar-rank">${me}${tabs}<p class="ar-empty">carregando o ranking…</p></div>`;
  if (!rankRows.length) return `<div class="ar-rank">${me}${tabs}<p class="ar-empty">Ninguém pontuou ainda. Ganhe uma partida e seja o primeiro do ranking!</p></div>`;
  const myId = rankMeId, winp = r => pct(r.w, r.l), top = rankRows.slice(0, 3), order = [1, 0, 2], [, , unit] = RSORT[rankSort];
  const val = r => (rankSort === 'earned' ? brl(r.earned) : rankSort === 'ow' ? `${int(r.ow)}V` : `${int(r.pts)} pts`);
  return `<div class="ar-rank">${me}${tabs}
    <div class="ar-pod">${order.map(i => top[i] ? `<div class="ar-pod__p ar-pod__p--${i + 1}" style="--c:${VEH[top[i].veh]?.col || '#64748b'}">
      <span class="ar-pod__medal">${['🥇', '🥈', '🥉'][i]}</span><span class="ar-pod__pic"><img src="${vehPic(VEH[top[i].veh] ? top[i].veh : 'trator', top[i].look)}" alt=""></span>
      <b>${esc(top[i].name)}</b>${patTag(top[i].pts)}<span class="ar-pod__pts">${val(top[i])}</span><small>${int(top[i].ow)}V ${int(top[i].ol)}D online · ${winp(top[i])}%</small><i class="ar-pod__base">${i + 1}</i></div>` : '<div></div>').join('')}</div>
    <ol class="ar-rlist">${rankRows.map((r, i) => `<li class="${r.user_id === myId ? 'is-me' : ''}" data-n="${esc(String(r.name || '').toLowerCase())}" ${rankQ && !String(r.name || '').toLowerCase().includes(rankQ) ? 'hidden' : ''}><span class="ar-rlist__pos">${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span><span class="ar-pl__pic"><img src="${vehPic(VEH[r.veh] ? r.veh : 'trator', r.look)}" alt="" loading="lazy"></span>
      <span class="ar-rlist__name"><b>${esc(r.name)}</b><span>${patTag(r.pts)} <small>${esc(VEH[r.veh]?.label || '')}</small></span></span>
      <span class="ar-rlist__wr"><small>${int(r.w)}V ${int(r.l)}D</small><i class="ar-wr"><u style="width:${winp(r)}%"></u></i><small>${winp(r)}% de vitórias</small></span>
      <span class="ar-rlist__on"><small>online</small>${int(r.ow)}V ${int(r.ol)}D</span><span class="ar-rlist__pts">${rankSort === 'earned' ? brl(r.earned) : rankSort === 'ow' ? int(r.ow) : int(r.pts)}<small>${unit}</small></span></li>`).join('')}</ol>
    <details class="ar-rhelp"><summary>como funcionam os pontos e as patentes</summary>
      <p class="muted small">Vitória online +${PTS.online}, derrota online ${PTS.onlineLoss}; nas arenas: treino +${PTS.treino}, várzea +${PTS.varzea}, arena 21 +${PTS.arena}, coliseu +${PTS.coliseu}. Só jogadores de verdade; atualiza a cada partida.</p>
      <div class="ar-pats">${PATS.map(([p0, n, c], i) => `<span class="ar-pat" style="--pc:${c}"><i>${'★'.repeat(Math.max(1, Math.ceil((i + 1) / 2)))}</i>${n} <small>${int(p0)}+</small></span>`).join('')}</div></details></div>`;
}
