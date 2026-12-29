// Aplicar los cambios de otro commit. Lo usan merge, rebase, cherry-pick, revert y stash.
// Si hay un conflicto, git.fusion guarda lo que quedó a medias.

import { combinarArchivos } from './diferencias';
import { commitActual, enUnaLinea, estadoArchivos, guardarCommit, moverRama, ponerEnCarpeta, tiene } from './repositorio';
import { bien, mal } from './respuestas';
import type { Archivos, RebasePendiente, Fusion, Git, Respuesta } from './tipos';

// Pasa de los archivos del commit actual a los de "destino", conservando los cambios
// que no estorban. Devuelve un error si se perdería algo, o null.
export function cambiarCarpeta(git: Git, destino: Archivos, accion: string): Respuesta | null {
  const actuales = commitActual(git)?.archivos ?? {};
  const cambian = Object.keys({ ...actuales, ...destino }).filter((n) => actuales[n] !== destino[n]);
  const estorba = cambian.find((n) => {
    if (git.staging[n] === destino[n] && tiene(git.staging, n)) return false;
    if (!tiene(actuales, n) && !tiene(git.staging, n)) return tiene(git.archivos, n) && git.archivos[n] !== destino[n];
    return git.staging[n] !== actuales[n] || (tiene(git.archivos, n) && git.archivos[n] !== actuales[n]);
  });
  if (estorba !== undefined) {
    return mal([`error: Los cambios locales de los siguientes archivos serían sobrescritos por ${accion}:`, `        ${estorba}`, 'Abortando'],
      `Perderías lo que cambiaste en \`${estorba}\`. Guárdalo en un commit o apártalo con \`git stash\` y repite el comando.`);
  }
  for (const nombre of cambian) {
    if (tiene(git.staging, nombre) && git.staging[nombre] === destino[nombre]) continue;
    for (const zona of [git.archivos, git.staging]) {
      if (tiene(destino, nombre)) zona[nombre] = destino[nombre];
      else delete zona[nombre];
    }
  }
  return null;
}

export function operacionEnCurso(git: Git) {
  const { tipo } = git.fusion!;
  if (tipo === 'stash') {
    return mal(['error: tienes archivos sin fusionar'], 'Resuelve antes los conflictos y márcalos con `git add`.');
  }
  return mal([`fatal: hay un ${tipo} en curso`],
    `Termínalo antes: resuelve los conflictos, o cancélalo con \`git ${tipo} --abort\`.`);
}

// Suma al commit actual lo que va de "base" a "suyo" y crea un commit.
// Lo usan merge, cherry-pick, revert y rebase.
export function aplicarCambios(git: Git, { tipo, base, suyo, nombre, mensaje, autor, otroPadre, accion }: { tipo: Fusion['tipo']; base: Archivos; suyo: Archivos; nombre: string; mensaje: string; autor?: string; otroPadre?: string; accion: string }): Respuesta {
  const actual = commitActual(git)!;
  if (estadoArchivos(git).preparados.length) {
    return mal([`error: tus cambios locales serían sobrescritos por ${tipo}.`, `fatal: ${tipo} falló`],
      'Tienes cambios preparados. Haz un commit o apártalos con `git stash` antes de seguir.');
  }
  const { archivos, conflictos } = combinarArchivos(base, actual.archivos, suyo, nombre);
  const antes = { archivos: { ...git.archivos }, staging: { ...git.staging } };
  const problema = cambiarCarpeta(git, archivos, tipo);
  if (problema) return problema;

  if (conflictos.length) {
    const lados: Fusion['lados'] = {};
    for (const n of conflictos) {
      lados[n] = { nuestro: actual.archivos[n], suyo: suyo[n] };
      if (tiene(actual.archivos, n)) git.staging[n] = actual.archivos[n];
      else delete git.staging[n];
    }
    git.fusion = { tipo, conflictos, lados, antes, mensaje, autor, otroPadre, accion };
    return avisoConflicto(git);
  }
  if (!otroPadre && Object.keys({ ...archivos, ...actual.archivos }).every((n) => archivos[n] === actual.archivos[n])) {
    return { ...bien(), vacio: true };
  }
  const padres = otroPadre ? [actual.id, otroPadre] : [actual.id];
  return bien(guardarCommit(git, { mensaje, archivos, padres, accion, autor }));
}

export function avisoConflicto(git: Git): Respuesta {
  const { tipo, conflictos, lados } = git.fusion!;
  const lineas = conflictos.map((n) => (lados[n].nuestro === undefined || lados[n].suyo === undefined
    ? `CONFLICTO (modificar/eliminar): ${n} se eliminó en un lado y se modificó en el otro`
    : `CONFLICTO (contenido): Conflicto de fusión en ${n}`));
  const cierre = ({ merge: 'git commit', stash: 'git stash drop' } as Record<string, string>)[tipo] ?? `git ${tipo} --continue`;
  return {
    ...mal([...lineas, tipo === 'merge'
      ? 'Fusión automática falló; arregle los conflictos y luego realice un commit con el resultado.'
      : 'Resuelve los conflictos y marca los archivos con "git add".'],
    `No es un error tuyo: los dos lados cambiaron las mismas líneas y Git te pide decidir. Abre \`${conflictos[0]}\`, elige qué se queda, ` +
      `márcalo con \`git add ${conflictos[0]}\` y termina con \`${cierre}\`.`),
    conflicto: true,
  };
}

export function cancelar(git: Git, tipo: Fusion['tipo']): Respuesta {
  if (git.fusion?.tipo !== tipo) return mal([`fatal: No hay un ${tipo} en curso`], 'No hay nada que cancelar.');
  const { antes, rebase } = git.fusion!;
  git.fusion = null;
  if (rebase) {
    git.HEAD = { ...rebase.HEAD };
    git.reflog.unshift({ id: commitActual(git)!.id, texto: `rebase (abort): returning to ${git.HEAD.rama ?? 'HEAD'}` });
    ponerEnCarpeta(git, commitActual(git)!.archivos);
  } else {
    git.archivos = antes!.archivos;
    git.staging = antes!.staging;
  }
  return bien([], 'Cancelado: todo está como antes de empezar.');
}

export function continuar(git: Git, tipo: Fusion['tipo']): Respuesta {
  if (git.fusion?.tipo !== tipo) return mal([`fatal: No hay un ${tipo} en curso`], 'No hay nada que continuar.');
  if (git.fusion.conflictos.length) return faltanConflictos(git);
  const { mensaje, autor, otroPadre, accion, rebase } = git.fusion!;
  const actual = commitActual(git)!;
  const archivos = { ...git.staging };
  const hayAlgo = Object.keys({ ...archivos, ...actual.archivos }).some((n) => archivos[n] !== actual.archivos[n]);
  const padres = otroPadre ? [actual.id, otroPadre] : [actual.id];
  git.fusion = null;
  const lineas = hayAlgo || otroPadre ? guardarCommit(git, { mensaje: mensaje!, archivos, padres, accion: accion!, autor }) : [];
  if (!rebase) return bien(lineas);
  const final = seguirRebase(git, rebase);
  return { ...final, lineas: [...lineas, ...final.lineas] };
}

export const faltanConflictos = (git: Git) => mal(
  ['error: No es posible continuar porque tienes archivos sin fusionar.', ...git.fusion!.conflictos.map((n) => `U       ${n}`)],
  `Falta resolver \`${git.fusion!.conflictos[0]}\`. Ábrelo, quita las marcas y ejecuta \`git add ${git.fusion!.conflictos[0]}\`.`
);

export function seguirRebase(git: Git, rebase: RebasePendiente): Respuesta {
  while (rebase.pendientes.length) {
    const commit = git.commits[rebase.pendientes.shift()!];
    const actual = commitActual(git)!;
    if (commit.padres[0] === actual.id) { // ya está en su sitio
      cambiarCarpeta(git, commit.archivos, 'rebase');
      moverRama(git, commit.id, `rebase (pick): ${commit.mensaje.split('\n')[0]}`);
      continue;
    }
    const respuesta = aplicarCambios(git, {
      tipo: 'rebase',
      base: git.commits[commit.padres[0]]?.archivos ?? {},
      suyo: commit.archivos,
      nombre: enUnaLinea(commit),
      mensaje: commit.mensaje,
      autor: commit.autor,
      accion: 'rebase (pick)',
    });
    if (respuesta.conflicto) git.fusion!.rebase = rebase;
    if (respuesta.error) return respuesta;
  }
  const { id } = commitActual(git)!;
  if (rebase.HEAD.rama) git.ramas[rebase.HEAD.rama] = id;
  git.HEAD = rebase.HEAD.rama ? { rama: rebase.HEAD.rama } : { commit: id };
  git.reflog.unshift({ id, texto: `rebase (finish): returning to ${rebase.HEAD.rama ? `refs/heads/${rebase.HEAD.rama}` : 'HEAD'}` });
  return bien([`Rebase aplicado satisfactoriamente y actualizado ${rebase.HEAD.rama ? `refs/heads/${rebase.HEAD.rama}` : 'HEAD'}.`]);
}
