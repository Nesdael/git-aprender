import { ancestros, crearFork, plural, tiene, USUARIO } from '../git-engine';
import { Fila } from './piezas';
import type { PropsSeccion } from './tipos';

// Los archivos y los últimos commits de una rama.
export function Codigo({ git, repo, vista, ir, hacer }: PropsSeccion) {
  const ramas = Object.keys(repo.ramas);
  if (!ramas.length) {
    return <p>Este repositorio está vacío. Conéctalo desde tu computador con <code>git remote add</code> y envía tu rama con <code>git push</code>.</p>;
  }
  const github = git.github!;
  const rama = tiene(repo.ramas, vista.rama ?? '') ? vista.rama! : repo.principal;
  const enRama = ancestros(github, repo.ramas[rama]);
  const commits = Object.values(github.commits).filter((c) => enRama.has(c.id)).reverse();
  const { archivos } = github.commits[repo.ramas[rama]];
  const esMio = repo.nombre.startsWith(`${USUARIO}/`);
  const abierto = vista.archivo !== undefined && tiene(archivos, vista.archivo) ? vista.archivo : null;

  return (
    <>
      <Fila>
        <select aria-label="Rama" value={rama} onChange={(e) => ir({ seccion: 'codigo', rama: e.target.value })}>
          {ramas.map((nombre) => <option key={nombre}>{nombre}</option>)}
        </select>
        <span>{plural(commits.length, 'commit', 'commits')}</span>
        {!esMio && <button type="button" onClick={() => hacer(crearFork, () => ({ seccion: 'codigo' }))}>Fork</button>}
        {esMio && rama !== repo.principal && (
          <button type="button" onClick={() => hacer((_, r) => { delete r.ramas[rama]; }, () => ({ seccion: 'codigo' }))}>Borrar rama</button>
        )}
      </Fila>

      {abierto !== null ? (
        <>
          <button type="button" onClick={() => ir({ seccion: 'codigo', rama })}>← Archivos</button>
          <h4>{abierto}</h4>
          <pre className="gh-texto">{archivos[abierto]}</pre>
        </>
      ) : (
        <>
          <ul className="gh-lista">
            {Object.keys(archivos).sort().map((nombre) => (
              <li key={nombre}><button type="button" className="gh-enlace" onClick={() => ir({ seccion: 'codigo', rama, archivo: nombre })}>{nombre}</button></li>
            ))}
          </ul>
          <h4>Últimos commits</h4>
          <ul className="gh-lista">
            {commits.slice(0, 6).map((c) => (
              <li key={c.id}><code>{c.id.slice(0, 7)}</code> {c.mensaje.split('\n')[0]} ({c.autor.split(' <')[0]})</li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}
