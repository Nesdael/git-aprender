import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { NestExpressApplication } from '@nestjs/platform-express';

const CARPETA = fileURLToPath(new URL('../../client/dist', import.meta.url));

// Entrega la página ya compilada, para que con npm start baste un solo programa.
// Con npm run dev no hace falta: de eso se encarga Vite.
export function servirPagina(app: NestExpressApplication, carpeta = CARPETA) {
  if (!existsSync(carpeta)) return;
  app.useStaticAssets(carpeta);
  // Las direcciones como /mision/commit no son archivos: las resuelve React, así que reciben index.html.
  app.use((peticion: Peticion, respuesta: Respuesta, seguir: () => void) => {
    const esPagina = peticion.method === 'GET' && !peticion.path.startsWith('/api') && !peticion.path.includes('.');
    if (esPagina) respuesta.sendFile('index.html', { root: carpeta });
    else seguir();
  });
}

interface Peticion { method: string; path: string }
interface Respuesta { sendFile(archivo: string, opciones: { root: string }): void }
