import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import type { Git } from '../git-engine';
import { calcularPlano, describir, repartirColores, ubicarCommits, type Colores, type Plano } from './plano';

const recortar = (texto: string, largo: number) => (texto.length > largo ? `${texto.slice(0, largo - 1)}…` : texto);

// El historial como un grafo: cada círculo es un commit, cada etiqueta una rama, y HEAD marca dónde estás.
export function Historial({ git, alElegirCommit }: { git: Git; alElegirCommit: (id: string) => void }) {
  const coloresAnteriores = useRef<Colores>({ ramas: {}, commits: {} });
  const { plano, colores } = useMemo(() => {
    const lugares = ubicarCommits(git);
    const nuevos = repartirColores(git, lugares, coloresAnteriores.current);
    return { plano: calcularPlano(git, lugares, nuevos), colores: nuevos };
  }, [git]);
  useEffect(() => { coloresAnteriores.current = colores; }, [colores]);

  const lienzo = useRef<HTMLDivElement>(null);
  const escala = useEscala(lienzo, plano);

  return (
    <section className="panel-dibujo" aria-label="Historial del repositorio">
      <h3 className="rotulo">git log --graph <span>Toca un commit para ver qué cambió</span></h3>
      {plano.nodos.some((n) => n.fuera) && (
        <p className="nota-dibujo">Apagados: commits que ya no están en ninguna rama. <code>git reflog</code> los recuerda.</p>
      )}
      <div className="lienzo" ref={lienzo} tabIndex={0} role="group" aria-label="Dibujo del historial, se puede desplazar">
        <svg className="dibujo" role="group" aria-label={describir(git)} viewBox={`0 0 ${plano.ancho} ${plano.alto}`}
          width={plano.ancho * escala} height={plano.alto * escala}>
          {!git.iniciado && <SinRepositorio />}
          {plano.lineas.map((l) => (
            <g key={l.clave} className={l.fuera ? 'fuera' : ''}>
              <path className="linea-commit sombra-linea" d={l.d} transform="translate(0 5)" />
              <path className="linea-commit" d={l.d} style={{ stroke: l.color }} />
            </g>
          ))}
          {plano.hueco && (
            <Pieza x={plano.hueco.x} y={plano.hueco.y}>
              <circle r="14" className="nodo-pendiente" />
              <text y="36" className="commit-mensaje">aquí irá tu</text>
              <text y="52" className="commit-mensaje">primer commit</text>
            </Pieza>
          )}
          {plano.nodos.map((nodo) => <Nodo key={nodo.id} nodo={nodo} alElegir={() => alElegirCommit(nodo.id)} />)}
          {plano.etiquetas.map((e) => <Etiqueta key={e.clave} etiqueta={e} />)}
          {plano.head && <Head {...plano.head} />}
        </svg>
      </div>
    </section>
  );
}

// Agranda o encoge el dibujo para aprovechar el alto libre, y deja HEAD a la vista.
function useEscala(lienzo: React.RefObject<HTMLDivElement | null>, plano: Plano) {
  const [altoLibre, setAltoLibre] = useState(0);
  useLayoutEffect(() => {
    if (!lienzo.current) return;
    const vigilante = new ResizeObserver(([{ contentRect }]) => setAltoLibre(contentRect.height));
    vigilante.observe(lienzo.current);
    return () => vigilante.disconnect();
  }, [lienzo]);

  const enComputador = matchMedia('(min-width: 900px)').matches;
  const escala = enComputador && altoLibre ? Math.min(1.3, Math.max(0.72, altoLibre / plano.alto)) : 1;

  useEffect(() => {
    if (!plano.head || !lienzo.current) return;
    lienzo.current.scrollTo({
      left: (plano.head.x + 184) * escala - lienzo.current.clientWidth,
      top: (plano.head.y + 150) * escala - lienzo.current.clientHeight,
      behavior: 'smooth',
    });
  }, [lienzo, plano, escala]);
  return escala;
}

// ---------- Piezas ----------

// Algo colocado en un punto. Si el punto cambia, CSS anima el viaje.
function Pieza({ x, y, color, children }: { x: number; y: number; color?: string; children: ReactNode }) {
  return (
    <g className="pieza" style={{ transform: `translate(${x}px, ${y}px)`, '--color': color } as CSSProperties}>
      <g className="aparece">{children}</g>
    </g>
  );
}

function Nodo({ nodo, alElegir }: { nodo: Plano['nodos'][number]; alElegir: () => void }) {
  const codigo = nodo.id.slice(0, 7);
  const pulsar = (evento: KeyboardEvent) => {
    if (evento.key !== 'Enter' && evento.key !== ' ') return;
    evento.preventDefault();
    alElegir();
  };
  return (
    <Pieza x={nodo.x} y={nodo.y} color={nodo.color}>
      <g className={`tocable ${nodo.fuera ? 'fuera' : ''} ${nodo.actual ? 'actual' : ''}`} role="button" tabIndex={0}
        aria-label={`Ver el commit ${codigo}: ${nodo.mensaje}`} onClick={alElegir} onKeyDown={pulsar}>
        <title>{`${codigo}: ${nodo.mensaje}`}</title>
        <rect x="-50" y="-14" width="100" height="72" fill="transparent" />{/* zona para tocar */}
        <circle cx="3" cy="6" r="16" opacity=".6" filter="url(#sombra-corta)" />
        <circle r="14" className="nodo" />
        <circle r="5.5" className="nodo-centro" />
        <text y="35" className="commit-id">{codigo}</text>
        <text y="52" className="commit-mensaje">{recortar(nodo.mensaje, 19)}</text>
      </g>
    </Pieza>
  );
}

function Etiqueta({ etiqueta: { nombre, tipo, x, y, color } }: { etiqueta: Plano['etiquetas'][number] }) {
  const texto = recortar(nombre, 24);
  const ancho = texto.length * 8.3 + 20;
  const caja = { x: -ancho / 2, y: -12, width: ancho, height: 24, rx: tipo === 'etiqueta' ? 12 : 6 };
  return (
    <Pieza x={x} y={y} color={color}>
      <path d="M0 0V17" className="poste" />
      <rect {...caja} x={caja.x + 3} y={-8} opacity=".5" filter="url(#sombra-corta)" />
      <rect {...caja} className="etiqueta-fondo" />
      <rect {...caja} className={`etiqueta ${tipo}`} />
      <text y="5" className="etiqueta-texto">{texto}</text>
    </Pieza>
  );
}

function Head({ x, y }: { x: number; y: number }) {
  return (
    <Pieza x={x} y={y}>
      <rect x="-33" y="-8" width="72" height="24" rx="6" opacity=".5" filter="url(#sombra-corta)" />
      <path d="M-30 -12H30a6 6 0 0 1 6 6V6a6 6 0 0 1-6 6H6L0 17-6 12H-30a6 6 0 0 1-6-6V-6a6 6 0 0 1 6-6z" className="head" />
      <text x="-5" y="5" className="head-texto">HEAD</text>
      <rect x="17" y="-6" width="7" height="13" className="head-cursor" />
    </Pieza>
  );
}

function SinRepositorio() {
  return (
    <>
      <path d="M0 100H2000" className="linea-pendiente" />
      <text x="24" y="72" className="nota">Aquí todavía no hay repositorio.</text>
    </>
  );
}
