// Ramas: branch, switch, checkout, merge, rebase, cherry-pick y tag.
//
// Cuando hay un conflicto, git.fusion guarda lo que quedó a medias:
//   tipo        'merge', 'rebase', 'cherry-pick', 'revert' o 'stash'
//   conflictos  archivos que faltan por resolver
//   lados       archivo -> { nuestro, suyo }
//   antes       copia de la carpeta y el staging, para poder cancelar con --abort

// ---------- Cambiar la carpeta sin perder trabajo ----------

// Pasa de los archivos del commit actual a los de "destino", conservando los cambios
// que no estorban. Devuelve un error si se perdería algo, o null.
function cambiarCarpeta(git, destino, accion) {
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

function operacionEnCurso(git) {
  const { tipo } = git.fusion;
  if (tipo === 'stash') {
    return mal(['error: tienes archivos sin fusionar'], 'Resuelve antes los conflictos y márcalos con `git add`.');
  }
  return mal([`fatal: hay un ${tipo} en curso`],
    `Termínalo antes: resuelve los conflictos, o cancélalo con \`git ${tipo} --abort\`.`);
}

// ---------- Aplicar los cambios de otro commit ----------

// Suma al commit actual lo que va de "base" a "suyo" y crea un commit.
// Lo usan merge, cherry-pick, revert y rebase.
function aplicarCambios(git, { tipo, base, suyo, nombre, mensaje, autor, otroPadre, accion }) {
  const actual = commitActual(git);
  if (estadoArchivos(git).preparados.length) {
    return mal([`error: tus cambios locales serían sobrescritos por ${tipo}.`, `fatal: ${tipo} falló`],
      'Tienes cambios preparados. Haz un commit o apártalos con `git stash` antes de seguir.');
  }
  const { archivos, conflictos } = combinarArchivos(base, actual.archivos, suyo, nombre);
  const antes = { archivos: { ...git.archivos }, staging: { ...git.staging } };
  const problema = cambiarCarpeta(git, archivos, tipo);
  if (problema) return problema;

  if (conflictos.length) {
    const lados = {};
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

function avisoConflicto(git) {
  const { tipo, conflictos, lados } = git.fusion;
  const lineas = conflictos.map((n) => (lados[n].nuestro === undefined || lados[n].suyo === undefined
    ? `CONFLICTO (modificar/eliminar): ${n} se eliminó en un lado y se modificó en el otro`
    : `CONFLICTO (contenido): Conflicto de fusión en ${n}`));
  const cierre = { merge: 'git commit', stash: 'git stash drop' }[tipo] ?? `git ${tipo} --continue`;
  return {
    ...mal([...lineas, tipo === 'merge'
      ? 'Fusión automática falló; arregle los conflictos y luego realice un commit con el resultado.'
      : 'Resuelve los conflictos y marca los archivos con "git add".'],
    `No es un error tuyo: los dos lados cambiaron las mismas líneas y Git te pide decidir. Abre \`${conflictos[0]}\`, elige qué se queda, ` +
      `márcalo con \`git add ${conflictos[0]}\` y termina con \`${cierre}\`.`),
    conflicto: true,
  };
}

function cancelar(git, tipo) {
  if (git.fusion?.tipo !== tipo) return mal([`fatal: No hay un ${tipo} en curso`], 'No hay nada que cancelar.');
  const { antes, rebase } = git.fusion;
  git.fusion = null;
  if (rebase) {
    git.HEAD = { ...rebase.HEAD };
    git.reflog.unshift({ id: commitActual(git).id, texto: `rebase (abort): returning to ${git.HEAD.rama ?? 'HEAD'}` });
    ponerEnCarpeta(git, commitActual(git).archivos);
  } else {
    git.archivos = antes.archivos;
    git.staging = antes.staging;
  }
  return bien([], 'Cancelado: todo está como antes de empezar.');
}

function continuar(git, tipo) {
  if (git.fusion?.tipo !== tipo) return mal([`fatal: No hay un ${tipo} en curso`], 'No hay nada que continuar.');
  if (git.fusion.conflictos.length) return faltanConflictos(git);
  const { mensaje, autor, otroPadre, accion, rebase } = git.fusion;
  const actual = commitActual(git);
  const archivos = { ...git.staging };
  const hayAlgo = Object.keys({ ...archivos, ...actual.archivos }).some((n) => archivos[n] !== actual.archivos[n]);
  const padres = otroPadre ? [actual.id, otroPadre] : [actual.id];
  git.fusion = null;
  const lineas = hayAlgo || otroPadre ? guardarCommit(git, { mensaje, archivos, padres, accion, autor }) : [];
  if (!rebase) return bien(lineas);
  const final = seguirRebase(git, rebase);
  return { ...final, lineas: [...lineas, ...final.lineas] };
}

const faltanConflictos = (git) => mal(
  ['error: No es posible continuar porque tienes archivos sin fusionar.', ...git.fusion.conflictos.map((n) => `U       ${n}`)],
  `Falta resolver \`${git.fusion.conflictos[0]}\`. Ábrelo, quita las marcas y ejecuta \`git add ${git.fusion.conflictos[0]}\`.`
);

// ---------- Rebase ----------

function seguirRebase(git, rebase) {
  while (rebase.pendientes.length) {
    const commit = git.commits[rebase.pendientes.shift()];
    const actual = commitActual(git);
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
    if (respuesta.conflicto) git.fusion.rebase = rebase;
    if (respuesta.error) return respuesta;
  }
  const { id } = commitActual(git);
  if (rebase.HEAD.rama) git.ramas[rebase.HEAD.rama] = id;
  git.HEAD = rebase.HEAD.rama ? { rama: rebase.HEAD.rama } : { commit: id };
  git.reflog.unshift({ id, texto: `rebase (finish): returning to ${rebase.HEAD.rama ? `refs/heads/${rebase.HEAD.rama}` : 'HEAD'}` });
  return bien([`Rebase aplicado satisfactoriamente y actualizado ${rebase.HEAD.rama ? `refs/heads/${rebase.HEAD.rama}` : 'HEAD'}.`]);
}

// ---------- Ramas y etiquetas ----------

const ramaDesconocida = (git, nombre) => {
  const parecida = masParecido(nombre, Object.keys(git.ramas));
  return mal([`fatal: referencia inválida: ${nombre}`], parecida
    ? `No existe la rama «${nombre}». ¿Quisiste decir \`${parecida}\`?`
    : `No existe la rama «${nombre}». Mira las que hay con \`git branch\`, o créala con \`git switch -c ${nombre}\`.`);
};

function nombreRamaInvalido(nombre) {
  if (/^[\p{L}\d_][\p{L}\d_./-]*$/u.test(nombre) && !/\.\.|\/\/|[/.]$|\.lock$/.test(nombre) && nombre !== 'HEAD') return null;
  return mal([`fatal: '${nombre}' no es un nombre válido`],
    'Usa letras, números, guiones o barras, sin espacios. Por ejemplo: `linea-2` o `feature/mapa`.');
}

function crearRama(git, nombre, origen) {
  const problema = nombreRamaInvalido(nombre);
  if (problema) return problema;
  if (tiene(git.ramas, nombre)) {
    return mal([`fatal: Una rama llamada '${nombre}' ya existe`], `Para ir a ella usa \`git switch ${nombre}\`.`);
  }
  const commit = buscarCommit(git, origen ?? 'HEAD');
  if (!commit) {
    return origen ? commitDesconocido(origen)
      : mal([`fatal: nombre de objeto no válido: '${git.HEAD.rama}'.`], 'Una rama apunta a un commit, y aquí todavía no hay ninguno.');
  }
  git.ramas[nombre] = commit.id;
  if (tiene(git.remotas, origen ?? '')) seguirRemota(git, nombre, origen);
  return null;
}

function seguirRemota(git, rama, remota) {
  const barra = remota.indexOf('/');
  git.seguimiento[rama] = { remoto: remota.slice(0, barra), rama: remota.slice(barra + 1) };
}

// Si la rama solo existe en GitHub, crea la local a partir de ella.
function crearDesdeRemota(git, nombre) {
  const remota = Object.keys(git.remotas).find((r) => r.slice(r.indexOf('/') + 1) === nombre);
  if (!remota) return null;
  if (git.fusion) return operacionEnCurso(git);
  crearRama(git, nombre, remota);
  const respuesta = irA(git, { rama: nombre }, nombre);
  if (respuesta.error) {
    delete git.ramas[nombre];
    delete git.seguimiento[nombre];
    return respuesta;
  }
  return bien([`rama '${nombre}' configurada para rastrear '${remota}'.`, `Cambiado a nueva rama '${nombre}'`]);
}

// Mueve HEAD a una rama o a un commit suelto.
function irA(git, HEAD, nombre) {
  if (git.fusion) return operacionEnCurso(git);
  const destino = git.commits[HEAD.rama ? git.ramas[HEAD.rama] : HEAD.commit];
  if (HEAD.rama && HEAD.rama === git.HEAD.rama) {
    git.anterior = { ...git.HEAD };
    return bien([`Ya en '${nombre}'`]);
  }
  const problema = cambiarCarpeta(git, destino.archivos, 'checkout');
  if (problema) return problema;
  const desde = git.HEAD.rama ?? commitActual(git).id.slice(0, 7);
  git.anterior = { ...git.HEAD };
  git.HEAD = HEAD;
  git.reflog.unshift({ id: destino.id, texto: `checkout: moving from ${desde} to ${nombre}` });
  if (HEAD.rama) return bien([`Cambiado a rama '${HEAD.rama}'`, ...textoSeguimiento(git)]);
  return bien([`Nota: cambiando a '${nombre}'.`, `HEAD está ahora en ${enUnaLinea(destino)}`],
    'HEAD quedó suelto: apunta a un commit y no a una rama. Puedes mirar sin miedo. Si vas a hacer commits, crea antes una rama con `git switch -c nombre`.');
}

function crearEIr(git, nombre, origen) {
  if (!nombre) return mal(['error: falta el nombre de la rama'], 'Escribe el nombre después de la opción, por ejemplo `git switch -c linea-2`.');
  if (git.fusion) return operacionEnCurso(git);
  if (!commitActual(git) && !origen) { // rama todavía sin commits: solo cambia de nombre
    const problema = nombreRamaInvalido(nombre);
    if (problema) return problema;
    git.HEAD = { rama: nombre };
    return bien([`Cambiado a nueva rama '${nombre}'`]);
  }
  const problema = crearRama(git, nombre, origen);
  if (problema) return problema;
  const respuesta = irA(git, { rama: nombre }, nombre);
  if (respuesta.error) { delete git.ramas[nombre]; return respuesta; }
  return bien([`Cambiado a nueva rama '${nombre}'`]);
}

function irAlAnterior(git) {
  if (!git.anterior || (git.anterior.rama && !tiene(git.ramas, git.anterior.rama))) {
    return mal(['fatal: referencia inválida: @{-1}'], 'Todavía no has estado en otra rama.');
  }
  return irA(git, git.anterior, git.anterior.rama ?? git.anterior.commit.slice(0, 7));
}

// Elige un lado completo de un conflicto: --ours (el tuyo) o --theirs (el otro).
function elegirLado(git, lado, nombres) {
  const falta = nombres.find((n) => !git.fusion?.conflictos.includes(n));
  if (!nombres.length || falta !== undefined) {
    return mal([`error: la ruta '${falta ?? ''}' no tiene conflictos`], `\`${lado}\` solo sirve con un archivo en conflicto.`);
  }
  for (const nombre of nombres) {
    const { nuestro, suyo } = git.fusion.lados[nombre];
    const texto = lado === '--ours' ? nuestro : suyo;
    if (texto === undefined) return mal([`error: la ruta '${nombre}' no existe en ese lado`], `Si quieres borrarlo, usa \`git rm ${nombre}\`.`);
    git.archivos[nombre] = texto;
  }
  return bien([`Actualizada${nombres.length > 1 ? 's' : ''} ${nombres.length} ruta${nombres.length > 1 ? 's' : ''} desde el índice`],
    `Ahora márcalo como resuelto con \`git add ${nombres[0]}\`.`);
}

const etiquetaDe = (git, nombre) => (tiene(git.etiquetas, nombre) ? git.etiquetas[nombre] : null);

Object.assign(COMANDOS_GIT, {
  branch(git, args) {
    const opcion = args.find((a) => a.startsWith('-'));
    const nombres = args.filter((a) => !a.startsWith('-'));
    const listar = !args.length || ['-v', '-vv', '--list', '-l', '-a', '-r'].includes(opcion);
    if (opcion === '-u' || opcion?.startsWith('--set-upstream-to')) {
      const remota = opcion.includes('=') ? opcion.split('=')[1] : nombres[0];
      if (!tiene(git.remotas, remota ?? '')) return mal([`fatal: la rama de upstream solicitada '${remota ?? ''}' no existe`], 'Mira las ramas remotas con `git branch -r`.');
      seguirRemota(git, git.HEAD.rama, remota);
      return bien([`rama '${git.HEAD.rama}' configurada para rastrear '${remota}'.`]);
    }

    if (opcion === '--show-current') return bien(git.HEAD.rama ? [git.HEAD.rama] : []);
    if (listar && !nombres.length) {
      const ramas = Object.keys(git.ramas).sort();
      const lineas = opcion === '-r' ? [] : ramas.map((r) => {
        const seguida = opcion === '-vv' && ramaSeguida(git, r) ? ` [${ramaSeguida(git, r)}]` : '';
        const [id, ...mensaje] = enUnaLinea(git.commits[git.ramas[r]]).split(' ');
        const detalle = opcion?.startsWith('-v') ? ` ${id}${seguida} ${mensaje.join(' ')}` : '';
        return r === git.HEAD.rama ? { texto: `* ${r}${detalle}`, clase: 'verde' } : `  ${r}${detalle}`;
      });
      if (opcion === '-a' || opcion === '-r') {
        lineas.push(...Object.keys(git.remotas).sort().map((r) => ({ texto: `  ${opcion === '-a' ? 'remotes/' : ''}${r}`, clase: 'rojo' })));
      }
      if (git.HEAD.commit) lineas.unshift({ texto: `* (HEAD desacoplada en ${git.HEAD.commit.slice(0, 7)})`, clase: 'verde' });
      return bien(lineas, lineas.length || opcion === '-r' ? '' : 'Aún no hay ramas: la primera aparece con el primer commit.');
    }
    if (['-d', '-D', '--delete'].includes(opcion)) {
      if (!nombres.length) return mal(['fatal: se requiere el nombre de la rama'], 'Escribe qué rama quieres borrar.');
      const lineas = [];
      for (const nombre of nombres) {
        if (!tiene(git.ramas, nombre)) return mal([...lineas, `error: rama '${nombre}' no encontrada.`], 'Mira las que hay con `git branch`.');
        if (nombre === git.HEAD.rama) {
          return mal([...lineas, `error: no se puede eliminar la rama '${nombre}' porque estás en ella`],
            'Primero cámbiate a otra rama, por ejemplo con `git switch main`.');
        }
        const id = git.ramas[nombre];
        const seguida = ramaSeguida(git, nombre);
        const aSalvo = esAncestro(git, id, commitActual(git)?.id) || (seguida && esAncestro(git, id, git.remotas[seguida]));
        if (opcion !== '-D' && !aSalvo) {
          return mal([...lineas, `error: la rama '${nombre}' no está completamente fusionada`],
            `Tiene commits que no están en tu rama actual. Fusiónala antes. Si de verdad quieres tirarla, usa \`git branch -D ${nombre}\`.`);
        }
        delete git.ramas[nombre];
        delete git.seguimiento[nombre];
        lineas.push(`Eliminada la rama ${nombre} (era ${id.slice(0, 7)}).`);
      }
      return bien(lineas);
    }
    if (opcion === '-m' || opcion === '-M') {
      const nuevo = nombres[nombres.length - 1];
      const viejo = nombres.length > 1 ? nombres[0] : git.HEAD.rama;
      if (!nuevo || !viejo) return mal(['fatal: se requiere el nombre de la rama'], 'La forma es `git branch -m nuevo-nombre`.');
      const sinCommits = viejo === git.HEAD.rama && !commitActual(git);
      if (!tiene(git.ramas, viejo) && !sinCommits) return ramaDesconocida(git, viejo);
      const problema = nombreRamaInvalido(nuevo);
      if (problema) return problema;
      if (tiene(git.ramas, nuevo) && nuevo !== viejo) return mal([`fatal: Una rama llamada '${nuevo}' ya existe`]);
      if (!sinCommits) {
        const id = git.ramas[viejo];
        delete git.ramas[viejo];
        git.ramas[nuevo] = id;
        if (git.seguimiento[viejo]) git.seguimiento[nuevo] = git.seguimiento[viejo];
        delete git.seguimiento[viejo];
      }
      if (git.HEAD.rama === viejo) git.HEAD = { rama: nuevo };
      return bien();
    }
    if (opcion) return opcionNoIncluida('branch', opcion);
    if (nombres.length > 2) return mal(['fatal: demasiados argumentos'], 'El nombre de una rama no lleva espacios: usa guiones.');
    return crearRama(git, nombres[0], nombres[1]) ??
      bien([], git.HEAD.rama ? `Rama creada, pero sigues en \`${git.HEAD.rama}\`. Para ir a la nueva: \`git switch ${nombres[0]}\`.` : '');
  },

  switch(git, args) {
    if (args[0] === '-c' || args[0] === '--create') return crearEIr(git, args[1], args[2]);
    if (args[0] === '-') return irAlAnterior(git);
    if (args[0] === '--detach' || args[0] === '-d') {
      const commit = buscarCommit(git, args[1] ?? 'HEAD');
      return commit ? irA(git, { commit: commit.id }, args[1] ?? 'HEAD') : commitDesconocido(args[1] ?? 'HEAD');
    }
    if (args[0]?.startsWith('-')) return opcionNoIncluida('switch', args[0]);
    if (!args.length) return mal(['fatal: falta el nombre de la rama'], 'Mira las ramas que hay con `git branch`.');
    if (args.length > 1) return mal(['fatal: solo se espera una referencia'], 'Para crear una rama e ir a ella: `git switch -c nombre`.');
    if (tiene(git.ramas, args[0])) return irA(git, { rama: args[0] }, args[0]);
    if (buscarCommit(git, args[0])) {
      if (tiene(git.remotas, args[0])) {
        const corto = args[0].slice(args[0].indexOf('/') + 1);
        return mal([`fatal: se esperaba una rama, se obtuvo una rama remota '${args[0]}'`], `Escribe solo el nombre: \`git switch ${corto}\`.`);
      }
      return mal([`fatal: se esperaba una rama, se obtuvo '${args[0]}'`],
        `Eso es un commit, no una rama. Para mirarlo sin rama: \`git switch --detach ${args[0]}\`.`);
    }
    return crearDesdeRemota(git, args[0]) ?? ramaDesconocida(git, args[0]);
  },

  checkout(git, args) {
    if (args[0] === '-b') return crearEIr(git, args[1], args[2]);
    if (args[0] === '-') return irAlAnterior(git);
    if (args[0] === '--ours' || args[0] === '--theirs') return elegirLado(git, args[0], args.slice(1).filter((a) => a !== '--'));
    if (args[0]?.startsWith('-') && args[0] !== '--') return opcionNoIncluida('checkout', args[0]);
    if (!args.length) return mal(['fatal: falta decir a dónde ir'], 'Escribe una rama, un commit o un archivo.');
    if (args.length === 1 && args[0] !== '--') {
      if (tiene(git.ramas, args[0])) return irA(git, { rama: args[0] }, args[0]);
      const commit = buscarCommit(git, args[0]);
      if (commit) return irA(git, { commit: commit.id }, args[0]);
      if (!tiene(git.staging, args[0]) && args[0] !== '.') return crearDesdeRemota(git, args[0]) ?? ramaDesconocida(git, args[0]);
    }
    // Con archivos hace lo mismo que restore.
    const separador = args.indexOf('--');
    const commit = separador !== 0 && args.length > 1 ? buscarCommit(git, args[0]) : null;
    const archivos = args.slice(commit ? 1 : 0).filter((a) => a !== '--');
    return COMANDOS_GIT.restore(git, commit ? ['--source', args[0], '--staged', '--worktree', ...archivos] : archivos);
  },

  merge(git, args) {
    if (args[0] === '--abort') return cancelar(git, 'merge');
    if (args[0] === '--continue') return continuar(git, 'merge');
    let sinAvance = false;
    let soloAvance = false;
    let mensaje = null;
    const nombres = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--no-ff') sinAvance = true;
      else if (args[i] === '--ff-only') soloAvance = true;
      else if (args[i] === '-m' && args[i + 1] !== undefined) mensaje = args[++i];
      else if (args[i] === '--no-edit' || args[i] === '--ff') continue;
      else if (args[i].startsWith('-')) return opcionNoIncluida('merge', args[i]);
      else nombres.push(args[i]);
    }
    if (git.fusion) return operacionEnCurso(git);
    if (nombres.length !== 1) {
      return mal(['fatal: hay que indicar una rama'], 'Escribe qué rama quieres traer a la tuya: `git merge nombre-de-rama`.');
    }
    const [nombre] = nombres;
    const otro = buscarCommit(git, nombre);
    if (!otro) {
      return mal([`merge: ${nombre} - no es algo que podamos fusionar`], ramaDesconocida(git, nombre).explicacion);
    }
    const actual = commitActual(git);
    if (!actual) return mal(['fatal: no hay commits en esta rama'], 'Haz antes un commit.');
    if (esAncestro(git, otro.id, actual.id)) {
      return bien(['Ya está actualizado.'], nombre === git.HEAD.rama ? 'Estás en esa misma rama. Primero ve a la rama que recibe los cambios.' : '');
    }
    if (esAncestro(git, actual.id, otro.id) && !sinAvance) {
      const problema = cambiarCarpeta(git, otro.archivos, 'merge');
      if (problema) return problema;
      moverRama(git, otro.id, `merge ${nombre}: Fast-forward`);
      return bien([`Actualizando ${actual.id.slice(0, 7)}..${otro.id.slice(0, 7)}`, 'Fast-forward',
        ...resumenCambios(actual.archivos, otro.archivos)]);
    }
    if (soloAvance) {
      return mal(['fatal: No es posible hacer fast-forward, abortando.'], 'Las dos ramas avanzaron por separado: hace falta un commit de fusión.');
    }
    const destino = git.HEAD.rama && git.HEAD.rama !== 'main' ? ` into ${git.HEAD.rama}` : '';
    const tipoRef = tiene(git.ramas, nombre) ? 'branch' : tiene(git.remotas, nombre) ? 'remote-tracking branch'
      : etiquetaDe(git, nombre) ? 'tag' : 'commit';
    const respuesta = aplicarCambios(git, {
      tipo: 'merge',
      base: git.commits[ancestroComun(git, actual.id, otro.id)]?.archivos ?? {},
      suyo: otro.archivos,
      nombre,
      mensaje: mensaje ?? `Merge ${tipoRef} '${nombre}'${destino}`,
      otroPadre: otro.id,
      accion: `merge ${nombre}`,
    });
    if (respuesta.error) return respuesta;
    return bien(["Merge realizado por la estrategia 'ort'.", ...resumenCambios(actual.archivos, commitActual(git).archivos)]);
  },

  rebase(git, args) {
    if (args[0] === '--abort') return cancelar(git, 'rebase');
    if (args[0] === '--continue') return continuar(git, 'rebase');
    if (args[0] === '--skip') {
      if (git.fusion?.tipo !== 'rebase') return mal(['fatal: No hay un rebase en curso']);
      const { rebase } = git.fusion;
      git.fusion = null;
      ponerEnCarpeta(git, commitActual(git).archivos);
      return seguirRebase(git, rebase);
    }
    if (args[0]?.startsWith('-')) return opcionNoIncluida('rebase', args[0]);
    if (git.fusion) return operacionEnCurso(git);
    if (args.length !== 1) return mal(['fatal: falta la rama de destino'], 'Escribe sobre qué rama quieres poner tus commits: `git rebase main`.');
    const base = buscarCommit(git, args[0]);
    const actual = commitActual(git);
    if (!base) return ramaDesconocida(git, args[0]);
    if (!actual) return mal(['fatal: no hay commits en esta rama']);
    if (hayCambios(git)) {
      return mal(['error: no se puede aplicar rebase: Tienes cambios sin marcar.', 'error: Por favor, haz commit o stash con ellos.'],
        'Guarda tus cambios en un commit o apártalos con `git stash`, y repite el comando.');
    }
    const yaEstan = ancestros(git, base.id);
    const propios = [...ancestros(git, actual.id)].filter((id) => !yaEstan.has(id));
    const conFusion = propios.some((id) => git.commits[id].padres.length > 1);
    if (yaEstan.has(actual.id) && base.id === actual.id || (esAncestro(git, base.id, actual.id) && !conFusion)) {
      return bien([`La rama actual ${git.HEAD.rama ?? 'HEAD'} está actualizada.`]);
    }
    const orden = Object.keys(git.commits);
    const pendientes = propios.filter((id) => git.commits[id].padres.length < 2).sort((a, b) => orden.indexOf(a) - orden.indexOf(b));
    const HEAD = { ...git.HEAD };
    const problema = cambiarCarpeta(git, base.archivos, 'checkout');
    if (problema) return problema;
    git.HEAD = { commit: base.id };
    git.reflog.unshift({ id: base.id, texto: `rebase (start): checkout ${args[0]}` });
    return seguirRebase(git, { HEAD, pendientes });
  },

  'cherry-pick'(git, args) {
    if (args[0] === '--abort') return cancelar(git, 'cherry-pick');
    if (args[0] === '--continue') return continuar(git, 'cherry-pick');
    if (args[0]?.startsWith('-')) return opcionNoIncluida('cherry-pick', args[0]);
    if (git.fusion) return operacionEnCurso(git);
    if (args.length !== 1) {
      return mal(['uso: git cherry-pick <commit>'], 'Escribe el código del commit que quieres copiar, de uno en uno.');
    }
    const commit = buscarCommit(git, args[0]);
    if (!commit) return commitDesconocido(args[0]);
    if (commit.padres.length > 1) {
      return mal([`error: el commit ${commit.id.slice(0, 7)} es una fusión pero no se entregó la opción -m.`],
        'Un commit de fusión une dos historias. Copia los commits normales de esa rama.');
    }
    if (!commitActual(git)) return mal(['fatal: no hay commits en esta rama']);
    const respuesta = aplicarCambios(git, {
      tipo: 'cherry-pick',
      base: git.commits[commit.padres[0]]?.archivos ?? {},
      suyo: commit.archivos,
      nombre: enUnaLinea(commit),
      mensaje: commit.mensaje,
      autor: commit.autor,
      accion: 'cherry-pick',
    });
    if (respuesta.vacio) {
      return mal(['El cherry-pick anterior ahora está vacío.'], 'Tu rama ya tiene esos cambios, así que no hay nada que copiar.');
    }
    return respuesta;
  },

  tag(git, args) {
    let mensaje = null;
    let anotada = false;
    let borrar = false;
    const nombres = [];
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '-a') anotada = true;
      else if (args[i] === '-m' || args[i] === '-am') {
        anotada = true;
        if (args[i + 1] === undefined) return mal(["error: la opción `m' requiere un valor"], 'Escribe el mensaje entre comillas después de `-m`.');
        mensaje = args[++i];
      } else if (args[i] === '-d') borrar = true;
      else if (args[i] === '-l' || args[i] === '--list') continue;
      else if (args[i].startsWith('-')) return opcionNoIncluida('tag', args[i]);
      else nombres.push(args[i]);
    }
    if (!nombres.length && !anotada && !borrar) return bien(Object.keys(git.etiquetas).sort());
    const [nombre, origen] = nombres;
    if (!nombre) return mal(['fatal: falta el nombre de la etiqueta'], 'Por ejemplo: `git tag v1.0`.');
    if (borrar) {
      const etiqueta = etiquetaDe(git, nombre);
      if (!etiqueta) return mal([`error: etiqueta '${nombre}' no encontrada.`], 'Mira las que hay con `git tag`.');
      delete git.etiquetas[nombre];
      return bien([`Etiqueta '${nombre}' eliminada (era ${etiqueta.id.slice(0, 7)})`]);
    }
    const problema = nombreRamaInvalido(nombre);
    if (problema) return problema;
    if (nombres.length > 2) return mal(['fatal: demasiados argumentos'], 'Si querías escribir un mensaje, va entre comillas después de `-m`.');
    if (etiquetaDe(git, nombre)) {
      return mal([`fatal: la etiqueta '${nombre}' ya existe`], 'Una etiqueta no debería moverse: usa otro número de versión.');
    }
    const commit = buscarCommit(git, origen ?? 'HEAD');
    if (!commit) return origen ? commitDesconocido(origen) : mal(['fatal: Falló al resolver HEAD como una referencia válida.'], 'Todavía no hay ningún commit que etiquetar.');
    if (anotada && !mensaje) {
      return mal(['fatal: ¿sin mensaje de etiqueta?'], 'Con `-a` hace falta un mensaje. Añade `-m "tu mensaje"`.');
    }
    git.etiquetas[nombre] = { id: commit.id, mensaje };
    return bien();
  },
});
