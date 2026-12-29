import { Diff, Ventana } from '../../shared';
import { lineasDiff, type Git } from '../git-engine';

// Lo que cambió en un commit.
export function DetalleCommit({ git, id, alCerrar }: { git: Git; id: string; alCerrar: () => void }) {
  const commit = git.commits[id];
  const antes = git.commits[commit.padres[0]]?.archivos ?? {};
  return (
    <Ventana titulo={commit.mensaje.split('\n')[0]} clase="detalle-commit" alCerrar={alCerrar}>
      <p><code>{id.slice(0, 7)}</code> de {commit.autor.split(' <')[0]}. Esto es lo que cambió:</p>
      <Diff lineas={lineasDiff(antes, commit.archivos)} />
      <div className="botones"><button type="button" className="principal" onClick={alCerrar}>Cerrar</button></div>
    </Ventana>
  );
}
