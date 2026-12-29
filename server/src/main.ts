import { crearApp } from './crear-app.js';

const PUERTO = Number(process.env.PORT ?? 4000);

const app = await crearApp();
// Solo se puede entrar desde este computador; la página llega a él a través de Vite.
await app.listen(PUERTO, '127.0.0.1');
console.log(`Servidor de Metro Git en http://localhost:${PUERTO}/api`);
