// Más comandos de Git: comparar versiones (diff, show) y deshacer
// (restore, reset, revert, stash, reflog). Se suman a los de git.js.

// ---------- Encontrar un commit por su nombre ----------

// Entiende HEAD, HEAD~2, HEAD^, HEAD@{1}, una rama o el principio de un código.
function buscarCommit(git, nombre) {
  const [, base, pasos] = /^(.*?)((?:[~^]\d*)*)$/.exec(nombre);
  const enReflog = /^HEAD@\{(\d+)\}$/.exec(base);
  let id;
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
    if (paso[0] === '^') id = numero === 0 ? id : git.commits[id]?.padres[numero - 1];
    else for (let i = 0; i < numero; i++) id = git.commits[id]?.padres[0];
  }
  return git.commits[id] ?? null;
}

const commitDesconocido = (nombre) => mal(
  [`fatal: argumento ambiguo '${nombre}': revisión desconocida o ruta fuera del árbol de trabajo`],
  'No encuentro ese commit ni ese archivo. Mira los códigos con `git log --oneline`. `HEAD` es el commit actual y `HEAD~1`, el anterior.'
);

// ---------- Mostrar diferencias ----------

function lineasDiff(antes, despues) {
  const salida = [];
  const nombres = [...new Set([...Object.keys(antes), ...Object.keys(despues)])].sort();
  for (const nombre of nombres) {
    if (antes[nombre] === despues[nombre]) continue;
    const esNuevo = !tiene(antes, nombre);
    const seBorro = !tiene(despues, nombre);
    salida.push({ texto: `diff --git a/${nombre} b/${nombre}`, clase: 'fuerte' });
    if (esNuevo) salida.push({ texto: 'new file mode 100644', clase: 'fuerte' });
    if (seBorro) salida.push({ texto: 'deleted file mode 100644', clase: 'fuerte' });

    const cambios = compararLineas(antes[nombre] ?? '', despues[nombre] ?? '');
    if (!cambios.length) continue;
    salida.push(
      { texto: `--- ${esNuevo ? '/dev/null' : `a/${nombre}`}`, clase: 'fuerte' },
      { texto: `+++ ${seBorro ? '/dev/null' : `b/${nombre}`}`, clase: 'fuerte' }
    );

    // Solo se enseñan los cambios y las 3 líneas de alrededor.
    const cerca = cambios.map((_, i) => cambios.slice(Math.max(0, i - 3), i + 4).some((c) => c.signo !== ' '));
    let viejas = 0;
    let nuevas = 0;
    for (let i = 0; i < cambios.length; i++) {
      if (cerca[i] && !cerca[i - 1]) {
        let fin = i;
        while (cerca[fin]) fin++;
        const trozo = cambios.slice(i, fin);
        const v = trozo.filter((c) => c.signo !== '+').length;
        const n = trozo.filter((c) => c.signo !== '-').length;
        salida.push({ texto: `@@ -${viejas + (v ? 1 : 0)},${v} +${nuevas + (n ? 1 : 0)},${n} @@`, clase: 'azul' });
      }
      const { signo, linea } = cambios[i];
      if (cerca[i]) salida.push({ texto: signo + linea, clase: { '+': 'verde', '-': 'rojo', ' ': '' }[signo] });
      if (signo !== '+') viejas++;
      if (signo !== '-') nuevas++;
    }
  }
  return salida;
}

// ---------- Combinar cambios de dos versiones ----------

// Convierte la comparación en una lista de trozos cambiados: { ini, fin, lineas }.
function trozosCambiados(base, version) {
  const trozos = [];
  let posicion = 0;
  let trozo = null;
  for (const { signo, linea } of compararLineas(base, version)) {
    if (signo === ' ') { trozo = null; posicion++; continue; }
    if (!trozo) trozos.push(trozo = { ini: posicion, fin: posicion, lineas: [] });
    if (signo === '-') trozo.fin = ++posicion;
    else trozo.lineas.push(linea);
  }
  return trozos;
}

// Une dos versiones que salieron de la misma base. Si ambas tocaron
// las mismas líneas, hay conflicto y se dejan las marcas <<<<<<< y >>>>>>>.
function combinarTexto(base, nuestro, suyo, nombreSuyo) {
  const lineas = separarLineas(base);
  const lados = [trozosCambiados(base, nuestro), trozosCambiados(base, suyo)];
  const partes = []; // cada parte es { igual }, { cambio } o un conflicto { a, b }
  let posicion = 0;

  while (lados[0].length || lados[1].length) {
    // Junta los trozos que se tocan entre sí.
    const ini = Math.min(...lados.map((l) => l[0]?.ini ?? Infinity));
    let fin = ini;
    const grupo = [[], []];
    for (let sigue = true; sigue;) {
      sigue = false;
      lados.forEach((lado, i) => {
        while (lado.length && lado[0].ini <= fin) {
          fin = Math.max(fin, lado[0].fin);
          grupo[i].push(lado.shift());
          sigue = true;
        }
      });
    }
    partes.push({ igual: lineas.slice(posicion, ini) });
    const [a, b] = grupo.map((trozos) => {
      const texto = [];
      let p = ini;
      for (const t of trozos) { texto.push(...lineas.slice(p, t.ini), ...t.lineas); p = t.fin; }
      return [...texto, ...lineas.slice(p, fin)];
    });
    if (!grupo[1].length || a.join('\n') === b.join('\n')) partes.push({ cambio: a });
    else if (!grupo[0].length) partes.push({ cambio: b });
    else partes.push(...recortarConflicto(a, b));
    posicion = fin;
  }
  partes.push({ igual: lineas.slice(posicion) });

  const unidas = unirConflictosCercanos(partes);
  const texto = unidas.flatMap((p) => p.igual ?? p.cambio ??
    ['<<<<<<< HEAD', ...p.a, '=======', ...p.b, `>>>>>>> ${nombreSuyo}`]);
  return { texto: texto.map((l) => `${l}\n`).join(''), conflicto: unidas.some((p) => p.a) };
}

// Deja dentro del conflicto solo las líneas que de verdad son distintas.
function recortarConflicto(a, b) {
  const partes = [];
  const unir = (lineas) => lineas.map((l) => `${l}\n`).join('');
  for (const { signo, linea } of compararLineas(unir(a), unir(b))) {
    const ultima = partes[partes.length - 1];
    if (signo === ' ') {
      if (ultima?.igual) ultima.igual.push(linea);
      else partes.push({ igual: [linea] });
    } else {
      if (!ultima?.a) partes.push({ a: [], b: [] });
      partes[partes.length - 1][signo === '-' ? 'a' : 'b'].push(linea);
    }
  }
  return partes;
}

// Como Git, junta dos conflictos si entre ellos hay 3 líneas iguales o menos.
function unirConflictosCercanos(partes) {
  const salida = [];
  for (const parte of partes) {
    if (parte.igual && !parte.igual.length) continue;
    const [previo, medio] = salida.slice(-2);
    if (parte.a && salida[salida.length - 1]?.a) {
      const junto = salida[salida.length - 1];
      junto.a.push(...parte.a);
      junto.b.push(...parte.b);
    } else if (parte.a && previo?.a && medio?.igual?.length <= 3) {
      salida.pop();
      previo.a.push(...medio.igual, ...parte.a);
      previo.b.push(...medio.igual, ...parte.b);
    } else if (parte.igual && salida[salida.length - 1]?.igual) {
      salida[salida.length - 1].igual.push(...parte.igual);
    } else salida.push(parte);
  }
  return salida;
}

// Lo mismo, pero para todos los archivos a la vez.
function combinarArchivos(base, nuestro, suyo, nombreSuyo) {
  const archivos = { ...nuestro };
  const conflictos = [];
  for (const nombre of new Set([...Object.keys(base), ...Object.keys(suyo)])) {
    const [b, n, s] = [base[nombre], nuestro[nombre], suyo[nombre]];
    if (s === b || s === n) continue;             // el otro lado no aporta nada nuevo
    if (n === b) {                                // solo cambió el otro lado
      if (s === undefined) delete archivos[nombre];
      else archivos[nombre] = s;
    } else if (n === undefined || s === undefined) {
      conflictos.push(nombre);
      archivos[nombre] = n ?? s;
    } else {
      const union = combinarTexto(b ?? '', n, s, nombreSuyo);
      archivos[nombre] = union.texto;
      if (union.conflicto) conflictos.push(nombre);
    }
  }
  return { archivos, conflictos };
}

// ---------- Ayudas para cambiar la carpeta ----------

// Deja los archivos que Git sigue tal como dice "nuevos". Los que no sigue, no los toca.
function ponerEnCarpeta(git, nuevos) {
  const seguidos = { ...commitActual(git)?.archivos, ...git.staging };
  for (const nombre of Object.keys(seguidos)) delete git.archivos[nombre];
  Object.assign(git.archivos, nuevos);
  git.staging = { ...nuevos };
}

const hayCambios = (git) => {
  const { preparados, sinPreparar } = estadoArchivos(git);
  return preparados.length + sinPreparar.length > 0;
};

const enUnaLinea = (commit) => `${commit.id.slice(0, 7)} ${commit.mensaje.split('\n')[0]}`;

// ---------- Comandos ----------

Object.assign(COMANDOS_GIT, {
  diff(git, args) {
    let preparado = false;
    const nombres = [];
    const commits = [];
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

    let antes;
    let despues;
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

  show(git, args) {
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

  mv(git, args) {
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

  restore(git, args) {
    if (args[0] === '--ours' || args[0] === '--theirs') return elegirLado(git, args[0], args.slice(1));
    let preparado = false;
    let carpeta = false;
    let origen = null;
    let nombres = [];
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
          `Tiene un conflicto. Ábrelo y resuélvelo, o cancela con \`git ${git.fusion.tipo} --abort\`.`);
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
      for (const zona of [preparado && git.staging, carpeta && git.archivos]) {
        if (!zona) continue;
        if (tiene(fuente, nombre)) zona[nombre] = fuente[nombre];
        else delete zona[nombre];
      }
    }
    return bien();
  },

  reset(git, args) {
    let modo = null;
    const resto = [];
    for (const arg of args) {
      if (['--soft', '--mixed', '--hard'].includes(arg)) modo = arg.slice(2);
      else if (arg === '--') continue;
      else if (arg.startsWith('-')) return opcionNoIncluida('reset', arg);
      else resto.push(arg);
    }

    let destino = commitActual(git);
    let nombreDestino = 'HEAD';
    const esArchivo = (n) => n === '.' || tiene(git.archivos, n) || tiene(git.staging, n);
    if (resto.length && !esArchivo(resto[0])) {
      nombreDestino = resto.shift();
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

  revert(git, args) {
    if (args[0] === '--abort') return cancelar(git, 'revert');
    if (args[0] === '--continue') return continuar(git, 'revert');
    let principal = null; // -m 1: cuál es el lado que se conserva al revertir una fusión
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
    if (commit.padres.length > 1 && !commit.padres[principal - 1]) {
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

  reflog(git, args) {
    if (args.length && args[0] !== 'show') return opcionNoIncluida('reflog', args[0]);
    if (!git.reflog.length) return bien([], 'Todavía no hay movimientos de HEAD.');
    return bien(git.reflog.map(({ id, texto }, i) => `${id.slice(0, 7)} HEAD@{${i}}: ${texto}`));
  },

  stash(git, args) {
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
});

function guardarStash(git, args) {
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
  const sacar = (nombres) => Object.fromEntries(nombres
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
function aplicarStash(git, guardado) {
  if (git.fusion) return operacionEnCurso(git);
  const { base, archivos, nuevos } = guardado;
  const guardados = commitActual(git).archivos;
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
