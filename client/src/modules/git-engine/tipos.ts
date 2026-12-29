// Los tipos del Git simulado. Todo son datos simples: se pueden copiar y guardar como JSON.

export type Archivos = Record<string, string>; // nombre -> contenido

export interface Commit {
  id: string;
  mensaje: string;
  padres: string[];
  archivos: Archivos;
  autor: string;
  fecha: number;
}

// HEAD está en una rama o, si está suelto, en un commit.
export type Cabeza = { rama: string; commit?: undefined } | { rama?: undefined; commit: string };

export interface Etiqueta {
  id: string;
  mensaje: string | null;
}

export interface Lado {
  nuestro?: string;
  suyo?: string;
}

export interface RebasePendiente {
  HEAD: Cabeza;
  pendientes: string[];
}

// Lo que quedó a medias por un conflicto.
export interface Fusion {
  tipo: 'merge' | 'rebase' | 'cherry-pick' | 'revert' | 'stash';
  conflictos: string[];                                   // archivos que faltan por resolver
  lados: Record<string, Lado>;
  antes?: { archivos: Archivos; staging: Archivos };      // para poder cancelar con --abort
  mensaje?: string;
  autor?: string;
  otroPadre?: string;
  accion?: string;
  rebase?: RebasePendiente;
}

export interface Stash {
  mensaje: string;
  base: Archivos;
  archivos: Archivos;
  nuevos: Archivos;
}

export interface Git {
  archivos: Archivos;                                     // directorio de trabajo
  staging: Archivos;                                      // el índice: lo que irá en el próximo commit
  commits: Record<string, Commit>;
  ramas: Record<string, string>;                          // nombre -> id del commit al que apunta
  etiquetas: Record<string, Etiqueta>;
  HEAD: Cabeza;
  anterior: Cabeza | null;                                // el HEAD de antes, para "git switch -"
  remotos: Record<string, string>;                        // origin -> dirección en GitHub
  remotas: Record<string, string>;                        // "origin/main" -> id: lo último que sabemos de GitHub
  seguimiento: Record<string, { remoto: string; rama: string }>;
  github: Github | null;                                  // el GitHub simulado
  carpetas: string[];                                     // creadas con mkdir y aún vacías
  fusion: Fusion | null;
  config: { global: Record<string, string>; local: Record<string, string> };
  iniciado: boolean;                                      // ¿ya se hizo git init?
  reflog: { id: string; texto: string }[];                // lo más nuevo primero
  stash: Stash[];                                         // lo más nuevo primero
  registro: string[];                                     // comandos de git que salieron bien (lo usan las misiones)
  vistos: string[];                                       // commits abiertos con git show (lo usan las misiones)
}

// ---------- Lo que responde un comando ----------

export type Linea = string | { texto: string; clase?: string };

export type Accion = { tipo: 'limpiar' } | { tipo: 'editar'; archivo: string };

export interface Respuesta {
  error: boolean;
  lineas: Linea[];
  explicacion: string;    // en palabras sencillas, qué pasó o qué hacer
  conflicto?: boolean;
  rechazado?: boolean;    // GitHub no aceptó el push
  vacio?: boolean;        // no había nada que aplicar
  nueva?: boolean;        // el push creó una rama en GitHub
  accion?: Accion;        // algo que debe hacer la pantalla
}

export type Comando = (git: Git, args: string[]) => Respuesta;

export type TipoCambio = 'nuevo' | 'modificado' | 'borrado';
export interface CambioArchivo {
  nombre: string;
  tipo: TipoCambio;
}

// ---------- GitHub ----------

export interface Issue {
  numero: number;
  titulo: string;
  texto: string;
  autor: string;
  abierto: boolean;
  comentarios: { autor: string; texto: string }[];
}

export interface Origen {
  repo: string;
  rama: string;
}

export interface Revision {
  tipo: 'comentario' | 'aprobado' | 'cambios';
  texto: string;
  autor: string;
  commit?: string;
}

export interface PullRequest {
  numero: number;
  titulo: string;
  texto: string;
  autor: string;
  estado: 'abierto' | 'fusionado' | 'cerrado';
  base: string;
  desde: Origen;
  revisiones: Revision[];
  final?: { cabeza?: string; base?: string; comun?: string };
}

export interface Proteccion {
  pr?: boolean;
  aprobacion?: boolean;
  comprobaciones?: boolean;
}

export interface Repo {
  nombre: string;
  principal: string;
  ramas: Record<string, string>;
  etiquetas: Record<string, Etiqueta>;
  issues: Issue[];
  prs: PullRequest[];
  contador: number;                                       // issues y pull requests comparten numeración
  proteccion: Record<string, Proteccion>;
  ejecuciones: { commit: string; rama: string; evento: string }[];
  colaborador: boolean;                                   // ¿puedes hacer push?
  administrador?: boolean;
  copiaDe: string | null;                                 // si es un fork, el original
}

export interface Github {
  commits: Record<string, Commit>;
  repos: Record<string, Repo>;
  visible: string | null;                                 // el repositorio que se ve en la página
}

export interface Comprobacion {
  nombre: string;
  ok: boolean;
  pasos: { texto: string; ok: boolean; salida: string }[];
}

export type ConError = { error: string };                 // una acción de GitHub que no se pudo hacer
