// Fondo que rebota, como el de los DVD viejos, y el sonido general de la página.
// A partir de la configuración de «dvd-Das Mermas.html»: misma velocidad, mismos colores.
const sonido = { apagado: false, contexto: null };
try { sonido.apagado = localStorage.getItem('silencio') === '1'; } catch {}
function silenciar(si) {
  sonido.apagado = si;
  if (sonido.volumen) sonido.volumen.gain.value = si ? 0 : .35;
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
  sonido.volumen.gain.value = sonido.apagado ? 0 : .35;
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
  function mover(ahora) {
    const paso = Math.min(50, ahora - (antes ?? ahora)) / 1000 * VELOCIDAD * Math.max(.6, innerWidth / 1280);
    antes = ahora;
    const maxX = Math.max(0, innerWidth - ancho), maxY = Math.max(0, innerHeight - altoBarra - alto);
    x += dx * paso;
    y += dy * paso;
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
    dx = Math.cos(angulo) * signo();
    dy = Math.sin(angulo) * signo();
    x = 1 + Math.random() * Math.max(0, innerWidth - ancho - 2);
    y = 1 + Math.random() * Math.max(0, innerHeight - altoBarra - alto - 2);
    addEventListener('resize', medir);
    requestAnimationFrame(mover);
  };
  dibujo.src = 'fondo.webp';
}
