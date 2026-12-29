import { useEffect, useState } from 'react';
import './anuncio.css';

// Un aviso que baja desde arriba y se va solo a los cinco segundos.
export function Anuncio({ texto, soloCelular = false }: { texto: string; soloCelular?: boolean }) {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const reloj = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(reloj);
  }, []);
  return visible && <div className={`anuncio ${soloCelular ? 'solo-celular' : ''}`} role="status">{texto}</div>;
}
