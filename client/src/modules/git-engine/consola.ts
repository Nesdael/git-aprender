// La consola: entiende la línea que escribes y ejecuta comandos básicos (ls, cat, echo...).
// Los que empiezan por "git" los pasa a comandos/.

import { existeCarpeta, nombreInvalido } from './carpetas';
import { COMANDOS_GIT, ejecutarGit } from './comandos';
import { separarLineas } from './diferencias';
import { tiene } from './repositorio';
import { bien, mal, masParecido, textoDe } from './respuestas';
import type { Comando, Git, Linea, Respuesta } from './tipos';

interface PalabraTexto {
  texto: string;
  conComillas?: boolean;
  operador?: undefined;
}
type Palabra = PalabraTexto | { operador: string; texto?: undefined };

export const COMANDOS_CONSOLA: Record<string, Comando> = {
  help: () => bien([
    'git ...              comandos de Git (escribe "git help")',
    'ls                   ver los archivos (con -a, también los ocultos)',
    'cat archivo          leer un archivo',
    'nano archivo         abrir un archivo en el editor',
    'touch archivo        crear un archivo vacío',
    'echo "texto" > a     escribir texto en un archivo (>> añade al final)',
    'rm archivo           borrar un archivo',
    'mkdir carpeta        crear una carpeta (con -p, también las de en medio)',
    'mv origen destino    mover o renombrar un archivo',
    'clear                limpiar la terminal',
  ]),

  pwd: () => bien(['/metro']),

  clear: () => ({ ...bien(), accion: { tipo: 'limpiar' } }),

  echo: (_, args) => bien([args.join(' ')]),

  ls(git, args) {
    const opciones = args.filter((a) => a.startsWith('-')).join('');
    const carpeta = args.find((a) => !a.startsWith('-'))?.replace(/^\.?\/|\/$/g, '');
    if (carpeta && !existeCarpeta(git, carpeta)) {
      return tiene(git.archivos, carpeta) ? bien([carpeta]) : noExiste('ls', carpeta);
    }
    const prefijo = carpeta ? `${carpeta}/` : '';
    const dentro = [...Object.keys(git.archivos), ...git.carpetas.map((c) => `${c}/`), ...(git.iniciado ? ['.git/'] : [])]
      .filter((n) => n.startsWith(prefijo) && n !== prefijo).map((n) => n.slice(prefijo.length));
    // De "a/b/c.txt" solo se enseña "a/"
    const nombres = [...new Set(dentro.map((n) => (n.includes('/') ? n.slice(0, n.indexOf('/') + 1) : n)))];
    return bien(nombres.sort().filter((n) => opciones.includes('a') || !n.startsWith('.')));
  },

  mkdir(git, args) {
    const conPadres = args.includes('-p');
    const nombres = args.filter((a) => a !== '-p').map((a) => a.replace(/^\.\/|\/$/g, ''));
    if (!nombres.length) return mal(['mkdir: falta el nombre de la carpeta'], 'Por ejemplo: `mkdir docs`.');
    for (const nombre of nombres) {
      const padre = nombre.split('/').slice(0, -1).join('/');
      if (!conPadres && !existeCarpeta(git, padre)) {
        return mal([`mkdir: no se puede crear «${nombre}»: No existe la carpeta ${padre}`], 'Con `mkdir -p` se crean también las carpetas de en medio.');
      }
      if (!conPadres && existeCarpeta(git, nombre)) return mal([`mkdir: la carpeta «${nombre}» ya existe`]);
      nombre.split('/').forEach((_, i, partes) => {
        const ruta = partes.slice(0, i + 1).join('/');
        if (!git.carpetas.includes(ruta)) git.carpetas.push(ruta);
      });
    }
    return bien();
  },

  mv(git, args) {
    if (args.length !== 2) return mal(['mv: hacen falta dos nombres'], 'La forma es `mv origen destino`.');
    const [origen, hacia] = args.map((a) => a.replace(/^\.\//, ''));
    if (!tiene(git.archivos, origen)) return noExiste('mv', origen);
    const carpeta = hacia.replace(/\/$/, '');
    const destino = existeCarpeta(git, carpeta) ? `${carpeta}/${origen.split('/').pop()}` : hacia;
    const problema = nombreInvalido(git, destino);
    if (problema) return problema;
    const texto = git.archivos[origen];
    delete git.archivos[origen];
    git.archivos[destino] = texto;
    return bien();
  },

  cat(git, args) {
    if (!args.length) return mal(['cat: falta el nombre del archivo'], 'Por ejemplo: `cat horarios.txt`.');
    const falta = args.find((n) => !tiene(git.archivos, n));
    if (falta !== undefined) return noExiste('cat', falta);
    return bien(args.flatMap((n) => separarLineas(git.archivos[n])));
  },

  touch(git, args) {
    if (!args.length) return mal(['touch: falta el nombre del archivo'], 'Por ejemplo: `touch notas.txt`.');
    for (const nombre of args) {
      const problema = nombreInvalido(git, nombre);
      if (problema) return problema;
    }
    for (const nombre of args) if (!tiene(git.archivos, nombre)) git.archivos[nombre] = '';
    return bien();
  },

  rm(git, args) {
    const recursivo = args.some((a) => /^-\w*r/i.test(a));
    const nombres = args.filter((a) => !a.startsWith('-')).flatMap((a) => {
      const carpeta = a.replace(/\/$/, '');
      return recursivo && existeCarpeta(git, carpeta) && carpeta ? Object.keys(git.archivos).filter((n) => n.startsWith(`${carpeta}/`)) : [a];
    });
    if (!nombres.length) return mal(['rm: falta el nombre del archivo']);
    if (nombres.some((n) => /^\.git(\/|$)/.test(n))) {
      return mal(['rm: .git está protegido en este simulador'],
        'Esa carpeta guarda todo el historial. Para empezar de cero usa el botón «Reiniciar».');
    }
    const falta = nombres.find((n) => !tiene(git.archivos, n));
    if (falta !== undefined) return noExiste('rm', falta);
    for (const nombre of nombres) delete git.archivos[nombre];
    return bien();
  },

  nano(git, args) {
    if (args.length !== 1) return mal(['nano: escribe el nombre de un archivo'], 'Por ejemplo: `nano horarios.txt`.');
    return nombreInvalido(git, args[0]) ?? { ...bien(), accion: { tipo: 'editar', archivo: args[0] } };
  },
};

const ALIAS: Record<string, string> = { ayuda: 'help', vim: 'nano', vi: 'nano', code: 'nano', dir: 'ls', cls: 'clear' };

const noExiste = (comando: string, nombre: string) => mal([`${comando}: ${nombre}: No existe el archivo`],
  'Escribe `ls` para ver los archivos que hay.');

// Separa la línea en palabras, respetando las comillas.
function separarPalabras(linea: string) {
  // Los celulares cambian "" por “” y -- por —. Lo dejamos como espera Git.
  const texto = linea.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/—/g, '--');
  const palabras: Palabra[] = [];
  let actual: PalabraTexto | null = null;
  let comilla: string | null = null;
  const cerrar = () => { if (actual) palabras.push(actual); actual = null; };

  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (comilla) {
      if (c === comilla) comilla = null;
      else if (c === '\\' && comilla === '"' && texto[i + 1] === '"') actual!.texto += texto[++i];
      else actual!.texto += c;
    } else if (c === '"' || c === "'") {
      comilla = c;
      actual ??= { texto: '' };
      actual.conComillas = true;
    } else if (/\s/.test(c)) {
      cerrar();
    } else if ('<>|;&'.includes(c)) {
      cerrar();
      const doble = '>&'.includes(c) && texto[i + 1] === c;
      if (doble) i++;
      palabras.push({ operador: doble ? c + c : c });
    } else {
      actual ??= { texto: '' };
      actual.texto += c;
    }
  }
  cerrar();
  return { palabras, sinCerrar: comilla !== null };
}

// *.txt -> todos los archivos que terminan en .txt
function expandirAsterisco(git: Git, palabra: PalabraTexto) {
  if (palabra.conComillas || !palabra.texto.includes('*')) return [palabra.texto];
  const patron = palabra.texto.split('*').map((t) => t.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
  const encontrados = Object.keys(git.archivos)
    .filter((n) => new RegExp(`^${patron}$`).test(n) && (!n.startsWith('.') || palabra.texto.startsWith('.')));
  return encontrados.length ? encontrados.sort() : [palabra.texto];
}

export function ejecutarLinea(git: Git, linea: string): Respuesta {
  const { palabras, sinCerrar } = separarPalabras(linea);
  if (sinCerrar) {
    return mal(['error: falta cerrar las comillas'], 'Abriste unas comillas y no las cerraste. Añade la que falta al final.');
  }
  const noVale = palabras.find((p) => ['<', '|', ';', '&'].includes(p.operador ?? ''));
  if (noVale) {
    return mal([`error: «${noVale.operador}» no está incluido en este simulador`], noVale.operador === '<'
      ? 'Si copiaste algo como `<archivo>`, cámbialo por el nombre real, sin los signos `<` y `>`.'
      : 'Escribe los comandos de uno en uno, o únelos con `&&`.');
  }

  // "a && b": b solo se ejecuta si a salió bien.
  const partes: Palabra[][] = [[]];
  for (const palabra of palabras) {
    if (palabra.operador === '&&') partes.push([]);
    else partes[partes.length - 1].push(palabra);
  }
  if (partes.length > 1 && partes.some((p) => !p.length)) {
    return mal(['error: falta un comando junto a «&&»']);
  }

  const lineas: Linea[] = [];
  let respuesta = bien();
  for (const parte of partes) {
    respuesta = ejecutarComando(git, parte);
    lineas.push(...respuesta.lineas);
    if (respuesta.error) break;
  }
  return { ...respuesta, lineas };
}

function ejecutarComando(git: Git, palabras: Palabra[]): Respuesta {
  // Redirección: comando > archivo
  const flecha = palabras.findIndex((p) => p.operador);
  let destino: string | null = null;
  let anadir = false;
  if (flecha !== -1) {
    if (palabras.length !== flecha + 2 || palabras[flecha + 1].operador || flecha === 0) {
      return mal(['error: no entiendo la redirección'], 'La forma es `echo "texto" > archivo.txt`.');
    }
    destino = palabras[flecha + 1].texto!;
    anadir = palabras[flecha].operador === '>>';
    palabras = palabras.slice(0, flecha);
    const problema = nombreInvalido(git, destino);
    if (problema) return problema;
  }

  const [comando, ...args] = palabras.flatMap((p) => expandirAsterisco(git, p as PalabraTexto));
  if (comando === undefined) return bien();

  let respuesta;
  if (comando === 'git') {
    respuesta = ejecutarGit(git, args);
  } else {
    const nombre = tiene(ALIAS, comando) ? ALIAS[comando] : comando;
    if (!tiene(COMANDOS_CONSOLA, nombre)) return comandoDesconocido(comando);
    respuesta = COMANDOS_CONSOLA[nombre](git, args);
  }

  if (destino !== null && !respuesta.error) {
    const texto = respuesta.lineas.map((l) => `${textoDe(l)}\n`).join('');
    git.archivos[destino] = (anadir ? git.archivos[destino] ?? '' : '') + texto;
    respuesta = { ...respuesta, lineas: [] };
  }
  return respuesta;
}

function comandoDesconocido(comando: string) {
  let consejo = 'Escribe `help` para ver los comandos disponibles.';
  if (comando === 'cd') consejo = 'Este simulador no cambia de carpeta. Escribe la ruta completa, por ejemplo `docs/notas.txt`.';
  else if (tiene(COMANDOS_GIT, comando)) consejo = `Los comandos de Git empiezan por git: \`git ${comando}\`.`;
  else if (comando !== comando.toLowerCase()) consejo = `Prueba en minúsculas: \`${comando.toLowerCase()}\`.`;
  else {
    const parecido = masParecido(comando, ['git', ...Object.keys(COMANDOS_CONSOLA)]);
    if (parecido) consejo = `¿Quisiste decir \`${parecido}\`?`;
  }
  return mal([`${comando}: comando no encontrado`], consejo);
}
