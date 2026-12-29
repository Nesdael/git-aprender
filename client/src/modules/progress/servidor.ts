import type { Progreso, Puesto, Usuario } from './tipos';

// Un error que explica el servidor: 400 si algo no vale, 404 si la cuenta ya no existe.
export class ErrorServidor extends Error {
  constructor(readonly estado: number, mensaje: string) { super(mensaje); }
}

async function pedir(metodo: string, ruta: string, cuerpo?: unknown) {
  const respuesta = await fetch(`/api/${ruta}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    signal: AbortSignal.timeout(8000),
  });
  if (respuesta.status === 204) return null;
  const datos = await respuesta.json(); // si el servidor está apagado no llega JSON, y esto falla
  if (!respuesta.ok) throw new ErrorServidor(respuesta.status, [datos.message].flat()[0]);
  return datos;
}

export const pedirEntrada = (nombre: string): Promise<Usuario> => pedir('POST', 'usuarios', { nombre });
export const pedirRanking = (): Promise<Puesto[]> => pedir('GET', 'ranking');
export const leerProgreso = async (id: number): Promise<Progreso | null> => (await pedir('GET', `progreso/${id}`)).progreso;
// Devuelve lo guardado, que puede traer más: el servidor junta lo que hiciste en otros aparatos.
export const guardarProgreso = async (id: number, progreso: Progreso): Promise<Progreso> => (await pedir('PUT', `progreso/${id}`, progreso)).progreso;
export const borrarProgreso = (id: number) => pedir('DELETE', `progreso/${id}`);
