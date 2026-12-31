// Fondo que rebota, como el de los DVD viejos, y el sonido general de la página.
// A partir de la configuración de «dvd-Das Mermas.html»: misma velocidad, mismos colores.
const sonido = { apagado: false, contexto: null };
try { sonido.apagado = localStorage.getItem('silencio') === '1'; } catch {}
// Lo que se cambia en la ventana DM. Cada visitante conserva lo suyo en su navegador.
const DM = {
  pitch: 0,        // semitonos: 0 es el sonido original, hasta dos octavas para cada lado
  velocidad: 0,    // cada 6 puntos, el doble o la mitad: de un cuarto a cuatro veces
  azar: 0,         // 1: un pitch distinto en cada golpe
  alGolpear() {}   // la ventana lo usa para mover la perilla
};
const TOPES = { pitch: 24, velocidad: 12, azar: 1 };
function ajustar(cual, n) {
  DM[cual] = Math.max(-TOPES[cual], Math.min(TOPES[cual], Math.round(n) || 0));
  try { localStorage.setItem(`dm-${cual}`, DM[cual]); } catch {}
}
for (const cual in TOPES) try { ajustar(cual, localStorage.getItem(`dm-${cual}`)); } catch {}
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
  if ([...document.querySelectorAll('audio,video')].some(m => !m.paused)) return;   // no interrumpe la música
  if (sonido.apagado || !sonido.golpe || document.querySelector('#arranque:not([hidden]),#final')) return;
  const pitch = DM.azar ? Math.round((Math.random() * 2 - 1) * TOPES.pitch) : DM.pitch;
  sonarGolpe(pitch);
  DM.alGolpear(pitch);
}
function sonarGolpe(pitch) {
  if (sonido.apagado || !sonido.golpe) return;
  const s = sonido.contexto.createBufferSource();
  s.buffer = sonido.golpe;
  s.playbackRate.value = 2 ** (pitch / 12);
  s.connect(sonido.volumen);
  s.start();
}

function rebotar(lienzo, altoBarra) {
  const COLORES = ['#00ffff', '#ff00ff', '#39ff14', '#ffe800', '#ff4500', '#00bfff', '#ff6ec7', '#00ff88', '#bf5fff', '#ff3131'];
  const VELOCIDAD = 120;   // píxeles por segundo en una pantalla de 1280 de ancho
  const pincel = lienzo.getContext('2d'), dibujo = new Image();
  let color, ancho, alto, x, y, dx, dy, antes, baseAntes = VELOCIDAD;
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
  // Con «Reducir movimiento» activado en el celular va más lento, pero no se queda quieto.
  const calma = matchMedia('(prefers-reduced-motion:reduce)');
  function mover(ahora) {
    const s = Math.max(0, Math.min(50, ahora - (antes ?? ahora))) / 1000, base = VELOCIDAD * Math.max(.6, innerWidth / 1280) * (calma.matches ? .4 : 1) * 2 ** (DM.velocidad / 6);
    antes = ahora;
    dx *= base / baseAntes;   // si se movió la perilla, cambia en el momento
    dy *= base / baseAntes;
    baseAntes = base;
    const ix = iman.x - x - ancho / 2, iy = iman.y - y - alto / 2, lejos = Math.hypot(ix, iy);
    let ganas = Math.max(0, Math.min(1, 2 - (performance.now() - iman.cuando) / 1500));
    // Con el menú Inicio abierto no atrae, y tampoco sobre una ventana o la barra.
    if (ganas && (!document.querySelector('#menu').hidden || document.elementFromPoint(iman.x, iman.y)?.closest('.v,#barra'))) ganas = 0;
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
    if (toco) { pintar(); try { golpear(); } catch {} }   // si falla el sonido, el fondo sigue
    lienzo.style.transform = `translate(${x}px,${y}px)`;
  }
  function cuadro(ahora) { requestAnimationFrame(cuadro); mover(ahora); }
  dibujo.onload = () => {
    medir();
    const angulo = (30 + Math.random() * 20) * Math.PI / 180, signo = () => Math.random() < .5 ? -1 : 1;
    dx = Math.cos(angulo) * signo() * VELOCIDAD;
    dy = Math.sin(angulo) * signo() * VELOCIDAD;
    x = 1 + Math.random() * Math.max(0, innerWidth - ancho - 2);
    y = 1 + Math.random() * Math.max(0, innerHeight - altoBarra - alto - 2);
    addEventListener('resize', medir);
    requestAnimationFrame(cuadro);
    // Si el navegador deja de dar cuadros (ahorro de batería), sigue con un reloj común.
    setInterval(() => { if (!document.hidden && performance.now() - antes > 200) mover(performance.now()); }, 50);
  };
  dibujo.src = 'fondo.webp';
}
