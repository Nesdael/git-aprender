// Remotos (remote, clone, push, fetch, pull) y un GitHub simulado.
// Tampoco toca la pantalla: la página de GitHub se dibuja en github-vista.js.
//
// git.github es "internet": tiene sus propios commits y repositorios.
// push copia commits de tu computador a GitHub; fetch, de GitHub a tu computador.

const USUARIO = 'tu-usuario';

function crearGithub() {
  return { commits: {}, repos: {}, visible: null }; // visible: el repositorio que se ve en la página
}

function crearRepo(git, nombre, opciones = {}) {
  git.github ??= crearGithub();
  git.github.repos[nombre] = {
    nombre,
    principal: 'main',
    ramas: {},
    etiquetas: {},
    issues: [],            // { numero, titulo, texto, autor, abierto, comentarios }
    prs: [],               // { numero, titulo, texto, autor, estado, base, desde, revisiones }
    contador: 0,           // los issues y los pull requests comparten numeración
    proteccion: {},        // rama -> { pr, aprobacion, comprobaciones }
    ejecuciones: [],       // Actions: { commit, rama, evento }
    colaborador: true,     // ¿puedes hacer push?
    copiaDe: null,         // si es un fork, el original
    ...opciones,
  };
  git.github.visible ??= nombre;
  return git.github.repos[nombre];
}

// Crea un commit directamente en GitHub. "cambios" es archivo -> texto (null lo borra).
function commitEnGithub(git, repo, rama, { mensaje, cambios, archivos, autor = 'Vera <vera@villarama.dev>', padres }) {
  const { commits } = git.github;
  const actual = commits[repo.ramas[rama]];
  const nuevos = archivos ? { ...archivos } : { ...actual?.archivos, ...cambios };
  for (const nombre of Object.keys(nuevos)) if (nuevos[nombre] === null) delete nuevos[nombre];
  const fecha = Date.now();
  const id = crearId(JSON.stringify([mensaje, nuevos, autor, fecha, Object.keys(commits).length, 'github']));
  commits[id] = { id, mensaje, padres: padres ?? (actual ? [actual.id] : []), archivos: nuevos, autor, fecha };
  recibirEnGithub(repo, rama, id);
  return id;
}

function recibirEnGithub(repo, rama, id) {
  repo.ramas[rama] = id;
  repo.ejecuciones.unshift({ commit: id, rama, evento: 'push' });
}

// Copia de un sitio a otro los commits que falten, siempre los padres primero.
function copiarCommits(origen, destino, id) {
  const necesarios = ancestros(origen, id);
  for (const uno of Object.keys(origen.commits)) {
    if (necesarios.has(uno) && !tiene(destino.commits, uno)) destino.commits[uno] = origen.commits[uno];
  }
}

// ---------- Actions ----------

// Lee lo esencial de un workflow y ejecuta sus pasos sobre los archivos de un commit.
function ejecutarWorkflow(ruta, texto, archivos) {
  const nombre = /^name:\s*(.+)$/m.exec(texto)?.[1].trim() ?? ruta.split('/').pop();
  const falta = [['on:', /^on:/m], ['jobs:', /^jobs:/m], ['runs-on:', /^\s+runs-on:/m], ['steps:', /^\s+steps:/m]]
    .find(([, patron]) => !patron.test(texto));
  if (falta) return { nombre, ok: false, pasos: [{ texto: 'Leer el archivo', ok: false, salida: `Falta «${falta[0]}» en el workflow` }] };

  const pasos = [];
  let descargado = false; // sin actions/checkout, la máquina empieza vacía
  for (const [, tipo, valor] of texto.matchAll(/^\s*-?\s*(uses|run):\s*(.+)$/gm)) {
    let ok = true;
    let salida = '';
    if (tipo === 'uses') {
      descargado ||= valor.startsWith('actions/checkout');
    } else {
      const visibles = descargado ? archivos : {};
      const buscar = /^grep\s+-q\s+"([^"]+)"\s+(\S+)$/.exec(valor.trim());
      const existe = /^test\s+-f\s+(\S+)$/.exec(valor.trim());
      if (buscar) {
        ok = (visibles[buscar[2]] ?? '').includes(buscar[1]);
        if (!ok) salida = tiene(visibles, buscar[2]) ? `No se encontró «${buscar[1]}» en ${buscar[2]}` : `No existe ${buscar[2]}`;
      } else if (existe) {
        ok = tiene(visibles, existe[1]);
        if (!ok) salida = `No existe ${existe[1]}`;
      } else if (!valor.trim().startsWith('echo')) salida = 'Este simulador no ejecuta este comando; lo da por bueno';
    }
    pasos.push({ texto: valor.trim(), ok, salida });
    if (!ok) break; // si un paso falla, los siguientes no se ejecutan
  }
  return { nombre, ok: pasos.every((p) => p.ok), pasos };
}

// Resultados de los workflows de un commit para "push" o "pull_request".
function comprobaciones(git, id, eventos, rama) {
  const archivos = git.github.commits[id]?.archivos ?? {};
  return Object.entries(archivos)
    .filter(([ruta]) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(ruta))
    .filter(([, texto]) => {
      const cuando = /^on:([\s\S]*?)(?=^\S|$(?![\s\S]))/m.exec(texto)?.[1];
      if (cuando === undefined) return true; // está mal escrito: que se vea el error
      const ramas = /branches:\s*\[(.*?)\]/.exec(cuando)?.[1].split(',').map((r) => r.trim());
      return eventos.some((e) => new RegExp(`\\b${e}\\b`).test(cuando)) && (!ramas || ramas.includes(rama));
    })
    .map(([ruta, texto]) => ejecutarWorkflow(ruta, texto, archivos));
}

// ---------- Issues ----------

function crearIssue(git, repo, { titulo, texto = '', autor = USUARIO }) {
  if (!titulo.trim()) return { error: 'Escribe un título.' };
  const issue = { numero: ++repo.contador, titulo: titulo.trim(), texto, autor, abierto: true, comentarios: [] };
  repo.issues.unshift(issue);
  return issue;
}

// ---------- Pull requests ----------

const CIERRA_ISSUE = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+#(\d+)/i;
const ramaDeOrigen = (git, pr) => git.github.repos[pr.desde.repo]?.ramas[pr.desde.rama];

function crearPR(git, repo, { titulo, texto = '', base = repo.principal, desde, autor = USUARIO }) {
  const cabeza = ramaDeOrigen(git, { desde });
  if (!cabeza) return { error: 'Elige la rama que tiene tus cambios.' };
  if (desde.repo === repo.nombre && desde.rama === base) return { error: 'Las dos ramas son la misma. Elige otra en «compare».' };
  if (esAncestro(git.github, cabeza, repo.ramas[base])) {
    return { error: `No hay nada que comparar: ${base} ya tiene todos los commits de ${desde.rama}.` };
  }
  if (repo.prs.some((p) => p.estado === 'abierto' && p.base === base && p.desde.repo === desde.repo && p.desde.rama === desde.rama)) {
    return { error: 'Ya hay un pull request abierto para esta rama.' };
  }
  if (!titulo.trim()) return { error: 'Escribe un título.' };
  const pr = { numero: ++repo.contador, titulo: titulo.trim(), texto, autor, estado: 'abierto', base, desde, revisiones: [] };
  repo.prs.unshift(pr);
  return pr;
}

// tipo: 'comentario', 'aprobado' o 'cambios'
function revisarPR(git, repo, pr, { tipo, texto = '', autor = USUARIO }) {
  if (tipo !== 'comentario' && autor === pr.autor) return { error: 'No puedes aprobar ni rechazar tu propio pull request.' };
  if (tipo !== 'aprobado' && !texto.trim()) return { error: 'Escribe un comentario que explique qué piensas.' };
  pr.revisiones.push({ tipo, texto, autor, commit: ramaDeOrigen(git, pr) });
  return pr;
}

// Todo lo que GitHub calcula para decidir si un pull request se puede fusionar.
function estadoPR(git, repo, pr) {
  const { github } = git;
  const cabeza = pr.final?.cabeza ?? ramaDeOrigen(git, pr);
  const base = pr.final?.base ?? repo.ramas[pr.base];
  if (!cabeza) return { commits: [], antes: {}, despues: {}, conflictos: [], checks: [], motivos: ['La rama de origen se borró.'] };
  const comun = ancestroComun(github, cabeza, base);
  const enBase = ancestros(github, base);
  const antes = github.commits[comun]?.archivos ?? {};
  const despues = github.commits[cabeza].archivos;
  const union = combinarArchivos(antes, github.commits[base].archivos, despues, pr.desde.rama);
  const checks = comprobaciones(git, cabeza, ['push', 'pull_request'], pr.base);

  // De cada persona cuenta su última opinión.
  const opiniones = {};
  for (const r of pr.revisiones) if (r.tipo !== 'comentario') opiniones[r.autor] = r.tipo;
  const votos = Object.values(opiniones);
  const regla = repo.proteccion[pr.base] ?? {};
  const motivos = [];
  if (union.conflictos.length) motivos.push(`Hay conflictos con ${pr.base} en ${union.conflictos.join(', ')}. Resuélvelos en tu computador y haz push.`);
  if (regla.aprobacion && !votos.includes('aprobado')) motivos.push('Falta la aprobación de otra persona.');
  if (regla.aprobacion && votos.includes('cambios')) motivos.push('Alguien pidió cambios.');
  if (regla.comprobaciones && checks.some((c) => !c.ok)) motivos.push('Las comprobaciones automáticas fallaron.');
  return {
    cabeza, base, antes, despues, checks, motivos, union,
    conflictos: union.conflictos,
    aprobado: votos.includes('aprobado') && !votos.includes('cambios'),
    cambiosPedidos: votos.includes('cambios'),
    commits: Object.keys(github.commits).filter((id) => ancestros(github, cabeza).has(id) && !enBase.has(id)),
  };
}

// metodo: 'merge' (commit de fusión), 'squash' (todo en un commit) o 'rebase' (uno a uno)
function fusionarPR(git, repo, pr, metodo = 'merge') {
  const estado = estadoPR(git, repo, pr);
  if (pr.estado !== 'abierto') return { error: 'Este pull request ya está cerrado.' };
  if (!repo.colaborador) return { error: 'Solo el equipo del proyecto puede fusionar.' };
  if (estado.motivos.length) return { error: estado.motivos[0] };
  const { github } = git;
  const autor = `${leerConfig(git, 'user.name') ?? USUARIO} <${leerConfig(git, 'user.email') ?? ''}>`;
  const comun = ancestroComun(github, estado.cabeza, estado.base);

  if (metodo === 'merge') {
    commitEnGithub(git, repo, pr.base, {
      mensaje: `Merge pull request #${pr.numero} from ${pr.desde.repo.split('/')[0]}/${pr.desde.rama}\n\n${pr.titulo}`,
      archivos: estado.union.archivos, autor, padres: [estado.base, estado.cabeza],
    });
  } else if (metodo === 'squash') {
    commitEnGithub(git, repo, pr.base, { mensaje: `${pr.titulo} (#${pr.numero})`, archivos: estado.union.archivos, autor });
  } else {
    for (const id of estado.commits) {
      const commit = github.commits[id];
      if (commit.padres.length > 1) continue;
      const { archivos } = combinarArchivos(github.commits[commit.padres[0]]?.archivos ?? {},
        github.commits[repo.ramas[pr.base]].archivos, commit.archivos, '');
      commitEnGithub(git, repo, pr.base, { mensaje: commit.mensaje, archivos, autor: commit.autor });
    }
  }
  pr.estado = 'fusionado';
  pr.final = { cabeza: estado.cabeza, base: estado.base, comun };

  cerrarIssues(repo, pr);
  return pr;
}

// "Closes #3" en la descripción cierra el issue 3 cuando el pull request entra en la rama principal.
function cerrarIssues(repo, pr) {
  if (pr.estado !== 'fusionado' || pr.base !== repo.principal) return;
  for (const [, numero] of `${pr.titulo} ${pr.texto}`.matchAll(new RegExp(CIERRA_ISSUE, 'gi'))) {
    const issue = repo.issues.find((i) => i.numero === Number(numero));
    if (issue) issue.abierto = false;
  }
}

function editarPR(repo, pr, texto) {
  pr.texto = texto;
  cerrarIssues(repo, pr);
  return pr;
}

function crearFork(git, repo) {
  const nombre = `${USUARIO}/${repo.nombre.split('/')[1]}`;
  if (git.github.repos[nombre]) return { error: 'Ya tienes un fork de este repositorio.' };
  const fork = crearRepo(git, nombre, {
    ramas: { ...repo.ramas }, etiquetas: { ...repo.etiquetas }, principal: repo.principal, copiaDe: repo.nombre,
  });
  git.github.visible = nombre;
  return fork;
}

// ---------- Ayudas para los remotos ----------

const urlDe = (nombre) => `https://github.com/${nombre}.git`;

function repoDeUrl(git, url) {
  const nombre = /^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(url)?.[1];
  return nombre && git.github ? git.github.repos[nombre] ?? null : null;
}

const repoNoEncontrado = (git, url) => mal(['remote: Repository not found.', `fatal: repositorio '${url}' no encontrado`],
  `Revisa la dirección. En este GitHub ${Object.keys(git.github?.repos ?? {}).length
    ? `existen: ${Object.keys(git.github.repos).map((n) => `\`${urlDe(n)}\``).join(' y ')}.` : 'no hay ningún repositorio.'}`);

const remotoDesconocido = (nombre) => mal(
  [`fatal: '${nombre}' no parece ser un repositorio git`, 'fatal: No se pudo leer del repositorio remoto.'],
  `No hay ningún remoto llamado «${nombre}». Mira los que tienes con \`git remote -v\`. Se añade con \`git remote add ${nombre} direccion\`.`
);

// "origin/main" que corresponde a una rama local, si tiene
function ramaSeguida(git, rama) {
  const datos = git.seguimiento[rama];
  if (!datos) return null;
  const nombre = `${datos.remoto}/${datos.rama}`;
  return tiene(git.remotas, nombre) ? nombre : null;
}

// Cuántos commits tiene cada lado que el otro no.
function distanciaRamas(git, local, remota) {
  const [a, b] = [ancestros(git, local), ancestros(git, remota)];
  return { delante: [...a].filter((id) => !b.has(id)).length, detras: [...b].filter((id) => !a.has(id)).length };
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// Las líneas de git status que comparan tu rama con la de GitHub.
function textoSeguimiento(git) {
  const nombre = git.HEAD.rama && ramaSeguida(git, git.HEAD.rama);
  if (!nombre || !commitActual(git)) return [];
  const { delante, detras } = distanciaRamas(git, commitActual(git).id, git.remotas[nombre]);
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

function traerDeRemoto(git, remoto, { podar = false, soloRama = null } = {}) {
  const url = git.remotos[remoto];
  const repo = repoDeUrl(git, url);
  if (!repo) return repoNoEncontrado(git, url);
  const lineas = [];
  for (const [rama, id] of Object.entries(repo.ramas)) {
    if (soloRama && rama !== soloRama) continue;
    const nombre = `${remoto}/${rama}`;
    const antes = git.remotas[nombre];
    if (antes === id) continue;
    copiarCommits(git.github, git, id);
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

// ---------- Comandos ----------

Object.assign(COMANDOS_GIT, {
  remote(git, args) {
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

  clone(git, args) {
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

  fetch(git, args) {
    const podar = args.includes('--prune') || args.includes('-p');
    const raro = args.find((a) => a.startsWith('-') && !['--prune', '-p', '--all'].includes(a));
    if (raro) return opcionNoIncluida('fetch', raro);
    const [remoto, rama] = args.filter((a) => !a.startsWith('-'));
    const remotos = remoto ? [remoto] : args.includes('--all') ? Object.keys(git.remotos)
      : [git.seguimiento[git.HEAD.rama]?.remoto ?? 'origin'];
    if (!Object.keys(git.remotos).length) return mal(['fatal: No hay ningún repositorio remoto especificado.'], 'Añade uno con `git remote add origin direccion`.');
    const lineas = [];
    for (const uno of remotos) {
      if (!tiene(git.remotos, uno)) return remotoDesconocido(uno);
      if (rama && !tiene(repoDeUrl(git, git.remotos[uno])?.ramas ?? {}, rama)) return mal([`fatal: no se pudo encontrar la referencia remota ${rama}`], 'Esa rama no existe en GitHub.');
      const respuesta = traerDeRemoto(git, uno, { podar, soloRama: rama });
      if (respuesta.error) return respuesta;
      lineas.push(...respuesta.lineas);
    }
    return bien(lineas, lineas.length ? 'Los commits ya están en tu computador, pero tu rama no se ha movido. Para unirlos: `git pull` o `git merge`.' : 'No hay nada nuevo en GitHub.');
  },

  pull(git, args) {
    let modo = { true: 'rebase', false: 'merge' }[leerConfig(git, 'pull.rebase')] ?? null;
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
    let respuesta;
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
        ? COMANDOS_GIT.rebase(git, [nombre])
        : COMANDOS_GIT.merge(git, [nombre, '-m', `Merge branch '${rama}' of ${git.remotos[remoto].replace(/\.git$/, '')}`]);
    }
    return { ...respuesta, lineas: [...traido.lineas, ...respuesta.lineas] };
  },

  push(git, args) {
    let fijar = false;
    let forzar = null;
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
    const remoto = nombres[0] ?? git.seguimiento[actual]?.remoto ?? 'origin';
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
    const lineas = [];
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
        copiarCommits(git, git.github, git.etiquetas[local].id);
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
      nueva ||= respuesta.nueva && destino !== repo.principal;
      if (fijar) git.seguimiento[local] = { remoto, rama: destino };
      lineas.push(...respuesta.lineas);
      if (fijar) lineas.push(`rama '${local}' configurada para rastrear '${remoto}/${destino}'.`);
    }
    if (!lineas.some((l) => l.startsWith(' '))) return bien(['Everything up-to-date', ...lineas], 'GitHub ya tiene todo lo que hay en esta rama.');
    return bien([`To ${url}`, ...lineas], nueva ? 'La rama ya está en GitHub. Desde allí puedes abrir un pull request.' : '');
  },
});

function enviarRama(git, repo, { remoto, local, destino, id, forzar, url }) {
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
  copiarCommits(git, git.github, id);
  if (!Object.keys(repo.ramas).length) repo.principal = destino;
  recibirEnGithub(repo, destino, id);
  git.remotas[nombre] = id;
  const ruta = `${local} -> ${destino}`;
  if (!anterior) return { ...bien([` * [new branch]      ${ruta}`]), nueva: true };
  return bien([avanza ? `   ${anterior.slice(0, 7)}..${id.slice(0, 7)}  ${ruta}` : ` + ${anterior.slice(0, 7)}...${id.slice(0, 7)} ${ruta} (forced update)`]);
}
