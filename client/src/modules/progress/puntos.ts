import type { Progreso } from './tipos';

export const PUNTOS_MISION = 100;
const COSTE_PISTA = 10;
const MINIMO = 40;
export const PUNTOS_PREGUNTA = 20;

export const calcularPuntos = (pistas: number) => Math.max(MINIMO, PUNTOS_MISION - pistas * COSTE_PISTA);

const sumar = (valores: Record<string, number>) => Object.values(valores).reduce((a, b) => a + b, 0);
export const puntosTotales = (p: Progreso) => sumar(p.completadas) + sumar(p.quizzes) * PUNTOS_PREGUNTA;
