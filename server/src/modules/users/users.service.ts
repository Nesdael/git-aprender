import { randomInt } from 'node:crypto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { BaseDatos } from '../../database/base-datos.js';
import type { Usuario } from './users.dto.js';

const MAXIMO_ID = 2 ** 48 - 1; // lo más grande que admite randomInt

@Injectable()
export class UsersService {
  constructor(private readonly bd: BaseDatos) {}

  // Si el nombre ya existe, entra en esa cuenta; si no, la crea.
  // El id es al azar: si la base se borra y empieza de nuevo, un id viejo no cae en la cuenta de otra persona.
  entrar(nombre: string): Usuario {
    const clave = nombre.toLocaleLowerCase('es');
    this.bd.sql.prepare('INSERT INTO usuarios (id, nombre, clave) VALUES (?, ?, ?) ON CONFLICT (clave) DO NOTHING').run(randomInt(1, MAXIMO_ID), nombre, clave);
    return this.bd.sql.prepare('SELECT id, nombre FROM usuarios WHERE clave = ?').get(clave) as unknown as Usuario;
  }

  comprobar(id: number) {
    if (!this.bd.sql.prepare('SELECT 1 FROM usuarios WHERE id = ?').get(id)) throw new NotFoundException('Ese usuario no existe.');
  }
}
