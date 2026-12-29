import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsInt, IsString, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { EsMarcador } from './marcador.js';

export class FalloDto {
  @IsString() @MaxLength(2000) comando!: string;
  @IsString() @MaxLength(2000) motivo!: string;
  @IsString() @MaxLength(40) mision!: string;
}

// Lo mismo que guarda la página en el navegador (client/src/modules/progress/tipos.ts).
export class ProgresoDto {
  @EsMarcador(0, 100) completadas!: Record<string, number>; // misión -> puntos
  @EsMarcador(0, 5) quizzes!: Record<string, number>;       // quiz -> aciertos
  @IsInt() @Min(0) @Max(1_000_000) errores!: number;
  @IsArray() @ArrayMaxSize(20) @ValidateNested({ each: true }) @Type(() => FalloDto) fallos!: FalloDto[];
  @IsString() @MaxLength(40) actual!: string;
  @IsString() @MaxLength(200) nombre!: string;
}
