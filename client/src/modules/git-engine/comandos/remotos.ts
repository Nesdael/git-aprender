// remote, clone, fetch, pull y push.

import { comandosRamas } from './ramas';
import { cambiarCarpeta, operacionEnCurso } from '../fusiones';
import { USUARIO, copiarCommits, recibirEnGithub, repoDeUrl, urlDe } from '../github';
import { commitActual, esAncestro, leerConfig, moverRama, ponerEnCarpeta, tiene } from '../repositorio';
import { bien, mal, opcionNoIncluida, textoDe } from '../respuestas';
import type { Comando, Git, Linea, Repo, Respuesta } from '../tipos';

const repoNoEncontrado = (git: Git, url: string) => mal(['remote: Repository not found.', `fatal: repositorio '${url}' no encontrado`],
  `Revisa la dirección. En este GitHub ${Object.keys(git.github?.repos ?? {}).length
    ? `existen: ${Object.keys(git.github!.repos).map((n) => `\`${urlDe(n)}\``).join(' y ')}.` : 'no hay ningún repositorio.'}`);

const remotoDesconocido = (nombre: string) => mal(
  [`fatal: '${nombre}' no parece ser un repositorio git`, 'fatal: No se pudo leer del repositorio remoto.'],
  `No hay ningún remoto llamado «${nombre}». Mira los que tienes con \`git remote -v\`. Se añade con \`git remote add ${nombre} direccion\`.`
);

function traerDeRemoto(git: Git, remoto: string, { podar = false, soloRama = null }: { podar?: boolean; soloRama?: string | null } = {}): Respuesta {
  const url = git.remotos[remoto];
  const repo = repoDeUrl(git, url);
  if (!repo) return repoNoEncontrado(git, url);
  const lineas: Linea[] = [];
  for (const [rama, id] of Object.entries(repo.ramas)) {
    if (soloRama && rama !== soloRama) continue;
    const nombre = `${remoto}/${rama}`;
    const antes = git.remotas[nombre];
    if (antes === id) continue;
    copiarCommits(git.github!, git, id);
    git.remotas[nombre] = id;
    if (!antes) lineas.push(` * [nueva rama]      ${rama} -> ${nombre}`);
    else if (esAncestro(git, antes, id)) lineas.push(`   ${antes.slice(0, 7)}..${id.slice(0, 7)}  ${rama} -> ${nombre}`);
    else lineas.push(` + ${antes.slice(0, 7)}...${id.slice(0, 7)} ${rama} -> ${nombre}  (actualización forzada)`);
  }
  for (const [etiqueta, datos] of Object.entries(repo.etiquetas)) {
    if (tiene(git.etiquetas, etiqueta) || !tiene(git.commits, datos.id)) continue;
    git.etiquetas[etiqueta] = { ...datos };
    lineas.push(` * [nuevo tag]       ${etiqueta} -> ${etiqueta}`);
  }
  if (podar) {
    for (const nombre of Object.keys(git.remotas)) {
      if (!nombre.startsWith(`${remoto}/`) || tiene(repo.ramas, nombre.slice(remoto.length + 1))) continue;
      delete git.remotas[nombre];
      lineas.push(` - [eliminado]       (nada) -> ${nombre}`);
    }
  }
  return bien(lineas.length ? [`Desde ${url.replace(/\.git$/, '')}`, ...lineas] : []);
}

export const comandosRemotos = {
  remote(git: Git, args: string[]): Respuesta {
    const [accion, nombre, url] = args;
    if (!accion) return bien(Object.keys(git.remotos));
    if (accion === '-v' || accion === '--verbose') {
      return bien(Object.entries(git.remotos).flatMap(([n, u]) => [`${n}\t${u} (fetch)`, `${n}\t${u} (push)`]),
        Object.keys(git.remotos).length ? '' : 'Todavía no hay remotos.');
    }
    if (accion === 'add') {
      if (!nombre || !url) return mal(['uso: git remote add <nombre> <url>'], 'Falta el nombre (casi siempre `origin`) o la dirección.');
      if (tiene(git.remotos, nombre)) {
        return mal([`error: remoto ${nombre} ya existe.`], `Para cambiar su dirección usa \`git remote set-url ${nombre} direccion\`.`);
      }
      git.remotos[nombre] = url;
      return bien([], repoDeUrl(git, url) ? '' : 'Git no comprueba la dirección al añadirla, pero en este GitHub no existe ese repositorio. Revísala con `git remote -v`.');
    }
    if (accion === 'set-url' || accion === 'remove' || accion === 'rm' || accion === 'get-url') {
      if (!nombre || !tiene(git.remotos, nombre)) return mal([`error: No existe el remoto '${nombre ?? ''}'`], 'Mira los que tienes con `git remote -v`.');
      if (accion === 'get-url') return bien([git.remotos[nombre]]);
      if (accion === 'set-url') {
        if (!url) return mal(['uso: git remote set-url <nombre> <url>'], 'Falta la dirección nueva.');
        git.remotos[nombre] = url;
        return bien();
      }
      delete git.remotos[nombre];
      for (const r of Object.keys(git.remotas)) if (r.startsWith(`${nombre}/`)) delete git.remotas[r];
      for (const [r, datos] of Object.entries(git.seguimiento)) if (datos.remoto === nombre) delete git.seguimiento[r];
      return bien();
    }
    return opcionNoIncluida('remote', accion);
  },

  clone(git: Git, args: string[]): Respuesta {
    const [url] = args;
    if (!url) return mal(['fatal: Debes especificar un repositorio para clonar.'], 'Copia la dirección desde la página de GitHub.');
    if (url.startsWith('-') || args.length > 1) return opcionNoIncluida('clone', url.startsWith('-') ? url : args[1]);
    if (git.iniciado || Object.keys(git.archivos).length) {
      return mal(['fatal: la carpeta de destino ya existe y no está vacía'],
        git.iniciado ? 'Ya estás dentro de un repositorio. Clonar es para empezar en una carpeta vacía.' : 'Este simulador tiene una sola carpeta: vacíala antes con `rm`.');
    }
    const repo = repoDeUrl(git, url);
    if (!repo) return repoNoEncontrado(git, url);
    git.iniciado = true;
    git.remotos.origin = url;
    traerDeRemoto(git, 'origin');
    const { principal } = repo;
    git.HEAD = { rama: principal };
    git.seguimiento[principal] = { remoto: 'origin', rama: principal };
    const id = repo.ramas[principal];
    if (!id) return bien(["Clonando en 'metro'...", 'warning: Pareces haber clonado un repositorio sin contenido.']);
    ponerEnCarpeta(git, git.commits[id].archivos);
    moverRama(git, id, `clone: from ${url}`);
    return bien(["Clonando en 'metro'...", `Recibiendo objetos: 100% (${Object.keys(git.commits).length} commits), listo.`],
      'Git de verdad crea una carpeta nueva y hay que entrar en ella con `cd`. Aquí ya estás dentro.');
  },

  fetch(git: Git, args: string[]): Respuesta {
    const podar = args.includes('--prune') || args.includes('-p');
    const raro = args.find((a) => a.startsWith('-') && !['--prune', '-p', '--all'].includes(a));
    if (raro) return opcionNoIncluida('fetch', raro);
    const [remoto, rama] = args.filter((a) => !a.startsWith('-'));
    const remotos = remoto ? [remoto] : args.includes('--all') ? Object.keys(git.remotos)
      : [git.seguimiento[git.HEAD.rama ?? '']?.remoto ?? 'origin'];
    if (!Object.keys(git.remotos).length) return mal(['fatal: No hay ningún repositorio remoto especificado.'], 'Añade uno con `git remote add origin direccion`.');
    const lineas: Linea[] = [];
    for (const uno of remotos) {
      if (!tiene(git.remotos, uno)) return remotoDesconocido(uno);
      if (rama && !tiene(repoDeUrl(git, git.remotos[uno])?.ramas ?? {}, rama)) return mal([`fatal: no se pudo encontrar la referencia remota ${rama}`], 'Esa rama no existe en GitHub.');
      const respuesta = traerDeRemoto(git, uno, { podar, soloRama: rama });
      if (respuesta.error) return respuesta;
      lineas.push(...respuesta.lineas);
    }
    return bien(lineas, lineas.length ? 'Los commits ya están en tu computador, pero tu rama no se ha movido. Para unirlos: `git pull` o `git merge`.' : 'No hay nada nuevo en GitHub.');
  },

  pull(git: Git, args: string[]): Respuesta {
    let modo = ({ true: 'rebase', false: 'merge' } as Record<string, string>)[leerConfig(git, 'pull.rebase') ?? ''] ?? null;
    const nombres = [];
    for (const arg of args) {
      if (arg === '--rebase' || arg === '-r') modo = 'rebase';
      else if (arg === '--no-rebase') modo = 'merge';
      else if (arg === '--ff-only') modo = 'ff';
      else if (arg === '--no-edit') continue;
      else if (arg.startsWith('-')) return opcionNoIncluida('pull', arg);
      else nombres.push(arg);
    }
    if (git.fusion) return operacionEnCurso(git);
    if (!git.HEAD.rama) return mal(['fatal: No estás actualmente en una rama.'], 'Vuelve a una con `git switch main`.');
    const sigue = git.seguimiento[git.HEAD.rama];
    const remoto = nombres[0] ?? sigue?.remoto;
    const rama = nombres[1] ?? (remoto === sigue?.remoto ? sigue?.rama : undefined);
    if (remoto && !tiene(git.remotos, remoto)) return remotoDesconocido(remoto);
    if (!remoto || !rama) {
      if (tiene(git.remotos, remoto ?? 'origin')) traerDeRemoto(git, remoto ?? 'origin');
      return mal(['No hay información de rastreo para la rama actual.', 'Por favor especifica a qué rama quieres fusionar.'],
        `Git no sabe de dónde traer los cambios. Díselo: \`git pull ${remoto ?? 'origin'} ${git.HEAD.rama}\`.`);
    }
    const traido = traerDeRemoto(git, remoto);
    if (traido.error) return traido;
    const nombre = `${remoto}/${rama}`;
    const id = git.remotas[nombre];
    if (!id) return mal([`fatal: no se pudo encontrar la referencia remota ${rama}`], 'Esa rama no existe en GitHub.');
    const actual = commitActual(git);
    let respuesta: Respuesta;
    if (!actual) {
      const problema = cambiarCarpeta(git, git.commits[id].archivos, 'merge');
      if (problema) return problema;
      moverRama(git, id, 'pull: Fast-forward');
      respuesta = bien();
    } else {
      const divergen = !esAncestro(git, id, actual.id) && !esAncestro(git, actual.id, id);
      if (divergen && !modo) {
        return mal([...traido.lineas, 'fatal: Necesita especificar cómo reconciliar las ramas divergentes.'],
          'Tú y GitHub tienen commits distintos. Elige: `git pull --rebase` pone los tuyos después de los de GitHub, y `git pull --no-rebase` crea un commit de fusión.');
      }
      if (divergen && modo === 'ff') return mal([...traido.lineas, 'fatal: No es posible hacer fast-forward, abortando.'], 'Las dos ramas tienen commits propios.');
      respuesta = modo === 'rebase' && !esAncestro(git, actual.id, id)
        ? comandosRamas.rebase(git, [nombre])
        : comandosRamas.merge(git, [nombre, '-m', `Merge branch '${rama}' of ${git.remotos[remoto].replace(/\.git$/, '')}`]);
    }
    return { ...respuesta, lineas: [...traido.lineas, ...respuesta.lineas] };
  },

  push(git: Git, args: string[]): Respuesta {
    let fijar = false;
    let forzar: 'force' | 'lease' | null = null;
    let borrar = false;
    let etiquetas = false;
    const nombres = [];
    for (const arg of args) {
      if (arg === '-u' || arg === '--set-upstream') fijar = true;
      else if (arg === '-f' || arg === '--force') forzar = 'force';
      else if (arg === '--force-with-lease') forzar = 'lease';
      else if (arg === '--delete' || arg === '-d') borrar = true;
      else if (arg === '--tags') etiquetas = true;
      else if (arg.startsWith('-')) return opcionNoIncluida('push', arg);
      else nombres.push(arg);
    }
    const { rama: actual } = git.HEAD;
    const remoto = nombres[0] ?? git.seguimiento[actual ?? '']?.remoto ?? 'origin';
    let referencias = nombres.slice(1);
    if (!Object.keys(git.remotos).length) {
      return mal(['fatal: No hay destino configurado para push.'], 'Tu repositorio aún no conoce GitHub. Añade la dirección: `git remote add origin direccion`.');
    }
    if (!tiene(git.remotos, remoto)) return remotoDesconocido(remoto);
    if (!referencias.length && !etiquetas) {
      if (!actual) return mal(['fatal: No estás actualmente en una rama.'], 'Vuelve a una con `git switch main`.');
      if (!git.seguimiento[actual]) {
        return mal([`fatal: La rama actual ${actual} no tiene una rama upstream.`, 'Para realizar un push de la rama actual y configurar el remoto como upstream, use', '',
          `    git push --set-upstream origin ${actual}`],
        `Es el primer push de esta rama y Git no sabe a dónde enviarla. Usa \`git push -u origin ${actual}\`; después bastará con \`git push\`.`);
      }
      referencias = [`${actual}:${git.seguimiento[actual].rama}`];
    }

    const url = git.remotos[remoto];
    const repo = repoDeUrl(git, url);
    if (!repo) return repoNoEncontrado(git, url);
    if (!repo.colaborador) {
      return mal([`remote: Permission to ${repo.nombre}.git denied to ${USUARIO}.`, `fatal: no es posible acceder a '${url}': The requested URL returned error: 403`],
        'No tienes permiso para escribir en ese repositorio. Haz un fork en GitHub y envía ahí tus cambios.');
    }
    const lineas: Linea[] = [];
    if (etiquetas) referencias.push(...Object.keys(git.etiquetas).filter((e) => !tiene(repo.etiquetas, e)));
    let nueva = false;
    for (const referencia of referencias) {
      const [local, destino = local] = referencia.split(':').map((r) => (r === 'HEAD' ? actual ?? r : r));
      if (borrar || local === '') {
        const rama = borrar ? local : destino;
        if (!tiene(repo.ramas, rama)) return mal([`error: no se puede borrar '${rama}': la referencia remota no existe`], 'Esa rama no está en GitHub.');
        if (rama === repo.principal) return mal([`! [remote rejected] ${rama} (refusing to delete the current branch)`], 'GitHub no deja borrar la rama principal.');
        delete repo.ramas[rama];
        delete git.remotas[`${remoto}/${rama}`];
        lineas.push(` - [eliminado]       ${rama}`);
        continue;
      }
      if (tiene(git.etiquetas, local) && !tiene(git.ramas, local)) {
        if (tiene(repo.etiquetas, local)) continue;
        copiarCommits(git, git.github!, git.etiquetas[local].id);
        repo.etiquetas[local] = { ...git.etiquetas[local] };
        lineas.push(` * [nuevo tag]       ${local} -> ${local}`);
        continue;
      }
      const id = git.ramas[local];
      if (!id) {
        return mal([`error: src refspec ${local} no concuerda con ninguno`, `error: falló el push de algunas referencias a '${url}'`],
          commitActual(git) ? `No tienes ninguna rama llamada «${local}». Mira tus ramas con \`git branch\`.` : 'Todavía no hay commits que enviar.');
      }
      const respuesta = enviarRama(git, repo, { remoto, local, destino, id, forzar, url });
      if (respuesta.error) return respuesta;
      nueva ||= Boolean(respuesta.nueva) && destino !== repo.principal;
      if (fijar) git.seguimiento[local] = { remoto, rama: destino };
      lineas.push(...respuesta.lineas);
      if (fijar) lineas.push(`rama '${local}' configurada para rastrear '${remoto}/${destino}'.`);
    }
    if (!lineas.some((l) => textoDe(l).startsWith(' '))) return bien(['Everything up-to-date', ...lineas], 'GitHub ya tiene todo lo que hay en esta rama.');
    return bien([`To ${url}`, ...lineas], nueva ? 'La rama ya está en GitHub. Desde allí puedes abrir un pull request.' : '');
  },
} satisfies Record<string, Comando>;

function enviarRama(git: Git, repo: Repo, { remoto, local, destino, id, forzar, url }: { remoto: string; local: string; destino: string; id: string; forzar: 'force' | 'lease' | null; url: string }): Respuesta {
  const anterior = repo.ramas[destino];
  const nombre = `${remoto}/${destino}`;
  if (anterior === id) { git.remotas[nombre] = id; return bien(); }
  const fallo = `error: falló el push de algunas referencias a '${url}'`;

  if (anterior && repo.proteccion[destino]?.pr) {
    return { ...mal(['remote: error: GH006: Protected branch update failed.', 'remote: error: Changes must be made through a pull request.',
      ` ! [remote rejected] ${local} -> ${destino} (protected branch hook declined)`, fallo],
    `La rama \`${destino}\` está protegida: nadie puede hacer push directo. Lleva tus commits a otra rama y abre un pull request.`), rechazado: true };
  }
  const avanza = !anterior || (tiene(git.commits, anterior) && esAncestro(git, anterior, id));
  if (!avanza && forzar === 'lease' && git.remotas[nombre] !== anterior) {
    return { ...mal([` ! [rejected]        ${local} -> ${destino} (stale info)`, fallo],
      'Alguien subió commits que no has visto. `--force-with-lease` te frenó para no borrarlos. Haz `git fetch` y míralos.'), rechazado: true };
  }
  if (!avanza && !forzar) {
    const motivo = tiene(git.commits, anterior) ? 'non-fast-forward' : 'fetch first';
    return { ...mal([` ! [rejected]        ${local} -> ${destino} (${motivo})`, fallo],
      'GitHub tiene commits que tu rama no tiene, y tu push los borraría. Tráelos primero con `git pull` y vuelve a intentarlo.'), rechazado: true };
  }
  copiarCommits(git, git.github!, id);
  if (!Object.keys(repo.ramas).length) repo.principal = destino;
  recibirEnGithub(repo, destino, id);
  git.remotas[nombre] = id;
  const ruta = `${local} -> ${destino}`;
  if (!anterior) return { ...bien([` * [new branch]      ${ruta}`]), nueva: true };
  return bien([avanza ? `   ${anterior.slice(0, 7)}..${id.slice(0, 7)}  ${ruta}` : ` + ${anterior.slice(0, 7)}...${id.slice(0, 7)} ${ruta} (forced update)`]);
}
