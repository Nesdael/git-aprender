// Nivel 3: ramas.

import { commitActual, esAncestro, historia, tiene, tieneMarcas } from '../../git-engine';
import type { Mision } from '../tipos';
import { archivosEn, commitsConDosPadres, guardado, HORARIOS } from './ayudas';

export const NIVEL_3: Mision[] = [
  {
    id: 'linea-2',
    nivel: 3,
    titulo: 'Una línea paralela',
    historia: 'El metro va a tener una línea 2. Mientras la dibujas, la línea principal debe seguir funcionando como si nada. ' +
      'Para eso están las ramas.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: ['git init', 'git add .', 'git commit -m "Agrega los horarios"'],
    objetivos: [
      {
        texto: 'Crea la rama linea-2',
        idea: 'Una rama es un letrero que apunta a un commit. `git branch nombre` pone un letrero nuevo donde estás, sin moverte.',
        pista: 'Fíjate en el guion: el nombre de una rama no lleva espacios.',
        solucion: 'git branch linea-2',
        cumplido: (git) => tiene(git.ramas, 'linea-2'),
      },
      {
        texto: 'Cámbiate a ella',
        idea: '`git switch` mueve el tren (HEAD) a otra rama. Verás también `git checkout`, el comando antiguo que hace lo mismo.',
        pista: 'La forma es: `git switch rama`',
        solucion: 'git switch linea-2',
        permanente: true,
        cumplido: (git) => git.HEAD.rama === 'linea-2',
      },
      {
        texto: 'Crea linea2.txt y guárdalo en un commit',
        idea: 'El commit se suma a la rama donde está el tren. `main` se queda donde estaba.',
        pista: 'Tres pasos: `echo "texto" > linea2.txt`, `git add linea2.txt` y `git commit -m "mensaje"`.',
        solucion: 'echo "Puerto - Centro - Estadio" > linea2.txt && git add linea2.txt && git commit -m "Dibuja la linea 2"',
        cumplido: (git) => tiene(archivosEn(git, 'linea-2'), 'linea2.txt') && !tiene(archivosEn(git, 'main'), 'linea2.txt'),
      },
      {
        texto: 'Vuelve a main y mira tu carpeta',
        idea: 'Al cambiar de rama, Git cambia los archivos de tu carpeta. Observa qué pasa con `linea2.txt`.',
        pista: 'El mismo comando de antes, con la otra rama.',
        solucion: 'git switch main',
        permanente: true,
        cumplido: (git) => git.HEAD.rama === 'main' && !tiene(git.archivos, 'linea2.txt'),
      },
    ],
    aviso(git) {
      return tiene(archivosEn(git, 'main'), 'linea2.txt')
        ? 'La línea 2 acabó en `main`: HEAD no estaba en la otra rama. Pulsa «Reiniciar misión».' : '';
    },
    final: '`linea2.txt` desapareció de la carpeta, pero está a salvo en su rama. Atajo útil: `git switch -c nombre` crea la rama y te lleva a ella.',
  },

  {
    id: 'transbordo',
    nivel: 3,
    titulo: 'Transbordo',
    historia: 'La línea 2 está terminada y revisada. Toca llevarla a `main` para que la vean los pasajeros.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"', 'git switch -c linea-2',
      'echo "Puerto - Centro - Estadio" > linea2.txt', 'git add .', 'git commit -m "Dibuja la linea 2"',
      'echo "Aeropuerto" >> linea2.txt', 'git commit -am "Agrega el aeropuerto"',
    ],
    objetivos: [
      {
        texto: 'Ve a la rama que recibe los cambios',
        idea: 'Una fusión siempre trae cambios hacia donde estás. Antes de fusionar, colócate en el destino: `main`.',
        pista: 'Es el comando que mueve el tren a otra rama.',
        solucion: 'git switch main',
        permanente: true,
        cumplido: (git) => git.HEAD.rama === 'main',
      },
      {
        texto: 'Trae la línea 2',
        idea: '`git merge rama` une esa rama a la tuya. Como `main` no avanzó, basta con mover su letrero: se llama fast-forward.',
        pista: 'Escribe el nombre de la rama que quieres traer, no el de la que recibe.',
        solucion: 'git merge linea-2',
        cumplido: (git) => tiene(archivosEn(git, 'main'), 'linea2.txt'),
      },
      {
        texto: 'Borra la rama que ya no hace falta',
        idea: '`git branch -d rama` quita el letrero. Los commits se quedan, porque ahora están en `main`.',
        pista: 'La opción `-d` viene de «delete», borrar.',
        solucion: 'git branch -d linea-2',
        cumplido: (git) => !tiene(git.ramas, 'linea-2'),
      },
    ],
    aviso(git) {
      return !tiene(git.ramas, 'linea-2') && !tiene(archivosEn(git, 'main'), 'linea2.txt')
        ? 'Borraste la rama antes de fusionarla. Pulsa «Reiniciar misión», o rescata su commit con `git reflog`.' : '';
    },
    final: 'Si la rama tuviera commits sin fusionar, `-d` te habría frenado. Solo `-D`, en mayúscula, borra sin preguntar.',
  },

  {
    id: 'dos-equipos',
    nivel: 3,
    titulo: 'Dos equipos a la vez',
    historia: 'Mientras tú escribías las tarifas en una rama, Vera publicó avisos en `main`. Las dos avanzaron por su lado y hay que juntarlas.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"', 'git switch -c tarifas',
      'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"',
      'git switch main', 'echo "Obras en la estacion Sur" > avisos.txt', 'git add .', 'git commit -m "Avisa de las obras"',
    ],
    objetivos: [
      {
        texto: 'Mira todas las ramas en la terminal',
        idea: '`git log --oneline --graph --all` dibuja la historia con letras. En un proyecto real no tendrás este mapa.',
        pista: '`--graph` dibuja las líneas y `--all` incluye todas las ramas.',
        solucion: 'git log --oneline --graph --all',
        cumplido: (git) => git.registro.some((r) => r.startsWith('log') && r.includes('--graph') && r.includes('--all')),
      },
      {
        texto: 'Une las tarifas a main',
        idea: 'Esta vez no basta con mover el letrero. Git crea un commit de fusión, con dos padres: uno por cada rama.',
        pista: 'Ya estás en `main`. Usa el mismo comando que en la misión anterior.',
        solucion: 'git merge tarifas',
        cumplido: (git) => tiene(archivosEn(git, 'main'), 'tarifas.txt') && tiene(archivosEn(git, 'main'), 'avisos.txt'),
      },
      {
        texto: 'Comprueba cómo quedó la historia',
        idea: 'Repite el dibujo en la terminal y compáralo con el plano: las dos líneas se juntan en el último commit.',
        pista: 'Pulsa ↑ hasta encontrar el comando del principio.',
        solucion: 'git log --oneline --graph',
        permanente: true,
        cumplido: (git) => /^log.*--graph/.test(git.registro[git.registro.length - 1] ?? ''),
      },
    ],
    final: 'Como cada equipo tocó archivos distintos, Git lo unió solo. ¿Y si los dos cambian la misma línea? Eso viene ahora.',
  },

  {
    id: 'choque',
    nivel: 3,
    titulo: 'Choque de trenes',
    historia: 'Vera puso el último tren a las 00:30. En la rama `verano`, tú lo pusiste a la 01:00. Es la misma línea del mismo archivo.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"', 'git switch -c verano',
      `echo "${HORARIOS.trim().replace('23:45', '01:00')}" > horarios.txt`, 'git commit -am "Pone el horario de verano"',
      'git switch main',
      `echo "${HORARIOS.trim().replace('23:45', '00:30')}" > horarios.txt`, 'git commit -am "Amplia el horario"',
    ],
    objetivos: [
      {
        texto: 'Fusiona la rama verano',
        idea: 'Git no puede adivinar cuál de los dos horarios es el bueno, así que se detendrá y te preguntará. Eso es un conflicto, y es normal.',
        pista: 'Estás en `main`, que es la que recibe. Trae `verano`.',
        solucion: 'git merge verano',
        permanente: true,
        cumplido: (git) => Boolean(git.fusion?.conflictos.length),
      },
      {
        texto: 'Abre horarios.txt y decide',
        idea: 'Entre `<<<<<<<` y `=======` está lo de `main`; debajo, lo de `verano`. Toca el archivo para abrirlo, elige y guarda sin marcas.',
        pista: 'El editor tiene botones para elegir un lado o los dos. También puedes escribir otra cosa, como 00:45.',
        solucion: 'git checkout --theirs horarios.txt',
        permanente: true,
        cumplido: (git) => Boolean(git.fusion) && tiene(git.archivos, 'horarios.txt') && !tieneMarcas(git.archivos['horarios.txt']),
      },
      {
        texto: 'Dile a Git que está resuelto',
        idea: 'Git no sabe cuándo terminaste de decidir. Se lo dices preparando el archivo, como siempre.',
        pista: 'Es el comando que lleva archivos al staging.',
        solucion: 'git add horarios.txt',
        permanente: true,
        cumplido: (git) => Boolean(git.fusion) && !git.fusion?.conflictos.length && !tieneMarcas(git.staging['horarios.txt']),
      },
      {
        texto: 'Termina la fusión',
        idea: 'Falta el commit que une las dos ramas. Aquí puedes escribir solo `git commit`, porque Git ya propone un mensaje.',
        pista: 'Un commit normal, con mensaje o sin él.',
        solucion: 'git commit',
        cumplido: (git) => commitActual(git)!.padres.length === 2 && !tieneMarcas(guardado(git)['horarios.txt']),
      },
    ],
    aviso(git, logrados) {
      const unido = commitActual(git)!.padres.length === 2;
      if (unido && tieneMarcas(guardado(git)['horarios.txt'])) {
        return 'El commit se guardó con las marcas `<<<<<<<` dentro. Pulsa «Reiniciar misión» y límpialas antes.';
      }
      if (logrados[0] && !git.fusion && !unido) return 'La fusión se canceló. Para volver a intentarlo, pulsa «Reiniciar misión».';
      return '';
    },
    final: 'Resolviste un conflicto. Si alguna vez te lías, `git merge --abort` lo deja todo como antes de empezar.',
  },

  {
    id: 'via-recta',
    nivel: 3,
    titulo: 'Vía recta',
    historia: 'Preparas los avisos en tu rama, pero `main` ya avanzó. El equipo prefiere una historia en línea recta, sin commits de fusión.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"', 'git switch -c avisos',
      'echo "Obras en la estacion Sur" > avisos.txt', 'git add .', 'git commit -m "Avisa de las obras"',
      'echo "Usa la estacion Norte" >> avisos.txt', 'git commit -am "Sugiere otra estacion"',
      'git switch main', 'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"',
      'git switch avisos',
    ],
    objetivos: [
      {
        texto: 'Coloca tus commits después de los de main',
        idea: '`git rebase main` toma los commits de tu rama y los vuelve a hacer, uno a uno, a continuación de `main`. Mira el plano mientras lo haces.',
        pista: 'Ya estás en `avisos`. Di sobre qué rama quieres ponerlos.',
        solucion: 'git rebase main',
        cumplido: (git) => tiene(git.ramas, 'avisos') && tiene(archivosEn(git, 'avisos'), 'avisos.txt') &&
          esAncestro(git, git.ramas.main, git.ramas.avisos) && commitsConDosPadres(git) === 0,
      },
      {
        texto: 'Avanza main hasta tu trabajo',
        idea: 'Ahora tu rama sale de la punta de `main`, así que la fusión será un fast-forward, sin commit extra.',
        pista: 'Dos pasos: ve a `main` y fusiona `avisos`.',
        solucion: 'git switch main && git merge avisos',
        permanente: true,
        cumplido: (git) => git.ramas.main === git.ramas.avisos && historia(git).length === 4,
      },
    ],
    aviso(git) {
      return commitsConDosPadres(git) > 0 ? 'Hiciste un commit de fusión y la línea ya no es recta. Pulsa «Reiniciar misión» y empieza por `git rebase main`.' : '';
    },
    final: 'Los commits apagados son los originales: rebase hizo copias con otro código. Por eso, nunca hagas rebase de commits que otros ya tienen.',
  },

  {
    id: 'solo-uno',
    nivel: 3,
    titulo: 'Solo uno, gracias',
    historia: 'La rama `experimento` está llena de ideas raras, pero uno de sus commits arregla el botón de emergencia. Ese lo necesitas en `main` hoy.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"', 'git switch -c experimento',
      'echo "Musica a todo volumen" > musica.txt', 'git add .', 'git commit -m "Prueba musica en los trenes"',
      'echo "Boton de emergencia: activado" > emergencia.txt', 'git add .', 'git commit -m "Arregla el boton de emergencia"',
      'echo "Trenes de color rosa" > colores.txt', 'git add .', 'git commit -m "Prueba trenes rosas"',
      'git switch main',
    ],
    objetivos: [
      {
        texto: 'Busca el commit en la otra rama',
        idea: 'Puedes ver el historial de una rama sin ir a ella, escribiendo su nombre al final de `git log`.',
        pista: 'Combina `git log --oneline` con el nombre de la rama.',
        solucion: 'git log --oneline experimento',
        cumplido: (git) => git.registro.some((r) => /^log.*(experimento|--all)/.test(r)),
      },
      {
        texto: 'Copia solo ese commit a main',
        idea: '`git cherry-pick commit` repite en tu rama los cambios de un único commit. Usa el código que viste en la lista.',
        pista: 'Los 7 caracteres junto a «Arregla el boton de emergencia». También vale `experimento~1`.',
        solucion: 'git cherry-pick experimento~1',
        cumplido: (git) => tiene(archivosEn(git, 'main'), 'emergencia.txt') && !tiene(archivosEn(git, 'main'), 'musica.txt') &&
          !tiene(archivosEn(git, 'main'), 'colores.txt'),
      },
    ],
    aviso(git) {
      const enMain = archivosEn(git, 'main');
      return tiene(enMain, 'musica.txt') || tiene(enMain, 'colores.txt')
        ? 'En `main` entró una idea rara. Quítala con `git reset --hard HEAD~1` o pulsa «Reiniciar misión».' : '';
    },
    final: 'Ahora hay dos commits con el mismo cambio y distinto código. Úsalo para casos sueltos; para traerlo todo, es mejor `merge`.',
  },

  {
    id: 'versiones',
    nivel: 3,
    titulo: 'Versión 1.0',
    historia: 'Hoy se inaugura el sistema. Hay que marcar este momento para poder volver a él, aunque `main` siga avanzando durante años.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"',
      'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"',
    ],
    objetivos: [
      {
        texto: 'Marca el commit actual como v1.0',
        idea: 'Una etiqueta es un letrero que no se mueve. `git tag -a nombre -m "mensaje"` la crea con tu firma y una explicación.',
        pista: 'El nombre es `v1.0` y el mensaje va entre comillas.',
        solucion: 'git tag -a v1.0 -m "Inauguracion"',
        cumplido: (git) => tiene(git.etiquetas, 'v1.0') && tiene(git.commits[git.etiquetas['v1.0'].id].archivos, 'tarifas.txt'),
      },
      {
        texto: 'Viaja al commit anterior',
        idea: '`git switch --detach commit` lleva HEAD a un commit concreto, sin rama. HEAD queda «suelto»: sirve para mirar el pasado.',
        pista: 'El commit anterior se llama `HEAD~1`.',
        solucion: 'git switch --detach HEAD~1',
        permanente: true,
        cumplido: (git) => Boolean(git.HEAD.commit) && !tiene(guardado(git), 'tarifas.txt'),
      },
      {
        texto: 'Regresa al presente',
        idea: 'Para salir del pasado, vuelve a una rama. Si hicieras commits con HEAD suelto, no pertenecerían a ninguna.',
        pista: 'La rama se llama `main`.',
        solucion: 'git switch main',
        permanente: true,
        cumplido: (git) => git.HEAD.rama === 'main',
      },
    ],
    aviso(git) {
      const etiqueta = git.etiquetas['v1.0'];
      return etiqueta && !tiene(git.commits[etiqueta.id].archivos, 'tarifas.txt')
        ? 'La etiqueta quedó en otro commit. Bórrala con `git tag -d v1.0`, vuelve a `main` y créala de nuevo.' : '';
    },
    final: 'Ya dominas las ramas. Con `git tag` ves todas las etiquetas, y `git switch --detach v1.0` te llevaría a la inauguración cuando quieras.',
  }
];
