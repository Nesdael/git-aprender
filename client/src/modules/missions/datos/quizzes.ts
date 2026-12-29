// Un quiz al final de cada nivel.

import type { Quiz } from '../tipos';

export const QUIZZES: Quiz[] = [
  {
    id: 'quiz-1',
    nivel: 1,
    titulo: 'Quiz: Git básico',
    preguntas: [
      {
        pregunta: 'Editaste un archivo y quieres que entre en el próximo commit. ¿Qué haces primero?',
        opciones: ['git log', 'git add archivo', 'git init', 'git show'],
        correcta: 1,
        porque: '`git add` lleva el cambio al staging. El commit guarda solo lo que hay allí.',
      },
      {
        pregunta: 'Hiciste `git add` y después cambiaste otra vez el archivo. ¿Qué guarda `git commit`?',
        opciones: ['La versión que había al hacer git add', 'La última versión de la carpeta', 'Las dos versiones', 'Nada, da error'],
        correcta: 0,
        porque: 'El staging guarda una copia del momento del `git add`. Para incluir lo nuevo, hay que repetirlo.',
      },
      {
        pregunta: '`git diff` sale vacío, pero sabes que cambiaste algo. ¿Qué es lo más probable?',
        opciones: ['Git está roto', 'Falta hacer git init', 'El cambio ya está en el staging', 'El commit se borró'],
        correcta: 2,
        porque: '`git diff` compara la carpeta con el staging. Lo ya preparado se ve con `git diff --staged`.',
      },
      {
        pregunta: 'Una contraseña ya está en un commit y ahora la añades a `.gitignore`. ¿Qué pasa?',
        opciones: ['Desaparece del historial', 'Git la cifra', 'Git borra el archivo', 'Sigue en el historial y Git sigue vigilando el archivo'],
        correcta: 3,
        porque: '`.gitignore` solo actúa sobre archivos que Git no sigue. Una contraseña publicada hay que cambiarla.',
      },
      {
        pregunta: '¿Qué significa `HEAD~1`?',
        opciones: ['El primer commit del proyecto', 'El commit anterior al actual', 'La rama número 1', 'Un commit borrado'],
        correcta: 1,
        porque: '`HEAD` es donde estás ahora, y `~1` retrocede un commit. `HEAD~2` retrocede dos.',
      },
    ],
  },
  {
    id: 'quiz-2',
    nivel: 2,
    titulo: 'Quiz: deshacer',
    preguntas: [
      {
        pregunta: 'Preparaste un archivo por error. ¿Cómo lo sacas del staging sin perder tus cambios?',
        opciones: ['git restore archivo', 'git reset --hard', 'git restore --staged archivo', 'git revert archivo'],
        correcta: 2,
        porque: 'Con `--staged` solo cambia el staging. Sin esa opción descartarías los cambios de tu carpeta.',
      },
      {
        pregunta: 'Hay que deshacer un commit que tu equipo ya tiene. ¿Qué usas?',
        opciones: ['git revert', 'git reset --hard', 'git commit --amend', 'git stash'],
        correcta: 0,
        porque: '`git revert` añade un commit que hace lo contrario, sin tocar el historial que los demás ya tienen.',
      },
      {
        pregunta: '¿Qué modo de `git reset` puede borrar trabajo que no guardaste?',
        opciones: ['--soft', '--mixed', 'Ninguno', '--hard'],
        correcta: 3,
        porque: '`--hard` también cambia tu carpeta. Lo que no estaba en un commit se pierde.',
      },
      {
        pregunta: 'Hiciste `git reset --hard` y perdiste un commit. ¿Dónde lo buscas?',
        opciones: ['git status', 'git reflog', 'git diff', '.gitignore'],
        correcta: 1,
        porque: '`git reflog` anota por dónde pasó HEAD, también los commits que ya no están en ninguna rama.',
      },
      {
        pregunta: '¿Qué hace realmente `git commit --amend`?',
        opciones: ['Edita el commit por dentro', 'Borra el historial', 'Crea un commit nuevo que ocupa el lugar del último', 'Añade un comentario'],
        correcta: 2,
        porque: 'Los commits no se modifican. Por eso el código cambia, y por eso no conviene hacerlo si ya lo compartiste.',
      },
    ],
  },
  {
    id: 'quiz-3',
    nivel: 3,
    titulo: 'Quiz: ramas',
    preguntas: [
      {
        pregunta: '¿Qué es una rama en Git?',
        opciones: ['Una copia de toda la carpeta', 'Un letrero que apunta a un commit', 'Un archivo comprimido', 'Un usuario del proyecto'],
        correcta: 1,
        porque: 'Por eso crear una rama es instantáneo: solo se pone un nombre a un commit.',
      },
      {
        pregunta: 'Quieres llevar `mapa` a `main`. ¿En qué rama debes estar al hacer `git merge`?',
        opciones: ['En main', 'En mapa', 'En cualquiera', 'Con HEAD suelto'],
        correcta: 0,
        porque: 'La fusión trae cambios hacia donde estás: `git switch main` y luego `git merge mapa`.',
      },
      {
        pregunta: 'En un conflicto, ¿qué hay entre `<<<<<<< HEAD` y `=======`?',
        opciones: ['Lo que Git recomienda', 'El código con errores', 'Lo de la rama que traes', 'Lo de la rama donde estás'],
        correcta: 3,
        porque: 'HEAD es donde estás. Lo de la otra rama viene después de `=======`.',
      },
      {
        pregunta: '¿Cuándo NO debes hacer rebase?',
        opciones: ['Cuando main avanzó', 'Cuando la rama es corta', 'Cuando otros ya tienen esos commits', 'Cuando hay más de un commit'],
        correcta: 2,
        porque: 'Rebase crea copias con otro código. Quien tenga los originales acabará con commits duplicados y conflictos.',
      },
      {
        pregunta: 'Necesitas en `main` un solo commit de otra rama. ¿Qué usas?',
        opciones: ['git merge', 'git cherry-pick', 'git tag', 'git branch -d'],
        correcta: 1,
        porque: '`git cherry-pick` copia los cambios de un commit. `git merge` los traería todos.',
      },
    ],
  },
  {
    id: 'quiz-4',
    nivel: 4,
    titulo: 'Quiz: remotos y GitHub',
    preguntas: [
      {
        pregunta: '¿Qué diferencia hay entre `git fetch` y `git pull`?',
        opciones: ['Ninguna', 'fetch sube y pull baja', 'fetch solo descarga; pull descarga y además une', 'pull solo sirve en GitHub'],
        correcta: 2,
        porque: 'Con `git fetch` tu rama no se mueve. `git pull` hace un fetch y después une los cambios.',
      },
      {
        pregunta: 'GitHub rechaza tu push porque hay commits que no tienes. ¿Qué haces?',
        opciones: ['git pull --rebase y otra vez git push', 'git push --force', 'Borrar la rama en GitHub', 'git init'],
        correcta: 0,
        porque: 'Primero traes lo que te falta. Forzar el push borraría el trabajo de otra persona.',
      },
      {
        pregunta: 'Te piden cambios en un pull request. ¿Cómo los añades?',
        opciones: ['Abro otro pull request', 'Hago commit en la misma rama y push', 'Edito main', 'Cierro el issue'],
        correcta: 1,
        porque: 'El pull request sigue a la rama: se actualiza solo con cada push.',
      },
      {
        pregunta: '¿Para qué sirve un fork?',
        opciones: ['Para borrar el historial', 'Para fusionar más rápido', 'Para ejecutar pruebas', 'Para proponer cambios en un proyecto donde no puedes escribir'],
        correcta: 3,
        porque: 'Es tu copia en GitHub. Subes tu rama ahí y abres un pull request hacia el original.',
      },
      {
        pregunta: '¿Dónde busca GitHub Actions sus archivos?',
        opciones: ['En la carpeta actions', 'En .github/workflows', 'En .gitignore', 'En la rama develop'],
        correcta: 1,
        porque: 'Cada archivo `.yml` de esa carpeta es un workflow. Va en el repositorio, como el resto del código.',
      },
    ],
  },
  {
    id: 'quiz-5',
    nivel: 5,
    titulo: 'Quiz: Gitflow',
    preguntas: [
      {
        pregunta: 'En Gitflow, ¿de qué rama sale una `feature`?',
        opciones: ['De main', 'De develop', 'De release', 'De hotfix'],
        correcta: 1,
        porque: 'Las novedades salen de `develop` y vuelven a `develop`. `main` solo recibe versiones publicadas.',
      },
      {
        pregunta: 'Hay un fallo grave en la versión publicada. ¿De dónde sale el `hotfix`?',
        opciones: ['De develop', 'De la última feature', 'De main', 'De cualquier rama'],
        correcta: 2,
        porque: 'Así el arreglo no arrastra las novedades a medias que hay en `develop`.',
      },
      {
        pregunta: '¿A dónde se fusiona una `release` terminada?',
        opciones: ['A main y a develop', 'Solo a main', 'Solo a develop', 'A una feature'],
        correcta: 0,
        porque: 'A `main` para publicar y a `develop` para no perder los últimos retoques.',
      },
      {
        pregunta: 'Tres personas mantienen una web que se publica varias veces al día. ¿Qué les conviene menos?',
        opciones: ['GitHub Flow', 'Trunk-based', 'Una rama corta por cambio', 'Gitflow'],
        correcta: 3,
        porque: 'Gitflow está pensado para versiones planificadas. Aquí solo añadiría pasos y esperas.',
      },
      {
        pregunta: '¿Qué necesita sobre todo un equipo para trabajar con trunk-based?',
        opciones: ['Muchas ramas largas', 'Buenas pruebas automáticas', 'Una rama develop', 'Publicar una vez al año'],
        correcta: 1,
        porque: 'Todos integran en `main` cada día, así que hay que descubrir los fallos enseguida.',
      },
    ],
  },
  {
    id: 'quiz-6',
    nivel: 6,
    titulo: 'Quiz: buenas prácticas',
    preguntas: [
      {
        pregunta: '¿Qué mensaje sigue Conventional Commits?',
        opciones: ['Cambios varios', 'FIX!!! ya funciona', 'fix(horarios): corrige el último tren', 'commit del martes'],
        correcta: 2,
        porque: 'La forma es `tipo(parte): descripción`. La parte entre paréntesis es opcional.',
      },
      {
        pregunta: 'Agregas una función nueva. ¿Qué tipo usas?',
        opciones: ['feat', 'fix', 'docs', 'chore'],
        correcta: 0,
        porque: '`feat` es para novedades, `fix` para arreglos, `docs` para documentación y `chore` para mantenimiento.',
      },
      {
        pregunta: '¿Cuál es un buen commit?',
        opciones: ['El trabajo de toda la semana', 'Uno por cada línea', 'Uno sin mensaje, para ir más rápido', 'Un cambio pequeño y completo, con una sola idea'],
        correcta: 3,
        porque: 'Se revisa fácil, y si algo falla se puede deshacer sin tocar lo demás.',
      },
      {
        pregunta: '¿Cuándo es aceptable `git push --force-with-lease`?',
        opciones: ['Nunca', 'En tu propia rama, después de un rebase', 'En main, si hay prisa', 'Siempre que falle un push'],
        correcta: 1,
        porque: 'En una rama que solo usas tú no afecta a nadie. Además, se frena si alguien subió algo que no has visto.',
      },
      {
        pregunta: 'Subiste una contraseña a GitHub. ¿Qué es lo primero?',
        opciones: ['Cambiar la contraseña', 'Añadirla a .gitignore', 'Borrar el archivo con otro commit', 'Esperar a que nadie la vea'],
        correcta: 0,
        porque: 'Sigue en el historial y alguien pudo copiarla. Primero se anula; después se limpia.',
      },
    ],
  },
];
