// El modo libre y el ejemplo que se puede cargar en él. Es una misión sin objetivos.

import { crearRepo } from '../../git-engine';
import type { Mision } from '../tipos';
import { EQUIPO, HORARIOS, MIO, sembrarRepo } from './ayudas';

export const MODO_LIBRE: Mision = {
  id: 'libre',
  libre: true,
  nivel: 0,
  titulo: 'Modo libre',
  historia: 'Aquí no hay misión: prueba lo que quieras. No puedes romper nada, y tu repositorio se guarda en este navegador.',
  archivos: { 'horarios.txt': HORARIOS },
  github: (git) => { crearRepo(git, MIO); sembrarRepo(git, EQUIPO); }, // uno tuyo vacío y uno del equipo
  comandos: [],
  objetivos: [],
  final: '',
  ideas: [
    'Crea dos ramas, cambia la misma línea en ambas y provoca un conflicto.',
    'Haz un `git reset --hard` y rescata el commit con `git reflog`.',
    'Une una rama con `merge`, deshazlo y repítelo con `rebase`. Compara los dibujos.',
    'Sube tu repositorio a GitHub, protege `main` y abre un pull request.',
  ],
};

export const EJEMPLO_LIBRE: Mision = {
  ...MODO_LIBRE,
  comandos: [
    'git init', 'git add .', 'git commit -m "Agrega los horarios"',
    'echo "1 viaje: 2 monedas" > tarifas.txt', 'git add .', 'git commit -m "Agrega las tarifas"', 'git tag v1.0',
    'git switch -c linea-2', 'echo "Puerto - Centro - Estadio" > linea2.txt', 'git add .', 'git commit -m "Dibuja la linea 2"',
    'git switch main', 'echo "Domingos: cada 12 minutos" >> horarios.txt', 'git commit -am "Agrega los domingos"',
    'git remote add origin https://github.com/tu-usuario/metro.git', 'git push -u origin main linea-2',
  ],
};
