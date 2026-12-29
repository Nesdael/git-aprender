// diff, show, mv, restore, reset, revert, reflog y stash.

import { nombreInvalido } from '../carpetas';
import { elegirLado } from './ramas';
import { combinarArchivos, lineasDiff } from '../diferencias';
import { aplicarCambios, avisoConflicto, cancelar, continuar, operacionEnCurso } from '../fusiones';
import { buscarCommit, cabeceraCommit, commitActual, enUnaLinea, estadoArchivos, hayCambios, moverRama, ponerEnCarpeta, resolverConflictos, textoEstado, tiene } from '../repositorio';
import { archivoNoEncontrado, bien, commitDesconocido, mal, opcionNoIncluida } from '../respuestas';
import type { Archivos, Comando, Commit, Git, Respuesta, Stash } from '../tipos';

export const comandosDeshacer = {
  diff(git: Git, args: string[]): Respuesta {
    let preparado = false;
    const nombres: string[] = [];
    const commits: Commit[] = [];
    for (const arg of args.flatMap((a) => (/^.+\.\..+$/.test(a) ? a.split('..') : [a]))) {
      if (arg === '--staged' || arg === '--cached') preparado = true;
      else if (arg === '--') continue;
      else if (arg.startsWith('-')) return opcionNoIncluida('diff', arg);
      else if (tiene(git.archivos, arg) || tiene(git.staging, arg)) nombres.push(arg);
      else {
        const commit = buscarCommit(git, arg);
        if (!commit) return commitDesconocido(arg);
        commits.push(commit);
      }
    }

    let antes: Archivos;
    let despues: Archivos;
    if (commits.length > 1) [antes, despues] = [commits[0].archivos, commits[1].archivos];
    else if (preparado) [antes, despues] = [(commits[0] ?? commitActual(git))?.archivos ?? {}, git.staging];
    else {
      antes = commits[0]?.archivos ?? git.staging;
      // Los archivos sin seguimiento no salen en git diff.
      despues = Object.fromEntries(Object.entries(git.archivos)
        .filter(([n]) => tiene(git.staging, n) || tiene(antes, n)));
    }
    if (nombres.length) {
      [antes, despues] = [antes, despues].map((zona) =>
        Object.fromEntries(Object.entries(zona).filter(([n]) => nombres.includes(n))));
    }

    const lineas = lineasDiff(antes, despues);
    if (lineas.length) return bien(lineas);
    let nota = 'No hay diferencias que mostrar.';
    if (!preparado && !commits.length) {
      const { preparados, sinSeguimiento } = estadoArchivos(git);
      if (preparados.length) nota += ' Tus cambios ya están en el staging: míralos con `git diff --staged`.';
      else if (sinSeguimiento.length) nota += ' Los archivos sin seguimiento no aparecen aquí.';
    }
    return bien([], nota);
  },

  show(git: Git, args: string[]): Respuesta {
    if (args.length > 1 || args[0]?.startsWith('-')) return opcionNoIncluida('show', args.find((a) => a.startsWith('-')) ?? args[1]);
    const commit = buscarCommit(git, args[0] ?? 'HEAD');
    if (!commit) return commitDesconocido(args[0] ?? 'HEAD');
    git.vistos.push(commit.id);
    const padre = git.commits[commit.padres[0]];
    const etiqueta = tiene(git.etiquetas, args[0] ?? '') ? git.etiquetas[args[0]] : null;
    return bien([
      ...(etiqueta?.mensaje ? [{ texto: `tag ${args[0]}`, clase: 'amarillo' }, '', etiqueta.mensaje, ''] : []),
      ...cabeceraCommit(git, commit),
      ...(commit.padres.length > 1 ? [] : ['', ...lineasDiff(padre?.archivos ?? {}, commit.archivos)]),
    ], commit.padres.length > 1 ? 'Es un commit de fusión: une dos ramas. Los cambios están en los commits de cada una.' : '');
  },

  mv(git: Git, args: string[]): Respuesta {
    const [origen, destino] = args;
    if (args.length !== 2) return mal(['uso: git mv <origen> <destino>'], 'Escribe el nombre actual y después el nuevo.');
    if (!tiene(git.staging, origen) || !tiene(git.archivos, origen)) {
      return mal([`fatal: fuente erronea, origen=${origen}, destino=${destino}`], 'Solo se pueden renombrar archivos que Git ya sigue.');
    }
    if (tiene(git.archivos, destino)) return mal([`fatal: el destino ya existe, origen=${origen}, destino=${destino}`]);
    const problema = nombreInvalido(git, destino);
    if (problema) return problema;
    for (const zona of [git.archivos, git.staging]) {
      zona[destino] = zona[origen];
      delete zona[origen];
    }
    return bien();
  },

  restore(git: Git, args: string[]): Respuesta {
    if (args[0] === '--ours' || args[0] === '--theirs') return elegirLado(git, args[0], args.slice(1));
    let preparado = false;
    let carpeta = false;
    let origen: string | null = null;
    let nombres: string[] = [];
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (arg === '--staged' || arg === '-S') preparado = true;
      else if (arg === '--worktree' || arg === '-W') carpeta = true;
      else if (arg === '--source' || arg === '-s') origen = args[++i] ?? '';
      else if (arg.startsWith('--source=')) origen = arg.slice(9);
      else if (arg === '--') continue;
      else if (arg.startsWith('-')) return opcionNoIncluida('restore', arg);
      else nombres.push(arg.replace(/^\.\/(?=.)/, ''));
    }
    if (!nombres.length) {
      return mal(['fatal: debes especificar la(s) ruta(s) a restaurar'],
        'Falta el nombre del archivo. Con un punto (`.`) los restauras todos.');
    }
    if (!preparado) carpeta = true;

    let fuente = git.staging; // de dónde se copia
    if (preparado || origen !== null) {
      const commit = buscarCommit(git, origen ?? 'HEAD');
      if (!commit) {
        return origen === null
          ? mal(['fatal: no se pudo resolver HEAD'], 'Aún no hay commits. Para sacar un archivo del staging usa `git rm --cached`.')
          : commitDesconocido(origen);
      }
      fuente = commit.archivos;
    }
    const conocidos = preparado ? { ...fuente, ...git.staging } : fuente;
    if (nombres.includes('.')) nombres = Object.keys(conocidos);
    const sinResolver = nombres.find((n) => git.fusion?.conflictos.includes(n));
    if (sinResolver !== undefined) {
      if (!preparado) {
        return mal([`error: ruta '${sinResolver}' no está fusionada`],
          `Tiene un conflicto. Ábrelo y resuélvelo, o cancela con \`git ${git.fusion!.tipo} --abort\`.`);
      }
      resolverConflictos(git, nombres);
    }
    const falta = nombres.find((n) => !tiene(conocidos, n));
    if (falta !== undefined) {
      return tiene(git.archivos, falta)
        ? mal([`error: ruta especificada '${falta}' no concordó con ningún archivo(s) conocido por git`],
          `Git no tiene ninguna versión guardada de \`${falta}\`, así que no puede restaurarlo.`)
        : archivoNoEncontrado(git, falta);
    }
    for (const nombre of nombres) {
      for (const zona of [preparado ? git.staging : null, carpeta ? git.archivos : null]) {
        if (!zona) continue;
        if (tiene(fuente, nombre)) zona[nombre] = fuente[nombre];
        else delete zona[nombre];
      }
    }
    return bien();
  },

  reset(git: Git, args: string[]): Respuesta {
    let modo: string | null = null;
    const resto: string[] = [];
    for (const arg of args) {
      if (['--soft', '--mixed', '--hard'].includes(arg)) modo = arg.slice(2);
      else if (arg === '--') continue;
      else if (arg.startsWith('-')) return opcionNoIncluida('reset', arg);
      else resto.push(arg);
    }

    let destino = commitActual(git);
    let nombreDestino = 'HEAD';
    const esArchivo = (n: string) => n === '.' || tiene(git.archivos, n) || tiene(git.staging, n);
    if (resto.length && !esArchivo(resto[0])) {
      nombreDestino = resto.shift()!;
      destino = buscarCommit(git, nombreDestino);
      if (!destino) return commitDesconocido(nombreDestino);
    }

    if (resto.length) { // git reset archivo: igual que restore --staged
      if (modo) {
        return mal([`fatal: No se puede hacer un reset ${modo} con rutas`], 'Con un archivo, usa solo `git reset archivo`.');
      }
      const falta = resto.find((n) => !esArchivo(n));
      if (falta !== undefined) return archivoNoEncontrado(git, falta);
      const guardados = destino?.archivos ?? {};
      resolverConflictos(git, resto.includes('.') ? [...(git.fusion?.conflictos ?? [])] : resto);
      for (const nombre of resto.includes('.') ? Object.keys({ ...guardados, ...git.staging }) : resto) {
        if (tiene(guardados, nombre)) git.staging[nombre] = guardados[nombre];
        else delete git.staging[nombre];
      }
      return bien();
    }

    modo ??= 'mixed';
    if (git.fusion) {
      if (modo === 'soft') {
        return mal(['fatal: No se puede hacer un reset soft en medio de una fusión.'], 'Termina o cancela antes lo que está a medias.');
      }
      if (git.fusion.tipo === 'rebase') git.fusion.conflictos = [];
      else git.fusion = null;
    }
    if (!destino) {
      if (modo === 'hard') ponerEnCarpeta(git, {});
      else if (modo === 'mixed') git.staging = {};
      return bien();
    }
    const perdiaCambios = modo === 'hard' && hayCambios(git);
    if (modo === 'hard') ponerEnCarpeta(git, destino.archivos);
    if (modo === 'mixed') git.staging = { ...destino.archivos };
    moverRama(git, destino.id, `reset: moving to ${nombreDestino}`);

    if (modo === 'hard') {
      return bien([`HEAD está ahora en ${enUnaLinea(destino)}`], perdiaCambios
        ? 'Los cambios que no estaban en un commit se borraron, y esos no se pueden recuperar. Usa `--hard` con cuidado.' : '');
    }
    const { sinPreparar } = estadoArchivos(git);
    if (modo === 'soft' || !sinPreparar.length) return bien();
    return bien(['Cambios fuera del área de stage tras el reset:',
      ...sinPreparar.map((a) => `${a.tipo === 'borrado' ? 'D' : 'M'}       ${a.nombre}`)]);
  },

  revert(git: Git, args: string[]): Respuesta {
    if (args[0] === '--abort') return cancelar(git, 'revert');
    if (args[0] === '--continue') return continuar(git, 'revert');
    let principal: number | null = null; // -m 1: cuál es el lado que se conserva al revertir una fusión
    const nombres = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--no-edit') continue;
      else if (args[i] === '-m') principal = Number(args[++i]);
      else if (args[i].startsWith('-')) return opcionNoIncluida('revert', args[i]);
      else nombres.push(args[i]);
    }
    if (git.fusion) return operacionEnCurso(git);
    if (nombres.length !== 1) {
      return mal(['uso: git revert <commit>'], 'Dile qué commit quieres deshacer, de uno en uno. Búscalo con `git log --oneline`.');
    }
    const commit = buscarCommit(git, nombres[0]);
    if (!commit) return commitDesconocido(nombres[0]);
    if (commit.padres.length > 1 && !commit.padres[(principal ?? 0) - 1]) {
      return mal([`error: el commit ${commit.id.slice(0, 7)} es una fusión pero no se entregó la opción -m.`],
        `Una fusión tiene dos padres. Con \`git revert -m 1 ${nombres[0]}\` te quedas con el lado de la rama que la recibió.`);
    }
    const titulo = commit.mensaje.split('\n')[0];
    const yaRevertido = /^Revert "(.*)"$/.exec(titulo); // revertir una reversión es volver a aplicar
    const respuesta = aplicarCambios(git, {
      tipo: 'revert',
      base: commit.archivos,
      suyo: git.commits[commit.padres[(principal ?? 1) - 1]]?.archivos ?? {},
      nombre: `parent of ${enUnaLinea(commit)}`,
      mensaje: `${yaRevertido ? `Reapply "${yaRevertido[1]}"` : `Revert "${titulo}"`}\n\nThis reverts commit ${commit.id}.`,
      accion: 'revert',
    });
    if (respuesta.vacio) {
      return mal(['nada para hacer commit, el árbol de trabajo está limpio'], 'Los cambios de ese commit ya estaban deshechos.');
    }
    if (!respuesta.error && !args.includes('--no-edit')) {
      respuesta.explicacion = 'Git de verdad abre un editor para que confirmes el mensaje. Aquí se usa el que propone.';
    }
    return respuesta;
  },

  reflog(git: Git, args: string[]): Respuesta {
    if (args.length && args[0] !== 'show') return opcionNoIncluida('reflog', args[0]);
    if (!git.reflog.length) return bien([], 'Todavía no hay movimientos de HEAD.');
    return bien(git.reflog.map(({ id, texto }, i) => `${id.slice(0, 7)} HEAD@{${i}}: ${texto}`));
  },

  stash(git: Git, args: string[]): Respuesta {
    const accion = args[0] && !args[0].startsWith('-') ? args[0] : 'push';
    const resto = args[0] === accion ? args.slice(1) : args;

    if (accion === 'push') return guardarStash(git, resto);
    if (accion === 'list') return bien(git.stash.map((s, i) => `stash@{${i}}: ${s.mensaje}`));
    if (accion === 'clear') { git.stash = []; return bien(); }
    if (!['pop', 'apply', 'drop'].includes(accion)) return opcionNoIncluida('stash', accion);

    const indice = /^(?:stash@\{(\d+)\}|(\d+))$/.exec(resto[0] ?? '0');
    const numero = indice ? Number(indice[1] ?? indice[2]) : -1;
    const guardado = git.stash[numero];
    if (!guardado) {
      return git.stash.length
        ? mal([`error: ${resto[0]} no es una referencia válida`], 'Mira los que tienes con `git stash list`.')
        : mal(['No se encontraron entradas de stash.'], 'El stash está vacío: primero aparta algo con `git stash`.');
    }
    if (accion !== 'drop') {
      const problema = aplicarStash(git, guardado);
      if (problema) return problema; // si hay conflictos, el stash se conserva
    }
    const lineas = accion === 'drop' ? [] : textoEstado(git);
    if (accion !== 'apply') {
      git.stash.splice(numero, 1);
      lineas.push(`Botado stash@{${numero}}`);
    }
    return bien(lineas);
  },
} satisfies Record<string, Comando>;

function guardarStash(git: Git, args: string[]): Respuesta {
  let conNuevos = false;
  let mensaje = '';
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '-u' || args[i] === '--include-untracked') conNuevos = true;
    else if ((args[i] === '-m' || args[i] === '--message') && args[i + 1]) mensaje = args[++i];
    else return opcionNoIncluida('stash', args[i]);
  }
  if (git.fusion) return operacionEnCurso(git);
  const actual = commitActual(git);
  if (!actual) return mal(['No tienes un commit inicial todavía'], 'El stash necesita al menos un commit.');

  const { sinSeguimiento } = estadoArchivos(git);
  const nuevos = conNuevos ? sinSeguimiento : [];
  if (!hayCambios(git) && !nuevos.length) {
    return bien(['No hay cambios locales para guardar'], sinSeguimiento.length
      ? 'Los archivos sin seguimiento no se apartan, salvo que añadas `-u`.' : '');
  }
  const sacar = (nombres: string[]) => Object.fromEntries(nombres
    .filter((n) => tiene(git.archivos, n)).map((n) => [n, git.archivos[n]]));
  git.stash.unshift({
    mensaje: mensaje ? `On ${git.HEAD.rama ?? '(sin rama)'}: ${mensaje}` : `WIP on ${git.HEAD.rama ?? '(sin rama)'}: ${enUnaLinea(actual)}`,
    base: actual.archivos,
    archivos: sacar(Object.keys(git.staging)),
    nuevos: sacar(nuevos),
  });
  for (const nombre of nuevos) delete git.archivos[nombre];
  ponerEnCarpeta(git, actual.archivos);
  return bien([`Directorio de trabajo guardado y estado de índice ${git.stash[0].mensaje}`]);
}

// Devuelve un error, o nada si salió bien.
function aplicarStash(git: Git, guardado: Stash): Respuesta | null {
  if (git.fusion) return operacionEnCurso(git);
  const { base, archivos, nuevos } = guardado;
  const guardados = commitActual(git)!.archivos;
  const tocados = Object.keys({ ...base, ...archivos }).filter((n) => base[n] !== archivos[n]);
  const ocupado = tocados.find((n) => git.archivos[n] !== guardados[n]) ??
    Object.keys(nuevos).find((n) => tiene(git.archivos, n));
  if (ocupado !== undefined) {
    return mal(['error: Los cambios locales de los siguientes archivos serían sobrescritos:', `        ${ocupado}`, 'Abortando'],
      `Has cambiado \`${ocupado}\` después de apartarlo. Haz un commit con ese cambio o descártalo antes de recuperar el stash.`);
  }
  const union = combinarArchivos(base, guardados, archivos, 'Stashed changes');
  for (const nombre of tocados) {
    if (tiene(union.archivos, nombre)) git.archivos[nombre] = union.archivos[nombre];
    else delete git.archivos[nombre];
    if (!tiene(base, nombre) && !union.conflictos.length) git.staging[nombre] = git.archivos[nombre];
  }
  if (union.conflictos.length) {
    const lados = Object.fromEntries(union.conflictos.map((n) => [n, { nuestro: guardados[n], suyo: archivos[n] }]));
    git.fusion = { tipo: 'stash', conflictos: union.conflictos, lados };
    return avisoConflicto(git);
  }
  Object.assign(git.archivos, nuevos);
  return null;
}
