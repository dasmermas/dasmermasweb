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
const U = parseFloat(getComputedStyle(document.documentElement).fontSize) / 10;   // tamaño de un píxel del diseño
const BARRA = 30 * U;
const SISTEMA = [
  { id: 'equipo', tipo: 'equipo', nombre: 'Tu equipo' },
  { id: 'merma', tipo: 'merma', nombre: 'Merma' }
];
const obra = id => SISTEMA.find(o => o.id === id) || CONTENIDO.find(o => o.id === id);

// Ancho par y sin medios píxeles, para que la letra pixelada no salga borrosa.
function nitido(t) {
  t.style.cssText = '';
  const r = t.getBoundingClientRect();
  if (!r.width || r.height > 20 * U) return;
  t.style.cssText = `width:${Math.ceil(r.width / 2) * 2}px;text-align:left`;
}
document.fonts.ready.then(() => document.querySelectorAll('.icono span').forEach(nitido));
function icono(o) {
  const b = crear(o.url ? 'a' : 'button', { className: 'icono', innerHTML: grande(o.tipo), title: o.nombre });
  b.append(crear('span', { textContent: o.nombre }));
  if (o.url) {
    // Un enlace abre su página en otra pestaña con un solo clic; el segundo de un doble clic no cuenta.
    Object.assign(b, { href: o.url, target: '_blank', rel: 'noopener', draggable: false, onclick: e => { if (e.detail > 1) e.preventDefault(); } });
    requestAnimationFrame(() => nitido(b.lastChild));
    return b;
  }
  // Con ratón: un clic marca y dos abren. Con el dedo o el teclado se abre directo.
  b.onclick = e => {
    if (e.detail === 0 || e.pointerType === 'touch') return abrir(o.id);
    document.querySelectorAll('.icono.sel').forEach(i => i.classList.remove('sel'));
    b.classList.add('sel');
  };
  b.ondblclick = () => abrir(o.id);
  requestAnimationFrame(() => nitido(b.lastChild));
  return b;
}

// Mueve algo con el dedo o el ratón. Un toque sin arrastrar sigue siendo un clic.
function arrastrar(asa, inicio, mover) {
  asa.addEventListener('pointerdown', e => {
    if (e.button || (e.target.closest('button') && e.target.closest('button') !== asa)) return;
    const x = e.clientX, y = e.clientY, base = inicio();
    let movido = false;
    const seguir = m => {
      if (m.pointerId !== e.pointerId) return;
      if (!movido && Math.hypot(m.clientX - x, m.clientY - y) < 6) return;
      if (!movido) { movido = true; asa.setPointerCapture(e.pointerId); }
      mover(base.x + m.clientX - x, base.y + m.clientY - y);
    };
    const soltar = m => {
      if (m.pointerId !== e.pointerId) return;
      window.removeEventListener('pointermove', seguir);
      window.removeEventListener('pointerup', soltar);
      window.removeEventListener('pointercancel', soltar);
      if (!movido) return;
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
    const b = crear('button', { className: activa ? 'hundido' : 'alto', innerHTML: chico(o.tipo), title: o.nombre,
      onclick: () => { if (activa) return minimizar(o.id); alFrente(o.id); el.focus({ preventScroll: true }); } });
    b.append(crear('span', { textContent: o.nombre }));
    return b;
  }));
}

const signo = d => `<svg viewBox="0 0 9 9" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
function abrir(id) {
  const o = obra(id);
  if (!o) return;
  cerrarMenu();
  if (abiertas.has(id)) { alFrente(id); abiertas.get(id).el.focus({ preventScroll: true }); return; }
  const mando = (nombre, d, onclick) => {
    const b = crear('button', { className: 'alto', innerHTML: signo(d), title: nombre, onclick });
    b.setAttribute('aria-label', nombre);
    return b;
  };
  const el = crear('section', { className: 'v alto', tabIndex: -1 }), dentro = crear('div', { className: 'dentro' });
  const cab = crear('header', { innerHTML: chico(o.tipo) });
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
    el.append(crear('div', { className: 'ruta', textContent: `/c/${o.nombre}/` }), dentro, crear('footer', {}, crear('div'), crear('div', { className: 'cuenta' })));
  } else el.append(dentro);
  $('#ventanas').append(el);
  const n = abiertas.size, W = innerWidth, H = innerHeight - BARRA;
  const [ancho, alto] = { equipo: [320, 210], texto: [360, 190], arte: [560, 560], cancion: [320, 130] }[o.tipo] || [450, 395];
  const w = Math.min(ancho * U, W - 8), h = Math.min(alto * U, H - 8);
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
  if (!SISTEMA.includes(v.obra)) {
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
  equipo(o, c) {
    const dl = crear('dl');
    for (const [k, v] of disp.datos) dl.append(crear('dt', { textContent: k }), crear('dd', { textContent: v }));
    c.replaceChildren(parrafo(`Estás entrando desde ${disp.equipo}.`), dl);
  },
  merma(o, c) {
    contar(c, merma.length);
    c.replaceChildren(rejilla(merma.map(obra)));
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
    const l = CONTENIDO.filter(x => x.carpeta === o.id);
    contar(c, l.length);
    c.replaceChildren(rejilla(l));
  },
  cancion(o, c) {
    const a = crear('audio', { src: o.archivo, controls: true, preload: 'metadata' });
    c.replaceChildren(parrafo(o.nombre), a);
    return () => a.pause();
  },
  video(o, c) {
    const v = crear('video', { src: o.archivo, controls: true, playsInline: true, preload: 'metadata' });
    c.replaceChildren(v);
    return () => v.pause();
  },
  foto(o, c) {
    const grupo = CONTENIDO.filter(x => x.tipo === 'foto' && x.carpeta === o.carpeta);
    let i = grupo.indexOf(o);
    const pinta = () => {
      const ir = d => () => { i = (i + d + grupo.length) % grupo.length; pinta(); };
      c.replaceChildren(crear('img', { src: grupo[i].archivo, alt: grupo[i].nombre }));
      if (grupo.length > 1) c.append(crear('div', { className: 'fila' }, boton('Anterior', ir(-1)), parrafo(grupo[i].nombre), boton('Siguiente', ir(1))));
    };
    pinta();
  }
};

/* ---------- Escritorio, menú y barra ---------- */
function cerrarMenu() {
  $('#menu').hidden = true;
  $('#inicio').className = 'alto';
  $('#inicio').setAttribute('aria-expanded', 'false');
}
$('#inicio').innerHTML = chico('logo') + 'Inicio';
$('#inicio').onclick = () => {
  if (!$('#menu').hidden) return cerrarMenu();
  $('#menu').hidden = false;
  $('#inicio').className = 'hundido';
  $('#inicio').setAttribute('aria-expanded', 'true');
};
const enEscritorio = [...SISTEMA, ...CONTENIDO.filter(o => !o.carpeta)];
const opcion = (dibujo, texto, onclick) => { const b = crear('button', { innerHTML: chico(dibujo), onclick }); b.append(texto); return b; };
$('#menu').append(...enEscritorio.map(o => opcion(o.tipo, o.nombre, () => abrir(o.id))),
  crear('hr'), opcion('reiniciar', 'Reiniciar', () => { cerrarMenu(); [...abiertas.keys()].forEach(cerrar); merma.length = 0; arrancar(); }));
for (const o of enEscritorio) {
  const b = icono(o);
  let dx = 0, dy = 0;
  arrastrar(b, () => ({ x: dx, y: dy }), (x, y) => { dx = x; dy = y; b.style.transform = `translate(${x}px,${y}px)`; });
  $('#iconos').append(b);
}
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('.icono')) document.querySelectorAll('.icono.sel').forEach(i => i.classList.remove('sel'));
  if (!e.target.closest('#menu,#inicio')) cerrarMenu();
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !$('#arranque').hidden) return;
  if (!$('#menu').hidden) return cerrarMenu();
  const v = [...abiertas.values()].find(v => v.el.classList.contains('frente'));
  if (v) cerrar(v.obra.id);
});
const hora = () => { $('#hora').textContent = new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }); };
hora(); setInterval(hora, 5000);

/* ---------- Arranque: dura DURACION milisegundos y se puede saltar ---------- */
const DURACION = 2600;
function arrancar() {
  const caja = $('#arranque'), pre = $('#lineas');
  $('#logo').innerHTML = chico('logo');
  caja.classList.remove('logo');
  pre.replaceChildren();
  caja.hidden = false;
  const lineas = [['Estás entrando desde ', crear('b', { textContent: ` ${disp.equipo} ` })], '',
    ...disp.datos.map(([k, v]) => `${k}: ${v}`), '', 'Iniciando Das Mermas...'];
  const relojes = lineas.map((l, i) => setTimeout(() => pre.append(...[l].flat(), '\n'), i * 70));
  // Primero el texto y al final el logo solo, en el centro.
  relojes.push(setTimeout(() => caja.classList.add('logo'), DURACION - 700));
  const entrar = () => {
    relojes.forEach(clearTimeout);
    caja.hidden = true;
    caja.onclick = null;
    document.removeEventListener('keydown', entrar);
  };
  relojes.push(setTimeout(entrar, DURACION));
  caja.onclick = entrar;
  document.addEventListener('keydown', entrar);
}
arrancar();
}
