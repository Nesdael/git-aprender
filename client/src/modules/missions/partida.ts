// Lo que pasa mientras juegas una misión, sin nada de pantalla:
// cada acción recibe la partida y devuelve otra nueva.

import { ejecutarLinea, tieneMarcas, type Git, type Respuesta } from '../git-engine';
import { calcularPuntos } from '../progress';
import type { Entrada, EstadoTerminal } from '../terminal';
import { prepararMision, revisarObjetivos } from './comprobar';
import { EJEMPLO_LIBRE } from './datos/modo-libre';
import type { Mision } from './tipos';

export interface Partida {
  mision: Mision;
  git: Git;
  pistas: number[];                                   // pistas pedidas en cada objetivo
  logrados: boolean[];
  terminada: boolean;
  salida: Entrada[];                                  // lo que se ve en la terminal
  estado: EstadoTerminal;
  error: { comando: string; motivo: string } | null;  // la última equivocación, para explicarla en la guía
  editando: string | null;                            // archivo abierto en el editor
  vera: string;                                       // lo último que dijo Vera
  intento: number;                                    // sube con cada reinicio, para dibujar todo de nuevo
}

export type Accion =
  | { tipo: 'ejecutar'; linea: string }
  | { tipo: 'pedirPista' }
  | { tipo: 'reiniciar'; nombre: string }
  | { tipo: 'abrirEditor'; archivo: string }
  | { tipo: 'cerrarEditor' }
  | { tipo: 'guardarArchivo'; contenido: string }
  | { tipo: 'cambiarGithub'; git: Git }               // se pulsó algo en la página de GitHub
  | { tipo: 'verFlujos' }
  | { tipo: 'cargarEjemplo'; nombre: string };        // en el modo libre

export function crearPartida(mision: Mision, nombre: string, git = prepararMision(mision, nombre)): Partida {
  return {
    mision, git,
    pistas: mision.objetivos.map(() => 0),
    logrados: revisarObjetivos(mision, git),
    terminada: false,
    salida: [{ tipo: 'nota', clase: 'ayuda', texto: 'Escribe tus comandos aquí abajo y pulsa Enter. Con `help` ves los que hay.' }],
    estado: 'listo',
    error: null,
    editando: null,
    vera: '',
    intento: 0,
  };
}

export function reductor(partida: Partida, accion: Accion): Partida {
  switch (accion.tipo) {
    case 'ejecutar': return ejecutar(partida, accion.linea);
    case 'reiniciar': return { ...crearPartida(partida.mision, accion.nombre), intento: partida.intento + 1 };
    case 'cargarEjemplo':
      return { ...crearPartida(partida.mision, accion.nombre, prepararMision(EJEMPLO_LIBRE, accion.nombre)), intento: partida.intento + 1 };
    case 'abrirEditor': return { ...partida, editando: accion.archivo };
    case 'cerrarEditor': return { ...partida, editando: null };
    case 'guardarArchivo': return guardarArchivo(partida, accion.contenido);
    case 'cambiarGithub': return comprobar({ ...partida, git: structuredClone(accion.git) }, partida, null);
    case 'verFlujos': {
      const git = structuredClone(partida.git);
      git.registro.push('ver-flujos'); // así lo comprueba la misión de los tres flujos
      return comprobar({ ...partida, git }, partida, null);
    }
    case 'pedirPista': {
      const actual = objetivoActual(partida);
      return { ...partida, pistas: partida.pistas.map((n, i) => (i === actual ? Math.min(2, n + 1) : n)) };
    }
  }
}

export const objetivoActual = (partida: Partida) => (partida.terminada ? -1 : partida.logrados.indexOf(false));
export const puntosDe = (partida: Partida) => calcularPuntos(partida.pistas.reduce((a, b) => a + b, 0));

// "metro (main) $", o "metro (main|MERGE) $" si hay algo a medias
export function textoIndicador(git: Git) {
  if (!git.iniciado) return 'metro $';
  const lugar = git.HEAD.rama ?? git.HEAD.commit.slice(0, 7);
  return `metro (${lugar}${git.fusion ? `|${git.fusion.tipo.toUpperCase()}` : ''}) $`;
}

// ---------- Ejecutar un comando ----------

function ejecutar(partida: Partida, linea: string): Partida {
  const git = structuredClone(partida.git); // el motor cambia el objeto, así que trabaja sobre una copia
  const respuesta = ejecutarLinea(git, linea);
  const orden: Entrada = { tipo: 'orden', indicador: textoIndicador(partida.git), texto: linea };
  const equivocacion = esEquivocacion(respuesta);

  const siguiente: Partida = {
    ...partida, git,
    salida: respuesta.accion?.tipo === 'limpiar' ? [] : [...partida.salida, orden, ...mostrar(respuesta)],
    estado: equivocacion ? 'error' : respuesta.error ? 'atencion' : 'bien',
    error: equivocacion ? { comando: linea, motivo: motivoDe(respuesta) } : null,
    editando: respuesta.accion?.tipo === 'editar' ? respuesta.accion.archivo : null,
  };
  return comprobar(siguiente, partida, respuesta.error ? null : linea);
}

function guardarArchivo(partida: Partida, contenido: string): Partida {
  const archivo = partida.editando;
  if (!archivo) return partida;
  const git = structuredClone(partida.git);
  git.archivos[archivo] = contenido;
  const falta = git.fusion?.conflictos.includes(archivo) && !tieneMarcas(contenido);
  const texto = `Guardaste \`${archivo}\` en tu directorio de trabajo.${falta ? ` Para marcarlo como resuelto: \`git add ${archivo}\`.` : ''}`;
  return comprobar({ ...partida, git, editando: null, salida: [...partida.salida, { tipo: 'nota', clase: 'ayuda', texto }] }, partida, null);
}

// Conflictos y rechazos de GitHub son situaciones normales de Git, no equivocaciones.
const esEquivocacion = (r: Respuesta) => r.error && !r.conflicto && !r.rechazado;

function motivoDe({ explicacion, lineas }: Respuesta) {
  const [primera] = lineas;
  return explicacion || (typeof primera === 'string' ? primera : primera?.texto) || 'Revisa cómo está escrito.';
}

function mostrar(respuesta: Respuesta): Entrada[] {
  const { lineas, explicacion } = respuesta;
  if (!respuesta.error) {
    return [{ tipo: 'salida', lineas }, ...(explicacion ? [{ tipo: 'nota', clase: 'explicacion', texto: explicacion } as const] : [])];
  }
  const titulo = respuesta.conflicto ? '! Hay un conflicto: Git necesita que decidas tú'
    : respuesta.rechazado ? '! GitHub rechazó el envío' : '✗ Ese comando no funcionó';
  return [{ tipo: 'fallo', titulo, grave: esEquivocacion(respuesta), lineas, explicacion }];
}

// ---------- Comprobar la misión ----------

// "comando" es lo que se acaba de ejecutar con éxito, o null.
// partida.git ya es una copia, así que Vera puede cambiarla.
function comprobar(partida: Partida, antes: Partida, comando: string | null): Partida {
  if (partida.terminada || partida.mision.libre) return partida;
  const { mision, git } = partida;
  const vera = mision.companero?.(git) ?? '';
  const logrados = revisarObjetivos(mision, git, antes.logrados);
  const nueva = { ...partida, logrados, vera: vera || partida.vera };
  const nota = (clase: 'logro' | 'explicacion' | 'pendiente' | 'vera', texto: string): Entrada => ({ tipo: 'nota', clase, texto });
  const notas: Entrada[] = vera ? [nota('vera', `Vera: ${vera}`)] : [];

  if (logrados.every(Boolean)) {
    const terminada = { ...nueva, terminada: true };
    return { ...terminada, salida: [...partida.salida, ...notas, nota('logro', `¡Misión completada! +${puntosDe(terminada)} puntos.`)] };
  }

  const pide = enFrase(mision.objetivos[objetivoActual(nueva)].texto);
  const avanzo = contar(logrados) > contar(antes.logrados);
  const aviso = mision.aviso?.(git, logrados);
  if (avanzo) notas.push(nota('logro', `¡Bien! Ahora: ${pide}.`));
  // En la página de GitHub no se repite el mismo aviso con cada botón.
  const repetido = comando === null && aviso === mision.aviso?.(antes.git, antes.logrados);
  if (aviso && !repetido) notas.push(nota('explicacion', aviso));

  // El comando estaba bien escrito, pero no era lo que pedía el paso.
  const desviado = comando !== null && !avanzo && !aviso && cambioAlgo(antes.git, git) && !vaBien(nueva, comando);
  if (desviado) notas.push(nota('pendiente', `El comando funcionó, pero este paso sigue pendiente: ${pide}.`));
  return { ...nueva, estado: desviado ? 'atencion' : partida.estado, salida: [...partida.salida, ...notas] };
}

const contar = (logrados: boolean[]) => logrados.filter(Boolean).length;
const enFrase = (texto: string) => texto[0].toLowerCase() + texto.slice(1);

// Mirar (status, log...) no cambia nada, aunque quede apuntado en el registro.
function cambioAlgo(antes: Git, despues: Git) {
  const foto = (git: Git) => JSON.stringify({ ...git, registro: 0, vistos: 0 });
  return foto(antes) !== foto(despues);
}

// Algunos pasos piden varios comandos: el primero todavía no lo completa, pero es el camino.
function vaBien(partida: Partida, comando: string) {
  const { hacer, solucion } = partida.mision.objetivos[objetivoActual(partida)];
  const partes = hacer ? [] : solucion.split(' && ');
  const inicio = comando.split(' ').slice(0, 2).join(' ');
  return partes.length > 1 && partes.some((p) => p.startsWith(inicio));
}
