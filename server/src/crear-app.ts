import 'reflect-metadata';
import { ValidationPipe, type LogLevel } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';

// La usan main.ts y las pruebas, para que las dos arranquen igual.
export async function crearApp(logger: LogLevel[] = ['log', 'warn', 'error']) {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });
  app.setGlobalPrefix('api');
  // Revisa lo que llega con cada dto; whitelist quita los campos que no conoce.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.enableShutdownHooks();
  return app;
}
