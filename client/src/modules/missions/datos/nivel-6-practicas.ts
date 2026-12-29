// Nivel 6: buenas prácticas.

import { type Commit, commitActual, commitEnGithub, crearIssue, crearPR, esAncestro, estadoPR, fusionarPR, type Git, historia, ramaDeOrigen, repoDeUrl, revisarPR, tiene, tieneMarcas, urlDe } from '../../git-engine';
import type { Mision } from '../tipos';
import { archivosEn, archivosGithub, cierraIssue, enGithub, EQUIPO, mainAlDia, otrasRamas, sembrarRepo, veraDijo } from './ayudas';

const ES_CONVENCIONAL = /^(feat|fix|docs|style|refactor|test|chore|perf|build|ci|revert)(\([^)]+\))?!?: \S/;

export const NIVEL_6: Mision[] = [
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
      if (!ultimo) return '';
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
      crearIssue(repo, { titulo: 'Agregar la linea 3', texto: 'Hace falta un archivo linea3.txt con sus estaciones.', autor: 'vera' });
    },
    comandos: [],
    companero(git) {
      const repo = enGithub(git, EQUIPO);
      const pr = repo.prs.find((p) => p.estado === 'abierto');
      if (!pr) return '';
      const listo = /hospital/i.test(git.github!.commits[ramaDeOrigen(git, pr) ?? '']?.archivos['linea3.txt'] ?? '');
      if (!listo && !pr.revisiones.some((r) => r.autor === 'vera')) {
        revisarPR(git, pr, { tipo: 'cambios', texto: 'Falta la parada Hospital, que es la más importante.', autor: 'vera' });
        return 'Última revisión antes de mis vacaciones: te dejé un comentario en el pull request.';
      }
      if (listo && !veraDijo(pr, 'aprobado')) {
        revisarPR(git, pr, { tipo: 'aprobado', texto: 'Impecable. El metro queda en buenas manos.', autor: 'vera' });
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
          ES_CONVENCIONAL.test(git.github!.commits[enGithub(git, EQUIPO).ramas[r]].mensaje)),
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
];

// ¿"tarifas-nuevas" ya contiene lo que hay en la main de GitHub?
function alDiaConMain(git: Git) {
  const repo = enGithub(git, EQUIPO);
  const main = repo.prs[0].final?.base ?? repo.ramas.main;
  return tiene(git.ramas, 'tarifas-nuevas') && esAncestro(git, main, git.ramas['tarifas-nuevas']);
}

// Archivos que cambia un commit respecto a su padre.
function archivosDelCommit(git: Git, commit: Commit) {
  const antes = git.commits[commit.padres[0]]?.archivos ?? {};
  return Object.keys({ ...antes, ...commit.archivos }).filter((n) => antes[n] !== commit.archivos[n]);
}

const commitConvencional = (git: Git, tipo: string, archivo: string) => historia(git).some((c) =>
  ES_CONVENCIONAL.test(c.mensaje) && c.mensaje.startsWith(tipo) && archivosDelCommit(git, c).join() === archivo);
