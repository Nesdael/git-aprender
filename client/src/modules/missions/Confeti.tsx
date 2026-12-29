import { useState, type CSSProperties } from 'react';
import { NIVELES } from './datos';
import './confeti.css';

// Unos papelitos de colores al completar una misión.
export function Confeti() {
  const [papeles] = useState(() => Array.from({ length: 26 }, (_, i) => ({
    '--color': NIVELES[i % NIVELES.length].color,
    '--x': `${15 + Math.random() * 60}vw`,
    '--viento': `${Math.random() * 80 - 40}px`,
    '--caida': `${25 + Math.random() * 30}vh`,
    '--giro': `${Math.random() * 720}deg`,
    '--tiempo': `${1.5 + Math.random() * 0.9}s`,
  }) as CSSProperties));
  return <div aria-hidden="true">{papeles.map((estilo, i) => <span key={i} className="confeti" style={estilo} />)}</div>;
}
