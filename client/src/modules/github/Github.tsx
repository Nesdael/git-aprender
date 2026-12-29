import { useRef, useState } from 'react';
import { urlDe, type ConError, type Git } from '../git-engine';
import { Actions } from './Actions';
import { Ajustes } from './Ajustes';
import { Codigo } from './Codigo';
import { Issues } from './Issues';
import { PullRequests } from './PullRequests';
import type { Hacer, Seccion, Vista } from './tipos';
import './github.css';

const SECCIONES = {
  codigo: { titulo: 'Código', Contenido: Codigo },
  issues: { titulo: 'Issues', Contenido: Issues },
  pulls: { titulo: 'Pull requests', Contenido: PullRequests },
  actions: { titulo: 'Actions', Contenido: Actions },
  ajustes: { titulo: 'Ajustes', Contenido: Ajustes },
};

interface Props {
  git: Git;
  alCambiar: (git: Git) => void;            // recibe el repositorio con el cambio hecho
  alClonar: (comando: string) => void;
}

// La página del GitHub simulado. Las reglas están en git-engine/github.ts; aquí solo se dibujan.
export function Github({ git, alCambiar, alClonar }: Props) {
  const [vista, setVista] = useState<Vista>({ seccion: 'codigo' });
  const [error, setError] = useState('');
  const cuerpo = useRef<HTMLDivElement>(null);
  const github = git.github!;
  const repo = github.repos[github.visible!];

  function ir(nueva: Vista) {
    setError('');
    setVista(nueva);
    cuerpo.current?.focus({ preventScroll: true });
  }

  const hacer: Hacer = (accion, siguiente) => {
    const copia = structuredClone(git);
    const resultado = accion(copia, copia.github!.repos[repo.nombre]);
    if (esError(resultado)) return setError(resultado.error);
    alCambiar(copia);
    ir(siguiente ? siguiente(resultado) : vista);
  };

  const abiertos: Partial<Record<Seccion, number>> = {
    issues: repo.issues.filter((i) => i.abierto).length,
    pulls: repo.prs.filter((p) => p.estado === 'abierto').length,
  };
  const { Contenido } = SECCIONES[vista.seccion];

  return (
    <section className="panel-github" aria-label="GitHub simulado">
      <div className="gh-cabecera">
        <select aria-label="Repositorio" value={repo.nombre}
          onChange={(e) => hacer((copia) => { copia.github!.visible = e.target.value; }, () => ({ seccion: 'codigo' }))}>
          {Object.keys(github.repos).map((nombre) => <option key={nombre}>{nombre}</option>)}
        </select>
        {repo.copiaDe && <span>fork de {repo.copiaDe}</span>}
      </div>
      <div className="gh-menu">
        {(Object.keys(SECCIONES) as Seccion[]).map((seccion) => (
          <button key={seccion} type="button" aria-pressed={vista.seccion === seccion} onClick={() => ir({ seccion })}>
            {SECCIONES[seccion].titulo}{abiertos[seccion] ? ` (${abiertos[seccion]})` : ''}
          </button>
        ))}
      </div>
      <div className="gh-cuerpo" ref={cuerpo} tabIndex={-1}>
        {error && <p className="gh-error" role="alert" ref={(aviso) => aviso?.scrollIntoView({ block: 'nearest' })}>{error}</p>}
        {vista.seccion === 'codigo' && <Clonar nombre={repo.nombre} alClonar={alClonar} />}
        {/* key: al pasar a otro repositorio, issue o pull request, los formularios empiezan vacíos */}
        <Contenido key={`${repo.nombre}-${vista.detalle}`} git={git} repo={repo} vista={vista} ir={ir} hacer={hacer} />
      </div>
    </section>
  );
}

const esError = (resultado: unknown): resultado is ConError =>
  typeof resultado === 'object' && resultado !== null && 'error' in resultado;

function Clonar({ nombre, alClonar }: { nombre: string; alClonar: Props['alClonar'] }) {
  const direccion = urlDe(nombre);
  return (
    <div className="gh-fila">
      <code>{direccion}</code>
      <button type="button" onClick={() => alClonar(`git clone ${direccion}`)}>Clonar</button>
    </div>
  );
}
