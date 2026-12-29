// El GitHub simulado: repositorios, issues, pull requests y Actions.
// git.github es "internet": push copia commits hacia allí y fetch los trae.

import { combinarArchivos } from './diferencias';
import { ancestroComun, ancestros, crearId, esAncestro, leerConfig, tiene, type ConCommits } from './repositorio';
import type { Archivos, Git, Issue, Origen, Revision, PullRequest, Repo, Github, Comprobacion, ConError } from './tipos';

export const USUARIO = 'tu-usuario';

export function crearGithub(): Github {
  return { commits: {}, repos: {}, visible: null }; // visible: el repositorio que se ve en la página
}

export function crearRepo(git: Git, nombre: string, opciones: Partial<Repo> = {}): Repo {
  git.github ??= crearGithub();
  git.github.repos[nombre] = {
    nombre,
    principal: 'main',
    ramas: {},
    etiquetas: {},
    issues: [],            // { numero, titulo, texto, autor, abierto, comentarios }
    prs: [],               // { numero, titulo, texto, autor, estado, base, desde, revisiones }
    contador: 0,           // los issues y los pull requests comparten numeración
    proteccion: {},        // rama -> { pr, aprobacion, comprobaciones }
    ejecuciones: [],       // Actions: { commit, rama, evento }
    colaborador: true,     // ¿puedes hacer push?
    copiaDe: null,         // si es un fork, el original
    ...opciones,
  };
  git.github.visible ??= nombre;
  return git.github.repos[nombre];
}

// Crea un commit directamente en GitHub. "cambios" es archivo -> texto (null lo borra).
export function commitEnGithub(git: Git, repo: Repo, rama: string, { mensaje, cambios, archivos, autor = 'Vera <vera@villarama.dev>', padres }: { mensaje: string; cambios?: Record<string, string | null>; archivos?: Archivos; autor?: string; padres?: string[] }) {
  const { commits } = git.github!;
  const actual = commits[repo.ramas[rama]];
  const nuevos: Record<string, string | null> = archivos ? { ...archivos } : { ...actual?.archivos, ...cambios };
  for (const nombre of Object.keys(nuevos)) if (nuevos[nombre] === null) delete nuevos[nombre];
  const fecha = Date.now();
  const id = crearId(JSON.stringify([mensaje, nuevos, autor, fecha, Object.keys(commits).length, 'github']));
  commits[id] = { id, mensaje, padres: padres ?? (actual ? [actual.id] : []), archivos: nuevos as Archivos, autor, fecha };
  recibirEnGithub(repo, rama, id);
  return id;
}

export function recibirEnGithub(repo: Repo, rama: string, id: string) {
  repo.ramas[rama] = id;
  repo.ejecuciones.unshift({ commit: id, rama, evento: 'push' });
}

// Copia de un sitio a otro los commits que falten, siempre los padres primero.
export function copiarCommits(origen: ConCommits, destino: ConCommits, id: string) {
  const necesarios = ancestros(origen, id);
  for (const uno of Object.keys(origen.commits)) {
    if (necesarios.has(uno) && !tiene(destino.commits, uno)) destino.commits[uno] = origen.commits[uno];
  }
}

// Lee lo esencial de un workflow y ejecuta sus pasos sobre los archivos de un commit.
export function ejecutarWorkflow(ruta: string, texto: string, archivos: Archivos): Comprobacion {
  const nombre = /^name:\s*(.+)$/m.exec(texto)?.[1].trim() ?? ruta.split('/').pop()!;
  const falta = [['on:', /^on:/m], ['jobs:', /^jobs:/m], ['runs-on:', /^\s+runs-on:/m], ['steps:', /^\s+steps:/m]]
    .find(([, patron]) => !(patron as RegExp).test(texto));
  if (falta) return { nombre, ok: false, pasos: [{ texto: 'Leer el archivo', ok: false, salida: `Falta «${falta[0]}» en el workflow` }] };

  const pasos: Comprobacion['pasos'] = [];
  let descargado = false; // sin actions/checkout, la máquina empieza vacía
  for (const [, tipo, valor] of texto.matchAll(/^\s*-?\s*(uses|run):\s*(.+)$/gm)) {
    let ok = true;
    let salida = '';
    if (tipo === 'uses') {
      descargado ||= valor.startsWith('actions/checkout');
    } else {
      const visibles = descargado ? archivos : {};
      const buscar = /^grep\s+-q\s+"([^"]+)"\s+(\S+)$/.exec(valor.trim());
      const existe = /^test\s+-f\s+(\S+)$/.exec(valor.trim());
      if (buscar) {
        ok = (visibles[buscar[2]] ?? '').includes(buscar[1]);
        if (!ok) salida = tiene(visibles, buscar[2]) ? `No se encontró «${buscar[1]}» en ${buscar[2]}` : `No existe ${buscar[2]}`;
      } else if (existe) {
        ok = tiene(visibles, existe[1]);
        if (!ok) salida = `No existe ${existe[1]}`;
      } else if (!valor.trim().startsWith('echo')) salida = 'Este simulador no ejecuta este comando; lo da por bueno';
    }
    pasos.push({ texto: valor.trim(), ok, salida });
    if (!ok) break; // si un paso falla, los siguientes no se ejecutan
  }
  return { nombre, ok: pasos.every((p) => p.ok), pasos };
}

// Resultados de los workflows de un commit para "push" o "pull_request".
export function comprobaciones(git: Git, id: string, eventos: string[], rama: string): Comprobacion[] {
  const archivos = git.github!.commits[id]?.archivos ?? {};
  return Object.entries(archivos)
    .filter(([ruta]) => /^\.github\/workflows\/[^/]+\.ya?ml$/.test(ruta))
    .filter(([, texto]) => {
      const cuando = /^on:([\s\S]*?)(?=^\S|$(?![\s\S]))/m.exec(texto)?.[1];
      if (cuando === undefined) return true; // está mal escrito: que se vea el error
      const ramas = /branches:\s*\[(.*?)\]/.exec(cuando)?.[1].split(',').map((r) => r.trim());
      return eventos.some((e) => new RegExp(`\\b${e}\\b`).test(cuando)) && (!ramas || ramas.includes(rama));
    })
    .map(([ruta, texto]) => ejecutarWorkflow(ruta, texto, archivos));
}

export function crearIssue(repo: Repo, { titulo, texto = '', autor = USUARIO }: { titulo: string; texto?: string; autor?: string }): Issue | ConError {
  if (!titulo.trim()) return { error: 'Escribe un título.' };
  const issue: Issue = { numero: ++repo.contador, titulo: titulo.trim(), texto, autor, abierto: true, comentarios: [] };
  repo.issues.unshift(issue);
  return issue;
}

export const CIERRA_ISSUE = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+#(\d+)/i;

export const ramaDeOrigen = (git: Git, pr: Pick<PullRequest, 'desde'>): string | undefined => git.github!.repos[pr.desde.repo]?.ramas[pr.desde.rama];

export function crearPR(git: Git, repo: Repo, { titulo, texto = '', base = repo.principal, desde, autor = USUARIO }: { titulo: string; texto?: string; base?: string; desde: Origen; autor?: string }): PullRequest | ConError {
  const cabeza = ramaDeOrigen(git, { desde });
  if (!cabeza) return { error: 'Elige la rama que tiene tus cambios.' };
  if (desde.repo === repo.nombre && desde.rama === base) return { error: 'Las dos ramas son la misma. Elige otra en «compare».' };
  if (esAncestro(git.github!, cabeza, repo.ramas[base])) {
    return { error: `No hay nada que comparar: ${base} ya tiene todos los commits de ${desde.rama}.` };
  }
  if (repo.prs.some((p) => p.estado === 'abierto' && p.base === base && p.desde.repo === desde.repo && p.desde.rama === desde.rama)) {
    return { error: 'Ya hay un pull request abierto para esta rama.' };
  }
  if (!titulo.trim()) return { error: 'Escribe un título.' };
  const pr: PullRequest = { numero: ++repo.contador, titulo: titulo.trim(), texto, autor, estado: 'abierto', base, desde, revisiones: [] };
  repo.prs.unshift(pr);
  return pr;
}

// tipo: 'comentario', 'aprobado' o 'cambios'
export function revisarPR(git: Git, pr: PullRequest, { tipo, texto = '', autor = USUARIO }: { tipo: Revision['tipo']; texto?: string; autor?: string }): PullRequest | ConError {
  if (tipo !== 'comentario' && autor === pr.autor) return { error: 'No puedes aprobar ni rechazar tu propio pull request.' };
  if (tipo !== 'aprobado' && !texto.trim()) return { error: 'Escribe un comentario que explique qué piensas.' };
  pr.revisiones.push({ tipo, texto, autor, commit: ramaDeOrigen(git, pr) });
  return pr;
}

export interface EstadoPR {
  cabeza: string;
  base: string;
  antes: Archivos;
  despues: Archivos;
  checks: Comprobacion[];
  motivos: string[];          // por qué no se puede fusionar todavía
  union: { archivos: Archivos; conflictos: string[] };
  conflictos: string[];
  aprobado: boolean;
  cambiosPedidos: boolean;
  commits: string[];
}

// Todo lo que GitHub calcula para decidir si un pull request se puede fusionar.
export function estadoPR(git: Git, repo: Repo, pr: PullRequest): EstadoPR {
  const github = git.github!;
  const cabeza = pr.final?.cabeza ?? ramaDeOrigen(git, pr);
  const base = pr.final?.base ?? repo.ramas[pr.base];
  if (!cabeza) {
    return {
      cabeza: '', base: '', antes: {}, despues: {}, checks: [], motivos: ['La rama de origen se borró.'], union: { archivos: {}, conflictos: [] },
      conflictos: [], aprobado: false, cambiosPedidos: false, commits: [],
    };
  }
  const comun = ancestroComun(github, cabeza, base);
  const enBase = ancestros(github, base);
  const antes = github.commits[comun ?? '']?.archivos ?? {};
  const despues = github.commits[cabeza].archivos;
  const union = combinarArchivos(antes, github.commits[base].archivos, despues, pr.desde.rama);
  const checks = comprobaciones(git, cabeza, ['push', 'pull_request'], pr.base);

  // De cada persona cuenta su última opinión.
  const opiniones: Record<string, Revision['tipo']> = {};
  for (const r of pr.revisiones) if (r.tipo !== 'comentario') opiniones[r.autor] = r.tipo;
  const votos = Object.values(opiniones);
  const regla = repo.proteccion[pr.base] ?? {};
  const motivos = [];
  if (union.conflictos.length) motivos.push(`Hay conflictos con ${pr.base} en ${union.conflictos.join(', ')}. Resuélvelos en tu computador y haz push.`);
  if (regla.aprobacion && !votos.includes('aprobado')) motivos.push('Falta la aprobación de otra persona.');
  if (regla.aprobacion && votos.includes('cambios')) motivos.push('Alguien pidió cambios.');
  if (regla.comprobaciones && checks.some((c) => !c.ok)) motivos.push('Las comprobaciones automáticas fallaron.');
  return {
    cabeza, base, antes, despues, checks, motivos, union,
    conflictos: union.conflictos,
    aprobado: votos.includes('aprobado') && !votos.includes('cambios'),
    cambiosPedidos: votos.includes('cambios'),
    commits: Object.keys(github.commits).filter((id) => ancestros(github, cabeza).has(id) && !enBase.has(id)),
  };
}

export type MetodoFusion = 'merge' | 'squash' | 'rebase';

// metodo: 'merge' (commit de fusión), 'squash' (todo en un commit) o 'rebase' (uno a uno)
export function fusionarPR(git: Git, repo: Repo, pr: PullRequest, metodo: MetodoFusion = 'merge'): PullRequest | ConError {
  const estado = estadoPR(git, repo, pr);
  if (pr.estado !== 'abierto') return { error: 'Este pull request ya está cerrado.' };
  if (!repo.colaborador) return { error: 'Solo el equipo del proyecto puede fusionar.' };
  if (estado.motivos.length) return { error: estado.motivos[0] };
  const github = git.github!;
  const autor = `${leerConfig(git, 'user.name') ?? USUARIO} <${leerConfig(git, 'user.email') ?? ''}>`;
  const comun = ancestroComun(github, estado.cabeza, estado.base);

  if (metodo === 'merge') {
    commitEnGithub(git, repo, pr.base, {
      mensaje: `Merge pull request #${pr.numero} from ${pr.desde.repo.split('/')[0]}/${pr.desde.rama}\n\n${pr.titulo}`,
      archivos: estado.union.archivos, autor, padres: [estado.base, estado.cabeza],
    });
  } else if (metodo === 'squash') {
    commitEnGithub(git, repo, pr.base, { mensaje: `${pr.titulo} (#${pr.numero})`, archivos: estado.union.archivos, autor });
  } else {
    for (const id of estado.commits) {
      const commit = github.commits[id];
      if (commit.padres.length > 1) continue;
      const { archivos } = combinarArchivos(github.commits[commit.padres[0]]?.archivos ?? {},
        github.commits[repo.ramas[pr.base]].archivos, commit.archivos, '');
      commitEnGithub(git, repo, pr.base, { mensaje: commit.mensaje, archivos, autor: commit.autor });
    }
  }
  pr.estado = 'fusionado';
  pr.final = { cabeza: estado.cabeza, base: estado.base, comun };

  cerrarIssues(repo, pr);
  return pr;
}

// "Closes #3" en la descripción cierra el issue 3 cuando el pull request entra en la rama principal.
export function cerrarIssues(repo: Repo, pr: PullRequest) {
  if (pr.estado !== 'fusionado' || pr.base !== repo.principal) return;
  for (const [, numero] of `${pr.titulo} ${pr.texto}`.matchAll(new RegExp(CIERRA_ISSUE, 'gi'))) {
    const issue = repo.issues.find((i) => i.numero === Number(numero));
    if (issue) issue.abierto = false;
  }
}

export function editarPR(repo: Repo, pr: PullRequest, texto: string) {
  pr.texto = texto;
  cerrarIssues(repo, pr);
  return pr;
}

export function crearFork(git: Git, repo: Repo): Repo | ConError {
  const nombre = `${USUARIO}/${repo.nombre.split('/')[1]}`;
  if (git.github!.repos[nombre]) return { error: 'Ya tienes un fork de este repositorio.' };
  const fork = crearRepo(git, nombre, {
    ramas: { ...repo.ramas }, etiquetas: { ...repo.etiquetas }, principal: repo.principal, copiaDe: repo.nombre,
  });
  git.github!.visible = nombre;
  return fork;
}

export const urlDe = (nombre: string) => `https://github.com/${nombre}.git`;

export function repoDeUrl(git: Git, url: string): Repo | null {
  const nombre = /^(?:https:\/\/github\.com\/|git@github\.com:)([\w.-]+\/[\w.-]+?)(?:\.git)?\/?$/.exec(url)?.[1];
  return nombre && git.github ? git.github.repos[nombre] ?? null : null;
}
