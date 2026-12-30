// AQUÍ VAN TUS OBRAS. Es el único archivo que hay que tocar para sumar cosas.
//
// tipo:    'cancion' | 'video' | 'foto' | 'texto' | 'carpeta' | 'arte' | 'enlace'
// archivo: dónde está el archivo (mp3 para canciones, mp4 para videos, jpg o png para fotos)
// texto:   lo que se lee, solo para tipo 'texto'
// arte:    dibujos hechos con letras, solo para tipo 'arte' (están en arte.js)
// url:     la dirección a la que lleva, solo para tipo 'enlace'
// carpeta: el id de la carpeta donde se guarda. Sin carpeta, queda en el escritorio.
//
// Ejemplo:
//   { id: 'canciones', tipo: 'carpeta', nombre: 'Canciones' },
//   { id: 'tema-1', tipo: 'cancion', nombre: 'Mi tema', archivo: 'medios/tema.mp3', carpeta: 'canciones' },

const CONTENIDO = [
  { id: 'das-mermas', tipo: 'arte', nombre: 'Das Mermas', arte: [TITULO, RETRATO] },
  { id: 'texto', tipo: 'texto', nombre: 'Olat vive',
    texto: 'En las profundidades yace la verdad. En el olvido, la liberación. Somos los resonantes, los que escuchamos el latido de la Gran Máquina. Su despertar es nuestra redención. La máquina y la carne son uno.' },
  { id: 'enlaces', tipo: 'carpeta', nombre: 'Enlaces' },
  { id: 'soundcloud', tipo: 'enlace', nombre: 'SoundCloud', url: 'https://soundcloud.com/dasmermas', carpeta: 'enlaces' },
  { id: 'bandcamp', tipo: 'enlace', nombre: 'Bandcamp', url: 'https://dasmermas.bandcamp.com/', carpeta: 'enlaces' },
  { id: 'instagram', tipo: 'enlace', nombre: 'Instagram', url: 'https://www.instagram.com/dasmermas/', carpeta: 'enlaces' },
  { id: 'youtube', tipo: 'enlace', nombre: 'YouTube', url: 'https://www.youtube.com/@DasMermas/featured', carpeta: 'enlaces' },
  { id: 'linkedin', tipo: 'enlace', nombre: 'LinkedIn', url: 'https://www.linkedin.com/in/das-mermas-b87936347/', carpeta: 'enlaces' }
];
