import './diff.css';

// Las líneas añadidas y quitadas entre dos versiones.
export function Diff({ lineas }: { lineas: { texto: string; clase: string }[] }) {
  return <pre className="diff">{lineas.map((l, i) => <div key={i} className={l.clase}>{l.texto || ' '}</div>)}</pre>;
}
