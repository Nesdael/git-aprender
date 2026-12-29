// Quizzes, insignias y chuleta: solo contenido. La pantalla está en app.js.

const PUNTOS_PREGUNTA = 20;

const QUIZZES = [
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
];

const nivelCompleto = (p, nivel) => MISIONES.filter((m) => m.nivel === nivel).every((m) => tiene(p.completadas, m.id));

// "sello" es la palabra que se lee en la insignia. "ganada" recibe el progreso guardado.
const INSIGNIAS = [
  { sello: 'COMMIT', titulo: 'Primera estación', texto: 'Haz tu primer commit.', ganada: (p) => tiene(p.completadas, 'primera-estacion') },
  { sello: 'BÁSICO', titulo: 'Maquinista', texto: 'Completa las misiones de Git básico.', ganada: (p) => nivelCompleto(p, 1) },
  { sello: 'UNDO', titulo: 'Marcha atrás', texto: 'Completa las misiones de Deshacer.', ganada: (p) => nivelCompleto(p, 2) },
  { sello: 'REFLOG', titulo: 'Rescatista', texto: 'Recupera el commit perdido.', ganada: (p) => tiene(p.completadas, 'commit-perdido') },
  { sello: 'RAMAS', titulo: 'Jefe de vías', texto: 'Completa las misiones de Ramas.', ganada: (p) => nivelCompleto(p, 3) },
  { sello: 'MERGE', titulo: 'Sin choques', texto: 'Resuelve tu primer conflicto.', ganada: (p) => tiene(p.completadas, 'choque') },
  { sello: '5 × 100', titulo: 'Sin ayuda', texto: 'Completa cinco misiones sin pedir pistas.', ganada: (p) => Object.values(p.completadas).filter((n) => n === PUNTOS_MISION).length >= 5 },
  { sello: 'QUIZ', titulo: 'Pleno', texto: 'Acierta todas las preguntas de un quiz.', ganada: (p) => QUIZZES.some((q) => p.quizzes[q.id] === q.preguntas.length) },
  { sello: 'ERROR', titulo: 'Sin miedo', texto: 'Equivócate 10 veces. Así se aprende.', ganada: (p) => p.errores >= 10 },
];

// Las palabras en <ángulos> se cambian por las tuyas.
const CHULETA = [
  {
    grupo: 'Empezar',
    comandos: [
      { comando: 'git config --global user.name "<nombre>"', explica: 'Decir cómo te llamas; sale en tus commits' },
      { comando: 'git config --global user.email "<correo>"', explica: 'Decir cuál es tu correo' },
      { comando: 'git config --list', explica: 'Ver tu configuración' },
      { comando: 'git init', explica: 'Convertir la carpeta en un repositorio' },
    ],
  },
  {
    grupo: 'Guardar cambios',
    comandos: [
      { comando: 'git status', explica: 'Ver qué ha cambiado y qué está preparado' },
      { comando: 'git add <archivo>', explica: 'Preparar un archivo: llevarlo al staging' },
      { comando: 'git add .', explica: 'Preparar todos los cambios de la carpeta' },
      { comando: 'git commit -m "<mensaje>"', explica: 'Guardar lo preparado en un commit' },
      { comando: 'git commit -am "<mensaje>"', explica: 'Preparar y guardar los archivos que Git ya sigue' },
      { comando: 'git mv <viejo> <nuevo>', explica: 'Renombrar un archivo' },
      { comando: 'git rm <archivo>', explica: 'Borrar un archivo y preparar el borrado' },
      { comando: 'git rm --cached <archivo>', explica: 'Dejar de seguir un archivo sin borrarlo de la carpeta' },
      { comando: 'echo "<patron>" >> .gitignore', explica: 'Ignorar archivos, por ejemplo *.log o claves.env' },
    ],
  },
  {
    grupo: 'Mirar',
    comandos: [
      { comando: 'git log', explica: 'Ver el historial completo' },
      { comando: 'git log --oneline', explica: 'Ver el historial con un commit por línea' },
      { comando: 'git show <commit>', explica: 'Ver qué cambió en un commit' },
      { comando: 'git diff', explica: 'Ver los cambios que aún no están preparados' },
      { comando: 'git diff --staged', explica: 'Ver los cambios preparados para el commit' },
      { comando: 'git diff <commit1> <commit2>', explica: 'Comparar dos commits' },
    ],
  },
  {
    grupo: 'Deshacer',
    comandos: [
      { comando: 'git restore <archivo>', explica: 'Descartar los cambios de un archivo; no se pueden recuperar' },
      { comando: 'git restore --staged <archivo>', explica: 'Sacar un archivo del staging sin perder los cambios' },
      { comando: 'git commit --amend -m "<mensaje>"', explica: 'Corregir el último commit, si aún no lo compartiste' },
      { comando: 'git commit --amend --no-edit', explica: 'Añadir lo preparado al último commit con el mismo mensaje' },
      { comando: 'git reset --soft HEAD~1', explica: 'Quitar el último commit y dejar los cambios en el staging' },
      { comando: 'git reset HEAD~1', explica: 'Quitar el último commit y dejar los cambios en la carpeta' },
      { comando: 'git reset --hard HEAD~1', explica: 'Quitar el último commit y borrar sus cambios de la carpeta' },
      { comando: 'git revert <commit>', explica: 'Deshacer un commit ya compartido creando otro que hace lo contrario' },
      { comando: 'git reflog', explica: 'Ver por dónde pasó HEAD, para rescatar commits perdidos' },
    ],
  },
  {
    grupo: 'Apartar trabajo',
    comandos: [
      { comando: 'git stash', explica: 'Apartar los cambios a medias y dejar la carpeta limpia' },
      { comando: 'git stash -u', explica: 'Apartar también los archivos sin seguimiento' },
      { comando: 'git stash list', explica: 'Ver lo que tienes apartado' },
      { comando: 'git stash pop', explica: 'Recuperar lo último que apartaste' },
      { comando: 'git stash drop', explica: 'Tirar lo último que apartaste' },
    ],
  },
  {
    grupo: 'Ramas',
    comandos: [
      { comando: 'git branch', explica: 'Ver las ramas; el asterisco marca la actual' },
      { comando: 'git switch <rama>', explica: 'Cambiar de rama' },
      { comando: 'git switch -c <rama>', explica: 'Crear una rama e ir a ella' },
      { comando: 'git switch -', explica: 'Volver a la rama anterior' },
      { comando: 'git checkout <rama>', explica: 'Cambiar de rama con el comando antiguo' },
      { comando: 'git branch -m <nombre>', explica: 'Cambiar el nombre de la rama actual' },
      { comando: 'git branch -d <rama>', explica: 'Borrar una rama ya fusionada' },
      { comando: 'git branch -D <rama>', explica: 'Borrar una rama aunque se pierdan sus commits' },
      { comando: 'git log --oneline --graph --all', explica: 'Dibujar el historial de todas las ramas' },
      { comando: 'git switch --detach <commit>', explica: 'Visitar un commit antiguo, con HEAD suelto' },
    ],
  },
  {
    grupo: 'Unir ramas',
    comandos: [
      { comando: 'git merge <rama>', explica: 'Traer una rama a la actual' },
      { comando: 'git merge --no-ff <rama>', explica: 'Traerla creando siempre un commit de fusión' },
      { comando: 'git merge --abort', explica: 'Cancelar una fusión con conflictos' },
      { comando: 'git checkout --ours <archivo>', explica: 'En un conflicto, quedarte con tu versión' },
      { comando: 'git checkout --theirs <archivo>', explica: 'En un conflicto, quedarte con la versión de la otra rama' },
      { comando: 'git rebase <rama>', explica: 'Volver a colocar tus commits después de los de otra rama' },
      { comando: 'git rebase --continue', explica: 'Seguir el rebase tras resolver un conflicto' },
      { comando: 'git rebase --abort', explica: 'Cancelar el rebase' },
      { comando: 'git cherry-pick <commit>', explica: 'Copiar un solo commit a la rama actual' },
    ],
  },
  {
    grupo: 'Etiquetas',
    comandos: [
      { comando: 'git tag', explica: 'Ver las etiquetas' },
      { comando: 'git tag -a <v1.0> -m "<mensaje>"', explica: 'Marcar una versión con un mensaje' },
      { comando: 'git tag -d <v1.0>', explica: 'Borrar una etiqueta' },
    ],
  },
];
