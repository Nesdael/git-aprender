// El repositorio del modo libre se guarda en este navegador.

import { crearGit, type Git } from '../git-engine';

const CLAVE = 'metro-git-libre';

export function cargarLibre(): Git | undefined {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    return guardado?.github ? { ...crearGit(), ...guardado } : undefined;
  } catch {
    return undefined;
  }
}

export function guardarLibre(git: Git) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(git));
  } catch { /* se puede jugar igual, solo que no se guarda */ }
}
