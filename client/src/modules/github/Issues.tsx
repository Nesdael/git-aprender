import { useState } from 'react';
import { crearIssue, USUARIO, type Issue } from '../git-engine';
import { Campo, Fila, Lista, Mensaje, Sello, Volver } from './piezas';
import type { PropsSeccion } from './tipos';

export function Issues(props: PropsSeccion) {
  const { repo, vista, ir } = props;
  if (vista.detalle === 'nuevo') return <NuevoIssue {...props} />;
  const issue = repo.issues.find((i) => i.numero === vista.detalle);
  if (issue) return <DetalleIssue {...props} issue={issue} />;
  return (
    <>
      <button type="button" className="principal" onClick={() => ir({ seccion: 'issues', detalle: 'nuevo' })}>Nuevo issue</button>
      <Lista elementos={repo.issues} sello={(i) => <SelloIssue issue={i} />} alAbrir={(detalle) => ir({ seccion: 'issues', detalle })}
        vacio="No hay issues. Un issue es una tarea, un fallo o una idea que el equipo puede comentar." />
    </>
  );
}

const SelloIssue = ({ issue }: { issue: Issue }) => <Sello color={issue.abierto ? 'verde' : 'morado'}>{issue.abierto ? 'Abierto' : 'Cerrado'}</Sello>;

function NuevoIssue({ ir, hacer }: PropsSeccion) {
  const [titulo, setTitulo] = useState('');
  const [texto, setTexto] = useState('');
  const crear = () => hacer((_, repo) => crearIssue(repo, { titulo, texto }), (issue) => ({ seccion: 'issues', detalle: issue.numero }));
  return (
    <>
      <Volver a="issues" ir={ir} />
      <h4>Nuevo issue</h4>
      <Campo etiqueta="Título"><input value={titulo} onChange={(e) => setTitulo(e.target.value)} /></Campo>
      <Campo etiqueta="Descripción"><textarea value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
      <button type="button" className="principal" onClick={crear}>Crear issue</button>
    </>
  );
}

function DetalleIssue({ issue, ir, hacer }: PropsSeccion & { issue: Issue }) {
  const [comentario, setComentario] = useState('');
  // Cambia este mismo issue en la copia que recibe la acción.
  const cambiar = (cambio: (issue: Issue) => void) => hacer((_, repo) => cambio(repo.issues.find((i) => i.numero === issue.numero)!));

  function comentar() {
    if (!comentario.trim()) return;
    cambiar((i) => i.comentarios.push({ autor: USUARIO, texto: comentario }));
    setComentario('');
  }

  return (
    <>
      <Volver a="issues" ir={ir} />
      <h4>{issue.titulo} #{issue.numero}</h4>
      <SelloIssue issue={issue} />
      <Mensaje autor={issue.autor} texto={issue.texto || 'Sin descripción.'} />
      {issue.comentarios.map((c, i) => <Mensaje key={i} {...c} />)}
      <Campo etiqueta="Comentario"><textarea value={comentario} onChange={(e) => setComentario(e.target.value)} /></Campo>
      <Fila>
        <button type="button" onClick={comentar}>Comentar</button>
        <button type="button" onClick={() => cambiar((i) => { i.abierto = !i.abierto; })}>{issue.abierto ? 'Cerrar issue' : 'Reabrir issue'}</button>
      </Fila>
    </>
  );
}
