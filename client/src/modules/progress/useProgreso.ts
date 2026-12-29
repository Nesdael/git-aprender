import { useEffect, useMemo, useState } from 'react';
import { borrarProgreso, ErrorServidor, guardarProgreso, leerProgreso, pedirEntrada } from './servidor';
import { PROGRESO_NUEVO, type Fallo, type Progreso, type Usuario } from './tipos';

const CLAVE = 'metro-git';
const CLAVE_CUENTA = 'metro-git-cuenta';
const MAXIMO_FALLOS = 20;
const ESPERA_GUARDAR = 600;      // junta varios cambios seguidos en un solo envío
const ESPERA_REINTENTO = 20_000; // si el servidor no responde

interface Sesion {
  progreso: Progreso;
  usuario: Usuario | null; // null: se juega sin cuenta
  pendiente: boolean;      // hay cambios que el servidor todavía no tiene
  cargas: number;          // cuántas veces llegó un progreso de fuera, por entrar o salir de una cuenta
}

function leer<T extends object>(clave: string, inicial: T): T {
  try {
    return { ...inicial, ...JSON.parse(localStorage.getItem(clave) ?? '{}') };
  } catch {
    return inicial; // sin permiso para guardar, o datos dañados
  }
}

const cargar = (): Sesion => ({
  progreso: leer(CLAVE, PROGRESO_NUEVO),
  ...leer(CLAVE_CUENTA, { usuario: null, pendiente: false }),
  cargas: 0,
});

const haJugado = (p: Progreso) => Object.keys(p.completadas).length + Object.keys(p.quizzes).length + p.errores > 0;

// El progreso de quien juega. Siempre se guarda en este navegador; con una cuenta, también en el servidor.
export function useProgreso() {
  const [sesion, setSesion] = useState(cargar);
  const [reintentos, setReintentos] = useState(0);
  const { progreso, usuario, pendiente, cargas } = sesion;

  useEffect(() => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(progreso));
      localStorage.setItem(CLAVE_CUENTA, JSON.stringify({ usuario, pendiente }));
    } catch { /* se puede jugar igual, solo que no se guarda */ }
  }, [progreso, usuario, pendiente]);

  // Al abrir la página, trae lo que se haya jugado en otro aparato.
  useEffect(() => {
    if (!usuario || pendiente) return;
    leerProgreso(usuario.id)
      .then((traido) => setSesion((s) => (s.pendiente || s.usuario?.id !== usuario.id ? s
        : { ...s, progreso: traido ?? PROGRESO_NUEVO, cargas: s.cargas + 1 })))
      .catch((error) => recuperarCuenta(error, usuario));
  }, []);

  // Envía los cambios. Si no se puede, lo vuelve a intentar.
  useEffect(() => {
    if (!usuario || !pendiente) return;
    const espera = setTimeout(async () => {
      try {
        const guardado = await guardarProgreso(usuario.id, progreso);
        // Si mientras tanto hubo otro cambio, ese ya tiene su propio envío.
        setSesion((s) => (s.progreso === progreso && s.usuario?.id === usuario.id ? { ...s, progreso: guardado, pendiente: false } : s));
        setReintentos(0);
      } catch (error) {
        if (!(await recuperarCuenta(error, usuario))) setReintentos((n) => n + 1);
      }
    }, reintentos ? ESPERA_REINTENTO : ESPERA_GUARDAR);
    return () => clearTimeout(espera);
  }, [progreso, usuario, pendiente, reintentos]);

  // Si el servidor perdió la cuenta, la crea otra vez con el mismo nombre y le envía lo que hay en este navegador.
  async function recuperarCuenta(error: unknown, perdida: Usuario) {
    if (!(error instanceof ErrorServidor && error.estado === 404)) return false;
    try {
      const nueva = await pedirEntrada(perdida.nombre);
      setSesion((s) => (s.usuario?.id === perdida.id ? { ...s, usuario: nueva, pendiente: true } : s));
      return true;
    } catch {
      return false; // se reintenta más tarde, como cualquier envío
    }
  }

  // Las formas de cambiarlo al jugar. Repetir una misión o un quiz nunca baja los puntos.
  const acciones = useMemo(() => {
    const cambiar = (cambio: (p: Progreso) => Progreso) => setSesion((s) => {
      const nuevo = cambio(s.progreso);
      return nuevo === s.progreso ? s : { ...s, progreso: nuevo, pendiente: s.usuario !== null };
    });
    return {
      completar: (id: string, puntos: number, nombre?: string) => cambiar((p) => ({
        ...p, nombre: nombre ?? p.nombre, completadas: { ...p.completadas, [id]: Math.max(puntos, p.completadas[id] ?? 0) },
      })),
      terminarQuiz: (id: string, aciertos: number) => cambiar((p) => ({
        ...p, quizzes: { ...p.quizzes, [id]: Math.max(aciertos, p.quizzes[id] ?? 0) },
      })),
      apuntarFallo: ({ comando, motivo, mision }: Fallo) => cambiar((p) => {
        const fallo = { comando: comando.slice(0, 300), motivo: motivo.slice(0, 1000), mision };
        return { ...p, errores: p.errores + 1, fallos: [fallo, ...p.fallos.filter((f) => f.comando !== fallo.comando)].slice(0, MAXIMO_FALLOS) };
      }),
      olvidarFallos: () => cambiar((p) => ({ ...p, fallos: [] })),
      abrir: (id: string) => cambiar((p) => (p.actual === id ? p : { ...p, actual: id })),
    };
  }, []);

  // ---------- La cuenta. Estas funciones fallan si el servidor no responde ----------

  // Lo que ya jugaste sin cuenta se suma a ella.
  async function entrar(nombre: string) {
    const nuevo = await pedirEntrada(nombre);
    const suyo = haJugado(progreso) ? await guardarProgreso(nuevo.id, progreso) : (await leerProgreso(nuevo.id)) ?? progreso;
    setSesion((s) => ({ progreso: suyo, usuario: nuevo, pendiente: false, cargas: s.cargas + 1 }));
    return suyo;
  }
  // Deja el navegador limpio, para que otra persona pueda entrar con su nombre.
  function salir() {
    setSesion((s) => ({ progreso: PROGRESO_NUEVO, usuario: null, pendiente: false, cargas: s.cargas + 1 }));
  }
  async function guardarYa() {
    if (usuario && pendiente) await guardarProgreso(usuario.id, progreso);
  }
  async function borrar() {
    if (usuario) await borrarProgreso(usuario.id);
    setSesion((s) => ({ ...s, progreso: PROGRESO_NUEVO, pendiente: false }));
  }

  return { progreso, usuario, pendiente, sinConexion: pendiente && reintentos > 0, cargas, ...acciones, entrar, salir, guardarYa, borrar };
}
