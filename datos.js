// DE DÓNDE SALEN Y DÓNDE SE GUARDAN LAS COSAS DE COMUNIDAD.
//
// Las ventanas leen siempre de las mismas listas: USUARIOS, POSTEOS, GUARDADOS, SEGUIDOS y AVISOS.
// En la muestra vienen hechas en comunidad.js y los cambios quedan solo en la memoria de la pestaña.
// Con cuentas de verdad (cuenta.js), cargar() las llena desde la base al entrar, y cada cambio se guarda ahí.
// Todo lo que falla tira un Error con un texto para mostrar.
const datos = (() => {
  const REAL = sesion.real, POR_VEZ = 1000;
  const base = () => servicio.base();
  function revisar({ data, error }) {
    if (!error) return data;
    if (error.code !== '23505') console.error(error);
    throw Object.assign(new Error('No se pudo guardar. Mira tu conexión y prueba de nuevo.'), { code: error.code });
  }
  const llenar = (lista, nueva) => lista.splice(0, lista.length, ...nueva);
  // Trae una tabla entera, de a mil renglones.
  async function todo(pedido) {
    const l = [];
    for (let i = 0; ; i += POR_VEZ) {
      const t = revisar(await pedido().range(i, i + POR_VEZ - 1));
      l.push(...t);
      if (t.length < POR_VEZ) return l;
    }
  }

  /* ---------- De la base a las listas ---------- */
  const PERFIL = 'id, alias, sobre, cara, foto, vinculado, creado, links(url, icono, orden)';
  const POSTEO = 'id, perfil, tipo, titulo, nombre, categoria, texto, url, archivo, original, principio, picos, duracion, creado';
  let mios = new Set(), ultimo = '', admin = false;
  function aUsuario(r) {
    let cara = r.cara;
    if (r.foto) ICONOS[cara = 'foto-' + r.id] = r.foto;       // la base solo deja pasar PNG de esas medidas
    else if (!ICONOS[cara]) cara = 'sapo';
    return { id: r.id, cuenta: mios.has(r.id) ? 'yo' : r.id, alias: r.alias, sobre: r.sobre, cara, foto: r.foto || undefined, vinculado: r.vinculado,
      desde: new Date(r.creado).toLocaleDateString('es', { month: 'long', year: 'numeric' }), links: r.links.sort((a, b) => a.orden - b.orden).map(({ url, icono }) => ({ url, icono })) };
  }
  function aPosteo(r) {
    if (r.creado > ultimo) ultimo = r.creado;
    return { id: r.id, de: r.perfil, tipo: r.tipo, titulo: r.titulo, nombre: r.nombre, categoria: r.categoria, texto: r.texto, url: r.url || '', archivo: r.archivo || undefined,
      original: r.original || undefined, cuerpo: r.principio ?? undefined, picos: r.picos || undefined, duracion: r.duracion || undefined, fecha: Date.parse(r.creado) };
  }
  // Los guardados, y cómo estaban la última vez que coincidieron con la base.
  let antes = new Map();
  const foto = g => ({ tipo: g.tipo, nombre: g.nombre, en: g.en, ref: g.ref, posteos: g.posteos && [...g.posteos] });
  async function traerGuardados(b) {
    const [l, pistas] = await Promise.all([todo(() => b.from('guardados').select('id, tipo, nombre, en, posteo, perfil, fija').order('id')),
      todo(() => b.from('pistas').select('lista, posteo, orden').order('lista').order('orden').order('posteo'))]);
    return l.map(r => ({ id: r.id, tipo: r.tipo, nombre: r.nombre || undefined, en: r.en || '', ...(r.fija ? { fija: true } : {}), ...(r.posteo || r.perfil ? { ref: r.posteo || r.perfil } : {}),
      ...(r.tipo === 'lista' ? { posteos: pistas.filter(p => p.lista === r.id).map(p => p.posteo) } : {}) }));
  }
  function ponerGuardados(l) { llenar(GUARDADOS, l); antes = new Map(l.map(g => [g.id, foto(g)])); }

  // Llena las listas. Devuelve los id de los alias propios.
  async function cargar() {
    const b = await base();
    try {
      const [duenos, posteos, guardados, seguidos, avisos, es] = await Promise.all([
        b.from('duenos').select('perfil').then(revisar),
        todo(() => b.from('posteos').select(POSTEO).order('creado', { ascending: false }).order('id')),
        traerGuardados(b),
        todo(() => b.from('seguidos').select('perfil').order('perfil')),
        b.from('avisos').select('posteo, leido').order('creado', { ascending: false }).limit(200).then(revisar),
        b.rpc('es_admin').then(revisar)]);
      // Los perfiles van al final, así están los de todos los posteos.
      const perfiles = await todo(() => b.from('perfiles').select(PERFIL).order('id'));
      mios = new Set(duenos.map(d => d.perfil));
      admin = es;
      ultimo = '';
      const ids = new Set(perfiles.map(p => p.id));
      llenar(USUARIOS, perfiles.map(aUsuario));
      llenar(POSTEOS, posteos.filter(p => ids.has(p.perfil)).map(aPosteo));
      llenar(SEGUIDOS, seguidos.map(s => s.perfil));
      llenar(AVISOS, avisos);
      ponerGuardados(guardados);
      return USUARIOS.filter(u => mios.has(u.id)).map(u => u.id);
    } catch (e) { throw e.code !== undefined ? new Error('No se pudo cargar Comunidad. Prueba de nuevo.') : e; }
  }
  // Lo que se publicó desde la última vez.
  async function novedades() {
    const b = await base();
    let pedido = b.from('posteos').select(POSTEO).order('creado').limit(100);
    if (ultimo) pedido = pedido.gt('creado', ultimo);
    const l = revisar(await pedido), faltan = [...new Set(l.map(p => p.perfil))].filter(id => !USUARIOS.some(u => u.id === id));
    if (faltan.length) USUARIOS.push(...revisar(await b.from('perfiles').select(PERFIL).in('id', faltan)).map(aUsuario));
    return l.map(aPosteo).filter(p => !POSTEOS.some(q => q.id === p.id) && USUARIOS.some(u => u.id === p.de));
  }

  /* ---------- Archivos: la dirección de cada uno se pide recién cuando hace falta y vence a las horas ---------- */
  const alDia = p => !p.archivo || (!!p.url && Date.now() < p.vence);
  let juntos = null;
  function url(p) {
    if (alDia(p)) return Promise.resolve(p.url);
    // Las que se piden a la vez van en un solo pedido.
    juntos ??= { claves: new Set(), todas: new Promise(r => setTimeout(r, 30)).then(() => { const c = [...juntos.claves]; juntos = null; return servicio.ver(c); }) };
    juntos.claves.add(p.archivo);
    return juntos.todas.then(urls => {
      if (!urls[p.archivo]) throw new Error('Ese archivo ya no está.');
      p.vence = Date.now() + 5 * 3600000;
      return p.url = urls[p.archivo];
    });
  }
  async function cuerpo(p) {      // las listas traen solo el principio de cada texto
    if (!REAL || p.entero) return p.cuerpo;
    p.cuerpo = revisar(await (await base()).from('posteos').select('cuerpo').eq('id', p.id).single()).cuerpo;
    p.entero = true;
    return p.cuerpo;
  }

  /* ---------- Cambios ---------- */
  // archivo: el que se sube, o null si es un link. alAvanzar recibe de 0 a 1.
  async function publicar(p, archivo, alAvanzar) {
    if (!REAL) { const nuevo = { ...p, id: 'p' + Date.now(), fecha: Date.now() }; POSTEOS.push(nuevo); return nuevo; }
    const clave = archivo ? await servicio.subir(archivo, p.tipo, p.original, alAvanzar) : null, link = p.tipo === 'link';
    const r = revisar(await (await base()).from('posteos').insert({ perfil: p.de, tipo: p.tipo, titulo: p.titulo, nombre: p.nombre, categoria: p.categoria, texto: p.texto,
      url: link ? p.url : null, archivo: clave, original: link ? null : p.original, cuerpo: p.tipo === 'texto' ? p.cuerpo : null,
      picos: p.picos ? p.picos.map(n => Math.round(n * 100) / 100) : null, duracion: p.duracion || null }).select(POSTEO).single());
    // No se toca ultimo: si alguien publicó justo antes, todavía falta traerlo.
    const hasta = ultimo, nuevo = aPosteo(r);
    ultimo = hasta;
    if (p.tipo === 'texto') Object.assign(nuevo, { cuerpo: p.cuerpo, entero: true });
    if (!POSTEOS.some(q => q.id === nuevo.id)) POSTEOS.push(nuevo);
    return nuevo;
  }
  async function borrar(p) {
    if (REAL) {
      if (!revisar(await (await base()).from('posteos').delete().eq('id', p.id).select('id')).length) throw new Error('Ese posteo no se pudo borrar.');
      if (p.archivo) servicio.pedir('limpiar').catch(() => {});
    }
    const i = POSTEOS.findIndex(q => q.id === p.id);
    if (i >= 0) POSTEOS.splice(i, 1);
  }
  // u: el alias que se edita, o null para crear otro. d: alias, sobre, cara, foto, vinculado y links.
  async function guardarAlias(u, d) {
    if (!REAL) {
      if (u) return Object.assign(u, d);
      USUARIOS.push({ id: 'a' + Date.now(), cuenta: 'yo', desde: new Date().toLocaleDateString('es', { month: 'long', year: 'numeric' }), ...d });
      return USUARIOS.at(-1);
    }
    const b = await base(), ocupado = e => { throw e.code === '23505' ? new Error('Ese alias ya está en uso.') : e; };
    let id = u?.id;
    if (!u) {
      try { id = revisar(await b.rpc('crear_alias', { nuevo: d.alias })); } catch (e) { ocupado(e); }
      mios.add(id);
    }
    let mal = null;
    try {
      revisar(await b.from('perfiles').update({ alias: d.alias, sobre: d.sobre, cara: d.foto ? 'sapo' : d.cara, foto: d.foto || null, vinculado: d.vinculado }).eq('id', id));
      revisar(await b.rpc('guardar_links', { p: id, nuevos: d.links }));
    } catch (e) { mal = e; }
    if (mal && u) ocupado(mal);
    const r = aUsuario(revisar(await b.from('perfiles').select(PERFIL).eq('id', id).single()));
    if (u) return Object.assign(u, r);
    USUARIOS.push(r);
    return r;
  }
  async function vinculados(u) {  // los otros alias de la misma persona, si ella los muestra
    const l = revisar(await (await base()).rpc('vinculados', { p: u.id }).select('id')).map(x => x.id);
    USUARIOS.forEach(x => { if (l.includes(x.id)) x.cuenta = u.cuenta; });
  }
  async function seguir(id, si) {
    if (!REAL) return;
    const t = (await base()).from('seguidos');
    try { revisar(si ? await t.insert({ perfil: id }) : await t.delete().eq('perfil', id)); } catch (e) { if (e.code !== '23505') throw e; }   // ya lo seguía desde otro lado
  }
  async function leidos(posteos) {
    if (!REAL || !posteos.length) return;
    const b = await base();
    for (let i = 0; i < posteos.length; i += 100) revisar(await b.from('avisos').update({ leido: true }).in('posteo', posteos.slice(i, i + 100)));
  }

  // Los guardados cambian de muchas maneras: se compara cómo están con cómo estaban y se guarda la diferencia.
  let turno = Promise.resolve();
  async function emparejar() {
    const b = await base(), t = b.from.bind(b), ahora = new Map(GUARDADOS.map(g => [g.id, foto(g)]));
    const sumar = async id => {
      const g = ahora.get(id);
      if (!g || antes.has(id)) return;
      if (g.en) await sumar(g.en);              // primero la carpeta que la contiene
      revisar(await t('guardados').insert({ id, tipo: g.tipo, nombre: g.nombre || null, en: g.en || null, posteo: g.tipo === 'posteo' ? g.ref : null, perfil: g.tipo === 'usuario' ? g.ref : null }));
      antes.set(id, { ...g, posteos: g.posteos && [] });
    };
    for (const id of ahora.keys()) await sumar(id);
    for (const [id, g] of ahora) {
      const a = antes.get(id);
      if (a.nombre !== g.nombre || a.en !== g.en) { revisar(await t('guardados').update({ nombre: g.nombre || null, en: g.en || null }).eq('id', id)); Object.assign(a, { nombre: g.nombre, en: g.en }); }
      if (g.posteos && a.posteos.join() !== g.posteos.join()) {
        const fuera = a.posteos.filter(p => !g.posteos.includes(p)), nuevos = g.posteos.filter(p => !a.posteos.includes(p));
        if (fuera.length) revisar(await t('pistas').delete().eq('lista', id).in('posteo', fuera));
        if (nuevos.length) revisar(await t('pistas').insert(nuevos.map(p => ({ lista: id, posteo: p, orden: g.posteos.indexOf(p) }))));
        // El orden es el lugar en la lista: se corrige solo en las que se movieron.
        for (const [i, p] of g.posteos.entries()) if (a.posteos.includes(p) && a.posteos.indexOf(p) !== i) revisar(await t('pistas').update({ orden: i }).eq('lista', id).eq('posteo', p));
        a.posteos = g.posteos;
      }
    }
    for (const id of [...antes.keys()]) if (!ahora.has(id)) { revisar(await t('guardados').delete().eq('id', id)); antes.delete(id); }
  }
  // De a uno por vez. Si falla, se vuelve a lo que dice la base.
  function guardados() {
    if (!REAL) return Promise.resolve();
    const esta = turno.then(emparejar).catch(async e => { try { ponerGuardados(await traerGuardados(await base())); } catch {} throw e; });
    turno = esta.catch(() => {});
    return esta;
  }
  const nuevoId = () => REAL ? crypto.randomUUID() : 'n' + Date.now() + Math.random().toString(36).slice(2, 6);
  const fija = nombre => GUARDADOS.find(g => g.fija && g.nombre === nombre)?.id || '';

  return { cargar, novedades, alDia, url, cuerpo, publicar, borrar, guardarAlias, vinculados, seguir, leidos, guardados, nuevoId, fija, get admin() { return admin; } };
})();
