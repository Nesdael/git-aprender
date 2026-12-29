// Las piezas con las que se arman las figuras. La luz viene de arriba a la izquierda:
// la cara derecha es la más oscura y las sombras caen hacia la derecha.

import { camino, contorno, frenteDe, mezclar, proyectar, type Punto } from './geometria';

const NEGRO = '#04070b';
const COLORES = {
  base: '#465264', metal: '#8a96a5', carcasa: '#7c8896', teclado: '#9aa6b4', oscuro: '#2c3543', arco: '#39455a',
  caja: '#e3a92f', disco: '#2a8a3e', discoClaro: '#36a34b', servidor: '#6f4bb8', servidorClaro: '#8a63d6',
};
export type Color = keyof typeof COLORES;

// Los degradados y desenfoques que usan todas las piezas. Se dibuja una sola vez.
export function Luces() {
  return (
    <svg width="0" height="0" className="oculto-svg" aria-hidden="true">
      <defs>
        {/* "ancha" es la sombra que cae lejos y "corta" la que toca el objeto */}
        {[['ancha', 8], ['corta', 2.2]].map(([id, cantidad]) => (
          <filter key={id} id={`sombra-${id}`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation={cantidad} /></filter>
        ))}
        {Object.entries(COLORES).map(([nombre, color]) => (
          <g key={nombre}>
            <linearGradient id={`tapa-${nombre}`} x1="0" y1="0" x2="1" y2=".8">
              <stop offset="0" stopColor={mezclar(color, '#ffffff', 0.22)} /><stop offset=".55" stopColor={color} /><stop offset="1" stopColor={mezclar(color, NEGRO, 0.14)} />
            </linearGradient>
            <linearGradient id={`lado-${nombre}`}>
              <stop offset="0" stopColor={mezclar(color, NEGRO, 0.28)} /><stop offset=".47" stopColor={mezclar(color, NEGRO, 0.36)} />
              <stop offset=".54" stopColor={mezclar(color, NEGRO, 0.56)} /><stop offset="1" stopColor={mezclar(color, NEGRO, 0.68)} />
            </linearGradient>
          </g>
        ))}
      </defs>
    </svg>
  );
}

const borde = { stroke: NEGRO, strokeWidth: 1.4, strokeLinejoin: 'round' } as const;
const filo = { fill: 'none', stroke: '#fff', strokeWidth: 1, opacity: 0.3 }; // la arista iluminada

interface Caja { x: number; y: number; z: number; ancho: number; fondo: number }

export function Prisma({ x, y, z, ancho, fondo, alto, color, radio = 5 }: Caja & { alto: number; color: Color; radio?: number }) {
  const tapa = contorno(x, y, z + alto, ancho, fondo, radio);
  const frente = frenteDe(tapa);
  const abajo = frente.map(([a, b]): Punto => [a, b + alto]).reverse();
  return (
    <>
      <path d={`${camino([...frente, ...abajo])}Z`} fill={`url(#lado-${color})`} {...borde} />
      <path d={`${camino(tapa)}Z`} fill={`url(#tapa-${color})`} {...borde} />
      <path d={camino(frente.map(([a, b]): Punto => [a, b + 1.2]))} {...filo} />
    </>
  );
}

export function Cilindro({ x, y, z, radio, alto, color }: { x: number; y: number; z: number; radio: number; alto: number; color: Color }) {
  const [cx, cy] = proyectar(x, y, z + alto);
  const [rx, ry] = [radio * 1.225, radio * 0.707];
  return (
    <>
      <path d={`M${cx - rx} ${cy}v${alto}a${rx} ${ry} 0 0 0 ${2 * rx} 0v${-alto}z`} fill={`url(#lado-${color})`} {...borde} />
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={`url(#tapa-${color})`} {...borde} />
      <path d={`M${cx - rx} ${cy + 1.2}a${rx} ${ry} 0 0 0 ${2 * rx} 0`} {...filo} />
    </>
  );
}

// La sombra de una caja sobre la superficie que tiene debajo.
export function Sombra({ x, y, z, ancho, fondo, largo, tipo = 'corta', fuerza = 0.6 }: Caja & { largo: number; tipo?: 'corta' | 'ancha'; fuerza?: number }) {
  const puntos = contorno(x + largo, y - largo * 0.15, z, ancho, fondo, 6);
  return <path d={`${camino(puntos)}Z`} opacity={fuerza} filter={`url(#sombra-${tipo})`} />;
}

// Un rectángulo pintado sobre una tapa.
export function PlacaArriba({ x, y, z, ancho, fondo, color }: Caja & { color: string }) {
  const esquinas = [proyectar(x, y, z), proyectar(x + ancho, y, z), proyectar(x + ancho, y + fondo, z), proyectar(x, y + fondo, z)];
  return <path d={`${camino(esquinas)}Z`} fill={color} />;
}

// Un rectángulo pintado sobre la cara derecha.
export function PlacaLado({ x, y, z, fondo, alto, color }: { x: number; y: number; z: number; fondo: number; alto: number; color: string }) {
  const esquinas = [proyectar(x, y, z), proyectar(x, y + fondo, z), proyectar(x, y + fondo, z + alto), proyectar(x, y, z + alto)];
  return <path d={`${camino(esquinas)}Z`} fill={color} />;
}

// La plataforma de todas las figuras, con una tira de luz del color de su zona.
export function Base({ luz }: { luz: string }) {
  return (
    <>
      <Sombra x={6} y={6} z={-8} ancho={84} fondo={84} largo={16} tipo="ancha" fuerza={0.7} />
      <Sombra x={1} y={1} z={-2} ancho={84} fondo={84} largo={4} fuerza={0.75} />
      <Prisma x={0} y={0} z={0} ancho={84} fondo={84} alto={11} color="base" radio={13} />
      <path d={camino(frenteDe(contorno(0, 0, 4.5, 84, 84, 13)))} fill="none" stroke={luz} strokeWidth="2.4" />
    </>
  );
}
