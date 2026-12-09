// Alfândega: comprar ou trocar com quem mora em outro país (Brasil x lá fora) paga imposto de importação altíssimo.
// Fecha a brecha de "doar Pix" comprando carta cara de quem mora fora (o Pix já é só do Brasil: pix-fora.sql).
import { PAISES } from './paises.js';
export const IMPORT = 2;   // 200% do valor, pago por quem recebe a mercadoria (o dinheiro some: vai para a Receita)
export const ccOf = s => (PAISES[s?.exterior?.pais] ? s.exterior.pais : 'br');                                  // país de quem joga
export const ccPeer = p => (PAISES[p?.look?.pais] ? p.look.pais : PAISES[(p?.passou || []).at(-1)?.pais] ? p.passou.at(-1).pais : 'br');   // país de outro jogador (perfil do salão)
export const nameOf = cc => (cc === 'br' ? 'Brasil' : PAISES[cc]?.[0] || cc);
export const duty = v => Math.ceil(Math.max(0, v) * IMPORT);
// texto da caixa de confirmação (valor em R$, o brl() formata)
export const ask = (from, to, value, tax, brl) => `🛃 ALFÂNDEGA — ${nameOf(from)} → ${nameOf(to)}\n\nEssa mercadoria cruza a fronteira. Passou do Brasil para o exterior (ou o contrário), a Receita cobra imposto de importação de ${IMPORT * 100}% de quem recebe.\n\nValor da mercadoria: ${brl(value)}\nImposto de importação (${IMPORT * 100}%): ${brl(tax)}\nVocê paga no total: ${brl(value + tax)}\n\nO imposto não vai para o vendedor: some no cofre da Receita. Fechar mesmo assim?`;
