import { networkInterfaces } from 'node:os';
import { crearApp } from './crear-app.js';
import { servirPagina } from './pagina.js';

const PUERTO = Number(process.env.PORT ?? 4000);
const conCelular = process.argv.includes('--celular');

const app = await crearApp(['warn', 'error']);
servirPagina(app);

try {
  // Sin --celular, solo se puede entrar desde este computador.
  await app.listen(PUERTO, conCelular ? '0.0.0.0' : '127.0.0.1');
} catch (error) {
  const ocupado = (error as NodeJS.ErrnoException).code === 'EADDRINUSE';
  console.error(ocupado ? `El puerto ${PUERTO} está ocupado. ¿Ya tienes el juego abierto en otra ventana?` : error);
  process.exit(1);
}

console.log(`Servidor de Metro Git listo: http://localhost:${PUERTO}`);
if (conCelular) {
  const redes = Object.values(networkInterfaces()).flat().filter((red) => red?.family === 'IPv4' && !red.internal);
  for (const red of redes) console.log(`Desde el celular, en la misma wifi: http://${red?.address}:${PUERTO}`);
}
