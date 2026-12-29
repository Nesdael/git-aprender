// Lo que comparten las misiones: textos y preguntas sobre el estado del repositorio.

import {
  CIERRA_ISSUE, commitActual, commitEnGithub, crearRepo, historia, USUARIO, type Archivos, type Git, type PullRequest, type Repo, type Revision,
} from '../../git-engine';

export const HORARIOS = `LINEA 1 - HORARIOS
Primer tren: 05:30
Ultimo tren: 23:45
Frecuencia: cada 6 minutos
`;

// ¿Se ha ejecutado ya este comando de git?
export const usado = (git: Git, comando: string) => git.registro.some((r) => r === comando || r.startsWith(`${comando} `));
export const guardado = (git: Git): Archivos => commitActual(git)?.archivos ?? {};
export const archivosEn = (git: Git, rama: string): Archivos => git.commits[git.ramas[rama]]?.archivos ?? {};
export const commitsConDosPadres = (git: Git) => historia(git).filter((c) => c.padres.length > 1).length;
export const mensajeActual = (git: Git) => commitActual(git)?.mensaje ?? '';

// ---------- Para las misiones con GitHub ----------

export const EQUIPO = 'villarama/metro';
export const MIO = `${USUARIO}/metro`;
export const enGithub = (git: Git, nombre: string) => git.github!.repos[nombre];
export const archivosGithub = (git: Git, nombre: string, rama = 'main'): Archivos =>
  git.github!.commits[enGithub(git, nombre)?.ramas[rama]]?.archivos ?? {};
export const otrasRamas = (ramas: Record<string, string>) => Object.keys(ramas).filter((r) => r !== 'main');
export const mainAlDia = (git: Git, nombre: string) => git.ramas.main !== undefined && git.ramas.main === enGithub(git, nombre).ramas.main;
export const cierraIssue = (pr: PullRequest) => CIERRA_ISSUE.test(`${pr.titulo} ${pr.texto}`);
export const veraDijo = (pr: PullRequest, tipo: Revision['tipo']) => pr.revisiones.filter((r) => r.autor === 'vera').pop()?.tipo === tipo;

// Un repositorio de GitHub con dos commits.
export function sembrarRepo(git: Git, nombre: string, opciones?: Partial<Repo>) {
  const repo = crearRepo(git, nombre, opciones);
  commitEnGithub(git, repo, 'main', { mensaje: 'Agrega los horarios', cambios: { 'horarios.txt': HORARIOS } });
  commitEnGithub(git, repo, 'main', { mensaje: 'Agrega las tarifas', cambios: { 'tarifas.txt': '1 viaje: 2 monedas\n' } });
  return repo;
}
