// Piezas pequeñas que usan varias secciones.

import type { ReactNode } from 'react';
import type { Comprobacion } from '../git-engine';
import type { Vista } from './tipos';

export const Fila = ({ children }: { children: ReactNode }) => <div className="gh-fila">{children}</div>;

export const Sello = ({ color, children }: { color: 'verde' | 'morado' | 'rojo'; children: string }) =>
  <span className={`gh-sello ${color}`}>{children}</span>;

export const Campo = ({ etiqueta, children }: { etiqueta: string; children: ReactNode }) =>
  <label className="gh-campo"><span>{etiqueta}</span>{children}</label>;

export const Volver = ({ a, ir }: { a: 'issues' | 'pulls'; ir: (vista: Vista) => void }) =>
  <button type="button" onClick={() => ir({ seccion: a })}>← {a === 'issues' ? 'Issues' : 'Pull requests'}</button>;

export function Mensaje({ autor, texto, clase = '' }: { autor: string; texto: string; clase?: string }) {
  return <div className={`gh-mensaje ${clase}`}><strong>{autor}</strong><p>{texto}</p></div>;
}

// Lista de issues o de pull requests.
interface PropsLista<T> {
  elementos: T[];
  vacio: string;
  sello: (elemento: T) => ReactNode;
  alAbrir: (numero: number) => void;
}
export function Lista<T extends { numero: number; titulo: string }>({ elementos, vacio, sello, alAbrir }: PropsLista<T>) {
  if (!elementos.length) return <p>{vacio}</p>;
  return (
    <ul className="gh-lista">
      {elementos.map((e) => (
        <li key={e.numero}>
          <button type="button" className="gh-enlace" onClick={() => alAbrir(e.numero)}>#{e.numero} {e.titulo}</button>
          {sello(e)}
        </li>
      ))}
    </ul>
  );
}

// El resultado de un workflow de Actions. Si falló, sale desplegado.
export function Resultado({ check }: { check: Comprobacion }) {
  return (
    <details className={`gh-check ${check.ok ? 'bien' : 'mal'}`} open={!check.ok}>
      <summary>{check.ok ? '✓' : '✗'} {check.nombre}: {check.ok ? 'todo bien' : 'falló'}</summary>
      {check.pasos.map((paso, i) => (
        <div key={i} className={paso.ok ? '' : 'rojo'}>{paso.ok ? '✓' : '✗'} {paso.texto}{paso.salida && `: ${paso.salida}`}</div>
      ))}
    </details>
  );
}
