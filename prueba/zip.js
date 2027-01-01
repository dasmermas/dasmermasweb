// Junta varios archivos en un ZIP, sin comprimir: los audios ya vienen comprimidos y así no se espera.
// archivos: [{ nombre, datos }], con datos como Blob. Los originales no se copian, solo se leen de a uno para su suma de control.
const SUMAS = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n; });
async function armarZip(archivos) {
  const partes = [], indice = [], hoy = new Date();
  const fecha = (Math.max(0, hoy.getFullYear() - 1980) << 9 | hoy.getMonth() + 1 << 5 | hoy.getDate()) * 65536 + (hoy.getHours() << 11 | hoy.getMinutes() << 5 | hoy.getSeconds() >> 1);
  // Cada campo es [bytes, valor], como los pide el formato.
  const campos = l => {
    const v = new DataView(new ArrayBuffer(l.reduce((s, [b]) => s + b, 0)));
    let i = 0;
    for (const [b, n] of l) { b === 2 ? v.setUint16(i, n, true) : v.setUint32(i, n, true); i += b; }
    return v.buffer;
  };
  let donde = 0, largoIndice = 0;
  for (const { nombre, datos } of archivos) {
    let suma = 0xffffffff;
    for (const b of new Uint8Array(await datos.arrayBuffer())) suma = SUMAS[(suma ^ b) & 255] ^ suma >>> 8;
    suma = (suma ^ 0xffffffff) >>> 0;
    const letras = new TextEncoder().encode(nombre);
    // versión, nombres en UTF-8, sin comprimir, fecha, suma, peso (dos veces), largo del nombre, sin extras
    const comun = [[2, 20], [2, 0x800], [2, 0], [4, fecha], [4, suma], [4, datos.size], [4, datos.size], [2, letras.length], [2, 0]];
    partes.push(campos([[4, 0x04034b50], ...comun]), letras, datos);
    indice.push(campos([[4, 0x02014b50], [2, 20], ...comun, [2, 0], [2, 0], [2, 0], [4, 0], [4, donde]]), letras);
    donde += 30 + letras.length + datos.size;
    largoIndice += 46 + letras.length;
  }
  const n = archivos.length;
  return new Blob([...partes, ...indice, campos([[4, 0x06054b50], [2, 0], [2, 0], [2, n], [2, n], [4, largoIndice], [4, donde], [2, 0]])], { type: 'application/zip' });
}
