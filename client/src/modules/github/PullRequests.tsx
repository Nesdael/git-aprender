import { useState } from 'react';
import { crearPR, type Git, type Origen, type Repo } from '../git-engine';
import { DetallePR, SelloPR } from './DetallePR';
import { Campo, Fila, Lista, Volver } from './piezas';
import type { PropsSeccion } from './tipos';

export function PullRequests(props: PropsSeccion) {
  const { git, repo, vista, ir } = props;
  if (vista.detalle === 'nuevo') return <NuevoPR {...props} {...ramasParaComparar(git, repo)} />;
  const pr = repo.prs.find((p) => p.numero === vista.detalle);
  if (pr) return <DetallePR {...props} pr={pr} />;
  return (
    <>
      <button type="button" className="principal" onClick={() => ir({ seccion: 'pulls', detalle: 'nuevo' })}>Nuevo pull request</button>
      <Lista elementos={repo.prs} sello={(p) => <SelloPR pr={p} />} alAbrir={(detalle) => ir({ seccion: 'pulls', detalle })}
        vacio="No hay pull requests. Con uno pides que tus cambios entren en otra rama, y el equipo los revisa antes." />
    </>
  );
}

// En un fork, el pull request se abre en el proyecto original.
function ramasParaComparar(git: Git, repo: Repo) {
  const { repos } = git.github!;
  const destino = repo.copiaDe ? repos[repo.copiaDe] : repo;
  const forks = Object.values(repos).filter((r) => r.copiaDe === repo.nombre);
  const origenes = [repo, ...forks]
    .flatMap((r) => Object.keys(r.ramas).map((rama): Origen => ({ repo: r.nombre, rama })))
    .filter((o) => o.repo !== destino.nombre || o.rama !== destino.principal);
  return { destino, origenes };
}

function NuevoPR({ git, destino, origenes, ir, hacer }: PropsSeccion & { destino: Repo; origenes: Origen[] }) {
  // Al elegir una rama, GitHub propone como título el mensaje de su último commit.
  const proponer = (o?: Origen) => (o ? git.github!.commits[git.github!.repos[o.repo].ramas[o.rama]].mensaje.split('\n')[0] : '');
  const [elegida, setElegida] = useState(origenes.length - 1);
  const [base, setBase] = useState(destino.principal);
  const [titulo, setTitulo] = useState(() => proponer(origenes.at(-1)));
  const [texto, setTexto] = useState('');

  if (!origenes.length) {
    return (
      <>
        <Volver a="pulls" ir={ir} />
        <p>Todavía no hay ninguna rama que comparar. Crea una en tu computador y súbela con <code>git push -u origin nombre</code>.</p>
      </>
    );
  }

  const crear = () => hacer((copia) => {
    const { github } = copia;
    const pr = crearPR(copia, github!.repos[destino.nombre], { titulo, texto, base, desde: origenes[elegida] });
    if (!('error' in pr)) github!.visible = destino.nombre;
    return pr;
  }, (pr) => ({ seccion: 'pulls', detalle: pr.numero }));

  return (
    <>
      <Volver a="pulls" ir={ir} />
      <h4>Nuevo pull request en {destino.nombre}</h4>
      <Fila>
        <Campo etiqueta="base (recibe los cambios)">
          <select value={base} onChange={(e) => setBase(e.target.value)}>{Object.keys(destino.ramas).map((r) => <option key={r}>{r}</option>)}</select>
        </Campo>
        <Campo etiqueta="compare (tu rama)">
          <select value={elegida} onChange={(e) => { setElegida(Number(e.target.value)); setTitulo(proponer(origenes[Number(e.target.value)])); }}>
            {origenes.map((o, i) => <option key={i} value={i}>{nombreOrigen(o, destino)}</option>)}
          </select>
        </Campo>
      </Fila>
      <Campo etiqueta="Título"><input value={titulo} onChange={(e) => setTitulo(e.target.value)} /></Campo>
      <Campo etiqueta="Descripción"><textarea value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
      <button type="button" className="principal" onClick={crear}>Crear pull request</button>
    </>
  );
}

// Una rama de otro repositorio se escribe "usuario:rama".
const nombreOrigen = (o: Origen, repo: Repo) => (o.repo === repo.nombre ? o.rama : `${o.repo.split('/')[0]}:${o.rama}`);
