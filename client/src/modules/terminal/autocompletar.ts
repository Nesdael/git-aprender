import { COMANDOS_CONSOLA, COMANDOS_GIT, type Git } from '../git-engine';

// Completa la última palabra, como la tecla Tab. Devuelve null si no hay una única opción.
export function autocompletar(git: Git, texto: string): string | null {
  const partes = texto.split(' ');
  const palabra = partes[partes.length - 1];
  if (!palabra) return null;
  const esGit = partes[0] === 'git';

  let opciones = [...Object.keys(git.archivos), ...(esGit ? Object.keys({ ...git.ramas, ...git.remotas, ...git.remotos }) : [])];
  if (partes.length === 1) opciones = ['git', ...Object.keys(COMANDOS_CONSOLA)];
  else if (partes.length === 2 && esGit) opciones = Object.keys(COMANDOS_GIT);

  const encontradas = opciones.filter((o) => o.startsWith(palabra));
  return encontradas.length === 1 ? [...partes.slice(0, -1), `${encontradas[0]} `].join(' ') : null;
}
