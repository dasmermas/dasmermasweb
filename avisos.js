// SEGUIR Y AVISOS: a quién sigue la persona que entró y lo que se le avisa. Los avisos son de la página, no del navegador.
//
// Los dos son de la cuenta (el mail), no de cada alias, y están en comunidad.js:
//   SEGUIDOS   los id de los usuarios que sigue
//   AVISOS     { posteo, leido }, uno por cada posteo nuevo de alguien que sigue
// Al lado de la hora queda un icono con cuántos hay sin leer. Cuando llega uno, aparece un cartel encima.
// Con cuentas de verdad, cada tanto se pregunta si hay posteos nuevos y entran por recibir(). En la muestra se simulan.

function avisos({ crear, boton, parrafo, abrir, vigilar, avisar, usuario, cara, cuando }) {
  const QUE = { audio: 'un audio', imagen: 'una imagen', texto: 'un texto', link: 'un link' }, DURA = 9000, CADA = 45000;
  const bandeja = document.querySelector('#avisos'), posteo = id => POSTEOS.find(p => p.id === id);
  const vivos = () => AVISOS.filter(a => posteo(a.posteo)).sort((a, b) => posteo(b.posteo).fecha - posteo(a.posteo).fecha);   // lo borrado no se muestra
  const sigue = id => SEGUIDOS.includes(id);
  const marcar = l => { l.forEach(a => { a.leido = true; }); datos.leidos(l.map(a => a.posteo)).catch(() => {}); };   // si falla, vuelve a aparecer al entrar
  const leer = a => { marcar([a]); if (a === mostrado) ocultar(); abrir('posteo-' + a.posteo); avisar(); };
  const resumen = a => {
    const p = posteo(a.posteo), u = usuario(p.de);
    return [cara(u), crear('span', {}, crear('b', { textContent: u.alias }), ` publicó ${QUE[p.tipo]}: ${p.nombre}`)];
  };

  /* ---------- El icono al lado de la hora y el cartel ---------- */
  let mostrado = null, reloj = 0;
  const cartel = crear('div', { id: 'cartel-aviso', hidden: true });
  cartel.setAttribute('role', 'status');
  document.body.append(cartel);
  function ocultar() { clearTimeout(reloj); mostrado = null; cartel.hidden = true; cartel.replaceChildren(); }
  const mostrar = a => poner(a, crear('button', { className: 'ver', onclick: () => leer(a) }, ...resumen(a)));
  const decir = texto => poner(null, crear('span', { className: 'ver', textContent: texto }));      // para contar que algo falló
  function poner(a, dentro) {
    clearTimeout(reloj);
    mostrado = a;
    const x = crear('button', { className: 'alto', textContent: '×', title: 'Cerrar el aviso', onclick: ocultar });
    x.setAttribute('aria-label', x.title);
    cartel.hidden = false;
    cartel.replaceChildren(dentro, x);
    reloj = setTimeout(ocultar, DURA);
  }
  bandeja.onclick = () => { ocultar(); abrir('com-avisos'); };
  function pintarBandeja() {
    const n = vivos().filter(a => !a.leido).length, texto = n ? `Avisos: ${n} sin leer` : 'Avisos';
    bandeja.innerHTML = chico('avisos');
    if (n) bandeja.append(crear('b', { textContent: n > 99 ? '99+' : n }));
    bandeja.title = texto;
    bandeja.setAttribute('aria-label', texto);
  }

  // Llegó un posteo nuevo: si es de alguien que se sigue, se avisa.
  function recibir(p) {
    if (posteo(p.id)) return;
    POSTEOS.push(p);
    const a = sigue(p.de) && { posteo: p.id, leido: false };
    if (a) AVISOS.push(a);
    avisar();
    if (a) mostrar(a);
  }

  /* ---------- Solo de la muestra: alguien que sigues publica a los pocos segundos ---------- */
  const esperas = new Map();
  let adentro = false;
  function simular(id) {
    if (sesion.real || !adentro || !NUEVOS[id] || esperas.has(id)) return;
    esperas.set(id, setTimeout(() => {
      esperas.delete(id);
      if (!sigue(id)) return;
      const p = NUEVOS[id]();
      delete NUEVOS[id];          // uno por persona
      recibir({ id: 'n' + Date.now(), de: id, fecha: Date.now(), texto: '', ...p, titulo: p.nombre });
    }, 7000));
  }

  function seguir(u) {
    const cambiar = si => { const i = SEGUIDOS.indexOf(u.id); if (si && i < 0) SEGUIDOS.push(u.id); if (!si && i >= 0) SEGUIDOS.splice(i, 1); avisar(); };
    const si = !sigue(u.id);
    cambiar(si);
    if (si) simular(u.id);
    datos.seguir(u.id, si).catch(e => { cambiar(!si); decir(e.message); });
  }
  let ronda = 0;
  const preguntar = () => { if (!document.hidden) datos.novedades().then(l => l.forEach(recibir), () => {}); };   // sin conexión, se prueba en la próxima
  function entrar() { adentro = true; bandeja.hidden = false; pintarBandeja(); simular(SEGUIDOS[0]); if (sesion.real) ronda = setInterval(preguntar, CADA); }
  function irse() { adentro = false; clearInterval(ronda); bandeja.hidden = true; esperas.forEach(clearTimeout); esperas.clear(); ocultar(); }

  const visores = {
    avisos(o, c) {
      const caja = crear('div', { className: 'avisos campo' }), cuantos = crear('span');
      const todos = boton('Marcar todo como leído', () => { marcar(AVISOS.filter(a => !a.leido)); ocultar(); avisar(); });
      const pintar = () => {
        const l = vivos(), n = l.filter(a => !a.leido).length;
        caja.replaceChildren(...l.map(a => crear('button', { className: a.leido ? '' : 'nuevo', onclick: () => leer(a) }, ...resumen(a), crear('time', { textContent: cuando(posteo(a.posteo).fecha) }))));
        if (!l.length) caja.append(crear('p', { className: 'nada', textContent: 'No hay avisos. Entra en un perfil y toca «Seguir» para enterarte cuando publique.' }));
        cuantos.textContent = n ? `${n} sin leer` : 'Todo leído';
        todos.disabled = !n;
      };
      c.classList.add('gris', 'foro');
      c.replaceChildren(caja, crear('div', { className: 'linea-foro' }, cuantos, todos));
      return vigilar(pintar);
    }
  };
  const obra = id => id === 'com-avisos' ? { id, tipo: 'avisos', nombre: 'Avisos', icono: 'avisos', medida: [360, 300], oculta: true } : undefined;
  return { visores, obra, sigue, seguir, entrar, irse, pintarBandeja, decir };
}
