// Servidor del juego. Es opcional: sin él, index.html también funciona con doble clic.
//
//   node backend/servidor.js            abre el juego en http://localhost:4321
//   node backend/servidor.js --celular  además deja entrar desde el celular, en la misma wifi
//   node backend/servidor.js --abrir    además abre el navegador (lo usa iniciar.bat)

const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const { crearServidor } = require('./aplicacion');
const { crearAlmacen } = require('./almacen');

const conCelular = process.argv.includes('--celular');
const puerto = Number(process.env.PUERTO) || 4321;
const servidor = crearServidor(crearAlmacen(path.join(__dirname, 'datos', 'progreso.json')));
servidor.on('error', (error) => {
  console.error(error.code === 'EADDRINUSE' ? `El puerto ${puerto} está ocupado. ¿Ya tienes el juego abierto en otra ventana?` : error.message);
  process.exit(1);
});
// Sin --celular, el servidor solo atiende a este computador.
servidor.listen(puerto, conCelular ? '0.0.0.0' : '127.0.0.1', () => {
  console.log(`\nMetro Git está listo: http://localhost:${puerto}`);
  if (conCelular) {
    const redes = Object.values(os.networkInterfaces()).flat().filter((r) => r.family === 'IPv4' && !r.internal);
    for (const { address } of redes) console.log(`Desde el celular, en la misma wifi: http://${address}:${puerto}`);
  }
  if (process.argv.includes('--abrir') && process.platform === 'win32') exec(`start http://localhost:${puerto}`);
  console.log('Para apagarlo, pulsa Ctrl + C.\n');
});
