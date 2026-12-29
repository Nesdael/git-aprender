// Nivel 1: Git básico.

import { commitActual, esIgnorado, estadoArchivos, historia, leerConfig, tiene } from '../../git-engine';
import type { Mision } from '../tipos';
import { guardado, HORARIOS, usado } from './ayudas';

export const NIVEL_1: Mision[] = [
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
        cumplido: (git) => git.vistos.includes(historia(git).find((c) => c.mensaje === 'Ajusta detalles')?.id ?? ''),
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
  }
];
