// Leer y cambiar el repositorio simulado. Aquí están las piezas que usan todos los comandos.

import { compararLineas, separarLineas } from './diferencias';
import { plural } from './respuestas';
import type { Archivos, CambioArchivo, Commit, Git, Linea, TipoCambio } from './tipos';

// Tanto tu computador como GitHub guardan commits, y las dos historias se recorren igual.
export type ConCommits = Pick<Git, 'commits'>;

export function crearGit(): Git {
  return {
    archivos: {},                       // directorio de trabajo: nombre -> contenido
    staging: {},                        // el índice: todo lo que irá en el próximo commit
    commits: {},                        // id -> { id, mensaje, padres, archivos, autor, fecha }
    ramas: {},                          // nombre -> id del commit al que apunta
    etiquetas: {},                      // nombre -> { id, mensaje }
    HEAD: { rama: 'main' },             // { rama } o, si está suelto, { commit }
    anterior: null,                     // el HEAD de antes, para "git switch -"
    remotos: {},                        // origin -> dirección en GitHub
    remotas: {},                        // "origin/main" -> id: lo último que sabemos de GitHub
    seguimiento: {},                    // rama local -> { remoto, rama }
    github: null,                       // el GitHub simulado (ver github.js)
    carpetas: [],                       // carpetas creadas con mkdir que aún están vacías
    fusion: null,                       // merge, rebase... a medias (ver git-ramas.js)
    config: { global: {}, local: {} },
    iniciado: false,                    // ¿ya se hizo git init?
    reflog: [],                         // por dónde ha pasado HEAD: { id, texto }, lo más nuevo primero
    stash: [],                          // cambios apartados, lo más nuevo primero
    registro: [],                       // comandos de git que salieron bien (lo usan las misiones)
    vistos: [],                         // commits abiertos con git show (lo usan las misiones)
  };
}

export const tiene = (objeto: object, clave: string) => Object.hasOwn(objeto, clave);

export function commitActual(git: Git): Commit | null {
  const id = git.HEAD.rama ? git.ramas[git.HEAD.rama] : git.HEAD.commit;
  return id ? git.commits[id] : null;
}

export const nombreHEAD = (git: Git) => git.HEAD.rama ?? `HEAD desacoplada en ${git.HEAD.commit.slice(0, 7)}`;

// Un commit y todos los que hay antes de él, por cualquier camino.
export function ancestros(git: ConCommits, id: string | undefined) {
  const vistos = new Set<string>();
  const cola: (string | undefined)[] = [id];
  while (cola.length) {
    const actual = cola.pop();
    if (!actual || vistos.has(actual)) continue;
    vistos.add(actual);
    cola.push(...git.commits[actual].padres);
  }
  return vistos;
}

export const esAncestro = (git: ConCommits, viejo: string, nuevo: string) => ancestros(git, nuevo).has(viejo);

// El último commit que comparten dos historias: donde se separaron.
export function ancestroComun(git: ConCommits, a: string, b: string) {
  const deA = ancestros(git, a);
  const deB = ancestros(git, b);
  return Object.keys(git.commits).filter((id) => deA.has(id) && deB.has(id)).pop();
}

// Los commits desde el actual hacia atrás, siguiendo siempre el primer padre.
export function historia(git: Git) {
  const commits = [];
  for (let c = commitActual(git); c; c = git.commits[c.padres[0]]) commits.push(c);
  return commits;
}

export function moverRama(git: Git, id: string, texto: string) {
  if (git.HEAD.rama) git.ramas[git.HEAD.rama] = id;
  else git.HEAD = { commit: id };
  git.reflog.unshift({ id, texto });
}

export function leerConfig(git: Git, clave: string): string | undefined {
  return git.config.local[clave] ?? git.config.global[clave];
}

// ¿Algún patrón de .gitignore coincide con este archivo? Gana el último que coincida.
export function esIgnorado(git: Git, nombre: string) {
  let ignorado = false;
  for (let patron of separarLineas(git.archivos['.gitignore'] ?? '')) {
    patron = patron.trim();
    if (!patron || patron.startsWith('#')) continue;
    const alReves = patron.startsWith('!');
    const expresion = patron.replace(/^!?\/?/, '').replace(/\/$/, '')
      .replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*+/g, '[^/]*').replace(/\?/g, '[^/]');
    const inicio = /^!?\/|\/./.test(patron) ? '^' : '(^|/)'; // sin barra, vale en cualquier carpeta
    const final = patron.endsWith('/') ? '/' : '(/|$)';
    if (new RegExp(inicio + expresion + final).test(nombre)) ignorado = !alReves;
  }
  return ignorado;
}

// Compara las tres zonas y dice en qué situación está cada archivo.
export function estadoArchivos(git: Git) {
  const guardados = commitActual(git)?.archivos ?? {};
  const { staging, archivos } = git;
  const preparados: CambioArchivo[] = [];      // staging distinto del último commit
  const sinPreparar: CambioArchivo[] = [];     // directorio de trabajo distinto del staging
  const sinSeguimiento: string[] = [];  // Git aún no los conoce
  const ignorados: string[] = [];       // no los conoce y .gitignore dice que no importa

  const nombres = new Set([...Object.keys(guardados), ...Object.keys(staging), ...Object.keys(archivos)]);
  const conflictos = [...(git.fusion?.conflictos ?? [])].sort();
  for (const nombre of [...nombres].sort()) {
    if (conflictos.includes(nombre)) continue;
    if (tiene(staging, nombre)) {
      if (!tiene(guardados, nombre)) preparados.push({ nombre, tipo: 'nuevo' });
      else if (guardados[nombre] !== staging[nombre]) preparados.push({ nombre, tipo: 'modificado' });

      if (!tiene(archivos, nombre)) sinPreparar.push({ nombre, tipo: 'borrado' });
      else if (archivos[nombre] !== staging[nombre]) sinPreparar.push({ nombre, tipo: 'modificado' });
    } else {
      if (tiene(guardados, nombre)) preparados.push({ nombre, tipo: 'borrado' });
      if (tiene(archivos, nombre)) (esIgnorado(git, nombre) ? ignorados : sinSeguimiento).push(nombre);
    }
  }
  return { preparados, sinPreparar, sinSeguimiento, ignorados, conflictos };
}

// Inventa un identificador de 40 caracteres parecido a los de Git.
export function crearId(texto: string) {
  let id = '';
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    let numero = 2166136261 + vuelta;
    for (const letra of texto) numero = Math.imul(numero ^ letra.codePointAt(0)!, 16777619);
    id += (numero >>> 0).toString(16).padStart(8, '0');
  }
  return id;
}

// Si el nombre es una carpeta, devuelve los archivos que hay dentro, sin los ignorados.
export function dentroDe(git: Git, nombre: string) {
  const carpeta = `${nombre.replace(/\/$/, '')}/`;
  const archivos = Object.keys({ ...git.archivos, ...git.staging }).filter((n) => n.startsWith(carpeta) && (tiene(git.staging, n) || !esIgnorado(git, n)));
  return archivos.length ? archivos : null;
}

export const tieneMarcas = (texto = '') => /^(<{7}|>{7}) /m.test(texto);

// Quita estos archivos de la lista de conflictos. Devuelve los que estaban.
export function resolverConflictos(git: Git, nombres: string[]) {
  if (!git.fusion) return [];
  const resueltos = git.fusion.conflictos.filter((n) => nombres.includes(n));
  git.fusion.conflictos = git.fusion.conflictos.filter((n) => !nombres.includes(n));
  // Un stash con conflictos no deja nada más que terminar.
  if (git.fusion.tipo === 'stash' && !git.fusion.conflictos.length) git.fusion = null;
  return resueltos;
}

// Lo que va entre paréntesis junto a un commit: HEAD, ramas y etiquetas.
export function adornos(git: Git, commit: Commit) {
  const nombres = [];
  if (commit === commitActual(git)) nombres.push(git.HEAD.rama ? `HEAD -> ${git.HEAD.rama}` : 'HEAD');
  for (const [nombre, { id }] of Object.entries(git.etiquetas)) if (id === commit.id) nombres.push(`tag: ${nombre}`);
  for (const [nombre, id] of Object.entries(git.remotas)) if (id === commit.id) nombres.push(nombre);
  for (const [nombre, id] of Object.entries(git.ramas)) if (id === commit.id && nombre !== git.HEAD.rama) nombres.push(nombre);
  return nombres.length ? ` (${nombres.join(', ')})` : '';
}

export function cabeceraCommit(git: Git, commit: Commit): Linea[] {
  return [
    { texto: `commit ${commit.id}${adornos(git, commit)}`, clase: 'amarillo' },
    ...(commit.padres.length > 1 ? [`Merge: ${commit.padres.map((p) => p.slice(0, 7)).join(' ')}`] : []),
    `Autor: ${commit.autor}`,
    `Fecha: ${new Date(commit.fecha).toString().slice(0, 24)}`,
    '',
    ...commit.mensaje.split('\n').map((l) => `    ${l}`),
  ];
}

// Crea el commit, mueve la rama hasta él y devuelve el resumen que muestra Git.
export function guardarCommit(git: Git, { mensaje, archivos, padres, accion, autor }: { mensaje: string; archivos: Archivos; padres: string[]; accion: string; autor?: string }): string[] {
  autor ??= `${leerConfig(git, 'user.name')} <${leerConfig(git, 'user.email')}>`;
  const antes = git.commits[padres[0]]?.archivos ?? {};
  const fecha = Date.now();
  const id = crearId(JSON.stringify([mensaje, archivos, autor, fecha, Object.keys(git.commits).length]));
  const titulo = mensaje.split('\n')[0];
  git.commits[id] = { id, mensaje, padres, archivos: { ...archivos }, autor, fecha };
  git.staging = { ...archivos };
  moverRama(git, id, `${accion}: ${titulo}`);
  const lugar = git.HEAD.rama ?? 'HEAD desacoplado';
  return [
    `[${lugar}${padres.length ? '' : ' (commit-raíz)'} ${id.slice(0, 7)}] ${titulo}`,
    ...(padres.length > 1 ? [] : resumenCambios(antes, archivos)),
  ];
}

// "2 archivos cambiados, 3 inserciones(+)" y los archivos creados o borrados.
export function resumenCambios(antes: Archivos, despues: Archivos) {
  const cambiados = Object.keys({ ...antes, ...despues }).filter((n) => antes[n] !== despues[n]).sort();
  if (!cambiados.length) return [];
  const cambios = cambiados.flatMap((n) => compararLineas(antes[n] ?? '', despues[n] ?? ''));
  const mas = cambios.filter((c) => c.signo === '+').length;
  const menos = cambios.filter((c) => c.signo === '-').length;
  const total = cambiados.length === 1 ? '1 archivo cambiado' : `${cambiados.length} archivos cambiados`;
  return [
    ` ${total}` +
      (mas ? `, ${mas} ${mas === 1 ? 'inserción' : 'inserciones'}(+)` : '') +
      (menos ? `, ${menos} ${menos === 1 ? 'borrado' : 'borrados'}(-)` : ''),
    ...cambiados.filter((n) => !tiene(antes, n)).map((n) => ` create mode 100644 ${n}`),
    ...cambiados.filter((n) => !tiene(despues, n)).map((n) => ` delete mode 100644 ${n}`),
  ];
}

export function textoEstado(git: Git): Linea[] {
  const { preparados, sinPreparar, sinSeguimiento, conflictos } = estadoArchivos(git);
  const hayCommits = Boolean(commitActual(git));
  const etiqueta: Record<TipoCambio, string> = { nuevo: 'nuevo archivo:', modificado: 'modificado:   ', borrado: 'borrado:      ' };
  const lineas: Linea[] = [git.HEAD.rama ? `En la rama ${git.HEAD.rama}` : nombreHEAD(git), ...textoSeguimiento(git)];
  if (!hayCommits) lineas.push('', 'No hay commits todavía');

  if (git.fusion && git.fusion.tipo !== 'stash') {
    const { tipo } = git.fusion;
    const cierre = tipo === 'merge' ? 'git commit' : `git ${tipo} --continue`;
    lineas.push(conflictos.length ? `Tienes un ${tipo} a medias, con rutas no fusionadas.` : `Todos los conflictos resueltos, pero el ${tipo} sigue a medias.`,
      conflictos.length ? `  (arregla los conflictos y ejecuta "${cierre}")` : `  (usa "${cierre}" para terminar)`,
      `  (usa "git ${tipo} --abort" para cancelar)`);
  }
  if (preparados.length) {
    lineas.push('', 'Cambios a ser confirmados:',
      `  (usa "git ${hayCommits ? 'restore --staged' : 'rm --cached'} <archivo>..." para sacar del área de stage)`,
      ...preparados.map((a) => ({ texto: `        ${etiqueta[a.tipo]} ${a.nombre}`, clase: 'verde' })));
  }
  if (conflictos.length) {
    lineas.push('', 'Rutas no fusionadas:', '  (usa "git add <archivo>..." para marcar una resolución)',
      ...conflictos.map((n) => ({ texto: `        modificados por ambos: ${n}`, clase: 'rojo' })));
  }
  if (sinPreparar.length) {
    lineas.push('', 'Cambios no preparados para el commit:',
      '  (usa "git add <archivo>..." para actualizar lo que será confirmado)',
      '  (usa "git restore <archivo>..." para descartar los cambios en el directorio de trabajo)',
      ...sinPreparar.map((a) => ({ texto: `        ${etiqueta[a.tipo]} ${a.nombre}`, clase: 'rojo' })));
  }
  if (sinSeguimiento.length) {
    lineas.push('', 'Archivos sin seguimiento:',
      '  (usa "git add <archivo>..." para incluirlo en lo que será confirmado)',
      ...sinSeguimiento.map((n) => ({ texto: `        ${n}`, clase: 'rojo' })));
  }
  if (!preparados.length && !conflictos.length) {
    lineas.push('');
    if (sinPreparar.length) lineas.push('sin cambios agregados al commit (usa "git add")');
    else if (sinSeguimiento.length) lineas.push('no hay nada agregado al commit, pero hay archivos sin seguimiento (usa "git add")');
    else if (hayCommits) lineas.push('nada para hacer commit, el árbol de trabajo está limpio');
    else lineas.push('no hay nada para confirmar (crea archivos y usa "git add")');
  }
  return lineas;
}

// Entiende HEAD, HEAD~2, HEAD^, HEAD@{1}, una rama o el principio de un código.
export function buscarCommit(git: Git, nombre: string): Commit | null {
  const [, base, pasos] = /^(.*?)((?:[~^]\d*)*)$/.exec(nombre)!;
  const enReflog = /^HEAD@\{(\d+)\}$/.exec(base);
  let id: string | undefined;
  if (base === 'HEAD' || base === '@') id = commitActual(git)?.id;
  else if (enReflog) id = git.reflog[Number(enReflog[1])]?.id;
  else if (tiene(git.ramas, base)) id = git.ramas[base];
  else if (tiene(git.etiquetas, base)) id = git.etiquetas[base].id;
  else if (tiene(git.remotas, base)) id = git.remotas[base];
  else if (/^[0-9a-f]{4,40}$/.test(base)) {
    const posibles = Object.keys(git.commits).filter((c) => c.startsWith(base));
    if (posibles.length === 1) id = posibles[0];
  }
  for (const paso of pasos.match(/[~^]\d*/g) ?? []) {
    const numero = paso.length > 1 ? Number(paso.slice(1)) : 1;
    if (paso[0] === '^') id = numero === 0 ? id : git.commits[id ?? '']?.padres[numero - 1];
    else for (let i = 0; i < numero; i++) id = git.commits[id ?? '']?.padres[0];
  }
  return git.commits[id ?? ''] ?? null;
}

// Deja los archivos que Git sigue tal como dice "nuevos". Los que no sigue, no los toca.
export function ponerEnCarpeta(git: Git, nuevos: Archivos) {
  const seguidos = { ...commitActual(git)?.archivos, ...git.staging };
  for (const nombre of Object.keys(seguidos)) delete git.archivos[nombre];
  Object.assign(git.archivos, nuevos);
  git.staging = { ...nuevos };
}

export const hayCambios = (git: Git) => {
  const { preparados, sinPreparar } = estadoArchivos(git);
  return preparados.length + sinPreparar.length > 0;
};

export const enUnaLinea = (commit: Commit) => `${commit.id.slice(0, 7)} ${commit.mensaje.split('\n')[0]}`;

// "origin/main" que corresponde a una rama local, si tiene
export function ramaSeguida(git: Git, rama: string): string | null {
  const datos = git.seguimiento[rama];
  if (!datos) return null;
  const nombre = `${datos.remoto}/${datos.rama}`;
  return tiene(git.remotas, nombre) ? nombre : null;
}

// Cuántos commits tiene cada lado que el otro no.
export function distanciaRamas(git: Git, local: string, remota: string) {
  const [a, b] = [ancestros(git, local), ancestros(git, remota)];
  return { delante: [...a].filter((id) => !b.has(id)).length, detras: [...b].filter((id) => !a.has(id)).length };
}

// Las líneas de git status que comparan tu rama con la de GitHub.
export function textoSeguimiento(git: Git) {
  const nombre = git.HEAD.rama && ramaSeguida(git, git.HEAD.rama);
  if (!nombre || !commitActual(git)) return [];
  const { delante, detras } = distanciaRamas(git, commitActual(git)!.id, git.remotas[nombre]);
  if (delante && detras) {
    return [`Tu rama y '${nombre}' han divergido,`, `y tienen ${delante} y ${detras} commits diferentes cada una respectivamente.`,
      '  (usa "git pull" si quieres integrar la rama remota con la tuya)'];
  }
  if (delante) return [`Tu rama está adelantada a '${nombre}' por ${plural(delante, 'commit', 'commits')}.`, '  (usa "git push" para publicar tus commits locales)'];
  if (detras) {
    return [`Tu rama está detrás de '${nombre}' por ${plural(detras, 'commit', 'commits')}, y puede ser avanzada rápido.`,
      '  (usa "git pull" para actualizar tu rama local)'];
  }
  return [`Tu rama está actualizada con '${nombre}'.`];
}
