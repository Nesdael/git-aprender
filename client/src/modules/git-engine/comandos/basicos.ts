// init, config, status, add, rm, commit y log.

import { faltanConflictos } from '../fusiones';
import { adornos, ancestros, buscarCommit, cabeceraCommit, commitActual, dentroDe, esIgnorado, estadoArchivos, guardarCommit, leerConfig, resolverConflictos, textoEstado, tiene, tieneMarcas } from '../repositorio';
import { archivoNoEncontrado, bien, commitDesconocido, mal, opcionNoIncluida, textoDe } from '../respuestas';
import type { Commit, Git, Linea, Respuesta, Comando } from '../tipos';

export const comandosBasicos = {
  init(git: Git, args: string[]): Respuesta {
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

  config(git: Git, args: string[]): Respuesta {
    let zona: 'global' | 'local' | null = git.iniciado ? 'local' : null;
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
      return bien((['global', 'local'] as const).flatMap((z) =>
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

  status(git: Git, args: string[]): Respuesta {
    if (args.length) return opcionNoIncluida('status', args[0]);
    return bien(textoEstado(git));
  },

  add(git: Git, args: string[]): Respuesta {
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
    const conocido = (n: string) => tiene(git.archivos, n) || tiene(git.staging, n) || git.fusion?.conflictos.includes(n);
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

  rm(git: Git, args: string[]): Respuesta {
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

  commit(git: Git, args: string[]): Respuesta {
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
    if (fusion && !enmendar && !mensajes.length) mensajes.push(fusion.mensaje!);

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

    if (enmendar && mismoMensaje && !mensajes.length) mensajes.push(actual!.mensaje);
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
    let padres: string[] = actual ? [actual.id] : [];
    let accion = actual ? 'commit' : 'commit (initial)';
    if (enmendar) [padres, accion] = [actual!.padres, 'commit (amend)'];
    if (uneRamas) [padres, accion] = [[actual!.id, fusion!.otroPadre!], 'commit (merge)'];
    if (fusion && fusion.tipo !== 'rebase') git.fusion = null;
    return bien(guardarCommit(git, { mensaje, archivos: siguiente, padres, accion }),
      fusion?.tipo === 'rebase' ? 'El rebase sigue a medias. Continúa con `git rebase --continue`.' : '');
  },

  log(git: Git, args: string[]): Respuesta {
    let corto = false;
    let grafo = false;
    let limite = Infinity;
    let puntas: string[] = [];
    const excluidos = new Set<string>();
    for (let i = 0; i < args.length; i++) {
      if (args[i] === '--oneline') corto = true;
      else if (args[i] === '--graph') grafo = true;
      else if (args[i] === '--decorate') continue;
      else if (args[i] === '--all') {
        puntas.push(...Object.values(git.ramas), ...Object.values(git.remotas), ...Object.values(git.etiquetas).map((e) => e.id));
        if (commitActual(git)) puntas.push(commitActual(git)!.id);
      } else if (/^-\d+$/.test(args[i])) limite = Number(args[i].slice(1));
      else if (args[i] === '-n' && /^\d+$/.test(args[i + 1] ?? '')) limite = Number(args[++i]);
      else if (args[i].startsWith('-')) return opcionNoIncluida('log', args[i]);
      else {
        // "a..b" son los commits de b que no están en a
        const [, desde, hasta] = /^(.*?)\.\.(.*)$/.exec(args[i]) ?? [null, null, args[i]];
        for (const nombre of desde === null ? [hasta] : [desde || 'HEAD', hasta || 'HEAD']) {
          if (!buscarCommit(git, nombre)) return commitDesconocido(nombre);
        }
        puntas.push(buscarCommit(git, hasta || 'HEAD')!.id);
        if (desde !== null) for (const id of ancestros(git, buscarCommit(git, desde || 'HEAD')!.id)) excluidos.add(id);
      }
    }
    if (!puntas.length) {
      if (!commitActual(git)) {
        return mal([`fatal: tu rama actual '${git.HEAD.rama}' no tiene ningún commit todavía`],
          'El historial está vacío. Aparecerá aquí en cuanto hagas tu primer commit.');
      }
      puntas = [commitActual(git)!.id];
    }
    const visibles = new Set(puntas.flatMap((id) => [...ancestros(git, id)]));
    const commits = Object.values(git.commits).filter((c) => visibles.has(c.id) && !excluidos.has(c.id)).reverse().slice(0, limite);
    const bloques: Linea[][] = commits.map((c) => (corto
      ? [{ texto: `${c.id.slice(0, 7)}${adornos(git, c)} ${c.mensaje.split('\n')[0]}`, clase: 'amarillo' }]
      : [...cabeceraCommit(git, c), '']));
    const lineas = grafo ? dibujarGrafo(commits, bloques) : bloques.flat();
    if (!corto && !grafo) lineas.pop();
    return bien(lineas);
  },
} satisfies Record<string, Comando>;

// Pone a la izquierda del log las líneas de --graph. "carriles" son los commits que se esperan en cada columna.
function dibujarGrafo(commits: Commit[], bloques: Linea[][]): Linea[] {
  const lineas: Linea[] = [];
  let carriles: string[] = [];
  commits.forEach((commit, i) => {
    if (!carriles.includes(commit.id)) carriles.push(commit.id);
    const columna = carriles.indexOf(commit.id);
    const nodo = carriles.map((_, k) => (k === columna ? '*' : '|')).join(' ');
    const resto = carriles.map(() => '|').join(' ');
    bloques[i].forEach((linea, k) => {
      lineas.push({ texto: `${k ? resto : nodo} ${textoDe(linea)}`, clase: typeof linea === 'string' ? '' : linea.clase });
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
