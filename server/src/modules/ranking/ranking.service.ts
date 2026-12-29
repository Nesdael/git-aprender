import { Injectable } from '@nestjs/common';
import { BaseDatos } from '../../database/base-datos.js';
import type { PuestoDto } from './ranking.dto.js';

const MAXIMO = 20;

@Injectable()
export class RankingService {
  constructor(private readonly bd: BaseDatos) {}

  // RANK() da el mismo puesto a quienes empatan.
  mejores(): PuestoDto[] {
    return this.bd.sql.prepare(`
      SELECT u.id, u.nombre, p.puntos, p.misiones, RANK() OVER (ORDER BY p.puntos DESC) AS puesto
      FROM progreso p JOIN usuarios u ON u.id = p.usuario_id
      WHERE p.puntos > 0
      ORDER BY puesto, u.clave
      LIMIT ?`).all(MAXIMO) as unknown as PuestoDto[];
  }
}
