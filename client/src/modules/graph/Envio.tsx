import { useLayoutEffect, useRef } from 'react';
import { FiguraPaquete } from './figuras';

// Un paquete que viaja entre el repositorio y GitHub, en un sentido o en el otro.
export function Envio({ sube }: { sube: boolean }) {
  const paquete = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const elemento = paquete.current!;
    const centro = (zona: string) => {
      const sitio = elemento.parentElement!.querySelector(`.zona-${zona} .figura`)?.getBoundingClientRect();
      return sitio?.width ? [sitio.left + sitio.width / 2 - 22, sitio.top + sitio.height / 2 - 30] : null;
    };
    const [desde, hasta] = sube ? [centro('repositorio'), centro('github')] : [centro('github'), centro('repositorio')];
    if (!desde || !hasta || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const en = (x: number, y: number, tamano: number) => ({ visibility: 'visible', transform: `translate(${x}px, ${y}px) scale(${tamano})` });
    const viaje = elemento.animate([
      en(desde[0], desde[1], 0.6), en((desde[0] + hasta[0]) / 2, (desde[1] + hasta[1]) / 2 - 46, 1.1), en(hasta[0], hasta[1], 0.6),
    ], { duration: 1000, easing: 'ease-in-out' });
    return () => viaje.cancel();
  }, [sube]);

  return <div className="paquete" ref={paquete}><FiguraPaquete /></div>;
}
