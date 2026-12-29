import { useEffect, useMemo, useState } from 'react';
import { PROGRESO_NUEVO, type Fallo, type Progreso } from './tipos';

const CLAVE = 'metro-git';
const MAXIMO_FALLOS = 20;

function cargar(): Progreso {
  try {
    return { ...PROGRESO_NUEVO, ...JSON.parse(localStorage.getItem(CLAVE) ?? '{}') };
  } catch {
    return PROGRESO_NUEVO; // sin permiso para guardar, o datos dañados
  }
}

// El progreso de quien juega. Se guarda solo en este navegador.
export function useProgreso() {
  const [progreso, setProgreso] = useState(cargar);

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(progreso));
    } catch { /* se puede jugar igual, solo que no se guarda */ }
  }, [progreso]);

  // Las formas de cambiarlo. Repetir una misión o un quiz nunca baja los puntos.
  const acciones = useMemo(() => ({
    completar: (id: string, puntos: number, nombre?: string) => setProgreso((p) => ({
      ...p, nombre: nombre ?? p.nombre, completadas: { ...p.completadas, [id]: Math.max(puntos, p.completadas[id] ?? 0) },
    })),
    terminarQuiz: (id: string, aciertos: number) => setProgreso((p) => ({
      ...p, quizzes: { ...p.quizzes, [id]: Math.max(aciertos, p.quizzes[id] ?? 0) },
    })),
    apuntarFallo: (fallo: Fallo) => setProgreso((p) => ({
      ...p, errores: p.errores + 1, fallos: [fallo, ...p.fallos.filter((f) => f.comando !== fallo.comando)].slice(0, MAXIMO_FALLOS),
    })),
    olvidarFallos: () => setProgreso((p) => ({ ...p, fallos: [] })),
    abrir: (id: string) => setProgreso((p) => (p.actual === id ? p : { ...p, actual: id })),
    borrar: () => setProgreso(PROGRESO_NUEVO),
  }), []);

  return { progreso, ...acciones };
}
