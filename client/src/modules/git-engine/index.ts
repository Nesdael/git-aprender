// Lo público del motor: el Git simulado en TypeScript puro, sin pantalla.

export { ejecutarLinea, COMANDOS_CONSOLA } from './consola';
export { COMANDOS_GIT } from './comandos';
export {
  ancestros, commitActual, crearGit, esAncestro, esIgnorado, estadoArchivos, hayCambios, historia, leerConfig, tiene, tieneMarcas,
} from './repositorio';
export { lineasDiff } from './diferencias';
export { plural } from './respuestas';
export {
  CIERRA_ISSUE, commitEnGithub, comprobaciones, crearFork, crearIssue, crearPR, crearRepo, editarPR, estadoPR, fusionarPR, ramaDeOrigen,
  repoDeUrl, revisarPR, urlDe, USUARIO,
} from './github';
export type { EstadoPR, MetodoFusion } from './github';
export type {
  Archivos, Commit, Comprobacion, ConError, Git, Issue, Linea, Origen, Proteccion, PullRequest, Repo, Respuesta, Revision,
} from './tipos';
