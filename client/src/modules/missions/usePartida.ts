import { useEffect, useReducer } from 'react';
import { cargarLibre, guardarLibre } from './libre';
import { crearPartida, reductor } from './partida';
import type { Mision } from './tipos';

export function usePartida(mision: Mision, nombre: string) {
  const [partida, enviar] = useReducer(reductor, null, () => crearPartida(mision, nombre, mision.libre ? cargarLibre() : undefined));
  useEffect(() => { if (mision.libre) guardarLibre(partida.git); }, [mision, partida.git]);
  return [partida, enviar] as const;
}
