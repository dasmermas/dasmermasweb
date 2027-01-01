// LA FOTO DE UN ALIAS: convierte cualquier imagen en un icono como los de Windows 98, de 32 y de 16 píxeles.
//
// Todo pasa en el navegador de quien la sube: la foto original no se envía ni se guarda, solo quedan los dos iconos.
// El resultado tiene la misma forma que los de iconos.js: [32 píxeles, 16 píxeles], en PNG y base64.

// Los 256 colores de las pantallas de entonces: 216 mezclas de seis tonos de rojo, verde y azul, más los grises.
const COLORES_98 = [];
for (let i = 0; i < 216; i++) COLORES_98.push([Math.floor(i / 36) * 51, Math.floor(i / 6) % 6 * 51, i % 6 * 51]);
for (const g of [16, 34, 68, 85, 119, 128, 136, 170, 187, 192, 221, 238]) COLORES_98.push([g, g, g]);
const masParecido = (r, v, a) => {
  let cual, menos = Infinity;
  for (const c of COLORES_98) {
    const d = 3 * (r - c[0]) ** 2 + 4 * (v - c[1]) ** 2 + 2 * (a - c[2]) ** 2;   // el ojo distingue más los verdes
    if (d < menos) { menos = d; cual = c; }
  }
  return cual;
};

// lienzo: un cuadrado de 256 píxeles. Devuelve otro de n x n con los colores de entonces.
function pixelar(lienzo, n) {
  const d = lienzo.getContext('2d').getImageData(0, 0, 256, 256).data, paso = 256 / n, puntos = [];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    let r = 0, v = 0, a = 0, t = 0;
    for (let j = 0; j < paso; j++) for (let i = 0; i < paso; i++) {
      const k = ((y * paso + j) * 256 + x * paso + i) * 4, o = d[k + 3];
      r += d[k] * o; v += d[k + 1] * o; a += d[k + 2] * o; t += o;
    }
    puntos.push(t > paso * paso * 127 ? [r / t, v / t, a / t] : null);      // lo transparente queda transparente
  }
  // Más contraste y más color, que a este tamaño es lo que hace que se entienda.
  const luz = ([r, v, a]) => r * .3 + v * .59 + a * .11, l = puntos.filter(Boolean).map(luz).sort((a, b) => a - b);
  const bajo = l[Math.floor(l.length * .02)] || 0, alto = Math.max(bajo + 60, l[Math.floor(l.length * .98)] || 0);
  const chiquito = document.createElement('canvas'), x = chiquito.getContext('2d');
  chiquito.width = chiquito.height = n;
  puntos.forEach((p, i) => {
    if (!p) return;
    const antes = luz(p), ahora = (antes - bajo) / (alto - bajo) * 255;
    x.fillStyle = `rgb(${masParecido(...p.map(c => Math.max(0, Math.min(255, ahora + (c - antes) * 1.35))))})`;
    x.fillRect(i % n, Math.floor(i / n), 1, 1);
  });
  return chiquito;
}

// El cuadro para encuadrarla: se arrastra para moverla y se acerca con la barra. alCambiar recibe los dos iconos.
function encuadrar(crear, alCambiar) {
  const foto = crear('img'), base = crear('canvas', { width: 256, height: 256 }), muestra = crear('canvas', { width: 32, height: 32, tabIndex: 0 });
  const zoom = crear('input', { type: 'range', min: 100, max: 500, value: 100 });
  let cx = .5, cy = .5, turno = 0;
  muestra.setAttribute('role', 'img');
  muestra.setAttribute('aria-label', 'Tu foto como icono. Las flechas la mueven.');
  const lado = () => Math.min(foto.naturalWidth, foto.naturalHeight) / (zoom.value / 100);   // cuánto de la foto entra, en sus píxeles
  const pintar = () => {
    const w = foto.naturalWidth, h = foto.naturalHeight, l = lado(), x = base.getContext('2d');
    cx = Math.max(l / 2 / w, Math.min(1 - l / 2 / w, cx));
    cy = Math.max(l / 2 / h, Math.min(1 - l / 2 / h, cy));
    x.clearRect(0, 0, 256, 256);
    x.imageSmoothingQuality = 'high';
    x.drawImage(foto, cx * w - l / 2, cy * h - l / 2, l, l, 0, 0, 256, 256);
    const grande = pixelar(base, 32), m = muestra.getContext('2d');
    m.clearRect(0, 0, 32, 32);
    m.drawImage(grande, 0, 0);
    alCambiar([grande, pixelar(base, 16)].map(c => c.toDataURL('image/png').split(',')[1]));
  };
  const pedir = () => { cancelAnimationFrame(turno); turno = requestAnimationFrame(pintar); };
  const correr = (dx, dy) => { cx -= dx * lado() / foto.naturalWidth; cy -= dy * lado() / foto.naturalHeight; pedir(); };   // en partes del cuadro
  zoom.oninput = pedir;
  muestra.onpointerdown = e => {
    muestra.setPointerCapture(e.pointerId);
    let x = e.clientX, y = e.clientY;
    muestra.onpointermove = m => { correr((m.clientX - x) / muestra.clientWidth, (m.clientY - y) / muestra.clientHeight); x = m.clientX; y = m.clientY; };
  };
  muestra.onlostpointercapture = () => { muestra.onpointermove = null; };
  muestra.onkeydown = e => {
    const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    if (d) { e.preventDefault(); correr(d[0] / 16, d[1] / 16); }
  };
  const caja = crear('div', { className: 'encuadre', hidden: true }, muestra,
    crear('div', {}, crear('p', { textContent: 'Arrástrala para elegir qué se ve.' }), crear('label', {}, 'Acercar', zoom)));
  // Devuelve false si el navegador no puede abrir esa imagen.
  caja.cargar = async archivo => {
    const url = URL.createObjectURL(archivo), antes = foto.src;
    try {
      const prueba = crear('img', { src: url });
      await prueba.decode();
      foto.src = url;
      await foto.decode();
    } catch { URL.revokeObjectURL(url); return false; }
    if (antes) URL.revokeObjectURL(antes);
    cx = cy = .5;
    zoom.value = 100;
    caja.hidden = false;
    pintar();
    return true;
  };
  return caja;
}
