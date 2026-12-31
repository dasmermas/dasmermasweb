// AQUÍ VAN TUS OBRAS. Es el único archivo que hay que tocar para sumar cosas.
//
// tipo:    'cancion' | 'video' | 'foto' | 'texto' | 'carpeta' | 'arte' | 'enlace' | 'comunidad' | 'buscaminas' | 'pitch'
// archivo: dónde está el archivo (mp3 para canciones, mp4 para videos, jpg o png para fotos)
// texto:   lo que se lee, solo para tipo 'texto'
// arte:    dibujos hechos con letras, solo para tipo 'arte' (están en arte.js)
// url:     la dirección a la que lleva, solo para tipo 'enlace'
// logo:    el icono de la página, solo para tipo 'enlace' (están en logos.js)
// icono:   un icono distinto al que le toca por su tipo (los nombres están en iconos.js)
// medida:  ancho y alto de la ventana, si hace falta otro tamaño
// original: el nombre con que se descarga el archivo
// liviana: una copia chica de la foto, para mirarla más rápido
// mini:    una copia muy chica, que hace de icono de la foto
// peso:    lo que se lee en la columna Tamaño de la vista detalle, por ejemplo '4,2 MB'
// fecha:   lo que se lee en la columna Fecha, por ejemplo '12/03/2026'
// carpeta: el id de la carpeta donde se guarda. Sin carpeta, queda en el escritorio.
//          Para guardar algo en la papelera, carpeta: 'merma'.
//          Una carpeta también puede ir dentro de otra.
//
// Ejemplo:
//   { id: 'ruido-1', tipo: 'cancion', nombre: 'Mi ruido', archivo: 'medios/ruido.mp3', carpeta: 'panol' },

const CONTENIDO = [
  // sombra: la parte oscura del dibujo que se puede tocar, en columnas y líneas de letras, y qué abre
  { id: 'das-mermas', tipo: 'arte', nombre: '666', icono: 'ventana', arte: [RETRATO], carpeta: 'merma',
    sombra: { columnas: [109, 137], lineas: [0, 48], abre: 'clave' } },
  { id: 'texto', tipo: 'texto', nombre: 'Manifiesto', carpeta: 'merma',
    texto: 'En las profundidades yace la verdad. En el olvido, la liberación. Somos los resonantes, los que escuchamos el latido de la Gran Máquina. Su despertar es nuestra redención. La máquina y la carne son uno.' },
  { id: 'panol', tipo: 'carpeta', nombre: 'Pañol', icono: 'panol' },   // lo de adentro está en panol.js
  { id: 'comunidad', tipo: 'comunidad', nombre: 'Comunidad' },
  { id: 'buscaminas', tipo: 'buscaminas', nombre: 'BM' },
  { id: 'pitch', tipo: 'pitch', nombre: 'Pitch' },   // cambia el sonido del fondo cuando rebota
  { id: 'apoyo', tipo: 'carpeta', nombre: 'Apoyo', icono: 'apoyo' },
  { id: 'cd', tipo: 'enlace', nombre: 'CD físico', icono: 'pilar', url: 'https://www.instagram.com/pilardiscos/', carpeta: 'apoyo' },
  // Cuando esté la tienda: cambiar tipo a 'enlace' y poner url en lugar de texto y medida.
  { id: 'remeras', tipo: 'texto', nombre: 'Uniformes', icono: 'pocotiempo', texto: 'Próximamente', medida: [240, 100], carpeta: 'apoyo' },
  { id: 'enlaces', tipo: 'carpeta', nombre: 'Enlaces', icono: 'enlaces' },
  { id: 'soundcloud', tipo: 'enlace', nombre: 'SoundCloud', logo: 'soundcloud', url: 'https://soundcloud.com/dasmermas', carpeta: 'enlaces' },
  { id: 'bandcamp', tipo: 'enlace', nombre: 'Bandcamp', logo: 'bandcamp', url: 'https://dasmermas.bandcamp.com/', carpeta: 'enlaces' },
  { id: 'instagram', tipo: 'enlace', nombre: 'Instagram', logo: 'instagram', url: 'https://www.instagram.com/dasmermas/', carpeta: 'enlaces' },
  { id: 'youtube', tipo: 'enlace', nombre: 'YouTube', logo: 'youtube', url: 'https://www.youtube.com/@DasMermas/featured', carpeta: 'enlaces' },
  { id: 'linkedin', tipo: 'enlace', nombre: 'LinkedIn', logo: 'linkedin', url: 'https://www.linkedin.com/in/das-mermas-b87936347/', carpeta: 'enlaces' }
];
