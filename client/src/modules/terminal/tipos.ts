import type { Linea } from '../git-engine';

export type EstadoTerminal = 'listo' | 'bien' | 'error' | 'atencion';

// Cada cosa que se ve en la terminal.
export type Entrada =
  | { tipo: 'orden'; indicador: string; texto: string }
  | { tipo: 'salida'; lineas: Linea[] }
  | { tipo: 'fallo'; titulo: string; grave: boolean; lineas: Linea[]; explicacion: string }
  | { tipo: 'nota'; clase: 'ayuda' | 'explicacion' | 'pendiente' | 'logro' | 'vera'; texto: string };
