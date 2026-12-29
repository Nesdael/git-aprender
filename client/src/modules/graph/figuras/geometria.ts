// Las cuentas para dibujar en 3D. Las medidas son x (hacia la derecha),
// y (hacia la izquierda) y z (hacia arriba).

export type Punto = [number, number];

// Pasa un punto en 3D a la pantalla, visto desde una esquina (perspectiva isométrica).
export const proyectar = (x: number, y: number, z: number): Punto => [(x - y) * 0.866, (x + y) * 0.5 - z];
export const camino = (puntos: Punto[]) => puntos.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');

// El contorno de una caja vista desde arriba, con cada esquina redondeada en seis pasos.
export function contorno(x: number, y: number, z: number, ancho: number, fondo: number, radio: number): Punto[] {
  return [[x + ancho - radio, y + radio, -90], [x + ancho - radio, y + fondo - radio, 0], [x + radio, y + fondo - radio, 90], [x + radio, y + radio, 180]]
    .flatMap(([cx, cy, giro]) => Array.from({ length: 7 }, (_, i) => {
      const angulo = ((giro + i * 15) * Math.PI) / 180;
      return proyectar(cx + radio * Math.cos(angulo), cy + radio * Math.sin(angulo), z);
    }));
}

// La parte del contorno que da hacia quien mira: de la punta derecha a la izquierda.
export function frenteDe(puntos: Punto[]): Punto[] {
  const xs = puntos.map(([x]) => x);
  const izquierda = xs.indexOf(Math.min(...xs));
  const frente: Punto[] = [];
  for (let i = xs.indexOf(Math.max(...xs)); ; i = (i + 1) % puntos.length) {
    frente.push(puntos[i]);
    if (i === izquierda) return frente;
  }
}

// Mezcla dos colores: cantidad 0 deja el primero y 1 deja el segundo.
export function mezclar(color: string, otro: string, cantidad: number) {
  const canales = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const b = canales(otro);
  return `#${canales(color).map((c, i) => Math.round(c + (b[i] - c) * cantidad).toString(16).padStart(2, '0')).join('')}`;
}
