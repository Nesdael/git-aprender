// Carpetas y nombres de archivo válidos.

import { mal } from './respuestas';
import type { Git, Respuesta } from './tipos';

export const existeCarpeta = (git: Git, ruta: string) => ruta === '' || git.carpetas.includes(ruta) ||
  Object.keys(git.archivos).some((n) => n.startsWith(`${ruta}/`));

export function nombreInvalido(git: Git, nombre: string): Respuesta | null {
  const carpeta = nombre.split('/').slice(0, -1).join('/');
  if (!existeCarpeta(git, carpeta)) {
    return mal([`${nombre}: No existe la carpeta ${carpeta}`], `Créala antes con \`mkdir -p ${carpeta}\`.`);
  }
  if (existeCarpeta(git, nombre)) return mal([`${nombre}: es una carpeta, no un archivo`]);
  if (['', '.', '..', '.git'].includes(nombre)) return mal([`${nombre}: no es un nombre de archivo válido`]);
  return null;
}
