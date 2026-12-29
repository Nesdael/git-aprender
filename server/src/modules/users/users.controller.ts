import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { EntrarDto } from './users.dto.js';
import { UsersService } from './users.service.js';

@Controller('usuarios')
export class UsersController {
  constructor(private readonly usuarios: UsersService) {}

  @Post()
  @HttpCode(200)
  entrar(@Body() { nombre }: EntrarDto) {
    return this.usuarios.entrar(nombre);
  }
}
