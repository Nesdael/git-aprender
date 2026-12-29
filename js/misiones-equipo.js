// Misiones de los niveles 4, 5 y 6. Se escriben igual que las de misiones.js, con algunos extras:
//   github      prepara el GitHub simulado antes de los comandos
//   despues     cambia algo después de los comandos (por ejemplo, Vera sube un commit)
//   companero   se llama tras cada acción: Vera responde. Devuelve lo que dice, o nada
//   hacer       para objetivos que se hacen en la página de GitHub: la acción equivalente,
//               que usa pruebas.js. Ahí "solucion" es una explicación, no un comando

const EQUIPO = 'villarama/metro';
const MIO = `${USUARIO}/metro`;
const enGithub = (git, nombre) => git.github.repos[nombre];
const archivosGithub = (git, nombre, rama = 'main') => git.github.commits[enGithub(git, nombre)?.ramas[rama]]?.archivos ?? {};
const otrasRamas = (ramas) => Object.keys(ramas).filter((r) => r !== 'main');
const mainAlDia = (git, nombre) => git.ramas.main !== undefined && git.ramas.main === enGithub(git, nombre).ramas.main;
const cierraIssue = (pr) => CIERRA_ISSUE.test(`${pr.titulo} ${pr.texto}`);
const veraDijo = (pr, tipo) => pr.revisiones.filter((r) => r.autor === 'vera').pop()?.tipo === tipo;
const ES_CONVENCIONAL = /^(feat|fix|docs|style|refactor|test|chore|perf|build|ci|revert)(\([^)]+\))?!?: \S/;

// Un repositorio de GitHub con dos commits.
function sembrarRepo(git, nombre, opciones) {
  const repo = crearRepo(git, nombre, opciones);
  commitEnGithub(git, repo, 'main', { mensaje: 'Agrega los horarios', cambios: { 'horarios.txt': HORARIOS } });
  commitEnGithub(git, repo, 'main', { mensaje: 'Agrega las tarifas', cambios: { 'tarifas.txt': '1 viaje: 2 monedas\n' } });
  return repo;
}

// Una rama se integró con un commit de fusión propio.
const integrada = (git, rama, archivo) => tiene(archivosEn(git, rama), archivo) &&
  git.commits[git.ramas[rama]].padres.length === 2;
const etiquetaEnMain = (git, nombre) => tiene(git.etiquetas, nombre) && esAncestro(git, git.etiquetas[nombre].id, git.ramas.main) &&
  git.commits[git.etiquetas[nombre].id].padres.length === 2;

MISIONES.push(
  // ---------- Nivel 4: remotos y GitHub ----------
  {
    id: 'a-la-nube',
    nivel: 4,
    titulo: 'A la nube',
    historia: 'Si tu computador se cae a las vías, adiós proyecto. Ya tienes un repositorio vacío en GitHub: conéctalo con el tuyo y súbelo. ' +
      'Míralo en la pestaña GitHub.',
    archivos: { 'horarios.txt': HORARIOS },
    github: (git) => crearRepo(git, MIO),
    comandos: ['git init', 'git add .', 'git commit -m "Agrega los horarios"'],
    objetivos: [
      {
        texto: 'Conecta tu repositorio con GitHub',
        idea: 'Un remoto es un apodo para una dirección. `git remote add origin direccion` la guarda con el nombre `origin`, que es el habitual.',
        pista: 'La dirección está en la pestaña GitHub: termina en `metro.git`.',
        solucion: `git remote add origin ${urlDe(MIO)}`,
        cumplido: (git) => repoDeUrl(git, git.remotos.origin ?? '')?.nombre === MIO,
      },
      {
        texto: 'Sube la rama main',
        idea: '`git push` envía tus commits. La primera vez se usa `-u origin main`, para que Git recuerde a dónde va esta rama.',
        pista: 'Es `git push -u`, el remoto y la rama.',
        solucion: 'git push -u origin main',
        cumplido: (git) => Boolean(enGithub(git, MIO).ramas.main && git.seguimiento.main),
      },
      {
        texto: 'Haz otro commit y súbelo',
        idea: 'Cambia `horarios.txt`, haz el commit y escribe solo `git push`. Mira en el dibujo cómo `origin/main` te alcanza.',
        pista: 'Con `git commit -am "mensaje"` preparas y guardas a la vez los archivos que Git ya conoce.',
        solucion: 'echo "Domingos: cada 12 minutos" >> horarios.txt && git commit -am "Agrega los domingos" && git push',
        cumplido: (git) => historia(git).length > 1 && mainAlDia(git, MIO),
      },
    ],
    aviso: (git) => (git.remotos.origin && !repoDeUrl(git, git.remotos.origin)
      ? 'La dirección de `origin` no existe en GitHub. Corrígela con `git remote set-url origin direccion`.' : ''),
    final: 'Un commit vive solo en tu computador hasta que haces `git push`. El letrero gris `origin/main` recuerda lo último que sabes de GitHub.',
  },

  {
    id: 'clonar',
    nivel: 4,
    titulo: 'Un equipo nuevo',
    historia: 'Entras al equipo principal del metro. El proyecto ya existe en GitHub y necesitas una copia completa en tu computador.',
    archivos: {},
    github: (git) => {
      const repo = sembrarRepo(git, EQUIPO);
      repo.ramas['linea-2'] = repo.ramas.main;
      commitEnGithub(git, repo, 'linea-2', { mensaje: 'Dibuja la linea 2', cambios: { 'linea2.txt': 'Puerto - Centro - Estadio\n' } });
    },
    comandos: [],
    objetivos: [
      {
        texto: 'Clona el proyecto',
        idea: '`git clone direccion` descarga los archivos y toda la historia, y deja `origin` configurado. No hace falta `git init`.',
        pista: 'En la pestaña GitHub, el botón «Clonar» escribe el comando por ti.',
        solucion: `git clone ${urlDe(EQUIPO)}`,
        cumplido: (git) => git.iniciado && repoDeUrl(git, git.remotos.origin ?? '')?.nombre === EQUIPO,
      },
      {
        texto: 'Mira también las ramas de GitHub',
        idea: '`git branch` solo muestra las tuyas. Con `-a` («all») ves además las remotas, que empiezan por `origin/`.',
        pista: 'Es `git branch` con la opción `-a`.',
        solucion: 'git branch -a',
        cumplido: (git) => git.registro.some((r) => /^branch (-a|-r)/.test(r)),
      },
      {
        texto: 'Trabaja en la rama linea-2',
        idea: 'Si cambias a una rama que solo existe en GitHub, Git crea la tuya y las deja conectadas.',
        pista: 'Usa `git switch` con el nombre corto, sin `origin/`.',
        solucion: 'git switch linea-2',
        cumplido: (git) => git.HEAD.rama === 'linea-2' && tiene(git.seguimiento, 'linea-2'),
      },
    ],
    final: 'Cada persona del equipo tiene una copia completa del historial. Por eso puedes hacer commits, ramas y consultas sin internet.',
  },

  {
    id: 'novedades',
    nivel: 4,
    titulo: 'Novedades de la noche',
    historia: 'Mientras dormías, Vera subió un aviso a GitHub. Tu computador todavía no lo sabe.',
    archivos: {},
    github: (git) => sembrarRepo(git, EQUIPO),
    comandos: [`git clone ${urlDe(EQUIPO)}`],
    despues: (git) => commitEnGithub(git, enGithub(git, EQUIPO), 'main', { mensaje: 'Avisa de las obras', cambios: { 'avisos.txt': 'Obras en la estacion Sur\n' } }),
    objetivos: [
      {
        texto: 'Descarga las novedades sin tocar tu rama',
        idea: '`git fetch` trae los commits nuevos y mueve `origin/main`. Tu rama y tus archivos se quedan igual.',
        pista: 'Son dos palabras. «Fetch» significa «ir a buscar».',
        solucion: 'git fetch',
        cumplido: (git) => tiene(git.commits, enGithub(git, EQUIPO).ramas.main),
      },
      {
        texto: 'Mira qué hay de nuevo antes de unirlo',
        idea: '`git log main..origin/main` muestra los commits que están en GitHub y no en tu rama. Con `git diff` verías los cambios.',
        pista: 'Los dos puntos van entre las dos ramas: primero la tuya.',
        solucion: 'git log --oneline main..origin/main',
        cumplido: (git) => git.registro.some((r) => /^(log|diff|show).*origin\/main/.test(r)),
      },
      {
        texto: 'Actualiza tu rama',
        idea: '`git pull` hace un `fetch` y después une los cambios a tu rama. Es lo primero que conviene hacer cada mañana.',
        pista: 'Son dos palabras. «Pull» es lo contrario de «push».',
        solucion: 'git pull',
        cumplido: (git) => mainAlDia(git, EQUIPO),
      },
    ],
    final: '`fetch` mira y `pull` une. Si dudas de lo que va a llegar, usa primero `fetch`.',
  },

  {
    id: 'push-rechazado',
    nivel: 4,
    titulo: 'Push rechazado',
    historia: 'Terminaste las tarifas y quieres subirlas. Pero Vera acaba de subir algo a la misma rama. Le pasa a todo el mundo.',
    archivos: {},
    github: (git) => sembrarRepo(git, EQUIPO),
    comandos: [`git clone ${urlDe(EQUIPO)}`, 'echo "10 viajes: 18 monedas" >> tarifas.txt', 'git commit -am "Agrega el abono de 10 viajes"'],
    despues: (git) => commitEnGithub(git, enGithub(git, EQUIPO), 'main', { mensaje: 'Avisa de las obras', cambios: { 'avisos.txt': 'Obras en la estacion Sur\n' } }),
    objetivos: [
      {
        texto: 'Intenta subir tu commit',
        idea: 'Haz `git push` y lee el mensaje con calma. Git se negará, para no borrar el trabajo de Vera.',
        pista: 'El comando de siempre para subir.',
        solucion: 'git push',
        cumplido: (git) => usado(git, 'push-rechazado'),
      },
      {
        texto: 'Trae lo de Vera y coloca lo tuyo después',
        idea: '`git pull --rebase` descarga los commits nuevos y pone el tuyo a continuación, en línea recta.',
        pista: 'Es `git pull` con la opción del comando que endereza la vía.',
        solucion: 'git pull --rebase',
        cumplido: (git) => tiene(git.commits, enGithub(git, EQUIPO).ramas.main) && esAncestro(git, enGithub(git, EQUIPO).ramas.main, git.ramas.main) &&
          tiene(archivosEn(git, 'main'), 'avisos.txt'),
      },
      {
        texto: 'Vuelve a subirlo',
        idea: 'Ahora tu rama tiene todo lo de GitHub y un commit más, así que el push será aceptado.',
        pista: 'Repite el primer comando.',
        solucion: 'git push',
        cumplido: (git) => mainAlDia(git, EQUIPO) && tiene(archivosGithub(git, EQUIPO), 'avisos.txt') && (archivosGithub(git, EQUIPO)['tarifas.txt'] ?? '').includes('10 viajes'),
      },
    ],
    aviso: (git) => (tiene(archivosGithub(git, EQUIPO), 'avisos.txt') ? ''
      : 'Forzaste el push y borraste el commit de Vera en GitHub. Pulsa «Reiniciar misión» y usa `git pull --rebase`.'),
    final: 'Ante un rechazo, nunca respondas con `--force` en una rama compartida: borrarías el trabajo de otra persona.',
  },

  {
    id: 'del-issue-a-la-rama',
    nivel: 4,
    titulo: 'Del problema a la rama',
    historia: 'Los pasajeros se quejan: no saben cada cuánto pasa el metro los domingos. En este equipo, todo cambio empieza por un issue.',
    archivos: {},
    github: (git) => sembrarRepo(git, EQUIPO),
    comandos: [`git clone ${urlDe(EQUIPO)}`],
    objetivos: [
      {
        texto: 'Abre un issue en GitHub',
        idea: 'Un issue describe un fallo, una idea o una tarea. Así el equipo sabe qué pasa y quién se ocupa.',
        pista: 'Pestaña GitHub → Issues → Nuevo issue.',
        solucion: 'En la pestaña GitHub entra en Issues, pulsa «Nuevo issue», escribe un título como «Falta el horario de los domingos» y créalo.',
        hacer: (git) => crearIssue(git, enGithub(git, EQUIPO), { titulo: 'Falta el horario de los domingos' }),
        cumplido: (git) => enGithub(git, EQUIPO).issues.length > 0,
      },
      {
        texto: 'Crea una rama para resolverlo',
        idea: 'En equipo no se trabaja directamente en `main`. Crea una rama con un nombre que diga qué haces, como `domingos`.',
        pista: '`git switch -c nombre` la crea y te lleva a ella.',
        solucion: 'git switch -c domingos',
        permanente: true,
        cumplido: (git) => Boolean(git.HEAD.rama) && git.HEAD.rama !== 'main',
      },
      {
        texto: 'Añade el horario, haz el commit y sube la rama',
        idea: 'Cambia `horarios.txt`, guárdalo y publica la rama. Como es nueva, el primer push lleva `-u origin` y su nombre.',
        pista: 'Tres pasos: editar, `git commit -am "mensaje"` y `git push -u origin domingos`.',
        solucion: 'echo "Domingos: cada 12 minutos" >> horarios.txt && git commit -am "Agrega el horario de los domingos" && git push -u origin HEAD',
        cumplido: (git) => otrasRamas(enGithub(git, EQUIPO).ramas).some((r) => archivosGithub(git, EQUIPO, r)['horarios.txt'] !== HORARIOS),
      },
    ],
    aviso: (git) => (archivosGithub(git, EQUIPO)['horarios.txt'] !== HORARIOS
      ? 'Subiste el cambio directamente a `main`, sin revisión. Pulsa «Reiniciar misión» y hazlo en una rama.' : ''),
    final: 'Tu rama está en GitHub y `main` sigue intacta. Falta pedir que tus cambios entren: eso es un pull request.',
  },

  {
    id: 'pull-request',
    nivel: 4,
    titulo: 'Pull request',
    historia: 'Tu rama `domingos` ya está en GitHub y resuelve el issue #1. Pide que entre en `main`. Vera la revisará antes.',
    archivos: {},
    github: (git) => {
      const repo = sembrarRepo(git, EQUIPO);
      repo.proteccion.main = { pr: true, aprobacion: true };
      crearIssue(git, repo, { titulo: 'Falta el horario de los domingos', texto: 'Los pasajeros no saben cada cuánto pasa.', autor: 'vera' });
    },
    comandos: [
      `git clone ${urlDe(EQUIPO)}`, 'git switch -c domingos', 'echo "Domingos: cada 12 minutos" >> horarios.txt',
      'git commit -am "Agrega el horario de los domingos"', 'git push -u origin domingos',
    ],
    companero(git) {
      const pr = enGithub(git, EQUIPO).prs.find((p) => p.estado === 'abierto');
      if (!pr) return '';
      const listo = /festivo/i.test(git.github.commits[ramaDeOrigen(git, pr)]?.archivos['horarios.txt'] ?? '');
      if (!listo && !pr.revisiones.some((r) => r.autor === 'vera')) {
        revisarPR(git, enGithub(git, EQUIPO), pr, { tipo: 'cambios', texto: '¡Buen trabajo! Faltan los festivos: agrega una línea que los mencione.', autor: 'vera' });
        return 'Revisé tu pull request y te pedí un cambio. Mira mi comentario en GitHub.';
      }
      if (listo && !veraDijo(pr, 'aprobado')) {
        revisarPR(git, enGithub(git, EQUIPO), pr, { tipo: 'aprobado', texto: 'Perfecto, ahora sí. ¡Gracias!', autor: 'vera' });
        return 'Aprobado. Ya puedes fusionarlo.';
      }
      return '';
    },
    objetivos: [
      {
        texto: 'Abre un pull request de domingos hacia main',
        idea: 'Explica qué cambia y por qué. Si escribes `Closes #1` en la descripción, el issue se cerrará solo al fusionar. La palabra va en inglés.',
        pista: 'Pestaña GitHub → Pull requests → Nuevo pull request. La base es `main` y compare es `domingos`.',
        solucion: 'En Pull requests, pulsa «Nuevo pull request», deja main como base y domingos como compare, escribe `Closes #1` en la descripción y créalo.',
        hacer: (git) => crearPR(git, enGithub(git, EQUIPO), { titulo: 'Agrega el horario de los domingos', texto: 'Closes #1', desde: { repo: EQUIPO, rama: 'domingos' } }),
        cumplido: (git) => enGithub(git, EQUIPO).prs.length > 0,
      },
      {
        texto: 'Haz el cambio que pide Vera',
        idea: 'No hace falta otro pull request: añade a `horarios.txt` una línea con los festivos, haz un commit en la misma rama y súbelo.',
        pista: 'La línea debe contener la palabra «Festivos». Después, commit y `git push`.',
        solucion: 'echo "Festivos: cada 15 minutos" >> horarios.txt && git commit -am "Agrega los festivos" && git push',
        cumplido: (git) => enGithub(git, EQUIPO).prs.some((p) => veraDijo(p, 'aprobado')),
      },
      {
        texto: 'Fusiona el pull request',
        idea: 'Con la aprobación, el botón se activa. Hay tres formas de fusionar; la más común deja un commit de fusión.',
        pista: 'Abre el pull request y baja hasta el final.',
        solucion: 'Abre el pull request en GitHub y pulsa «Fusionar pull request».',
        hacer: (git) => fusionarPR(git, enGithub(git, EQUIPO), enGithub(git, EQUIPO).prs[0]),
        cumplido: (git) => enGithub(git, EQUIPO).prs.some((p) => p.estado === 'fusionado'),
      },
      {
        texto: 'Actualiza tu main',
        idea: 'La fusión ocurrió en GitHub, no en tu computador. Vuelve a `main` y trae los cambios.',
        pista: 'Dos comandos: cambiar de rama y descargar.',
        solucion: 'git switch main && git pull',
        permanente: true,
        cumplido: (git) => git.HEAD.rama === 'main' && mainAlDia(git, EQUIPO),
      },
    ],
    final: 'Este ciclo de issue, rama, pull request, revisión y fusión se llama GitHub Flow. Es como trabajan muchísimos equipos.',
  },

  {
    id: 'revisar',
    nivel: 4,
    titulo: 'Ahora revisas tú',
    historia: 'Vera abrió un pull request con el abono de 10 viajes, que cuesta 18 monedas. Te pide que lo revises. Lee los cambios con atención.',
    archivos: {},
    github: (git) => {
      const repo = sembrarRepo(git, EQUIPO);
      repo.ramas.abono = repo.ramas.main;
      commitEnGithub(git, repo, 'abono', { mensaje: 'Agrega el abono de 10 viajes', cambios: { 'tarifas.txt': '1 viaje: 2 monedas\n10 viajes: 180 monedas\n' } });
      crearPR(git, repo, { titulo: 'Agrega el abono de 10 viajes', texto: 'El abono cuesta 18 monedas.', desde: { repo: EQUIPO, rama: 'abono' }, autor: 'vera' });
    },
    comandos: [`git clone ${urlDe(EQUIPO)}`],
    companero(git) {
      const repo = enGithub(git, EQUIPO);
      const pr = repo.prs[0];
      if (pr.estado !== 'abierto' || !pr.revisiones.some((r) => r.tipo === 'cambios') || !abonoMal(git, 'abono')) return '';
      commitEnGithub(git, repo, 'abono', { mensaje: 'Corrige el precio del abono', cambios: { 'tarifas.txt': '1 viaje: 2 monedas\n10 viajes: 18 monedas\n' } });
      return '¡Uy, un cero de más! Ya lo corregí y lo subí a la misma rama. ¿Lo miras otra vez?';
    },
    objetivos: [
      {
        texto: 'Encuentra el fallo y pide cambios',
        idea: 'Abre el pull request y compara los archivos cambiados con lo que promete. Escribe qué está mal y pulsa «Pedir cambios».',
        pista: 'Mira el precio de los 10 viajes.',
        solucion: 'En el pull request #1, escribe «El abono son 18 monedas, no 180» y pulsa «Pedir cambios».',
        hacer: (git) => revisarPR(git, enGithub(git, EQUIPO), enGithub(git, EQUIPO).prs[0], { tipo: 'cambios', texto: 'El abono son 18 monedas, no 180.' }),
        cumplido: (git) => enGithub(git, EQUIPO).prs[0].revisiones.some((r) => r.tipo === 'cambios'),
      },
      {
        texto: 'Revisa la corrección y aprueba',
        idea: 'El pull request se actualizó con un commit nuevo. Comprueba que ahora esté bien y pulsa «Aprobar».',
        pista: 'El botón está junto a «Pedir cambios».',
        solucion: 'Abre el pull request #1 y pulsa «Aprobar».',
        hacer: (git) => revisarPR(git, enGithub(git, EQUIPO), enGithub(git, EQUIPO).prs[0], { tipo: 'aprobado', texto: 'Perfecto.' }),
        cumplido: (git) => !abonoMal(git, 'abono') && enGithub(git, EQUIPO).prs[0].revisiones.filter((r) => r.autor === USUARIO).pop()?.tipo === 'aprobado',
      },
      {
        texto: 'Fusiona el pull request',
        idea: 'Prueba esta vez «Squash»: junta todos los commits de la rama en uno solo, y `main` queda más limpia.',
        pista: 'Está en la lista «Cómo fusionar». Cualquiera de las formas vale.',
        solucion: 'En el pull request #1 elige «Squash» y pulsa «Fusionar pull request».',
        hacer: (git) => fusionarPR(git, enGithub(git, EQUIPO), enGithub(git, EQUIPO).prs[0], 'squash'),
        cumplido: (git) => enGithub(git, EQUIPO).prs[0].estado === 'fusionado' && !abonoMal(git, 'main'),
      },
    ],
    aviso(git) {
      const pr = enGithub(git, EQUIPO).prs[0];
      if (pr.estado === 'fusionado' && abonoMal(git, 'main')) return 'Fusionaste el pull request con el fallo dentro. Pulsa «Reiniciar misión» y compara el precio.';
      if (pr.estado === 'cerrado') return 'Cerraste el pull request sin fusionarlo. Pulsa «Reiniciar misión».';
      if (abonoMal(git, 'abono') && pr.revisiones.some((r) => r.tipo === 'aprobado')) return 'Aprobaste, pero hay un fallo. Vuelve a leer los archivos cambiados: ¿el precio es el que dice la descripción?';
      return '';
    },
    final: 'Una buena revisión habla del código, no de la persona, y explica el porqué. También sirve para decir lo que está bien.',
  },

  {
    id: 'fork',
    nivel: 4,
    titulo: 'Colaborar con desconocidos',
    historia: 'El mapa de la ciudad es un proyecto abierto, pero no eres de su equipo: no puedes escribir en él. Le falta la estación Norte.',
    archivos: {},
    github: (git) => {
      const repo = crearRepo(git, 'ciudad/mapas', { colaborador: false });
      commitEnGithub(git, repo, 'main', { mensaje: 'Publica el mapa', cambios: { 'mapa.txt': 'Estacion Centro\nEstacion Sur\n' }, autor: 'Nico <nico@ciudad.dev>' });
    },
    comandos: [],
    objetivos: [
      {
        texto: 'Haz un fork del proyecto',
        idea: 'Un fork es tu propia copia del repositorio dentro de GitHub. En ella sí puedes escribir.',
        pista: 'El botón «Fork» está en la sección Código.',
        solucion: 'En la pestaña GitHub, sección Código, pulsa «Fork».',
        hacer: (git) => crearFork(git, enGithub(git, 'ciudad/mapas')),
        cumplido: (git) => Boolean(enGithub(git, `${USUARIO}/mapas`)),
      },
      {
        texto: 'Clona tu fork',
        idea: 'Clona tu copia, no el original. Fíjate en la dirección: debe llevar `tu-usuario`.',
        pista: 'El botón «Clonar» de tu fork escribe el comando por ti.',
        solucion: `git clone ${urlDe(`${USUARIO}/mapas`)}`,
        cumplido: (git) => repoDeUrl(git, git.remotos.origin ?? '')?.nombre === `${USUARIO}/mapas`,
      },
      {
        texto: 'Añade la estación Norte en una rama y súbela',
        idea: 'Lo mismo que en tu equipo: rama nueva, cambio en `mapa.txt`, commit y push. Irá a tu fork.',
        pista: '`git switch -c nombre`, editar, `git commit -am "mensaje"` y `git push -u origin nombre`.',
        solucion: 'git switch -c estacion-norte && echo "Estacion Norte" >> mapa.txt && git commit -am "Agrega la estacion Norte" && git push -u origin estacion-norte',
        cumplido: (git) => otrasRamas(enGithub(git, `${USUARIO}/mapas`)?.ramas ?? {}).some((r) => /norte/i.test(archivosGithub(git, `${USUARIO}/mapas`, r)['mapa.txt'] ?? '')),
      },
      {
        texto: 'Propón tu cambio al proyecto original',
        idea: 'Abre un pull request desde tu fork. GitHub lo dirige al proyecto original, y su equipo decidirá.',
        pista: 'Pull requests → Nuevo pull request. En compare elige la rama que empieza por `tu-usuario:`.',
        solucion: 'En tu fork, entra en Pull requests, pulsa «Nuevo pull request», elige tu rama en compare y créalo.',
        hacer: (git) => crearPR(git, enGithub(git, 'ciudad/mapas'), { titulo: 'Agrega la estacion Norte', desde: { repo: `${USUARIO}/mapas`, rama: 'estacion-norte' } }),
        cumplido: (git) => enGithub(git, 'ciudad/mapas').prs.length > 0,
      },
    ],
    aviso: (git) => (repoDeUrl(git, git.remotos.origin ?? '')?.nombre === 'ciudad/mapas'
      ? 'Clonaste el original, donde no puedes escribir. Apunta a tu fork: `git remote set-url origin direccion-de-tu-fork`.' : ''),
    final: 'Así se colabora en el software libre. Para traer novedades del original se suele añadir un segundo remoto, llamado `upstream`.',
  },

  {
    id: 'main-protegida',
    nivel: 4,
    titulo: 'Puertas de andén',
    historia: 'Ayer alguien subió un error directo a `main` y el metro paró dos horas. Tú administras el repositorio: pon una barrera para que no se repita.',
    archivos: {},
    github: (git) => sembrarRepo(git, MIO),
    comandos: [`git clone ${urlDe(MIO)}`, 'echo "Obras en la estacion Sur" > avisos.txt', 'git add .', 'git commit -m "Avisa de las obras"'],
    objetivos: [
      {
        texto: 'Protege la rama main',
        idea: 'Una rama protegida no acepta pushes directos: todo cambio pasa por un pull request, también los tuyos.',
        pista: 'Pestaña GitHub → Ajustes. Marca «Exigir un pull request» y guarda.',
        solucion: 'En Ajustes, marca «Exigir un pull request para cambiar la rama» y pulsa «Guardar reglas».',
        hacer: (git) => { enGithub(git, MIO).proteccion.main = { pr: true }; },
        cumplido: (git) => Boolean(enGithub(git, MIO).proteccion.main?.pr),
      },
      {
        texto: 'Comprueba la barrera',
        idea: 'Ya tienes un commit hecho en `main`. Intenta subirlo y lee qué responde GitHub.',
        pista: 'El comando de siempre para subir.',
        solucion: 'git push',
        permanente: true,
        cumplido: (git) => usado(git, 'push-rechazado'),
      },
      {
        texto: 'Lleva tu commit a otra rama y súbela',
        idea: 'Si creas una rama ahora, tu commit irá con ella. Después súbela con su nombre.',
        pista: '`git switch -c avisos` y luego `git push -u origin avisos`.',
        solucion: 'git switch -c avisos && git push -u origin avisos',
        cumplido: (git) => otrasRamas(enGithub(git, MIO).ramas).some((r) => tiene(archivosGithub(git, MIO, r), 'avisos.txt')),
      },
      {
        texto: 'Abre el pull request',
        idea: 'Ahora el cambio sigue el camino correcto, donde alguien puede verlo antes de que llegue a los pasajeros.',
        pista: 'Pull requests → Nuevo pull request.',
        solucion: 'En Pull requests, pulsa «Nuevo pull request», elige avisos en compare y créalo.',
        hacer: (git) => crearPR(git, enGithub(git, MIO), { titulo: 'Avisa de las obras', desde: { repo: MIO, rama: 'avisos' } }),
        cumplido: (git) => enGithub(git, MIO).prs.length > 0,
      },
    ],
    aviso: (git) => (tiene(archivosGithub(git, MIO), 'avisos.txt') && !enGithub(git, MIO).prs.length
      ? 'El commit entró en `main` antes de protegerla. Pulsa «Reiniciar misión» y empieza por los ajustes.' : ''),
    final: 'Además puedes exigir aprobaciones y que pasen las pruebas automáticas. Esas pruebas son lo siguiente.',
  },

  {
    id: 'robot',
    nivel: 4,
    titulo: 'El robot revisor',
    historia: 'Revisar a mano cansa. GitHub Actions ejecuta tareas solas cada vez que subes algo. Vera te dejó una plantilla que comprueba los horarios.',
    archivos: {},
    github: (git) => {
      const repo = crearRepo(git, MIO);
      commitEnGithub(git, repo, 'main', { mensaje: 'Agrega los horarios', cambios: { 'horarios.txt': HORARIOS.replace('Ultimo tren', 'Utimo tren') } });
    },
    comandos: [`git clone ${urlDe(MIO)}`],
    despues: (git) => {
      git.archivos['plantilla.yml'] = `name: Revisar horarios
on: [push, pull_request]
jobs:
  revisar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: grep -q "Primer tren" horarios.txt
      - run: grep -q "Ultimo tren" horarios.txt
`;
    },
    objetivos: [
      {
        texto: 'Pon la plantilla en su sitio',
        idea: 'GitHub solo busca en la carpeta `.github/workflows`. Créala y mueve allí `plantilla.yml`. Ábrela antes: dice cuándo se ejecuta y qué pasos sigue.',
        pista: '`mkdir -p` crea las carpetas y `mv origen destino` mueve el archivo.',
        solucion: 'mkdir -p .github/workflows && mv plantilla.yml .github/workflows/revisar.yml',
        cumplido: (git) => Object.keys(git.archivos).some((n) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(n)),
      },
      {
        texto: 'Súbela y mira el resultado',
        idea: 'El workflow es un archivo más: commit y push. Después abre Actions en la pestaña GitHub. Verás que algo falla.',
        pista: '`git add .`, un commit y `git push`.',
        solucion: 'git add . && git commit -m "Agrega la revision automatica" && git push',
        cumplido: (git) => comprobaciones(git, enGithub(git, MIO).ramas.main, ['push'], 'main').length > 0,
      },
      {
        texto: 'Corrige lo que encontró el robot',
        idea: 'El paso en rojo dice qué no encontró. Abre `horarios.txt`, busca la errata, corrígela y sube el arreglo.',
        pista: 'A «Utimo» le falta una letra: debe decir «Ultimo tren», sin tilde.',
        solucion: 'echo "Ultimo tren: 23:45" >> horarios.txt && git commit -am "Corrige la errata del ultimo tren" && git push',
        cumplido: (git) => {
          const checks = comprobaciones(git, enGithub(git, MIO).ramas.main, ['push'], 'main');
          return checks.length > 0 && checks.every((c) => c.ok);
        },
      },
    ],
    final: 'En un proyecto real, ahí se ejecutan las pruebas del código. Si las exiges en la rama protegida, nada roto llega a `main`.',
  },

  // ---------- Nivel 5: Gitflow ----------
  {
    id: 'gitflow-feature',
    nivel: 5,
    titulo: 'Dos vías principales',
    historia: 'El metro publica versiones grandes cada pocos meses. Para eso existe Gitflow: `main` tiene solo lo publicado y `develop`, lo que se prepara. ' +
      'Cada novedad va en su rama `feature/`.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: ['git init', 'git add .', 'git commit -m "Publica los horarios"'],
    objetivos: [
      {
        texto: 'Crea la rama develop',
        idea: 'Sale de `main` y vivirá siempre, igual que ella. Aquí se junta el trabajo terminado antes de publicarlo.',
        pista: '`git switch -c` crea una rama y te lleva a ella.',
        solucion: 'git switch -c develop',
        cumplido: (git) => tiene(git.ramas, 'develop'),
      },
      {
        texto: 'Empieza la rama feature/mapa',
        idea: 'Cada novedad nace desde `develop`. La barra del nombre solo sirve para agrupar ramas del mismo tipo.',
        pista: 'El mismo comando, con el nombre `feature/mapa`.',
        solucion: 'git switch -c feature/mapa',
        permanente: true,
        cumplido: (git) => tiene(git.ramas, 'feature/mapa'),
      },
      {
        texto: 'Crea mapa.txt y guárdalo en un commit',
        idea: 'Trabaja con calma: ni `develop` ni `main` se enteran.',
        pista: 'Crear el archivo, `git add` y `git commit`.',
        solucion: 'echo "Norte - Centro - Sur" > mapa.txt && git add . && git commit -m "Dibuja el mapa"',
        permanente: true,
        cumplido: (git) => tiene(archivosEn(git, 'feature/mapa'), 'mapa.txt'),
      },
      {
        texto: 'Intégrala en develop y borra la rama',
        idea: 'Gitflow usa `git merge --no-ff`: crea siempre un commit de fusión, para que se vea dónde empezó y acabó cada novedad.',
        pista: 'Tres pasos: ir a `develop`, fusionar con `--no-ff` y borrar la rama con `-d`.',
        solucion: 'git switch develop && git merge --no-ff feature/mapa && git branch -d feature/mapa',
        cumplido: (git) => integrada(git, 'develop', 'mapa.txt') && !tiene(git.ramas, 'feature/mapa') && !tiene(archivosEn(git, 'main'), 'mapa.txt'),
      },
    ],
    aviso(git) {
      if (tiene(archivosEn(git, 'main'), 'mapa.txt')) return 'El mapa llegó a `main` sin pasar por una versión. Pulsa «Reiniciar misión» e intégralo en `develop`.';
      if (tiene(archivosEn(git, 'develop'), 'mapa.txt') && !integrada(git, 'develop', 'mapa.txt')) {
        return 'En `develop` no hay commit de fusión. Pulsa «Reiniciar misión»: trabaja en `feature/mapa` y fusiona con `--no-ff`.';
      }
      return '';
    },
    final: 'La novedad está en `develop`, pero los pasajeros aún no la ven. Para publicarla hace falta una rama `release/`.',
  },

  {
    id: 'gitflow-release',
    nivel: 5,
    titulo: 'Día de estreno',
    historia: 'En `develop` hay suficientes novedades para la versión 1.0. Una rama `release/` permite darle los últimos retoques mientras el resto sigue trabajando.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Publica los horarios"', 'git switch -c develop',
      'echo "Norte - Centro - Sur" > mapa.txt', 'git add .', 'git commit -m "Dibuja el mapa"',
    ],
    objetivos: [
      {
        texto: 'Crea release/1.0 desde develop',
        idea: 'Desde este momento, a esta versión solo entran arreglos y ajustes finales, no novedades.',
        pista: 'Ya estás en `develop`. Crea la rama `release/1.0`.',
        solucion: 'git switch -c release/1.0',
        permanente: true,
        cumplido: (git) => tiene(git.ramas, 'release/1.0') && tiene(archivosEn(git, 'release/1.0'), 'mapa.txt'),
      },
      {
        texto: 'Anota la versión en version.txt',
        idea: 'Un ajuste típico de esta rama es escribir el número de versión. Guárdalo en un commit.',
        pista: '`echo "1.0" > version.txt`, `git add` y `git commit`.',
        solucion: 'echo "1.0" > version.txt && git add . && git commit -m "Prepara la version 1.0"',
        permanente: true,
        cumplido: (git) => tiene(archivosEn(git, 'release/1.0'), 'version.txt'),
      },
      {
        texto: 'Publícala: a main y con la etiqueta v1.0',
        idea: 'Fusiona la release en `main` con `--no-ff` y marca ese commit con una etiqueta. Eso es lo que verán los pasajeros.',
        pista: 'Ve a `main`, fusiona `release/1.0` y crea la etiqueta con `git tag -a v1.0 -m "..."`.',
        solucion: 'git switch main && git merge --no-ff release/1.0 && git tag -a v1.0 -m "Version 1.0"',
        cumplido: (git) => integrada(git, 'main', 'version.txt') && etiquetaEnMain(git, 'v1.0'),
      },
      {
        texto: 'Devuelve los retoques a develop y borra la rama',
        idea: 'Este paso se olvida mucho. Si no lo haces, los ajustes de la release se perderán en la próxima versión.',
        pista: 'Lo mismo que antes, pero en `develop`, y al final `git branch -d`.',
        solucion: 'git switch develop && git merge --no-ff release/1.0 && git branch -d release/1.0',
        cumplido: (git) => tiene(archivosEn(git, 'develop'), 'version.txt') && !tiene(git.ramas, 'release/1.0'),
      },
    ],
    aviso(git) {
      if (tiene(archivosEn(git, 'main'), 'version.txt') && !integrada(git, 'main', 'version.txt')) return 'En `main` no quedó un commit de fusión. Pulsa «Reiniciar misión» y fusiona con `--no-ff`.';
      if (tiene(git.etiquetas, 'v1.0') && !etiquetaEnMain(git, 'v1.0')) return 'La etiqueta no está en el commit de fusión de `main`. Bórrala con `git tag -d v1.0` y créala estando en `main`.';
      return '';
    },
    final: 'Una release se fusiona dos veces: en `main`, para publicar, y en `develop`, para no perder nada.',
  },

  {
    id: 'gitflow-hotfix',
    nivel: 5,
    titulo: 'Avería en hora punta',
    historia: 'La versión 1.0 dice que el último tren sale a las 32:45. Hay que arreglarlo ya, pero `develop` tiene novedades a medias que no se pueden publicar.',
    archivos: { 'horarios.txt': 'Ultimo tren: 32:45\n' },
    comandos: [
      'git init', 'git add .', 'git commit -m "Publica los horarios"', 'git tag -a v1.0 -m "Version 1.0"', 'git switch -c develop',
      'echo "Musica: a medias" > musica.txt', 'git add .', 'git commit -m "Empieza la musica en los trenes"',
    ],
    objetivos: [
      {
        texto: 'Crea hotfix/1.0.1 desde main',
        idea: 'Un hotfix es un arreglo urgente. Es la única rama de trabajo que sale de `main`, para no arrastrar lo que está a medias.',
        pista: 'Ve primero a `main`, o escribe la rama de origen al final: `git switch -c nueva origen`.',
        solucion: 'git switch -c hotfix/1.0.1 main',
        permanente: true,
        cumplido: (git) => tiene(git.ramas, 'hotfix/1.0.1') && !tiene(archivosEn(git, 'hotfix/1.0.1'), 'musica.txt'),
      },
      {
        texto: 'Corrige la hora y haz el commit',
        idea: 'El último tren sale a las 23:45. Haz solo ese cambio: en una urgencia, cuanto menos se toque, mejor.',
        pista: 'Abre `horarios.txt`, corrígelo y haz `git commit -am "mensaje"`.',
        solucion: 'echo "Ultimo tren: 23:45" > horarios.txt && git commit -am "Corrige la hora del ultimo tren"',
        permanente: true,
        cumplido: (git) => (archivosEn(git, 'hotfix/1.0.1')['horarios.txt'] ?? '').includes('23:45'),
      },
      {
        texto: 'Publícalo en main con la etiqueta v1.0.1',
        idea: 'Igual que una release: fusión con `--no-ff` y etiqueta. El último número sube cuando solo hay arreglos.',
        pista: 'Ve a `main`, fusiona y etiqueta.',
        solucion: 'git switch main && git merge --no-ff hotfix/1.0.1 && git tag -a v1.0.1 -m "Corrige la hora"',
        cumplido: (git) => etiquetaEnMain(git, 'v1.0.1') && (archivosEn(git, 'main')['horarios.txt'] ?? '').includes('23:45'),
      },
      {
        texto: 'Llévalo también a develop y borra la rama',
        idea: 'Si no, el fallo volvería a aparecer en la próxima versión.',
        pista: 'Ve a `develop`, fusiona el hotfix y bórralo.',
        solucion: 'git switch develop && git merge --no-ff hotfix/1.0.1 && git branch -d hotfix/1.0.1',
        cumplido: (git) => (archivosEn(git, 'develop')['horarios.txt'] ?? '').includes('23:45') && !tiene(git.ramas, 'hotfix/1.0.1'),
      },
    ],
    aviso(git) {
      if (tiene(archivosEn(git, 'main'), 'musica.txt')) return 'La música a medias llegó a los pasajeros. Pulsa «Reiniciar misión» y no fusiones `develop` en `main`.';
      if (tiene(archivosEn(git, 'hotfix/1.0.1'), 'musica.txt') && !tiene(git.etiquetas, 'v1.0.1')) return 'El hotfix salió de `develop` y arrastra la música a medias. Vuelve a `main`, borra la rama con `git branch -D hotfix/1.0.1` y créala desde ahí.';
      if (tiene(git.etiquetas, 'v1.0.1') && !etiquetaEnMain(git, 'v1.0.1')) return 'La etiqueta `v1.0.1` no está en un commit de fusión de `main`. Bórrala con `git tag -d v1.0.1` y créala en su sitio.';
      return '';
    },
    final: 'Arreglo publicado sin tocar lo que estaba a medias. Ya conoces las cinco ramas de Gitflow: `main`, `develop`, `feature`, `release` y `hotfix`.',
  },

  {
    id: 'gran-ciclo',
    nivel: 5,
    titulo: 'El ciclo completo',
    historia: 'Llega la versión 2.0 y esta vez diriges tú. Harás el recorrido entero, de la primera idea al arreglo urgente. Integra siempre con `--no-ff`.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: ['git init', 'git add .', 'git commit -m "Publica los horarios"', 'git switch -c develop'],
    objetivos: [
      {
        texto: 'Feature: guarda avisos.txt en feature/avisos',
        idea: 'Las novedades salen de `develop`. Crea la rama, el archivo y el commit.',
        pista: 'Ya estás en `develop`: `git switch -c feature/avisos`, crear el archivo, `git add` y `git commit`.',
        solucion: 'git switch -c feature/avisos && echo "Obras en Sur" > avisos.txt && git add . && git commit -m "Agrega los avisos"',
        permanente: true,
        cumplido: (git) => tiene(archivosEn(git, 'feature/avisos'), 'avisos.txt'),
      },
      {
        texto: 'Intégrala en develop y bórrala',
        idea: 'Una feature terminada vuelve a la rama de la que salió.',
        pista: 'Ve a `develop`, `git merge --no-ff feature/avisos` y `git branch -d feature/avisos`.',
        solucion: 'git switch develop && git merge --no-ff feature/avisos && git branch -d feature/avisos',
        permanente: true,
        cumplido: (git) => integrada(git, 'develop', 'avisos.txt') && !tiene(git.ramas, 'feature/avisos'),
      },
      {
        texto: 'Release: prepara release/2.0 con version.txt',
        idea: 'Sale de `develop`. El archivo debe decir `2.0`.',
        pista: 'Rama `release/2.0`, `echo "2.0" > version.txt` y commit.',
        solucion: 'git switch -c release/2.0 && echo "2.0" > version.txt && git add . && git commit -m "Prepara la version 2.0"',
        permanente: true,
        cumplido: (git) => (archivosEn(git, 'release/2.0')['version.txt'] ?? '').includes('2.0'),
      },
      {
        texto: 'Publica la 2.0 y llévala también a develop',
        idea: 'Dos fusiones: en `main`, con la etiqueta `v2.0`, y en `develop`. Después borra la rama.',
        pista: 'En `main`: fusiona y `git tag -a v2.0 -m "..."`. En `develop`: fusiona y borra `release/2.0`.',
        solucion: 'git switch main && git merge --no-ff release/2.0 && git tag -a v2.0 -m "Version 2.0" && git switch develop && git merge --no-ff release/2.0 && git branch -d release/2.0',
        permanente: true,
        cumplido: (git) => etiquetaEnMain(git, 'v2.0') && tiene(archivosEn(git, 'develop'), 'version.txt') && !tiene(git.ramas, 'release/2.0'),
      },
      {
        texto: 'Hotfix: corrige avisos.txt en hotfix/2.0.1',
        idea: 'El aviso debe decir «Obras en Norte». ¿De qué rama sale un arreglo urgente?',
        pista: 'Sale de `main`: `git switch -c hotfix/2.0.1 main`. Después, corrige y haz el commit.',
        solucion: 'git switch -c hotfix/2.0.1 main && echo "Obras en Norte" > avisos.txt && git commit -am "Corrige la estacion en obras"',
        permanente: true,
        cumplido: (git) => /norte/i.test(archivosEn(git, 'hotfix/2.0.1')['avisos.txt'] ?? ''),
      },
      {
        texto: 'Publica la 2.0.1 y no olvides develop',
        idea: 'Las mismas dos fusiones de antes, con la etiqueta `v2.0.1`, y borra la rama.',
        pista: 'Repite los pasos de la release con `hotfix/2.0.1`.',
        solucion: 'git switch main && git merge --no-ff hotfix/2.0.1 && git tag -a v2.0.1 -m "Corrige los avisos" && git switch develop && git merge --no-ff hotfix/2.0.1 && git branch -d hotfix/2.0.1',
        cumplido: (git) => etiquetaEnMain(git, 'v2.0.1') && /norte/i.test(archivosEn(git, 'main')['avisos.txt'] ?? '') &&
          /norte/i.test(archivosEn(git, 'develop')['avisos.txt'] ?? '') && !tiene(git.ramas, 'hotfix/2.0.1'),
      },
    ],
    aviso(git, logrados) {
      if (!logrados[1] && tiene(archivosEn(git, 'develop'), 'avisos.txt') && !integrada(git, 'develop', 'avisos.txt')) {
        return 'En `develop` falta el commit de fusión. Pulsa «Reiniciar misión» y usa `--no-ff`.';
      }
      if (tiene(archivosEn(git, 'main'), 'avisos.txt') && !tiene(archivosEn(git, 'main'), 'version.txt')) {
        return 'Las novedades llegaron a `main` sin pasar por una release. Pulsa «Reiniciar misión».';
      }
      for (const nombre of ['v2.0', 'v2.0.1']) {
        if (tiene(git.etiquetas, nombre) && !etiquetaEnMain(git, nombre)) return `La etiqueta \`${nombre}\` no está en el commit de fusión de \`main\`. Bórrala con \`git tag -d ${nombre}\` y créala estando en \`main\`.`;
      }
      return '';
    },
    final: 'Hiciste un ciclo completo de Gitflow. ¿Muchos pasos? Sí. Por eso no conviene en todos los proyectos, como verás ahora.',
  },

  {
    id: 'tres-flujos',
    nivel: 5,
    titulo: '¿Hace falta tanto?',
    historia: 'La página web del metro se actualiza varias veces al día. Con Gitflow, cada cambio tardaría una eternidad. Hay caminos más cortos.',
    flujos: true,
    archivos: {},
    github: (git) => sembrarRepo(git, MIO),
    comandos: [`git clone ${urlDe(MIO)}`],
    objetivos: [
      {
        texto: 'Compara los tres flujos',
        idea: 'Abre la comparación y fíjate en cuándo conviene cada uno y cuándo no. Te servirá para el quiz.',
        pista: 'Pulsa el botón «Comparar flujos».',
        solucion: 'Pulsa «Comparar flujos», debajo de los objetivos.',
        hacer: (git) => { git.registro.push('ver-flujos'); },
        cumplido: (git) => usado(git, 'ver-flujos'),
      },
      {
        texto: 'Trunk-based: haz un cambio pequeño en una rama corta',
        idea: 'En trunk-based todos integran en `main` a diario. Crea una rama, cambia una línea de `horarios.txt` y haz un único commit.',
        pista: '`git switch -c nombre`, editar y `git commit -am "mensaje"`.',
        solucion: 'git switch -c domingos && echo "Domingos: cada 12 minutos" >> horarios.txt && git commit -am "Agrega los domingos"',
        permanente: true,
        cumplido: (git) => otrasRamas(git.ramas).some((r) => archivosEn(git, r)['horarios.txt'] !== HORARIOS),
      },
      {
        texto: 'Intégralo hoy mismo, súbelo y borra la rama',
        idea: 'La rama vive horas, no semanas. Así casi no hay conflictos, pero necesitas buenas pruebas automáticas.',
        pista: 'Ve a `main`, fusiona, `git push` y `git branch -d`.',
        solucion: 'git switch main && git merge domingos && git push && git branch -d domingos',
        cumplido: (git) => mainAlDia(git, MIO) && archivosEn(git, 'main')['horarios.txt'] !== HORARIOS && !otrasRamas(git.ramas).length,
      },
    ],
    final: 'No hay un flujo mejor que otro. Si dudas, empieza por GitHub Flow, que es sencillo, y añade pasos solo cuando los necesites.',
  },

  // ---------- Nivel 6: buenas prácticas ----------
  {
    id: 'mensajes-claros',
    nivel: 6,
    titulo: 'Mensajes que se entienden',
    historia: 'El historial del metro está lleno de «cambios» y «asdf». El equipo adopta Conventional Commits: `tipo: descripción`. ' +
      'Tienes tres cambios distintos en la carpeta; van en tres commits.',
    archivos: { 'horarios.txt': 'Ultimo tren: 32:45\n', 'README.md': 'Metro\n' },
    comandos: ['git init', 'git add .', 'git commit -m "chore: crea el proyecto"', 'echo "Norte - Centro - Sur" > mapa.txt',
      'echo "Ultimo tren: 23:45" > horarios.txt', 'echo "Metro de Villa Rama: como empezar" > README.md'],
    objetivos: [
      {
        texto: 'Guarda solo mapa.txt: es una novedad',
        idea: 'Las novedades usan el tipo `feat`. Ejemplo: `feat: agrega el plano de la linea 3`. Un commit, una sola idea.',
        pista: 'Prepara solo `mapa.txt` y empieza el mensaje por `feat: `, con dos puntos y un espacio.',
        solucion: 'git add mapa.txt && git commit -m "feat: agrega el mapa"',
        cumplido: (git) => commitConvencional(git, 'feat', 'mapa.txt'),
      },
      {
        texto: 'Guarda solo horarios.txt: corrige un error',
        idea: 'Los arreglos usan `fix`. Puedes decir qué parte tocas entre paréntesis: `fix(horarios): corrige la hora`.',
        pista: 'Lo mismo, con `fix: ` al principio.',
        solucion: 'git add horarios.txt && git commit -m "fix(horarios): corrige la hora del ultimo tren"',
        cumplido: (git) => commitConvencional(git, 'fix', 'horarios.txt'),
      },
      {
        texto: 'Guarda README.md: es documentación',
        idea: 'La documentación usa `docs`. Otros tipos comunes son `refactor`, `test` y `chore`, para tareas de mantenimiento.',
        pista: 'Empieza el mensaje por `docs: `.',
        solucion: 'git add README.md && git commit -m "docs: explica como empezar"',
        cumplido: (git) => commitConvencional(git, 'docs', 'README.md'),
      },
    ],
    aviso(git) {
      const ultimo = commitActual(git);
      const cambiados = archivosDelCommit(git, ultimo);
      if (historia(git).length > 1 && cambiados.length > 1) return 'Ese commit mezcla varios cambios. Deshazlo con `git reset HEAD~1` y prepáralos de uno en uno.';
      const tipo = { 'mapa.txt': 'feat', 'horarios.txt': 'fix', 'README.md': 'docs' }[cambiados[0]];
      if (historia(git).length > 1 && tipo && !commitConvencional(git, tipo, cambiados[0])) {
        return `Ese mensaje no tiene la forma \`${tipo}: descripción\`. Corrígelo con \`git commit --amend -m "${tipo}: ..."\`.`;
      }
      return '';
    },
    final: 'Con este formato hay herramientas que calculan la versión y escriben la lista de cambios. Un `!`, como en `feat!: ...`, avisa de que algo deja de ser compatible.',
  },

  {
    id: 'rama-equivocada',
    nivel: 6,
    titulo: 'La rama equivocada',
    historia: 'Hiciste el commit del mapa y entonces lo ves: estabas en `main`, no en tu rama. Todavía no lo has subido, así que tiene arreglo fácil.',
    archivos: {},
    github: (git) => sembrarRepo(git, EQUIPO),
    comandos: [`git clone ${urlDe(EQUIPO)}`, 'echo "Norte - Centro - Sur" > mapa.txt', 'git add .', 'git commit -m "feat: agrega el mapa"'],
    objetivos: [
      {
        texto: 'Pon el letrero de una rama nueva, mapa, en tu commit',
        idea: 'Crea la rama aquí mismo, sin moverte a ella. Así el commit queda a salvo.',
        pista: '`git branch nombre` crea la rama donde estás.',
        solucion: 'git branch mapa',
        cumplido: (git) => tiene(archivosEn(git, 'mapa'), 'mapa.txt'),
      },
      {
        texto: 'Devuelve main a como está en GitHub',
        idea: '`origin/main` recuerda dónde estaba. Mueve `main` hasta allí con `git reset --hard`.',
        pista: 'La forma es `git reset --hard destino`, y el destino es `origin/main`.',
        solucion: 'git reset --hard origin/main',
        cumplido: (git) => git.ramas.main === git.remotas['origin/main'] && !tiene(archivosEn(git, 'main'), 'mapa.txt'),
      },
      {
        texto: 'Sigue trabajando en la rama correcta',
        idea: 'Tu commit te espera en `mapa`.',
        pista: 'Cambia de rama.',
        solucion: 'git switch mapa',
        permanente: true,
        cumplido: (git) => git.HEAD.rama === 'mapa' && tiene(git.archivos, 'mapa.txt'),
      },
    ],
    aviso(git) {
      if (tiene(archivosGithub(git, EQUIPO), 'mapa.txt')) return 'Subiste el commit a `main`. Pulsa «Reiniciar misión»: la idea es arreglarlo antes de compartirlo.';
      if (!tiene(archivosEn(git, 'main'), 'mapa.txt') && !tiene(archivosEn(git, 'mapa'), 'mapa.txt')) {
        return 'El commit quedó fuera de todas las ramas. Búscalo con `git reflog` y ponle un letrero: `git branch mapa codigo`.';
      }
      return '';
    },
    final: 'Antes de hacer un commit, mira en qué rama estás: `git status` lo dice en la primera línea.',
  },

  {
    id: 'rama-vieja',
    nivel: 6,
    titulo: 'La rama olvidada',
    historia: 'Tu pull request lleva una semana abierto. Entretanto, Vera cambió la misma tarifa en `main` y GitHub ya no te deja fusionar: hay conflictos.',
    archivos: {},
    github: (git) => sembrarRepo(git, EQUIPO),
    comandos: [`git clone ${urlDe(EQUIPO)}`, 'git switch -c tarifas-nuevas', 'echo "1 viaje: 3 monedas" > tarifas.txt',
      'git commit -am "feat: actualiza la tarifa"', 'git push -u origin tarifas-nuevas'],
    despues: (git) => {
      const repo = enGithub(git, EQUIPO);
      crearPR(git, repo, { titulo: 'Actualiza la tarifa', texto: 'La tarifa nueva es de 3 monedas.', desde: { repo: EQUIPO, rama: 'tarifas-nuevas' } });
      commitEnGithub(git, repo, 'main', { mensaje: 'fix: aclara la moneda', cambios: { 'tarifas.txt': '1 viaje: 2 monedas de plata\n' } });
    },
    objetivos: [
      {
        texto: 'Trae lo nuevo de main a tu rama',
        idea: 'Los conflictos se resuelven en tu computador. Descarga con `git fetch` y fusiona `origin/main` en tu rama, no al revés.',
        pista: '`git fetch` y después `git merge origin/main`.',
        solucion: 'git fetch && git merge origin/main',
        permanente: true,
        cumplido: (git) => Boolean(git.fusion?.conflictos.length) || alDiaConMain(git),
      },
      {
        texto: 'Resuelve el conflicto y termina',
        idea: 'La tarifa correcta combina las dos ideas: 3 monedas de plata. Edita `tarifas.txt`, márcalo con `git add` y haz el commit.',
        pista: 'Abre el archivo, borra las marcas, escribe la línea correcta, `git add tarifas.txt` y `git commit`.',
        solucion: 'echo "1 viaje: 3 monedas de plata" > tarifas.txt && git add tarifas.txt && git commit',
        cumplido: (git) => !git.fusion && alDiaConMain(git) && !tieneMarcas(archivosEn(git, 'tarifas-nuevas')['tarifas.txt'] ?? ''),
      },
      {
        texto: 'Sube la rama actualizada',
        idea: 'El pull request se actualiza solo y GitHub vuelve a comprobar si se puede fusionar.',
        pista: 'El comando de siempre.',
        solucion: 'git push',
        cumplido: (git) => {
          const repo = enGithub(git, EQUIPO);
          return repo.prs[0].estado === 'fusionado' || !estadoPR(git, repo, repo.prs[0]).conflictos.length;
        },
      },
      {
        texto: 'Fusiona el pull request',
        idea: 'Ahora sí, el botón está activo.',
        pista: 'Pestaña GitHub → Pull requests.',
        solucion: 'Abre el pull request #1 en GitHub y pulsa «Fusionar pull request».',
        hacer: (git) => fusionarPR(git, enGithub(git, EQUIPO), enGithub(git, EQUIPO).prs[0]),
        cumplido: (git) => enGithub(git, EQUIPO).prs[0].estado === 'fusionado',
      },
    ],
    aviso: (git) => (tieneMarcas(archivosEn(git, 'tarifas-nuevas')['tarifas.txt'] ?? '')
      ? 'Las marcas `<<<<<<<` quedaron dentro del commit. Límpialas en `tarifas.txt` y haz otro commit.' : ''),
    final: 'Cuanto más vive una rama, más conflictos trae. Haz ramas cortas, pull requests pequeños y actualízalos a menudo.',
  },

  {
    id: 'graduacion',
    nivel: 6,
    titulo: 'Tu primer día de verdad',
    historia: 'Vera se va de vacaciones y te deja el issue #1: agregar la línea 3. Nadie te dirá los comandos. Ya sabes hacerlo.',
    archivos: {},
    github: (git) => {
      const repo = sembrarRepo(git, EQUIPO);
      repo.proteccion.main = { pr: true, aprobacion: true };
      crearIssue(git, repo, { titulo: 'Agregar la linea 3', texto: 'Hace falta un archivo linea3.txt con sus estaciones.', autor: 'vera' });
    },
    comandos: [],
    companero(git) {
      const repo = enGithub(git, EQUIPO);
      const pr = repo.prs.find((p) => p.estado === 'abierto');
      if (!pr) return '';
      const listo = /hospital/i.test(git.github.commits[ramaDeOrigen(git, pr)]?.archivos['linea3.txt'] ?? '');
      if (!listo && !pr.revisiones.some((r) => r.autor === 'vera')) {
        revisarPR(git, repo, pr, { tipo: 'cambios', texto: 'Falta la parada Hospital, que es la más importante.', autor: 'vera' });
        return 'Última revisión antes de mis vacaciones: te dejé un comentario en el pull request.';
      }
      if (listo && !veraDijo(pr, 'aprobado')) {
        revisarPR(git, repo, pr, { tipo: 'aprobado', texto: 'Impecable. El metro queda en buenas manos.', autor: 'vera' });
        return 'Aprobado. ¡Me voy a la playa!';
      }
      return '';
    },
    objetivos: [
      {
        texto: 'Consigue una copia del proyecto',
        idea: 'Está en GitHub, y tu carpeta está vacía.',
        pista: 'Se hace con `git clone` y la dirección del repositorio.',
        solucion: `git clone ${urlDe(EQUIPO)}`,
        cumplido: (git) => git.iniciado && repoDeUrl(git, git.remotos.origin ?? '')?.nombre === EQUIPO,
      },
      {
        texto: 'Sube una rama con linea3.txt',
        idea: 'Usa un mensaje de Conventional Commits. Es una novedad.',
        pista: 'Rama nueva, archivo, `git add`, commit que empiece por `feat: ` y push con `-u origin`.',
        solucion: 'git switch -c linea-3 && echo "Playa - Universidad" > linea3.txt && git add . && git commit -m "feat: agrega la linea 3" && git push -u origin linea-3',
        permanente: true,
        cumplido: (git) => otrasRamas(enGithub(git, EQUIPO).ramas).some((r) => tiene(archivosGithub(git, EQUIPO, r), 'linea3.txt') &&
          ES_CONVENCIONAL.test(git.github.commits[enGithub(git, EQUIPO).ramas[r]].mensaje)),
      },
      {
        texto: 'Abre un pull request que cierre el issue #1',
        idea: 'Hay unas palabras mágicas para la descripción.',
        pista: 'Escribe `Closes #1` en la descripción.',
        solucion: 'En Pull requests, crea uno desde tu rama hacia main con `Closes #1` en la descripción.',
        hacer: (git) => crearPR(git, enGithub(git, EQUIPO), { titulo: 'feat: agrega la linea 3', texto: 'Closes #1', desde: { repo: EQUIPO, rama: 'linea-3' } }),
        cumplido: (git) => enGithub(git, EQUIPO).prs.some((p) => p.estado !== 'cerrado' && cierraIssue(p)),
      },
      {
        texto: 'Atiende la revisión de Vera',
        idea: 'Lee su comentario en el pull request y responde con un commit.',
        pista: 'Añade «Hospital» a `linea3.txt`, haz el commit en la misma rama y súbelo.',
        solucion: 'echo "Hospital" >> linea3.txt && git commit -am "fix: agrega la parada Hospital" && git push',
        cumplido: (git) => enGithub(git, EQUIPO).prs.some((p) => veraDijo(p, 'aprobado')),
      },
      {
        texto: 'Fusiónalo',
        idea: 'Elige tú la forma. Después comprueba que el issue se cerró.',
        pista: 'El botón está al final del pull request.',
        solucion: 'Abre el pull request y pulsa «Fusionar pull request».',
        hacer: (git) => fusionarPR(git, enGithub(git, EQUIPO), enGithub(git, EQUIPO).prs[0], 'squash'),
        cumplido: (git) => enGithub(git, EQUIPO).prs.some((p) => p.estado === 'fusionado'),
      },
      {
        texto: 'Deja tu computador al día y sin ramas viejas',
        idea: 'Tu `main` local debe quedar igual que la de GitHub, y tu rama ya no hace falta.',
        pista: '`git switch main`, `git pull` y `git branch -d` con tu rama.',
        solucion: 'git switch main && git pull && git branch -d linea-3',
        cumplido: (git) => git.iniciado && git.HEAD.rama === 'main' && mainAlDia(git, EQUIPO) && tiene(archivosEn(git, 'main'), 'linea3.txt') && !otrasRamas(git.ramas).length,
      },
    ],
    aviso(git) {
      const [pr] = enGithub(git, EQUIPO).prs;
      if (pr && pr.estado !== 'cerrado' && !cierraIssue(pr)) {
        return 'Tu pull request no menciona el issue. Ábrelo en GitHub, pulsa «Editar descripción» y escribe `Closes #1`.';
      }
      const rama = otrasRamas(git.ramas).find((r) => tiene(archivosEn(git, r), 'linea3.txt'));
      const suyo = rama && Object.values(git.commits).find((c) => archivosDelCommit(git, c).includes('linea3.txt'));
      if (suyo && !enGithub(git, EQUIPO).prs.length && !ES_CONVENCIONAL.test(suyo.mensaje)) {
        return commitActual(git) === suyo
          ? 'El mensaje no sigue Conventional Commits. Corrígelo con `git commit --amend -m "feat: ..."`. Si ya lo subiste, usa después `git push --force-with-lease`: la rama es solo tuya.'
          : '';
      }
      return '';
    },
    final: 'Lo hiciste sin ayuda: ya puedes trabajar en equipo con Git y GitHub. ¡Felicitaciones, Villa Rama es tuya!',
  }
);

const abonoMal = (git, rama) => /180/.test(archivosGithub(git, EQUIPO, rama)['tarifas.txt'] ?? '');

// ¿"tarifas-nuevas" ya contiene lo que hay en la main de GitHub?
function alDiaConMain(git) {
  const repo = enGithub(git, EQUIPO);
  const main = repo.prs[0].final?.base ?? repo.ramas.main;
  return tiene(git.ramas, 'tarifas-nuevas') && esAncestro(git, main, git.ramas['tarifas-nuevas']);
}

// Archivos que cambia un commit respecto a su padre.
function archivosDelCommit(git, commit) {
  const antes = git.commits[commit.padres[0]]?.archivos ?? {};
  return Object.keys({ ...antes, ...commit.archivos }).filter((n) => antes[n] !== commit.archivos[n]);
}

const commitConvencional = (git, tipo, archivo) => historia(git).some((c) =>
  ES_CONVENCIONAL.test(c.mensaje) && c.mensaje.startsWith(tipo) && archivosDelCommit(git, c).join() === archivo);
