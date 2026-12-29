import type { IdZona } from '../reparto';
import { proyectar } from './geometria';
import { Base, Cilindro, PlacaArriba, PlacaLado, Prisma, Sombra } from './piezas';

// "cuantos" es cuántas cosas hay dentro, para que el dibujo cuente lo mismo que la lista.
const FIGURAS = { trabajo: Portatil, staging: Bandeja, repositorio: BaseDeDatos, github: Servidores };

export function Figura({ id, cuantos }: { id: IdZona; cuantos: number }) {
  const Dibujo = FIGURAS[id];
  return <svg className="figura" viewBox="-82 -60 164 160" aria-hidden="true"><Dibujo cuantos={cuantos} /></svg>;
}

// ---------- Tu carpeta: un portátil con una terminal abierta ----------

// Cada línea es [color, dónde empieza, largo, altura]
const TEXTO_PANTALLA = [
  ['#3fb950', 62, 5, 40], ['#e6edf3', 54, 26, 40], ['#8b96a3', 62, 34, 33],
  ['#f4633a', 62, 20, 26], ['#3fb950', 62, 5, 18], ['#e6edf3', 54, 6, 18],
] as const;
const TECLAS = [0, 1, 2].flatMap((fila) => Array.from({ length: 7 }, (_, i) => ({ x: 29 + fila * 6, y: 20 + i * 6.4 })));

function Portatil() {
  return (
    <>
      <Base luz="#58a6ff" />
      <Sombra x={20} y={12} z={11} ancho={40} fondo={60} largo={8} />
      <Prisma x={13} y={12} z={11} ancho={6} fondo={60} alto={50} color="carcasa" radio={2} />
      <PlacaLado x={19} y={15} z={17} fondo={54} alto={41} color="#070b10" />
      {TEXTO_PANTALLA.map(([color, desde, largo, alto], i) => (
        <PlacaLado key={i} x={19} y={desde - largo} z={15 + alto} fondo={largo} alto={3.2} color={color} />
      ))}
      <Prisma x={20} y={12} z={11} ancho={40} fondo={60} alto={4} color="teclado" />
      {TECLAS.map((tecla) => <PlacaArriba key={`${tecla.x}-${tecla.y}`} {...tecla} z={15.2} ancho={4.6} fondo={4.8} color="#1a212b" />)}
      <PlacaArriba x={49} y={32} z={15.2} ancho={8} fondo={18} color="#6b7786" />
    </>
  );
}

// ---------- Staging: una bandeja con un arco por el que pasan los archivos ----------

const SITIOS = [{ x: 33, y: 14, z: 16 }, { x: 33, y: 46, z: 16 }, { x: 33, y: 14, z: 29 }, { x: 33, y: 46, z: 29 }];

function Bandeja({ cuantos }: { cuantos: number }) {
  return (
    <>
      <Base luz="#e3b341" />
      <Sombra x={10} y={9} z={11} ancho={64} fondo={66} largo={6} />
      <Prisma x={9} y={9} z={11} ancho={66} fondo={66} alto={5} color="oscuro" radio={8} />
      <PlacaArriba x={62} y={14} z={16.2} ancho={3} fondo={56} color="#e3b341" />
      <PlacaArriba x={68} y={14} z={16.2} ancho={2} fondo={56} color="#e3b341" />
      <Sombra x={18} y={16} z={16} ancho={5} fondo={52} largo={9} />
      <Prisma x={17} y={15} z={16} ancho={5} fondo={5} alto={38} color="metal" radio={1} />
      <Prisma x={17} y={63} z={16} ancho={5} fondo={5} alto={38} color="metal" radio={1} />
      <Prisma x={15} y={9} z={52} ancho={8} fondo={66} alto={14} color="arco" radio={2} />
      {[0, 1, 2, 3, 4].map((i) => <PlacaLado key={i} x={23} y={18 + i * 10} z={58} fondo={6} alto={4} color={cuantos ? '#e3b341' : '#4a5564'} />)}
      {SITIOS.slice(0, cuantos).map((sitio, i) => <Paquete key={i} {...sitio} />)}
    </>
  );
}

function Paquete({ x, y, z }: { x: number; y: number; z: number }) {
  return (
    <>
      <Sombra x={x} y={y} z={z} ancho={20} fondo={20} largo={7} />
      <Prisma x={x} y={y} z={z} ancho={20} fondo={20} alto={13} color="caja" radio={2} />
      <PlacaArriba x={x + 8} y={y + 1} z={z + 13} ancho={4} fondo={18} color="#fff0c2" />
      <PlacaLado x={x + 20} y={y + 5} z={z + 4} fondo={10} alto={5} color="#fff0c2" />
    </>
  );
}

// ---------- Repositorio: una base de datos con un disco por commit ----------

function BaseDeDatos({ cuantos }: { cuantos: number }) {
  const [cx, cy] = proyectar(42, 42, 11 + cuantos * 15);
  return (
    <>
      <Base luz="#3fb950" />
      {cuantos > 0 && <Sombra x={12} y={12} z={11} ancho={60} fondo={60} largo={12} fuerza={0.65} />}
      <Cilindro x={42} y={42} z={11} radio={33} alto={2} color="oscuro" />
      {Array.from({ length: cuantos }, (_, i) => <Disco key={i} z={13 + i * 15} claro={i % 2 === 1} />)}
      {cuantos > 0 && (
        <>
          <ellipse cx={cx} cy={cy} rx="13" ry="7.6" fill="none" stroke="#b9ffc8" strokeWidth="2.4" />
          <ellipse cx={cx} cy={cy} rx="4.5" ry="2.7" fill="#b9ffc8" />
        </>
      )}
    </>
  );
}

function Disco({ z, claro }: { z: number; claro: boolean }) {
  const [cx, cy] = proyectar(42, 42, z);
  return (
    <>
      <Cilindro x={42} y={42} z={z} radio={30} alto={13} color={claro ? 'discoClaro' : 'disco'} />
      {[0, 1, 2].map((i) => <circle key={i} cx={cx - 22 + i * 7} cy={cy + 9 + i * 3.6} r="1.7" fill={i ? '#0d3a1c' : '#b9ffc8'} />)}
    </>
  );
}

// ---------- GitHub: dos armarios de servidores ----------

function Servidores({ cuantos }: { cuantos: number }) {
  return (
    <>
      <Base luz="#b48cf2" />
      <Sombra x={12} y={9} z={11} ancho={50} fondo={28} largo={13} />
      <Prisma x={12} y={9} z={11} ancho={50} fondo={28} alto={66} color="servidor" radio={4} />
      <Bandejas x={62} y={14} z={20} cuantas={5} conLuz={cuantos > 0} />
      <Sombra x={18} y={43} z={11} ancho={54} fondo={30} largo={8} />
      <Prisma x={18} y={43} z={11} ancho={54} fondo={30} alto={38} color="servidorClaro" radio={4} />
      <Bandejas x={72} y={49} z={17} cuantas={3} conLuz={cuantos > 0} />
    </>
  );
}

function Bandejas({ x, y, z, cuantas, conLuz }: { x: number; y: number; z: number; cuantas: number; conLuz: boolean }) {
  return Array.from({ length: cuantas }, (_, i) => (
    <g key={i}>
      <PlacaLado x={x} y={y} z={z + i * 12} fondo={18} alto={8} color="#0c0a14" />
      <PlacaLado x={x} y={y + 13} z={z + 3 + i * 12} fondo={3} alto={3} color={conLuz ? '#56e07a' : '#5d4d85'} />
      <PlacaLado x={x} y={y + 8} z={z + 3 + i * 12} fondo={3} alto={3} color={i % 2 ? '#58a6ff' : '#b48cf2'} />
      <PlacaLado x={x} y={y + 1} z={z + 3.4 + i * 12} fondo={5} alto={2} color="#5d4d85" />
    </g>
  ));
}

// El paquete suelto que viaja con push y fetch.
export const FiguraPaquete = () => <svg viewBox="-22 -18 44 44" aria-hidden="true"><Paquete x={0} y={0} z={0} /></svg>;
