// Las figuras en 3D: portátil, bandeja de staging, discos del repositorio y servidores.
//
// Todo se dibuja con dos piezas, "prisma" (una caja con las esquinas redondeadas)
// y "cilindro", más "placa" para lo que va pintado encima, como pantallas o luces.
// Las medidas son x (hacia la derecha), y (hacia la izquierda) y z (hacia arriba).
// La luz viene de arriba a la izquierda: la cara derecha es la más oscura
// y las sombras caen hacia la derecha.

const NEGRO = '#04070b';

// Pasa un punto en 3D a la pantalla, visto desde una esquina (perspectiva isométrica).
const proyectar = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z];
const camino = (puntos) => puntos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

// Mezcla dos colores: cantidad 0 deja el primero y 1 deja el segundo.
function mezclar(color, otro, cantidad) {
  const canales = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = canales(otro);
  return `#${canales(color).map((c, i) => Math.round(c + (b[i] - c) * cantidad).toString(16).padStart(2, '0')).join('')}`;
}

// ---------- Luz y sombra ----------

const definiciones = document.body.appendChild(crearSvg('svg', { width: 0, height: 0, class: 'oculto-svg', 'aria-hidden': true }))
  .appendChild(crearSvg('defs'));

// Dos desenfoques: "ancha" para la sombra que cae lejos y "corta" para la que toca el objeto.
for (const [id, cantidad] of [['sombra-ancha', 8], ['sombra-corta', 2.2]]) {
  const filtro = crearSvg('filter', { id, x: '-50%', y: '-50%', width: '200%', height: '200%' });
  filtro.append(crearSvg('feGaussianBlur', { stdDeviation: cantidad }));
  definiciones.append(filtro);
}

// Cada color tiene un degradado para la tapa y otro para los lados. Se crean una sola vez.
function luz(color, parte) {
  const id = `luz-${parte}-${color.slice(1)}`;
  if (!document.getElementById(id)) {
    const [direccion, tonos] = parte === 'tapa'
      ? [{ x1: 0, y1: 0, x2: 1, y2: 0.8 }, [[0, mezclar(color, '#ffffff', 0.22)], [0.55, color], [1, mezclar(color, NEGRO, 0.14)]]]
      : [{ x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, mezclar(color, NEGRO, 0.28)], [0.47, mezclar(color, NEGRO, 0.36)], [0.54, mezclar(color, NEGRO, 0.56)], [1, mezclar(color, NEGRO, 0.68)]]];
    const degradado = crearSvg('linearGradient', { id, ...direccion });
    degradado.append(...tonos.map(([lugar, tono]) => crearSvg('stop', { offset: lugar, 'stop-color': tono })));
    definiciones.append(degradado);
  }
  return `url(#${id})`;
}

// ---------- Piezas ----------

const borde = `stroke="${NEGRO}" stroke-width="1.4" stroke-linejoin="round"`;

// El contorno de una caja vista desde arriba, con cada esquina redondeada en seis pasos.
function contorno(x, y, z, ancho, fondo, radio) {
  return [[x + ancho - radio, y + radio, -90], [x + ancho - radio, y + fondo - radio, 0], [x + radio, y + fondo - radio, 90], [x + radio, y + radio, 180]]
    .flatMap(([cx, cy, giro]) => Array.from({ length: 7 }, (_, i) => {
      const angulo = ((giro + i * 15) * Math.PI) / 180;
      return proyectar(cx + radio * Math.cos(angulo), cy + radio * Math.sin(angulo), z);
    }));
}

// La parte del contorno que da hacia quien mira: de la punta derecha a la izquierda.
function frenteDe(puntos) {
  const indice = (mejor) => puntos.reduce((m, p, i) => (mejor(p[0], puntos[m][0]) ? i : m), 0);
  const izquierda = indice((a, b) => a < b);
  const frente = [];
  for (let i = indice((a, b) => a > b); ; i = (i + 1) % puntos.length) { frente.push(puntos[i]); if (i === izquierda) break; }
  return frente;
}

function prisma(x, y, z, ancho, fondo, alto, color, radio = 5) {
  const tapa = contorno(x, y, z + alto, ancho, fondo, radio);
  const frente = frenteDe(tapa);
  const abajo = frente.map(([a, b]) => [a, b + alto]).reverse();
  return `<path d="${camino([...frente, ...abajo])}Z" fill="${luz(color, 'lado')}" ${borde}/>` +
    `<path d="${camino(tapa)}Z" fill="${luz(color, 'tapa')}" ${borde}/>` +
    `<path d="${camino(frente.map(([a, b]) => [a, b + 1.2]))}" fill="none" stroke="#fff" stroke-width="1" opacity=".3"/>`; // filo iluminado
}

function cilindro(x, y, z, radio, alto, color) {
  const [cx, cy] = proyectar(x, y, z + alto);
  const [rx, ry] = [radio * 1.225, radio * 0.707];
  return `<path d="M${cx - rx} ${cy}v${alto}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-alto}z" fill="${luz(color, 'lado')}" ${borde}/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${luz(color, 'tapa')}" ${borde}/>` +
    `<path d="M${cx - rx} ${cy + 1.2}a${rx} ${ry} 0 0 0 ${2 * rx} 0" fill="none" stroke="#fff" stroke-width="1" opacity=".3"/>`;
}

// La sombra de una caja sobre la superficie que tiene debajo.
function sombra(x, y, z, ancho, fondo, largo, tipo = 'corta', fuerza = 0.6) {
  return `<path d="${camino(contorno(x + largo, y - largo * 0.15, z, ancho, fondo, 6))}Z" fill="#000" opacity="${fuerza}" filter="url(#sombra-${tipo})"/>`;
}

// Un rectángulo pintado: sobre una tapa ("arriba") o sobre la cara derecha ("lado").
const placa = (puntos, color) => `<path d="${camino(puntos)}Z" fill="${color}"/>`;
const arriba = (x, y, z, ancho, fondo, color) => placa([[x, y], [x + ancho, y], [x + ancho, y + fondo], [x, y + fondo]].map(([a, b]) => proyectar(a, b, z)), color);
const lado = (x, y, z, fondo, alto, color) => placa([[y, z], [y + fondo, z], [y + fondo, z + alto], [y, z + alto]].map(([b, c]) => proyectar(x, b, c)), color);

// La base de todas las figuras, con una tira de luz del color de su zona.
const base = (color) => sombra(6, 6, -8, 84, 84, 16, 'ancha', 0.7) + sombra(1, 1, -2, 84, 84, 4, 'corta', 0.75) +
  prisma(0, 0, 0, 84, 84, 11, '#465264', 13) +
  `<path d="${camino(frenteDe(contorno(0, 0, 4.5, 84, 84, 13)))}" fill="none" stroke="${color}" stroke-width="2.4"/>`;

const paquete = (x, y, z) => prisma(x, y, z, 20, 20, 13, '#e3a92f', 2) + arriba(x + 8, y + 1, z + 13, 4, 18, '#fff0c2') + lado(x + 20, y + 5, z + 4, 10, 5, '#fff0c2');

// ---------- Figuras ----------

// Reciben cuántas cosas hay dentro, para que el dibujo cuente lo mismo que la lista.
const FIGURAS = {
  // Un portátil con una terminal abierta
  trabajo() {
    const teclas = [0, 1, 2].flatMap((fila) => Array.from({ length: 7 }, (_, i) => arriba(29 + fila * 6, 20 + i * 6.4, 15.2, 4.6, 4.8, '#1a212b'))).join('');
    // Cada línea es [color, dónde empieza, largo, altura]
    const texto = [['#3fb950', 62, 5, 40], ['#e6edf3', 54, 26, 40], ['#8b96a3', 62, 34, 33], ['#f4633a', 62, 20, 26], ['#3fb950', 62, 5, 18], ['#e6edf3', 54, 6, 18]]
      .map(([color, desde, largo, alto]) => lado(19, desde - largo, 15 + alto, largo, 3.2, color)).join('');
    return base('#58a6ff') + sombra(20, 12, 11, 40, 60, 8) + prisma(13, 12, 11, 6, 60, 50, '#7c8896', 2) +
      lado(19, 15, 17, 54, 41, '#070b10') + texto + prisma(20, 12, 11, 40, 60, 4, '#9aa6b4', 5) + teclas + arriba(49, 32, 15.2, 8, 18, '#6b7786');
  },
  // Una bandeja con un arco: por aquí pasan los archivos antes del commit
  staging(cuantos) {
    const sitios = [[33, 14, 16], [33, 46, 16], [33, 14, 29], [33, 46, 29]];
    const luces = Array.from({ length: 5 }, (_, i) => lado(23, 18 + i * 10, 58, 6, 4, cuantos > 0 ? '#e3b341' : '#4a5564')).join('');
    return base('#e3b341') + sombra(10, 9, 11, 64, 66, 6) + prisma(9, 9, 11, 66, 66, 5, '#2c3543', 8) +
      arriba(62, 14, 16.2, 3, 56, '#e3b341') + arriba(68, 14, 16.2, 2, 56, '#e3b341') +
      sombra(18, 16, 16, 5, 52, 9) + prisma(17, 15, 16, 5, 5, 38, '#8a96a5', 1) + prisma(17, 63, 16, 5, 5, 38, '#8a96a5', 1) +
      prisma(15, 9, 52, 8, 66, 14, '#39455a', 2) + luces +
      sitios.slice(0, Math.min(2, cuantos)).map(([x, y, z]) => sombra(x, y, z, 20, 20, 7)).join('') + sitios.slice(0, cuantos).map((s) => paquete(...s)).join('');
  },
  // Una base de datos: un disco por commit
  repositorio(cuantos) {
    const n = Math.min(4, cuantos);
    const discos = Array.from({ length: n }, (_, i) => {
      const z = 13 + i * 15;
      const [cx, cy] = proyectar(42, 42, z);
      const luces = [0, 1, 2].map((k) => `<circle cx="${cx - 22 + k * 7}" cy="${cy + 9 + k * 3.6}" r="1.7" fill="${k ? '#0d3a1c' : '#b9ffc8'}"/>`).join('');
      return cilindro(42, 42, z, 30, 13, i % 2 ? '#36a34b' : '#2a8a3e') + luces;
    }).join('');
    const [cx, cy] = proyectar(42, 42, 11 + n * 15);
    return base('#3fb950') + (n ? sombra(12, 12, 11, 60, 60, 12, 'corta', 0.65) : '') + cilindro(42, 42, 11, 33, 2, '#2c3543') + discos +
      (n ? `<ellipse cx="${cx}" cy="${cy}" rx="13" ry="7.6" fill="none" stroke="#b9ffc8" stroke-width="2.4"/><ellipse cx="${cx}" cy="${cy}" rx="4.5" ry="2.7" fill="#b9ffc8"/>` : '');
  },
  // Dos armarios de servidores
  github(cuantos) {
    const bandejas = (x, y, z, n) => Array.from({ length: n }, (_, i) => lado(x, y, z + i * 12, 18, 8, '#0c0a14') +
      lado(x, y + 13, z + 3 + i * 12, 3, 3, cuantos ? '#56e07a' : '#5d4d85') + lado(x, y + 8, z + 3 + i * 12, 3, 3, i % 2 ? '#58a6ff' : '#b48cf2') + lado(x, y + 1, z + 3.4 + i * 12, 5, 2, '#5d4d85')).join('');
    return base('#b48cf2') + sombra(12, 9, 11, 50, 28, 13) + prisma(12, 9, 11, 50, 28, 66, '#6f4bb8', 4) + bandejas(62, 14, 20, 5) +
      sombra(18, 43, 11, 54, 30, 8) + prisma(18, 43, 11, 54, 30, 38, '#8a63d6', 4) + bandejas(72, 49, 17, 3);
  },
};

const figura = (id, cuantos) => `<svg class="figura" viewBox="-82 -60 164 160" aria-hidden="true">${FIGURAS[id](cuantos)}</svg>`;
const figuraPaquete = () => `<svg viewBox="-22 -18 44 44">${paquete(0, 0, 0)}</svg>`;
