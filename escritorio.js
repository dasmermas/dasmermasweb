{
const $ = s => document.querySelector(s);
const crear = (tag, datos = {}, ...hijos) => { const e = Object.assign(document.createElement(tag), datos); e.append(...hijos); return e; };
const boton = (texto, onclick) => crear('button', { textContent: texto, className: 'boton alto', onclick });

/* ---------- Desde qué dispositivo se entra. Todo se lee aquí mismo y no se envía a ningún lado. ---------- */
function leerDispositivo() {
  const ua = navigator.userAgent, dedos = navigator.maxTouchPoints > 1;
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && dedos);
  const android = /Android/.test(ua);
  const equipo = /iPhone/.test(ua) ? 'un iPhone' : ipad ? 'un iPad'
    : /TV|Tizen|Web0S/i.test(ua) ? 'un televisor'
    : android ? (/Mobile/.test(ua) ? 'un celular Android' : 'una tablet Android')
    : /Macintosh/.test(ua) ? 'una Mac'
    : /Windows/.test(ua) ? 'una computadora con Windows'
    : /CrOS/.test(ua) ? 'una Chromebook'
    : /Linux/.test(ua) ? 'una computadora con Linux' : 'un dispositivo misterioso';
  const sistema = /iPhone/.test(ua) ? 'iOS' : ipad ? 'iPadOS' : android ? 'Android' : /Macintosh/.test(ua) ? 'macOS'
    : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Desconocido';
  const nav = [['Edge', /Edg(?:A|iOS)?\/(\d+)/], ['Opera', /OPR\/(\d+)/], ['Samsung Internet', /SamsungBrowser\/(\d+)/],
    ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/], ['Chrome', /(?:Chrome|CriOS)\/(\d+)/], ['Safari', /Version\/(\d+).*Safari/]]
    .map(([n, r]) => [n, ua.match(r)]).find(x => x[1]);
  let idioma = navigator.language;
  try { idioma = new Intl.DisplayNames('es', { type: 'language' }).of(idioma); } catch {}
  return {
    equipo,
    datos: [
      ['Sistema', sistema],
      ['Navegador', nav ? `${nav[0]} ${nav[1][1]}` : 'Desconocido'],
      ['Pantalla', `${screen.width} x ${screen.height}`],
      ['Control', matchMedia('(pointer:coarse)').matches ? 'dedos' : 'ratón'],
      ['Idioma', idioma]
    ]
  };
}
const disp = leerDispositivo();

/* ---------- Ventanas ---------- */
const abiertas = new Map();   // id -> { obra, el, limpiar }
const merma = [];             // lo que se cerró, lo último primero
let capa = 10;
let contenido = CONTENIDO;    // lo que hay en el escritorio que se está viendo: CONTENIDO o COMUNIDAD
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const U = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;   // tamaño de un píxel del diseño
const BARRA = 30 * U;
const SISTEMA = [
  { id: 'merma', tipo: 'merma', nombre: 'Merma' }
];
const OCULTAS = [   // se abren desde otra ventana, no están en el escritorio
  { id: 'ayuda-buscaminas', tipo: 'texto', nombre: 'Ayuda del Buscaminas', icono: 'ayuda', medida: [330, 330], texto: `Ya sabes jugar, es el buscaminas. Ojo cuando ganás.

EN LA COMPUTADORA
Clic izquierdo: descubre la casilla.
Clic derecho: pone o saca una bandera donde crees que hay una mina.

EN EL CELULAR
Un toque: descubre la casilla.
Mantener el dedo apretado: pone o saca una bandera.

ARRIBA
A la izquierda, las minas que faltan marcar. A la derecha, los segundos. El sapo del medio empieza de nuevo. Si aparece la araña, perdiste. Si aparece la estrella, ganaste.` }
];
const obra = id => SISTEMA.find(o => o.id === id) || OCULTAS.find(o => o.id === id) || contenido.find(o => o.id === id) || (contenido === COMUNIDAD ? foroAbierto.obra(id) : undefined);

// Ancho par y sin medios píxeles, para que la letra pixelada no salga borrosa.
function nitido(t) {
  t.style.cssText = '';
  const r = t.getBoundingClientRect();
  if (!r.width || r.height > 20 * U) return;
  t.style.cssText = `width:${Math.ceil(r.width / 2) * 2}px;text-align:left`;
}
document.fonts.ready.then(() => document.querySelectorAll('.icono span').forEach(nitido));
// Con qué se tocó lo último: dedo, ratón o lápiz. Se anota al apoyar, porque en muchos iPhone el clic no lo dice.
let toque = '';
addEventListener('pointerdown', e => { toque = e.pointerType; }, true);
function icono(o) {
  const b = crear(o.url ? 'a' : 'button', { className: 'icono', innerHTML: o.logo ? logo(o.logo) : grande(o.icono || o.tipo), title: o.nombre });
  b.append(crear('span', { textContent: o.nombre }));
  if (o.url) {
    // Un enlace abre su página en otra pestaña con un solo clic; el segundo de un doble clic no cuenta.
    Object.assign(b, { href: o.url, target: '_blank', rel: 'noopener', draggable: false, onclick: e => { if (e.detail > 1) e.preventDefault(); } });
    requestAnimationFrame(() => nitido(b.lastChild));
    return b;
  }
  // Con ratón: un clic marca y dos abren. Con el dedo o el teclado se abre directo.
  b.onclick = e => {
    if (e.detail === 0 || toque !== 'mouse') return abrir(o.id);
    document.querySelectorAll('.icono.sel').forEach(i => i.classList.remove('sel'));
    b.classList.add('sel');
  };
  b.ondblclick = () => abrir(o.id);
  requestAnimationFrame(() => nitido(b.lastChild));
  return b;
}

// Mueve algo con el dedo o el ratón. Un toque sin arrastrar sigue siendo un clic.
function arrastrar(asa, inicio, mover, alSoltar) {
  asa.addEventListener('pointerdown', e => {
    if (e.button || (e.target.closest('button') && e.target.closest('button') !== asa)) return;
    const x = e.clientX, y = e.clientY, base = inicio();
    let movido = false;
    const seguir = m => {
      if (m.pointerId !== e.pointerId) return;
      if (!movido && Math.hypot(m.clientX - x, m.clientY - y) < (e.pointerType === 'mouse' ? 6 : 12))   // el dedo tiembla más return;
      if (!movido) { movido = true; asa.setPointerCapture(e.pointerId); }
      mover(base.x + m.clientX - x, base.y + m.clientY - y);
    };
    const soltar = m => {
      if (m.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', seguir);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      if (!movido) return;
      alSoltar?.();
      const frenar = c => { c.stopPropagation(); c.preventDefault(); };
      asa.addEventListener('click', frenar, { capture: true, once: true });
      setTimeout(() => asa.removeEventListener('click', frenar, true));
    };
    window.addEventListener('pointermove', seguir);
    window.addEventListener('pointerup', soltar);
    window.addEventListener('pointercancel', soltar);
  });
}

function alFrente(id) {
  const { el } = abiertas.get(id);
  el.hidden = false;
  el.style.zIndex = ++capa;
  pintarBarra(id);
}
function enfocarUltima() {
  const u = [...abiertas.values()].filter(v => !v.el.hidden).sort((a, b) => b.el.style.zIndex - a.el.style.zIndex)[0];
  pintarBarra(u?.obra.id);
  u?.el.focus({ preventScroll: true });
}
function minimizar(id) { abiertas.get(id).el.hidden = true; enfocarUltima(); }
function pintarBarra(frente) {
  $('#abiertas').replaceChildren(...[...abiertas.values()].map(({ obra: o, el }) => {
    const activa = o.id === frente;
    el.classList.toggle('frente', activa);
    const b = crear('button', { className: activa ? 'hundido' : 'alto', innerHTML: chico(o.icono || o.tipo), title: o.nombre,
      onclick: () => { if (activa) return minimizar(o.id); alFrente(o.id); el.focus({ preventScroll: true }); } });
    b.append(crear('span', { textContent: o.nombre }));
    return b;
  }));
}

// La ruta completa, con las carpetas que la contienen: /c/Pañol/Discos/
const ruta = o => `${o.carpeta ? ruta(obra(o.carpeta)) : '/c/'}${o.nombre}/`;
const signo = d => `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
function abrir(id) {
  const o = obra(id);
  if (!o) return;
  cerrarMenu();
  if (o.tipo === 'puerta') return pasar(CONTENIDO);
  if (abiertas.has(id)) { alFrente(id); abiertas.get(id).el.focus({ preventScroll: true }); return; }
  const mando = (nombre, d, onclick) => {
    const b = crear('button', { className: 'alto', innerHTML: signo(d), title: nombre, onclick });
    b.setAttribute('aria-label', nombre);
    return b;
  };
  const el = crear('section', { className: 'v alto', tabIndex: -1 }), dentro = crear('div', { className: 'dentro' });
  const cab = crear('header', { innerHTML: chico(o.icono || o.tipo) });
  const agrandar = () => el.classList.toggle('llena');
  cab.append(crear('h2', { textContent: o.nombre }),
    mando('Minimizar', 'M0 6h6v2H0z', () => minimizar(id)),
    mando('Agrandar', 'M0 0h9v9H0zM1 2v6h7V2z', agrandar),
    mando('Cerrar', 'M0 0h2v1h1v1h1v1h1V2h1V1h1V0h1v1H7v1H6v1H5v2h1v1h1v1h1v1H6V7H5V6H4V5v1H3v1H2v1H0V7h1V6h1V5h1V3H2V2H1V1H0z', () => cerrar(id)));
  cab.querySelectorAll('path[d^="M0 0h9v9"]').forEach(p => p.setAttribute('fill-rule', 'evenodd'));
  cab.ondblclick = e => { if (!e.target.closest('button')) agrandar(); };
  el.setAttribute('aria-label', o.nombre);
  el.append(cab);
  if (['carpeta', 'merma', 'canal'].includes(o.tipo)) {
    el.classList.add('explorador');
    el.append(crear('div', { className: 'ruta', textContent: ruta(o) }), dentro, crear('footer', {}, crear('div'), crear('div', { className: 'cuenta' })));
  } else el.append(dentro);
  $('#ventanas').append(el);
  const n = abiertas.size, W = innerWidth, H = innerHeight - BARRA;
  const [ancho, alto] = o.medida || { texto: [360, 190], arte: [640, 560], cancion: [320, 130], comunidad: sesion.abierta ? [260, 130] : [300, 414], base: [420, 320], buscaminas: [244, 352] }[o.tipo] || [450, 395];
  const w = Math.min(ancho * U, W - 8), h = Math.min(o.tipo === 'arte' ? w * .83 + 28 * U : alto * U, H - 8);   // la del dibujo sigue su forma
  el.style.width = w + 'px'; el.style.height = h + 'px';
  const poner = (x, y) => {
    el.style.left = Math.round(Math.max(80 - el.offsetWidth, Math.min(innerWidth - 80, x))) + 'px';
    el.style.top = Math.round(Math.max(0, Math.min(innerHeight - BARRA - 24 * U, y))) + 'px';
  };
  const paso = n % 6 * 22 * U;
  poner(Math.min(W - w - 4, Math.max(4, (W - w) / 2 - 20 * U) + paso), Math.min(H - h - 4, Math.max(4, (H - h) / 2 - 20 * U) + paso));
  arrastrar(cab, () => ({ x: el.offsetLeft, y: el.offsetTop }), (x, y) => { if (!el.classList.contains('llena')) poner(x, y); });
  el.addEventListener('pointerdown', () => { if (!el.classList.contains('frente')) alFrente(id); });
  abiertas.set(id, { obra: o, el, limpiar: visores[o.tipo](o, dentro) });
  alFrente(id);
  el.focus({ preventScroll: true });
}

function cerrar(id) {
  const v = abiertas.get(id);
  v.limpiar?.();
  v.el.remove();
  abiertas.delete(id);
  if (!SISTEMA.includes(v.obra) && !OCULTAS.includes(v.obra) && !v.obra.oculta && v.obra.carpeta !== 'merma') {
    if (merma.includes(id)) merma.splice(merma.indexOf(id), 1);
    merma.unshift(id);
    repintarMerma();
  }
  enfocarUltima();
}
function repintarMerma() {
  const m = abiertas.get('merma');
  if (m) visores.merma(m.obra, m.el.querySelector('.dentro'));
}

const contar = (c, n) => { c.parentNode.querySelector('.cuenta').textContent = n === 1 ? '1 elemento' : `${n} elementos`; };
const rejilla = lista => crear('div', { className: 'rejilla' }, ...lista.map(icono));
const parrafo = textContent => crear('p', { textContent });
const visores = {
  merma(o, c) {
    const fijos = contenido.filter(x => x.carpeta === 'merma');   // lo que vive en la papelera
    contar(c, fijos.length + merma.length);
    c.replaceChildren(rejilla([...fijos, ...merma.map(obra)]));
    if (merma.length) c.append(crear('div', { className: 'fila' }, boton('Vaciar', () => { merma.length = 0; repintarMerma(); })));
  },
  texto(o, c) { c.replaceChildren(parrafo(o.texto || '')); },
  arte(o, c) {
    // Cada dibujo se achica o agranda hasta ocupar el ancho de la ventana, con un tope para el título.
    c.classList.add('negro');
    const dibujos = o.arte.map(t => crear('pre', { textContent: t }));
    c.replaceChildren(...dibujos);
    const medir = () => dibujos.forEach(p => {
      p.style.fontSize = '10px';
      const w = p.scrollWidth;
      p.style.fontSize = `${Math.min(11 * U, 10 * c.clientWidth / w * .94)}px`;
    });
    const ojo = new ResizeObserver(medir);
    ojo.observe(c);
    return () => ojo.disconnect();
  },
  carpeta(o, c) {
    const l = contenido.filter(x => x.carpeta === o.id);
    contar(c, l.length);
    c.replaceChildren(rejilla(l));
  },
  buscaminas(o, c) { return buscaminas(c, () => abrir('ayuda-buscaminas'), () => festejar(abiertas.get(o.id).el, reiniciar)); },
  comunidad(o, c) {
    c.classList.add('gris');
    if (sesion.abierta) return c.replaceChildren(parrafo(`Ya estás dentro como ${sesion.alias}.`),
      crear('div', { className: 'fila' }, boton('Volver', () => pasar(COMUNIDAD))));
    const campo = (texto, type, value) => crear('label', {}, texto, crear('input', { type, value, readOnly: true, className: 'campo', autocomplete: 'off' }));
    const grupo = (titulo, ...hijos) => crear('fieldset', {}, crear('legend', { textContent: titulo }), ...hijos);
    const datos = () => [campo('Mail', 'email', sesion.mail), campo('Contraseña', 'password', 'ejemplo')];
    const entrar = () => { sesion.cambiar(true); pasar(COMUNIDAD); };
    c.replaceChildren(
      parrafo('Muestra: los datos son inventados y no se guarda nada.'),
      grupo('Entrar', ...datos(), boton('Entrar', entrar)),
      grupo('Crear usuario', campo('Alias', 'text', sesion.alias), ...datos(),
        crear('label', { className: 'tilde' }, crear('input', { type: 'checkbox' }), 'Quiero recibir novedades por mail'),
        boton('Crear usuario', () => c.replaceChildren(
          parrafo(`Te mandamos un mail a ${sesion.mail}. Ábrelo y confirma para entrar.`),
          parrafo('En la muestra no se manda ningún mail. Este botón hace de cuenta que ya confirmaste:'),
          crear('div', { className: 'fila' }, boton('Confirmar', entrar))))));
  },
  base(o, c) {
    const buscar = crear('input', { type: 'search', className: 'campo', placeholder: 'Buscar' }), cuerpo = crear('tbody'), cuantos = parrafo('');
    buscar.setAttribute('aria-label', 'Buscar');
    const simple = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // sin tildes ni mayúsculas
    const pintar = () => {
      const l = o.filas.filter(f => simple(f.join(' ')).includes(simple(buscar.value.trim())));
      cuerpo.replaceChildren(...l.map(f => crear('tr', {}, ...f.map(textContent => crear('td', { textContent })))));
      cuantos.textContent = l.length === 1 ? '1 resultado' : `${l.length} resultados`;
    };
    buscar.oninput = pintar;
    c.classList.add('gris');
    c.replaceChildren(buscar, crear('div', { className: 'tabla campo' }, crear('table', {},
      crear('thead', {}, crear('tr', {}, ...o.columnas.map(textContent => crear('th', { textContent })))), cuerpo)), cuantos);
    pintar();
  },
  cancion(o, c) {
    const a = crear('audio', { src: o.archivo, controls: true, preload: 'metadata', muted: sonido.apagado });
    c.replaceChildren(parrafo(o.nombre), a);
    return () => a.pause();
  },
  video(o, c) {
    const v = crear('video', { src: o.archivo, controls: true, playsInline: true, preload: 'metadata', muted: sonido.apagado });
    c.replaceChildren(v);
    return () => v.pause();
  },
  foto(o, c) {
    const grupo = contenido.filter(x => x.tipo === 'foto' && x.carpeta === o.carpeta);
    let i = grupo.indexOf(o);
    const pinta = () => {
      const ir = d => () => { i = (i + d + grupo.length) % grupo.length; pinta(); };
      c.replaceChildren(crear('img', { src: grupo[i].archivo, alt: grupo[i].nombre }));
      if (grupo.length > 1) c.append(crear('div', { className: 'fila' }, boton('Anterior', ir(-1)), parrafo(grupo[i].nombre), boton('Siguiente', ir(1))));
    };
    pinta();
  }
};
// Las ventanas del foro están en foro.js. repintar cambia el nombre y el dibujo de un icono del escritorio y de su ventana.
const foroAbierto = foro({ crear, boton, parrafo, contar, abrir, repintar(id) {
  const o = obra(id), v = abiertas.get(id);
  o.icono = foroAbierto.caraDe(o.de);
  enGrilla.get(id)?.querySelector('img').replaceWith(crear('div', { innerHTML: grande(o.icono) }).firstChild);
  v?.el.querySelector('header>img').replaceWith(crear('div', { innerHTML: chico(o.icono) }).firstChild);
  if (v) pintarBarra(id);
} });
Object.assign(visores, foroAbierto.visores);

/* ---------- Escritorio, menú y barra ---------- */
function limpiarEscritorio() {
  cerrarMenu();
  [...abiertas.keys()].forEach(cerrar);
  merma.length = 0;
}
function reiniciar() { limpiarEscritorio(); arrancar(); }
function cerrarMenu() {
  $('#menu').hidden = true;
  $('#inicio').className = 'alto';
  $('#inicio').setAttribute('aria-expanded', 'false');
}
$('#inicio').textContent = 'Inicio';
$('#inicio').onclick = () => {
  if (!$('#menu').hidden) return cerrarMenu();
  $('#menu').hidden = false;
  $('#inicio').className = 'hundido';
  $('#inicio').setAttribute('aria-expanded', 'true');
};
const opcion = (dibujo, texto, onclick) => { const b = crear('button', { innerHTML: chico(dibujo), onclick }); b.append(texto); return b; };
/* Los iconos se sueltan en una grilla invisible. Si el lugar está ocupado, van al libre más cercano.
   Cada visitante conserva su propio orden en su navegador. */
const CELDA = 68 * U, MARGEN = [1 * U, 8 * U];
const enGrilla = new Map();
let lugares = {};   // id -> [columna, fila]
try { lugares = JSON.parse(localStorage.getItem('lugares')) || {}; } catch {}
function ordenar(ultimo) {
  const columnas = Math.max(1, Math.floor((innerWidth - MARGEN[0]) / CELDA));
  const filas = Math.max(1, Math.floor((innerHeight - BARRA - MARGEN[1]) / CELDA));
  const libres = [];
  for (let c = 0; c < columnas; c++) for (let f = 0; f < filas; f++) libres.push([c, f]);
  // Primero los que ya tienen lugar, el recién movido al final; después los que nunca se movieron.
  const ids = [...enGrilla.keys()].sort((a, b) => (a === ultimo) - (b === ultimo) || !lugares[a] - !lugares[b]);
  if (ultimo) for (const id of ids) lugares[id] ||= enGrilla.get(id).celda;
  for (const id of ids) {
    let i = 0;
    if (lugares[id]) {
      const [c, f] = lugares[id], lejos = ([x, y]) => (x - c) ** 2 + (y - f) ** 2;
      libres.forEach((l, k) => { if (lejos(l) < lejos(libres[i])) i = k; });
    }
    const [c, f] = libres.length > 1 ? libres.splice(i, 1)[0] : libres[0];
    const b = enGrilla.get(id);
    b.celda = [c, f];
    if (id === ultimo) lugares[id] = [c, f];
    b.style.left = MARGEN[0] + c * CELDA + 'px';
    b.style.top = MARGEN[1] + f * CELDA + 'px';
  }
}
// Arma los iconos y el menú del escritorio que se está viendo.
function armar() {
  const enEscritorio = [...SISTEMA, ...contenido.filter(o => !o.carpeta)];
  $('#menu').replaceChildren(...enEscritorio.map(o => opcion(o.icono || o.tipo, o.nombre, () => abrir(o.id))),
    crear('hr'), opcion('reiniciar', 'Reiniciar', reiniciar));
  if (contenido === COMUNIDAD) $('#menu').append(opcion('comunidad', 'Cerrar sesión', () => { sesion.cambiar(false); pasar(CONTENIDO); }));
  enGrilla.clear();
  $('#iconos').replaceChildren();
  for (const o of enEscritorio) {
    const b = icono(o);
    enGrilla.set(o.id, b);
    arrastrar(b, () => ({ x: b.offsetLeft, y: b.offsetTop }),
      (x, y) => { b.style.left = x + 'px'; b.style.top = y + 'px'; b.classList.add('moviendo'); },
      () => {
        b.classList.remove('moviendo');
        lugares[o.id] = [Math.round((b.offsetLeft - MARGEN[0]) / CELDA), Math.round((b.offsetTop - MARGEN[1]) / CELDA)];
        ordenar(o.id);
        try { localStorage.setItem('lugares', JSON.stringify(lugares)); } catch {}
      });
    $('#iconos').append(b);
  }
  ordenar();
}
armar();
// Va de un escritorio al otro con la misma rotura del inicio, sin repetir la BIOS.
function pasar(destino) {
  const caja = $('#arranque');
  limpiarEscritorio();
  $('#seguir').replaceChildren();
  $('#fecha').textContent = '';
  $('#lineas').textContent = `Mermas - ${destino === COMUNIDAD ? 'Comunidad' : '0000'}\n\n` + 'DAS MERMAS '.repeat(500);
  caja.classList.add('roto');
  caja.hidden = false;
  contenido = destino;
  armar();
  romper(caja, quieto);
  setTimeout(() => { caja.hidden = true; }, T_ROTURA);
}
addEventListener('resize', () => ordenar());
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.icono')) document.querySelectorAll('.icono.sel').forEach(i => i.classList.remove('sel'));
  if (!e.target.closest('#menu,#inicio')) cerrarMenu();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !$('#arranque').hidden || $('#final')) return;
  if (!$('#menu').hidden) return cerrarMenu();
  const v = [...abiertas.values()].find(v => v.el.classList.contains('frente'));
  if (v) cerrar(v.obra.id);
});
function pintarSonido() {
  const b = $('#sonido');
  b.innerHTML = chico(sonido.apagado ? 'silencio' : 'sonido');
  b.title = sonido.apagado ? 'Activar el sonido' : 'Silenciar';
  b.setAttribute('aria-label', b.title);
}
$('#sonido').onclick = () => { silenciar(!sonido.apagado); pintarSonido(); };
pintarSonido();
rebotar($('#fondo'), BARRA);
const hora = () => { $('#hora').textContent = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); };
hora(); setInterval(hora, 5000);

/* ---------- Inicio tipo BIOS: se escribe línea por línea, después se rompe (rotura.js). Se puede saltar. ---------- */
const T_BIOS = 2400;   // milisegundos
function arrancar() {
  const caja = $('#arranque'), pre = $('#lineas'), hoy = new Date(), dos = n => String(n).padStart(2, '0');
  const dato = (k, v) => `${k.padEnd(20)}: ${v}`;
  const memoria = crear('span'), total = (navigator.deviceMemory || 0) * 1048576;
  $('#fecha').textContent = `${dos(hoy.getDate())}/${dos(hoy.getMonth() + 1)}/${hoy.getFullYear()}-DAS-MERMAS-00`;
  $('#seguir').replaceChildren(...(matchMedia('(pointer:coarse)').matches
    ? ['Toca la ', crear('b', { textContent: 'PANTALLA' }), ' para continuar']
    : ['Pulsa ', crear('b', { textContent: 'F1' }), ' para continuar, ', crear('b', { textContent: 'DEL' }), ' para entrar']));
  caja.classList.remove('roto');
  pre.replaceChildren();
  caja.hidden = false;
  const lineas = [
    'Mermas - DasBIOS v6.00, Aliado de la Gran Máquina',
    `Copyright (C) ${hoy.getFullYear()}, Das Mermas`, '',
    'DAS MERMAS ACPI BIOS Revision 1011-001', '',
    [dato('Estás entrando desde', ''), crear('b', { textContent: disp.equipo })],
    ...(navigator.hardwareConcurrency ? [dato('Procesador', `${navigator.hardwareConcurrency} núcleos`)] : []),
    ...(total ? [[dato('Prueba de memoria', ''), memoria]] : []),
    ...disp.datos.map(([k, v]) => dato(k, v)), '',
    dato('Maestro primario', 'Das Mermas'),
    dato('Esclavo primario', 'Pañol'),
    dato('Maestro secundario', 'Enlaces'),
    dato('Esclavo secundario', 'Ninguno')
  ];
  const relojes = lineas.map((l, i) => setTimeout(() => pre.append(...[l].flat(), '\n'), quieto ? 0 : i * 70));
  // La memoria se cuenta de a poco, como en las máquinas viejas.
  if (total) for (let i = 1; i <= 10; i++) relojes.push(setTimeout(() => { memoria.textContent = `${total * i / 10 | 0}K${i === 10 ? ' OK' : ''}`; }, 450 + i * 90));
  relojes.push(setTimeout(() => romper(caja, quieto), T_BIOS));
  const entrar = () => {
    relojes.forEach(clearTimeout);
    caja.hidden = true;
    caja.onclick = null;
    document.removeEventListener('keydown', tecla);
  };
  const tecla = e => { if (/^(F1|Delete)$/.test(e.key)) e.preventDefault(); entrar(); };
  relojes.push(setTimeout(entrar, T_BIOS + T_ROTURA));
  caja.onclick = entrar;
  document.addEventListener('keydown', tecla);
}
arrancar();
}
