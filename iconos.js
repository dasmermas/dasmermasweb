// Iconos propios, dibujados píxel a píxel. Cada letra es un color y el punto es transparente.
const COLORES = { k: '#000', w: '#fff', g: '#c0c0c0', d: '#808080', y: '#ffe95c', o: '#c79a00', m: '#ff2fd0', c: '#22e6ff', l: '#c6ff00', u: '#2020d0' };
// Versión de 16 píxeles: menú, barra y títulos.
const PIXELES = {
  logo: `
................
.wwwwwwwwwwwwww.
.wuuuuuuuuuuuuw.
.wwwwwwwwwwwwww.
.wkkkkkkkkkkkkw.
.wkcckkkkkkllkw.
.wkccckkkklllkw.
.wkcccckkllllkw.
.wkcckmmmmkllkw.
.wkcckkmmkkllkw.
.wkcckkkkkkllkw.
.wkcckkkkkkllkw.
.wkcckkkkkkllkw.
.wkkkkkkkkkkkkw.
.wwwwwwwwwwwwww.
................`,
  reiniciar: `
................
......mmmm......
....mmmmmmmm.m..
...mmm....mmmm..
..mmm......mmm..
..mm......mmmm..
................
................
..cccc......cc..
..ccc......ccc..
..cccc....ccc...
..c.cccccccc....
......cccc......
................
................
................`,
  equipo: `
................
..wwwwwwwwwwwg..
..wkkkkkkkkkkd..
..wkcccccccckd..
..wkcwwcccmckd..
..wkcwwccmcckd..
..wkccccmccckd..
..wkcccmcccckd..
..wkcccccccckd..
..wkkkkkkkkkkd..
..wgggggggglgd..
...dddddddddd...
.....gggggg.....
.wwwwwwwwwwwwww.
.wgdgdgdgdgdgdd.
.dddddddddddddd.`,
  merma: `
................
.....mmmmmm.....
.....m....m.....
..wwwwwwwwwwww..
..wggggggggggd..
...dddddddddd...
...wgdggdggdd...
...wgdggdggdd...
...wgdggdggdd...
...wgdggdggdd...
...wgdggdggdd...
...wgdggdggdd...
...wgdggdggdd...
...wgdggdggdd...
...wggggggggd...
....dddddddd....`,
  carpeta: `
................
................
..yyyyy.........
.yooooooy.......
.yyyyyyyyyyyyyy.
.ywwwwwwwwwwwyo.
.ywyyyyyyyyyyyo.
.ywyyyyyyyyyyyo.
.ywyyyyyyyyyyyo.
.ywyyyyyyyyyyyo.
.ywyyyyyyyyyyyo.
.ywyyyyyyyyyyyo.
.yyyyyyyyyyyyyo.
.oooooooooooooo.
................
................`,
  cancion: `
................
................
mmmmmmmmmmmmmmmm
mwwwwwwwwwwwwwwm
mwuuuuuuuuuuuuwm
mwwwwwwwwwwwwwwm
mmmmmmmmmmmmmmmm
mmkkkkkkkkkkkkmm
mmkwwkccccckwwkm
mmkwwkccccckwwkm
mmkkkkkkkkkkkkmm
mmmmmmmmmmmmmmmm
mmmggggggggggmmm
mmgkggkggkggkgmm
................
................`,
  video: `
................
kwwkwwkwwkwwkwwk
wwwwwwwwwwwwwwww
wuuuuuuuuuuuuuuw
wuuuuluuuuuuuuuw
wuuuulluuuuuuuuw
wuuuulllluuuuuuw
wuuuulllllluuuuw
wuuuulllllluuuuw
wuuuulllluuuuuuw
wuuuulluuuuuuuuw
wuuuuluuuuuuuuuw
wuuuuuuuuuuuuuuw
wwwwwwwwwwwwwwww
kwwkwwkwwkwwkwwk
................`,
  foto: `
................
wwwwwwwwwwwwwwww
wccccccccccccccw
wccyyccccccccccw
wcyyyycccccccccw
wcyyyyccccccmccw
wccyyccccccmmmcw
wccccccmccmmmmmw
wcccccmmmmmmmmmw
wccccmmmmmmmmmmw
wcccmmmmmmmmmmmw
wwwwwwwwwwwwwwww
wwwwwwwwwwwwwwww
wwwwwwwwwwwwwwww
................
................`,
  arte: `
................
.wwwwwwwwwwwwww.
.wkkkkkkkkkkkkw.
.wkkllklklllkkw.
.wkklkllklklkkw.
.wkkkkkkkkkkkkw.
.wklklllkllklkw.
.wkllkklklkllkw.
.wkkkkkkkkkkkkw.
.wklllklkllklkw.
.wkklklllklkkkw.
.wkkkkkkkkkkkkw.
.wkllklklkllkkw.
.wkkkkkkkkkkkkw.
.wwwwwwwwwwwwww.
................`,
  enlace: `
................
.....cccccc.....
...cccwwcuccc...
..cccwwccuuccc..
..ccwwcccuuccc..
.cccwwcccuuuccc.
.cuuuuuuuuuuuuc.
.cccwwcccuuuccc.
.cccwwcccuuuccc.
.cuuuuuuuuuuuuc.
.cccwwcccuuuccc.
..ccwwcccuuccc..
..cccwwccuuccc..
...cccwwcuccc...
.....cccccc.....
................`,
  texto: `
..wwwwwwwww.....
..wwwwwwwwwd....
..wwwwwwwwwdd...
..wwwwwwwwwddd..
..wuuuuuwwwwww..
..wwwwwwwwwwww..
..wuuuuuuuuuww..
..wwwwwwwwwwww..
..wuuuuuuuuuww..
..wwwwwwwwwwww..
..wuuuuuuuuuww..
..wwwwwwwwwwww..
..wuuuuuwwwwww..
..wwwwwwwwwwww..
..dddddddddddd..
................`
};
function chico(nombre) {
  let r = '';
  PIXELES[nombre].trim().split('\n').forEach((fila, y) => {
    for (const m of fila.matchAll(/([a-z])\1*/g)) r += `<path fill="${COLORES[m[1]]}" d="M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z"/>`;
  });
  return `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}

// Versión de 32 píxeles: escritorio y carpetas. Cada grupo es un color y sus rectángulos «x,y,ancho,alto».
const filas = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(' ');
const GRANDES = {
  carpeta: [['d', '3,6,10,1 2,7,1,2 13,7,1,1 14,8,15,1 1,9,1,18 29,9,1,18 1,26,29,1'], ['y', '3,7,10,2 2,9,27,17'],
    ['o', filas(8, i => filas(13, j => `${3 + j * 2},${11 + i * 2},1,1`))], ['w', '3,7,9,1 2,9,27,1 2,9,1,17'], ['o', '28,10,1,16 3,25,26,1'], ['k', '2,27,29,1 30,10,1,17']],
  equipo: [['g', '5,2,22,17 11,19,10,2 2,22,28,6'], ['w', '5,2,21,1 5,2,1,16 2,22,27,1 2,22,1,5'], ['d', '26,3,1,16 6,18,21,1 11,20,10,1 29,23,1,5 3,27,27,1 5,24,12,1 5,25,12,1'],
    ['k', '8,4,16,12 20,24,7,1 3,28,28,1 30,23,1,6 27,3,1,17'], ['c', '9,5,14,10'], ['w', '10,6,5,3'], ['m', filas(7, i => `${13 + i},${13 - i},2,1`)], ['l', '22,17,2,1']],
  merma: [['m', '13,2,6,1 12,3,2,2 18,3,2,2'], ['g', '6,5,20,3 8,9,16,19'], ['w', '6,5,19,1 6,5,1,2 8,9,1,18 13,11,1,15 17,11,1,15 21,11,1,15'],
    ['d', '7,7,19,1 12,11,1,15 16,11,1,15 20,11,1,15 23,9,1,19 9,27,15,1'], ['k', '7,8,19,1 24,9,1,19 9,28,15,1']],
  cancion: [['k', '2,7,29,20'], ['m', '2,7,27,18'], ['w', '2,7,27,1 2,7,1,18 5,10,21,7'], ['u', '7,12,17,1 7,14,11,1'], ['k', '8,18,15,4'], ['w', '9,19,3,2 19,19,3,2'], ['c', '13,19,5,2'], ['g', '8,23,15,2']],
  video: [['k', '2,4,29,25'], ['w', filas(6, i => `3,${5 + i * 4},2,2 27,${5 + i * 4},2,2`)], ['u', '7,5,18,22'], ['c', '7,5,18,1 7,5,1,22'], ['l', filas(7, i => `12,${9 + i},${i * 2 + 1},1 12,${22 - i},${i * 2 + 1},1`)]],
  foto: [['k', '3,6,28,22'], ['w', '2,5,28,22'], ['c', '4,7,24,18'], ['y', '7,9,5,3 8,8,3,5'], ['u', filas(9, i => `${Math.max(4, 10 - i)},${16 + i},${10 + i - Math.max(4, 10 - i) + 1},1`)],
    ['m', filas(12, i => `${20 - i},${13 + i},${Math.min(27, 20 + i) - 20 + i + 1},1`)]],
  arte: [['k', '3,4,28,26'], ['w', '2,3,28,26'], ['m', '3,4,26,3'], ['k', '3,8,26,20'], ['l', filas(6, i => filas(11, j => (i * 7 + j * 5 + i * j) % 4 ? `${5 + j * 2},${10 + i * 3},${1 + (i + j) % 2},${1 + (i * j) % 2}` : `${5 + j * 2},${11 + i * 3},1,1`))]],
  enlace: [['u', filas(26, i => { const r = Math.round(Math.sqrt(169 - (i - 12.5) ** 2)); return `${16 - r},${3 + i},${r * 2},1`; })],
    ['c', filas(24, i => { const r = Math.round(Math.sqrt(144 - (i - 11.5) ** 2)); return `${16 - r},${4 + i},${r * 2},1`; })],
    ['w', '9,7,5,2 7,9,4,4'], ['u', '15,4,2,24 4,15,24,2 6,9,20,1 6,22,20,1 ' + filas(18, i => { const r = Math.round(6 * Math.sqrt(1 - ((i - 8.5) / 9.6) ** 2)); return `${15 - r},${7 + i},1,1 ${16 + r},${7 + i},1,1`; })]],
  texto: [['k', '5,1,17,1 5,1,1,30 5,30,22,1 26,6,1,25 22,2,1,1 23,3,1,1 24,4,1,1 25,5,1,1'], ['w', '6,2,15,28 21,7,5,23'], ['g', '22,3,1,3 23,4,1,2 24,5,1,1'], ['k', '21,2,1,5 21,6,5,1'],
    ['u', '8,5,10,1 8,8,11,1 ' + filas(6, i => `8,${11 + i * 3},${i === 5 ? 9 : 15},1`)]]
};
function grande(nombre) {
  const r = GRANDES[nombre].map(([c, l]) => `<path fill="${COLORES[c]}" d="${l.split(' ').map(q => { const [x, y, w, h] = q.split(','); return `M${x} ${y}h${w}v${h}h-${w}z`; }).join('')}"/>`).join('');
  return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
