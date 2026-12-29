import { useState } from 'react';
import { Diff } from '../../shared';
import {
  editarPR, estadoPR, fusionarPR, lineasDiff, plural, revisarPR, USUARIO,
  type EstadoPR, type Git, type MetodoFusion, type PullRequest, type Repo, type Revision,
} from '../git-engine';
import { Campo, Fila, Mensaje, Resultado, Sello, Volver } from './piezas';
import type { PropsSeccion } from './tipos';

const ESTADOS = {
  abierto: { texto: 'Abierto', color: 'verde' }, fusionado: { texto: 'Fusionado', color: 'morado' }, cerrado: { texto: 'Cerrado', color: 'rojo' },
} as const;
const OPINIONES: Record<Revision['tipo'], string> = { aprobado: 'aprobó los cambios', cambios: 'pidió cambios', comentario: 'comentó' };

export const SelloPR = ({ pr }: { pr: PullRequest }) => <Sello color={ESTADOS[pr.estado].color}>{ESTADOS[pr.estado].texto}</Sello>;

type Props = PropsSeccion & { pr: PullRequest };
// Hace algo con este mismo pull request en la copia que recibe la acción.
type ConPR = <T>(accion: (git: Git, repo: Repo, pr: PullRequest) => T) => void;

export function DetallePR({ git, repo, pr, ir, hacer }: Props) {
  const estado = estadoPR(git, repo, pr);
  const origen = pr.desde.repo === repo.nombre ? pr.desde.rama : `${pr.desde.repo.split('/')[0]}:${pr.desde.rama}`;
  const conPR: ConPR = (accion) => hacer((copia, r) => accion(copia, r, r.prs.find((p) => p.numero === pr.numero)!));

  return (
    <>
      <Volver a="pulls" ir={ir} />
      <h4>{pr.titulo} #{pr.numero}</h4>
      <Fila><SelloPR pr={pr} /><span>{plural(estado.commits.length, 'commit', 'commits')} de <code>{origen}</code> hacia <code>{pr.base}</code></span></Fila>
      <Mensaje autor={pr.autor} texto={pr.texto || 'Sin descripción.'} />
      {pr.autor === USUARIO && <Descripcion pr={pr} conPR={conPR} />}

      <h4>Archivos cambiados</h4>
      <Diff lineas={lineasDiff(estado.antes, estado.despues)} />

      {pr.revisiones.length > 0 && <h4>Revisión</h4>}
      {pr.revisiones.map((r, i) => <Mensaje key={i} autor={`${r.autor} ${OPINIONES[r.tipo]}`} texto={r.texto || 'Se ve bien.'} clase={r.tipo} />)}
      {estado.checks.map((c, i) => <Resultado key={i} check={c} />)}

      {pr.estado === 'abierto' && <Opinar conPR={conPR} />}
      {pr.estado === 'abierto' && (repo.colaborador
        ? <Fusionar estado={estado} conPR={conPR} />
        : <p className="gh-nota">Solo el equipo de este proyecto puede fusionarlo.</p>)}
    </>
  );
}

function Descripcion({ pr, conPR }: { pr: PullRequest; conPR: ConPR }) {
  const [borrador, setBorrador] = useState<string | null>(null); // null: no se está editando
  if (borrador === null) return <button type="button" onClick={() => setBorrador(pr.texto)}>Editar descripción</button>;
  const guardar = () => { conPR((_, repo, p) => editarPR(repo, p, borrador)); setBorrador(null); };
  return (
    <>
      <Campo etiqueta="Descripción"><textarea value={borrador} onChange={(e) => setBorrador(e.target.value)} /></Campo>
      <button type="button" onClick={guardar}>Guardar descripción</button>
    </>
  );
}

function Opinar({ conPR }: { conPR: ConPR }) {
  const [texto, setTexto] = useState('');
  const boton = (tipo: Revision['tipo'], nombre: string) => (
    <button type="button" onClick={() => conPR((git, _, pr) => {
      const resultado = revisarPR(git, pr, { tipo, texto });
      if (!('error' in resultado)) setTexto('');
      return resultado;
    })}>{nombre}</button>
  );
  return (
    <>
      <h4>Tu revisión</h4>
      <Campo etiqueta="Comentario"><textarea value={texto} onChange={(e) => setTexto(e.target.value)} /></Campo>
      <Fila>{boton('comentario', 'Comentar')}{boton('aprobado', 'Aprobar')}{boton('cambios', 'Pedir cambios')}</Fila>
    </>
  );
}

function Fusionar({ estado, conPR }: { estado: EstadoPR; conPR: ConPR }) {
  const [metodo, setMetodo] = useState<MetodoFusion>('merge');
  const cerrar = () => conPR((_, __, pr) => { pr.estado = 'cerrado'; pr.final = { cabeza: estado.cabeza, base: estado.base }; });
  return (
    <>
      {estado.motivos.map((motivo) => <p key={motivo} className="gh-freno">{motivo}</p>)}
      <Campo etiqueta="Cómo fusionar">
        <select value={metodo} onChange={(e) => setMetodo(e.target.value as MetodoFusion)}>
          <option value="merge">Crear un commit de fusión</option>
          <option value="squash">Squash: juntar todo en un commit</option>
          <option value="rebase">Rebase: pasar los commits uno a uno</option>
        </select>
      </Campo>
      <Fila>
        <button type="button" className="principal" disabled={estado.motivos.length > 0}
          onClick={() => conPR((git, repo, pr) => fusionarPR(git, repo, pr, metodo))}>Fusionar pull request</button>
        <button type="button" onClick={cerrar}>Cerrar sin fusionar</button>
      </Fila>
    </>
  );
}
