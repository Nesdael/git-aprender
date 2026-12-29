import { useEffect, useId, useRef, type ReactNode } from 'react';
import './ventana.css';

interface Props {
  titulo: string;
  clase?: string;
  alCerrar: () => void;
  children: ReactNode;
}

// Una ventana encima del juego. Se muestra mientras el componente exista.
export function Ventana({ titulo, clase, alCerrar, children }: Props) {
  const ventana = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();

  useEffect(() => {
    const actual = ventana.current;
    actual?.showModal();
    return () => actual?.close();
  }, []);

  // onCancel es la tecla Escape
  return (
    <dialog ref={ventana} className={clase} aria-labelledby={idTitulo} onCancel={(evento) => { evento.preventDefault(); alCerrar(); }}>
      <h2 id={idTitulo}>{titulo}</h2>
      {children}
    </dialog>
  );
}
