// Dibuja el repositorio como un plano de metro:
// commits = estaciones, ramas = letreros, HEAD = tren.

const SEPARACION = 148;   // distancia entre estaciones
const MARGEN = 92;
const LETRERO = 28;       // alto que ocupa cada letrero de rama o etiqueta
const BAJO = 64;          // sitio para el código y el mensaje, debajo de la estación

const COLORES = ['#1769b5', '#137a4b', '#8e3ba0', '#a65300', '#0b7480'];
const COLOR_FIJO = { main: '#e0322b', develop: '#1769b5' };

const recortar = (texto, largo) => (texto.length > largo ? `${texto.slice(0, largo - 1)}…` : texto);

// Decide el sitio de cada commit: x es su posición en la historia; carril, su fila.
// main va arriba, cada rama en su carril, y lo que ya no está en ninguna rama donde quepa.
function ubicarCommits(git) {
  const lugares = new Map();
  const ocupados = new Set();
  const ids = Object.keys(git.commits); // siempre los padres antes que los hijos
  const x = {};
  for (const id of ids) x[id] = Math.max(-1, ...git.commits[id].padres.map((p) => x[p])) + 1;

  const importancia = (rama) => ['develop', 'main'].indexOf(rama);
  const ramas = Object.keys(git.ramas).sort((a, b) => importancia(b) - importancia(a));
  const sueltos = [git.HEAD.commit, ...Object.values(git.remotas), ...Object.values(git.etiquetas).map((e) => e.id)].filter(Boolean);
  const vivos = new Set([...ramas.map((r) => git.ramas[r]), ...sueltos].flatMap((id) => [...ancestros(git, id)]));
  const puntas = [
    ...ramas.map((rama) => ({ rama, id: git.ramas[rama] })),
    ...sueltos.map((id) => ({ id })),
    ...ids.slice().reverse().map((id) => ({ id })),
  ];

  puntas.forEach(({ rama, id: punta }, i) => {
    const cadena = [];
    for (let id = punta; id && !lugares.has(id); id = git.commits[id].padres[0]) cadena.unshift(id);
    if (!cadena.length) return;
    const padre = git.commits[cadena[0]].padres[0];
    const desde = padre ? x[padre] + 1 : x[cadena[0]];
    const celdas = Array.from({ length: x[punta] - desde + 1 }, (_, k) => desde + k);
    let carril = i > 0 && vivos.has(punta) ? 1 : 0;
    while (celdas.some((c) => ocupados.has(`${c},${carril}`))) carril++;
    for (const c of celdas) ocupados.add(`${c},${carril}`);
    for (const id of cadena) lugares.set(id, { x: x[id], carril, rama, fuera: !vivos.has(id) });
  });
  return lugares;
}

// Letreros de cada commit, de abajo arriba: etiquetas, ramas de GitHub, otras ramas y la rama actual.
function repartirLetreros(git) {
  const letreros = {};
  const poner = (id, letrero) => { if (id) (letreros[id] ??= []).push(letrero); };
  for (const [nombre, { id }] of Object.entries(git.etiquetas)) poner(id, { nombre, tipo: 'etiqueta' });
  for (const [nombre, id] of Object.entries(git.remotas)) poner(id, { nombre, tipo: 'remota' });
  for (const [nombre, id] of Object.entries(git.ramas)) if (nombre !== git.HEAD.rama) poner(id, { nombre });
  if (git.HEAD.rama) poner(git.ramas[git.HEAD.rama], { nombre: git.HEAD.rama });
  return letreros;
}

// Una vía entre dos estaciones. Al salir de una rama se curva al principio; al fusionar, al final.
function trazarVia([x1, y1], [x2, y2], curvaAlFinal) {
  const inicio = curvaAlFinal ? x2 - SEPARACION : x1;
  const fin = inicio + SEPARACION;
  return `M${x1} ${y1}L${inicio} ${y1}C${inicio + 76} ${y1} ${fin - 76} ${y2} ${fin} ${y2}L${x2} ${y2}`;
}

function crearDibujo(svg, lienzo, nota, alElegirCommit) {
  const capaCantos = svg.appendChild(crearSvg('g')); // el grosor de las vías, debajo de todo
  const capaVias = svg.appendChild(crearSvg('g'));
  const capaPiezas = svg.appendChild(crearSvg('g'));
  let piezas = new Map(); // clave -> elemento ya dibujado
  const colores = new Map();       // rama -> color, para que no cambie de un dibujo a otro
  const coloresCommit = new Map(); // commit -> color, por si su rama se borra

  function colorDeRama(rama, conDevelop) {
    if (tiene(COLOR_FIJO, rama)) return COLOR_FIJO[rama];
    if (!colores.has(rama)) {
      const gastados = [...colores.values(), conDevelop ? COLOR_FIJO.develop : ''];
      const libre = COLORES.find((c) => !gastados.includes(c));
      colores.set(rama, libre ?? COLORES[colores.size % COLORES.length]);
    }
    return colores.get(rama);
  }

  return function dibujar(git) {
    const usadas = new Map();

    // Si la pieza ya existe, solo se mueve (y CSS anima el viaje). Si es nueva, aparece.
    function colocar(clave, x, y, crear, capa = capaPiezas) {
      let pieza = piezas.get(clave);
      if (!pieza) {
        pieza = crearSvg('g', { class: 'pieza' });
        const interior = crearSvg('g', { class: 'aparece' });
        interior.append(...crear());
        pieza.append(interior);
      }
      pieza.style.transform = `translate(${x}px, ${y}px)`;
      if (!pieza.isConnected) capa.append(pieza);
      usadas.set(clave, pieza);
      return pieza;
    }

    const lugares = ubicarCommits(git);
    const letreros = repartirLetreros(git);
    for (const rama of colores.keys()) if (!tiene(git.ramas, rama)) colores.delete(rama);
    const idActual = commitActual(git)?.id;

    // Cada carril necesita más o menos altura según los letreros que tenga encima.
    const alturas = [];
    const sitioArriba = (cuantos, conTren) => Math.max(26, 18 + cuantos * LETRERO + (conTren ? 52 : 0));
    for (const [id, { carril }] of lugares) {
      alturas[carril] = Math.max(alturas[carril] ?? 0, sitioArriba(letreros[id]?.length ?? 0, id === idActual));
    }
    if (!lugares.size) alturas[0] = sitioArriba(1, true);
    const filas = [];
    alturas.forEach((alto, i) => { filas[i] = (i ? filas[i - 1] + BAJO : 0) + alto; });

    const punto = (id) => {
      const lugar = lugares.get(id);
      return lugar ? [MARGEN + lugar.x * SEPARACION, filas[lugar.carril]] : [MARGEN, filas[0]];
    };
    const [xActual, yActual] = punto(idActual);

    if (!git.iniciado) {
      colocar('vacio', MARGEN, 100, () => [
        crearSvg('path', { d: `M${-MARGEN} 0H2000`, class: 'via-pendiente' }),
        crearSvg('text', { x: -MARGEN + 24, y: -28, class: 'nota' }, 'Aquí todavía no hay repositorio.'),
      ]);
    } else {
      for (const [id, lugar] of lugares) {
        const commit = git.commits[id];
        if (lugar.rama) coloresCommit.set(id, colorDeRama(lugar.rama, tiene(git.ramas, 'develop')));
        const color = coloresCommit.get(id) ?? '#6b7a89';
        commit.padres.forEach((padre, i) => {
          const partes = [['canto', capaCantos], ['via', capaVias], ['brillo', capaVias]];
          for (const [clase, capa] of partes) {
            const via = colocar(`${clase}${i}-${id}`, 0, { canto: 7, via: 0, brillo: -2 }[clase], () => [crearSvg('path', { class: `via ${clase}` })], capa);
            const trazo = via.querySelector('path');
            trazo.setAttribute('d', trazarVia(punto(padre), punto(id), i > 0));
            if (clase !== 'brillo') trazo.style.stroke = lugar.fuera ? '' : i > 0 ? coloresCommit.get(padre) ?? color : color;
            via.classList.toggle('fuera', lugar.fuera);
          }
        });
        const estacion = colocar(id, ...punto(id), () => [
          crearSvg('title', {}, `${id.slice(0, 7)}: ${commit.mensaje}`),
          crearSvg('rect', { x: -50, y: -14, width: 100, height: 72, fill: 'transparent' }), // zona para tocar
          crearSvg('ellipse', { cy: 13, rx: 27, ry: 15, class: 'sombra' }),
          crearSvg('path', { d: 'M-23 0v9a23 14 0 0 0 46 0v-9z', class: 'estacion-canto', fill: luz('#d5dde3', 'lado') }),
          crearSvg('ellipse', { rx: 23, ry: 14, class: 'estacion' }),
          crearSvg('ellipse', { rx: 13, ry: 8, class: 'estacion-centro' }),
          crearSvg('ellipse', { cx: -3, cy: -2.5, rx: 5, ry: 2.2, class: 'estacion-brillo' }),
          crearSvg('text', { y: 41, class: 'estacion-id' }, id.slice(0, 7)),
          crearSvg('text', { y: 57, class: 'estacion-mensaje' }, recortar(commit.mensaje.split('\n')[0], 19)),
        ]);
        estacion.classList.toggle('fuera', lugar.fuera);
        estacion.classList.add('tocable');
        estacion.style.setProperty('--color', lugar.fuera ? '#6b7a89' : color);
        estacion.setAttribute('role', 'button');
        estacion.setAttribute('tabindex', 0);
        estacion.setAttribute('aria-label', `Ver el commit ${id.slice(0, 7)}: ${commit.mensaje.split('\n')[0]}`);
        estacion.onclick = () => alElegirCommit(id);
        estacion.onkeydown = (evento) => {
          if (evento.key !== 'Enter' && evento.key !== ' ') return;
          evento.preventDefault();
          alElegirCommit(id);
        };
      }

      // Rama recién creada, sin commits: el letrero espera sobre una estación vacía.
      if (!idActual) {
        letreros.pendiente = [{ nombre: git.HEAD.rama }];
        if (!lugares.size) {
          colocar('pendiente', xActual, yActual, () => [
            crearSvg('ellipse', { rx: 21, ry: 13, class: 'estacion-pendiente' }),
            crearSvg('text', { y: 36, class: 'estacion-mensaje' }, 'aquí irá tu'),
            crearSvg('text', { y: 52, class: 'estacion-mensaje' }, 'primer commit'),
          ]);
        }
      }
      for (const [id, lista] of Object.entries(letreros)) {
        const [x, y] = punto(id);
        lista.forEach(({ nombre, tipo = 'rama' }, i) => {
          const texto = recortar(nombre, 24);
          const ancho = texto.length * 8.6 + 20;
          const color = tipo === 'rama' ? `fill: ${colorDeRama(nombre, tiene(git.ramas, 'develop'))}` : '';
          colocar(`${tipo}-${nombre}`, x, y - 32 - i * LETRERO, () => [
            crearSvg('path', { d: 'M0 0V17', class: 'poste' }),
            crearSvg('rect', { x: -ancho / 2, y: -9, width: ancho, height: 24, rx: tipo === 'etiqueta' ? 12 : 7, class: 'letrero-canto' }),
            crearSvg('rect', { x: -ancho / 2, y: -12, width: ancho, height: 24, rx: tipo === 'etiqueta' ? 12 : 7, style: color, class: tipo }),
            crearSvg('text', { y: 5, class: `${tipo}-texto` }, texto),
          ]);
        });
      }
      const cuantos = letreros[idActual ?? 'pendiente']?.length ?? 0;
      colocar('HEAD', xActual, yActual - 34 - cuantos * LETRERO, () => [
        crearSvg('use', { href: '#tren', x: -46, y: -31, width: 96, height: 50 }),
        crearSvg('text', { x: 54, y: 3, class: 'head-texto' }, 'HEAD'),
      ]);
    }

    for (const [clave, pieza] of piezas) if (!usadas.has(clave)) pieza.remove();
    piezas = usadas;

    const todos = [...lugares.values()];
    const ancho = Math.max(320, MARGEN * 2 + Math.max(0, ...todos.map((l) => l.x)) * SEPARACION);
    const alto = git.iniciado ? filas[filas.length - 1] + BAJO : 160;
    const escala = escalaParaCaber(lienzo, alto);
    svg.setAttribute('viewBox', `0 0 ${ancho} ${alto}`);
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.setAttribute('width', ancho * escala);
    svg.setAttribute('height', alto * escala);
    svg.setAttribute('aria-label', describir(git));
    nota.hidden = !todos.some((l) => l.fuera);

    // Deja a la vista el commit actual.
    lienzo.scrollTo({
      left: (xActual + MARGEN * 2) * escala - lienzo.clientWidth,
      top: (yActual + BAJO) * escala - lienzo.clientHeight,
      behavior: sinMovimiento.matches ? 'auto' : 'smooth',
    });
  };
}

// En computador, el plano crece o se encoge un poco para aprovechar el alto libre.
function escalaParaCaber(lienzo, alto) {
  const escenario = lienzo.closest('.escenario');
  if (!lienzo.clientWidth || !matchMedia('(min-width: 900px)').matches) return 1;
  const libre = escenario.clientHeight - escenario.querySelector('.panel-zonas').offsetHeight - 6;
  return Math.min(1.3, Math.max(0.76, libre / alto));
}

function describir(git) {
  if (!git.iniciado) return 'Todavía no hay repositorio.';
  if (!commitActual(git)) return `Repositorio sin commits. HEAD está en la rama ${git.HEAD.rama}.`;
  const ramas = Object.entries(git.ramas)
    .map(([nombre, id]) => `${nombre} en «${git.commits[id].mensaje.split('\n')[0]}»`);
  return `HEAD está en ${git.HEAD.rama ? `la rama ${git.HEAD.rama}` : 'un commit suelto'}. Ramas: ${ramas.join('; ')}.`;
}
