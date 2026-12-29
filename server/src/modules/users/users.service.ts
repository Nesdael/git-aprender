import { Injectable, NotFoundException } from '@nestjs/common';
import { BaseDatos } from '../../database/base-datos.js';
import type { Usuario } from './users.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly bd: BaseDatos) {}

  // Si el nombre ya existe, entra en esa cuenta; si no, la crea.
  entrar(nombre: string): Usuario {
    const clave = nombre.toLocaleLowerCase('es');
    this.bd.sql.prepare('INSERT INTO usuarios (nombre, clave) VALUES (?, ?) ON CONFLICT (clave) DO NOTHING').run(nombre, clave);
    return this.bd.sql.prepare('SELECT id, nombre FROM usuarios WHERE clave = ?').get(clave) as unknown as Usuario;
  }

  comprobar(id: number) {
    if (!this.bd.sql.prepare('SELECT 1 FROM usuarios WHERE id = ?').get(id)) throw new NotFoundException('Ese usuario no existe.');
  }
}
