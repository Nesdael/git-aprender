import { Texto, Ventana } from '../../shared';
import { FLUJOS } from './comparacion';
import './cheatsheet.css';

// Gitflow, GitHub Flow y trunk-based, uno al lado del otro.
export function Flujos({ alCerrar }: { alCerrar: () => void }) {
  return (
    <Ventana titulo="¿Qué flujo de trabajo conviene?" clase="flujos" alCerrar={alCerrar}>
      <div className="flujos-lista">
        {FLUJOS.map((flujo) => (
          <section key={flujo.nombre}>
            <h3>{flujo.nombre}</h3>
            <p><Texto>{flujo.como}</Texto></p>
            <p className="conviene">Conviene si {flujo.conviene}</p>
            <p className="no-conviene">No conviene si {flujo.evita}</p>
          </section>
        ))}
      </div>
      <div className="botones"><button type="button" className="principal" onClick={alCerrar}>Cerrar</button></div>
    </Ventana>
  );
}
