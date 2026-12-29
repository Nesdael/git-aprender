Quiero una página web interactiva y divertida para aprender Git, GitHub y Gitflow desde cero hasta un nivel en el que pueda trabajar en equipo. Debe sentirse como un juego: se aprende haciendo, no leyendo.

PARA QUIÉN
Alguien que está empezando como desarrollador. Todo en español, con lenguaje sencillo. Los comandos quedan en inglés, como son.

CÓMO SE JUEGA
- Una terminal simulada donde escribo comandos reales de git.
- Al lado, un dibujo del repositorio (commits, ramas, HEAD) que se actualiza y se anima con cada comando.
- Una vista de las tres zonas: directorio de trabajo, staging y repositorio, para ver cómo se mueven los archivos.
- Misiones cortas con una pequeña historia. Cada una explica la idea en pocas líneas, me pide hacerla y comprueba si quedó bien.
- Pistas si me atasco, mensajes de error que expliquen qué hice mal y un botón para reiniciar la misión.
- Puntos, barra de progreso e insignias. El progreso se guarda en localStorage.

CONTENIDO, EN ORDEN
1. Git básico: qué es, config, init, status, add, commit, log, diff, .gitignore.
2. Deshacer: restore, reset, revert, commit --amend, stash, reflog.
3. Ramas: branch, switch, checkout, merge, conflictos (resolverlos en un editor simulado), rebase, cherry-pick, tags.
4. Remotos y GitHub: remote, clone, push, fetch, pull, fork, issues, pull requests, code review, protección de ramas y una introducción a GitHub Actions. GitHub se simula dentro de la página.
5. Gitflow: main, develop, feature, release y hotfix, con una misión donde hago un ciclo completo. Explica también cuándo no conviene usarlo y compáralo con GitHub Flow y trunk-based.
6. Buenas prácticas: mensajes con Conventional Commits y errores comunes en equipo.

EXTRAS
- Un modo libre para probar cualquier comando.
- Retos tipo quiz entre niveles.
- Una chuleta de comandos con buscador.

TÉCNICO
- Frontend con React y TypeScript. Backend con Node.js.
- Código sencillo, que yo pueda entender.
- Que se vea bien en computador y en celular.

ARQUITECTURA MODULAR
Organizar por funcionalidad, no por tipo de archivo. Dos carpetas: client/ y server/.

client/src/
- app/: rutas y layout general.
- modules/
  - git-engine/: el git simulado en TypeScript puro, sin React.
  - terminal/
  - graph/: dibujo de commits y ramas, y las tres zonas.
  - missions/: panel, datos de misiones y validaciones.
  - progress/: puntos, insignias y ranking.
  - cheatsheet/
- shared/: componentes y utilidades que usen dos o más módulos.

server/src/
- modules/
  - users/
  - progress/
  - ranking/
- database/: conexión y migraciones.
Cada módulo tiene su module, controller, service y dto.

REGLAS DE MODULARIDAD
- Cada módulo del frontend guarda sus componentes, lógica y tipos, y expone lo público en su index.ts.
- Un módulo no importa archivos internos de otro, solo lo que exporta su index.ts.
- git-engine no depende de ningún otro módulo y tiene pruebas.
- Solo va a shared/ lo que ya se use en dos o más lugares.
- No crees módulos ni carpetas vacías "para después".

CÓMO TRABAJAR
- Primero muéstrame un plan corto y espera mi aprobación.
- Construye por etapas y empieza por la terminal, el dibujo y las dos primeras misiones para que yo las pruebe.
- Comprueba que cada misión se pueda completar antes de darla por terminada.
- No hagas commit ni push sin pedirme permiso.