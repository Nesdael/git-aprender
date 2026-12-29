import { Ventana } from '../../shared';
import { INSIGNIAS } from './insignias-datos';
import type { Curso, Progreso } from './tipos';
import './ventanas.css';

export function Insignias({ progreso, curso, alCerrar }: { progreso: Progreso; curso: Curso; alCerrar: () => void }) {
  return (
    <Ventana titulo="Tus insignias" alCerrar={alCerrar}>
      <ul className="insignias-lista">
        {INSIGNIAS.map(({ sello, titulo, texto, ganada }) => {
          const conseguida = ganada(progreso, curso);
          return (
            <li key={titulo} className={conseguida ? 'ganada' : ''}>
              <div className="sello">{sello}</div>
              <div><strong>{titulo}</strong><p>{texto}</p><p className="estado">{conseguida ? 'Conseguida' : 'Pendiente'}</p></div>
            </li>
          );
        })}
      </ul>
      <div className="botones"><button type="button" className="principal" onClick={alCerrar}>Cerrar</button></div>
    </Ventana>
  );
}
