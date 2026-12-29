// La chuleta de comandos y la comparación de flujos de trabajo.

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
      { comando: 'git push origin <v1.0>', explica: 'Subir una etiqueta a GitHub; no se suben solas' },
    ],
  },
  {
    grupo: 'GitHub y remotos',
    comandos: [
      { comando: 'git clone <direccion>', explica: 'Descargar un proyecto con todo su historial' },
      { comando: 'git remote add origin <direccion>', explica: 'Conectar tu repositorio con uno de GitHub' },
      { comando: 'git remote -v', explica: 'Ver las direcciones de los remotos' },
      { comando: 'git push -u origin <rama>', explica: 'Subir una rama por primera vez y recordar a dónde va' },
      { comando: 'git push', explica: 'Subir tus commits nuevos' },
      { comando: 'git fetch', explica: 'Descargar las novedades sin tocar tu rama' },
      { comando: 'git log main..origin/main', explica: 'Ver los commits de GitHub que aún no tienes en main' },
      { comando: 'git pull', explica: 'Descargar las novedades y unirlas a tu rama' },
      { comando: 'git pull --rebase', explica: 'Lo mismo, colocando tus commits después de los de GitHub' },
      { comando: 'git push --force-with-lease', explica: 'Reemplazar tu propia rama en GitHub tras un rebase; nunca una compartida' },
      { comando: 'git push origin --delete <rama>', explica: 'Borrar una rama de GitHub' },
      { comando: 'git fetch --prune', explica: 'Olvidar las ramas que ya se borraron en GitHub' },
      { comando: 'git branch -a', explica: 'Ver también las ramas de GitHub' },
    ],
  },
  {
    grupo: 'Gitflow',
    comandos: [
      { comando: 'git switch -c feature/<nombre> develop', explica: 'Empezar una novedad desde develop' },
      { comando: 'git switch -c release/<1.0> develop', explica: 'Preparar una versión' },
      { comando: 'git switch -c hotfix/<1.0.1> main', explica: 'Arreglar algo urgente de lo publicado' },
      { comando: 'git merge --no-ff feature/<nombre>', explica: 'Integrar una novedad en develop con un commit de fusión' },
    ],
  },
  {
    grupo: 'Conventional Commits',
    comandos: [
      { comando: 'git commit -m "feat: <novedad>"', explica: 'Una función nueva' },
      { comando: 'git commit -m "fix: <arreglo>"', explica: 'La corrección de un error' },
      { comando: 'git commit -m "docs: <cambio>"', explica: 'Cambios en la documentación' },
      { comando: 'git commit -m "refactor: <cambio>"', explica: 'Ordenar el código sin cambiar lo que hace' },
      { comando: 'git commit -m "test: <prueba>"', explica: 'Añadir o corregir pruebas' },
      { comando: 'git commit -m "chore: <tarea>"', explica: 'Mantenimiento: dependencias, configuración' },
      { comando: 'git commit -m "feat!: <cambio>"', explica: 'Un cambio que rompe la compatibilidad' },
    ],
  },
];

// Los tres flujos de trabajo que compara el botón «Comparar flujos».
const FLUJOS = [
  {
    nombre: 'Gitflow',
    como: 'Dos ramas fijas, `main` y `develop`, y tres temporales: `feature`, `release` y `hotfix`.',
    conviene: 'publicas versiones con número y fecha, o mantienes varias a la vez: aplicaciones instaladas, aparatos, videojuegos.',
    evita: 'publicas a diario o el equipo es pequeño. Son muchas fusiones, y las ramas largas traen conflictos.',
  },
  {
    nombre: 'GitHub Flow',
    como: 'Solo `main` es fija. Cada cambio va en una rama corta, con pull request y revisión, y se publica al fusionar.',
    conviene: 'haces una web o un servicio, o estás empezando. Es el más sencillo con revisión.',
    evita: 'tienes que mantener varias versiones antiguas al mismo tiempo.',
  },
  {
    nombre: 'Trunk-based',
    como: 'Todos integran en `main` al menos una vez al día. Las ramas duran horas, y lo que no está listo se oculta con un interruptor en el código.',
    conviene: 'el equipo tiene experiencia, buenas pruebas automáticas y publica muchas veces.',
    evita: 'no hay pruebas automáticas: un fallo llegaría enseguida a todo el mundo.',
  },
];
