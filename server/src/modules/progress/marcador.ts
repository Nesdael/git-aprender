import { ValidateBy } from 'class-validator';

const ID = /^[a-z0-9-]{1,40}$/;
const MAXIMO_ENTRADAS = 100;

// Valida objetos como { "commit": 100, "ramas": 80 }: identificadores cortos con números enteros dentro del rango.
export function EsMarcador(minimo: number, maximo: number) {
  const validate = (valor: unknown) => {
    if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) return false;
    const entradas = Object.entries(valor);
    return entradas.length <= MAXIMO_ENTRADAS
      && entradas.every(([id, n]) => ID.test(id) && Number.isInteger(n) && n >= minimo && n <= maximo);
  };
  return ValidateBy({ name: 'esMarcador', validator: { validate, defaultMessage: () => '$property tiene valores que no son posibles.' } });
}
