// Contenido del juego. Para añadir una misión, copia una y cambia sus datos.
// El texto entre `acentos graves` se muestra como código.
//
// Cada objetivo tiene:
//   texto     lo que hay que hacer
//   idea      la explicación corta
//   pista     una ayuda que no da la respuesta completa
//   solucion  el comando exacto (es la última pista, y pruebas.js lo usa para comprobar la misión)
//   cumplido  mira el estado de git y dice si ya está hecho
//   hacer     (opcional) para lo que se hace en la página de GitHub; ver misiones-equipo.js
//   permanente  (opcional) una vez hecho, sigue hecho aunque el estado cambie después

const NIVELES = [
  { numero: 1, titulo: 'Git básico' },
  { numero: 2, titulo: 'Deshacer' },
  { numero: 3, titulo: 'Ramas' },
  { numero: 4, titulo: 'Remotos y GitHub' },
  { numero: 5, titulo: 'Gitflow' },
  { numero: 6, titulo: 'Buenas prácticas' },
];

// Ayudas para comprobar objetivos.
const usado = (git, comando) => git.registro.some((r) => r === comando || r.startsWith(`${comando} `));
const guardado = (git) => commitActual(git)?.archivos ?? {};
const archivosEn = (git, rama) => git.commits[git.ramas[rama]]?.archivos ?? {};
const commitsConDosPadres = (git) => historia(git).filter((c) => c.padres.length > 1).length;
const mensajeActual = (git) => commitActual(git)?.mensaje ?? '';

const HORARIOS = `LINEA 1 - HORARIOS
Primer tren: 05:30
Ultimo tren: 23:45
Frecuencia: cada 6 minutos
`;

const MISIONES = [
  {
    id: 'primer-dia',
    nivel: 1,
    titulo: 'Primer día en el metro',
    historia: 'Empiezas a programar para el Metro de Villa Rama. Aquí todo se guarda con Git: ' +
      'una herramienta que recuerda cada versión de tu proyecto, para volver atrás y trabajar en equipo.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [],
    objetivos: [
      {
        texto: 'Dile a Git cómo te llamas',
        idea: 'Todo lo que guardes llevará tu firma. `git config --global` cambia un ajuste en tu computador. ' +
          'Primero va el ajuste, `user.name`, y después su valor entre comillas.',
        pista: 'La forma es: `git config --global ajuste "valor"`',
        solucion: 'git config --global user.name "Alex"',
        cumplido: (git) => Boolean(leerConfig(git, 'user.name')),
      },
      {
        texto: 'Dile también tu correo',
        idea: 'Es el mismo comando con otro ajuste: `user.email`. Puedes inventarlo, no sale de esta página.',
        pista: 'Pulsa la flecha ↑ para recuperar el comando anterior y cambia el ajuste y el valor.',
        solucion: 'git config --global user.email "alex@villarama.dev"',
        cumplido: (git) => /.@./.test(leerConfig(git, 'user.email') ?? ''),
      },
      {
        texto: 'Convierte la carpeta en un repositorio',
        idea: 'Hasta ahora es una carpeta normal. `git init` crea dentro una carpeta oculta, `.git`, ' +
          'donde se guardará todo el historial.',
        pista: 'Son solo dos palabras: `git` y la abreviatura de «inicializar».',
        solucion: 'git init',
        cumplido: (git) => git.iniciado,
      },
      {
        texto: 'Pregúntale a Git cómo está todo',
        idea: '`git status` te dice en qué rama estás y qué archivos han cambiado. Es el comando que más usarás.',
        pista: '«Estado» en inglés es `status`.',
        solucion: 'git status',
        cumplido: (git) => usado(git, 'status'),
      },
    ],
    final: 'Ya tienes un repositorio. Git ve `horarios.txt`, pero dice «sin seguimiento»: todavía no lo guarda. Eso lo harás en la próxima misión.',
  },

  {
    id: 'primera-estacion',
    nivel: 1,
    titulo: 'La primera estación',
    historia: 'Vera, tu compañera de equipo, necesita los horarios guardados antes de que abra el metro. ' +
      'En la carpeta también hay unos chismes de la oficina que nadie más debería ver.',
    archivos: {
      'horarios.txt': HORARIOS,
      'chismes.txt': 'Dicen que el jefe se queda dormido\ny se pasa de estacion todos los lunes.\n',
    },
    comandos: ['git init'],
    objetivos: [
      {
        texto: 'Mira qué archivos hay pendientes',
        idea: 'Antes de guardar, conviene mirar. Los archivos «sin seguimiento» son los que Git todavía no conoce.',
        pista: 'Es el último comando que usaste en la misión anterior.',
        solucion: 'git status',
        cumplido: (git) => usado(git, 'status'),
      },
      {
        texto: 'Prepara solo horarios.txt',
        idea: 'Git no guarda todo de golpe: tú eliges. `git add` lleva un archivo al staging, ' +
          'el andén donde espera lo que irá en el próximo commit.',
        pista: 'Después de `git add` escribe el nombre del archivo que quieres preparar.',
        solucion: 'git add horarios.txt',
        cumplido: (git) => tiene(git.staging, 'horarios.txt') && !tiene(git.staging, 'chismes.txt'),
      },
      {
        texto: 'Guárdalo en un commit',
        idea: 'Un commit es una foto de lo que hay en el staging, con un mensaje que la explica. ' +
          'Se hace con `git commit -m` y el mensaje entre comillas.',
        pista: 'La forma es: `git commit -m "qué cambiaste"`',
        solucion: 'git commit -m "Agrega los horarios de la linea 1"',
        cumplido: (git) => {
          const archivos = commitActual(git)?.archivos ?? {};
          return tiene(archivos, 'horarios.txt') && !tiene(archivos, 'chismes.txt');
        },
      },
      {
        texto: 'Mira el historial',
        idea: '`git log` muestra los commits: quién, cuándo y por qué. El código largo es el nombre único de cada commit.',
        pista: '«Registro» en inglés es `log`.',
        solucion: 'git log',
        cumplido: (git) => usado(git, 'log'),
      },
    ],
    // Se muestra cuando el jugador se desvía, para que sepa cómo volver.
    aviso(git) {
      if (tiene(commitActual(git)?.archivos ?? {}, 'chismes.txt')) {
        return '¡Los chismes quedaron dentro del commit! Pulsa «Reiniciar misión» e inténtalo preparando solo `horarios.txt`.';
      }
      if (tiene(git.staging, 'chismes.txt')) {
        return 'También preparaste `chismes.txt`. Sácalo del staging con `git rm --cached chismes.txt`: el archivo seguirá en tu carpeta.';
      }
      return '';
    },
    final: 'Hiciste el recorrido completo: directorio de trabajo → staging → repositorio. Lo repetirás todos los días.',
  },

  {
    id: 'que-cambio',
    nivel: 1,
    titulo: '¿Qué cambió?',
    historia: 'Los domingos el metro pasa con menos frecuencia y nadie lo avisa en los horarios. ' +
      'Vera te pide que lo añadas y que revises bien antes de guardar.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: ['git init', 'git add .', 'git commit -m "Agrega los horarios de la linea 1"'],
    objetivos: [
      {
        texto: 'Añade una línea a horarios.txt',
        idea: 'Toca `horarios.txt` en el directorio de trabajo para abrirlo en el editor. ' +
          'También puedes añadir una línea desde la terminal con `echo "texto" >> archivo`.',
        pista: 'Con dos flechas, `>>`, el texto se añade al final. Con una sola, `>`, reemplaza todo el archivo.',
        solucion: 'echo "Domingos: cada 12 minutos" >> horarios.txt',
        cumplido: (git) => tiene(git.archivos, 'horarios.txt') && git.archivos['horarios.txt'] !== HORARIOS,
      },
      {
        texto: 'Revisa lo que cambiaste',
        idea: '`git diff` compara tu carpeta con el staging. En verde y con `+` va lo añadido; en rojo y con `-`, lo quitado.',
        pista: '«Diff» viene de «diferencia». No hace falta añadir nada más.',
        solucion: 'git diff',
        permanente: true,
        cumplido: (git) => git.registro.some((r) => r.startsWith('diff') && !/--(staged|cached)/.test(r)),
      },
      {
        texto: 'Prepáralo y revísalo otra vez',
        idea: 'Después de `git add`, `git diff` sale vacío. Para ver lo que está en el staging se usa `git diff --staged`.',
        pista: 'Son dos comandos: primero `git add` con el archivo y luego `git diff --staged`.',
        solucion: 'git add horarios.txt && git diff --staged',
        permanente: true,
        cumplido: (git) => git.registro.some((r) => /^diff.*--(staged|cached)/.test(r)),
      },
      {
        texto: 'Guarda el cambio en un commit',
        idea: 'Ya sabes exactamente qué vas a guardar. Escribe un mensaje que lo cuente.',
        pista: 'Igual que en la misión anterior: `git commit -m "qué cambiaste"`',
        solucion: 'git commit -m "Agrega la frecuencia de los domingos"',
        cumplido: (git) => historia(git).length > 1,
      },
    ],
    aviso(git, logrados) {
      if (historia(git).length > 1 && !logrados[2]) {
        return 'Hiciste el commit antes de revisar. Pulsa «Reiniciar misión» para practicar los dos `git diff`.';
      }
      if (!logrados[1] && estadoArchivos(git).preparados.length) {
        return 'Ya preparaste el cambio, por eso `git diff` sale vacío. Sácalo del staging con `git restore --staged horarios.txt` y míralo.';
      }
      return '';
    },
    final: 'Revisar con `git diff` antes de cada commit evita muchos errores. En el dibujo hay ahora dos estaciones unidas.',
  },

  {
    id: 'no-viaja',
    nivel: 1,
    titulo: 'Lo que no viaja',
    historia: 'En la carpeta hay una contraseña y un registro que la máquina llena sola. ' +
      'Ninguno debe acabar en el repositorio: lo que entra en el historial es muy difícil de borrar.',
    archivos: {
      'plano.txt': 'Norte - Centro - Mercado - Sur\n',
      'claves.env': 'CLAVE_TAQUILLA=tren123\n',
      'errores.log': '08:01 puerta atascada\n08:02 puerta atascada\n',
    },
    comandos: ['git init'],
    objetivos: [
      {
        texto: 'Haz que Git ignore claves.env',
        idea: 'Crea un archivo llamado `.gitignore`, con el punto delante. Cada línea es un nombre que Git no debe mirar.',
        pista: 'Puedes usar `nano .gitignore`, o `echo "nombre" > .gitignore`.',
        solucion: 'echo "claves.env" > .gitignore',
        cumplido: (git) => esIgnorado(git, 'claves.env'),
      },
      {
        texto: 'Ignora también todos los .log',
        idea: 'El asterisco significa «cualquier cosa»: `*.log` sirve para todos los archivos que terminan en .log.',
        pista: 'Añade otra línea sin borrar la primera: en `echo` usa dos flechas, `>>`.',
        solucion: 'echo "*.log" >> .gitignore',
        cumplido: (git) => esIgnorado(git, 'errores.log') && esIgnorado(git, 'otro.log'),
      },
      {
        texto: 'Prepara todo lo demás de una vez',
        idea: 'Con `git add .` preparas todos los archivos de la carpeta. Los ignorados se quedan fuera, así que ahora es seguro.',
        pista: 'El punto significa «esta carpeta».',
        solucion: 'git add .',
        cumplido: (git) => tiene(git.staging, 'plano.txt') && tiene(git.staging, '.gitignore') &&
          !tiene(git.staging, 'claves.env') && !tiene(git.staging, 'errores.log'),
      },
      {
        texto: 'Guárdalo en un commit',
        idea: 'El `.gitignore` también se guarda, para que todo el equipo ignore lo mismo.',
        pista: 'La forma es: `git commit -m "qué hiciste"`',
        solucion: 'git commit -m "Agrega el plano y el gitignore"',
        cumplido: (git) => tiene(guardado(git), 'plano.txt') && tiene(guardado(git), '.gitignore') &&
          !tiene(guardado(git), 'claves.env') && !tiene(guardado(git), 'errores.log'),
      },
    ],
    aviso(git) {
      if (tiene(guardado(git), 'claves.env')) {
        return '¡La contraseña quedó en el historial! En la vida real habría que cambiarla. Aquí, pulsa «Reiniciar misión».';
      }
      for (const nombre of ['claves.env', 'errores.log']) {
        if (tiene(git.staging, nombre)) {
          return `\`${nombre}\` está en el staging, y \`.gitignore\` no actúa sobre lo que Git ya sigue. Sácalo con \`git rm --cached ${nombre}\`.`;
        }
      }
      if (esIgnorado(git, 'errores.log') && !esIgnorado(git, 'claves.env')) {
        return 'Falta `claves.env` en el `.gitignore`. Si usaste una sola flecha, `>`, se reemplazó lo que había.';
      }
      return '';
    },
    final: 'Recuerda: `.gitignore` solo funciona con archivos que Git todavía no sigue. Por eso conviene crearlo al empezar.',
  },

  {
    id: 'detective',
    nivel: 1,
    titulo: 'Detective del historial',
    historia: 'Anoche decenas de pasajeros perdieron el último tren: alguien cambió la hora en los horarios. ' +
      'El historial guarda la respuesta.',
    archivos: { 'horarios.txt': HORARIOS },
    comandos: [
      'git init', 'git add .', 'git commit -m "Agrega los horarios"',
      `echo "${HORARIOS.trim().replace('23:45', '21:00')}" > horarios.txt`, 'git commit -am "Ajusta detalles"',
      'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"',
    ],
    objetivos: [
      {
        texto: 'Mira el historial resumido',
        idea: '`git log --oneline` muestra un commit por línea, con el más reciente arriba.',
        pista: 'Es `git log` con una opción que significa «una línea».',
        solucion: 'git log --oneline',
        cumplido: (git) => git.registro.some((r) => r.startsWith('log') && r.includes('--oneline')),
      },
      {
        texto: 'Abre el commit sospechoso',
        idea: '«Ajusta detalles» no explica nada. Ábrelo con `git show` y su código, o con `HEAD~1`, que significa «el anterior al actual».',
        pista: 'Copia los 7 caracteres del código que sale junto a «Ajusta detalles»: `git show codigo`.',
        solucion: 'git show HEAD~1',
        cumplido: (git) => git.vistos.includes(historia(git).find((c) => c.mensaje === 'Ajusta detalles')?.id),
      },
      {
        texto: 'Compara el primer commit con el último',
        idea: '`git diff` también compara dos commits: primero el antiguo y después el nuevo. El actual es `HEAD` y el primero, `HEAD~2`.',
        pista: 'La forma es: `git diff antiguo nuevo`',
        solucion: 'git diff HEAD~2 HEAD',
        cumplido: (git) => git.registro.some((r) => /^diff \S+(\.\.|\s+)\S+$/.test(r)),
      },
    ],
    final: 'Encontraste el cambio: de 23:45 a 21:00. También viste por qué importa el mensaje: «Ajusta detalles» no ayudó a nadie.',
  },

  // ---------- Nivel 2: deshacer ----------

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
  },
  // ---------- Nivel 3: ramas ----------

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
        ? 'La línea 2 acabó en `main`: el tren no estaba en la otra rama. Pulsa «Reiniciar misión».' : '';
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
        idea: '`git log --oneline --graph --all` dibuja la historia con letras. En un proyecto real no tendrás el plano de la derecha.',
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
        cumplido: (git) => Boolean(git.fusion) && !git.fusion.conflictos.length && !tieneMarcas(git.staging['horarios.txt']),
      },
      {
        texto: 'Termina la fusión',
        idea: 'Falta el commit que une las dos ramas. Aquí puedes escribir solo `git commit`, porque Git ya propone un mensaje.',
        pista: 'Un commit normal, con mensaje o sin él.',
        solucion: 'git commit',
        cumplido: (git) => commitActual(git).padres.length === 2 && !tieneMarcas(guardado(git)['horarios.txt']),
      },
    ],
    aviso(git, logrados) {
      const unido = commitActual(git).padres.length === 2;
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
        idea: '`git switch --detach commit` lleva el tren a un commit concreto, sin rama. HEAD queda «suelto»: sirve para mirar el pasado.',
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
  },
];

// El modo libre es una misión sin objetivos.
const MODO_LIBRE = {
  id: 'libre',
  libre: true,
  titulo: 'Modo libre',
  historia: 'Aquí no hay misión: prueba lo que quieras. No puedes romper nada, y tu repositorio se guarda en este navegador.',
  archivos: { 'horarios.txt': HORARIOS },
  github: (git) => { crearRepo(git, MIO); sembrarRepo(git, EQUIPO); }, // uno tuyo vacío y uno del equipo
  comandos: [],
  objetivos: [],
  ideas: [
    'Crea dos ramas, cambia la misma línea en ambas y provoca un conflicto.',
    'Haz un `git reset --hard` y rescata el commit con `git reflog`.',
    'Une una rama con `merge`, deshazlo y repítelo con `rebase`. Compara los dibujos.',
    'Sube tu repositorio a GitHub, protege `main` y abre un pull request.',
  ],
};

const EJEMPLO_LIBRE = {
  ...MODO_LIBRE,
  comandos: [
    'git init', 'git add .', 'git commit -m "Agrega los horarios"',
    'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"', 'git tag v1.0',
    'git switch -c linea-2', 'echo "Puerto - Centro - Estadio" > linea2.txt', 'git add .', 'git commit -m "Dibuja la linea 2"',
    'git switch main', 'echo "Domingos: cada 12 minutos" >> horarios.txt', 'git commit -am "Agrega los domingos"',
    'git remote add origin https://github.com/tu-usuario/metro.git', 'git push -u origin main linea-2',
  ],
};

// Dice qué objetivos están hechos. "logrados" es el resultado de la vez anterior:
// sirve para recordar los permanentes, que solo cuentan si los de antes ya están.
function revisarObjetivos(mision, git, logrados = []) {
  const resultado = [];
  mision.objetivos.forEach((objetivo, i) => {
    if (!objetivo.permanente) resultado[i] = objetivo.cumplido(git);
    else resultado[i] = Boolean(logrados[i]) || (resultado.every(Boolean) && objetivo.cumplido(git));
  });
  return resultado;
}

// Deja un repositorio listo para empezar la misión.
function prepararMision(mision, nombre = 'Alex') {
  const git = crearGit();
  git.archivos = { ...mision.archivos };
  if (mision.comandos.length || mision.nivel > 1) {
    git.config.global = { 'user.name': nombre, 'user.email': 'tu@villarama.dev' };
  }
  mision.github?.(git);
  for (const comando of mision.comandos) ejecutarLinea(git, comando);
  mision.despues?.(git);
  git.registro = [];
  git.vistos = [];
  return git;
}

const PUNTOS_MISION = 100;
const COSTE_PISTA = 10;
const calcularPuntos = (pistas) => Math.max(40, PUNTOS_MISION - pistas * COSTE_PISTA);
