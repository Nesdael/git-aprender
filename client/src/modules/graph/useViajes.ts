import { useLayoutEffect, useRef, useState } from 'react';
import { commitActual, type Git } from '../git-engine';
import type { Ficha, IdZona } from './reparto';

interface Recuerdo {
  sitio: DOMRect;
  contenido: string | null;
}

type Movimientos = Partial<Record<IdZona, string>>; // zona que recibió algo -> comando que lo llevó

// Anima los archivos que pasan de una zona a otra y dice qué se acaba de mover.
export function useViajes(git: Git, reparto: Record<IdZona, Ficha[]>) {
  const fichas = useRef<HTMLDivElement>(null);
  const antes = useRef<Map<string, Recuerdo> | null>(null); // null: todavía no se ha dibujado nada
  const [anterior, setAnterior] = useState<{ git: Git; movimientos: Movimientos }>({ git, movimientos: {} });

  // Se calcula al dibujar, comparando con el repositorio de antes.
  if (anterior.git !== git) setAnterior({ git, movimientos: comparar(anterior.git, git, reparto) });

  useLayoutEffect(() => {
    const contenidos = new Map(Object.entries(reparto).flatMap(([zona, lista]) => lista.map((f) => [`${zona}|${f.nombre}`, f.contenido])));
    const ahora = new Map<string, Recuerdo>();
    const elementos = [...fichas.current?.querySelectorAll<HTMLElement>('.ficha') ?? []];
    for (const elemento of elementos) {
      const clave = elemento.dataset.clave ?? '';
      ahora.set(clave, { sitio: elemento.getBoundingClientRect(), contenido: contenidos.get(clave) ?? null });
    }
    if (antes.current && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const elemento of elementos) animar(elemento, antes.current, ahora);
    }
    antes.current = ahora;
  }, [reparto]);

  return { fichas, movimientos: anterior.movimientos };
}

function comparar(antes: Git, git: Git, reparto: Record<IdZona, Ficha[]>): Movimientos {
  const cambia = (dato: (git: Git) => unknown) => JSON.stringify(dato(antes)) !== JSON.stringify(dato(git));
  const movimientos: Movimientos = {};
  if (reparto.staging.length && cambia((g) => g.staging)) movimientos.staging = 'git add';
  if (commitActual(git) && cambia((g) => commitActual(g)?.id)) movimientos.repositorio = 'git commit';
  if (git.github && cambia((g) => g.remotas)) {
    movimientos.github = cambia((g) => Object.values(g.github?.repos ?? {}).map((r) => r.ramas)) ? 'git push' : 'git fetch';
  }
  return movimientos;
}

function animar(elemento: HTMLElement, antes: Map<string, Recuerdo>, ahora: Map<string, Recuerdo>) {
  const clave = elemento.dataset.clave ?? '';
  const { sitio: hasta, contenido } = ahora.get(clave)!;
  if (!hasta.width || antes.get(clave)?.contenido === contenido) return; // está oculta o no cambió

  const [zona, nombre] = clave.split('|');
  const enTrabajo = antes.get(`trabajo|${nombre}`);
  const desde = (zona === 'staging' ? enTrabajo : zona === 'repositorio' ? antes.get(`staging|${nombre}`) ?? enTrabajo : null)?.sitio;
  if (!desde?.width) {
    elemento.animate([{ transform: 'scale(.85)', opacity: 0 }, {}], 400);
    return;
  }
  // A mitad de camino sube un poco, como si saltara de una plataforma a otra.
  const [dx, dy] = [desde.left - hasta.left, desde.top - hasta.top];
  elemento.animate([
    { transform: `translate(${dx}px, ${dy}px)` },
    { transform: `translate(${dx / 2}px, ${dy / 2 - 44}px) scale(1.06)` },
    { transform: 'none' },
  ], { duration: 850, easing: 'ease-in-out' });
}
