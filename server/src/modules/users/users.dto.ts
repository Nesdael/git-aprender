import { Transform } from 'class-transformer';
import { Matches } from 'class-validator';

// Lo que llega para entrar. Sin contraseña ni correo: solo un nombre.
export class EntrarDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.normalize('NFC').trim().replace(/\s+/g, ' ') : value))
  @Matches(/^[\p{L}\p{N} _-]{2,20}$/u, { message: 'El nombre debe tener entre 2 y 20 letras, números, espacios o guiones.' })
  nombre!: string;
}

export interface Usuario {
  id: number;
  nombre: string;
}
