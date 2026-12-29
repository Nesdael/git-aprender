import { useState } from 'react';
import { USUARIO, type Proteccion } from '../git-engine';
import type { PropsSeccion } from './tipos';

const REGLAS: { clave: keyof Proteccion; texto: string }[] = [
  { clave: 'pr', texto: 'Exigir un pull request para cambiar la rama' },
  { clave: 'aprobacion', texto: 'Exigir la aprobación de otra persona' },
  { clave: 'comprobaciones', texto: 'Exigir que pasen las comprobaciones de Actions' },
];

// La protección de la rama principal.
export function Ajustes({ repo, hacer }: PropsSeccion) {
  const [reglas, setReglas] = useState<Proteccion>(repo.proteccion[repo.principal] ?? {});
  const [guardado, setGuardado] = useState(false);
  if (!repo.nombre.startsWith(`${USUARIO}/`) && !repo.administrador) return <p>Solo quien administra el repositorio puede ver los ajustes.</p>;

  const guardar = () => { hacer((_, r) => { r.proteccion[r.principal] = reglas; }); setGuardado(true); };
  return (
    <>
      <h4>Protección de la rama {repo.principal}</h4>
      {REGLAS.map(({ clave, texto }) => (
        <label key={clave} className="gh-casilla">
          <input type="checkbox" checked={Boolean(reglas[clave])} onChange={(e) => { setReglas({ ...reglas, [clave]: e.target.checked }); setGuardado(false); }} />
          <span>{texto}</span>
        </label>
      ))}
      <button type="button" className="principal" onClick={guardar}>Guardar reglas</button>
      {guardado && <p role="status">Reglas guardadas.</p>}
    </>
  );
}
