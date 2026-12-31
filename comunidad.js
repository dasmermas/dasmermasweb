// EL SEGUNDO ESCRITORIO: lo que se ve al entrar desde Comunidad.
//
// Esto es una MUESTRA. No hay cuentas de verdad: los campos vienen llenos con datos inventados y no se
// pueden editar, para que nadie escriba una clave real. Todo lo de este archivo lo puede ver cualquiera;
// cuando exista el servicio de cuentas, esta lista tiene que llegar desde ahí y salir de este archivo.
//
// Se escribe igual que contenido.js, con dos tipos más:
//   'puerta': vuelve al primer escritorio
//   'base':   una tabla con buscador (columnas y filas)

const COMUNIDAD = [
  { id: 'puerta-0000', tipo: 'puerta', nombre: '0000', icono: 'enlace' },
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
