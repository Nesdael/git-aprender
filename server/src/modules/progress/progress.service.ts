import { Injectable } from '@nestjs/common';
import { BaseDatos } from '../../database/base-datos.js';
import { UsersService } from '../users/users.service.js';
import type { ProgresoDto } from './progress.dto.js';

const PUNTOS_PREGUNTA = 20; // igual que en client/src/modules/progress/puntos.ts

const sumar = (valores: Record<string, number>) => Object.values(valores).reduce((a, b) => a + b, 0);

// Junta dos marcadores y se queda con lo mejor de cada misión o quiz.
function loMejor(a: Record<string, number>, b: Record<string, number>) {
  const junto = new Map(Object.entries(a));
  for (const [id, n] of Object.entries(b)) junto.set(id, Math.max(n, junto.get(id) ?? 0));
  return Object.fromEntries(junto);
}

@Injectable()
export class ProgressService {
  constructor(private readonly bd: BaseDatos, private readonly usuarios: UsersService) {}

  leer(usuarioId: number): ProgresoDto | null {
    this.usuarios.comprobar(usuarioId);
    const fila = this.bd.sql.prepare('SELECT datos FROM progreso WHERE usuario_id = ?').get(usuarioId);
    return fila ? JSON.parse(String(fila.datos)) : null;
  }

  // Nunca se pierden puntos: si jugaste en dos aparatos, se junta lo de los dos.
  guardar(usuarioId: number, nuevo: ProgresoDto): ProgresoDto {
    const antes = this.leer(usuarioId);
    const junto = !antes ? nuevo : {
      ...nuevo,
      completadas: loMejor(antes.completadas, nuevo.completadas),
      quizzes: loMejor(antes.quizzes, nuevo.quizzes),
      errores: Math.max(antes.errores, nuevo.errores),
      actual: nuevo.actual || antes.actual,
      nombre: nuevo.nombre || antes.nombre,
    };
    const puntos = sumar(junto.completadas) + sumar(junto.quizzes) * PUNTOS_PREGUNTA;
    this.bd.sql.prepare('INSERT OR REPLACE INTO progreso (usuario_id, datos, puntos, misiones) VALUES (?, ?, ?, ?)')
      .run(usuarioId, JSON.stringify(junto), puntos, Object.keys(junto.completadas).length);
    return junto;
  }

  borrar(usuarioId: number) {
    this.usuarios.comprobar(usuarioId);
    this.bd.sql.prepare('DELETE FROM progreso WHERE usuario_id = ?').run(usuarioId);
  }
}
