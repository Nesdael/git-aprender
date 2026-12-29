import { comprobaciones } from '../git-engine';
import { Resultado } from './piezas';
import type { PropsSeccion } from './tipos';

// Lo que ejecutó GitHub Actions con los últimos push.
export function Actions({ git, repo }: PropsSeccion) {
  const ejecuciones = repo.ejecuciones.slice(0, 8)
    .map((e) => ({ ...e, checks: comprobaciones(git, e.commit, [e.evento], e.rama) }))
    .filter((e) => e.checks.length);
  if (!ejecuciones.length) {
    return <p>Todavía no se ha ejecutado nada. GitHub Actions busca archivos en <code>.github/workflows/</code> y los ejecuta cuando haces push.</p>;
  }
  return ejecuciones.map((e) => (
    <div key={`${e.commit}-${e.rama}`} className="gh-ejecucion">
      <p>{git.github!.commits[e.commit].mensaje.split('\n')[0]} (push a {e.rama})</p>
      {e.checks.map((c, i) => <Resultado key={i} check={c} />)}
    </div>
  ));
}
