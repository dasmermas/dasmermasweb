// Lo que pasa al ganar en el Buscaminas: la ventana se duplica hasta tapar todo, se va a negro
// y la mano aparece desde adentro del agujero hacia afuera. Dura 5 segundos en total.
function festejar(ventana, alTerminar) {
  const NEGRO = 1150, ZOOM = 1400, QUIETO = 4600, FIN = 5000;   // milisegundos desde que se gana
  const AGUJERO = [75.5, 14.3];   // columna y línea del centro del agujero en el dibujo
  const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const capa = Object.assign(document.createElement('div'), { id: 'final' }), lienzo = document.createElement('canvas');
  capa.setAttribute('aria-hidden', 'true');
  document.body.append(capa);

  // 1, 2, 4, 8, 16, 32 y 64 ventanas
  const { width: w, height: h } = ventana.getBoundingClientRect();
  if (!calmo) for (let vuelta = 0; vuelta < 6; vuelta++) setTimeout(() => {
    for (let i = 0; i < 2 ** vuelta; i++) {
      const copia = ventana.cloneNode(true);
      copia.style.left = Math.round(Math.random() * (innerWidth - w * .4) - w * .3) + 'px';
      copia.style.top = Math.round(Math.random() * (innerHeight - h * .4) - h * .3) + 'px';
      capa.append(copia);
    }
  }, 100 + vuelta * 160);

  const lineas = MANO.split('\n'), columnas = Math.max(...lineas.map(l => l.length)), ALTO = 1.2;
  const puntos = Math.min(2, devicePixelRatio || 1), pincel = lienzo.getContext('2d');
  const letra = t => `${t}px Consolas,Menlo,'DejaVu Sans Mono',monospace`;
  pincel.font = letra(100);
  const ANCHO = pincel.measureText('0').width / 100;
  function dibujar(avance) {
    const W = lienzo.width = innerWidth * puntos, H = lienzo.height = innerHeight * puntos;
    const lejos = .92 * Math.min(W / (columnas * ANCHO), H / (lineas.length * ALTO));   // entra entero
    const cerca = Math.max(W / (8 * ANCHO), H / (4 * ALTO));                            // solo se ve el hueco
    const t = cerca * (lejos / cerca) ** avance;
    // El agujero arranca en el centro de la pantalla y se corre apenas hasta que el dibujo queda centrado.
    const corrido = (1 / t - 1 / cerca) / (1 / lejos - 1 / cerca);
    const x = W / 2 + (AGUJERO[0] - columnas / 2) * ANCHO * lejos * corrido - AGUJERO[0] * ANCHO * t;
    const y = H / 2 + (AGUJERO[1] - lineas.length / 2) * ALTO * lejos * corrido - AGUJERO[1] * ALTO * t;
    pincel.font = letra(t);
    pincel.textBaseline = 'middle';
    pincel.fillStyle = '#fff';
    lineas.forEach((l, i) => {
      const alto = y + (i + .5) * ALTO * t;
      if (alto > -t && alto < H + t) pincel.fillText(l, x, alto);
    });
  }

  setTimeout(() => { capa.append(lienzo); lienzo.offsetWidth; lienzo.style.opacity = 1; }, calmo ? 0 : NEGRO);
  const inicio = performance.now();
  (function cuadro() {
    const ms = performance.now() - inicio;
    if (ms >= FIN) return;
    if (ms >= ZOOM) {
      const p = Math.min(1, (ms - ZOOM) / (QUIETO - ZOOM));
      capa.querySelectorAll('.v').forEach(v => v.remove());   // ya están tapadas
      dibujar(calmo ? 1 : 1 - (1 - p) ** 2 * (1 + 2 * p));
    }
    requestAnimationFrame(cuadro);
  })();
  setTimeout(() => { try { alTerminar(); } finally { capa.remove(); } }, FIN);   // la imagen se va siempre
}
