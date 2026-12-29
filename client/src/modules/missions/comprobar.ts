import { crearGit, ejecutarLinea, type Git } from '../git-engine';
import type { Mision } from './tipos';

// Dice qué objetivos están hechos. "logrados" es el resultado de la vez anterior:
// sirve para recordar los permanentes, que solo cuentan si los de antes ya están.
export function revisarObjetivos(mision: Mision, git: Git, logrados: boolean[] = []): boolean[] {
  const resultado: boolean[] = [];
  mision.objetivos.forEach((objetivo, i) => {
    if (!objetivo.permanente) resultado[i] = objetivo.cumplido(git);
    else resultado[i] = Boolean(logrados[i]) || (resultado.every(Boolean) && objetivo.cumplido(git));
  });
  return resultado;
}

// Deja un repositorio listo para empezar la misión.
export function prepararMision(mision: Mision, nombre = ''): Git {
  const git = crearGit();
  git.archivos = { ...mision.archivos };
  // Solo en la primera misión hay que decirle a Git quién eres.
  if (mision.comandos.length || mision.nivel > 1 || mision.libre) {
    git.config.global = { 'user.name': nombre || 'Alex', 'user.email': 'tu@villarama.dev' };
  }
  mision.github?.(git);
  for (const comando of mision.comandos) ejecutarLinea(git, comando);
  mision.despues?.(git);
  git.registro = [];
  git.vistos = [];
  return git;
}
