// Nivel 5: Gitflow.

import { esAncestro, type Git, tiene, urlDe } from '../../git-engine';
import type { Mision } from '../tipos';
import { archivosEn, HORARIOS, mainAlDia, MIO, otrasRamas, sembrarRepo, usado } from './ayudas';

// Una rama se integró con un commit de fusión propio.
const integrada = (git: Git, rama: string, archivo: string) => tiene(archivosEn(git, rama), archivo) &&
  git.commits[git.ramas[rama]].padres.length === 2;
const etiquetaEnMain = (git: Git, nombre: string) => tiene(git.etiquetas, nombre) && esAncestro(git, git.etiquetas[nombre].id, git.ramas.main) &&
  git.commits[git.etiquetas[nombre].id].padres.length === 2;

export const NIVEL_5: Mision[] = [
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
  }
];
