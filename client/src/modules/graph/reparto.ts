import { ancestros, commitActual, estadoArchivos, repoDeUrl, tiene, type Git } from '../git-engine';

export type IdZona = 'trabajo' | 'staging' | 'repositorio' | 'github';

export interface Ficha {
  nombre: string;
  estado: string;
  contenido: string | null;
}

// Decide qué archivos van en cada zona y con qué texto.
export function repartirArchivos(git: Git): Record<IdZona, Ficha[]> {
  const { preparados, sinPreparar, sinSeguimiento, ignorados, conflictos } = estadoArchivos(git);
  const guardados = commitActual(git)?.archivos ?? {};

  const estadoDe = (nombre: string) => {
    if (!git.iniciado) return 'sin Git';
    if (conflictos.includes(nombre)) return 'conflicto';
    if (sinSeguimiento.includes(nombre)) return 'sin seguimiento';
    if (ignorados.includes(nombre)) return 'ignorado';
    if (sinPreparar.some((a) => a.nombre === nombre)) return 'modificado';
    return preparados.some((a) => a.nombre === nombre) ? 'preparado' : 'al día';
  };
  const borrados = sinPreparar.filter((a) => a.tipo === 'borrado');

  return {
    trabajo: [
      ...Object.keys(git.archivos).sort().map((nombre) => ({ nombre, estado: estadoDe(nombre), contenido: git.archivos[nombre] })),
      ...borrados.map(({ nombre }) => ({ nombre, estado: 'borrado', contenido: null })),
    ],
    staging: preparados.map(({ nombre, tipo }) => ({ nombre, estado: tipo, contenido: tiene(git.staging, nombre) ? git.staging[nombre] : null })),
    repositorio: Object.keys(guardados).sort().map((nombre) => ({ nombre, estado: 'guardado', contenido: guardados[nombre] })),
    github: ramasEnGithub(git),
  };
}

// Las ramas que hay en GitHub y si tu computador ya las conoce.
function ramasEnGithub(git: Git): Ficha[] {
  if (!git.github) return [];
  const repo = repoDeUrl(git, git.remotos.origin ?? '') ?? git.github.repos[git.github.visible!];
  return Object.entries(repo.ramas).map(([nombre, id]) => ({
    nombre, contenido: id, estado: !git.iniciado ? 'rama' : tiene(git.commits, id) ? 'al día' : 'novedades',
  }));
}

// Cuántas cosas dibujar en cada figura: cajas en staging y un disco por commit.
export const contarCosas = (git: Git, reparto: Record<IdZona, Ficha[]>): Record<IdZona, number> =>
  ({
    trabajo: reparto.trabajo.length,
    staging: reparto.staging.length,
    repositorio: ancestros(git, commitActual(git)?.id).size,
    github: reparto.github.length,
  });
