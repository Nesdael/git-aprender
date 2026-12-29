import { Global, Module } from '@nestjs/common';
import { BaseDatos } from './base-datos.js';

// Global: cualquier módulo puede usar la base de datos sin importar este.
@Global()
@Module({ providers: [BaseDatos], exports: [BaseDatos] })
export class DatabaseModule {}
