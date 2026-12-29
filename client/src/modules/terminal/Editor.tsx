import { useState } from 'react';
import { Ventana } from '../../shared';
import { primerConflicto, resolver } from './conflictos';

interface Props {
  archivo: string;
  contenido: string;
  alGuardar: (contenido: string) => void;
  alCerrar: () => void;
}

// El editor de archivos, con ayuda para resolver conflictos.
export function Editor({ archivo, contenido, alGuardar, alCerrar }: Props) {
  const [texto, setTexto] = useState(contenido);
  const conflicto = primerConflicto(texto);

  // Los archivos de texto terminan con un salto de línea.
  const guardar = () => alGuardar(texto && !texto.endsWith('\n') ? `${texto}\n` : texto);

  return (
    <Ventana titulo={archivo} alCerrar={alCerrar}>
      {conflicto && (
        <div className="conflicto">
          <p>{conflicto.quedan > 1 ? `Quedan ${conflicto.quedan} conflictos. Este es el primero:` : 'Los dos lados cambiaron lo mismo. ¿Qué se queda?'}</p>
          <div className="conflicto-lados">
            <div>
              <strong>Lo tuyo (HEAD)</strong><pre>{conflicto.nuestro || '(nada)'}</pre>
              <button type="button" onClick={() => setTexto(resolver(texto, 'nuestro'))}>Quedarme con esto</button>
            </div>
            <div>
              <strong>Lo que llega ({conflicto.nombre})</strong><pre>{conflicto.suyo || '(nada)'}</pre>
              <button type="button" onClick={() => setTexto(resolver(texto, 'suyo'))}>Quedarme con esto</button>
            </div>
          </div>
          <button type="button" onClick={() => setTexto(resolver(texto, 'ambos'))}>Quedarme con los dos</button>
          <p>O edita el texto a mano:</p>
        </div>
      )}
      <textarea className="editor-texto" value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} autoFocus aria-label="Contenido del archivo" />
      <div className="botones">
        <button type="button" className="principal" onClick={guardar}>Guardar</button>
        <button type="button" onClick={alCerrar}>Cancelar</button>
      </div>
    </Ventana>
  );
}
