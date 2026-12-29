// Reúne todos los comandos de Git y ejecuta el que se pida.

import { comandosBasicos } from './basicos';
import { comandosDeshacer } from './deshacer';
import { comandosRamas } from './ramas';
import { comandosRemotos } from './remotos';
import { tiene } from '../repositorio';
import { bien, mal, masParecido } from '../respuestas';
import type { Git, Respuesta, Comando } from '../tipos';

export const COMANDOS_GIT: Record<string, Comando> = {
  ...comandosBasicos, ...comandosDeshacer, ...comandosRamas, ...comandosRemotos,
};

// Comandos reales que no están en el juego: se avisa en vez de fingir.
export const GIT_NO_INCLUIDOS = ['bisect', 'blame', 'clean', 'describe', 'flow', 'gc', 'grep', 'shortlog', 'submodule', 'worktree'];

export function ejecutarGit(git: Git, args: string[]): Respuesta {
  const [comando, ...resto] = args;

  if (!comando || comando === 'help' || comando === '--help') {
    return bien(['Comandos de git que puedes usar por ahora:', `  ${Object.keys(COMANDOS_GIT).join(', ')}`]);
  }
  if (comando === '--version' || comando === '-v') return bien(['git version 2.47.0 (simulado)']);

  if (!tiene(COMANDOS_GIT, comando)) {
    if (GIT_NO_INCLUIDOS.includes(comando)) {
      return mal([`git ${comando}: no está incluido en este simulador`], comando === 'flow'
        ? '`git flow` es una extensión que se instala aparte. Aquí haces los mismos pasos a mano, para entenderlos.'
        : 'El comando existe en Git, pero no hace falta para estas misiones.');
    }
    const parecido = masParecido(comando, [...Object.keys(COMANDOS_GIT), ...GIT_NO_INCLUIDOS]);
    return mal([`git: '${comando}' no es un comando de git. Mira 'git --help'.`],
      parecido ? `¿Quisiste decir \`git ${parecido}\`?` : 'Escribe `git help` para ver los comandos disponibles.');
  }

  if (!git.iniciado && !['init', 'config', 'clone'].includes(comando)) {
    return mal(['fatal: no es un repositorio git (ni ninguno de los directorios superiores): .git'],
      'Git todavía no vigila esta carpeta. Créale un repositorio con `git init`.');
  }

  const respuesta = COMANDOS_GIT[comando](git, resto);
  // Un git diff vacío no cuenta: el jugador todavía no ha visto nada.
  if ((!respuesta.error || respuesta.conflicto) && !(comando === 'diff' && !respuesta.lineas.length)) git.registro.push(args.join(' '));
  if (respuesta.rechazado) git.registro.push('push-rechazado');
  return respuesta;
}
