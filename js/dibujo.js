// Dibuja el repositorio como un plano de metro (commits = estaciones,
// ramas = letreros, HEAD = tren) y las tres zonas con sus archivos.

const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Plano del repositorio ----------

const SEPARACION = 136;   // distancia entre estaciones
const MARGEN = 84;
const LETRERO = 28;       // alto que ocupa cada letrero de rama o etiqueta
const BAJO = 60;          // sitio para el código y el mensaje, debajo de la estación

const COLORES = ['#1769b5', '#137a4b', '#8e3ba0', '#a65300', '#0b7480'];
const COLOR_FIJO = { main: '#e0322b', develop: '#1769b5' };

function crearSvg(tipo, atributos = {}, texto = '') {
  const elemento = document.createElementNS('http://www.w3.org/2000/svg', tipo);
  for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
  elemento.textContent = texto;
  return elemento;
}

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

function crearDibujo(svg, lienzo, nota) {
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
    const sitioArriba = (cuantos, conTren) => Math.max(26, 18 + cuantos * LETRERO + (conTren ? 36 : 0));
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
          const via = colocar(`via${i}-${id}`, 0, 0, () => [crearSvg('path', { class: 'via' })], capaVias);
          const trazo = via.querySelector('path');
          trazo.setAttribute('d', trazarVia(punto(padre), punto(id), i > 0));
          trazo.style.stroke = lugar.fuera ? '' : i > 0 ? coloresCommit.get(padre) ?? color : color;
          via.classList.toggle('fuera', lugar.fuera);
        });
        const estacion = colocar(id, ...punto(id), () => [
          crearSvg('title', {}, `${id.slice(0, 7)}: ${commit.mensaje}`),
          crearSvg('circle', { r: 14, class: 'estacion' }),
          crearSvg('text', { y: 33, class: 'estacion-id' }, id.slice(0, 7)),
          crearSvg('text', { y: 50, class: 'estacion-mensaje' }, recortar(commit.mensaje.split('\n')[0], 19)),
        ]);
        estacion.classList.toggle('fuera', lugar.fuera);
      }

      // Rama recién creada, sin commits: el letrero espera sobre una estación vacía.
      if (!idActual) {
        letreros.pendiente = [{ nombre: git.HEAD.rama }];
        if (!lugares.size) {
          colocar('pendiente', xActual, yActual, () => [
            crearSvg('circle', { r: 14, class: 'estacion-pendiente' }),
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
            crearSvg('rect', { x: -ancho / 2, y: -12, width: ancho, height: 24, rx: tipo === 'etiqueta' ? 12 : 4, style: color, class: tipo }),
            crearSvg('text', { y: 5, class: `${tipo}-texto` }, texto),
          ]);
        });
      }
      const cuantos = letreros[idActual ?? 'pendiente']?.length ?? 0;
      colocar('HEAD', xActual, yActual - 34 - cuantos * LETRERO, () => [
        crearSvg('use', { href: '#tren', x: -30, y: -16, width: 60, height: 32 }),
        crearSvg('text', { x: 38, y: 5, class: 'head-texto' }, 'HEAD'),
      ]);
    }

    for (const [clave, pieza] of piezas) if (!usadas.has(clave)) pieza.remove();
    piezas = usadas;

    const todos = [...lugares.values()];
    svg.setAttribute('width', Math.max(320, MARGEN * 2 + Math.max(0, ...todos.map((l) => l.x)) * SEPARACION));
    svg.setAttribute('height', git.iniciado ? filas[filas.length - 1] + BAJO : 160);
    svg.setAttribute('aria-label', describir(git));
    nota.hidden = !todos.some((l) => l.fuera);

    // Deja a la vista el commit actual.
    lienzo.scrollTo({
      left: xActual + MARGEN * 2 - lienzo.clientWidth,
      top: yActual + BAJO - lienzo.clientHeight,
      behavior: sinMovimiento.matches ? 'auto' : 'smooth',
    });
  };
}

function describir(git) {
  if (!git.iniciado) return 'Todavía no hay repositorio.';
  if (!commitActual(git)) return `Repositorio sin commits. HEAD está en la rama ${git.HEAD.rama}.`;
  const ramas = Object.entries(git.ramas)
    .map(([nombre, id]) => `${nombre} en «${git.commits[id].mensaje.split('\n')[0]}»`);
  return `HEAD está en ${git.HEAD.rama ? `la rama ${git.HEAD.rama}` : 'un commit suelto'}. Ramas: ${ramas.join('; ')}.`;
}

// ---------- Las tres zonas ----------

const ZONAS = [
  { id: 'trabajo', titulo: 'Directorio de trabajo', ayuda: 'Donde editas. Toca un archivo para abrirlo.', vacio: 'Sin archivos' },
  { id: 'staging', titulo: 'Staging', ayuda: 'El andén: lo que irá en el próximo commit.', vacio: 'Andén vacío' },
  { id: 'repositorio', titulo: 'Repositorio', ayuda: 'Lo guardado en el último commit.', vacio: 'Nada guardado' },
];

// Decide qué archivos van en cada zona y con qué etiqueta.
function repartirArchivos(git) {
  const { preparados, sinPreparar, sinSeguimiento, ignorados, conflictos } = estadoArchivos(git);
  const guardados = commitActual(git)?.archivos ?? {};

  const trabajo = Object.keys(git.archivos).sort().map((nombre) => {
    let estado = 'al día';
    if (!git.iniciado) estado = 'sin Git';
    else if (conflictos.includes(nombre)) estado = 'conflicto';
    else if (sinSeguimiento.includes(nombre)) estado = 'sin seguimiento';
    else if (ignorados.includes(nombre)) estado = 'ignorado';
    else if (sinPreparar.some((a) => a.nombre === nombre)) estado = 'modificado';
    else if (preparados.some((a) => a.nombre === nombre)) estado = 'preparado';
    return { nombre, estado, contenido: git.archivos[nombre] };
  });
  for (const { nombre, tipo } of sinPreparar) {
    if (tipo === 'borrado') trabajo.push({ nombre, estado: 'borrado', contenido: null });
  }
  return {
    trabajo,
    staging: preparados.map(({ nombre, tipo }) => ({ nombre, estado: tipo, contenido: git.staging[nombre] ?? null })),
    repositorio: Object.keys(guardados).sort().map((nombre) => ({ nombre, estado: 'guardado', contenido: guardados[nombre] })),
  };
}

function crearZonas(contenedor, cajon, alAbrirArchivo) {
  let anteriores = new Map(); // "zona|archivo" -> { posicion, contenido }
  const listas = {};

  for (const zona of ZONAS) {
    const caja = document.createElement('div');
    caja.className = `zona zona-${zona.id}`;
    const titulo = document.createElement('h3');
    titulo.textContent = zona.titulo;
    const ayuda = document.createElement('p');
    ayuda.textContent = zona.ayuda;
    listas[zona.id] = document.createElement('ul');
    caja.append(titulo, ayuda, listas[zona.id]);
    contenedor.append(caja);
  }

  return function dibujar(git, animar) {
    // Antes de cambiar nada, recuerda dónde estaba cada ficha.
    for (const [clave, dato] of anteriores) dato.posicion = dato.ficha.getBoundingClientRect();
    const reparto = repartirArchivos(git);
    cajon.hidden = !git.stash.length;
    cajon.textContent = `Cajón del stash: ${git.stash.map((s) => s.mensaje).join(' | ')}`;
    const nuevas = new Map();

    for (const zona of ZONAS) {
      const lista = listas[zona.id];
      lista.replaceChildren();
      for (const archivo of reparto[zona.id]) {
        const editable = zona.id === 'trabajo' && archivo.contenido !== null;
        const ficha = document.createElement(editable ? 'button' : 'div');
        ficha.className = 'ficha';
        ficha.dataset.estado = archivo.estado;
        if (editable) {
          ficha.type = 'button';
          ficha.addEventListener('click', () => alAbrirArchivo(archivo.nombre));
        }
        const nombre = document.createElement('span');
        nombre.className = 'ficha-nombre';
        nombre.textContent = archivo.nombre;
        const estado = document.createElement('span');
        estado.className = 'ficha-estado';
        estado.textContent = archivo.estado;
        ficha.append(nombre, estado);
        const elemento = document.createElement('li');
        elemento.append(ficha);
        lista.append(elemento);
        nuevas.set(`${zona.id}|${archivo.nombre}`, { ficha, contenido: archivo.contenido });
      }
      if (!reparto[zona.id].length) {
        const vacio = document.createElement('li');
        vacio.className = 'zona-vacia';
        vacio.textContent = zona.vacio;
        lista.append(vacio);
      }
    }

    if (animar && !sinMovimiento.matches) {
      for (const [clave, { ficha, contenido }] of nuevas) {
        if (anteriores.has(clave) && anteriores.get(clave).contenido === contenido) continue;
        const [zona, nombre] = [clave.slice(0, clave.indexOf('|')), clave.slice(clave.indexOf('|') + 1)];
        const origen = zona === 'repositorio'
          ? anteriores.get(`staging|${nombre}`) ?? anteriores.get(`trabajo|${nombre}`)
          : zona === 'staging' ? anteriores.get(`trabajo|${nombre}`) : null;
        viajar(ficha, origen?.posicion);
      }
    }
    anteriores = nuevas;
  };
}

// Mueve una ficha desde donde estaba el archivo hasta su nuevo lugar.
function viajar(ficha, desde) {
  const hasta = ficha.getBoundingClientRect();
  if (!hasta.width) return; // el panel está oculto
  const inicio = desde?.width
    ? { transform: `translate(${desde.left - hasta.left}px, ${desde.top - hasta.top}px)` }
    : { transform: 'scale(.85)', opacity: 0 };
  ficha.animate([inicio, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' });
}
