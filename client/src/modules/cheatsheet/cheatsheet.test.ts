import { expect, it } from 'vitest';
import { COMANDOS_GIT } from '../git-engine';
import { buscar } from './buscar';
import { CHULETA } from './comandos';

it('solo enseña comandos que funcionan en el juego', () => {
  for (const { comando } of CHULETA.flatMap((g) => g.comandos)) {
    const [programa, orden] = comando.split(' ');
    if (programa === 'git') expect(Object.keys(COMANDOS_GIT)).toContain(orden);
  }
});
it('busca sin importar tildes ni mayúsculas', () => {
  expect(buscar('CONFIGURACION').flatMap((g) => g.comandos).length).toBeGreaterThan(0);
  expect(buscar('zzz')).toEqual([]);
  expect(buscar('')).toEqual(CHULETA);
});
