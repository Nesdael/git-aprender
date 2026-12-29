import { useState } from 'react';
import { Anuncio } from '../../shared';
import { INSIGNIAS } from './insignias-datos';
import type { Curso, Progreso } from './tipos';

// Anuncia las insignias en el momento en que se ganan.
export function AvisoInsignias({ progreso, curso }: { progreso: Progreso; curso: Curso }) {
  const ganadas = () => INSIGNIAS.filter((i) => i.ganada(progreso, curso)).map((i) => i.titulo);
  const [anterior, setAnterior] = useState(() => ({ progreso, titulos: ganadas(), nuevas: '' }));

  if (anterior.progreso !== progreso) {
    const titulos = ganadas();
    const nuevas = titulos.filter((t) => !anterior.titulos.includes(t)).join(', ');
    setAnterior({ progreso, titulos, nuevas: nuevas || anterior.nuevas });
  }
  return anterior.nuevas && <Anuncio key={anterior.nuevas} texto={`Nueva insignia: ${anterior.nuevas}`} />;
}
