// La rotura después de la BIOS: las letras que ya estaban se vuelven símbolos al azar,
// después se borra todo y queda solo el «Mermas» de la primera línea.
const T_ROTURA = 1000;   // milisegundos: 550 de caos, 200 para borrarse y 250 para leer «Mermas»
function romper(caja, calmo) {
  const QUEDA = 'Mermas'.length;
  const SIMBOLOS = '☺☻♥♦♣♠•◘○◙♂♀♪♫☼►◄↕‼¶§↨↑↓→←∟↔▲▼☺☻◘◙♥♦ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789#%&?!*+=-(){}[]<>/\\|~^:;,."';
  const nodos = [], andar = document.createTreeWalker(caja, NodeFilter.SHOW_TEXT, n => !n.data.trim() || n.parentNode.closest('svg') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT);
  while (andar.nextNode()) {
    const nodo = andar.currentNode, primero = !nodos.length;
    nodos.push({ nodo, letras: [...nodo.data].map((l, i) => ({
      l, fija: primero && i < QUEDA, rompe: Math.random() * 160, borra: 550 + Math.random() * 200
    })) });
  }
  const inicio = performance.now();
  (function cuadro() {
    if (caja.hidden) return;
    const ms = calmo ? T_ROTURA : performance.now() - inicio;
    for (const { nodo, letras } of nodos) {
      nodo.data = letras.map(({ l, fija, rompe, borra }) => l === ' ' || l === '\n' || ms < rompe ? l
        : ms < borra ? SIMBOLOS[Math.floor(Math.random() * SIMBOLOS.length)] : fija ? l : ' ').join('');
    }
    if (ms >= 650) caja.classList.add('roto');   // se va también el logo
    if (ms < 750) setTimeout(cuadro, 40);
  })();
}
