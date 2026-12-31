// EL FORO DE COMUNIDAD: Canal, Publicar, Usuarios y los perfiles.
//
// Esto es una MUESTRA: lo que se publica vive solo en esta pestaña y se borra al recargar. Nada se envía.
// Los usuarios y posteos inventados están en comunidad.js. Cuando exista el servicio de cuentas,
// cambian de dónde salen USUARIOS y POSTEOS y qué hace publicar(); las ventanas quedan igual.

const LETRAS_POSTEO = 140;      // letras como máximo por posteo
const PESO_MAXIMO = 50;         // megas por archivo
const YO = 'yo';                // la persona que entró
const CARAS = ['sapo', 'arana', 'pez', 'ostra', 'estrella', 'fogata', 'molecula', 'tostadora', 'discos', 'valija', 'buscaminas', 'ventana'];
// Solo formatos que andan en cualquier celular y computadora. Los grabadores de iPhone, Samsung y Pixel guardan en m4a.
const AUDIO = /\.(mp3|m4a|mp4|aac|wav|flac)$/i, IMAGEN = /\.(jpe?g|png|gif|webp)$/i;
// Sin «image/*»: así el iPhone convierte solo sus fotos HEIC a JPG al elegirlas.
const ACEPTA = '.mp3,.m4a,.mp4,.aac,.wav,.flac,audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/wav,audio/flac,.jpg,.jpeg,.png,.gif,.webp,image/jpeg,image/png,image/gif,image/webp';

// Devuelve por qué no sirve un archivo, o '' si está bien.
async function problema(f, tipo) {
  if (!tipo) return /\.(ogg|opus|amr|3gp|qta|caf|aiff?|wma)$/i.test(f.name) ? 'Ese formato no suena en todos los celulares. Usa m4a, mp3, wav o flac.'
    : /\.(heic|heif|tiff?|avif|bmp|svg)$/i.test(f.name) ? 'Esa imagen no se ve en todos los celulares. Usa jpg, png, gif o webp.'
    : 'Usa un audio (m4a, mp3, wav, flac) o una imagen (jpg, png, gif, webp).';
  if (f.size > PESO_MAXIMO * 1048576) return `Ese archivo pesa más de ${PESO_MAXIMO} MB.`;
  if (tipo === 'audio' && /\.(m4a|mp4)$/i.test(f.name)) {
    // Un m4a puede traer varias cosas adentro. Después de cada «stsd», a 12 letras, dice cuál.
    const b = new Uint8Array(await f.arrayBuffer()), dentro = [];
    for (let i = b.indexOf(115); i >= 0; i = b.indexOf(115, i + 1))
      if (b[i + 1] === 116 && b[i + 2] === 115 && b[i + 3] === 100) dentro.push(String.fromCharCode(...b.subarray(i + 16, i + 20)));
    if (dentro.some(d => /^(avc|hvc|hev|vp0|av01|mp4v)/.test(d))) return 'Eso es un video. Por ahora solo se pueden subir audios, imágenes y links.';
    if (dentro.includes('alac')) return 'Esa grabación está en calidad «Sin pérdida» y no suena en todos los celulares. En el iPhone: Ajustes, Notas de Voz, Calidad del audio, Comprimido.';
    if (!dentro.includes('mp4a')) return 'No se reconoce el audio de ese archivo. Prueba con m4a, mp3, wav o flac.';
  }
  return '';
}

function foro({ crear, boton, parrafo, contar, abrir, repintar }) {
  const usuario = id => USUARIOS.find(u => u.id === id);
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
    const b = crear('button', { className: 'alias', title: `Ver el perfil de ${u.alias}`, onclick: () => abrir('perfil-' + u.id) }, cara(u), u.alias);
    return b;
  }

  /* ---------- Los tres protagonistas: audio, imagen y link ---------- */
  const reloj = s => Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00';
  async function picos(p) {     // la forma de la onda, en 120 columnas
    if (p.picos) return p.picos;
    const datos = await ENMEMORIA.get(p.url).arrayBuffer();
    const onda = (await new OfflineAudioContext(1, 1, 22050).decodeAudioData(datos)).getChannelData(0);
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
  function verAudio(p) {
    const a = crear('audio', { src: p.url, preload: 'metadata', muted: sonido.apagado });
    const lienzo = crear('canvas', { width: 480, height: 80 }), x = lienzo.getContext('2d');
    const barra = crear('input', { type: 'range', min: 0, max: 1000, value: 0 });
    barra.setAttribute('aria-label', 'Posición en ' + p.nombre);
    const tiempo = crear('span', { textContent: '0:00' });
    const tocar = boton('Tocar', () => a.paused ? a.play().catch(falla) : a.pause());
    const caja = crear('div', { className: 'audio-foro' }, crear('b', { textContent: p.nombre }),
      crear('div', { className: 'onda' }, lienzo, barra), crear('div', { className: 'mandos' }, tocar, tiempo), a);
    let l = null;
    const pintar = () => {
      const va = a.duration ? a.currentTime / a.duration : 0;
      x.clearRect(0, 0, 480, 80);
      for (let i = 0; i < 120; i++) {
        const h = Math.max(2, Math.round((l ? l[i] : 0) * 36) * 2);
        x.fillStyle = i / 120 < va ? '#c3ff00' : '#808080';
        x.fillRect(i * 4, 40 - h / 2, 3, h);
      }
      tiempo.textContent = `${reloj(a.currentTime)} / ${reloj(a.duration)}`;
      if (document.activeElement !== barra || !a.paused) barra.value = va * 1000;
    };
    function falla() {
      if (caja.querySelector('.aviso')) return;
      tocar.disabled = true;
      caja.append(crear('p', { className: 'aviso', textContent: 'Tu navegador no puede tocar este formato.' }));
    }
    a.onplay = () => { document.querySelectorAll('audio').forEach(o => { if (o !== a) o.pause(); }); tocar.textContent = 'Pausa'; };
    a.onpause = () => { tocar.textContent = 'Tocar'; };
    a.ontimeupdate = a.onloadedmetadata = a.onended = pintar;
    a.onerror = falla;
    barra.oninput = () => { if (a.duration) { a.currentTime = barra.value / 1000 * a.duration; pintar(); } };
    pintar();
    picos(p).then(r => { l = r; pintar(); }).catch(() => {});
    return caja;
  }
  function verImagen(p) {
    const img = crear('img', { src: p.url, alt: p.nombre });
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
  const ver = { audio: verAudio, imagen: verImagen, link: verLink };

  function tarjeta(p) {
    const u = usuario(p.de);
    const pie = crear('div', { className: 'firma' }, firma(u), crear('time', { textContent: cuando(p.fecha) }));
    if (p.de === YO) pie.append(crear('button', { className: 'borrar', textContent: 'Borrar', onclick: () => {
      POSTEOS.splice(POSTEOS.indexOf(p), 1);
      avisar();
    } }));
    const c = crear('article', { className: 'posteo' }, pie, ver[p.tipo](p));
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
        if (caja.children[i] !== t) caja.insertBefore(t, caja.children[i] || null);
      });
      if (!l.length) caja.append(crear('p', { className: 'nada', textContent: nada }));
    };
    return caja;
  }
  function vigilar(pintar) { vistas.add(pintar); pintar(); return () => vistas.delete(pintar); }

  /* ---------- Las ventanas ---------- */
  const visores = {
    canal(o, c) {
      let filtro = '';
      const posteos = lista('Todavía no hay nada de este tipo.');
      const filtros = [['', 'Todo'], ['audio', 'Audios'], ['imagen', 'Imágenes'], ['link', 'Links']].map(([tipo, texto]) => {
        const b = crear('button', { textContent: texto, onclick: () => { filtro = tipo; pintar(); } });
        b.tipo = tipo;
        return b;
      });
      const pintar = () => {
        filtros.forEach(b => {
          b.className = b.tipo === filtro ? 'hundido' : 'alto';
          b.setAttribute('aria-pressed', b.tipo === filtro);
        });
        const l = POSTEOS.filter(p => !filtro || p.tipo === filtro).sort((a, b) => b.fecha - a.fecha);
        posteos.poner(l);
        contar(c, l.length);
      };
      c.classList.add('foro');
      c.replaceChildren(crear('div', { className: 'herramientas' }, crear('div', { className: 'filtros' }, ...filtros),
        boton('Publicar', () => abrir('com-publicar'))), posteos);
      return vigilar(pintar);
    },

    publicar(o, c) {
      let elegido = null, ultimo = 0;       // { tipo, nombre, url }
      const archivo = crear('input', { type: 'file', className: 'oculto', accept: ACEPTA, tabIndex: -1 });
      archivo.setAttribute('aria-label', 'Archivo');
      const link = crear('input', { id: 'publicar-link', type: 'url', className: 'campo', placeholder: 'https://', autocomplete: 'off' });
      const texto = crear('textarea', { id: 'publicar-texto', className: 'campo', maxLength: LETRAS_POSTEO, rows: 2 });
      const quedan = crear('span'), aviso = crear('p', { className: 'aviso' }), previa = crear('div', { className: 'previa' });
      aviso.setAttribute('role', 'status');
      const soltar = () => { if (elegido?.url.startsWith('blob:')) { URL.revokeObjectURL(elegido.url); ENMEMORIA.delete(elegido.url); } elegido = null; };
      const mostrar = () => {
        previa.replaceChildren(...(elegido ? [elegido.tipo === 'imagen' ? crear('img', { src: elegido.url, alt: elegido.nombre }) : ver[elegido.tipo](elegido)]
          : [crear('p', { textContent: 'Un audio, una imagen o un link' })]));
        publicar.disabled = !elegido;
      };
      const tomar = async f => {
        if (!f) return;
        const tipo = AUDIO.test(f.name) ? 'audio' : IMAGEN.test(f.name) ? 'imagen' : '', turno = ++ultimo;
        const mal = await problema(f, tipo);
        if (turno !== ultimo) return;     // mientras tanto se eligió otra cosa
        soltar();
        if (mal) { aviso.textContent = mal; mostrar(); return; }
        aviso.textContent = '';
        link.value = '';
        elegido = { tipo, nombre: f.name, url: enMemoria(f) };
        mostrar();
      };
      const publicar = boton('Publicar', () => {
        if (!elegido) return;
        POSTEOS.push({ ...elegido, id: 'p' + Date.now(), de: YO, fecha: Date.now(), texto: texto.value.trim() });
        elegido = null;         // la dirección del archivo ahora es del posteo
        link.value = texto.value = '';
        contarLetras(); mostrar(); avisar();
        abrir('com-canal');
        document.querySelector('.v.frente .dentro')?.scrollTo(0, 0);
      });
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
      c.classList.add('gris', 'foro');
      c.replaceChildren(previa,
        crear('div', { className: 'elegir' }, boton('Elegir archivo', () => archivo.click()), archivo, crear('label', { htmlFor: link.id, textContent: 'o un link' }), link),
        crear('div', { className: 'renglon' }, crear('label', { htmlFor: texto.id, textContent: 'Texto corto, si hace falta' }), quedan), texto, aviso,
        crear('div', { className: 'fin' }, publicar));
      contarLetras(); mostrar();
      return soltar;
    },

    usuarios(o, c) {
      const buscar = crear('input', { type: 'search', className: 'campo', placeholder: 'Buscar por alias o descripción', autocomplete: 'off' });
      buscar.setAttribute('aria-label', 'Buscar usuarios');
      const caja = crear('div', { className: 'usuarios campo' }), total = parrafo('');
      const pintar = () => {
        const q = simple(buscar.value.trim());
        const l = USUARIOS.filter(u => simple(`${u.alias} ${u.sobre}`).includes(q)).sort((a, b) => a.alias.localeCompare(b.alias, 'es'));
        caja.replaceChildren(...l.map(u => crear('button', { onclick: () => abrir('perfil-' + u.id) }, cara(u, true),
          crear('span', {}, crear('b', { textContent: u.alias + (u.id === YO ? ' (tú)' : '') }), crear('span', { textContent: u.sobre })),
          crear('span', { textContent: cuantos(deUsuario(u.id).length) }))));
        if (!l.length) caja.append(crear('p', { className: 'nada', textContent: 'No hay nadie con ese alias.' }));
        total.textContent = l.length === 1 ? '1 usuario' : `${l.length} usuarios`;
      };
      buscar.oninput = pintar;
      c.classList.add('gris', 'foro');
      c.replaceChildren(buscar, caja, total);
      return vigilar(pintar);
    },

    perfil(o, c) {
      const u = usuario(o.de), cabeza = crear('div', { className: 'cabeza' }), posteos = lista('Todavía no publicó nada.');
      let editando = false;
      const leer = () => {
        const datos = crear('div', {}, crear('b', { textContent: u.alias }), parrafo(u.sobre || 'Sin descripción.'),
          crear('p', { className: 'suave', textContent: `Desde ${u.desde} · ${cuantos(deUsuario(u.id).length)}` }));
        cabeza.replaceChildren(cara(u, true), datos);
        if (u.id === YO) cabeza.append(boton('Editar', () => { editando = true; editar(); }));
      };
      const editar = () => {
        let elegida = u.cara;
        const alias = crear('input', { id: 'perfil-alias', className: 'campo', value: u.alias, maxLength: 20, autocomplete: 'off', spellcheck: false });
        const sobre = crear('input', { id: 'perfil-sobre', className: 'campo', value: u.sobre, maxLength: 80, autocomplete: 'off' });
        const aviso = crear('p', { className: 'aviso' });
        aviso.setAttribute('role', 'status');
        const caras = CARAS.map(n => {
          const b = crear('button', { type: 'button', innerHTML: grande(n), title: n, onclick: () => { elegida = n; marcar(); } });
          b.cual = n;
          b.setAttribute('aria-label', 'Dibujo: ' + n);
          return b;
        });
        const marcar = () => caras.forEach(b => {
          b.className = b.cual === elegida ? 'hundido' : 'alto';
          b.setAttribute('aria-pressed', b.cual === elegida);
        });
        marcar();
        const guardar = boton('Guardar', () => {
          const nuevo = alias.value.trim();
          if (!/^[\p{L}\p{N}_.-]{3,20}$/u.test(nuevo)) { aviso.textContent = 'El alias lleva de 3 a 20 letras o números, sin espacios.'; return; }
          if (USUARIOS.some(x => x !== u && simple(x.alias) === simple(nuevo))) { aviso.textContent = 'Ese alias ya lo usa otra persona.'; return; }
          Object.assign(u, { alias: nuevo, sobre: sobre.value.trim(), cara: elegida });
          if (u.id === YO) sesion.alias = nuevo;
          editando = false;
          repintar('perfil-' + YO);
          avisar();
        });
        cabeza.replaceChildren(crear('div', { className: 'edicion' },
          crear('label', {}, 'Alias', alias), crear('label', {}, 'Descripción', sobre),
          crear('div', { className: 'caras' }, ...caras), aviso,
          crear('div', { className: 'fin' }, boton('Cancelar', () => { editando = false; leer(); }), guardar)));
        alias.focus({ preventScroll: true });
      };
      c.classList.add('foro');
      c.replaceChildren(cabeza, posteos);
      return vigilar(() => {
        if (!editando) leer();
        posteos.poner(deUsuario(u.id).sort((a, b) => b.fecha - a.fecha));
      });
    },

    imagen(o, c) {
      c.classList.add('negro', 'grande-foro');
      c.replaceChildren(crear('img', { src: o.url, alt: o.nombre }));
    }
  };

  // Los perfiles y las imágenes no están en la lista del escritorio: se arman al pedirlos.
  function obra(id) {
    if (id.startsWith('perfil-')) {
      const u = usuario(id.slice(7));
      return u && { id, tipo: 'perfil', de: u.id, nombre: u.id === YO ? 'Mi perfil' : u.alias, icono: u.cara, medida: [380, 420], oculta: true };
    }
    if (id.startsWith('imagen-')) {
      const p = POSTEOS.find(p => p.id === id.slice(7));
      return p && { id, tipo: 'imagen', url: p.url, nombre: p.nombre, icono: 'foto', medida: [560, 460], oculta: true };
    }
  }
  return { visores, obra, caraDe: id => usuario(id).cara };
}
