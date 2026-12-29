// Las figuras en 3D: portátil, andén, depósito, servidores y paquetes.
//
// Todo se dibuja con dos piezas, "prisma" (una caja con las esquinas redondeadas)
// y "cilindro", más "placa" para lo que va pintado encima, como pantallas o luces.
// Las medidas son x (hacia la derecha), y (hacia la izquierda) y z (hacia arriba).

const TRAZO = '#24303c';

// Pasa un punto en 3D a la pantalla, visto desde una esquina (perspectiva isométrica).
const proyectar = (x, y, z) => [(x - y) * 0.866, (x + y) * 0.5 - z];
const camino = (puntos) => puntos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

// Mezcla dos colores: cantidad 0 deja el primero y 1 deja el segundo.
function mezclar(color, otro, cantidad) {
  const canales = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = canales(otro);
  return `#${canales(color).map((c, i) => Math.round(c + (b[i] - c) * cantidad).toString(16).padStart(2, '0')).join('')}`;
}

// ---------- Luz: cada color tiene un degradado para la tapa y otro para los lados ----------

const degradados = document.body.appendChild(crearSvg('svg', { width: 0, height: 0, class: 'oculto-svg', 'aria-hidden': true }))
  .appendChild(crearSvg('defs'));

function luz(color, parte) {
  const id = `luz-${parte}-${color.slice(1)}`;
  if (!document.getElementById(id)) {
    const [direccion, tonos] = parte === 'tapa'
      ? [{ x1: 0, y1: 0, x2: 0.3, y2: 1 }, [[0, mezclar(color, '#ffffff', 0.45)], [1, color]]]
      : [{ x1: 0, y1: 0, x2: 1, y2: 0 }, [[0, mezclar(color, TRAZO, 0.08)], [0.46, mezclar(color, TRAZO, 0.16)], [0.56, mezclar(color, TRAZO, 0.26)], [1, mezclar(color, TRAZO, 0.36)]]];
    const degradado = crearSvg('linearGradient', { id, ...direccion });
    degradado.append(...tonos.map(([lugar, tono]) => crearSvg('stop', { offset: lugar, 'stop-color': tono })));
    degradados.append(degradado);
  }
  return `url(#${id})`;
}

// ---------- Piezas ----------

const borde = `stroke="${TRAZO}" stroke-width="2" stroke-linejoin="round"`;

function prisma(x, y, z, ancho, fondo, alto, color, radio = 5) {
  // El contorno visto desde arriba, con cada esquina redondeada en seis pasos.
  const contorno = [[x + ancho - radio, y + radio, -90], [x + ancho - radio, y + fondo - radio, 0], [x + radio, y + fondo - radio, 90], [x + radio, y + radio, 180]]
    .flatMap(([cx, cy, giro]) => Array.from({ length: 7 }, (_, i) => {
      const angulo = ((giro + i * 15) * Math.PI) / 180;
      return [cx + radio * Math.cos(angulo), cy + radio * Math.sin(angulo)];
    }));
  const tapa = contorno.map(([a, b]) => proyectar(a, b, z + alto));

  // Lo que se ve de los lados va de la punta derecha a la izquierda, pasando por delante.
  const indice = (mejor) => tapa.reduce((m, p, i) => (mejor(p[0], tapa[m][0]) ? i : m), 0);
  const derecha = indice((a, b) => a > b);
  const izquierda = indice((a, b) => a < b);
  const frente = [];
  for (let i = derecha; ; i = (i + 1) % tapa.length) { frente.push(tapa[i]); if (i === izquierda) break; }
  const abajo = frente.map(([a, b]) => [a, b + alto]).reverse();

  return `<path d="${camino([...frente, ...abajo])}Z" fill="${luz(color, 'lado')}" ${borde}/>` +
    `<path d="${camino(tapa)}Z" fill="${luz(color, 'tapa')}" ${borde}/>` +
    `<path d="${camino(frente.map(([a, b]) => [a, b + 2]))}" fill="none" stroke="#fff" stroke-width="1.2" opacity=".5"/>`;
}

function cilindro(x, y, z, radio, alto, color) {
  const [cx, cy] = proyectar(x, y, z + alto);
  const [rx, ry] = [radio * 1.225, radio * 0.707];
  return `<path d="M${cx - rx} ${cy}v${alto}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-alto}z" fill="${luz(color, 'lado')}" ${borde}/>` +
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${luz(color, 'tapa')}" ${borde}/>`;
}

// Un rectángulo pintado: sobre una tapa ("arriba") o sobre la cara derecha ("lado").
const placa = (puntos, color) => `<path d="${camino(puntos)}Z" fill="${color}"/>`;
const arriba = (x, y, z, ancho, fondo, color) => placa([[x, y], [x + ancho, y], [x + ancho, y + fondo], [x, y + fondo]].map(([a, b]) => proyectar(a, b, z)), color);
const lado = (x, y, z, fondo, alto, color) => placa([[y, z], [y + fondo, z], [y + fondo, z + alto], [y, z + alto]].map(([b, c]) => proyectar(x, b, c)), color);

const SOMBRA = '<ellipse cx="0" cy="58" rx="72" ry="38" fill="#24303c" opacity=".08"/>';
const SUELO = SOMBRA + prisma(0, 0, 0, 84, 84, 10, '#f1e9d8', 14);
const paquete = (x, y, z, color = '#e8a45c') => prisma(x, y, z, 20, 20, 14, color, 2) + arriba(x + 8, y + 1, z + 14, 4, 18, '#fbe3b8') + lado(x + 20, y + 8, z + 7, 4, 6, '#fbe3b8');

// ---------- Figuras ----------

// Reciben cuántas cosas hay dentro, para que el dibujo cuente lo mismo que la lista.
const FIGURAS = {
  trabajo() {
    const teclas = [0, 1, 2].flatMap((fila) => Array.from({ length: 7 }, (_, i) => arriba(29 + fila * 6, 22 + i * 6, 14.5, 4.4, 4.4, '#7d8b99'))).join('');
    const codigo = [['#e0322b', 26, 34], ['#1769b5', 18, 28], ['#137a4b', 32, 22], ['#a9b7c4', 14, 16]].map(([color, largo, alto]) => lado(19, 60 - largo, 14 + alto, largo, 3, color)).join('');
    return SUELO + prisma(13, 12, 10, 6, 60, 46, '#46525f', 2) + lado(19, 16, 17, 52, 35, '#fdfefe') + lado(19, 16, 52, 52, 1.5, '#cfd8df') + codigo +
      prisma(20, 12, 10, 40, 60, 4, '#d9dfe5', 5) + teclas + arriba(49, 32, 14.5, 8, 18, '#b9c4ce');
  },
  staging(cuantos) {
    const sitios = [[32, 14, 18], [32, 44, 18], [32, 14, 32], [32, 44, 32]];
    return SUELO + prisma(9, 9, 10, 66, 66, 8, '#ffd468', 9) + arriba(64, 14, 18.3, 5, 56, '#fff6d6') +
      prisma(17, 18, 18, 4, 4, 32, '#7d8b99', 1) + prisma(17, 60, 18, 4, 4, 32, '#7d8b99', 1) + prisma(15, 10, 48, 7, 62, 17, '#24303c', 2) +
      lado(22, 16, 54, 50, 5, '#ffd23f') + sitios.slice(0, cuantos).map((s) => paquete(...s)).join('');
  },
  repositorio(cuantos) {
    const discos = Array.from({ length: Math.min(4, cuantos) }, (_, i) => cilindro(42, 42, 12 + i * 15, 30, 14, i % 2 ? '#a8dcc0' : '#6dbf95')).join('');
    const cima = proyectar(42, 42, 11 + Math.min(4, cuantos) * 15);
    return SUELO + cilindro(42, 42, 10, 34, 2, '#e4dac3') + discos +
      (cuantos ? `<ellipse cx="${cima[0]}" cy="${cima[1]}" rx="15" ry="9" fill="#fff" ${borde}/><ellipse cx="${cima[0]}" cy="${cima[1]}" rx="6" ry="3.6" fill="#137a4b"/>` : '');
  },
  github(cuantos) {
    const luces = (x, y, z, n) => Array.from({ length: n }, (_, i) => lado(x, y, z + i * 13, 15, 7, '#3b2c55') + lado(x, y + 2, z + 2 + i * 13, 4, 3, cuantos ? '#7fe0a6' : '#8d7bb0') + lado(x, y + 8, z + 2 + i * 13, 5, 3, '#ffd23f')).join('');
    return SUELO + prisma(12, 9, 10, 50, 28, 62, '#9a78cf', 5) + luces(62, 15, 18, 4) + prisma(18, 43, 10, 54, 30, 36, '#c3abea', 5) + luces(72, 50, 17, 2);
  },
};

const figura = (id, cuantos) => `<svg class="figura" viewBox="-82 -56 164 156" aria-hidden="true">${FIGURAS[id](cuantos)}</svg>`;
const figuraPaquete = () => `<svg viewBox="-22 -18 44 44">${paquete(0, 0, 0, '#ffd23f')}</svg>`;
