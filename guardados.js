// LOS GUARDADOS DE COMUNIDAD: la carpeta donde cada persona guarda posteos, playlists y usuarios.
//
// Son de la cuenta (el mail), no de cada alias, y solo los ve ella. Todo está en una sola lista, GUARDADOS (comunidad.js):
//   { id, tipo: 'carpeta', nombre, en }            fija: true en las tres que vienen hechas
//   { id, tipo: 'lista', nombre, en, posteos }     una playlist, con los id de sus audios en orden
//   { id, tipo: 'posteo' | 'usuario', ref, en }    un acceso a un posteo o a un usuario
// Se cambia la lista y después se llama a cambio(), que la vuelve a pintar y la guarda (datos.js).
// «en» es la carpeta donde está, o '' si está suelto en Guardados.

function guardados({ crear, boton, parrafo, abrir, cerrar, vigilar, avisar, usuario, ventanaDe, escuchar, reloj, bajarLista, decir }) {
  const LETRAS = 40;
  const posteo = id => POSTEOS.find(p => p.id === id);
  const uno = id => GUARDADOS.find(g => g.id === id);
  const vivo = g => g.tipo === 'posteo' ? !!posteo(g.ref) : g.tipo === 'usuario' ? !!usuario(g.ref) : true;   // lo borrado no se muestra
  const nombreDe = g => g.tipo === 'posteo' ? posteo(g.ref).nombre : g.tipo === 'usuario' ? usuario(g.ref).alias : g.nombre;
  const iconoDe = g => g.tipo === 'posteo' ? ICONO_DE[posteo(g.ref).tipo] : g.tipo === 'usuario' ? usuario(g.ref).cara : g.tipo === 'lista' ? 'discos' : 'carpeta';
  const ORDEN = { carpeta: 0, lista: 1, usuario: 2, posteo: 3 };
  const adentro = en => GUARDADOS.filter(g => g.en === en && vivo(g)).sort((a, b) => ORDEN[a.tipo] - ORDEN[b.tipo] || !a.fija - !b.fija || (a.fija ? 0 : nombreDe(a).localeCompare(nombreDe(b), 'es')));
  const audiosDe = g => g.posteos.map(posteo).filter(Boolean);
  const buscar = (tipo, ref) => GUARDADOS.find(g => g.tipo === tipo && g.ref === ref);
  const cambio = () => { avisar(); datos.guardados().catch(e => { decir(e.message); avisar(); }); };
  const sumar = g => { GUARDADOS.push({ id: datos.nuevoId(), ...g }); cambio(); return GUARDADOS.at(-1); };
  const abrirUno = g => abrir(g.tipo === 'posteo' ? 'posteo-' + g.ref : g.tipo === 'usuario' ? ventanaDe(usuario(g.ref)) : 'guardado-' + g.id);

  // Sacar una carpeta no borra lo que tiene: pasa a la carpeta que la contenía.
  function quitar(g) {
    GUARDADOS.filter(x => x.en === g.id).forEach(x => { x.en = g.en; });
    GUARDADOS.splice(GUARDADOS.indexOf(g), 1);
    cerrar('guardado-' + g.id);
    cambio();
  }

  // Un renglón para escribir un nombre, sin abrir otra ventana.
  function pedirNombre(lugar, valor, texto, alListo) {
    const campo = crear('input', { className: 'campo', value: valor, maxLength: LETRAS, autocomplete: 'off', placeholder: 'Nombre' });
    campo.setAttribute('aria-label', 'Nombre');
    const fin = () => lugar.replaceChildren(), listo = () => { const n = campo.value.trim(); if (!n) return campo.focus(); fin(); alListo(n); };
    campo.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); listo(); } if (e.key === 'Escape') { e.stopPropagation(); fin(); } };
    lugar.replaceChildren(crear('div', { className: 'elegir pedir' }, campo, boton(texto, listo), boton('Cancelar', fin)));
    campo.focus({ preventScroll: true });
    campo.select();
  }
  const accion = (texto, nombre, onclick) => {
    const b = crear('button', { className: 'accion', textContent: texto, onclick });
    b.setAttribute('aria-label', `${texto} ${nombre}`);
    return b;
  };
  function titular(c, o, nombre) {        // si cambió el nombre con la ventana abierta
    o.nombre = nombre;
    c.closest('.v').querySelector('h2').textContent = nombre;
  }

  /* ---------- Guardar en... : elegir la carpeta ---------- */
  let pendiente = null, pintarDestino = () => {};
  function elegirDestino(p) { pendiente = p; abrir('com-guardar'); pintarDestino(); }
  const guardarPosteo = p => elegirDestino({ tipo: 'posteo', ref: p.id, audio: p.tipo === 'audio', nombre: p.nombre });
  const guardarUsuario = u => elegirDestino({ tipo: 'usuario', ref: u.id, nombre: u.alias });
  const guardarLista = l => elegirDestino({ tipo: 'lista', posteos: l.filter(p => p.id).map(p => p.id), nombre: '' });

  const visores = {
    guardaren(o, c) {
      let elegido = '', nombre = null;
      const arbol = crear('div', { className: 'destinos campo' }), lugar = crear('div'), arriba = crear('div'), pie = crear('div', { className: 'fin' });
      const yaEsta = () => pendiente.g || (pendiente.ref && buscar(pendiente.tipo, pendiente.ref));
      const pintar = () => {
        if (elegido && !uno(elegido)) elegido = '';
        const filas = [];
        const fila = (id, texto, dibujo, nivel) => {
          const b = crear('button', { innerHTML: chico(dibujo), onclick: () => { elegido = id; pintar(); } });
          b.style.paddingLeft = `${.6 + nivel * 1.6}rem`;
          b.append(crear('span', { textContent: texto }));
          b.setAttribute('aria-pressed', id === elegido);
          filas.push(b);
        };
        const bajar = (en, nivel) => adentro(en).forEach(g => {
          if (g === pendiente.g) return;         // una carpeta no entra en sí misma
          if (g.tipo === 'carpeta') { fila(g.id, g.nombre, 'carpeta', nivel); bajar(g.id, nivel + 1); }
          else if (g.tipo === 'lista' && pendiente.audio) fila(g.id, g.nombre, 'discos', nivel);
        });
        fila('', 'Guardados', 'carpeta', 0);
        bajar('', 1);
        arbol.replaceChildren(...filas);
        nueva.disabled = uno(elegido)?.tipo === 'lista';
      };
      const nueva = boton('Nueva carpeta', () => pedirNombre(lugar, '', 'Crear', n => { elegido = sumar({ tipo: 'carpeta', nombre: n, en: elegido }).id; pintar(); }));
      const guardar = () => {
        const destino = uno(elegido), ya = yaEsta();
        if (destino?.tipo === 'lista') { if (!destino.posteos.includes(pendiente.ref)) destino.posteos.push(pendiente.ref); }
        else if (pendiente.tipo === 'lista') {
          const n = nombre.value.trim();
          if (!n) return nombre.focus();
          sumar({ tipo: 'lista', nombre: n, en: elegido, posteos: [...new Set(pendiente.posteos)] });
        } else if (ya) ya.en = elegido;
        else sumar({ tipo: pendiente.tipo, ref: pendiente.ref, en: elegido });
        cerrar(o.id);
        cambio();
      };
      pintarDestino = () => {
        const ya = yaEsta(), nuevaLista = pendiente.tipo === 'lista';
        elegido = ya ? ya.en : datos.fija({ posteo: 'Posteos', lista: 'Playlists', usuario: 'Usuarios' }[pendiente.tipo]);
        nombre = crear('input', { id: 'guardar-nombre', className: 'campo', maxLength: LETRAS, autocomplete: 'off', placeholder: 'Nombre de la playlist' });
        nombre.setAttribute('aria-label', 'Nombre de la playlist');
        nombre.onkeydown = e => { if (e.key === 'Enter') guardar(); };
        arriba.replaceChildren(nuevaLista ? nombre : parrafo(pendiente.nombre));
        lugar.replaceChildren();
        pie.replaceChildren(nueva, crear('span', { className: 'aire' }), ...(ya && !pendiente.g ? [boton('Quitar', () => { cerrar(o.id); quitar(ya); })] : []), boton(pendiente.g || ya ? 'Mover' : 'Guardar', guardar));
        pintar();
        if (nuevaLista) nombre.focus({ preventScroll: true });
      };
      c.classList.add('gris', 'foro', 'guardar-en');
      c.replaceChildren(arriba, crear('span', { textContent: 'Elige dónde:' }), arbol, lugar, pie);
      if (pendiente) pintarDestino();
      return () => { pintarDestino = () => {}; };
    },

    /* ---------- Una carpeta de Guardados ---------- */
    guardados(o, c) {
      const en = o.en || '', lugar = crear('div'), cuerpo = crear('div');
      let ordenando = false;
      const ordenar = boton('Ordenar', () => { ordenando = !ordenando; pintar(); });
      const pintar = () => {
        if (en && !uno(en)) return;
        if (en) titular(c, o, uno(en).nombre);
        const l = adentro(en);
        ordenar.className = ordenando ? 'boton hundido' : 'boton alto';
        ordenar.setAttribute('aria-pressed', ordenando);
        cuerpo.className = ordenando ? 'filas-guardado' : 'rejilla-guardado';
        cuerpo.replaceChildren(...l.map(g => {
          const n = nombreDe(g);
          const ver = crear('button', { className: 'guardado', innerHTML: ordenando ? chico(iconoDe(g)) : grande(iconoDe(g)), title: n, onclick: () => abrirUno(g) }, crear('span', { textContent: n }));
          if (!ordenando) return ver;
          return crear('div', {}, ver, ...(g.fija ? [] : [
            ...(g.nombre ? [accion('Renombrar', n, () => pedirNombre(lugar, g.nombre, 'Guardar', x => { g.nombre = x; cambio(); }))] : []),
            accion('Mover', n, () => elegirDestino({ tipo: g.tipo, g, nombre: n })), accion('Quitar', n, () => quitar(g))]));
        }));
        if (!l.length) cuerpo.append(crear('p', { className: 'nada', textContent: 'Esta carpeta está vacía. Toca «Guardar» en un posteo o en un perfil.' }));
      };
      c.classList.add('foro', 'suelto');
      c.replaceChildren(crear('div', { className: 'herramientas' }, boton('Nueva carpeta', () => pedirNombre(lugar, '', 'Crear', n => sumar({ tipo: 'carpeta', nombre: n, en }))), ordenar), lugar, cuerpo);
      return vigilar(pintar);
    },

    /* ---------- Una playlist ---------- */
    playlist(o, c) {
      const g = uno(o.lista), cuerpo = crear('div', { className: 'pistas' }), lugar = crear('div');
      const todo = boton('Tocar todo', () => escuchar(audiosDe(g))), zip = boton('Descargar ZIP', () => bajarLista(g.nombre, audiosDe(g), zip));
      const pintar = () => {
        titular(c, o, g.nombre);
        const l = audiosDe(g);
        todo.disabled = zip.disabled = !l.length;
        cuerpo.replaceChildren(...l.map((p, i) => pista(p, i, () => escuchar(l, i), [
          ...(i ? [accion('Subir', p.nombre, () => { const k = g.posteos.indexOf(p.id), antes = g.posteos.indexOf(l[i - 1].id); [g.posteos[k], g.posteos[antes]] = [g.posteos[antes], g.posteos[k]]; cambio(); })] : []),
          accion('Quitar', p.nombre, () => { g.posteos = g.posteos.filter(x => x !== p.id); cambio(); })])));
        if (!l.length) cuerpo.append(crear('p', { className: 'nada', textContent: 'No hay audios. En un posteo de audio, toca «Guardar» y elige esta playlist.' }));
      };
      c.classList.add('foro', 'suelto');
      c.replaceChildren(crear('div', { className: 'herramientas' }, todo, zip, boton('Renombrar', () => pedirNombre(lugar, g.nombre, 'Guardar', n => { g.nombre = n; cambio(); }))), lugar, cuerpo);
      return vigilar(pintar);
    }
  };
  // Un renglón de una lista de audios: la usan las playlists y el reproductor.
  function pista(p, i, alTocar, acciones) {
    const de = usuario(p.de);
    return crear('div', { className: 'pista' }, crear('button', { title: `Tocar ${p.nombre}`, onclick: alTocar }, crear('span', { textContent: `${i + 1}.` }),
      crear('span', { textContent: de ? `${p.nombre} - ${de.alias}` : p.nombre }), crear('span', { textContent: p.duracion ? reloj(p.duracion) : '' })), ...acciones);
  }

  function obra(id) {
    if (id === 'com-guardar') return { id, tipo: 'guardaren', nombre: 'Guardar en...', icono: 'carpeta', medida: [330, 360], oculta: true };
    const g = id.startsWith('guardado-') && uno(id.slice(9));
    if (g?.tipo === 'carpeta') return { id, tipo: 'guardados', en: g.id, nombre: g.nombre, icono: 'carpeta', medida: [380, 320], oculta: true };
    if (g?.tipo === 'lista') return { id, tipo: 'playlist', lista: g.id, nombre: g.nombre, icono: 'discos', medida: [380, 320], oculta: true };
  }
  return { visores, obra, pista, accion, guardarPosteo, guardarUsuario, guardarLista, guardado: (tipo, ref) => !!buscar(tipo, ref) };
}
