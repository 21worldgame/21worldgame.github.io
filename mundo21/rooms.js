// Quartos do Mundo 21: planta em texto ('.' piso, ' ' vazio) + móveis que ocupam um ladrilho.
export const ROOMS = {
  praca: {
    name: 'Praça Central', floor: '#7fae6a', floor2: '#76a462', wall: '#cfd8c4',
    map: [
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
    ],
    door: [0, 7],
    furni: [['arvore', 1, 1], ['arvore', 8, 1], ['banco', 3, 3], ['banco', 6, 3], ['fonte', 4, 5], ['poste', 9, 6], ['arvore', 1, 6]],
  },
  bar: {
    name: 'Bar do Zé', floor: '#a0764e', floor2: '#946c46', wall: '#e8d6b8',
    map: [
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
      '...  ...',
    ],
    door: [0, 5],
    furni: [['balcao', 1, 0], ['balcao', 2, 0], ['balcao', 3, 0], ['tv21', 6, 0], ['mesa', 2, 3], ['mesa', 5, 3], ['sofa', 7, 2], ['planta', 7, 5]],
  },
  lounge: {
    name: 'Lounge 21', floor: '#6b5b95', floor2: '#62538a', wall: '#d9d2ea',
    map: [
      '........',
      '........',
      '........',
      '........',
      '........',
      '........',
    ],
    door: [0, 4],
    furni: [['sofa', 3, 0], ['sofa', 4, 0], ['tv21', 7, 0], ['planta', 2, 2], ['mesa', 5, 3], ['som', 7, 5]],
  },
  praia: {
    name: 'Praia', floor: '#e9d39a', floor2: '#e2ca8c', wall: null,
    map: [
      '..........',
      '..........',
      '..........',
      '..........',
      '..........',
      '~~~~~~~~~~',
      '~~~~~~~~~~',
    ],
    door: [0, 4],
    furni: [['guardasol', 2, 1], ['guardasol', 6, 2], ['toalha', 3, 2], ['toalha', 7, 3], ['coqueiro', 9, 0]],
  },
};

export const walkable = (room, x, y) =>
  room.map[y]?.[x] === '.' && !room.furni.some(([, fx, fy]) => fx === x && fy === y);

// caminho mais curto em 8 direções (sem cortar quina de móvel); [] se não dá para chegar
export function path(room, from, to) {
  if (!walkable(room, ...to)) return [];
  const k = (x, y) => `${x},${y}`, prev = new Map([[k(...from), null]]), q = [from];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === to[0] && y === to[1]) {
      const out = []; for (let c = k(x, y); c && c !== k(...from); c = prev.get(c)) out.unshift(c.split(',').map(Number));
      return out;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (prev.has(k(nx, ny)) || !walkable(room, nx, ny)) continue;
      if (dx && dy && (!walkable(room, x + dx, y) || !walkable(room, x, y + dy))) continue;
      prev.set(k(nx, ny), k(x, y)); q.push([nx, ny]);
    }
  }
  return [];
}
