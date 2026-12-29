import { useEffect, useRef, type ReactNode } from 'react';
import { Texto } from '../../shared';
import { NIVELES } from './datos';
import { objetivoActual, puntosDe, type Partida } from './partida';
import './guia.css';

interface Props {
  partida: Partida;
  alPedirPista: () => void;
  alReiniciar: () => void;
  alProponer: (comando: string) => void;   // lleva un comando a la terminal
  alVerFlujos: () => void;
  alCargarEjemplo: () => void;
  seguir: { texto: string; alPulsar: () => void } | null; // lo que viene después
}

// El panel que cuenta la misión, muestra los pasos y ayuda cuando algo falla.
export function Guia({ partida, alPedirPista, alReiniciar, alProponer, alVerFlujos, alCargarEjemplo, seguir }: Props) {
  const { mision, git, logrados, terminada, error } = partida;
  const actual = objetivoActual(partida);
  const nivel = NIVELES.find((n) => n.numero === mision.nivel);
  const aviso = terminada ? '' : mision.aviso?.(git, logrados);
  const quedanPistas = actual !== -1 && partida.pistas[actual] < 2;

  return (
    <section className={`guia ${terminada ? 'completa' : ''} ${error ? 'con-error' : ''}`} aria-label="Guía de la misión">
      <div className="guia-texto">
        <div className="titular">
          <p>{nivel ? `Nivel ${nivel.numero}: ${nivel.titulo}` : 'Sin puntos ni prisas'}</p>
          <h2>{mision.titulo}</h2>
        </div>
        <p><Texto>{mision.historia}</Texto></p>
        {!mision.libre && <p className="paso">{terminada ? '¡Hecho!' : `Paso ${actual + 1} de ${mision.objetivos.length}`}</p>}

        {error && (
          <ALaVista clase="tarjeta-error" cambia={error}>
            <h3>✗ Ese comando no funcionó</h3>
            <code>{error.comando}</code>
            <p><Texto>{error.motivo}</Texto></p>
            <div className="botones">
              <button type="button" onClick={() => alProponer(error.comando)}>Corregir el comando</button>
              {quedanPistas && <button type="button" onClick={alPedirPista}>Necesito una pista</button>}
            </div>
          </ALaVista>
        )}

        <ol className="objetivos">
          {mision.objetivos.map((objetivo, i) => {
            const hecho = terminada || logrados[i];
            return (
              <li key={objetivo.texto} className={hecho ? 'hecho' : i === actual ? 'actual' : ''} aria-current={i === actual ? 'step' : undefined}>
                <strong>{objetivo.texto}</strong>
                {hecho && <span className="solo-lector"> (hecho)</span>}
                {i === actual && <p className="idea"><Texto>{objetivo.idea}</Texto></p>}
              </li>
            );
          })}
        </ol>

        {mision.ideas && <ul className="ideas">{mision.ideas.map((idea) => <li key={idea}><Texto>{idea}</Texto></li>)}</ul>}

        <div aria-live="polite">
          {actual !== -1 && partida.pistas[actual] > 0 && <Pistas partida={partida} alProponer={alProponer} />}
          {aviso && <p className="aviso"><Texto>{aviso}</Texto></p>}
          {terminada && (
            <ALaVista clase="final" cambia={terminada}>
              <p className="final-puntos">Misión completada: {puntosDe(partida)} puntos</p>
              <p><Texto>{mision.final}</Texto></p>
            </ALaVista>
          )}
        </div>
      </div>

      <div className="botones">
        {terminada && seguir && <button type="button" className="principal" onClick={seguir.alPulsar}>{seguir.texto}</button>}
        {mision.flujos && <button type="button" onClick={alVerFlujos}>Comparar flujos</button>}
        {!terminada && !mision.libre && (
          <button type="button" onClick={alPedirPista} disabled={!quedanPistas}>
            {partida.pistas[actual] === 1 ? 'Ver la solución' : 'Pedir pista'}
          </button>
        )}
        {mision.libre && <button type="button" onClick={alCargarEjemplo}>Cargar un ejemplo con ramas</button>}
        <button type="button" onClick={alReiniciar}>{mision.libre ? 'Empezar vacío' : 'Reiniciar misión'}</button>
      </div>
    </section>
  );
}

// La primera pista ayuda sin dar la respuesta; la segunda es la solución.
function Pistas({ partida, alProponer }: Pick<Props, 'partida' | 'alProponer'>) {
  const actual = objetivoActual(partida);
  const { pista, solucion, hacer } = partida.mision.objetivos[actual];
  const conSolucion = partida.pistas[actual] === 2;
  return (
    <ALaVista clase="pistas" cambia={conSolucion}>
      <p className="pista"><Texto>{pista}</Texto></p>
      {conSolucion && hacer && <p className="pista"><Texto>{solucion}</Texto></p>}
      {conSolucion && !hacer && (
        <>
          <p className="pista">Escribe: <code>{solucion}</code></p>
          <button type="button" className="poner" onClick={() => alProponer(solucion)}>Ponerlo en la terminal</button>
        </>
      )}
    </ALaVista>
  );
}

// Un aviso que se desplaza hasta quedar a la vista cuando aparece o cambia.
function ALaVista({ clase, cambia, children }: { clase: string; cambia: unknown; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => { caja.current?.scrollIntoView({ block: 'nearest' }); }, [cambia]);
  return <div className={clase} ref={caja}>{children}</div>;
}
