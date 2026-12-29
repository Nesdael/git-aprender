// Git simulado. Este archivo no toca la pantalla: recibe comandos, cambia el
// objeto "git" y devuelve el texto que se debe mostrar.

function crearGit() {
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

// ---------- Ayudas ----------

const tiene = (objeto, clave) => Object.hasOwn(objeto, clave);

// Toda respuesta tiene la misma forma. Cada línea es un texto o { texto, clase }.
const bien = (lineas = [], explicacion = '') => ({ error: false, lineas, explicacion });
const mal = (lineas, explicacion = '') => ({ error: true, lineas, explicacion });

const opcionNoIncluida = (comando, opcion) => mal(
  [`git ${comando}: la opción «${opcion}» no está incluida en este simulador`],
  'Puede que en Git de verdad sí exista, pero aquí todavía no se puede usar.'
);

function commitActual(git) {
  const id = git.HEAD.rama ? git.ramas[git.HEAD.rama] : git.HEAD.commit;
  return id ? git.commits[id] : null;
}

const nombreHEAD = (git) => git.HEAD.rama ?? `HEAD desacoplada en ${git.HEAD.commit.slice(0, 7)}`;

// Un commit y todos los que hay antes de él, por cualquier camino.
function ancestros(git, id) {
  const vistos = new Set();
  const cola = [id];
  while (cola.length) {
    const actual = cola.pop();
    if (!actual || vistos.has(actual)) continue;
    vistos.add(actual);
    cola.push(...git.commits[actual].padres);
  }
  return vistos;
}

const esAncestro = (git, viejo, nuevo) => ancestros(git, nuevo).has(viejo);

// El último commit que comparten dos historias: donde se separaron.
function ancestroComun(git, a, b) {
  const deA = ancestros(git, a);
  const deB = ancestros(git, b);
  return Object.keys(git.commits).filter((id) => deA.has(id) && deB.has(id)).pop();
}

// Los commits desde el actual hacia atrás, siguiendo siempre el primer padre.
function historia(git) {
  const commits = [];
  for (let c = commitActual(git); c; c = git.commits[c.padres[0]]) commits.push(c);
  return commits;
}

function moverRama(git, id, texto) {
  if (git.HEAD.rama) git.ramas[git.HEAD.rama] = id;
  else git.HEAD = { commit: id };
  git.reflog.unshift({ id, texto });
}

function leerConfig(git, clave) {
  return git.config.local[clave] ?? git.config.global[clave];
}

// ¿Algún patrón de .gitignore coincide con este archivo? Gana el último que coincida.
function esIgnorado(git, nombre) {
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
function estadoArchivos(git) {
  const guardados = commitActual(git)?.archivos ?? {};
  const { staging, archivos } = git;
  const preparados = [];      // staging distinto del último commit
  const sinPreparar = [];     // directorio de trabajo distinto del staging
  const sinSeguimiento = [];  // Git aún no los conoce
  const ignorados = [];       // no los conoce y .gitignore dice que no importa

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
function crearId(texto) {
  let id = '';
  for (let vuelta = 0; vuelta < 5; vuelta++) {
    let numero = 2166136261 + vuelta;
    for (const letra of texto) numero = Math.imul(numero ^ letra.codePointAt(0), 16777619);
    id += (numero >>> 0).toString(16).padStart(8, '0');
  }
  return id;
}

const separarLineas = (texto) => (texto === '' ? [] : texto.replace(/\n$/, '').split('\n'));

// Compara dos textos línea por línea. Devuelve { signo, linea }, donde el signo es
// "+" (añadida), "-" (quitada) o " " (igual). Busca la secuencia común más larga.
function compararLineas(antes, despues) {
  const a = separarLineas(antes);
  const b = separarLineas(despues);
  // comunes[i][j]: cuántas líneas comparten a desde i y b desde j
  const comunes = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      comunes[i][j] = a[i] === b[j] ? comunes[i + 1][j + 1] + 1 : Math.max(comunes[i + 1][j], comunes[i][j + 1]);
    }
  }
  const resultado = [];
  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      resultado.push({ signo: ' ', linea: a[i++] });
      j++;
    } else if (i < a.length && (j === b.length || comunes[i + 1][j] >= comunes[i][j + 1])) {
      resultado.push({ signo: '-', linea: a[i++] });
    } else {
      resultado.push({ signo: '+', linea: b[j++] });
    }
  }
  return resultado;
}

// Cuántas letras hay que cambiar para pasar de una palabra a otra (para sugerir correcciones).
function distancia(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva.push(Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
    }
    fila = nueva;
  }
  return fila[b.length];
}

function masParecido(palabra, opciones) {
  const candidatas = opciones
    .map((opcion) => ({ opcion, d: distancia(palabra, opcion) }))
    .filter(({ d }) => d <= 2)
    .sort((x, y) => x.d - y.d);
  return candidatas[0]?.opcion;
}

function archivoNoEncontrado(git, nombre) {
  const parecido = masParecido(nombre, Object.keys(git.archivos));
  return mal(
    [`fatal: ruta especificada '${nombre}' no concordó con ningún archivo`],
    `No hay ningún archivo llamado «${nombre}». ` +
      (parecido ? `¿Quisiste decir \`${parecido}\`?` : 'Escribe `ls` para ver los nombres exactos.')
  );
}

// Si el nombre es una carpeta, devuelve los archivos que hay dentro, sin los ignorados.
function dentroDe(git, nombre) {
  const carpeta = `${nombre.replace(/\/$/, '')}/`;
  const archivos = Object.keys({ ...git.archivos, ...git.staging }).filter((n) => n.startsWith(carpeta) && (tiene(git.staging, n) || !esIgnorado(git, n)));
  return archivos.length ? archivos : null;
}

const tieneMarcas = (texto = '') => /^(<{7}|>{7}) /m.test(texto);

// Quita estos archivos de la lista de conflictos. Devuelve los que estaban.
function resolverConflictos(git, nombres) {
  if (!git.fusion) return [];
  const resueltos = git.fusion.conflictos.filter((n) => nombres.includes(n));
  git.fusion.conflictos = git.fusion.conflictos.filter((n) => !nombres.includes(n));
  // Un stash con conflictos no deja nada más que terminar.
  if (git.fusion.tipo === 'stash' && !git.fusion.conflictos.length) git.fusion = null;
  return resueltos;
}

// ---------- Comandos ----------

const COMANDOS_GIT = {
  init(git, args) {
    let rama = 'main';
    for (let i = 0; i < args.length; i++) {
      if ((args[i] === '-b' || args[i] === '--initial-branch') && args[i + 1]) rama = args[++i];
      else if (args[i].startsWith('-')) return opcionNoIncluida('init', args[i]);
      else if (args[i] !== '.') {
        return mal(
          [`git init ${args[i]}: este simulador no crea carpetas`],
          'Ya estás dentro de la carpeta del proyecto. Escribe solo `git init`.'
        );
      }
    }
    if (git.iniciado) {
      return bien(
        ['Reinicializado el repositorio Git existente en /metro/.git/'],
        'Este repositorio ya existía. Repetir `git init` no borra nada.'
      );
    }
    git.iniciado = true;
    git.HEAD = { rama };
    return bien(['Inicializado repositorio Git vacío en /metro/.git/']);
  },

  config(git, args) {
    let zona = git.iniciado ? 'local' : null;
    let listar = false;
    const resto = [];
    for (const arg of args) {
      if (arg === '--global') zona = 'global';
      else if (arg === '--local') zona = git.iniciado ? 'local' : null;
      else if (arg === '--list' || arg === '-l') listar = true;
      else if (arg === '--get') continue;
      else if (arg.startsWith('-') && resto.length === 0) return opcionNoIncluida('config', arg);
      else resto.push(arg);
    }
    // Forma nueva de Git: "git config set clave valor", "get" y "list".
    if (resto[0] === 'list') listar = true;
    else if (resto[0] === 'set' || resto[0] === 'get') resto.shift();

    if (listar) {
      return bien(['global', 'local'].flatMap((z) =>
        Object.entries(git.config[z]).map(([clave, valor]) => `${clave}=${valor}`)));
    }

    const [clave, valor, sobra] = resto;
    if (!clave) {
      return mal(['uso: git config [--global] <nombre> [<valor>]'],
        'Falta decir qué ajuste quieres cambiar, por ejemplo `user.name`.');
    }
    if (!clave.includes('.')) {
      return mal([`error: la clave no contiene una sección: ${clave}`],
        'Los ajustes llevan un punto en medio, como `user.name` o `user.email`.');
    }
    if (valor === undefined) {
      const guardado = leerConfig(git, clave);
      if (guardado !== undefined) return bien([guardado]);
      return mal([], `\`${clave}\` todavía no tiene valor. Para guardarlo, escríbelo después, entre comillas.`);
    }
    if (valor === '=') {
      return mal([`error: valor no esperado: '='`],
        'Aquí no se usa el signo igual: deja solo un espacio entre el ajuste y su valor.');
    }
    if (!zona) {
      return mal(['fatal: no en un directorio git'],
        'Sin `--global`, el ajuste se guarda en el repositorio, y aquí aún no hay ninguno. Añade `--global`.');
    }
    git.config[zona][clave] = valor;
    return bien([], sobra === undefined ? '' :
      `Ojo: solo se guardó «${valor}». Si el valor tiene espacios, va entre comillas: \`"${resto.slice(1).join(' ')}"\`.`);
  },

  status(git, args) {
    if (args.length) return opcionNoIncluida('status', args[0]);
    return bien(textoEstado(git));
  },

  add(git, args) {
    const todos = args.some((a) => ['.', '-A', '--all', './'].includes(a));
    const forzar = args.includes('-f') || args.includes('--force');
    args = args.filter((a) => a !== '-f' && a !== '--force');
    const opcionRara = args.find((a) => a.startsWith('-') && a !== '-A' && a !== '--all');
    if (opcionRara) return opcionNoIncluida('add', opcionRara);
    if (!args.length) {
      return mal(['Nada especificado, nada agregado.'],
        'Dile a Git qué archivo quieres preparar: `git add nombre-del-archivo`.');
    }
    const nombres = todos
      ? [...Object.keys(git.archivos), ...Object.keys(git.staging)]
      : args.map((a) => a.replace(/^\.\//, '')).flatMap((a) => dentroDe(git, a) ?? [a]);

    // Igual que Git: si un nombre está mal, no se añade ninguno.
    const conocido = (n) => tiene(git.archivos, n) || tiene(git.staging, n) || git.fusion?.conflictos.includes(n);
    const falta = nombres.find((n) => !conocido(n));
    if (falta !== undefined) return archivoNoEncontrado(git, falta);

    const ignorados = forzar ? [] : nombres.filter((n) => !tiene(git.staging, n) && esIgnorado(git, n));
    for (const nombre of nombres) {
      if (ignorados.includes(nombre)) continue;
      if (tiene(git.archivos, nombre)) git.staging[nombre] = git.archivos[nombre];
      else delete git.staging[nombre]; // se borró: se prepara el borrado
    }
    const conMarcas = resolverConflictos(git, nombres).find((n) => tieneMarcas(git.archivos[n]));
    if (ignorados.length && !todos) {
      return mal(['Las siguientes rutas son ignoradas por uno de tus archivos .gitignore:', ...ignorados],
        'Tu `.gitignore` dice que no se guarde. Si de verdad lo quieres, quítalo de ahí.');
    }
    return bien([], conMarcas === undefined ? ''
      : `Ojo: \`${conMarcas}\` todavía tiene marcas como \`<<<<<<<\`. Git no lo revisa. Ábrelo, límpialo y repite \`git add\`.`);
  },

  rm(git, args) {
    const soloStaging = args.includes('--cached');
    const opcionRara = args.find((a) => a.startsWith('-') && a !== '--cached');
    if (opcionRara) return opcionNoIncluida('rm', opcionRara);
    const nombres = args.filter((a) => a !== '--cached');
    if (!nombres.length) {
      return mal(['fatal: No se proporcionó una ruta. ¿Qué archivos quieres quitar?'],
        'Escribe el nombre del archivo al final del comando.');
    }
    const falta = nombres.find((n) => !tiene(git.staging, n) && !git.fusion?.conflictos.includes(n));
    if (falta !== undefined) {
      return tiene(git.archivos, falta)
        ? mal([`fatal: ruta especificada '${falta}' no concordó con ningún archivo`],
          `Git no está siguiendo \`${falta}\`, así que no hay nada que quitar.`)
        : archivoNoEncontrado(git, falta);
    }
    const guardados = commitActual(git)?.archivos ?? {};
    const enRiesgo = nombres.find((n) => !soloStaging && !git.fusion?.conflictos.includes(n) && tiene(git.archivos, n) &&
      (guardados[n] !== git.staging[n] || git.archivos[n] !== git.staging[n]));
    if (enRiesgo !== undefined) {
      return mal([`error: el siguiente archivo tiene cambios sin guardar: ${enRiesgo}`],
        'Git te frena porque perderías esos cambios. Con `--cached` lo quitas solo del staging y el archivo se queda en tu carpeta.');
    }
    for (const nombre of nombres) {
      delete git.staging[nombre];
      if (!soloStaging) delete git.archivos[nombre];
    }
    resolverConflictos(git, nombres);
    return bien(nombres.map((n) => `rm '${n}'`));
  },

  commit(git, args) {
    const mensajes = [];
    const extras = [];
    let todo = false;
    let vacioPermitido = false;
    let enmendar = false;
    let mismoMensaje = false;
    for (let i = 0; i < args.length; i++) {
      const arg = args[i];
      if (['-m', '-am', '--message'].includes(arg)) {
        if (arg === '-am') todo = true;
        if (args[i + 1] === undefined) {
          return mal(["error: la opción `m' requiere un valor"],
            'Falta el mensaje. Escríbelo entre comillas después de `-m`.');
        }
        mensajes.push(args[++i]);
      } else if (arg.startsWith('--message=')) mensajes.push(arg.slice(10));
      else if (/^-m./.test(arg)) mensajes.push(arg.slice(2));
      else if (arg === '-a' || arg === '--all') todo = true;
      else if (arg === '--allow-empty') vacioPermitido = true;
      else if (arg === '--amend') enmendar = true;
      else if (arg === '--no-edit') mismoMensaje = true;
      else if (arg.startsWith('-')) return opcionNoIncluida('commit', arg);
      else extras.push(arg);
    }

    if (extras.length) {
      if (extras.every((n) => tiene(git.staging, n))) {
        return mal(['git commit <archivo>: esta forma no está incluida en este simulador'],
          'Prepara los archivos con `git add` y después haz el commit.');
      }
      return mal(
        extras.map((e) => `error: ruta especificada '${e}' no concordó con ningún archivo conocido por git`),
        mensajes.length
          ? 'Si el mensaje tiene espacios, va entre comillas. Sin ellas, Git cree que las demás palabras son archivos.'
          : 'Para escribir el mensaje usa `-m` y ponlo entre comillas.'
      );
    }

    if (!leerConfig(git, 'user.name') || !leerConfig(git, 'user.email')) {
      return mal(['*** Por favor cuéntame quién eres.', '', 'fatal: no se pudo detectar tu identidad'],
        'Cada commit va firmado. Configura antes `user.name` y `user.email` con `git config --global`.');
    }

    if (git.fusion && todo) resolverConflictos(git, [...git.fusion.conflictos]);
    if (git.fusion?.conflictos.length) return faltanConflictos(git);
    const { fusion } = git;
    const uneRamas = fusion?.tipo === 'merge';
    if (uneRamas && enmendar) {
      return mal(['fatal: Estás en medio de una fusión -- no puedes enmendar.'], 'Termina primero la fusión con `git commit`.');
    }
    if (fusion && !enmendar && !mensajes.length) mensajes.push(fusion.mensaje);

    const siguiente = { ...git.staging };
    if (todo) {
      for (const nombre of Object.keys(siguiente)) {
        if (tiene(git.archivos, nombre)) siguiente[nombre] = git.archivos[nombre];
        else delete siguiente[nombre];
      }
    }
    const actual = commitActual(git);
    if (enmendar && !actual) {
      return mal(['fatal: No tienes nada que enmendar.'], '`--amend` corrige el último commit, y todavía no hay ninguno.');
    }
    const antes = actual?.archivos ?? {};
    const sinCambios = Object.keys({ ...antes, ...siguiente }).every((n) => antes[n] === siguiente[n]);
    if (sinCambios && !vacioPermitido && !enmendar && !uneRamas) {
      const { sinPreparar, sinSeguimiento } = estadoArchivos(git);
      return mal(textoEstado(git), sinPreparar.length || sinSeguimiento.length
        ? 'El staging está vacío. Primero elige qué guardar con `git add` y luego repite el commit.'
        : 'No hay cambios nuevos que guardar desde el último commit.');
    }

    if (enmendar && mismoMensaje && !mensajes.length) mensajes.push(actual.mensaje);
    if (!mensajes.length) {
      return mal(['Abortando commit: falta el mensaje.'], enmendar
        ? 'Git de verdad abriría un editor. Aquí añade `-m "nuevo mensaje"`, o `--no-edit` para dejar el mismo.'
        : 'Git de verdad abriría un editor para escribirlo. Aquí usa `git commit -m "tu mensaje"`.');
    }
    const mensaje = mensajes.join('\n\n').trim();
    if (!mensaje) {
      return mal(['Abortando commit debido a que el mensaje está en blanco.'],
        'Escribe entre las comillas qué cambiaste.');
    }
    // Enmendar es crear otro commit en el lugar del último: comparten padre.
    let padres = actual ? [actual.id] : [];
    let accion = actual ? 'commit' : 'commit (initial)';
    if (enmendar) [padres, accion] = [actual.padres, 'commit (amend)'];
    if (uneRamas) [padres, accion] = [[actual.id, fusion.otroPadre], 'commit (merge)'];
    if (fusion && fusion.tipo !== 'rebase') git.fusion = null;
    return bien(guardarCommit(git, { mensaje, archivos: siguiente, padres, accion }),
      fusion?.tipo === 'rebase' ? 'El rebase sigue a medias. Continúa con `git rebase --continue`.' : '');
  },

  log(git, args) {
    let corto = false;
    let grafo = false;
    let limite = Infinity;
    let puntas = [];
    const excluidos = new Set();
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--oneline') corto = true;
      else if (args[i] === '--graph') grafo = true;
      else if (args[i] === '--decorate') continue;
      else if (args[i] === '--all') {
        puntas.push(...Object.values(git.ramas), ...Object.values(git.remotas), ...Object.values(git.etiquetas).map((e) => e.id), commitActual(git)?.id);
      } else if (/^-\d+$/.test(args[i])) limite = Number(args[i].slice(1));
      else if (args[i] === '-n' && /^\d+$/.test(args[i + 1] ?? '')) limite = Number(args[++i]);
      else if (args[i].startsWith('-')) return opcionNoIncluida('log', args[i]);
      else {
        // "a..b" son los commits de b que no están en a
        const [, desde, hasta] = /^(.*?)\.\.(.*)$/.exec(args[i]) ?? [null, null, args[i]];
        for (const nombre of desde === null ? [hasta] : [desde || 'HEAD', hasta || 'HEAD']) {
          if (!buscarCommit(git, nombre)) return commitDesconocido(nombre);
        }
        puntas.push(buscarCommit(git, hasta || 'HEAD').id);
        if (desde !== null) for (const id of ancestros(git, buscarCommit(git, desde || 'HEAD').id)) excluidos.add(id);
      }
    }
    if (!puntas.length) {
      if (!commitActual(git)) {
        return mal([`fatal: tu rama actual '${git.HEAD.rama}' no tiene ningún commit todavía`],
          'El historial está vacío. Aparecerá aquí en cuanto hagas tu primer commit.');
      }
      puntas = [commitActual(git).id];
    }
    const visibles = new Set(puntas.flatMap((id) => [...ancestros(git, id)]));
    const commits = Object.values(git.commits).filter((c) => visibles.has(c.id) && !excluidos.has(c.id)).reverse().slice(0, limite);
    const bloques = commits.map((c) => (corto
      ? [{ texto: `${c.id.slice(0, 7)}${adornos(git, c)} ${c.mensaje.split('\n')[0]}`, clase: 'amarillo' }]
      : [...cabeceraCommit(git, c), '']));
    const lineas = grafo ? dibujarGrafo(commits, bloques) : bloques.flat();
    if (!corto && !grafo) lineas.pop();
    return bien(lineas);
  },
};

// Pone a la izquierda del log las líneas de --graph. "carriles" son los commits que se esperan en cada columna.
function dibujarGrafo(commits, bloques) {
  const lineas = [];
  let carriles = [];
  commits.forEach((commit, i) => {
    if (!carriles.includes(commit.id)) carriles.push(commit.id);
    const columna = carriles.indexOf(commit.id);
    const nodo = carriles.map((_, k) => (k === columna ? '*' : '|')).join(' ');
    const resto = carriles.map(() => '|').join(' ');
    bloques[i].forEach((linea, k) => {
      lineas.push({ texto: `${k ? resto : nodo} ${linea.texto ?? linea}`, clase: linea.clase ?? '' });
    });

    const [primero, segundo] = commit.padres;
    if (segundo && !carriles.includes(segundo)) {
      carriles.splice(columna + 1, 0, segundo);
      lineas.push(carriles.map((_, k) => (k <= columna ? '|' : '\\')).join(' ').replace(/ \\/g, '\\ ').trimEnd());
    }
    const yaEsperado = carriles.indexOf(primero);
    if (!primero) carriles = carriles.filter((id) => id !== commit.id);
    else if (yaEsperado === -1) carriles[columna] = primero;
    else {
      const sobra = Math.max(yaEsperado, columna);
      carriles[Math.min(yaEsperado, columna)] = primero;
      lineas.push(carriles.map((_, k) => (k < sobra ? '|' : '/')).join(' ').replace(/ \//g, '/ ').trimEnd());
      carriles.splice(sobra, 1);
    }
  });
  return lineas;
}

// Lo que va entre paréntesis junto a un commit: HEAD, ramas y etiquetas.
function adornos(git, commit) {
  const nombres = [];
  if (commit === commitActual(git)) nombres.push(git.HEAD.rama ? `HEAD -> ${git.HEAD.rama}` : 'HEAD');
  for (const [nombre, { id }] of Object.entries(git.etiquetas)) if (id === commit.id) nombres.push(`tag: ${nombre}`);
  for (const [nombre, id] of Object.entries(git.remotas)) if (id === commit.id) nombres.push(nombre);
  for (const [nombre, id] of Object.entries(git.ramas)) if (id === commit.id && nombre !== git.HEAD.rama) nombres.push(nombre);
  return nombres.length ? ` (${nombres.join(', ')})` : '';
}

function cabeceraCommit(git, commit) {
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
function guardarCommit(git, { mensaje, archivos, padres, accion, autor }) {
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
function resumenCambios(antes, despues) {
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

function textoEstado(git) {
  const { preparados, sinPreparar, sinSeguimiento, conflictos } = estadoArchivos(git);
  const hayCommits = Boolean(commitActual(git));
  const etiqueta = { nuevo: 'nuevo archivo:', modificado: 'modificado:   ', borrado: 'borrado:      ' };
  const lineas = [git.HEAD.rama ? `En la rama ${git.HEAD.rama}` : nombreHEAD(git), ...textoSeguimiento(git)];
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

// Comandos reales que no están en el juego: se avisa en vez de fingir.
const GIT_NO_INCLUIDOS = ['bisect', 'blame', 'clean', 'describe', 'flow', 'gc', 'grep', 'shortlog', 'submodule', 'worktree'];

function ejecutarGit(git, args) {
  const [comando, ...resto] = args;

  if (!comando || comando === 'help' || comando === '--help') {
    return bien(['Comandos de git que puedes usar por ahora:', `  ${Object.keys(COMANDOS_GIT).join(', ')}`]);
  }
  if (comando === '--version' || comando === '-v') return bien(['git version 2.47.0 (simulado)']);

  if (!tiene(COMANDOS_GIT, comando)) {
    if (GIT_NO_INCLUIDOS.includes(comando)) {
      return mal([`git ${comando}: no está incluido en este simulador`], comando === 'flow'
        ? '`git flow` es una extensión que se instala aparte. Aquí haces los mismos pasos a mano, para entenderlos.'
        : 'El comando existe en Git, pero no hace falta para estas misiones.');
    }
    const parecido = masParecido(comando, [...Object.keys(COMANDOS_GIT), ...GIT_NO_INCLUIDOS]);
    return mal([`git: '${comando}' no es un comando de git. Mira 'git --help'.`],
      parecido ? `¿Quisiste decir \`git ${parecido}\`?` : 'Escribe `git help` para ver los comandos disponibles.');
  }

  if (!git.iniciado && !['init', 'config', 'clone'].includes(comando)) {
    return mal(['fatal: no es un repositorio git (ni ninguno de los directorios superiores): .git'],
      'Git todavía no vigila esta carpeta. Créale un repositorio con `git init`.');
  }

  const respuesta = COMANDOS_GIT[comando](git, resto);
  // Un git diff vacío no cuenta: el jugador todavía no ha visto nada.
  if ((!respuesta.error || respuesta.conflicto) && !(comando === 'diff' && !respuesta.lineas.length)) git.registro.push(args.join(' '));
  if (respuesta.rechazado) git.registro.push('push-rechazado');
  return respuesta;
}
