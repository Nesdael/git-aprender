import { CHULETA } from './comandos';

// Quita mayúsculas y tildes para que «area» encuentre «Área».
const simplificar = (texto: string) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Los grupos de la chuleta, solo con los comandos que tienen todas las palabras buscadas.
export function buscar(texto: string) {
  const palabras = simplificar(texto).split(/\s+/).filter(Boolean);
  return CHULETA.map(({ grupo, comandos }) => ({
    grupo,
    comandos: comandos.filter(({ comando, explica }) => {
      const todo = simplificar(`${grupo} ${comando} ${explica}`);
      return palabras.every((p) => todo.includes(p));
    }),
  })).filter(({ comandos }) => comandos.length);
}
