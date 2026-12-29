import { useMemo } from 'react';
import type { Git } from '../git-engine';
import { Envio } from './Envio';
import { Figura, Luces } from './figuras';
import { contarCosas, repartirArchivos, type Ficha, type IdZona } from './reparto';
import { useViajes } from './useViajes';

const ZONAS: { id: IdZona; titulo: string; ayuda: string; vacio: string; llega?: string }[] = [
  { id: 'trabajo', titulo: 'Tu carpeta', ayuda: 'Directorio de trabajo: donde editas', vacio: 'Sin archivos' },
  { id: 'staging', titulo: 'Staging', ayuda: 'Lo que irá en el próximo commit', vacio: 'Nada preparado', llega: 'git add' },
  { id: 'repositorio', titulo: 'Repositorio', ayuda: 'Lo guardado en el último commit', vacio: 'Nada guardado', llega: 'git commit' },
  { id: 'github', titulo: 'GitHub', ayuda: 'La copia que comparte el equipo', vacio: 'Vacío', llega: 'git push' },
];

interface Props {
  git: Git;
  alAbrirArchivo: (nombre: string) => void;
  alAbrirGithub: () => void;
}

// Las plataformas por las que pasan los archivos. La de GitHub solo sale si la misión lo usa.
export function Zonas({ git, alAbrirArchivo, alAbrirGithub }: Props) {
  const reparto = useMemo(() => repartirArchivos(git), [git]);
  const cosas = contarCosas(git, reparto);
  const { fichas, movimientos } = useViajes(git, reparto);

  function accionDe(id: IdZona, ficha: Ficha) {
    if (id === 'github') return alAbrirGithub;
    return id === 'trabajo' && ficha.contenido !== null ? () => alAbrirArchivo(ficha.nombre) : undefined;
  }

  return (
    <section className="panel-zonas" aria-label="Dónde están tus archivos">
      <Luces />
      <div className={`zonas ${git.iniciado ? '' : 'sin-git'} ${git.github ? 'con-github' : ''}`} ref={fichas}>
        {ZONAS.filter(({ id }) => id !== 'github' || git.github).map(({ id, titulo, ayuda, vacio, llega }) => (
          <div key={id} className={`zona zona-${id} ${movimientos[id] ? 'encendida' : ''}`}>
            {llega && <><span className="cinta" /><Flecha comando={movimientos[id] ?? llega} /></>}
            <Figura id={id} cuantos={Math.min(4, cosas[id])} />
            <h3>{titulo}</h3>
            <p>{ayuda}</p>
            <ul>
              {reparto[id].map((ficha) => (
                <li key={ficha.nombre}><Archivo ficha={ficha} clave={`${id}|${ficha.nombre}`} alAbrir={accionDe(id, ficha)} /></li>
              ))}
              {!reparto[id].length && <li className="zona-vacia">{vacio}</li>}
            </ul>
          </div>
        ))}
        {movimientos.github && <Envio key={JSON.stringify(git.remotas)} sube={movimientos.github === 'git push'} />}
      </div>
      {git.stash.length > 0 && <p className="cajon">Cajón del stash: {git.stash.map((s) => s.mensaje).join(' | ')}</p>}
    </section>
  );
}

// El comando que lleva los archivos de una plataforma a la siguiente. Con fetch, vienen de vuelta.
const Flecha = ({ comando }: { comando: string }) => <span className="flecha">{comando === 'git fetch' ? `← ${comando}` : `${comando} →`}</span>;

// Los de tu carpeta y las ramas de GitHub se pueden abrir; los demás solo se miran.
function Archivo({ ficha, clave, alAbrir }: { ficha: Ficha; clave: string; alAbrir?: () => void }) {
  const contenido = <><span className="ficha-nombre">{ficha.nombre}</span><span className="ficha-estado">{ficha.estado}</span></>;
  const datos = { className: 'ficha', title: ficha.nombre, 'data-estado': ficha.estado, 'data-clave': clave };
  return alAbrir ? <button type="button" {...datos} onClick={alAbrir}>{contenido}</button> : <div {...datos}>{contenido}</div>;
}
