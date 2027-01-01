// LOS LINKS DE PRESENTACIÓN de cada perfil. Cada uno es { url, icono }.
// El icono lo elige la persona entre todos los del pack de Windows 98: nombres en pack.js, dibujos en pack.webp.

const LINKS_MAXIMOS = 6;
const ICONO_LINK = 'world';       // el que trae un link nuevo hasta que se elige otro
const PAGINAS = { 'bandcamp.com': 'Bandcamp', 'instagram.com': 'Instagram', 'spotify.com': 'Spotify', 'behance.net': 'Behance',
  'soundcloud.com': 'SoundCloud', 'youtube.com': 'YouTube', 'linkedin.com': 'LinkedIn' };
// Los nombres del pack están en inglés. Con esto también se encuentran buscando en español.
const EN_ESPANOL = { musica: 'music midi cd_audio sound media_player', sonido: 'sound loudspeaker mixer wave', audio: 'audio sound', parlante: 'loudspeaker', microfono: 'microphone',
  disco: 'cd_ disk', camara: 'camera cam', foto: 'camera image kodak paint', imagen: 'image paint', dibujo: 'paint', pintura: 'paint', video: 'video movie camera_vid', pelicula: 'movie video',
  mundo: 'world globe', web: 'web world internet html', carta: 'envelope mail', correo: 'mail envelope outlook', mail: 'mail envelope', telefono: 'phone', carpeta: 'directory', libro: 'book',
  diario: 'newspaper', texto: 'notepad write document', juego: 'game joystick', computadora: 'computer', pantalla: 'monitor desktop', teclado: 'keyboard', raton: 'mouse', impresora: 'printer',
  llave: 'key', candado: 'padlock', basura: 'recycle', reloj: 'time clock', persona: 'user', gente: 'users', casa: 'home', estrella: 'star favorites', luna: 'moon', arbol: 'tree', peligro: 'danger warning',
  ayuda: 'help question', lupa: 'magnif search', herramienta: 'gear settings', red: 'network', bateria: 'battery', valija: 'briefcase travel' };

// La dirección completa si sirve, o null. Solo https, sin usuario ni clave adentro.
function leerLink(v) {
  v = v.trim();
  try {
    const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(v) ? v : 'https://' + v);
    return u.protocol === 'https:' && !u.username && !u.password && /[^.]\.[a-z0-9-]{2,}$/i.test(u.hostname) && u.href.length <= 300 ? u : null;
  } catch { return null; }
}
const sitioDe = u => u.hostname.replace(/^www\./, '');
const nombreDe = u => PAGINAS[Object.keys(PAGINAS).find(p => u.hostname === p || u.hostname.endsWith('.' + p))] || sitioDe(u);
function delPack(nombre) {
  const i = Math.max(0, PACK.indexOf(nombre)), e = document.createElement('span');
  e.className = 'del-pack';
  e.style.backgroundPosition = `${i % 40 * -3.2}rem ${Math.floor(i / 40) * -3.2}rem`;
  return e;
}

// Para mirar: como iconos del escritorio, cada uno abre su página.
function verLinks(links) {
  return links.map(l => {
    const u = new URL(l.url), a = Object.assign(document.createElement('a'), { href: u.href, title: u.href, target: '_blank', rel: 'noopener noreferrer nofollow' });
    a.append(delPack(l.icono), Object.assign(document.createElement('span'), { textContent: nombreDe(u) }));
    return a;
  });
}

// Para editar. caja.valor() devuelve la lista, o null si quedó algo mal escrito.
function editarLinks({ crear, boton }, previos) {
  const links = previos.map(l => ({ ...l }));
  let eligiendo = null;                 // el link al que se le está eligiendo el icono
  const campo = crear('input', { id: 'perfil-link', type: 'url', className: 'campo', placeholder: 'https://', autocomplete: 'off', maxLength: 300 });
  const aviso = crear('p', { className: 'aviso' }), lista = crear('ul');
  aviso.setAttribute('role', 'status');

  const buscar = crear('input', { id: 'perfil-icono', type: 'search', className: 'campo', placeholder: 'Buscar: música, cámara, carpeta…', autocomplete: 'off' });
  buscar.setAttribute('aria-label', 'Buscar un icono');
  const titulo = crear('b'), muestra = crear('div'), grilla = crear('div', { className: 'grilla-pack' }), nada = crear('p', { className: 'nada', textContent: 'No hay iconos con ese nombre.' });
  const selector = crear('div', { className: 'selector-pack' }, crear('div', { className: 'linea-foro' }, muestra, titulo, boton('Listo', () => elegir(null))), buscar, grilla);
  const filtrar = () => {
    const q = buscar.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const claves = [q.replace(/\s+/g, '_'), ...(q.length > 2 ? Object.keys(EN_ESPANOL).filter(k => k.startsWith(q)).flatMap(k => EN_ESPANOL[k].split(' ')) : [])];
    let hay = false;
    for (const b of grilla.querySelectorAll('button')) hay = !(b.hidden = !claves.some(k => b.title.includes(k))) || hay;
    nada.hidden = hay;
  };
  buscar.oninput = filtrar;
  buscar.onkeydown = e => { if (e.key === 'Enter') e.preventDefault(); };
  const marcar = () => { muestra.replaceChildren(delPack(eligiendo.icono)); grilla.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.title === eligiendo.icono)); };
  function elegir(l) {
    eligiendo = l;
    selector.hidden = !l;
    if (l) {
      if (!grilla.children.length) grilla.append(...PACK.map(n => crear('button', { type: 'button', title: n, onclick: () => { eligiendo.icono = n; marcar(); pintar(); } }, delPack(n))), nada);
      titulo.textContent = 'Icono para ' + nombreDe(new URL(l.url));
      buscar.value = '';
      filtrar(); marcar();
      const actual = grilla.querySelector('[aria-pressed=true]');
      grilla.scrollTop = actual ? actual.offsetTop - grilla.clientHeight / 2 : 0;
    }
    pintar();
    if (l) selector.scrollIntoView({ block: 'nearest' });
  }
  const pintar = () => {
    lista.replaceChildren(...links.map(l => {
      const u = new URL(l.url);
      const cambiar = crear('button', { type: 'button', className: l === eligiendo ? 'hundido' : 'alto', title: 'Cambiar el icono', onclick: () => elegir(l === eligiendo ? null : l) }, delPack(l.icono));
      cambiar.setAttribute('aria-label', 'Cambiar el icono de ' + u.href);
      const quitar = crear('button', { type: 'button', className: 'borrar', textContent: 'Quitar', onclick: () => {
        links.splice(links.indexOf(l), 1);
        aviso.textContent = '';
        elegir(l === eligiendo ? null : eligiendo);
      } });
      quitar.setAttribute('aria-label', 'Quitar ' + u.href);
      return crear('li', {}, cambiar, crear('span', { textContent: sitioDe(u) + (u.pathname + u.search).replace(/\/$/, ''), title: u.href }), quitar);
    }));
    campo.disabled = agregar.disabled = links.length >= LINKS_MAXIMOS;
  };
  const sumar = () => {
    if (!campo.value.trim()) return true;
    const u = leerLink(campo.value);
    aviso.textContent = !u ? 'Escribe la dirección completa, por ejemplo https://dasmermas.bandcamp.com'
      : links.some(l => l.url === u.href) ? 'Ese link ya está.' : '';
    if (aviso.textContent) return false;
    links.push({ url: u.href, icono: ICONO_LINK });
    campo.value = '';
    pintar();
    return true;
  };
  // Al agregar un link se abre enseguida la grilla para ponerle su icono.
  const agregarYElegir = () => { if (campo.value.trim() && sumar()) elegir(links.at(-1)); };
  const agregar = boton('Agregar', agregarYElegir);
  campo.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); agregarYElegir(); } };
  elegir(null);
  const caja = crear('div', { className: 'editar-links' }, crear('label', { htmlFor: campo.id, textContent: `Links de presentación, hasta ${LINKS_MAXIMOS}` }),
    lista, selector, crear('div', { className: 'elegir' }, campo, agregar), aviso);
  caja.valor = () => sumar() ? links : null;
  return caja;
}
