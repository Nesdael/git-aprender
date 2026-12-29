// Una fila de la tabla. No lleva el id, porque con él se puede cambiar el progreso de esa cuenta.
export interface PuestoDto {
  nombre: string;
  puntos: number;
  misiones: number;
  puesto: number;
}
