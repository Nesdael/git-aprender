import { useState } from 'react';
import { Ventana } from '../../shared';
import { buscar } from './buscar';
import './cheatsheet.css';

interface Props {
  alUsar: (comando: string) => void;   // lleva el comando a la terminal
  alVerFlujos: () => void;
  alCerrar: () => void;
}

export function Chuleta({ alUsar, alVerFlujos, alCerrar }: Props) {
  const [texto, setTexto] = useState('');
  const grupos = buscar(texto);
  return (
    <Ventana titulo="Chuleta de comandos" clase="chuleta" alCerrar={alCerrar}>
      <label htmlFor="buscar">Busca un comando o lo que quieres hacer</label>
      <input id="buscar" type="search" value={texto} onChange={(e) => setTexto(e.target.value)}
        placeholder="Por ejemplo: staging, deshacer, historial" autoCapitalize="none" autoComplete="off" />
      <div className="chuleta-lista">
        {grupos.map(({ grupo, comandos }) => (
          <section key={grupo}>
            <h3>{grupo}</h3>
            {comandos.map(({ comando, explica }) => (
              <button key={comando} type="button" className="receta" onClick={() => alUsar(comando)}><code>{comando}</code><span>{explica}</span></button>
            ))}
          </section>
        ))}
        {!grupos.length && <p>No hay nada con esas palabras. Prueba con otra, como «commit» o «historial».</p>}
      </div>
      <div className="botones">
        <button type="button" className="principal" onClick={alCerrar}>Cerrar</button>
        <button type="button" onClick={alVerFlujos}>Comparar flujos de trabajo</button>
      </div>
    </Ventana>
  );
}
