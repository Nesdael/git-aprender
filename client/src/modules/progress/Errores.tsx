import { Texto, Ventana } from '../../shared';
import type { Fallo } from './tipos';
import './ventanas.css';

interface Props {
  fallos: Fallo[];
  tituloDe: (mision: string) => string;
  alOlvidar: () => void;
  alCerrar: () => void;
}

// Los últimos comandos que no funcionaron, para repasarlos.
export function Errores({ fallos, tituloDe, alOlvidar, alCerrar }: Props) {
  return (
    <Ventana titulo="Tus errores" alCerrar={alCerrar}>
      <p>{fallos.length
        ? 'Los últimos comandos que no funcionaron y por qué. Equivocarse no quita puntos.'
        : 'Todavía no tienes errores. Cuando un comando no funcione, aparecerá aquí con su explicación.'}</p>
      <ul className="errores-lista">
        {fallos.map((fallo) => (
          <li key={fallo.comando}>
            <code className="comando">{fallo.comando}</code>
            <p><Texto>{fallo.motivo}</Texto></p>
            <p className="donde">En «{tituloDe(fallo.mision)}»</p>
          </li>
        ))}
      </ul>
      <div className="botones">
        <button type="button" className="principal" onClick={alCerrar}>Cerrar</button>
        {fallos.length > 0 && <button type="button" onClick={alOlvidar}>Borrar la lista</button>}
      </div>
    </Ventana>
  );
}
