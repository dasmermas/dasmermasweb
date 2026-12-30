// Fondo que rebota, como el de los DVD viejos, y el sonido general de la página.
// A partir de la configuración de «dvd-Das Mermas.html»: misma velocidad, mismos colores.
const sonido = { apagado: false, contexto: null };
try { sonido.apagado = localStorage.getItem('silencio') === '1'; } catch {}
function silenciar(si) {
  sonido.apagado = si;
  if (sonido.volumen) sonido.volumen.gain.value = si ? 0 : .2;
  document.querySelectorAll('audio,video').forEach(m => { m.muted = si; });
  try { localStorage.setItem('silencio', si ? '1' : '0'); } catch {}
}
// Los navegadores no dejan sonar nada hasta el primer clic o tecla.
for (const gesto of ['pointerup', 'keydown']) addEventListener(gesto, async () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || sonido.contexto) return;
  const a = sonido.contexto = new Audio();
  a.resume();
  sonido.volumen = a.createGain();
  sonido.volumen.gain.value = sonido.apagado ? 0 : .2;
  sonido.volumen.connect(a.destination);
  sonido.golpe = await a.decodeAudioData(Uint8Array.from(atob(GOLPE), c => c.charCodeAt(0)).buffer);
});
function golpear() {
  // Ni silenciado, ni mientras el escritorio está tapado por el inicio o por el final del Buscaminas.
  if (sonido.apagado || !sonido.golpe || document.querySelector('#arranque:not([hidden]),#final')) return;
  const s = sonido.contexto.createBufferSource();
  s.buffer = sonido.golpe;
  s.connect(sonido.volumen);
  s.start();
}

function rebotar(lienzo, altoBarra) {
  const COLORES = ['#00ffff', '#ff00ff', '#39ff14', '#ffe800', '#ff4500', '#00bfff', '#ff6ec7', '#00ff88', '#bf5fff', '#ff3131'];
  const VELOCIDAD = 120;   // píxeles por segundo en una pantalla de 1280 de ancho
  const pincel = lienzo.getContext('2d'), dibujo = new Image();
  let color, ancho, alto, x, y, dx, dy, antes;
  function pintar() {
    color = COLORES.filter(c => c !== color)[Math.random() * (COLORES.length - 1) | 0];
    pincel.globalCompositeOperation = 'copy';
    pincel.drawImage(dibujo, 0, 0, lienzo.width, lienzo.height);
    pincel.globalCompositeOperation = 'source-in';
    pincel.fillStyle = color;
    pincel.fillRect(0, 0, lienzo.width, lienzo.height);
  }
  function medir() {
    ancho = Math.round(Math.max(120, Math.min(280, innerWidth * .138)));   // la misma proporción que en el GIF
    alto = Math.round(ancho * dibujo.naturalHeight / dibujo.naturalWidth);
    const puntos = Math.min(2, devicePixelRatio || 1);
    lienzo.width = ancho * puntos;
    lienzo.height = alto * puntos;
    lienzo.style.width = ancho + 'px';
    pintar();
  }
  // El cursor atrae un poco al logo cuando está cerca. Si queda quieto, el imán se apaga de a poco para que no se quede pegado.
  const iman = { x: 0, y: 0, cuando: -1e9 }, ALCANCE = 420, FUERZA = 700;
  addEventListener('pointermove', e => { if (e.pointerType !== 'touch') Object.assign(iman, { x: e.clientX, y: e.clientY, cuando: performance.now() }); });
  document.documentElement.addEventListener('pointerleave', () => { iman.cuando = -1e9; });
  function mover(ahora) {
    const s = Math.min(50, ahora - (antes ?? ahora)) / 1000, base = VELOCIDAD * Math.max(.6, innerWidth / 1280);
    antes = ahora;
    const ix = iman.x - x - ancho / 2, iy = iman.y - y - alto / 2, lejos = Math.hypot(ix, iy);
    let ganas = Math.max(0, Math.min(1, 2 - (performance.now() - iman.cuando) / 1500));
    if (ganas && document.elementFromPoint(iman.x, iman.y)?.closest('.v')) ganas = 0;   // sobre una ventana no atrae
    if (ganas && lejos > 20 && lejos < ALCANCE) {
      const tiron = FUERZA * ganas * (1 - lejos / ALCANCE) * s;
      dx += ix / lejos * tiron;
      dy += iy / lejos * tiron;
    }
    // Después del tirón vuelve de a poco a su velocidad, y nunca queda yendo derecho de lado a lado.
    const v = Math.hypot(dx, dy) || 1;
    const meta = Math.min(base * 2.2, v + (base - v) * Math.min(1, s * 1.5));
    dx *= meta / v;
    dy *= meta / v;
    if (!ganas && Math.abs(dx) < base * .35) dx += (dx < 0 ? -1 : 1) * base * s;
    if (!ganas && Math.abs(dy) < base * .35) dy += (dy < 0 ? -1 : 1) * base * s;
    const maxX = Math.max(0, innerWidth - ancho), maxY = Math.max(0, innerHeight - altoBarra - alto);
    x += dx * s;
    y += dy * s;
    let toco = false;
    if (x <= 0 || x >= maxX) { dx = x <= 0 ? Math.abs(dx) : -Math.abs(dx); x = Math.max(0, Math.min(maxX, x)); toco = true; }
    if (y <= 0 || y >= maxY) { dy = y <= 0 ? Math.abs(dy) : -Math.abs(dy); y = Math.max(0, Math.min(maxY, y)); toco = true; }
    if (toco) { pintar(); golpear(); }
    lienzo.style.transform = `translate(${x}px,${y}px)`;
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches) requestAnimationFrame(mover);
  }
  dibujo.onload = () => {
    medir();
    const angulo = (30 + Math.random() * 20) * Math.PI / 180, signo = () => Math.random() < .5 ? -1 : 1;
    dx = Math.cos(angulo) * signo() * VELOCIDAD;
    dy = Math.sin(angulo) * signo() * VELOCIDAD;
    x = 1 + Math.random() * Math.max(0, innerWidth - ancho - 2);
    y = 1 + Math.random() * Math.max(0, innerHeight - altoBarra - alto - 2);
    addEventListener('resize', medir);
    requestAnimationFrame(mover);
  };
  dibujo.src = 'fondo.webp';
}
