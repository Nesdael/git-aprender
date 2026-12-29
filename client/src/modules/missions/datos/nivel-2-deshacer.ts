// Nivel 2: deshacer.

import { estadoArchivos, hayCambios, historia, tiene } from '../../git-engine';
import type { Mision } from '../tipos';
import { guardado, HORARIOS, mensajeActual, usado } from './ayudas';

export const NIVEL_2: Mision[] = [
  {
    id: 'tachones',
    nivel: 2,
    titulo: 'Tachones',
    historia: 'El gato de la estación caminó sobre tu teclado: estropeó los horarios y, de paso, ' +
      'preparó los chismes para el próximo commit.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"',
      'echo "miauuuuu jjjjjjjj ñññññ" > horarios.txt',
      'echo "El jefe se queda dormido en el tren" > chismes.txt', 'git add chismes.txt',
    ],
    objetivos: [
      {
        texto: 'Mira el desastre',
        idea: 'Antes de deshacer, averigua dónde está cada cambio: ¿en la carpeta o en el staging?',
        pista: 'El comando de siempre para saber cómo está todo.',
        solucion: 'git status',
        cumplido: (git) => usado(git, 'status'),
      },
      {
        texto: 'Recupera horarios.txt',
        idea: '`git restore archivo` descarta los cambios de tu carpeta y trae la versión que Git tiene. Lo descartado no se puede recuperar.',
        pista: 'Escribe `git restore` y el nombre del archivo estropeado.',
        solucion: 'git restore horarios.txt',
        cumplido: (git) => git.archivos['horarios.txt'] === HORARIOS,
      },
      {
        texto: 'Saca los chismes del staging',
        idea: 'Con `--staged`, `git restore` hace lo contrario de `git add`: el archivo sale del staging, pero sigue intacto en tu carpeta.',
        pista: 'La forma es: `git restore --staged archivo`',
        solucion: 'git restore --staged chismes.txt',
        cumplido: (git) => !tiene(git.staging, 'chismes.txt') && tiene(git.archivos, 'chismes.txt'),
      },
    ],
    aviso(git) {
      if (tiene(guardado(git), 'chismes.txt')) return 'Los chismes quedaron en un commit. Pulsa «Reiniciar misión» e inténtalo sin hacer commits.';
      if (!tiene(git.archivos, 'chismes.txt')) return 'Borraste `chismes.txt`, y la idea era solo sacarlo del staging. Pulsa «Reiniciar misión».';
      return '';
    },
    final: 'Sin `--staged` cambias tu carpeta; con `--staged`, solo el staging. El primero borra trabajo, así que mira antes con `git diff`.',
  },

  {
    id: 'con-las-prisas',
    nivel: 2,
    titulo: 'Con las prisas',
    historia: 'Acabas de hacer un commit y ves dos fallos: el mensaje tiene una errata y olvidaste incluir los descuentos. ' +
      'Nadie lo ha visto todavía.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"',
      'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agerga las tarfias"',
      'echo "Estudiantes: mitad de precio" > descuentos.txt',
    ],
    objetivos: [
      {
        texto: 'Prepara el archivo olvidado',
        idea: 'Lo que tengas en el staging se sumará al commit que vas a corregir.',
        pista: 'El archivo que falta es `descuentos.txt`.',
        solucion: 'git add descuentos.txt',
        cumplido: (git) => tiene(git.staging, 'descuentos.txt'),
      },
      {
        texto: 'Corrige el último commit',
        idea: '`git commit --amend -m "mensaje"` reemplaza el último commit por uno nuevo, con lo que añadiste y el mensaje corregido.',
        pista: 'Es el commit de siempre, con `--amend` antes de `-m`.',
        solucion: 'git commit --amend -m "Agrega las tarifas y los descuentos"',
        cumplido: (git) => historia(git).length === 2 && tiene(guardado(git), 'descuentos.txt') &&
          tiene(guardado(git), 'tarifas.txt') && !/agerga|tarfias/i.test(mensajeActual(git)),
      },
      {
        texto: 'Comprueba el historial',
        idea: 'Debe haber dos commits, no tres. Mira el dibujo: el commit viejo quedó apagado, fuera de la línea.',
        pista: 'Usa la versión de una línea por commit.',
        solucion: 'git log --oneline',
        cumplido: (git) => usado(git, 'log'),
      },
    ],
    aviso(git) {
      const commits = historia(git).length;
      if (commits > 2) return 'Hiciste un commit nuevo en vez de corregir el último. Vuelve atrás con `git reset --soft HEAD~1` y usa `--amend`.';
      if (commits === 2 && tiene(guardado(git), 'descuentos.txt') && /agerga|tarfias/i.test(mensajeActual(git))) {
        return 'El archivo ya está dentro, pero el mensaje sigue con la errata. Puedes repetir `--amend` con otro mensaje.';
      }
      return '';
    },
    final: '`--amend` no edita el commit: crea otro con un código distinto. Úsalo solo si aún no lo has compartido con nadie.',
  },

  {
    id: 'marcha-atras',
    nivel: 2,
    titulo: 'Marcha atrás',
    historia: 'Creíste un rumor y guardaste en los avisos que cierra la línea 2, con el mensaje «asdf». ' +
      'Aún no lo has compartido, así que puedes retroceder, paso a paso.',
    archivos: { 'avisos.txt': 'Cuidado con el espacio entre el tren y el anden\n' },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los avisos"',
      'echo "La linea 2 cierra para siempre" >> avisos.txt', 'git commit -am "asdf"',
    ],
    objetivos: [
      {
        texto: 'Quita el commit, pero deja el cambio en el staging',
        idea: '`git reset` lleva la rama a otro commit. Con `--soft` solo se mueve la rama: tu carpeta y el staging quedan igual. ' +
          '`HEAD~1` es el commit anterior.',
        pista: 'La forma es: `git reset --soft commit`',
        solucion: 'git reset --soft HEAD~1',
        permanente: true,
        cumplido: (git) => historia(git).length === 1 && estadoArchivos(git).preparados.length > 0,
      },
      {
        texto: 'Ahora vacía el staging',
        idea: '`git reset`, sin nada más, usa el modo `--mixed`: vacía el staging, pero el cambio sigue en tu carpeta.',
        pista: 'Son solo dos palabras.',
        solucion: 'git reset',
        permanente: true,
        cumplido: (git) => historia(git).length === 1 && !estadoArchivos(git).preparados.length &&
          estadoArchivos(git).sinPreparar.length > 0,
      },
      {
        texto: 'Era un rumor falso: bórralo del todo',
        idea: '`git reset --hard` deja las tres zonas como el último commit. Borra los cambios sin guardar, así que piénsalo dos veces.',
        pista: 'Es el comando anterior con la opción que significa «duro».',
        solucion: 'git reset --hard',
        cumplido: (git) => historia(git).length === 1 && !hayCambios(git),
      },
    ],
    aviso(git, logrados) {
      const commits = historia(git).length;
      if (commits === 1 && !logrados[1] && !hayCambios(git)) {
        return 'El cambio ya desapareció de las tres zonas. Pulsa «Reiniciar misión» para ver los tres modos por separado.';
      }
      if (commits === 1 && !logrados[0]) {
        return 'Quitaste el commit y también vaciaste el staging. Pulsa «Reiniciar misión» y prueba con `--soft`.';
      }
      if (commits > 1 && logrados[0]) return 'Volviste a hacer un commit. Quítalo con `git reset HEAD~1` para seguir.';
      return '';
    },
    final: '`--soft` mueve la rama, `--mixed` también vacía el staging y `--hard` cambia además tu carpeta. Cada modo llega una zona más lejos.',
  },

  {
    id: 'commit-perdido',
    nivel: 2,
    titulo: 'El commit perdido',
    historia: 'Alguien hizo `git reset --hard` en tu computador y desapareció el plano de la línea 2: una semana de trabajo. ' +
      'Respira: Git casi nunca borra un commit de inmediato.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"',
      'echo "Puerto - Centro - Universidad - Estadio" > linea2.txt', 'git add .', 'git commit -m "Agrega el plano de la linea 2"',
      'git reset --hard HEAD~1',
    ],
    objetivos: [
      {
        texto: 'Mira por dónde ha pasado HEAD',
        idea: '`git log` ya no muestra el commit perdido, pero `git reflog` anota cada movimiento de HEAD, incluso los que deshiciste.',
        pista: 'Es la palabra `log` con «ref» delante.',
        solucion: 'git reflog',
        cumplido: (git) => usado(git, 'reflog'),
      },
      {
        texto: 'Vuelve al commit perdido',
        idea: 'Busca en la lista «Agrega el plano de la linea 2». Lleva la rama hasta allí con `git reset --hard` y su código, o con `HEAD@{1}`.',
        pista: 'La forma es: `git reset --hard codigo`, con los 7 caracteres que salen al principio de esa línea.',
        solucion: 'git reset --hard HEAD@{1}',
        cumplido: (git) => mensajeActual(git) === 'Agrega el plano de la linea 2' && tiene(git.archivos, 'linea2.txt'),
      },
    ],
    final: 'Mientras algo haya estado en un commit, `git reflog` suele rescatarlo. Lo que nunca guardaste, no: por eso conviene hacer commits a menudo.',
  },

  {
    id: 'sin-borrar',
    nivel: 2,
    titulo: 'Deshacer sin borrar',
    historia: 'El cambio del último tren a las 21:00 sigue ahí, y todo el equipo ya tiene ese commit. ' +
      'Si lo borras del historial, les romperás el suyo.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"',
      `echo "${HORARIOS.trim().replace('23:45', '21:00')}" > horarios.txt`, 'git commit -am "Cambia el ultimo tren a las 21:00"',
      'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"',
    ],
    objetivos: [
      {
        texto: 'Localiza el commit que hay que deshacer',
        idea: 'No es el último: después alguien añadió las tarifas, y esas hay que conservarlas.',
        pista: 'Mira el historial con una línea por commit.',
        solucion: 'git log --oneline',
        cumplido: (git) => usado(git, 'log'),
      },
      {
        texto: 'Deshazlo con un commit nuevo',
        idea: '`git revert commit` crea un commit que hace lo contrario. No borra nada: el historial cuenta el error y su arreglo.',
        pista: 'Es el anterior al actual: `HEAD~1`. También vale su código.',
        solucion: 'git revert HEAD~1',
        cumplido: (git) => historia(git).length > 3 && tiene(guardado(git), 'tarifas.txt') &&
          (guardado(git)['horarios.txt'] ?? '').includes('23:45'),
      },
    ],
    aviso(git) {
      const commits = historia(git);
      if (commits.length < 3) return 'Quitaste commits que el equipo ya tiene. Pulsa «Reiniciar misión» y usa `git revert`.';
      if (commits.length > 3 && !tiene(guardado(git), 'tarifas.txt')) {
        return 'Revertiste las tarifas, que estaban bien. Pulsa «Reiniciar misión» y busca el commit del último tren.';
      }
      return '';
    },
    final: 'Regla sencilla: si el commit es solo tuyo, puedes usar `reset`. Si ya lo compartiste, usa `revert`.',
  },

  {
    id: 'urgencia',
    nivel: 2,
    titulo: 'Urgencia en la estación',
    historia: 'Estás a medias con las tarifas nuevas cuando se inunda la estación Norte. ' +
      'Hay que publicar un aviso ya, sin mezclarlo con tu trabajo incompleto.',
    archivos: { 'tarifas.txt': '1 viaje: 2 monedas\n' },
    comandos: ['git init', 'git add .', 'git commit -m "Agrega las tarifas"', 'echo "10 viajes: ??? preguntar a Vera" >> tarifas.txt'],
    objetivos: [
      {
        texto: 'Aparta tu trabajo a medias',
        idea: '`git stash` guarda tus cambios en un cajón y deja la carpeta limpia, como en el último commit.',
        pista: 'Son dos palabras. «Stash» significa «guardar en un escondite».',
        solucion: 'git stash',
        permanente: true,
        cumplido: (git) => git.stash.length > 0 && !hayCambios(git),
      },
      {
        texto: 'Crea avisos.txt con el aviso y guárdalo en un commit',
        idea: 'Repite el recorrido completo: crear el archivo, prepararlo y hacer el commit.',
        pista: 'Son tres pasos: `echo "texto" > avisos.txt`, `git add avisos.txt` y `git commit -m "mensaje"`. Puedes escribirlos por separado.',
        solucion: 'echo "Estacion Norte cerrada" > avisos.txt && git add avisos.txt && git commit -m "Avisa del cierre de la estacion Norte"',
        cumplido: (git) => tiene(guardado(git), 'avisos.txt') && !(guardado(git)['tarifas.txt'] ?? '').includes('???'),
      },
      {
        texto: 'Recupera lo que tenías a medias',
        idea: '`git stash pop` saca los cambios del cajón y los devuelve a tu carpeta.',
        pista: 'Es `git stash` y la palabra `pop`.',
        solucion: 'git stash pop',
        cumplido: (git) => usado(git, 'stash') && !git.stash.length && (git.archivos['tarifas.txt'] ?? '').includes('???'),
      },
    ],
    aviso(git, logrados) {
      if ((guardado(git)['tarifas.txt'] ?? '').includes('???')) {
        return 'Tu trabajo a medias entró en el commit. Pulsa «Reiniciar misión» y apártalo primero con `git stash`.';
      }
      if (!git.stash.length && !(git.archivos['tarifas.txt'] ?? '').includes('???')) {
        return 'Se perdieron las tarifas a medias. Pulsa «Reiniciar misión» para volver a tenerlas.';
      }
      if (logrados[0] && !git.stash.length && !logrados[1]) {
        return 'Recuperaste tu trabajo antes de publicar el aviso. Vuelve a apartarlo con `git stash`.';
      }
      return '';
    },
    final: 'El stash es para ratos cortos. Puedes ver lo que tienes apartado con `git stash list`.',
  }
];
