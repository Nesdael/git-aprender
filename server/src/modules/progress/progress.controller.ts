import { Body, Controller, Delete, Get, HttpCode, Param, ParseIntPipe, Put } from '@nestjs/common';
import { ProgresoDto } from './progress.dto.js';
import { ProgressService } from './progress.service.js';

@Controller('progreso/:usuarioId')
export class ProgressController {
  constructor(private readonly progreso: ProgressService) {}

  // Va dentro de un objeto porque quien acaba de llegar todavía no tiene progreso.
  @Get()
  leer(@Param('usuarioId', ParseIntPipe) usuarioId: number) {
    return { progreso: this.progreso.leer(usuarioId) };
  }

  @Put()
  guardar(@Param('usuarioId', ParseIntPipe) usuarioId: number, @Body() progreso: ProgresoDto) {
    return { progreso: this.progreso.guardar(usuarioId, progreso) };
  }

  @Delete()
  @HttpCode(204)
  borrar(@Param('usuarioId', ParseIntPipe) usuarioId: number) {
    this.progreso.borrar(usuarioId);
  }
}
