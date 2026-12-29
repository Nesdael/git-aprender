// Calcula dónde va cada cosa del historial. No dibuja nada: eso lo hace Historial.tsx.

import { ancestros, commitActual, type Git } from '../git-engine';

const SEPARACION = 148;   // distancia entre commits
const MARGEN = 92;
const ALTO_ETIQUETA = 28;
const ALTO_HEAD = 32;
const BAJO = 60;          // sitio para el código y el mensaje, debajo del círculo

const COLORES = ['#58a6ff', '#3fb950', '#b48cf2', '#e88fc4', '#39c5cf'];
const COLOR_FIJO: Record<string, string> = { main: '#f4633a', develop: '#58a6ff' };
const GRIS = '#8b96a3';

interface Lugar {
  x: number;              // posición en la historia
  carril: number;         // fila
  rama?: string;
  fuera: boolean;         // ya no está en ninguna rama
}

export interface Plano {
  ancho: number;
  alto: number;
  nodos: { id: string; mensaje: string; x: number; y: number; color: string; fuera: boolean; actual: boolean }[];
  lineas: { clave: string; d: string; color: string; fuera: boolean }[];
  etiquetas: { clave: string; nombre: string; tipo: TipoEtiqueta; x: number; y: number; color: string }[];
  head: { x: number; y: number } | null;
  hueco: { x: number; y: number } | null;     // dónde irá el primer commit
}
type TipoEtiqueta = 'rama' | 'remota' | 'etiqueta';

// Decide el sitio de cada commit: x es su posición en la historia; carril, su fila.
// main va arriba, cada rama en su carril, y lo que ya no está en ninguna rama donde quepa.
export function ubicarCommits(git: Git): Map<string, Lugar> {
  const lugares = new Map<string, Lugar>();
  const ocupados = new Set<string>();
  const ids = Object.keys(git.commits); // siempre los padres antes que los hijos
  const x: Record<string, number> = {};
  for (const id of ids) x[id] = Math.max(-1, ...git.commits[id].padres.map((p) => x[p])) + 1;

  const importancia = (rama: string) => ['develop', 'main'].indexOf(rama);
  const ramas = Object.keys(git.ramas).sort((a, b) => importancia(b) - importancia(a));
  const sueltos = [git.HEAD.commit, ...Object.values(git.remotas), ...Object.values(git.etiquetas).map((e) => e.id)].filter((id) => id !== undefined);
  const vivos = new Set([...ramas.map((r) => git.ramas[r]), ...sueltos].flatMap((id) => [...ancestros(git, id)]));
  const puntas: { id: string; rama?: string }[] = [
    ...ramas.map((rama) => ({ rama, id: git.ramas[rama] })),
    ...sueltos.map((id) => ({ id })),
    ...ids.slice().reverse().map((id) => ({ id })),
  ];

  puntas.forEach(({ rama, id: punta }, i) => {
    const cadena: string[] = [];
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

// Etiquetas de cada commit, de abajo arriba: tags, ramas de GitHub, otras ramas y la rama actual.
function repartirEtiquetas(git: Git) {
  const reparto: Record<string, { nombre: string; tipo: TipoEtiqueta }[]> = {};
  const poner = (id: string | undefined, nombre: string, tipo: TipoEtiqueta) => { if (id) (reparto[id] ??= []).push({ nombre, tipo }); };
  for (const [nombre, { id }] of Object.entries(git.etiquetas)) poner(id, nombre, 'etiqueta');
  for (const [nombre, id] of Object.entries(git.remotas)) poner(id, nombre, 'remota');
  for (const [nombre, id] of Object.entries(git.ramas)) if (nombre !== git.HEAD.rama) poner(id, nombre, 'rama');
  if (git.HEAD.rama) poner(git.ramas[git.HEAD.rama] ?? 'pendiente', git.HEAD.rama, 'rama');
  return reparto;
}

// ---------- Colores ----------

export interface Colores {
  ramas: Record<string, string>;
  commits: Record<string, string>;    // para que un commit conserve su color si su rama se borra
}

// Parte de los colores anteriores, para que nada cambie de color de un dibujo a otro.
export function repartirColores(git: Git, lugares: Map<string, Lugar>, antes: Colores): Colores {
  const ramas: Record<string, string> = {};
  const nombres = [...Object.keys(git.ramas), ...(git.HEAD.rama ? [git.HEAD.rama] : [])];
  for (const nombre of nombres) if (COLOR_FIJO[nombre] ?? antes.ramas[nombre]) ramas[nombre] = COLOR_FIJO[nombre] ?? antes.ramas[nombre];
  for (const nombre of nombres) {
    const gastados = Object.values(ramas);
    ramas[nombre] ??= COLORES.find((c) => !gastados.includes(c)) ?? COLORES[gastados.length % COLORES.length];
  }
  const commits = { ...antes.commits };
  for (const [id, { rama }] of lugares) if (rama) commits[id] = ramas[rama];
  return { ramas, commits };
}

// ---------- El plano completo ----------

// Una línea entre dos commits. Al salir de una rama se curva al principio; al fusionar, al final.
function trazarLinea([x1, y1]: Punto, [x2, y2]: Punto, curvaAlFinal: boolean) {
  const inicio = curvaAlFinal ? x2 - SEPARACION : x1;
  const fin = inicio + SEPARACION;
  return `M${x1} ${y1}L${inicio} ${y1}C${inicio + 76} ${y1} ${fin - 76} ${y2} ${fin} ${y2}L${x2} ${y2}`;
}
type Punto = [number, number];

export function calcularPlano(git: Git, lugares: Map<string, Lugar>, colores: Colores): Plano {
  if (!git.iniciado) return { ancho: 320, alto: 160, nodos: [], lineas: [], etiquetas: [], head: null, hueco: null };
  const etiquetas = repartirEtiquetas(git);
  const actual = commitActual(git)?.id;
  const conHead = actual ?? 'pendiente';

  // Cada carril necesita más o menos altura según las etiquetas que tenga encima.
  const alturas: number[] = [];
  const sitioArriba = (id: string) =>
    Math.max(26, 18 + (etiquetas[id]?.length ?? 0) * ALTO_ETIQUETA + (id === conHead ? ALTO_HEAD : 0));
  for (const [id, { carril }] of lugares) alturas[carril] = Math.max(alturas[carril] ?? 0, sitioArriba(id));
  if (!lugares.size) alturas[0] = sitioArriba('pendiente');
  const filas: number[] = [];
  alturas.forEach((alto, i) => { filas[i] = (i ? filas[i - 1] + BAJO : 0) + alto; });

  const punto = (id: string): Punto => {
    const lugar = lugares.get(id);
    return lugar ? [MARGEN + lugar.x * SEPARACION, filas[lugar.carril]] : [MARGEN, filas[0]];
  };
  const colorDe = (id: string) => colores.commits[id] ?? GRIS;

  const plano: Plano = {
    ancho: Math.max(320, MARGEN * 2 + Math.max(0, ...[...lugares.values()].map((l) => l.x)) * SEPARACION),
    alto: filas[filas.length - 1] + BAJO,
    nodos: [], lineas: [], etiquetas: [], head: null,
    hueco: lugares.size ? null : { x: MARGEN, y: filas[0] },
  };
  for (const [id, { fuera }] of lugares) {
    const { mensaje, padres } = git.commits[id];
    const [x, y] = punto(id);
    plano.nodos.push({ id, mensaje: mensaje.split('\n')[0], x, y, fuera, color: fuera ? GRIS : colorDe(id), actual: id === actual });
    padres.forEach((padre, i) => plano.lineas.push({
      clave: `${id}-${i}`, d: trazarLinea(punto(padre), punto(id), i > 0), fuera, color: fuera ? GRIS : colorDe(i ? padre : id),
    }));
  }
  for (const [id, lista] of Object.entries(etiquetas)) {
    const [x, y] = punto(id);
    lista.forEach(({ nombre, tipo }, i) => plano.etiquetas.push({
      clave: `${tipo}-${nombre}`, nombre, tipo, x, y: y - 32 - i * ALTO_ETIQUETA,
      color: tipo === 'etiqueta' ? '#e3b341' : tipo === 'remota' ? GRIS : colores.ramas[nombre],
    }));
  }
  const [x, y] = punto(conHead);
  plano.head = { x, y: y - 34 - (etiquetas[conHead]?.length ?? 0) * ALTO_ETIQUETA };
  return plano;
}

// Lo mismo, contado con palabras para quien usa un lector de pantalla.
export function describir(git: Git) {
  if (!git.iniciado) return 'Todavía no hay repositorio.';
  if (!commitActual(git)) return `Repositorio sin commits. HEAD está en la rama ${git.HEAD.rama}.`;
  const ramas = Object.entries(git.ramas).map(([nombre, id]) => `${nombre} en «${git.commits[id].mensaje.split('\n')[0]}»`);
  return `HEAD está en ${git.HEAD.rama ? `la rama ${git.HEAD.rama}` : 'un commit suelto'}. Ramas: ${ramas.join('; ')}.`;
}
