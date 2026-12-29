import { useState, type ReactNode } from 'react';
import type { Git } from '../git-engine';
import { DetalleCommit } from './DetalleCommit';
import { Historial } from './Historial';
import { Zonas } from './Zonas';
import './escena.css';

type Vista = 'dibujo' | 'zonas' | 'github';

interface Props {
  git: Git;
  alAbrirArchivo: (nombre: string) => void;
  github?: ReactNode;        // la página de GitHub, si la misión la usa
  tocaGithub?: boolean;      // el paso actual se hace allí
}

// Las tres zonas arriba y el historial debajo. En el celular se ve una cosa a la vez.
export function Escena({ git, alAbrirArchivo, github, tocaGithub }: Props) {
  const [vista, setVista] = useState<Vista>('dibujo');
  const [commit, setCommit] = useState<string | null>(null);
  const pestana = (id: Vista, texto: string, clase = '') => (
    <button type="button" className={clase} aria-pressed={vista === id} onClick={() => setVista(id)}>{texto}</button>
  );

  return (
    <>
      <div className={`pestanas ${github ? '' : 'sin-github'}`}>
        {pestana('dibujo', 'Historial')}
        {pestana('zonas', 'Archivos', 'en-celular')}
        {github && pestana('github', 'GitHub', tocaGithub ? 'toca' : '')}
      </div>
      <div className="escenario" data-vista={vista}>
        <Zonas git={git} alAbrirArchivo={alAbrirArchivo} alAbrirGithub={() => setVista('github')} />
        <Historial git={git} alElegirCommit={setCommit} />
        {github}
      </div>
      {commit && git.commits[commit] && <DetalleCommit git={git} id={commit} alCerrar={() => setCommit(null)} />}
    </>
  );
}
