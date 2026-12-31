// EL SEGUNDO ESCRITORIO: lo que se ve al entrar desde Comunidad.
//
// Esto es una MUESTRA. No hay cuentas de verdad: los campos vienen llenos con datos inventados y no se
// pueden editar, para que nadie escriba una clave real. Todo lo de este archivo lo puede ver cualquiera;
// cuando exista el servicio de cuentas, esta lista tiene que llegar desde ahí y salir de este archivo.
//
// Se escribe igual que contenido.js, con más tipos:
//   'puerta': vuelve al primer escritorio
//   'base':   una tabla con buscador (columnas y filas)
//   'canal', 'publicar', 'usuarios', 'perfil': el foro (está en foro.js)

const COMUNIDAD = [
  { id: 'puerta-0000', tipo: 'puerta', nombre: '0000', icono: 'enlace' },
  { id: 'com-canal', tipo: 'canal', nombre: 'Canal', icono: 'carpeta', medida: [440, 500] },
  { id: 'com-publicar', tipo: 'publicar', nombre: 'Publicar', icono: 'apoyo', medida: [360, 370] },
  { id: 'com-usuarios', tipo: 'usuarios', nombre: 'Usuarios', icono: 'comunidad', medida: [360, 360] },
  { id: 'perfil-yo', tipo: 'perfil', de: 'yo', nombre: 'Mi perfil', icono: 'sapo', medida: [380, 420] },
  { id: 'com-convivencia', tipo: 'texto', nombre: 'Convivencia', icono: 'ayuda', medida: [320, 170],
    texto: 'Cualquier incomodidad con un usuario de la comunidad se puede conversar sin problemas en Das Mermas.\n\nQuienes iniciaron el ritual podrán ayudar.' },
  { id: 'com-base', tipo: 'base', nombre: 'Base de datos', icono: 'molecula',
    columnas: ['Nombre', 'Tipo', 'Año'],
    filas: [
      ['Canción de ejemplo', 'Canción', '2024'], ['Otra canción de ejemplo', 'Canción', '2025'],
      ['Video de ejemplo', 'Video', '2025'], ['Foto de ejemplo', 'Foto', '2023'],
      ['Serie de fotos de ejemplo', 'Foto', '2026'], ['Texto de ejemplo', 'Texto', '2024'],
      ['Ruido de ejemplo', 'Ruido', '2026'], ['Stem de ejemplo', 'Stem', '2026']
    ] },
  { id: 'com-documentos', tipo: 'carpeta', nombre: 'Documentos' },
  { id: 'com-ejemplo', tipo: 'texto', nombre: 'Texto de ejemplo', carpeta: 'com-documentos', texto: 'Acá iría un documento que solo se lee desde adentro.' }
];

// Las personas del foro, todas inventadas. cara: el nombre de un dibujo de iconos.js.
const USUARIOS = [
  { id: 'yo', alias: 'ejemplo', sobre: 'Este es tu perfil de muestra.', cara: 'sapo', desde: 'diciembre de 2026' },
  { id: 'u1', alias: 'ostra_mutante', sobre: 'Grabo motores y heladeras.', cara: 'ostra', desde: 'marzo de 2026' },
  { id: 'u2', alias: 'cinta.vieja', sobre: 'Samples de casete.', cara: 'discos', desde: 'mayo de 2026' },
  { id: 'u3', alias: 'pixelina', sobre: 'Imágenes rotas a propósito.', cara: 'arana', desde: 'julio de 2026' },
  { id: 'u4', alias: 'tostador3000', sobre: 'Junto links útiles.', cara: 'tostadora', desde: 'octubre de 2026' }
];

// Los archivos de la muestra viven en la memoria de esta pestaña: dirección -> archivo.
const ENMEMORIA = new Map();
function enMemoria(archivo) { const url = URL.createObjectURL(archivo); ENMEMORIA.set(url, archivo); return url; }

// Los posteos del foro, también inventados. tipo: 'audio' | 'imagen' | 'link'. Hasta 140 letras de texto.
const haceHoras = h => Date.now() - h * 3600000;
const POSTEOS = [
  { id: 'p1', de: 'u1', tipo: 'audio', fecha: haceHoras(.4), nombre: 'heladera-en-re.wav', url: audioDeMuestra('zumbido'), texto: 'La heladera de la cocina, bajada una octava. Úsenla.' },
  { id: 'p2', de: 'u3', tipo: 'imagen', fecha: haceHoras(3), nombre: 'interferencia.png', url: imagenDeMuestra(7), texto: '' },
  { id: 'p3', de: 'u4', tipo: 'link', fecha: haceHoras(9), nombre: 'archive.org', url: 'https://archive.org/details/audio', texto: 'Archivo de audio enorme para buscar samples.' },
  { id: 'p4', de: 'u2', tipo: 'audio', fecha: haceHoras(27), nombre: 'golpes-casete.wav', url: audioDeMuestra('golpes'), texto: 'Loop de batería, 100 bpm.' },
  { id: 'p5', de: 'u3', tipo: 'imagen', fecha: haceHoras(75), nombre: 'tejido.png', url: imagenDeMuestra(12), texto: 'Fondo libre para quien lo quiera.' },
  { id: 'p6', de: 'u4', tipo: 'link', fecha: haceHoras(130), nombre: 'freesound.org', url: 'https://freesound.org/', texto: 'Sonidos subidos por la gente. Miren la licencia de cada uno.' }
];

// Los archivos de ejemplo se fabrican en el momento, para no cargar material de nadie.
function audioDeMuestra(cual) {
  const F = 11025, n = F * (cual === 'golpes' ? 4.8 : 6), b = new DataView(new ArrayBuffer(44 + n * 2));
  const letras = (i, t) => [...t].forEach((l, k) => b.setUint8(i + k, l.charCodeAt()));
  letras(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); letras(8, 'WAVEfmt '); b.setUint32(16, 16, true);
  b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, F, true); b.setUint32(28, F * 2, true);
  b.setUint16(32, 2, true); b.setUint16(34, 16, true); letras(36, 'data'); b.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) {
    const t = i / F, v = f => Math.sin(2 * Math.PI * f * t);
    let s;
    if (cual === 'zumbido') s = (v(73.4) + v(110.4) * .6 + v(147.6) * .4 + v(293) * .2 * v(.5)) * .3 * (.6 + .4 * v(.33)) * Math.min(1, t, 6 - t);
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
  return l.toDataURL();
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
