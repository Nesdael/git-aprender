// Las marcas que deja Git cuando dos versiones cambian lo mismo.
const CONFLICTO = /^<<<<<<< .*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> (.*)\n?/m;

export type Eleccion = 'nuestro' | 'suyo' | 'ambos';

// El primer conflicto que quede en el texto, o null.
export function primerConflicto(texto: string) {
  const encontrado = CONFLICTO.exec(texto);
  if (!encontrado) return null;
  const [, nuestro, suyo, nombre] = encontrado;
  return { nuestro, suyo, nombre, quedan: texto.match(/^<<<<<<< /gm)?.length ?? 1 };
}

export const resolver = (texto: string, eleccion: Eleccion) => texto.replace(CONFLICTO,
  (_, nuestro: string, suyo: string) => ({ nuestro, suyo, ambos: nuestro + suyo })[eleccion]);
