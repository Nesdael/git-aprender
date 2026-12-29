import type { ConError, Git, Repo } from '../git-engine';

export type Seccion = 'codigo' | 'issues' | 'pulls' | 'actions' | 'ajustes';

// Qué se está viendo.
export interface Vista {
  seccion: Seccion;
  detalle?: number | 'nuevo';   // un issue o un pull request
  rama?: string;
  archivo?: string;
}

// Hace algo en GitHub y después va a otra vista. Si la acción devuelve { error }, solo lo muestra.
// La acción recibe una copia del repositorio, así que puede cambiarla con tranquilidad.
export type Hacer = <T>(accion: (git: Git, repo: Repo) => T | ConError, siguiente?: (resultado: T) => Vista) => void;

// Lo que recibe cada sección de la página.
export interface PropsSeccion {
  git: Git;
  repo: Repo;
  vista: Vista;
  ir: (vista: Vista) => void;
  hacer: Hacer;
}
