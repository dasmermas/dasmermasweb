// La rotura después de la BIOS: símbolos al azar que se ordenan hasta dejar escrito DAS MERMAS.
const T_ROTURA = 1000;   // milisegundos: 500 de caos, 250 para ordenarse y 250 para leerlo
function romper(caja, pre, calmo) {
  const FRASE = 'DAS MERMAS';
  const SIMBOLOS = '☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§↨↑↓→←∟↔▲▼☺☻◘◙♥♦ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&?!*+=-(){}[]<>/\\|~^:;,."';
  const azar = n => Math.floor(Math.random() * n);
  const letra = parseFloat(getComputedStyle(pre).fontSize);
  const columnas = Math.ceil(innerWidth / (letra / 2)), filas = Math.ceil(innerHeight / letra);
  const izquierda = Math.floor((innerWidth / (letra / 2) - FRASE.length) / 2), arriba = Math.floor((innerHeight / letra - 1) / 2);
  const final = (c, f) => (f === arriba && FRASE[c - izquierda]) || ' ';
  // Algunas columnas quedan casi vacías, como en una memoria de video rota.
  const hueco = Array.from({ length: columnas }, () => Math.random() < .16 ? .85 : .12);
  const turno = Array.from({ length: columnas * filas }, () => 500 + Math.random() * 250);   // cuándo se acomoda cada letra
  const inicio = performance.now();
  (function cuadro() {
    if (caja.hidden) return;
    const ms = calmo ? T_ROTURA : performance.now() - inicio;
    const lleno = Math.min(1, .25 + ms / 160);   // al principio rompe la BIOS de a pedazos
    caja.classList.toggle('roto', lleno === 1);
    let t = '';
    for (let f = 0; f < filas; f++) {
      for (let c = 0; c < columnas; c++) {
        t += ms >= turno[f * columnas + c] ? final(c, f)
          : Math.random() > lleno || Math.random() < hueco[c] ? ' ' : SIMBOLOS[azar(SIMBOLOS.length)];
      }
      t += '\n';
    }
    pre.textContent = t;
    if (ms < 750) setTimeout(cuadro, 40);
  })();
}
