import type { RefObject } from 'react';

// Botones para escribir menos en el celular. La barra | marca dónde queda el cursor.
const ATAJOS = [
  'git ', 'status', 'add ', 'commit -m "|"', 'log', 'diff', 'switch ', 'push ', 'pull ', '-u origin ', 'merge ', 'restore ', 'reset ', 'stash', '--', 'HEAD~1', '"|"',
];

interface Props {
  campo: RefObject<HTMLInputElement | null>;
  alEscribir: (texto: string) => void;
  alRecordar: () => void;
}

export function Atajos({ campo, alEscribir, alRecordar }: Props) {
  function insertar(atajo: string) {
    const entrada = campo.current;
    if (!entrada) return;
    const inicio = entrada.selectionStart ?? entrada.value.length;
    const cursor = inicio + (atajo.includes('|') ? atajo.indexOf('|') : atajo.length);
    entrada.focus({ preventScroll: true });
    alEscribir(entrada.value.slice(0, inicio) + atajo.replace('|', '') + entrada.value.slice(entrada.selectionEnd ?? inicio));
    requestAnimationFrame(() => entrada.setSelectionRange(cursor, cursor)); // cuando React ya escribió el texto
  }

  return (
    <div className="atajos" aria-label="Atajos para escribir">
      {ATAJOS.map((atajo) => <button key={atajo} type="button" onClick={() => insertar(atajo)}>{atajo.replace('|', '').trim()}</button>)}
      <button type="button" aria-label="Comando anterior" onClick={alRecordar}>↑</button>
    </div>
  );
}
