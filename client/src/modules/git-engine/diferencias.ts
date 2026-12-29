// Comparar textos línea por línea y combinar dos versiones de un archivo.

import { tiene } from './repositorio';
import type { Archivos } from './tipos';

interface Trozo {
  ini: number;
  fin: number;
  lineas: string[];
}
type Conflicto = Parte & { a: string[]; b: string[] };

// Una parte del texto combinado: líneas iguales, un cambio de un solo lado o un conflicto (a, b).
interface Parte {
  igual?: string[];
  cambio?: string[];
  a?: string[];
  b?: string[];
}

export const separarLineas = (texto: string) => (texto === '' ? [] : texto.replace(/\n$/, '').split('\n'));

// Compara dos textos línea por línea. Devuelve { signo, linea }, donde el signo es
// "+" (añadida), "-" (quitada) o " " (igual). Busca la secuencia común más larga.
export function compararLineas(antes: string, despues: string) {
  const a = separarLineas(antes);
  const b = separarLineas(despues);
  // comunes[i][j]: cuántas líneas comparten a desde i y b desde j
  const comunes = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      comunes[i][j] = a[i] === b[j] ? comunes[i + 1][j + 1] + 1 : Math.max(comunes[i + 1][j], comunes[i][j + 1]);
    }
  }
  const resultado: { signo: '+' | '-' | ' '; linea: string }[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      resultado.push({ signo: ' ', linea: a[i++] });
      j++;
    } else if (i < a.length && (j === b.length || comunes[i + 1][j] >= comunes[i][j + 1])) {
      resultado.push({ signo: '-', linea: a[i++] });
    } else {
      resultado.push({ signo: '+', linea: b[j++] });
    }
  }
  return resultado;
}

const COLOR_SIGNO = { '+': 'verde', '-': 'rojo', ' ': '' };

export function lineasDiff(antes: Archivos, despues: Archivos) {
  const salida: { texto: string; clase: string }[] = [];
  const nombres = [...new Set([...Object.keys(antes), ...Object.keys(despues)])].sort();
  for (const nombre of nombres) {
    if (antes[nombre] === despues[nombre]) continue;
    const esNuevo = !tiene(antes, nombre);
    const seBorro = !tiene(despues, nombre);
    salida.push({ texto: `diff --git a/${nombre} b/${nombre}`, clase: 'fuerte' });
    if (esNuevo) salida.push({ texto: 'new file mode 100644', clase: 'fuerte' });
    if (seBorro) salida.push({ texto: 'deleted file mode 100644', clase: 'fuerte' });

    const cambios = compararLineas(antes[nombre] ?? '', despues[nombre] ?? '');
    if (!cambios.length) continue;
    salida.push(
      { texto: `--- ${esNuevo ? '/dev/null' : `a/${nombre}`}`, clase: 'fuerte' },
      { texto: `+++ ${seBorro ? '/dev/null' : `b/${nombre}`}`, clase: 'fuerte' }
    );

    // Solo se enseñan los cambios y las 3 líneas de alrededor.
    const cerca = cambios.map((_, i) => cambios.slice(Math.max(0, i - 3), i + 4).some((c) => c.signo !== ' '));
    let viejas = 0;
    let nuevas = 0;
    for (let i = 0; i < cambios.length; i++) {
      if (cerca[i] && !cerca[i - 1]) {
        let fin = i;
        while (cerca[fin]) fin++;
        const trozo = cambios.slice(i, fin);
        const v = trozo.filter((c) => c.signo !== '+').length;
        const n = trozo.filter((c) => c.signo !== '-').length;
        salida.push({ texto: `@@ -${viejas + (v ? 1 : 0)},${v} +${nuevas + (n ? 1 : 0)},${n} @@`, clase: 'azul' });
      }
      const { signo, linea } = cambios[i];
      if (cerca[i]) salida.push({ texto: signo + linea, clase: COLOR_SIGNO[signo] });
      if (signo !== '+') viejas++;
      if (signo !== '-') nuevas++;
    }
  }
  return salida;
}

// Convierte la comparación en una lista de trozos cambiados: { ini, fin, lineas }.
function trozosCambiados(base: string, version: string) {
  const trozos: Trozo[] = [];
  let posicion = 0;
  let trozo: Trozo | null = null;
  for (const { signo, linea } of compararLineas(base, version)) {
    if (signo === ' ') { trozo = null; posicion++; continue; }
    if (!trozo) trozos.push(trozo = { ini: posicion, fin: posicion, lineas: [] });
    if (signo === '-') trozo.fin = ++posicion;
    else trozo.lineas.push(linea);
  }
  return trozos;
}

// Une dos versiones que salieron de la misma base. Si ambas tocaron
// las mismas líneas, hay conflicto y se dejan las marcas <<<<<<< y >>>>>>>.
export function combinarTexto(base: string, nuestro: string, suyo: string, nombreSuyo: string) {
  const lineas = separarLineas(base);
  const lados = [trozosCambiados(base, nuestro), trozosCambiados(base, suyo)];
  const partes: Parte[] = [];
  let posicion = 0;

  while (lados[0].length || lados[1].length) {
    // Junta los trozos que se tocan entre sí.
    const ini = Math.min(...lados.map((l) => l[0]?.ini ?? Infinity));
    let fin = ini;
    const grupo: Trozo[][] = [[], []];
    for (let sigue = true; sigue;) {
      sigue = false;
      lados.forEach((lado, i) => {
        while (lado.length && lado[0].ini <= fin) {
          fin = Math.max(fin, lado[0].fin);
          grupo[i].push(lado.shift()!);
          sigue = true;
        }
      });
    }
    partes.push({ igual: lineas.slice(posicion, ini) });
    const [a, b] = grupo.map((trozos) => {
      const texto: string[] = [];
      let p = ini;
      for (const t of trozos) { texto.push(...lineas.slice(p, t.ini), ...t.lineas); p = t.fin; }
      return [...texto, ...lineas.slice(p, fin)];
    });
    if (!grupo[1].length || a.join('\n') === b.join('\n')) partes.push({ cambio: a });
    else if (!grupo[0].length) partes.push({ cambio: b });
    else partes.push(...recortarConflicto(a, b));
    posicion = fin;
  }
  partes.push({ igual: lineas.slice(posicion) });

  const unidas = unirConflictosCercanos(partes);
  const texto: string[] = unidas.flatMap((p) => p.igual ?? p.cambio ??
    ['<<<<<<< HEAD', ...p.a!, '=======', ...p.b!, `>>>>>>> ${nombreSuyo}`]);
  return { texto: texto.map((l) => `${l}\n`).join(''), conflicto: unidas.some((p) => p.a) };
}

// Deja dentro del conflicto solo las líneas que de verdad son distintas.
function recortarConflicto(a: string[], b: string[]): Parte[] {
  const partes: Parte[] = [];
  const unir = (lineas: string[]) => lineas.map((l) => `${l}\n`).join('');
  for (const { signo, linea } of compararLineas(unir(a), unir(b))) {
    const ultima = partes[partes.length - 1];
    if (signo === ' ') {
      if (ultima?.igual) ultima.igual.push(linea);
      else partes.push({ igual: [linea] });
    } else {
      if (!ultima?.a) partes.push({ a: [], b: [] });
      (partes[partes.length - 1] as Conflicto)[signo === '-' ? 'a' : 'b'].push(linea);
    }
  }
  return partes;
}

const esConflicto = (parte: Parte | undefined): parte is Conflicto => Boolean(parte?.a);

// Como Git, junta dos conflictos si entre ellos hay 3 líneas iguales o menos.
function unirConflictosCercanos(partes: Parte[]): Parte[] {
  const salida: Parte[] = [];
  for (const parte of partes) {
    if (parte.igual && !parte.igual.length) continue;
    const [previo, medio] = salida.slice(-2);
    const ultima = salida[salida.length - 1];
    if (esConflicto(parte) && esConflicto(ultima)) {
      ultima.a.push(...parte.a);
      ultima.b.push(...parte.b);
    } else if (esConflicto(parte) && esConflicto(previo) && medio?.igual && medio.igual.length <= 3) {
      salida.pop();
      previo.a.push(...medio.igual, ...parte.a);
      previo.b.push(...medio.igual, ...parte.b);
    } else if (parte.igual && ultima?.igual) {
      ultima.igual.push(...parte.igual);
    } else salida.push(parte);
  }
  return salida;
}

// Lo mismo, pero para todos los archivos a la vez.
export function combinarArchivos(base: Archivos, nuestro: Archivos, suyo: Archivos, nombreSuyo: string): { archivos: Archivos; conflictos: string[] } {
  const archivos = { ...nuestro };
  const conflictos = [];
  for (const nombre of new Set([...Object.keys(base), ...Object.keys(suyo)])) {
    const [b, n, s] = [base[nombre], nuestro[nombre], suyo[nombre]];
    if (s === b || s === n) continue;             // el otro lado no aporta nada nuevo
    if (n === b) {                                // solo cambió el otro lado
      if (s === undefined) delete archivos[nombre];
      else archivos[nombre] = s;
    } else if (n === undefined || s === undefined) {
      conflictos.push(nombre);
      archivos[nombre] = n ?? s;
    } else {
      const union = combinarTexto(b ?? '', n, s, nombreSuyo);
      archivos[nombre] = union.texto;
      if (union.conflicto) conflictos.push(nombre);
    }
  }
  return { archivos, conflictos };
}
