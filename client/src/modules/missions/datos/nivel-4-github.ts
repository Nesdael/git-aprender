// Nivel 4: remotos y GitHub.

import { commitEnGithub, comprobaciones, crearFork, crearIssue, crearPR, crearRepo, esAncestro, fusionarPR, type Git, historia, ramaDeOrigen, repoDeUrl, revisarPR, tiene, urlDe, USUARIO } from '../../git-engine';
import type { Mision } from '../tipos';
import { archivosEn, archivosGithub, enGithub, EQUIPO, HORARIOS, mainAlDia, MIO, otrasRamas, sembrarRepo, usado, veraDijo } from './ayudas';

export const NIVEL_4: Mision[] = [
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
        hacer: (git) => crearIssue(enGithub(git, EQUIPO), { titulo: 'Falta el horario de los domingos' }),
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
      crearIssue(repo, { titulo: 'Falta el horario de los domingos', texto: 'Los pasajeros no saben cada cuánto pasa.', autor: 'vera' });
    },
    comandos: [
      `git clone ${urlDe(EQUIPO)}`, 'git switch -c domingos', 'echo "Domingos: cada 12 minutos" >> horarios.txt',
      'git commit -am "Agrega el horario de los domingos"', 'git push -u origin domingos',
    ],
    companero(git) {
      const pr = enGithub(git, EQUIPO).prs.find((p) => p.estado === 'abierto');
      if (!pr) return '';
      const listo = /festivo/i.test(git.github!.commits[ramaDeOrigen(git, pr) ?? '']?.archivos['horarios.txt'] ?? '');
      if (!listo && !pr.revisiones.some((r) => r.autor === 'vera')) {
        revisarPR(git, pr, { tipo: 'cambios', texto: '¡Buen trabajo! Faltan los festivos: agrega una línea que los mencione.', autor: 'vera' });
        return 'Revisé tu pull request y te pedí un cambio. Mira mi comentario en GitHub.';
      }
      if (listo && !veraDijo(pr, 'aprobado')) {
        revisarPR(git, pr, { tipo: 'aprobado', texto: 'Perfecto, ahora sí. ¡Gracias!', autor: 'vera' });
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
        hacer: (git) => revisarPR(git, enGithub(git, EQUIPO).prs[0], { tipo: 'cambios', texto: 'El abono son 18 monedas, no 180.' }),
        cumplido: (git) => enGithub(git, EQUIPO).prs[0].revisiones.some((r) => r.tipo === 'cambios'),
      },
      {
        texto: 'Revisa la corrección y aprueba',
        idea: 'El pull request se actualizó con un commit nuevo. Comprueba que ahora esté bien y pulsa «Aprobar».',
        pista: 'El botón está junto a «Pedir cambios».',
        solucion: 'Abre el pull request #1 y pulsa «Aprobar».',
        hacer: (git) => revisarPR(git, enGithub(git, EQUIPO).prs[0], { tipo: 'aprobado', texto: 'Perfecto.' }),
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
  }
];

const abonoMal = (git: Git, rama: string) => /180/.test(archivosGithub(git, EQUIPO, rama)['tarifas.txt'] ?? '');
