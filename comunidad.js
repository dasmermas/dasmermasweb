// EL SEGUNDO ESCRITORIO: lo que se ve al entrar desde Comunidad.
//
// Esto es una MUESTRA. No hay cuentas de verdad: los campos vienen llenos con datos inventados y no se
// pueden editar, para que nadie escriba una clave real. Todo lo de este archivo lo puede ver cualquiera;
// cuando exista el servicio de cuentas, esta lista tiene que llegar desde ahí y salir de este archivo.
//
// Se escribe igual que contenido.js, con más tipos:
//   'puerta': vuelve al primer escritorio
//   'portal', 'publicar', 'usuarios', 'perfil', 'base': el foro (está en foro.js). La base se arma sola con los posteos.
//   'guardados': la carpeta de cada persona (está en guardados.js)

const COMUNIDAD = [
  { id: 'puerta-0000', tipo: 'puerta', nombre: '0000', icono: 'enlace' },
  { id: 'com-portal', tipo: 'portal', nombre: 'Portal', icono: 'canal', medida: [440, 500] },
  { id: 'com-publicar', tipo: 'publicar', nombre: 'Publicar', icono: 'apoyo', medida: [380, 490] },
  { id: 'com-usuarios', tipo: 'usuarios', nombre: 'Usuarios', icono: 'comunidad', medida: [360, 360] },
  { id: 'mi-perfil', tipo: 'perfil', nombre: 'Mi perfil', icono: 'sapo', medida: [380, 420] },
  { id: 'com-guardados', tipo: 'guardados', nombre: 'Guardados', icono: 'carpeta', medida: [380, 340] },
  { id: 'com-base', tipo: 'base', nombre: 'Base de datos', icono: 'molecula', medida: [580, 400] }
];

// Los alias del foro, todos inventados. cara: el nombre de un dibujo de iconos.js.
// Quien sube una foto tiene además foto: [32 píxeles, 16 píxeles], el icono que arma retrato.js.
// cuenta: de quién es. Los alias de una misma cuenta (el mismo mail) se ven
// vinculados entre sí solo si los dos tienen vinculado: true.
const USUARIOS = [
  { id: 'yo', cuenta: 'yo', alias: 'ejemplo', sobre: 'Este es tu perfil de muestra.', cara: 'sapo', desde: 'diciembre de 2026',
    links: [{ url: 'https://dasmermas.bandcamp.com/', icono: 'cd_audio_cd' }, { url: 'https://www.instagram.com/dasmermas/', icono: 'camera' },
      { url: 'https://open.spotify.com/', icono: 'loudspeaker_rays' }, { url: 'https://www.behance.net/', icono: 'kodak_imaging' }] },
  { id: 'u1', cuenta: 'a', vinculado: true, alias: 'ostra_mutante', sobre: 'Grabo motores y heladeras.', cara: 'ostra', desde: 'marzo de 2026' },
  { id: 'u2', cuenta: 'a', vinculado: true, alias: 'cinta.vieja', sobre: 'Samples de casete.', cara: 'discos', desde: 'mayo de 2026' },
  { id: 'u3', cuenta: 'b', alias: 'pixelina', sobre: 'Imágenes rotas a propósito.', cara: 'arana', desde: 'julio de 2026' },
  { id: 'u4', cuenta: 'c', alias: 'tostador3000', sobre: 'Junto links útiles.', cara: 'tostadora', desde: 'octubre de 2026' },
  { id: 'u5', cuenta: 'd', alias: 'renglon_torcido', sobre: 'Escribo cortito.', cara: 'pez', desde: 'noviembre de 2026' }
];

// Los archivos de la muestra viven en la memoria de esta pestaña: dirección -> archivo.
const ENMEMORIA = new Map();
function enMemoria(archivo) { const url = URL.createObjectURL(archivo); ENMEMORIA.set(url, archivo); return url; }

// Los posteos del foro, también inventados. tipo: 'audio' | 'imagen' | 'texto' | 'link'. Hasta 140 letras de descripción, en texto.
// Los de tipo 'texto' son un archivo .txt como cualquier otro; cuerpo es lo que dice, para mostrarlo y buscarlo.
// categoria: una de las de su tipo, en CATEGORIAS.
const CATEGORIAS = {
  audio: ['Canción', 'Sample', 'Loop', 'Grabación de campo', 'Voz', 'Otro audio'],
  imagen: ['Foto', 'Dibujo', 'Collage', 'Textura', 'Otra imagen'],
  texto: ['Poema', 'Cuento', 'Letra de canción', 'Ensayo', 'Nota', 'Otro texto'],
  link: ['Herramienta', 'Archivo y biblioteca', 'Música', 'Video', 'Lectura', 'Otro link']
};
const ICONO_DE = { audio: 'cancion', imagen: 'foto', texto: 'texto', link: 'enlace' };
const haceHoras = h => Date.now() - h * 3600000;
const POSTEOS = [
  { id: 'p1', de: 'u1', tipo: 'audio', fecha: haceHoras(.4), nombre: 'Heladera en re', categoria: 'Grabación de campo', url: audioDeMuestra('zumbido'), texto: 'La heladera de la cocina, bajada una octava. Úsenla.' },
  { id: 'p2', de: 'u3', tipo: 'imagen', fecha: haceHoras(3), nombre: 'Interferencia', categoria: 'Collage', url: imagenDeMuestra(7), texto: '' },
  { id: 'p3', de: 'u4', tipo: 'link', fecha: haceHoras(9), nombre: 'Audio de Internet Archive', categoria: 'Archivo y biblioteca', url: 'https://archive.org/details/audio', texto: 'Archivo de audio enorme para buscar samples.' },
  { id: 'p4', de: 'u2', tipo: 'audio', fecha: haceHoras(27), nombre: 'Golpes de casete', categoria: 'Loop', url: audioDeMuestra('golpes'), texto: 'Loop de batería, 100 bpm.' },
  { id: 'p5', de: 'u3', tipo: 'imagen', fecha: haceHoras(75), nombre: 'Tejido', categoria: 'Textura', url: imagenDeMuestra(12), texto: 'Fondo libre para quien lo quiera.' },
  { id: 'p6', de: 'u4', tipo: 'link', fecha: haceHoras(130), nombre: 'Freesound', categoria: 'Archivo y biblioteca', url: 'https://freesound.org/', texto: 'Sonidos subidos por la gente. Miren la licencia de cada uno.' }
];

// Unos cuantos más, para que haya qué escuchar en cola y más de una página.
[['u2', 'audio', 'campanas', 'Campanas de lata', 'Sample', 150], ['u3', 'imagen', 23, 'Mosaico', 'Textura', 170], ['u1', 'audio', 'viento', 'Viento en la ventana', 'Grabación de campo', 200],
  ['u2', 'audio', 'arpegio', 'Arpegio de juguete', 'Loop', 260], ['u3', 'imagen', 31, 'Ruido blanco', 'Collage', 300], ['u1', 'imagen', 44, 'Placa', 'Foto', 340]
].forEach(([de, tipo, cual, nombre, categoria, h], i) => POSTEOS.push({ id: 'p' + (7 + i), de, tipo, fecha: haceHoras(h), nombre, categoria, url: tipo === 'audio' ? audioDeMuestra(cual) : imagenDeMuestra(cual), texto: '' }));

const textoDeMuestra = (nombre, cuerpo) => ({ tipo: 'texto', nombre, cuerpo, url: enMemoria(archivoDeTexto(cuerpo)) });
POSTEOS.push(
  { id: 'p13', de: 'u5', fecha: haceHoras(14), categoria: 'Poema', texto: 'Para leer con la heladera prendida.',
    ...textoDeMuestra('Dos de la mañana', 'La heladera habla sola.\nYo le contesto bajito\npara no despertar al horno.\n\nDice que el frío es un trabajo.\nDice que nadie le pregunta.\n\nLe pregunto.\nSe apaga.') },
  { id: 'p14', de: 'u1', fecha: haceHoras(96), categoria: 'Nota', texto: '',
    ...textoDeMuestra('Ruidos que me faltan', 'Lista de ruidos para grabar:\n\n- El ascensor cuando frena entre dos pisos.\n- Una bolsa de arroz cayendo de a poco.\n- El tren visto desde abajo del puente.\n- La persiana del kiosco a las siete.\n- Alguien que busca las llaves y no las encuentra.\n- El zumbido del cartel de la farmacia.\n- Un ventilador con una hoja seca adentro.\n- El lavarropas en la última vuelta.\n- Una radio mal sintonizada en otro cuarto.\n\nSi alguien ya grabó alguno, que lo suba.') }
);

// A quién sigue la persona que entró y sus avisos. Explicado en avisos.js.
const SEGUIDOS = ['u1', 'u3'];
const AVISOS = [{ posteo: 'p1', leido: false }, { posteo: 'p5', leido: true }];
// Solo de la muestra: lo que publica cada uno a los pocos segundos de seguirlo, para ver cómo llega un aviso.
const NUEVOS = {
  u1: () => ({ tipo: 'audio', nombre: 'Motor de ascensor', categoria: 'Grabación de campo', url: audioDeMuestra('zumbido') }),
  u2: () => ({ tipo: 'audio', nombre: 'Casete mojado', categoria: 'Loop', url: audioDeMuestra('golpes') }),
  u3: () => ({ tipo: 'imagen', nombre: 'Estática', categoria: 'Textura', url: imagenDeMuestra(58) }),
  u4: () => ({ tipo: 'link', nombre: 'Wikimedia Commons', categoria: 'Archivo y biblioteca', url: 'https://commons.wikimedia.org/' }),
  u5: () => ({ categoria: 'Poema', ...textoDeMuestra('Persiana', 'Baja de golpe\nla persiana del kiosco.\nLa calle aplaude.') })
};

// titulo es opcional. nombre es lo que se ve en las listas: el título o, si no hay, el archivo o la página.
POSTEOS.forEach(p => { p.titulo = p.nombre; });
Object.assign(POSTEOS[1], { titulo: '', nombre: 'interferencia' });     // uno sin título, para ver cómo queda

// Lo que guardó la persona que entró. Cómo se escribe cada cosa está explicado en guardados.js.
const GUARDADOS = [
  { id: 'g-posteos', tipo: 'carpeta', nombre: 'Posteos', en: '', fija: true },
  { id: 'g-listas', tipo: 'carpeta', nombre: 'Playlists', en: '', fija: true },
  { id: 'g-usuarios', tipo: 'carpeta', nombre: 'Usuarios', en: '', fija: true },
  { id: 'g1', tipo: 'carpeta', nombre: 'Para samplear', en: '' },
  { id: 'g2', tipo: 'lista', nombre: 'Máquinas', en: 'g-listas', posteos: ['p1', 'p4', 'p7'] },
  { id: 'g3', tipo: 'posteo', ref: 'p3', en: 'g-posteos' },
  { id: 'g4', tipo: 'posteo', ref: 'p4', en: 'g1' },
  { id: 'g5', tipo: 'usuario', ref: 'u1', en: 'g-usuarios' }
];

// Lo que se escribe en la página se guarda como .txt. La marca del principio hace que las tildes se lean bien en todos lados.
function archivoDeTexto(cuerpo) { return new Blob(['\uFEFF' + cuerpo], { type: 'text/plain;charset=utf-8' }); }

// Los archivos de ejemplo se fabrican en el momento, para no cargar material de nadie.
function audioDeMuestra(cual) {
  const F = 11025, n = F * (cual === 'golpes' ? 4.8 : 6), b = new DataView(new ArrayBuffer(44 + n * 2));
  const letras = (i, t) => [...t].forEach((l, k) => b.setUint8(i + k, l.charCodeAt()));
  letras(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); letras(8, 'WAVEfmt '); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, F, true); b.setUint32(28, F * 2, true);
  b.setUint16(32, 2, true); b.setUint16(34, 16, true); letras(36, 'data'); b.setUint32(40, n * 2, true);
  let aire = 0;
  for (let i = 0; i < n; i++) {
    const t = i / F, v = f => Math.sin(2 * Math.PI * f * t);
    let s;
    if (cual === 'zumbido') s = (v(73.4) + v(110.4) * .6 + v(147.6) * .4 + v(293) * .2 * v(.5)) * .3 * (.6 + .4 * v(.33)) * Math.min(1, t, 6 - t);
    else if (cual === 'campanas') { const d = t % 1.5, f = [523, 392, 659, 440][Math.floor(t / 1.5)]; s = (v(f) + v(f * 2.76) * .5 + v(f * 5.4) * .25) * .35 * Math.exp(-d * 3); }
    else if (cual === 'viento') { aire += (Math.random() * 2 - 1 - aire) * (.03 + .025 * v(.21)); s = aire * 2.4 * Math.min(1, t, 6 - t); }
    else if (cual === 'arpegio') { const d = t % .2, f = 220 * 2 ** ([0, 3, 7, 10, 12, 10, 7, 3][Math.floor(t / .2) % 8] / 12); s = Math.sign(v(f)) * .2 * Math.exp(-d * 9); }
    else {
      const paso = Math.floor(t / .3) % 8, d = t % .3;   // corcheas a 100 bpm
      s = (Math.random() - .5) * .25 * Math.exp(-d * 60);
      if ([0, 3, 4].includes(paso)) s += Math.sin(2 * Math.PI * (50 * d - 5 * Math.exp(-d * 30))) * Math.exp(-d * 12) * .7;
      if ([2, 6].includes(paso)) s += (Math.random() - .5) * Math.exp(-d * 18) * .8;
    }
    b.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 32000, true);
  }
  return enMemoria(new Blob([b], { type: 'audio/wav' }));
}
function imagenDeMuestra(k) {
  const l = document.createElement('canvas'), x = l.getContext('2d');
  l.width = 480; l.height = 300;
  const colores = ['#000', '#c3ff00', '#808080', '#fff', '#d4d0c8'];
  for (let i = 0; i < 60; i++) for (let j = 0; j < 38; j++) {
    x.fillStyle = colores[((i * j) ^ (i * k >> 2) ^ (j + k)) % 11 % 5];
    x.fillRect(i * 8, j * 8, 8, 8);
  }
  return enMemoria(new Blob([Uint8Array.from(atob(l.toDataURL().split(',')[1]), c => c.charCodeAt(0))], { type: 'image/png' }));
}

// Si la persona ya entró. En la muestra se recuerda solo en este navegador.
const sesion = {
  mail: 'ejemplo@dasmermas.org',
  alias: 'ejemplo',   // el nombre que ven los demás; el mail no se muestra a nadie
  abierta: false,
  cambiar(si) {
    this.abierta = si;
    try { si ? localStorage.setItem('muestra-sesion', '1') : localStorage.removeItem('muestra-sesion'); } catch {}
  }
};
try { sesion.abierta = localStorage.getItem('muestra-sesion') === '1'; } catch {}
