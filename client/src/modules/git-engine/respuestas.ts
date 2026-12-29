// Las respuestas de los comandos y los mensajes que explican los errores más comunes.

import type { Git, Linea, Respuesta } from './tipos';

// Toda respuesta tiene la misma forma. Cada línea es un texto o { texto, clase }.
export const bien = (lineas: Linea[] = [], explicacion: string = ''): Respuesta => ({ error: false, lineas, explicacion });

// El texto de una línea, venga sola o con color.
export const textoDe = (linea: Linea) => (typeof linea === 'string' ? linea : linea.texto);

export const mal = (lineas: Linea[], explicacion = ''): Respuesta => ({ error: true, lineas, explicacion });

export const opcionNoIncluida = (comando: string, opcion: string) => mal(
  [`git ${comando}: la opción «${opcion}» no está incluida en este simulador`],
  'Puede que en Git de verdad sí exista, pero aquí todavía no se puede usar.'
);

// Cuántas letras hay que cambiar para pasar de una palabra a otra (para sugerir correcciones).
export function distancia(a: string, b: string) {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva.push(Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    fila = nueva;
  }
  return fila[b.length];
}

export function masParecido(palabra: string, opciones: string[]): string | undefined {
  const candidatas = opciones
    .map((opcion) => ({ opcion, d: distancia(palabra, opcion) }))
    .filter(({ d }) => d <= 2)
    .sort((x, y) => x.d - y.d);
  return candidatas[0]?.opcion;
}

export function archivoNoEncontrado(git: Git, nombre: string) {
  const parecido = masParecido(nombre, Object.keys(git.archivos));
  return mal(
    [`fatal: ruta especificada '${nombre}' no concordó con ningún archivo`],
    `No hay ningún archivo llamado «${nombre}». ` +
      (parecido ? `¿Quisiste decir \`${parecido}\`?` : 'Escribe `ls` para ver los nombres exactos.')
  );
}

export const commitDesconocido = (nombre: string) => mal(
  [`fatal: argumento ambiguo '${nombre}': revisión desconocida o ruta fuera del árbol de trabajo`],
  'No encuentro ese commit ni ese archivo. Mira los códigos con `git log --oneline`. `HEAD` es el commit actual y `HEAD~1`, el anterior.'
);

export const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;
