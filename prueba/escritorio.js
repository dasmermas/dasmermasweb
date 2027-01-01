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
let enEscritorio = [];        // lo que queda a la vista, fuera de las carpetas (lo arma armar)
const quieto = matchMedia('(prefers-reduced-motion:reduce)').matches;
const U = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;   // tamaño de un píxel del diseño
const BARRA = 30 * U;
const SISTEMA = [
  { id: 'merma', tipo: 'merma', nombre: 'Merma' }
];
const OCULTAS = [   // se abren desde otra ventana o desde Inicio, no están en el escritorio
  { id: 'explorador', tipo: 'explorador', nombre: 'Explorador', medida: [620, 400] },
  { id: 'reproductor', tipo: 'reproductor', nombre: 'Reproductor', icono: 'cancion', medida: [340, 156] },
  { id: 'ayuda-buscaminas', tipo: 'texto', nombre: 'Ayuda de BM', icono: 'ayuda', medida: [300, 252], texto: `Ya sabes jugar, es el buscaminas. Cuando ganas hay premio.

EN LA COMPUTADORA
Clic izquierdo: descubre la casilla.
Clic derecho: pone o saca una bandera donde crees que hay una mina.

EN EL CELULAR
Un toque: descubre la casilla.
Mantener el dedo apretado: pone o saca una bandera.` },
  { id: 'dm', tipo: 'dm', nombre: 'DM', icono: 'pitch', medida: [196, 170] },   // sonido y velocidad del fondo
  { id: 'configuracion', tipo: 'texto', nombre: 'Configuración', icono: 'configuracion', medida: [240, 100], texto: 'Sin autorización', dura: 2000 },   // se cierra sola
  { id: 'clave', tipo: 'clave', nombre: '', icono: 'ventana', medida: [240, 80], clave: 'Olat', abre: 'novedades' },   // mayúsculas o minúsculas da igual
  { id: 'novedades', tipo: 'texto', nombre: '666', icono: 'ventana', medida: [300, 120],
    texto: 'Pronto recibirás novedades, de lo contrario habla con algún miembro.' }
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
const dibujoDe = (o, tamano) => o.logo ? logo(o.logo) : tamano(o.icono || o.tipo);
// Un elemento que se marca y se abre, como icono o como renglón. «alAbrir» cambia lo que pasa con las carpetas.
function elemento(o, className, dibujo, alAbrir = abrir) {
  const b = crear(o.url ? 'a' : 'button', { className, innerHTML: dibujo, title: o.nombre });
  if (o.url) {
    // Un enlace abre su página en otra pestaña con un solo clic; el segundo de un doble clic no cuenta.
    return Object.assign(b, { href: o.url, target: '_blank', rel: 'noopener', draggable: false, onclick: e => { if (e.detail > 1) e.preventDefault(); } });
  }
  // Con ratón: un clic marca y dos abren. Con el dedo o el teclado se abre directo.
  b.onclick = e => {
    if (e.detail === 0 || toque !== 'mouse') return alAbrir(o.id);
    desmarcar();
    b.classList.add('sel');
  };
  b.ondblclick = () => { if (toque === 'mouse') alAbrir(o.id); };
  return b;
}
const desmarcar = () => document.querySelectorAll('.icono.sel,.renglon.sel').forEach(i => i.classList.remove('sel'));
function icono(o, alAbrir) {
  const mini = o.mini && `<img class="mini" src="${o.mini}" alt="" draggable="false">`;
  const b = elemento(o, 'icono', mini || dibujoDe(o, grande), alAbrir);
  b.append(crear('span', { textContent: o.nombre.replace(/\.txt$/, '\u200b.txt') }));   // el renglón se corta antes del punto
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
      if (!movido && Math.hypot(m.clientX - x, m.clientY - y) < (e.pointerType === 'mouse' ? 6 : 12)) return;   // el dedo tiembla más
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
  if (o.tipo === 'cancion') return reproducir(id);   // todas suenan en la misma ventana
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
  if (o.tipo === 'carpeta' || o.tipo === 'merma') {
    el.classList.add('explorador');
    el.append(crear('div', { className: 'mandos' }, crear('div', { className: 'ruta', textContent: ruta(o) }), ...botonesDeVista(),
      botonChico('Explorador', chico('explorador'), () => explorar(o.id), true)), dentro, crear('footer', {}, crear('div'), crear('div', { className: 'cuenta' })));
  } else if (o.tipo === 'portal') {
    el.classList.add('explorador');
    el.append(crear('div', { className: 'mandos' }, crear('div', { className: 'ruta', textContent: ruta(o) })), dentro, crear('footer', {}, crear('div'), crear('div', { className: 'cuenta' })));
  } else el.append(dentro);
  $('#ventanas').append(el);
  const n = abiertas.size, W = innerWidth, H = innerHeight - BARRA;
  const [ancho, alto] = o.medida || { texto: [360, 190], arte: [640, 560], comunidad: sesion.real ? [320, 470] : sesion.abierta ? [260, 130] : [300, 414], buscaminas: [244, 352] }[o.tipo] || [450, 395];
  const w = Math.min(ancho * U, W - 8), h = Math.min(o.tipo === 'arte' ? w * .83 + 28 * U : alto * U, H - 8);   // la del dibujo sigue su forma
  el.style.width = w + 'px'; el.style.height = h + 'px';
  const poner = (x, y) => {
    el.style.left = Math.round(Math.max(80 - el.offsetWidth, Math.min(innerWidth - 80, x))) + 'px';
    el.style.top = Math.round(Math.max(0, Math.min(innerHeight - BARRA - 24 * U, y))) + 'px';
    el.style.setProperty('--y', el.style.top);
  };
  const paso = n % 6 * 22 * U;
  poner(Math.min(W - w - 4, Math.max(4, (W - w) / 2 - 20 * U) + paso), Math.min(H - h - 4, Math.max(4, (H - h) / 2 - 20 * U) + paso));
  arrastrar(cab, () => ({ x: el.offsetLeft, y: el.offsetTop }), (x, y) => { if (!el.classList.contains('llena')) poner(x, y); });
  el.addEventListener('pointerdown', () => { if (!el.classList.contains('frente')) alFrente(id); });
  abiertas.set(id, { obra: o, el, limpiar: visores[o.tipo](o, dentro) });
  alFrente(id);
  (el.querySelector('input:enabled.campo') || el).focus({ preventScroll: true });
  if (o.dura) setTimeout(() => { if (abiertas.get(id)?.el === el) cerrar(id); }, o.dura);
  if (o.tipo === 'buscaminas') ayudaAlLado(el);
}
// La ayuda aparece junto con el juego, a su derecha. Si no entra (celular), queda encima.
function ayudaAlLado(juego) {
  abrir('ayuda-buscaminas');
  const { el } = abiertas.get('ayuda-buscaminas'), hueco = 6 * U, junto = juego.offsetWidth + hueco + el.offsetWidth;
  if (junto > innerWidth - 8) return;
  const x = Math.round(Math.min(juego.offsetLeft, innerWidth - 4 - junto));
  juego.style.left = x + 'px';
  el.style.left = x + juego.offsetWidth + hueco + 'px';
  el.style.top = juego.style.top;
}

function cerrar(id) {
  const v = abiertas.get(id);
  if (!v) return;   // ya se cerró junto con otra, como la ayuda con el juego
  v.limpiar?.();
  v.el.remove();
  abiertas.delete(id);
  if (id === 'buscaminas' && abiertas.has('ayuda-buscaminas')) cerrar('ayuda-buscaminas');
  if (!SISTEMA.includes(v.obra) && !OCULTAS.includes(v.obra) && !v.obra.oculta && v.obra.carpeta !== 'merma') {
    if (merma.includes(id)) merma.splice(merma.indexOf(id), 1);
    merma.unshift(id);
    repintarMerma();
  }
  enfocarUltima();
}
function repintarMerma() { repintarCarpetas(o => o.tipo !== 'carpeta'); }

/* ---------- Carpetas: ver como iconos o como detalle ---------- */
const ESCRITORIO = { id: 'escritorio', tipo: 'escritorio', nombre: 'Escritorio' };
const esCarpeta = o => ['carpeta', 'merma', 'escritorio'].includes(o.tipo);
const lugar = id => id === ESCRITORIO.id ? ESCRITORIO : obra(id);
const adentro = id => id === ESCRITORIO.id ? enEscritorio
  : id === 'merma' ? [...contenido.filter(x => x.carpeta === 'merma'), ...merma.map(obra)]   // lo que vive en la papelera y lo que se cerró
  : contenido.filter(x => x.carpeta === id);
const TIPOS = { carpeta: 'Carpeta', merma: 'Papelera', texto: 'txt', arte: 'Dibujo', cancion: 'Canción', video: 'Video', foto: 'Foto', enlace: 'Enlace', comunidad: 'Programa', buscaminas: 'Juego' };
const pesoDe = o => {
  if (o.peso) return o.peso;
  const letras = o.texto || o.arte?.join('');
  return letras ? `${Math.ceil(new Blob([letras]).size / 1024)} KB` : '';
};
// Los archivos muestran su formato (mp3, jpg, txt); lo demás, qué es.
const formato = o => o.archivo?.split('.').pop() || TIPOS[o.tipo] || '';
const COLUMNAS = [['Nombre', o => o.nombre], ['Tamaño', pesoDe], ['Tipo', formato], ['Fecha', o => o.fecha || '']];
let vista = 'iconos';   // cada visitante conserva la suya en su navegador
try { if (localStorage.getItem('vista') === 'detalle') vista = 'detalle'; } catch {}
let orden = [-1, 1];    // [columna, 1 o -1]. Con -1 queda el orden de contenido.js

const botonChico = (nombre, dibujo, onclick, conTexto) => {
  const b = crear('button', { className: 'alto chico', innerHTML: dibujo, title: nombre, onclick });
  b.setAttribute('aria-label', nombre);
  if (conTexto) b.append(crear('span', { textContent: nombre }));
  return b;
};
function botonesDeVista() {
  return [['iconos', 'Ver como iconos', 'M0 0h4v4H0zM5 0h4v4H5zM0 5h4v4H0zM5 5h4v4H5z'], ['detalle', 'Ver como detalle', 'M0 0h2v2H0zM3 0h6v1H3zM0 3h2v2H0zM3 3h6v1H3zM0 6h2v2H0zM3 6h6v1H3z']].map(([cual, nombre, d]) => {
    const b = botonChico(nombre, signo(d), () => {
      vista = cual;
      try { localStorage.setItem('vista', vista); } catch {}
      repintarCarpetas();
    });
    b.dataset.vista = cual;
    return b;
  });
}
function repintarCarpetas(cuales = () => true) {
  for (const { obra: o, el } of abiertas.values()) {
    if (o.tipo === 'explorador') irA(donde);
    else if (esCarpeta(o) && cuales(o)) visores[o.tipo](o, el.querySelector('.dentro'));
  }
}
function listar(c, lista, alAbrir) {
  const ventana = c.closest('.v');
  ventana.querySelector('.cuenta').textContent = lista.length === 1 ? '1 elemento' : `${lista.length} elementos`;
  ventana.querySelectorAll('[data-vista]').forEach(b => {
    b.className = `chico ${b.dataset.vista === vista ? 'hundido' : 'alto'}`;
    b.setAttribute('aria-pressed', b.dataset.vista === vista);
  });
  c.classList.toggle('detalle', vista === 'detalle');
  if (vista === 'iconos') return c.replaceChildren(crear('div', { className: 'rejilla' }, ...lista.map(o => icono(o, alAbrir))));
  const [cual, sentido] = orden, columnas = COLUMNAS.filter(([n]) => n !== 'Fecha' || lista.some(o => o.fecha));
  if (COLUMNAS[cual]) {
    const valor = COLUMNAS[cual][1];
    // Como en Windows, las carpetas van siempre juntas.
    lista = [...lista].sort((a, b) => esCarpeta(b) - esCarpeta(a) || sentido * valor(a).localeCompare(valor(b), 'es', { numeric: true }));
  }
  const titulos = crear('div', { className: 'titulos' }, ...columnas.map(([nombre], i) => crear('button', { className: 'alto', textContent: nombre, title: `Ordenar por ${nombre.toLowerCase()}`,
    onclick: () => { orden = [i, orden[0] === i ? -orden[1] : 1]; repintarCarpetas(); } })));
  c.replaceChildren(titulos, ...lista.map(o => {
    const b = elemento(o, 'renglon', dibujoDe(o, chico), alAbrir);
    b.append(...columnas.map(([, valor]) => crear('span', { textContent: valor(o) })));
    return b;
  }));
  c.style.setProperty('--columnas', columnas.length > 3 ? '1fr 6rem 7rem 7rem' : '1fr 6rem 7rem');
}

/* ---------- Explorador: el árbol a la izquierda, lo de adentro a la derecha ---------- */
let donde = ESCRITORIO.id, irA = () => {};
const desplegadas = new Set([ESCRITORIO.id]);
const madre = id => id === ESCRITORIO.id ? null : lugar(id).carpeta || ESCRITORIO.id;
function explorar(id) { donde = id; desplegadas.add(id); abrir('explorador'); irA(id); }
const subcarpetas = id => adentro(id).filter(o => esCarpeta(o) && !(id === 'merma' && o.carpeta !== 'merma'));
function rama(id) {
  const o = lugar(id), hijas = subcarpetas(id), abierta = desplegadas.has(id);
  const nombre = crear('button', { className: `nodo${id === donde ? ' aqui' : ''}`, innerHTML: chico(o.icono || o.tipo), onclick: () => irA(id) });
  nombre.append(crear('span', { textContent: o.nombre }));
  if (id === donde) nombre.setAttribute('aria-current', 'true');
  const li = crear('li', {}, nombre);
  if (hijas.length && id !== ESCRITORIO.id) {
    const mas = crear('button', { className: 'mas', textContent: abierta ? '-' : '+', onclick: () => { abierta ? desplegadas.delete(id) : desplegadas.add(id); irA(donde); } });
    mas.setAttribute('aria-label', `${abierta ? 'Cerrar' : 'Desplegar'} ${o.nombre}`);
    mas.setAttribute('aria-expanded', abierta);
    li.prepend(mas);
  }
  if (hijas.length && abierta) li.append(crear('ul', {}, ...hijas.map(h => rama(h.id))));
  return li;
}
const parrafo = textContent => crear('p', { textContent });
// Una perilla de -135° a 135° para un ajuste de DM (fondo.js). Se arrastra hacia arriba o la derecha para subir, y al revés para bajar.
function perilla(cual, alCambiar = () => {}) {
  const tope = TOPES[cual], p = crear('div', { className: 'perilla', tabIndex: 0, title: 'Arrastra para cambiar. Doble clic: como al principio.' });
  p.innerHTML = '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="25"/><g><path class="marca" d="M29.5 1.5h5v4h-5z"/><path d="M32 32V13"/></g></svg>';
  p.setAttribute('role', 'slider');
  p.setAttribute('aria-label', cual);
  p.setAttribute('aria-valuemin', -tope);
  p.setAttribute('aria-valuemax', tope);
  const girar = n => {
    p.querySelector('g').style.transform = `rotate(${n / tope * 135}deg)`;
    p.setAttribute('aria-valuenow', n);
  };
  const poner = n => {
    const antes = DM[cual];
    ajustar(cual, n);
    girar(DM[cual]);
    if (DM[cual] !== antes) alCambiar();
  };
  p.onpointerdown = e => {
    if (e.button) return;
    p.setPointerCapture(e.pointerId);
    const x = e.clientX, y = e.clientY, base = DM[cual], paso = 72 * U / tope;   // 144 píxeles de punta a punta
    p.onpointermove = m => poner(base + (m.clientX - x + y - m.clientY) / paso);
  };
  p.onlostpointercapture = () => { p.onpointermove = null; };
  p.ondblclick = () => poner(0);
  p.onkeydown = e => {
    const paso = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key];
    const n = paso ? DM[cual] + paso : { Home: -tope, End: tope }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    poner(n);
  };
  p.addEventListener('wheel', e => { e.preventDefault(); poner(DM[cual] - Math.sign(e.deltaY)); }, { passive: false });
  girar(DM[cual]);
  return Object.assign(crear('div', {}, p, parrafo(cual)), { girar });
}
const visores = {
  merma(o, c) {
    listar(c, adentro('merma'));
    if (merma.length) c.append(crear('div', { className: 'fila' }, boton('Vaciar', () => { merma.length = 0; repintarMerma(); })));
  },
  explorador(o, c) {
    const v = c.parentNode, arbol = crear('ul', { className: 'arbol' }), camino = crear('div', { className: 'ruta' });
    const subir = botonChico('Subir', signo('M4 0h1v1h1v1h1v1h1v1H5v5H4V4H1V3h1V2h1V1h1z'), () => { if (madre(donde)) irA(madre(donde)); }, true);
    v.classList.add('explorador');
    const titulo = crear('div', { className: 'cartel' }), derecha = crear('div', { className: 'panel-lista' }, titulo);
    c.replaceWith(crear('div', { className: 'mandos' }, camino, subir, ...botonesDeVista()),
      crear('div', { className: 'paneles' }, crear('div', { className: 'panel-arbol' }, crear('div', { className: 'cartel', textContent: 'Todas las carpetas' }), arbol), derecha));
    derecha.append(c);
    v.append(crear('footer', {}, crear('div'), crear('div', { className: 'cuenta' })));
    irA = id => {
      const cambia = id !== donde, l = lugar(id);
      donde = id;
      for (let m = madre(id); m; m = madre(m)) desplegadas.add(m);
      const alto = arbol.scrollTop;
      arbol.replaceChildren(rama(ESCRITORIO.id));
      arbol.scrollTop = alto;
      if (cambia) {   // que la carpeta elegida quede a la vista en el árbol
        const n = arbol.querySelector('.aqui').getBoundingClientRect(), a = arbol.getBoundingClientRect();
        arbol.scrollTop += Math.max(0, n.bottom - a.bottom + 5 * U) || Math.min(0, n.top - a.top - 5 * U);
      }
      subir.disabled = !madre(id);
      camino.textContent = id === ESCRITORIO.id ? '/c/' : ruta(l);
      titulo.textContent = `Contenido de ${l.nombre}`;
      o.nombre = `Explorando - ${l.nombre}`;
      v.querySelector('h2').textContent = o.nombre;
      if (abiertas.has(o.id)) pintarBarra([...abiertas.values()].find(x => x.el.classList.contains('frente'))?.obra.id);
      // Las carpetas se abren acá mismo; lo demás, en su ventana.
      listar(c, adentro(id), x => esCarpeta(lugar(x)) ? irA(x) : abrir(x));
      if (cambia) c.scrollTop = 0;
    };
    irA(donde);
    return () => { irA = () => {}; };
  },
  texto(o, c) { c.replaceChildren(parrafo(o.texto || ''), ...(o.archivo ? [crear('div', { className: 'fila' }, descargar(o))] : [])); },
  arte(o, c) {
    // Cada dibujo se achica o agranda hasta ocupar el ancho de la ventana, con un tope para el título.
    c.classList.add('negro');
    const dibujos = o.arte.map(t => crear('pre', { textContent: t }));
    c.replaceChildren(...dibujos);
    if (o.sombra) c.onclick = e => {
      const p = e.target.closest('pre');
      if (!p) return;
      const lineas = o.arte[dibujos.indexOf(p)].split('\n'), r = p.getBoundingClientRect();
      const linea = Math.floor((e.clientY - r.top) / r.height * lineas.length), columna = Math.floor((e.clientX - r.left) / r.width * lineas[0].length);
      const entre = (n, [a, b]) => n >= a && n <= b;
      // Lo oscuro son los espacios y los puntos.
      if (entre(linea, o.sombra.lineas) && entre(columna, o.sombra.columnas) && ' .'.includes(lineas[linea][columna])) abrir(o.sombra.abre);
    };
    const medir = () => dibujos.forEach(p => {
      p.style.fontSize = '10px';
      const w = p.scrollWidth;
      p.style.fontSize = `${Math.min(11 * U, 10 * c.clientWidth / w * .94)}px`;
    });
    const ojo = new ResizeObserver(medir);
    ojo.observe(c);
    return () => ojo.disconnect();
  },
  clave(o, c) {
    // Solo el espacio para escribir. Se prueba con Enter; si no es la palabra, todo vuelve a arrancar.
    const campo = crear('input', { type: 'text', className: 'campo', autocomplete: 'off', spellcheck: false, enterKeyHint: 'go' });
    campo.setAttribute('autocapitalize', 'off');
    campo.setAttribute('aria-label', 'Palabra');
    campo.onkeydown = e => {
      const palabra = campo.value.trim().toLowerCase();
      if (e.key !== 'Enter' || !palabra) return;
      e.preventDefault();
      e.stopPropagation();   // que esta misma tecla no saltee el arranque
      if (palabra !== o.clave.toLowerCase()) return reiniciar();
      cerrar(o.id);
      abrir(o.abre);
    };
    c.classList.add('gris', 'clave');
    c.replaceChildren(campo);
  },
  carpeta(o, c) { listar(c, adentro(o.id)); },
  buscaminas(o, c) { return buscaminas(c, () => abrir('ayuda-buscaminas'), () => festejar(abiertas.get(o.id).el, reiniciar)); },
  dm(o, c) {
    const azar = boton('Aleatorio', () => prender(!DM.azar));
    const prender = si => {
      ajustar('azar', si ? 1 : 0);
      azar.className = `boton ${DM.azar ? 'hundido' : 'alto'}`;
      azar.setAttribute('aria-pressed', !!DM.azar);
      pitch.girar(DM.pitch);
    };
    azar.title = 'Un pitch distinto en cada golpe';
    // Al tocar la perilla de pitch se apaga el aleatorio: vale lo que se elige.
    const pitch = perilla('pitch', () => { if (DM.azar) prender(false); sonarGolpe(DM.pitch); });
    c.classList.add('justa', 'dm');
    c.replaceChildren(crear('div', { className: 'perillas' }, pitch, perilla('velocidad')), azar);
    prender(DM.azar);
    DM.alGolpear = n => { if (DM.azar) pitch.girar(n); };
    return () => { DM.alGolpear = () => {}; };
  },
  comunidad(o, c) {
    if (sesion.real) return ventanaDeCuenta({ crear, boton, parrafo, entrar: () => pasar(COMUNIDAD) })(o, c);   // cuenta.js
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
  reproductor(o, c) {
    const v = c.parentNode, a = crear('audio', { preload: 'metadata', muted: sonido.apagado });
    const tapa = crear('img', { alt: '' }), nombre = parrafo(''), disco = parrafo(''), tiempo = crear('span', { className: 'tiempo' });
    const barra = crear('input', { type: 'range', min: 0, max: 1000, value: 0 });
    barra.setAttribute('aria-label', 'Avance');
    const PLAY = 'M2 0h1v1h1v1h1v1h1v1h1v1H6v1H5v1H4v1H3v1H2z', PAUSA = 'M1 0h2v9H1zM6 0h2v9H6z';
    const reloj = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const mandar = (nombre, d, onclick) => botonChico(nombre, signo(d), onclick);
    const hermanas = () => contenido.filter(x => x.tipo === 'cancion' && x.carpeta === obra(tema).carpeta);
    const ir = d => { const l = hermanas(), s = l[l.indexOf(obra(tema)) + d]; if (s) ponerTema(s.id); };
    const atras = mandar('Anterior', 'M0 0h2v9H0zM7 0h1v9H7V8H6V7H5V6H4V5H3V4h1V3h1V2h1V1h1z', () => ir(-1));
    const tocar = mandar('Tocar', PLAY, () => a.paused ? a.play().catch(() => {}) : a.pause());
    const adelante = mandar('Siguiente', 'M7 0h2v9H7zM1 0h1v1h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2v1H1z', () => ir(1));
    const bajar = crear('span');
    let moviendo = false;
    const pintar = () => {
      tocar.innerHTML = signo(a.paused ? PLAY : PAUSA);
      tocar.title = a.paused ? 'Tocar' : 'Pausa';
      tocar.setAttribute('aria-label', tocar.title);
      tiempo.textContent = `${reloj(a.currentTime)} / ${a.duration ? reloj(a.duration) : '-:--'}`;
      if (!moviendo) barra.value = a.duration ? a.currentTime / a.duration * 1000 : 0;
    };
    ['play', 'pause', 'timeupdate', 'loadedmetadata', 'emptied'].forEach(e => a.addEventListener(e, pintar));
    a.onended = () => ir(1);
    a.onerror = () => { tiempo.textContent = 'No se pudo cargar'; };
    barra.oninput = () => { moviendo = true; if (a.duration) tiempo.textContent = `${reloj(barra.value / 1000 * a.duration)} / ${reloj(a.duration)}`; };
    barra.onchange = () => { moviendo = false; if (a.duration) a.currentTime = barra.value / 1000 * a.duration; };
    c.classList.add('gris', 'reproductor');
    c.replaceChildren(tapa, crear('div', { className: 'datos' }, nombre, disco, barra, tiempo), crear('div', { className: 'mandos' }, atras, tocar, adelante, bajar), a);
    ponerTema = id => {
      tema = id;
      const x = obra(id), l = hermanas(), foto = contenido.find(y => y.tipo === 'foto' && y.carpeta === x.carpeta);
      tapa.hidden = !foto;
      if (foto) tapa.src = foto.liviana || foto.archivo;
      nombre.textContent = x.nombre;
      disco.textContent = x.carpeta ? obra(x.carpeta).nombre : '';
      atras.disabled = l[0] === x;
      adelante.disabled = l.at(-1) === x;
      bajar.replaceChildren(descargar(x));
      a.src = x.archivo;
      pintar();
      a.play().catch(() => {});
    };
    return () => { a.pause(); a.removeAttribute('src'); ponerTema = () => {}; };
  },
  video(o, c) {
    const v = crear('video', { src: o.archivo, controls: true, playsInline: true, preload: 'metadata', muted: sonido.apagado });
    c.replaceChildren(v, crear('div', { className: 'fila' }, descargar(o)));
    return () => v.pause();
  },
  foto(o, c) {
    const grupo = contenido.filter(x => x.tipo === 'foto' && x.carpeta === o.carpeta);
    let i = grupo.indexOf(o);
    const pinta = () => {
      const ir = d => () => { i = (i + d + grupo.length) % grupo.length; pinta(); }, varias = grupo.length > 1;
      c.replaceChildren(crear('img', { src: grupo[i].liviana || grupo[i].archivo, alt: grupo[i].nombre }),
        crear('div', { className: 'fila' }, ...(varias ? [boton('Anterior', ir(-1))] : []), parrafo(grupo[i].nombre), descargar(grupo[i]), ...(varias ? [boton('Siguiente', ir(1))] : [])));
    };
    pinta();
  }
};
// Un botón que guarda el archivo original en el dispositivo de quien visita.
const descargar = o => crear('a', { className: 'boton alto', href: o.archivo, download: o.original || '', textContent: 'Descargar', title: `Descargar ${o.nombre}${o.peso ? ` (${o.peso})` : ''}` });
let tema = null, ponerTema = () => {};
function reproducir(id) { tema = id; abrir('reproductor'); ponerTema(id); }

// Las ventanas del foro están en foro.js. repintar cambia el dibujo de un icono del escritorio y de su ventana.
const salir = () => { sesion.cambiar(false); pasar(CONTENIDO); };
const contar = (c, n) => { c.closest('.v').querySelector('.cuenta').textContent = n === 1 ? '1 elemento' : `${n} elementos`; };
const foroAbierto = foro({ salir, crear, boton, signo, parrafo, contar, abrir, cerrar, repintar(id) {
  const o = obra(id), v = abiertas.get(id);
  o.icono = foroAbierto.miCara();
  enGrilla.get(id)?.querySelector('img').replaceWith(crear('div', { innerHTML: grande(o.icono) }).firstChild);
  v?.el.querySelector('header>img').replaceWith(crear('div', { innerHTML: chico(o.icono) }).firstChild);
  if (v) pintarBarra(id);
} });
Object.assign(visores, foroAbierto.visores);

/* ---------- Escritorio, menú y barra ---------- */
function limpiarEscritorio() {
  cerrarMenu();
  foroAbierto.irse();
  [...abiertas.keys()].forEach(id => { if (abiertas.has(id)) cerrar(id); });
  merma.length = 0;
}
function reiniciar() {
  limpiarEscritorio();
  if (contenido === COMUNIDAD) foroAbierto.entrar();
  arrancar();
}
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
  $('#fondo').hidden = contenido === COMUNIDAD;   // en Comunidad no hay logo rebotando ni papelera
  enEscritorio = [...(contenido === COMUNIDAD ? [] : SISTEMA), ...contenido.filter(o => !o.carpeta)];
  $('#menu').replaceChildren(...enEscritorio.map(o => opcion(o.icono || o.tipo, o.nombre, () => abrir(o.id))),
    crear('hr'), ...(contenido === COMUNIDAD ? [] : [opcion('explorador', 'Explorador', () => explorar(ESCRITORIO.id)), opcion('pitch', 'DM', () => abrir('dm')), opcion('configuracion', 'Configuración', () => abrir('configuracion'))]),
    opcion('reiniciar', 'Reiniciar', reiniciar), ...(contenido === COMUNIDAD ? [opcion('comunidad', 'Cerrar sesión', salir)] : []));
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
  if (destino === COMUNIDAD) foroAbierto.entrar();
  romper(caja, quieto);
  setTimeout(() => { caja.hidden = true; }, T_ROTURA);
}
addEventListener('resize', () => ordenar());
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.icono,.renglon')) desmarcar();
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
// Quien llega desde el link del mail va directo a confirmar, sin la BIOS.
if (servicio.llave) { $('#arranque').hidden = true; abrir('comunidad'); } else arrancar();
}
