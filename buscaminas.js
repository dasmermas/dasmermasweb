// Buscaminas, a partir del html original de Das Mermas. Se dibuja dentro de la ventana que recibe.
// Ratón: izquierdo descubre, derecho pone bandera. Dedo: un toque descubre, mantener apretado pone bandera.
function buscaminas(caja) {
  const FILAS = 9, COLUMNAS = 9, MINAS = 10;
  let tablero, fin, banderas, descubiertas, reloj, segundos, primero;

  const nuevo = (tag, clase) => Object.assign(document.createElement(tag), { className: clase });
  const juego = nuevo('div', 'minas'), panel = nuevo('div', 'hundida panel'), grilla = nuevo('div', 'hundida grilla');
  const faltan = nuevo('div', 'digital'), tiempo = nuevo('div', 'digital'), cara = nuevo('button', 'cara');
  cara.title = 'Empezar de nuevo';
  cara.onclick = empezar;
  panel.append(faltan, cara, tiempo);
  juego.append(panel, grilla);
  juego.oncontextmenu = e => e.preventDefault();
  caja.classList.add('gris', 'justa');
  caja.replaceChildren(juego);

  const numero = n => String(Math.max(0, Math.min(999, n))).padStart(3, '0');
  function vecinas(f, c) {
    const v = [];
    for (let df = -1; df <= 1; df++) for (let dc = -1; dc <= 1; dc++) {
      const x = tablero[f + df]?.[c + dc];
      if (x && (df || dc)) v.push(x);
    }
    return v;
  }

  function empezar() {
    clearInterval(reloj);
    segundos = banderas = descubiertas = 0;
    fin = false;
    primero = true;
    tiempo.textContent = '000';
    faltan.textContent = numero(MINAS);
    cara.textContent = '🙂';
    tablero = Array.from({ length: FILAS }, (_, f) => Array.from({ length: COLUMNAS }, (_, c) => {
      const el = nuevo('button', 'celda'), celda = { f, c, el, mina: false, vista: false, bandera: false, cerca: 0 };
      let espera, marcada = false;
      el.setAttribute('aria-label', `Fila ${f + 1}, columna ${c + 1}`);
      el.onpointerdown = e => {
        marcada = false;
        if (fin || celda.vista) return;
        if (e.button === 2) return marcar(celda);
        if (e.button) return;
        cara.textContent = '😮';
        if (e.pointerType !== 'mouse') espera = setTimeout(() => { marcada = true; marcar(celda); }, 400);
      };
      el.onpointerup = el.onpointerleave = el.onpointercancel = () => clearTimeout(espera);
      el.onclick = () => { if (!marcada) descubrir(celda); };
      return celda;
    }));
    grilla.replaceChildren(...tablero.flat().map(x => x.el));
  }

  function ponerMinas(salvo) {
    for (let puestas = 0; puestas < MINAS;) {
      const x = tablero[Math.floor(Math.random() * FILAS)][Math.floor(Math.random() * COLUMNAS)];
      if (x.mina || x === salvo) continue;   // el primer clic nunca explota
      x.mina = true;
      puestas++;
    }
    for (const x of tablero.flat()) x.cerca = vecinas(x.f, x.c).filter(v => v.mina).length;
  }

  function marcar(x) {
    if (fin || x.vista) return;
    x.bandera = !x.bandera;
    x.el.textContent = x.bandera ? '🚩' : '';
    banderas += x.bandera ? 1 : -1;
    faltan.textContent = numero(MINAS - banderas);
  }

  function descubrir(x) {
    if (fin || x.vista || x.bandera) return;
    if (primero) {
      primero = false;
      ponerMinas(x);
      reloj = setInterval(() => { tiempo.textContent = numero(++segundos); }, 1000);
    }
    x.vista = true;
    x.el.classList.add('vista');
    if (x.mina) {
      x.el.classList.add('explota');
      return terminar(false);
    }
    descubiertas++;
    if (x.cerca) {
      x.el.textContent = x.cerca;
      x.el.classList.add('n' + x.cerca);
    } else vecinas(x.f, x.c).forEach(descubrir);   // si no hay minas cerca, se abre todo alrededor
    if (!fin && descubiertas === FILAS * COLUMNAS - MINAS) terminar(true);
  }

  function terminar(gano) {
    fin = true;
    clearInterval(reloj);
    cara.textContent = gano ? '😎' : '😵';
    for (const x of tablero.flat()) {
      if (x.mina && !gano && !x.bandera) { x.el.classList.add('vista'); x.el.textContent = '💣'; }
      else if (!x.mina && x.bandera) x.el.textContent = '❌';   // bandera equivocada
    }
  }

  const soltar = () => { if (!fin) cara.textContent = '🙂'; };
  window.addEventListener('pointerup', soltar);
  window.addEventListener('pointercancel', soltar);
  empezar();
  return () => {
    clearInterval(reloj);
    window.removeEventListener('pointerup', soltar);
    window.removeEventListener('pointercancel', soltar);
  };
}
