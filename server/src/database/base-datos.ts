import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { Injectable, type OnApplicationShutdown } from '@nestjs/common';
import { MIGRACIONES } from './migraciones.js';

const ARCHIVO = fileURLToPath(new URL('../../datos/metro.db', import.meta.url));

// La conexión con SQLite, que ya viene dentro de Node. Todo se guarda en server/datos/metro.db.
@Injectable()
export class BaseDatos implements OnApplicationShutdown {
  readonly sql: DatabaseSync;

  constructor() {
    const archivo = process.env.METRO_BD ?? ARCHIVO; // las pruebas usan otra base
    if (archivo !== ':memory:') mkdirSync(dirname(archivo), { recursive: true });
    this.sql = new DatabaseSync(archivo);
    this.migrar();
  }

  // user_version es un número que SQLite guarda en el archivo: cuántas migraciones lleva aplicadas.
  private migrar() {
    const { user_version: hechas } = this.sql.prepare('PRAGMA user_version').get() as { user_version: number };
    MIGRACIONES.slice(hechas).forEach((migracion, i) => {
      this.sql.exec(`BEGIN; ${migracion} PRAGMA user_version = ${hechas + i + 1}; COMMIT;`);
    });
  }

  onApplicationShutdown() {
    this.sql.close();
  }
}
