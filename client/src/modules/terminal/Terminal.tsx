import { useEffect, useRef, useState, type KeyboardEvent, type RefObject, type SyntheticEvent } from 'react';
import { Texto } from '../../shared';
import type { Git, Linea } from '../git-engine';
import { Atajos } from './Atajos';
import { autocompletar } from './autocompletar';
import type { Entrada, EstadoTerminal } from './tipos';
import './terminal.css';

const TEXTO_ESTADO: Record<EstadoTerminal, string> = { listo: 'listo', bien: '✓ correcto', error: '✗ error', atencion: '! atención' };

interface Props {
  git: Git;
  salida: Entrada[];
  estado: EstadoTerminal;
  indicador: string;                                  // "metro (main) $"
  texto: string;                                      // lo que hay escrito
  alEscribir: (texto: string) => void;
  alEjecutar: (linea: string) => void;
  campo: RefObject<HTMLInputElement | null>;          // para poder llevar el cursor aquí desde fuera
}

export function Terminal({ git, salida, estado, indicador, texto, alEscribir, alEjecutar, campo }: Props) {
  const [historial, setHistorial] = useState<string[]>([]);
  const [posicion, setPosicion] = useState(0);        // en qué comando del historial está la flecha ↑
  const pantalla = useRef<HTMLDivElement>(null);
  const marco = useRef<HTMLElement>(null);

  useEffect(() => {
    if (pantalla.current) pantalla.current.scrollTop = pantalla.current.scrollHeight;
    // Se sacude con cada error, también si hay dos seguidos.
    if (estado === 'error') {
      const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!quieto) marco.current?.animate({ transform: [0, -7, 6, -4, 2, 0].map((x) => `translateX(${x}px)`) }, 400);
    }
  }, [salida, estado]);

  function enviar(evento: SyntheticEvent) {
    evento.preventDefault();
    const linea = texto.trim();
    if (!linea) return;
    const nuevo = historial.at(-1) === linea ? historial : [...historial, linea];
    setHistorial(nuevo);
    setPosicion(nuevo.length);
    alEscribir('');
    alEjecutar(linea);
  }

  function recordar(paso: number) {
    const nueva = Math.min(historial.length, Math.max(0, posicion + paso));
    setPosicion(nueva);
    alEscribir(historial[nueva] ?? '');
  }

  function pulsar(evento: KeyboardEvent) {
    if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
      evento.preventDefault();
      recordar(evento.key === 'ArrowUp' ? -1 : 1);
    } else if (evento.key === 'Tab' && !evento.shiftKey) {
      const completo = autocompletar(git, texto);
      if (completo === null) return; // Tab sigue sirviendo para pasar al siguiente botón
      evento.preventDefault();
      alEscribir(completo);
    }
  }

  // Un toque en la terminal lleva a escribir, salvo que se esté seleccionando texto.
  const enfocar = () => { if (!String(getSelection())) campo.current?.focus({ preventScroll: true }); };

  return (
    <section className="terminal" ref={marco} data-estado={estado} aria-label="Terminal">
      <div className="terminal-barra"><span>terminal: ~/metro</span><span className="terminal-estado">{TEXTO_ESTADO[estado]}</span></div>
      <div className="salida" ref={pantalla} role="log" tabIndex={0} aria-label="Resultado de los comandos" onClick={enfocar}>
        {salida.map((entrada, i) => <Bloque key={i} entrada={entrada} />)}
      </div>
      <form className="linea" onSubmit={enviar} autoComplete="off">
        <label htmlFor="entrada">{indicador}</label>
        <input id="entrada" ref={campo} type="text" value={texto} onChange={(e) => alEscribir(e.target.value)} onKeyDown={pulsar}
          autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="go"
          placeholder="Escribe tu comando" aria-label="Escribe un comando" />
      </form>
      <Atajos campo={campo} alEscribir={alEscribir} alRecordar={() => recordar(-1)} />
    </section>
  );
}

function Bloque({ entrada }: { entrada: Entrada }) {
  if (entrada.tipo === 'orden') return <div className="orden">{entrada.indicador} {entrada.texto}</div>;
  if (entrada.tipo === 'nota') return <p className={`nota ${entrada.clase}`}><Texto>{entrada.texto}</Texto></p>;
  if (entrada.tipo === 'salida') return <Lineas lineas={entrada.lineas} />;
  return (
    <div className={`fallo ${entrada.grave ? '' : 'atencion'}`}>
      <div className="fallo-titulo">{entrada.titulo}</div>
      <Lineas lineas={entrada.lineas} clase="error" />
      {entrada.explicacion && <p><Texto>{entrada.explicacion}</Texto></p>}
    </div>
  );
}

function Lineas({ lineas, clase = '' }: { lineas: Linea[]; clase?: string }) {
  return lineas.map((linea, i) => (typeof linea === 'string'
    ? <div key={i} className={clase}>{linea || '\u00a0'}</div>
    : <div key={i} className={linea.clase}>{linea.texto || '\u00a0'}</div>));
}
