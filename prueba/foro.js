// EL FORO DE COMUNIDAD: Portal, Publicar, Usuarios, los perfiles y la Base de datos.
//
// Acá están solo las ventanas. De dónde salen los usuarios y los posteos, y dónde se guarda lo que se publica, está en datos.js.
// Sin cuentas de verdad es una MUESTRA: lo que se publica vive en esta pestaña y se borra al recargar.

const POR_PAGINA = 10;          // posteos por página en Portal
const EN_COLA = 25;             // audios que se ponen en cola de una vez
const LETRAS_POSTEO = 140;      // letras como máximo en la descripción
const LETRAS_TEXTO = 50000;     // letras como máximo en un texto (.txt)
const PESO_MAXIMO = 50;         // megas por archivo
const ALIAS_MAXIMOS = 5;        // por mail
const TIPOS = { audio: 'Audios', imagen: 'Imágenes', texto: 'Textos', link: 'Links' };
const CARAS = ['sapo', 'arana', 'pez', 'ostra', 'estrella', 'fogata', 'molecula', 'tostadora', 'discos', 'valija', 'buscaminas', 'ventana'];
// Solo formatos que andan en cualquier celular y computadora. Los grabadores de iPhone, Samsung y Pixel guardan en m4a.
const AUDIO = /\.(mp3|m4a|mp4|aac|wav|flac)$/i, IMAGEN = /\.(jpe?g|png|gif|webp)$/i, TEXTO = /\.txt$/i;
// Sin «image/*»: así el iPhone convierte solo sus fotos HEIC a JPG al elegirlas.
const ACEPTA = '.mp3,.m4a,.mp4,.aac,.wav,.flac,audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/flac,.jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp,.txt,text/plain';

// Lo que dice un .txt. Los viejos de Windows no vienen en UTF-8. Devuelve null si no es texto.
async function leerTexto(f) {
  const b = new Uint8Array(await f.arrayBuffer());
  const leer = (modo, fatal) => new TextDecoder(modo, { fatal }).decode(b);
  let t;
  if (b[0] === 255 && b[1] === 254) t = leer('utf-16le');
  else if (b[0] === 254 && b[1] === 255) t = leer('utf-16be');
  else try { t = leer('utf-8', true); } catch { t = leer('windows-1252'); }
  return t.includes('\0') ? null : t.replace(/\r\n?/g, '\n');
}

// Devuelve por qué no sirve un archivo, o '' si está bien.
async function problema(f, tipo) {
  if (!tipo) return /\.(ogg|opus|amr|3gp|qta|caf|aiff?|wma)$/i.test(f.name) ? 'Ese formato no suena en todos los celulares. Usa m4a, mp3, wav o flac.'
    : /\.(heic|heif|tiff?|avif|bmp|svg)$/i.test(f.name) ? 'Esa imagen no se ve en todos los celulares. Usa jpg, png, gif o webp.'
    : 'Usa un audio (m4a, mp3, wav, flac), una imagen (jpg, png, gif, webp) o un texto (txt).';
  if (f.size > PESO_MAXIMO * 1048576) return `Ese archivo pesa más de ${PESO_MAXIMO} MB.`;
  if (tipo === 'audio' && /\.(m4a|mp4)$/i.test(f.name)) {
    // Un m4a puede traer varias cosas adentro. Después de cada «stsd», a 12 letras, dice cuál.
    const b = new Uint8Array(await f.arrayBuffer()), dentro = [];
    for (let i = b.indexOf(115); i >= 0; i = b.indexOf(115, i + 1))
      if (b[i + 1] === 116 && b[i + 2] === 115 && b[i + 3] === 100) dentro.push(String.fromCharCode(...b.subarray(i + 16, i + 20)));
    if (dentro.some(d => /^(avc|hvc|hev|vp0|av01|mp4v)/.test(d))) return 'Eso es un video. Por ahora solo se pueden subir audios, imágenes, textos y links.';
    if (dentro.includes('alac')) return 'Esa grabación está en calidad «Sin pérdida» y no suena en todos los celulares. En el iPhone: Ajustes, Notas de Voz, Calidad del audio, Comprimido.';
    if (!dentro.includes('mp4a')) return 'No se reconoce el audio de ese archivo. Prueba con m4a, mp3, wav o flac.';
  }
  return '';
}

function foro({ salir, crear, boton, signo, parrafo, contar, abrir, cerrar, repintar }) {
  const usuario = id => USUARIOS.find(u => u.id === id);
  let actual = 'yo';            // el alias que está usando la persona que entró
  const yo = () => usuario(actual), misAlias = () => USUARIOS.filter(u => u.cuenta === yo().cuenta);
  const ventanaDe = u => u.id === actual ? 'mi-perfil' : 'perfil-' + u.id;
  function usar(id) {
    actual = id;
    sesion.alias = yo().alias;
    try { if (sesion.real) localStorage.setItem('mermas-alias', id); } catch {}
    repintar('mi-perfil');
    avisar();
  }
  if (sesion.real) sesion.alEntrar = async () => {     // antes de abrir el escritorio
    const mios = await datos.cargar();
    let antes = '';
    try { antes = localStorage.getItem('mermas-alias'); } catch {}
    actual = mios.includes(antes) ? antes : mios[0];
    sesion.alias = yo().alias;
    COMUNIDAD.find(o => o.id === 'mi-perfil').icono = yo().cara;
  };
  const simple = t => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');   // sin tildes ni mayúsculas
  const deUsuario = id => POSTEOS.filter(p => p.de === id);
  const vistas = new Set();     // lo que hay que volver a pintar cuando algo cambia
  const avisar = () => vistas.forEach(f => f());
  const cuantos = n => n === 1 ? '1 posteo' : `${n} posteos`;

  function cuando(fecha) {
    const min = Math.floor((Date.now() - fecha) / 60000);
    if (min < 1) return 'recién';
    if (min < 60) return `hace ${min} min`;
    if (min < 1440) return `hace ${Math.floor(min / 60)} h`;
    if (min < 2880) return 'ayer';
    return new Date(fecha).toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }
  const cara = (u, grandota) => crear('span', { className: 'cara-foro', innerHTML: (grandota ? grande : chico)(u.cara) });
  function firma(u) {
    const b = crear('button', { className: 'alias', title: `Ver el perfil de ${u.alias}`, onclick: () => abrir(ventanaDe(u)) }, cara(u), u.alias);
    return b;
  }

  /* ---------- Los protagonistas: audio, imagen, texto y link ---------- */
  const reloj = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  async function picos(p) {     // la forma de la onda, en 120 columnas
    if (p.picos) return p.picos;
    const datos = await ENMEMORIA.get(p.url).arrayBuffer();
    const sonidos = await new OfflineAudioContext(1, 1, 22050).decodeAudioData(datos), onda = sonidos.getChannelData(0);
    p.duracion = sonidos.duration;
    const paso = onda.length / 120, l = [];
    for (let i = 0; i < 120; i++) {
      let m = 0;
      const hasta = Math.floor((i + 1) * paso), salto = Math.max(1, Math.floor(paso / 400));
      for (let k = Math.floor(i * paso); k < hasta; k += salto) m = Math.max(m, Math.abs(onda[k]));
      l.push(m);
    }
    const tope = Math.max(...l, .01);
    return p.picos = l.map(v => v / tope);
  }
  /* Todo suena por un solo reproductor, que vive fuera de las ventanas: cerrarlas o cambiar de una a otra no lo corta.
     Las tarjetas de audio son mandos de ese reproductor. Nada se descarga hasta que alguien toca. */
  const audio = crear('audio', { preload: 'none' });
  let cola = [], puesto = -1;   // los posteos por escuchar y cuál suena
  const suena = () => cola[puesto];
  const mismo = (a, b) => !!a && !!b && (a === b || (!!a.id && a.id === b.id) || (!!a.url && a.url === b.url));   // un archivo sin publicar todavía no tiene id
  const PLAY = 'M2 0h1v1h1v1h1v1h1v1h1v1H6v1H5v1H4v1H3v1H2z', PAUSA = 'M1 0h2v9H1zM6 0h2v9H6z';
  let pintarReproductor = () => {};
  const mostrar = () => abrir('com-reproductor');

  function poner(i) {
    if (!cola[i]) return;
    puesto = i;
    audio.muted = sonido.apagado;
    const p = suena(), sonar = () => {
      if (suena() !== p) return;
      audio.src = p.url;
      audio.play().catch(() => {});   // si el formato falla, lo dice onerror
    };
    if (datos.alDia(p)) sonar();
    else { audio.pause(); datos.url(p).then(sonar, e => noticias.decir(e.message)); }
    refrescar();
  }
  function escuchar(l, desde = 0) { cola = [...l]; poner(desde); mostrar(); }
  // Tocar un audio suelto lo suma detrás del que suena, sin perder el resto de la cola.
  function tocarUno(p) {
    let i = cola.findIndex(q => mismo(q, p));
    if (i < 0) cola.splice(i = puesto + 1, 0, p);
    poner(i);
    mostrar();
  }
  function encolar(p) {
    if (!suena()) return tocarUno(p);
    cola.push(p);
    refrescar();
  }
  function alternar() { audio.paused ? audio.play().catch(() => {}) : audio.pause(); }
  function callar() {
    cola = []; puesto = -1;
    audio.pause();
    audio.removeAttribute('src');
    refrescar();
  }
  function sacar(p) {           // un posteo que se borró, un archivo que se descartó o una pista que se quitó de la cola
    const i = cola.findIndex(q => mismo(q, p));
    if (i < 0) return;
    const sonaba = i === puesto;
    cola = cola.filter((_, k) => k !== i);
    if (i < puesto) puesto--;
    if (!sonaba) return refrescar();
    cola[puesto] ? poner(puesto) : callar();
  }
  function refrescar() {
    document.querySelectorAll('.audio-foro').forEach(t => t.pintar());
    pintarReproductor();
  }
  ['play', 'pause', 'timeupdate', 'loadedmetadata'].forEach(ev => audio.addEventListener(ev, refrescar));
  audio.onended = () => cola[puesto + 1] ? poner(puesto + 1) : refrescar();
  audio.onerror = () => {
    if (!suena()) return;
    const p = suena();
    // La dirección pudo haber vencido: se pide otra, una sola vez.
    if (p.archivo && !p.reintento) { p.reintento = true; p.url = ''; return poner(puesto); }
    p.falla = true;
    refrescar();
    if (cola[puesto + 1]) poner(puesto + 1);
  };

  function onda(p) {              // un lienzo con la forma del audio; lo que ya sonó, en lima
    const lienzo = crear('canvas', { width: 480, height: 80 }), x = lienzo.getContext('2d');
    lienzo.pintar = va => {
      x.clearRect(0, 0, 480, 80);
      for (let i = 0; i < 120; i++) {
        const h = Math.max(2, Math.round((p.picos ? p.picos[i] : 0) * 36) * 2);
        x.fillStyle = i / 120 < va ? '#c3ff00' : '#808080';
        x.fillRect(i * 4, 40 - h / 2, 3, h);
      }
    };
    lienzo.pintar(0);
    picos(p).then(() => lienzo.pintar(0), () => {});
    return lienzo;
  }
  function verAudio(p) {
    const lienzo = onda(p), este = () => mismo(suena(), p), tiempo = crear('span');
    const oir = () => este() ? (alternar(), mostrar()) : tocarUno(p);
    const ver = crear('button', { className: 'onda', title: 'Abrir en el reproductor', onclick: () => este() ? mostrar() : tocarUno(p) }, lienzo);
    ver.setAttribute('aria-label', `Abrir ${p.nombre} en el reproductor`);
    datos.url(p).catch(() => {});       // que esté lista para cuando la toquen
    const tocar = boton('Tocar', oir), mas = boton('A la cola', () => encolar(p)), aviso = crear('p', { className: 'aviso' });
    const t = crear('div', { className: 'audio-foro' }, ...(p.titulo ? [] : [crear('b', { textContent: p.nombre })]), ver,
      crear('div', { className: 'mandos-foro' }, tocar, ...(p.id ? [mas] : []), tiempo), aviso);
    t.pintar = () => {
      lienzo.pintar(este() && audio.duration ? audio.currentTime / audio.duration : 0);
      tocar.textContent = este() && !audio.paused ? 'Pausa' : 'Tocar';
      tocar.disabled = ver.disabled = !!p.falla;
      mas.disabled = !!p.falla || cola.some(q => mismo(q, p));
      mas.textContent = mas.disabled && !p.falla ? 'En la cola' : 'A la cola';
      aviso.textContent = p.falla ? 'Tu navegador no puede tocar este formato.' : '';
      tiempo.textContent = reloj(p.duracion);
    };
    t.pintar();
    picos(p).then(() => t.pintar(), () => {});
    return t;
  }
  function foto(p, alt) {
    const img = crear('img', { alt, loading: 'lazy' });
    if (datos.alDia(p)) img.src = p.url;
    else datos.url(p).then(u => { img.src = u; }, () => img.onerror?.());
    return img;
  }
  function verImagen(p) {
    const img = foto(p, p.nombre);
    const b = crear('button', { className: 'imagen-foro', title: `Ver ${p.nombre} en grande`, onclick: () => abrir('imagen-' + p.id) }, img);
    img.onerror = () => b.replaceWith(crear('p', { className: 'aviso', textContent: `${p.nombre}: tu navegador no puede mostrar este formato.` }));
    return b;
  }
  function verLink(p) {
    const u = new URL(p.url), sitio = u.hostname.replace(/^www\./, '');
    const conocido = ['soundcloud', 'bandcamp', 'instagram', 'youtube', 'linkedin'].find(n => sitio === n + '.com' || sitio.endsWith('.' + n + '.com'));
    const a = crear('a', { className: 'link-foro', href: u.href, target: '_blank', rel: 'noopener noreferrer', innerHTML: conocido ? logo(conocido) : grande('enlace') });
    let resto = u.pathname + u.search;
    try { resto = decodeURIComponent(resto); } catch {}
    a.append(crear('span', {}, crear('b', { textContent: sitio }), crear('span', { textContent: resto === '/' ? '' : resto })));
    return a;
  }
  function verTexto(p) {          // el principio; entero se lee en su ventana
    return crear('button', { className: 'hoja-foro', title: `Leer ${p.nombre}`, onclick: () => abrir('texto-' + p.id) },
      crear('span', { className: 'principio', textContent: p.cuerpo.trim().slice(0, 700) }), crear('span', { className: 'leer', textContent: 'Leer entero' }));
  }
  const ver = { audio: verAudio, imagen: verImagen, texto: verTexto, link: verLink };
  const modo = { perfil: 'lista', base: 'lista' };   // cómo se ven los posteos en los perfiles y en la base de datos
  function botonesDeModo(donde, alCambiar) {
    const caja = crear('div', { className: 'filtros' }, ...[['lista', 'Lista'], ['cuadricula', 'Cuadrícula']].map(([m, texto]) => {
      const b = crear('button', { textContent: texto, onclick: () => { modo[donde] = m; alCambiar(); } });
      b.modo = m;
      return b;
    }));
    caja.marcar = () => [...caja.children].forEach(b => { b.className = b.modo === modo[donde] ? 'hundido' : 'alto'; b.setAttribute('aria-pressed', b.modo === modo[donde]); });
    return caja;
  }
  function ficha(p) {             // un cuadrado de la cuadrícula
    const u = p.tipo === 'link' && new URL(p.url).hostname.replace(/^www\./, '');
    const dentro = p.tipo === 'imagen' ? foto(p, '') : p.tipo === 'audio' ? onda(p)
      : p.tipo === 'texto' ? crear('span', { textContent: p.cuerpo.trim().slice(0, 200) })
      : crear('span', { innerHTML: grande('enlace') }, crear('span', { textContent: u }));
    return crear('button', { className: 'cuadro ' + p.tipo, title: `Ver ${p.nombre}`, onclick: () => abrir('posteo-' + p.id) },
      crear('span', { className: 'dibujo' }, dentro), crear('span', { textContent: p.nombre }));
  }

  // Baja el archivo original, tal como se subió. En la vista previa de Claude las descargas pasan por su propio permiso.
  let permiso = null;
  window.claude?.use?.('downloads').then(d => { permiso = d; }, () => {});
  const archivoDe = async p => {
    const suyo = ENMEMORIA.get(p.url);
    if (suyo) return suyo;
    const r = await fetch(await datos.url(p));
    if (!r.ok) throw new Error(r.status);
    return r.blob();
  };
  const sinSignos = t => t.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '-');
  const conSuNombre = p => p.original || p.nombre + ({ audio: '.wav', imagen: '.png', texto: '.txt' })[p.tipo];
  // Entrega un archivo. «armar» lo prepara, y mientras tanto y si algo falla lo cuenta el mismo botón.
  async function entregar(b, filename, armar) {
    const texto = b.textContent, decir = t => { b.textContent = t; setTimeout(() => { b.textContent = texto; b.disabled = false; }, 3000); };
    b.disabled = true;
    try {
      const data = await armar();
      if (permiso) await permiso.save({ filename, data });
      else {
        const href = URL.createObjectURL(data), a = crear('a', { href, download: filename, hidden: true });
        document.body.append(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(href), 60000);
      }
      b.disabled = false;
    } catch (mal) {
      if (mal.code === 'declined') b.disabled = false;
      else decir(mal.code === 'rejected_extension' ? 'En la web sí' : 'No se pudo');
    }
  }
  const bajar = (p, b) => p.archivo ? bajarDelServicio(p, b) : entregar(b, sinSignos(conSuNombre(p)), () => archivoDe(p));
  async function bajarDelServicio(p, b) {        // lo baja el navegador, sin pasar por la memoria de la página
    b.disabled = true;
    try { crear('a', { href: (await servicio.pedir('descargar', { clave: p.archivo })).url, rel: 'noopener' }).click(); }
    catch (e) { noticias.decir(e.message); }
    b.disabled = false;
  }
  // Una playlist entera: los audios van numerados, para que queden en su orden.
  const bajarLista = (nombre, l, b) => entregar(b, sinSignos(nombre) + '.zip', async () => {
    b.textContent = 'Preparando...';
    const archivos = [];
    for (const [i, p] of l.entries()) archivos.push({ datos: await archivoDe(p),
      nombre: sinSignos(`${String(i + 1).padStart(2, '0')} ${p.nombre} - ${usuario(p.de).alias}${conSuNombre(p).match(/\.[a-z0-9]{3,4}$/i)?.[0] || ''}`) });
    const zip = await armarZip(archivos);
    b.textContent = 'Descargar ZIP';
    return zip;
  });
  const seBaja = p => p && p.tipo !== 'link';   // un link no es un archivo: se abre
  const botonBajar = p => {
    const b = crear('button', { className: 'borrar', textContent: 'Descargar', title: `Descargar ${p.nombre}`, onclick: () => bajar(p, b) });
    return b;
  };
  const botonGuardar = p => crear('button', { className: 'borrar guardar', textContent: guarda.guardado('posteo', p.id) ? 'Guardado' : 'Guardar', onclick: () => guarda.guardarPosteo(p) });
  function botonBorrar(p) {       // se toca dos veces, porque no se puede deshacer
    let seguro = 0;
    const b = crear('button', { className: 'borrar', textContent: 'Borrar', onclick: async () => {
      if (!seguro) { b.textContent = '¿Seguro?'; seguro = setTimeout(() => { seguro = 0; b.textContent = 'Borrar'; }, 4000); return; }
      clearTimeout(seguro);
      b.disabled = true;
      try { await datos.borrar(p); sacar(p); avisar(); }
      catch (e) { seguro = 0; b.disabled = false; b.textContent = 'Borrar'; noticias.decir(e.message); }
    } });
    return b;
  }
  function tarjeta(p) {
    const u = usuario(p.de);
    const pie = crear('div', { className: 'firma' }, firma(u), crear('time', { textContent: `${cuando(p.fecha)} · ${p.categoria}` }));
    if (u.cuenta === yo().cuenta || datos.admin) pie.append(botonBorrar(p));
    if (seBaja(p)) pie.append(botonBajar(p));
    pie.append(botonGuardar(p));
    const c = crear('article', { className: 'posteo' }, pie, ...(p.titulo ? [crear('h3', { textContent: p.titulo })] : []), ver[p.tipo](p));
    if (p.texto) c.append(parrafo(p.texto));
    return c;
  }
  // Una lista que conserva las tarjetas ya hechas, para no cortar lo que está sonando.
  function lista(nada) {
    const caja = crear('div', { className: 'lista-foro' }), hechas = new Map();
    caja.poner = l => {
      for (const [id, t] of hechas) if (!l.some(p => p.id === id)) { t.remove(); hechas.delete(id); }
      caja.querySelector(':scope>.nada')?.remove();
      l.forEach((p, i) => {
        if (!hechas.has(p.id)) hechas.set(p.id, tarjeta(p));
        const t = hechas.get(p.id);
        t.querySelector('.alias').replaceWith(firma(usuario(p.de)));
        t.querySelector('.guardar').textContent = guarda.guardado('posteo', p.id) ? 'Guardado' : 'Guardar';
        if (caja.children[i] !== t) caja.insertBefore(t, caja.children[i] || null);
      });
      if (!l.length) caja.append(crear('p', { className: 'nada', textContent: nada }));
    };
    return caja;
  }
  function vigilar(pintar) { vistas.add(pintar); pintar(); return () => vistas.delete(pintar); }
  const guarda = guardados({ crear, boton, parrafo, abrir, cerrar, vigilar, avisar, usuario, ventanaDe, escuchar, reloj, bajarLista, decir: t => noticias.decir(t) });   // guardados.js
  const noticias = avisos({ crear, boton, parrafo, abrir, vigilar, avisar, usuario, cara, cuando });    // avisos.js
  vistas.add(noticias.pintarBandeja);

  /* ---------- Las ventanas ---------- */
  let borrador = '';            // lo que se estaba escribiendo, por si se cierra la ventana o se elige otra cosa
  const visores = {
    ...guarda.visores, ...noticias.visores,
    // Todo audio suena acá. Minimizar la ventana lo deja sonando; cerrarla lo corta.
    oir(o, c) {
      const titulo = crear('b', { className: 'titulo' }), de = crear('div', { className: 'de' }), lleva = crear('span'), dura = crear('span'), aviso = crear('p', { className: 'aviso' });
      const barra = crear('input', { type: 'range', min: 0, max: 1000, value: 0 }), dibujo = crear('div', { className: 'onda' });
      barra.setAttribute('aria-label', 'Posición en el audio');
      barra.oninput = () => { if (audio.duration) { audio.currentTime = barra.value / 1000 * audio.duration; refrescar(); } };
      const grandote = (texto, d, onclick) => crear('button', { className: 'alto mando', innerHTML: signo(d), onclick }, crear('span', { textContent: texto }));
      const anterior = grandote('Anterior', 'M0 0h2v9H0zM7 0h1v9H7V8H6V7H5V6H4V5H3V4h1V3h1V2h1V1h1z', () => poner(puesto - 1));
      const tocar = grandote('Tocar', PLAY, alternar);
      const siguiente = grandote('Siguiente', 'M7 0h2v9H7zM1 0h1v1h1v1h1v1h1v1h1v1H5v1H4v1H3v1H2v1H1z', () => poner(puesto + 1));
      const pistas = crear('div', { className: 'pistas campo' }), cuantas = crear('span'), guardar = boton('Guardar como playlist', () => guarda.guardarLista(cola));
      const descargar = boton('Descargar', () => bajar(suena(), descargar));
      let lienzo = null, pintada = null, antes = '';
      pintarReproductor = () => {
        const p = suena(), autor = p && usuario(p.de);
        if (p !== pintada || !lienzo) {
          pintada = p;
          lienzo = onda(p || { picos: Array(120).fill(0) });
          dibujo.replaceChildren(lienzo, barra);
          titulo.textContent = p ? p.nombre : 'Nada sonando';
          de.replaceChildren(autor ? firma(autor) : crear('span', { textContent: p ? 'Sin publicar' : 'Toca un audio del Portal.' }));
        }
        const total = audio.duration || p?.duracion, va = p && audio.duration ? audio.currentTime / audio.duration : 0;
        lienzo.pintar(va);
        barra.value = va * 1000;
        barra.disabled = !p;
        lleva.textContent = reloj(p ? audio.currentTime : 0);
        dura.textContent = reloj(p ? total : 0);
        aviso.textContent = p?.falla ? 'Tu navegador no puede tocar este formato.' : '';
        const quieto = !p || audio.paused;
        tocar.lastChild.textContent = quieto ? 'Tocar' : 'Pausa';
        tocar.querySelector('path').setAttribute('d', quieto ? PLAY : PAUSA);
        tocar.disabled = !p || !!p.falla;
        descargar.disabled = !p?.id;
        anterior.disabled = puesto < 1;
        siguiente.disabled = puesto >= cola.length - 1;
        // La lista se rehace solo si cambió, para no perder dónde está quien la recorre.
        const ahora = puesto + '|' + cola.map(q => (q.id || q.url) + q.nombre + (q.duracion | 0)).join();
        if (ahora === antes) return;
        antes = ahora;
        cuantas.textContent = cola.length ? `En la cola: ${cola.length}` : 'La cola está vacía';
        guardar.disabled = !cola.some(q => q.id);
        pistas.replaceChildren(...cola.map((q, i) => {
          const f = guarda.pista(q, i, () => poner(i), [guarda.accion('Quitar', q.nombre, () => sacar(q))]);
          f.classList.toggle('sonando', i === puesto);
          return f;
        }));
        pistas.querySelector('.sonando')?.scrollIntoView({ block: 'nearest' });
      };
      c.classList.add('gris', 'foro', 'oir-foro');
      c.replaceChildren(crear('div', { className: 'pantalla' }, titulo, de, dibujo, crear('div', { className: 'tiempos' }, lleva, descargar, dura), aviso),
        crear('div', { className: 'mandos-oir' }, anterior, tocar, siguiente), crear('div', { className: 'linea-foro' }, cuantas, guardar), pistas);
      pintarReproductor();
      return () => { pintarReproductor = () => {}; callar(); };
    },

    portal(o, c) {
      let filtro = '', pagina = 0;
      const posteos = lista('Todavía no hay nada de este tipo.');
      const filtros = [['', 'Todo'], ['audio', 'Audios'], ['imagen', 'Imágenes'], ['texto', 'Textos'], ['link', 'Links']].map(([tipo, texto]) => {
        const b = crear('button', { textContent: texto, onclick: () => { filtro = tipo; ir(0); } });
        b.tipo = tipo;
        return b;
      });
      const pintar = () => {
        filtros.forEach(b => {
          b.className = b.tipo === filtro ? 'hundido' : 'alto';
          b.setAttribute('aria-pressed', b.tipo === filtro);
        });
        const l = POSTEOS.filter(p => !filtro || p.tipo === filtro).sort((a, b) => b.fecha - a.fecha);
        const paginas = Math.max(1, Math.ceil(l.length / POR_PAGINA));
        pagina = Math.min(pagina, paginas - 1);
        posteos.poner(l.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA));
        pie.hidden = paginas < 2;
        nuevos.disabled = !pagina;
        viejos.disabled = pagina === paginas - 1;
        cual.textContent = `Página ${pagina + 1} de ${paginas}`;
        contar(c, l.length);
      };
      const ir = n => { pagina = n; pintar(); c.scrollTo(0, 0); };
      const nuevos = boton('Más nuevos', () => ir(pagina - 1)), viejos = boton('Más viejos', () => ir(pagina + 1)), cual = crear('span');
      const pie = crear('div', { className: 'paginas' }, nuevos, cual, viejos);
      const audios = () => POSTEOS.filter(p => p.tipo === 'audio' && !p.falla);
      const ultimos = () => escuchar(audios().sort((a, b) => b.fecha - a.fecha).slice(0, EN_COLA));
      const alAzar = () => {
        const l = audios();
        for (let i = l.length - 1; i > 0; i--) { const k = Math.floor(Math.random() * (i + 1)); [l[i], l[k]] = [l[k], l[i]]; }
        escuchar(l.slice(0, EN_COLA));
      };
      c.classList.add('foro');
      c.replaceChildren(crear('div', { className: 'herramientas' }, crear('div', { className: 'filtros' }, ...filtros),
        boton('Publicar', () => abrir('com-publicar')), crear('div', { className: 'oir' }, crear('span', { textContent: 'Escuchar:' }), boton('Últimos', ultimos), boton('Al azar', alAzar))), posteos, pie);
      return vigilar(pintar);
    },

    publicar(o, c) {
      let elegido = null, ultimo = 0, subiendo = false;       // { tipo, nombre, url }, y cuerpo si es un texto. Lo que se escribe acá tiene archivo recién al publicar.
      const hoja = crear('textarea', { className: 'hoja', maxLength: LETRAS_TEXTO, placeholder: 'Escribe aquí...', value: borrador });
      hoja.setAttribute('aria-label', 'Tu texto');
      hoja.oninput = () => { borrador = elegido.cuerpo = hoja.value; listo(); };
      const escribir = () => {
        ultimo++;
        soltar();
        link.value = aviso.textContent = '';
        elegido = { tipo: 'texto', escrito: true, cuerpo: hoja.value };
        mostrar();
        hoja.focus({ preventScroll: true });
      };
      const archivo = crear('input', { type: 'file', className: 'oculto', accept: ACEPTA, tabIndex: -1 });
      archivo.setAttribute('aria-label', 'Archivo');
      const link = crear('input', { id: 'publicar-link', type: 'url', className: 'campo', placeholder: 'https://', autocomplete: 'off' });
      const texto = crear('textarea', { id: 'publicar-texto', className: 'campo', maxLength: LETRAS_POSTEO, rows: 2 });
      const nombre = crear('input', { id: 'publicar-nombre', className: 'campo', maxLength: 60, autocomplete: 'off', placeholder: 'Si quieres' });
      const categoria = crear('select', { id: 'publicar-categoria', className: 'campo' });
      const como = crear('select', { id: 'publicar-como', className: 'campo', onchange: () => usar(como.value) });
      const quedan = crear('span'), aviso = crear('p', { className: 'aviso' }), previa = crear('div', { className: 'previa' });
      aviso.setAttribute('role', 'status');
      const soltar = () => { if (elegido?.url?.startsWith('blob:')) { sacar(elegido); URL.revokeObjectURL(elegido.url); ENMEMORIA.delete(elegido.url); } elegido = null; };
      const mostrar = () => {
        previa.replaceChildren(...(elegido ? [elegido.tipo === 'imagen' ? crear('img', { src: elegido.url, alt: elegido.nombre })
          : elegido.escrito ? hoja : elegido.tipo === 'texto' ? crear('div', { className: 'hoja', tabIndex: 0, textContent: elegido.cuerpo }) : ver[elegido.tipo](elegido)]
          : [crear('p', { textContent: 'Un audio, una imagen, un texto o un link' })]));
        if (categoria.tipo !== elegido?.tipo) {
          categoria.tipo = elegido?.tipo;
          categoria.replaceChildren(new Option('Elegir...', ''), ...(CATEGORIAS[elegido?.tipo] || []).map(k => new Option(k, k)));
        }
        nombre.disabled = categoria.disabled = !elegido;
        listo();
      };
      const listo = () => { publicar.disabled = subiendo || !elegido || !categoria.value || (elegido.tipo === 'texto' && !elegido.cuerpo.trim()); };
      categoria.onchange = listo;
      const tomar = async f => {
        if (!f) return;
        if (subiendo) return;
        const tipo = AUDIO.test(f.name) ? 'audio' : IMAGEN.test(f.name) ? 'imagen' : TEXTO.test(f.name) ? 'texto' : '', turno = ++ultimo;
        let mal = await problema(f, tipo);
        const cuerpo = !mal && tipo === 'texto' ? await leerTexto(f) : undefined;
        if (cuerpo === null) mal = 'Ese archivo no parece un texto.';
        else if (cuerpo?.trim() === '') mal = 'Ese texto está vacío.';
        else if (cuerpo?.length > LETRAS_TEXTO) mal = `Ese texto tiene más de ${LETRAS_TEXTO.toLocaleString('es')} letras.`;
        if (turno !== ultimo) return;     // mientras tanto se eligió otra cosa
        soltar();
        if (mal) { aviso.textContent = mal; mostrar(); return; }
        aviso.textContent = '';
        link.value = '';
        elegido = { tipo, nombre: f.name, url: enMemoria(f), cuerpo };
        mostrar();
      };
      const publicar = boton('Publicar', async () => {
        if (publicar.disabled) return;
        // Sin título, en las listas se lo nombra por su archivo o su página.
        const titulo = nombre.value.trim();
        let p = elegido;
        if (p.escrito) {  // lo escrito se convierte en un .txt, con el título o el primer renglón de nombre
          const cuerpo = p.cuerpo.trimEnd();
          p = { tipo: 'texto', cuerpo, url: enMemoria(archivoDeTexto(cuerpo)), nombre: sinSignos(titulo || corto(cuerpo.trim().split('\n')[0].trim())) + '.txt' };
        }
        const propio = p.tipo === 'link' ? p.nombre.replace(/^www\./, '') : p.nombre.replace(/\.[a-z0-9]{3,4}$/i, '');
        const partes = p.nombre.match(/^(.*?)(\.[a-z0-9]{3,4})?$/is), original = sinSignos([...partes[1]].slice(0, 120).join('') + (partes[2] || ''));
        const de = actual, controles = [...c.querySelectorAll('button,input,select,textarea')].filter(x => !x.disabled);
        subiendo = true;
        controles.forEach(x => { x.disabled = true; });
        aviso.textContent = '';
        publicar.textContent = 'Publicando...';
        try {
          if (p.tipo === 'audio') await picos(p).catch(() => {});       // la onda se calcula una sola vez, antes de subirlo
          const { escrito, falla, ...lo } = p;
          const nuevo = await datos.publicar({ ...lo, original, de, titulo, nombre: titulo || corto(propio).trim() || 'Sin nombre', categoria: categoria.value, texto: texto.value.trim() },
            p.tipo === 'link' ? null : ENMEMORIA.get(p.url), va => { publicar.textContent = va < 1 ? `Subiendo ${Math.floor(va * 100)}%` : 'Publicando...'; });
          const i = cola.findIndex(q => mismo(q, p));
          if (i >= 0) cola[i] = nuevo;                // si se estaba escuchando, sigue sonando
          if (elegido?.escrito) borrador = hoja.value = '';
          elegido = null;         // el archivo ahora es del posteo
          link.value = texto.value = nombre.value = '';
        } catch (e) { aviso.textContent = e.message; }
        subiendo = false;
        controles.forEach(x => { x.disabled = false; });
        publicar.textContent = 'Publicar';
        contarLetras(); mostrar(); avisar();
        if (elegido || !c.isConnected) return;        // falló, o mientras subía se cerró la ventana
        abrir('com-portal');
        document.querySelector('.v.frente .dentro')?.scrollTo(0, 0);
      });
      const corto = t => [...t].slice(0, 60).join('');
      const contarLetras = () => { quedan.textContent = `${texto.value.length} / ${LETRAS_POSTEO}`; };
      archivo.onchange = () => { tomar(archivo.files[0]); archivo.value = ''; };
      link.oninput = () => {
        const v = link.value.trim();
        ultimo++;
        soltar();
        aviso.textContent = '';
        if (v) try {
          const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : 'https://' + v);
          if (u.protocol === 'https:' && u.hostname.includes('.')) elegido = { tipo: 'link', nombre: u.hostname, url: u.href };
        } catch {}
        if (v && !elegido) aviso.textContent = 'Escribe la dirección completa, por ejemplo https://archive.org';
        mostrar();
      };
      texto.oninput = contarLetras;
      c.ondragover = e => { e.preventDefault(); previa.classList.add('encima'); };
      c.ondragleave = () => previa.classList.remove('encima');
      c.ondrop = e => { e.preventDefault(); previa.classList.remove('encima'); tomar(e.dataTransfer.files[0]); };
      const renglonComo = crear('label', {}, 'Alias', como);
      c.classList.add('gris', 'foro');
      c.replaceChildren(previa,
        crear('div', { className: 'elegir' }, boton('Elegir archivo', () => archivo.click()), boton('Escribir un texto', escribir), archivo),
        crear('div', { className: 'elegir' }, crear('label', { htmlFor: link.id, textContent: 'o un link' }), link),
        crear('label', {}, 'Título', nombre), crear('label', {}, 'Categoría', categoria), renglonComo,
        crear('div', { className: 'linea-foro' }, crear('label', { htmlFor: texto.id, textContent: 'Descripción, si hace falta' }), quedan), texto, aviso,
        crear('div', { className: 'fin' }, publicar));
      contarLetras();
      borrador ? escribir() : mostrar();      // sigue donde se había quedado
      const dejar = vigilar(() => {
        como.replaceChildren(...misAlias().map(u => new Option(u.alias, u.id)));
        como.value = actual;
      });
      return () => { dejar(); if (!subiendo) soltar(); };
    },

    usuarios(o, c) {
      const buscar = crear('input', { type: 'search', className: 'campo', placeholder: 'Buscar por alias o descripción', autocomplete: 'off' });
      buscar.setAttribute('aria-label', 'Buscar usuarios');
      const caja = crear('div', { className: 'usuarios campo' }), total = parrafo('');
      const pintar = () => {
        const q = simple(buscar.value.trim());
        const l = USUARIOS.filter(u => simple(`${u.alias} ${u.sobre}`).includes(q)).sort((a, b) => a.alias.localeCompare(b.alias, 'es'));
        caja.replaceChildren(...l.map(u => crear('button', { onclick: () => abrir(ventanaDe(u)) }, cara(u, true),
          crear('span', {}, crear('b', { textContent: u.alias + (u.cuenta === yo().cuenta ? ' (tú)' : '') }), crear('span', { textContent: u.sobre })),
          crear('span', { textContent: (noticias.sigue(u.id) ? 'Sigues · ' : '') + cuantos(deUsuario(u.id).length) }))));
        if (!l.length) caja.append(crear('p', { className: 'nada', textContent: 'No hay nadie con ese alias.' }));
        total.textContent = l.length === 1 ? '1 usuario' : `${l.length} usuarios`;
      };
      buscar.oninput = pintar;
      c.classList.add('gris', 'foro');
      c.replaceChildren(buscar, caja, total);
      return vigilar(pintar);
    },

    perfil(o, c) {
      const mio = !o.de, quien = () => mio ? yo() : usuario(o.de);   // sin «de» es Mi perfil: el alias que se está usando
      const cabeza = crear('div', { className: 'cabeza' }), vinculos = crear('div', { className: 'vinculos' }), sigues = crear('div', { className: 'vinculos' }), posteos = lista('Todavía no publicó nada.');
      const fichas = crear('div', { className: 'fichas' });
      const presentacion = crear('div', { className: 'presentacion' });     // sus links (links.js)
      let editando = false;
      const botonSeguir = u => {
        const si = noticias.sigue(u.id), b = boton(si ? 'Siguiendo' : 'Seguir', () => noticias.seguir(u));
        b.title = si ? `Dejar de seguir a ${u.alias}` : `Avisarme cuando ${u.alias} publique`;
        b.className = `boton ${si ? 'hundido' : 'alto'}`;
        b.setAttribute('aria-pressed', si);
        return b;
      };
      const leer = () => {
        const u = quien();
        const datos = crear('div', {}, crear('b', { textContent: u.alias }), parrafo(u.sobre || 'Sin descripción.'),
          crear('p', { className: 'suave', textContent: `Desde ${u.desde} · ${cuantos(deUsuario(u.id).length)}` }));
        cabeza.replaceChildren(cara(u, true), datos);
        if (mio) cabeza.append(crear('div', { className: 'acciones' }, boton('Editar', () => editar(u)), boton('Cerrar sesión', salir)));
        else if (u.cuenta !== yo().cuenta) cabeza.append(crear('div', { className: 'acciones' }, botonSeguir(u), boton(guarda.guardado('usuario', u.id) ? 'Guardado' : 'Guardar', () => guarda.guardarUsuario(u))));
        presentacion.hidden = !u.links?.length;
        presentacion.replaceChildren(...verLinks(u.links || []));
        const grupo = USUARIOS.filter(x => x.cuenta === u.cuenta && (mio || (x !== u && x.vinculado && u.vinculado)));
        vinculos.hidden = !grupo.length;
        vinculos.replaceChildren(crear('span', { textContent: mio ? 'Mis alias:' : 'Vinculado con:' }), ...grupo.map(x => {
          const b = crear('button', { className: mio && x === u ? 'hundido' : 'alto', title: mio ? `Usar ${x.alias}` : `Ver el perfil de ${x.alias}`,
            onclick: () => mio ? usar(x.id) : abrir(ventanaDe(x)) }, cara(x), x.alias);
          if (mio) b.setAttribute('aria-pressed', x === u);
          return b;
        }));
        if (mio && grupo.length < ALIAS_MAXIMOS) vinculos.append(boton('Nuevo alias', () => editar(null)));
        const seguidos = mio ? USUARIOS.filter(x => noticias.sigue(x.id)) : [];
        sigues.hidden = !seguidos.length;
        sigues.replaceChildren(crear('span', { textContent: 'Sigues a:' }), ...seguidos.map(x =>
          crear('button', { className: 'alto', title: `Ver el perfil de ${x.alias}`, onclick: () => abrir(ventanaDe(x)) }, cara(x), x.alias)));
      };
      const editar = u => {         // sin alias, crea uno nuevo
        editando = true;
        vinculos.hidden = sigues.hidden = presentacion.hidden = true;
        const links = editarLinks({ crear, boton }, u?.links || []);
        let elegida = u ? u.cara : CARAS.find(n => !misAlias().some(x => x.cara === n));
        const alias = crear('input', { id: 'perfil-alias', className: 'campo', value: u?.alias || '', maxLength: 20, autocomplete: 'off', spellcheck: false });
        const sobre = crear('input', { id: 'perfil-sobre', className: 'campo', value: u?.sobre || '', maxLength: 80, autocomplete: 'off' });
        const vinculado = crear('input', { id: 'perfil-vinculado', type: 'checkbox', checked: !!u?.vinculado });
        const aviso = crear('p', { className: 'aviso' });
        aviso.setAttribute('role', 'status');
        const opcionDeCara = (n, nombre) => {
          const b = crear('button', { type: 'button', innerHTML: grande(n), title: nombre, onclick: () => { elegida = n; marcar(); } });
          b.cual = n;
          b.setAttribute('aria-label', nombre);
          return b;
        };
        // La foto entra en la lista de iconos como uno más, con un nombre propio.
        const nombreFoto = 'foto-' + Date.now(), caras = CARAS.map(n => opcionDeCara(n, 'Dibujo: ' + n));
        if (u?.foto) caras.unshift(opcionDeCara(u.cara, 'Tu foto'));
        const grilla = crear('div', { className: 'caras' }, ...caras);
        const encuadre = encuadrar(crear, par => {
          ICONOS[nombreFoto] = par;
          const nueva = opcionDeCara(nombreFoto, 'Tu foto nueva'), i = caras.findIndex(b => b.cual === nombreFoto);
          if (i < 0) { caras.unshift(nueva); grilla.prepend(nueva); } else { caras[i].replaceWith(nueva); caras[i] = nueva; }
          elegida = nombreFoto;
          marcar();
        });
        const archivo = crear('input', { type: 'file', className: 'oculto', accept: '.jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp', tabIndex: -1 });
        archivo.setAttribute('aria-label', 'Foto');
        archivo.onchange = async () => {
          const f = archivo.files[0];
          archivo.value = '';
          if (!f) return;
          aviso.textContent = await problema(f, IMAGEN.test(f.name) ? 'imagen' : '') && 'Usa una imagen jpg, png, gif o webp de hasta ' + PESO_MAXIMO + ' MB.';
          if (!aviso.textContent && !await encuadre.cargar(f)) aviso.textContent = 'No se pudo abrir esa imagen. Prueba con otra.';
        };
        const marcar = () => caras.forEach(b => {
          b.className = b.cual === elegida ? 'hundido' : 'alto';
          b.setAttribute('aria-pressed', b.cual === elegida);
        });
        marcar();
        const guardar = boton(u ? 'Guardar' : 'Crear alias', async () => {
          const nuevo = alias.value.trim();
          if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nuevo)) { aviso.textContent = 'El alias lleva de 3 a 20 letras o números, sin espacios.'; return; }
          if (USUARIOS.some(x => x !== u && simple(x.alias) === simple(nuevo))) { aviso.textContent = 'Ese alias ya está en uso.'; return; }
          const suyos = links.valor();
          if (!suyos) return;
          const lo = { links: suyos, alias: nuevo, sobre: sobre.value.trim(), cara: elegida, foto: CARAS.includes(elegida) ? undefined : ICONOS[elegida], vinculado: vinculado.checked };
          guardar.disabled = true;
          aviso.textContent = '';
          let quedo;
          try { quedo = await datos.guardarAlias(u, lo); }
          catch (e) { aviso.textContent = e.message; return; }
          finally { guardar.disabled = false; }
          editando = false;
          c.scrollTo(0, 0);
          usar(quedo.id);
        });
        cabeza.replaceChildren(crear('div', { className: 'edicion' },
          ...(u ? [] : [parrafo('Otro alias con tu mismo mail.')]),
          crear('label', {}, 'Alias', alias), crear('label', {}, 'Descripción', sobre),
          crear('div', { className: 'linea-foro' }, crear('span', { textContent: 'Tu icono: un dibujo o una foto' }), boton('Subir foto', () => archivo.click()), archivo),
          encuadre, grilla, links,
          crear('label', { className: 'tilde' }, vinculado, 'Mostrar vinculado con mis otros alias (márcalo en cada uno)'),
          aviso,
          crear('div', { className: 'fin' }, boton('Cancelar', () => { editando = false; leer(); c.scrollTo(0, 0); }), guardar)));
        alias.focus({ preventScroll: true });
      };
      c.classList.add('foro');
      const modos = botonesDeModo('perfil', () => mostrarPosteos());
      const mostrarPosteos = () => {
        const l = deUsuario(quien().id).sort((a, b) => b.fecha - a.fecha), cuadros = modo.perfil === 'cuadricula';
        modos.marcar();
        barraModos.hidden = !l.length;
        posteos.hidden = cuadros && !!l.length;
        fichas.hidden = !cuadros;
        if (!posteos.hidden) posteos.poner(l);
        fichas.replaceChildren(...(cuadros ? l.map(ficha) : []));
      };
      const barraModos = crear('div', { className: 'herramientas' }, modos);
      if (sesion.real && !mio && quien().vinculado) datos.vinculados(quien()).then(avisar, () => {});
      c.replaceChildren(cabeza, presentacion, vinculos, sigues, barraModos, posteos, fichas);
      return vigilar(() => {
        if (!editando) leer();
        mostrarPosteos();
      });
    },

    // La base sale de los mismos posteos: no se carga nada aparte.
    base(o, c) {
      let tipo = '', categoria = '', orden = 'fecha', sube = false;
      const buscar = crear('input', { type: 'search', className: 'campo', placeholder: 'Buscar por nombre, alias o texto', autocomplete: 'off' });
      buscar.setAttribute('aria-label', 'Buscar en la base de datos');
      const arbol = crear('nav', { className: 'categorias campo' }), cuerpo = crear('tbody'), total = parrafo('');
      arbol.setAttribute('aria-label', 'Categorías');
      const COLUMNAS = [['nombre', 'Nombre'], ['categoria', 'Categoría'], ['alias', 'Alias'], ['fecha', 'Fecha']];
      const cabezas = COLUMNAS.map(([k, t]) => {
        const th = crear('th', {}, crear('button', { textContent: t, onclick: () => { sube = orden === k ? !sube : k !== 'fecha'; orden = k; pintar(); } }));
        th.cual = k;
        return th;
      });
      const valor = (p, k) => k === 'alias' ? usuario(p.de).alias : p[k];
      const pintar = () => {
        const q = simple(buscar.value.trim());
        const hallados = POSTEOS.filter(p => simple(`${p.nombre} ${p.categoria} ${usuario(p.de).alias} ${p.texto} ${p.cuerpo || ''}`).includes(q));
        const rama = (texto, t, k, clase) => {
          const n = hallados.filter(p => (!t || p.tipo === t) && (!k || p.categoria === k)).length, activa = t === tipo && k === categoria;
          const b = crear('button', { className: `${clase} ${activa ? 'activa' : ''} ${n ? '' : 'vacia'}`, onclick: () => { tipo = t; categoria = k; pintar(); } },
            crear('span', { textContent: texto }), crear('span', { textContent: n }));
          b.setAttribute('aria-pressed', activa);
          return b;
        };
        const arriba = arbol.scrollTop;
        arbol.replaceChildren(rama('Todo', '', '', 'tronco'), ...Object.entries(CATEGORIAS).flatMap(([t, l]) =>
          [rama(TIPOS[t], t, '', 'tronco'), ...l.map(k => rama(k, t, k, 'hoja'))]));
        arbol.scrollTop = arriba;
        cabezas.forEach(th => th.setAttribute('aria-sort', th.cual !== orden ? 'none' : sube ? 'ascending' : 'descending'));
        const l = hallados.filter(p => (!tipo || p.tipo === tipo) && (!categoria || p.categoria === categoria)).sort((a, b) => {
          const x = valor(a, orden), y = valor(b, orden);
          return (typeof x === 'number' ? x - y : x.localeCompare(y, 'es')) * (sube ? 1 : -1);
        });
        // En cuadrícula quedan los títulos de las columnas, que son los que ordenan.
        const cuadros = modo.base === 'cuadricula';
        modos.marcar();
        tabla.classList.toggle('en-cuadros', cuadros);
        fichas.hidden = !cuadros;
        fichas.replaceChildren(...(cuadros ? l.map(ficha) : []));
        cuerpo.replaceChildren(...(cuadros ? [] : l).map(p => crear('tr', { onclick: () => abrir('posteo-' + p.id) },
          crear('td', {}, crear('button', { className: 'ficha', innerHTML: chico(ICONO_DE[p.tipo]) }, p.nombre)),
          crear('td', { textContent: p.categoria }), crear('td', { textContent: usuario(p.de).alias }),
          crear('td', { textContent: new Date(p.fecha).toLocaleDateString('es', { day: '2-digit', month: '2-digit', year: '2-digit' }) }))));
        total.textContent = l.length ? cuantos(l.length) : 'Nada por aquí todavía.';
      };
      const modos = botonesDeModo('base', () => { tabla.scrollTop = 0; pintar(); }), fichas = crear('div', { className: 'fichas' });
      const tabla = crear('div', { className: 'tabla campo' }, crear('table', {}, crear('thead', {}, crear('tr', {}, ...cabezas)), cuerpo), fichas);
      buscar.oninput = pintar;
      c.classList.add('gris', 'foro');
      c.replaceChildren(crear('div', { className: 'busca-base' }, buscar, modos), crear('div', { className: 'base' }, arbol, tabla), total);
      return vigilar(pintar);
    },
    posteo(o, c) {
      const uno = lista('Este posteo se borró.');
      c.classList.add('foro', 'suelto');
      c.replaceChildren(uno);
      return vigilar(() => uno.poner(POSTEOS.filter(p => p.id === o.posteo)));
    },

    lectura(o, c) {
      const p = POSTEOS.find(p => p.id === o.posteo), b = boton('Descargar', () => bajar(p, b));
      c.classList.add('gris', 'foro');
      const hoja = crear('div', { className: 'hoja campo', tabIndex: 0, textContent: p.cuerpo });
      c.replaceChildren(hoja, crear('div', { className: 'fin' }, b));
      datos.cuerpo(p).then(t => { hoja.textContent = t; }, e => noticias.decir(e.message));
    },

    imagen(o, c) {
      c.classList.add('negro', 'grande-foro');
      const p = POSTEOS.find(p => p.id === o.posteo), b = boton('Descargar', () => bajar(p, b));
      c.replaceChildren(foto(p, o.nombre), crear('div', { className: 'pie-imagen' }, b));
    }
  };

  // Los perfiles y las imágenes no están en la lista del escritorio: se arman al pedirlos.
  function obra(id) {
    if (id === 'com-reproductor') return { id, tipo: 'oir', nombre: 'Reproductor', icono: 'sonido', medida: [400, 470], oculta: true };
    if (id.startsWith('perfil-')) {
      const u = usuario(id.slice(7));
      return u && { id, tipo: 'perfil', de: u.id, nombre: u.alias, icono: u.cara, medida: [380, 420], oculta: true };
    }
    if (id.startsWith('posteo-')) {
      const p = POSTEOS.find(p => p.id === id.slice(7));
      return p && { id, tipo: 'posteo', posteo: p.id, nombre: p.nombre, icono: ICONO_DE[p.tipo], medida: [380, { imagen: 380, texto: 340 }[p.tipo] || 260], oculta: true };
    }
    if (id.startsWith('texto-')) {
      const p = POSTEOS.find(p => p.id === id.slice(6));
      return p && { id, tipo: 'lectura', posteo: p.id, nombre: p.nombre, icono: 'texto', medida: [460, 430], oculta: true };
    }
    if (id.startsWith('imagen-')) {
      const p = POSTEOS.find(p => p.id === id.slice(7));
      return p && { id, tipo: 'imagen', posteo: p.id, nombre: p.nombre, icono: 'foto', medida: [560, 460], oculta: true };
    }
  }
  // Al entrar en Comunidad se abre siempre el Portal.
  const entrar = () => { noticias.entrar(); abrir('com-portal'); };
  const irse = () => { noticias.irse(); callar(); };
  return { visores, obra: id => obra(id) || guarda.obra(id) || noticias.obra(id), entrar, irse, miCara: () => yo().cara };
}
