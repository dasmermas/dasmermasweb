// LAS CUENTAS DE COMUNIDAD: crear usuario, entrar, recuperar la contraseña y borrar la cuenta.
//
// Mientras SERVICIO esté vacío, la página sigue siendo una muestra y nada de esto se usa.
// Las dos cosas que van acá son públicas: lo que protege los datos son los permisos de supabase/tablas.sql.
// La clave es la «publishable» de Supabase. Una clave secreta (sb_secret_...) nunca va en este archivo.
const SERVICIO = { url: 'https://kmqcdbtegzexxgmuuwbm.supabase.co', clave: 'sb_publishable_LmIOq_VuAo-apfgyf1kD_g_KzeNEqap' };

sesion.real = !!SERVICIO.url;
sesion.alEntrar = async () => {};       // foro.js pone acá cómo traer usuarios, posteos y guardados antes de abrir el escritorio

const servicio = (() => {
  const GUARDADA = 'mermas-sesion';     // con qué nombre recuerda el navegador que la persona entró
  const MIME = { mp3: 'audio/mpeg', m4a: 'audio/mp4', mp4: 'audio/mp4', aac: 'audio/aac', wav: 'audio/wav', flac: 'audio/flac',
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp', txt: 'text/plain; charset=utf-8' };
  let pedida = null;
  // La biblioteca de Supabase pesa, así que se baja recién cuando hace falta.
  const base = () => pedida ??= new Promise((listo, falla) => {
    const s = document.createElement('script');
    s.src = 'supabase/cliente-2.121.0.js';
    s.onload = () => listo(supabase.createClient(SERVICIO.url, SERVICIO.clave, { auth: { storageKey: GUARDADA, detectSessionInUrl: false } }));
    s.onerror = () => { pedida = null; s.remove(); falla(new Error('No hay conexión. Prueba de nuevo.')); };
    document.head.append(s);
  });
  // Le pide algo a la función «comunidad». Las acciones están explicadas en supabase/functions/comunidad/index.ts.
  async function pedir(accion, datos = {}) {
    const { data, error } = await (await base()).functions.invoke('comunidad', { body: { accion, ...datos } });
    if (!error) return data;
    const dicho = await error.context?.json?.().catch(() => null);
    throw new Error(dicho?.error || 'No se pudo conectar. Prueba de nuevo.');
  }
  // Sube un archivo y devuelve su clave, que va en la columna archivo del posteo. alAvanzar recibe de 0 a 1.
  async function subir(archivo, tipo, nombre = archivo.name, alAvanzar = () => {}) {
    const { clave, url, mime } = await pedir('subir', { tipo, mime: MIME[nombre.split('.').pop().toLowerCase()], peso: archivo.size });
    await new Promise((bien, mal) => {
      const x = new XMLHttpRequest();
      x.open('PUT', url);
      x.setRequestHeader('Content-Type', mime);
      x.upload.onprogress = e => { if (e.lengthComputable) alAvanzar(e.loaded / e.total); };
      x.onload = () => x.status === 200 ? bien() : mal(new Error('El archivo no se pudo subir. Prueba de nuevo.'));
      x.onerror = () => mal(new Error('Se cortó la conexión mientras subía. Prueba de nuevo.'));
      x.send(archivo.slice(0, archivo.size, mime));
    });
    await pedir('listo', { clave });
    return clave;
  }
  // Direcciones para mostrar o escuchar: { clave: url }. Duran al menos 6 horas.
  async function ver(claves) {
    const urls = {};
    for (let i = 0; i < claves.length; i += 100) Object.assign(urls, (await pedir('ver', { claves: claves.slice(i, i + 100) })).urls);
    return urls;
  }
  const recordada = () => { try { return !!localStorage.getItem(GUARDADA); } catch { return false; } };
  return { base, pedir, subir, ver, recordada };
})();

if (sesion.real) {
  sesion.abierta = servicio.recordada();
  sesion.cambiar = function (si) {
    this.abierta = si;
    if (!si) servicio.base().then(b => b.auth.signOut({ scope: 'local' })).catch(() => {});
  };
}

const REGLAS = [
  'Sube cosas tuyas, o que tengas permiso para compartir.',
  'Trata bien a las demás personas. No se permite acosar, amenazar ni discriminar.',
  'No publiques datos privados de otra persona, ni fotos o audios suyos sin su permiso.',
  'No se permite contenido sexual con menores, ni nada ilegal.',
  'Lo que subes sigue siendo tuyo. Quienes tienen cuenta lo pueden ver, escuchar y descargar.',
  'Quien administra puede borrar lo que no cumpla estas reglas. Para avisar de algo, escribe por Instagram a @dasmermas.'
];
const PRIVACIDAD = [
  'Guardamos tu mail, tu contraseña cifrada, tus alias, lo que publicas, lo que guardas y a quién sigues.',
  'Tu mail no se muestra a otros usuarios. Quien administra lo puede ver, pero no puede ver tu contraseña.',
  'Nadie ve que dos alias son de la misma persona, salvo que los vincules. Quien administra sí lo puede ver.',
  'Las cuentas y los posteos están en Supabase, en Brasil. Los archivos están en Cloudflare y los mails los manda Brevo. No hay publicidad ni vendemos datos.',
  'Solo te escribimos para confirmar tu cuenta o cambiar la contraseña, y con novedades si lo elegiste.',
  'Puedes borrar tu cuenta cuando quieras desde la ventana Comunidad. Se borran también tus alias, tus posteos y tus archivos.'
];

// La ventana Comunidad cuando las cuentas son de verdad. entrar() abre el segundo escritorio.
function ventanaDeCuenta({ crear, boton, parrafo, entrar }) {
  const LARGO = 8;                      // letras como mínimo en la contraseña
  const ALIAS = /^[\p{L}\p{N}_.-]{3,20}$/u;
  const ERRORES = {
    invalid_credentials: 'El mail o la contraseña no coinciden.',
    otp_expired: 'Ese código no es, o ya venció. Pide otro.',
    weak_password: 'Esa contraseña es fácil de adivinar. Prueba con otra.',
    same_password: 'Esa es la contraseña que ya tenías.',
    email_address_invalid: 'Ese mail no parece válido.', validation_failed: 'Ese mail no parece válido.',
    over_email_send_rate_limit: 'Se pidieron muchos mails seguidos. Espera unos minutos.',
    over_request_rate_limit: 'Hubo muchos intentos seguidos. Espera unos minutos.'
  };
  const decir = e => ERRORES[e.code] || (e.code || e.status || e.name?.startsWith('Auth') ? 'Algo falló. Prueba de nuevo en un rato.' : e.message);
  const revisar = ({ data, error }) => { if (error) throw error; return data; };

  return (o, c) => {
    c.classList.add('gris');
    const poner = (...hijos) => { if (c.isConnected) { c.replaceChildren(...hijos); c.scrollTop = 0; } };
    const campo = (texto, name, type, autocomplete, mas = {}) => crear('label', {}, texto, crear('input', { name, type, autocomplete, className: 'campo', required: true, autocapitalize: 'none', spellcheck: false, ...mas }));
    const mail = (valor = '') => campo('Mail', 'mail', 'email', 'username', { value: valor });
    const nueva = texto => campo(texto, 'nueva', 'password', 'new-password', { minLength: LARGO, maxLength: 72 });
    const codigo = () => campo('Código', 'codigo', 'text', 'one-time-code', { inputMode: 'numeric', maxLength: 12 });
    // Un formulario con su botón y su aviso de error. enviar recibe lo escrito; el botón se apaga mientras tanto.
    function formulario(titulo, texto, enviar, ...campos) {
      const aviso = crear('p', { className: 'aviso' }), b = boton(texto);
      aviso.setAttribute('role', 'alert');
      b.type = 'submit';
      const f = crear('form', { noValidate: true }, crear('fieldset', {}, crear('legend', { textContent: titulo }), ...campos, aviso, b));
      f.onsubmit = async e => {
        e.preventDefault();
        if (b.disabled) return;
        const d = Object.fromEntries([...f.elements].filter(x => x.name).map(x => [x.name, x.type === 'checkbox' ? x.checked : x.type === 'password' ? x.value : x.value.trim()]));
        const falta = d.mail !== undefined && !/^\S+@\S+\.\S+$/.test(d.mail) ? 'Escribe tu mail.'
          : d.alias !== undefined && !ALIAS.test(d.alias) ? 'El alias lleva de 3 a 20 letras o números, sin espacios. También puede llevar _ . y -'
          : d.nueva !== undefined && d.nueva.length < LARGO ? `La contraseña lleva ${LARGO} letras o más.`
          : d.contrasena === '' ? 'Escribe tu contraseña.'
          : d.codigo !== undefined && !(d.codigo = d.codigo.replace(/\s/g, '')) ? 'Escribe el código que te llegó.' : '';
        aviso.classList.remove('bien');
        aviso.textContent = falta;
        if (falta) return;
        b.disabled = true;
        b.textContent = 'Un momento...';
        try { await enviar(d, aviso); } catch (e) { aviso.textContent = decir(e); }
        b.disabled = false;
        b.textContent = texto;
      };
      return f;
    }
    const plegado = (titulo, renglones) => crear('details', {}, crear('summary', { textContent: titulo }), crear('ul', {}, ...renglones.map(textContent => crear('li', { textContent }))));
    const fila = (...b) => crear('div', { className: 'fila' }, ...b);

    /* ---------- Entrar y crear ---------- */
    function inicio(aviso = '') {
      poner(...(aviso ? [parrafo(aviso)] : []),
        formulario('Entrar', 'Entrar', async d => {
          const b = await servicio.base(), { error } = await b.auth.signInWithPassword({ email: d.mail, password: d.contrasena });
          if (error?.code === 'email_not_confirmed') { revisar(await b.auth.resend({ type: 'signup', email: d.mail })); return confirmar(d.mail); }
          if (error) throw error;
          await adentro();
        }, mail(), campo('Contraseña', 'contrasena', 'password', 'current-password')),
        fila(boton('Olvidé mi contraseña', olvide)),
        formulario('Crear usuario', 'Crear usuario', async d => {
          const b = await servicio.base();
          if (!revisar(await b.rpc('alias_libre', { nuevo: d.alias }))) throw new Error('Ese alias ya está ocupado.');
          revisar(await b.auth.signUp({ email: d.mail, password: d.nueva, options: { data: { alias: d.alias, novedades: d.novedades } } }));
          confirmar(d.mail);
        }, campo('Alias', 'alias', 'text', 'off', { maxLength: 20 }), mail(), nueva('Contraseña'),
          crear('label', { className: 'tilde' }, crear('input', { type: 'checkbox', name: 'novedades' }), 'Quiero recibir novedades por mail'),
          parrafo('Al crear tu usuario aceptas las reglas.'), plegado('Reglas', REGLAS), plegado('Privacidad', PRIVACIDAD)));
    }
    function confirmar(email) {
      poner(formulario('Confirmar', 'Confirmar', async d => {
        revisar(await (await servicio.base()).auth.verifyOtp({ email, token: d.codigo, type: 'signup' }));
        await adentro();
      }, parrafo(`Te mandamos un código a ${email}. Si no lo ves, mira en el correo no deseado.`), codigo()),
        parrafo('Si ya tenías una cuenta con ese mail, no llega ningún código: vuelve y entra.'),
        fila(boton('Volver', () => inicio()), otroCodigo(async b => b.auth.resend({ type: 'signup', email }))));
    }
    function otroCodigo(mandar) {
      const b = boton('Mandar otro', async () => {
        b.disabled = true;
        try { revisar(await mandar(await servicio.base())); b.textContent = 'Enviado'; } catch (e) { b.textContent = 'Mandar otro'; b.disabled = false; b.parentNode.after(parrafo(decir(e))); }
      });
      return b;
    }

    /* ---------- Recuperar la contraseña ---------- */
    function olvide() {
      const pedir = (b, email) => b.auth.resetPasswordForEmail(email);
      poner(formulario('Recuperar', 'Mandar código', async d => {
        revisar(await pedir(await servicio.base(), d.mail));
        let confirmado = false;         // el código sirve una sola vez, aunque después haya que corregir la contraseña
        poner(formulario('Recuperar', 'Guardar', async x => {
          const b = await servicio.base();
          if (!confirmado) { revisar(await b.auth.verifyOtp({ email: d.mail, token: x.codigo, type: 'recovery' })); confirmado = true; }
          revisar(await b.auth.updateUser({ password: x.nueva }));
          await adentro();
        }, parrafo(`Si ${d.mail} tiene una cuenta, le llegó un código.`), codigo(), nueva('Contraseña nueva')),
          fila(boton('Volver', () => inicio()), otroCodigo(b => pedir(b, d.mail))));
      }, mail()), fila(boton('Volver', () => inicio())));
    }

    /* ---------- Ya entró ---------- */
    // La primera vez crea el alias que eligió al registrarse. Si otra persona lo tomó antes de que confirmara, elige otro.
    async function adentro(ir = true) {
      const b = await servicio.base(), { user } = revisar(await b.auth.getUser());
      const mios = revisar(await b.from('duenos').select('perfil, perfiles(alias)'));
      sesion.mail = user.email;
      if (!mios.length) {
        const pedido = String(user.user_metadata?.alias ?? ''), { error } = ALIAS.test(pedido) ? await b.rpc('crear_alias', { nuevo: pedido }) : { error: { code: '23505' } };
        if (error?.code === '23505') return elegirAlias(pedido);
        if (error) throw error;
        sesion.alias = pedido;
      } else sesion.alias = mios[0].perfiles.alias;
      sesion.abierta = true;
      if (!ir) return yaEstas();
      await sesion.alEntrar();
      if (c.isConnected) entrar();
    }
    function elegirAlias(ocupado) {
      poner(formulario('Elegir alias', 'Listo', async d => {
        const { error } = await (await servicio.base()).rpc('crear_alias', { nuevo: d.alias });
        if (error) throw error.code === '23505' ? new Error('Ese alias ya está ocupado.') : error;
        await adentro();
      }, parrafo(ocupado ? `Alguien tomó «${ocupado}» antes de que confirmaras. Elige otro alias.` : 'Elige el alias con el que te van a ver.'), campo('Alias', 'alias', 'text', 'off', { maxLength: 20 })));
    }
    function yaEstas() {
      const aviso = crear('p', { className: 'aviso' });
      const volver = boton('Volver', async () => {
        volver.disabled = true;
        aviso.textContent = '';
        try { await sesion.alEntrar(); if (c.isConnected) entrar(); } catch (e) { aviso.textContent = decir(e); volver.disabled = false; }
      });
      poner(parrafo(`Ya estás dentro como ${sesion.alias}.`), fila(volver, boton('Mi cuenta', miCuenta)), aviso);
    }
    function miCuenta() {
      poner(parrafo(`Entraste con ${sesion.mail}. Nadie más ve este mail.`),
        fila(boton('Volver', yaEstas), boton('Cerrar sesión', () => { sesion.cambiar(false); inicio(); })),
        formulario('Cambiar contraseña', 'Cambiar', async (d, aviso) => {
          const b = await servicio.base();
          revisar(await b.auth.signInWithPassword({ email: sesion.mail, password: d.contrasena }));
          revisar(await b.auth.updateUser({ password: d.nueva, current_password: d.contrasena }));
          aviso.classList.add('bien');
          aviso.textContent = 'Lista, ya cambió.';
        }, campo('La de ahora', 'contrasena', 'password', 'current-password'), nueva('La nueva')),
        formulario('Borrar la cuenta', 'Borrar para siempre', async d => {
          await servicio.pedir('borrarme', { contrasena: d.contrasena });
          sesion.cambiar(false);
          inicio('Tu cuenta ya no existe.');
        }, parrafo('Se borran tus alias, tus posteos, tus archivos y tus guardados. No se puede deshacer.'), campo('Contraseña', 'contrasena', 'password', 'current-password')));
    }

    if (!sesion.abierta) return inicio();
    poner(parrafo('Un momento...'));
    adentro(false).catch(e => {
      if (e.status === 401 || e.status === 403 || e.name === 'AuthSessionMissingError') { sesion.cambiar(false); inicio('Pasó mucho tiempo. Entra de nuevo.'); }
      else poner(parrafo(decir(e)));
    });
  };
}
