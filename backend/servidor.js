// Servidor del juego. Es opcional: sin él, index.html también funciona con doble clic.
//
//   node backend/servidor.js            abre el juego en http://localhost:4321
//   node backend/servidor.js --celular  además deja entrar desde el celular, en la misma wifi
//   node backend/servidor.js --abrir    además abre el navegador (lo usa iniciar.bat)
//
// Hace dos cosas: entrega los archivos del frontend y guarda tu progreso en el computador.
//   GET /api/progreso   devuelve el progreso guardado
//   PUT /api/progreso   lo reemplaza

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { exec } = require('child_process');
const { crearAlmacen, limpiarProgreso } = require('./progreso');

const RAIZ = path.join(__dirname, '..');
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const MAXIMO = 100_000; // bytes que se aceptan en un PUT

function crearServidor(almacen) {
  return http.createServer(async (peticion, respuesta) => {
    try {
      const { pathname } = new URL(peticion.url, 'http://localhost');
      if (pathname === '/api/progreso') await atenderProgreso(peticion, respuesta, almacen);
      else entregarArchivo(peticion, respuesta, pathname);
    } catch (error) {
      if (!error.estado) console.error(error);
      responder(respuesta, error.estado ?? 500, { error: error.estado ? error.message : 'Algo falló en el servidor' });
    }
  });
}

const falla = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });

function responder(respuesta, estado, datos) {
  respuesta.writeHead(estado, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  respuesta.end(JSON.stringify(datos));
}

async function atenderProgreso(peticion, respuesta, almacen) {
  if (peticion.method === 'GET') return responder(respuesta, 200, almacen.leer());
  if (peticion.method !== 'PUT') throw falla(405, 'Solo se admite GET y PUT');
  // Exigir JSON impide que otra página web escriba aquí sin permiso del navegador.
  if (!/^application\/json/.test(peticion.headers['content-type'] ?? '')) throw falla(415, 'Hace falta JSON');
  const progreso = limpiarProgreso(await leerJson(peticion));
  if (!progreso) throw falla(400, 'Ese progreso no tiene la forma esperada');
  almacen.guardar(progreso);
  responder(respuesta, 200, progreso);
}

async function leerJson(peticion) {
  const trozos = [];
  let total = 0;
  for await (const trozo of peticion) {
    total += trozo.length;
    if (total > MAXIMO) throw falla(413, 'Demasiados datos');
    trozos.push(trozo);
  }
  try {
    return JSON.parse(Buffer.concat(trozos).toString('utf8'));
  } catch {
    throw falla(400, 'El JSON está mal escrito');
  }
}

// Solo se entrega index.html y lo que hay dentro de frontend/.
function entregarArchivo(peticion, respuesta, pathname) {
  if (!['GET', 'HEAD'].includes(peticion.method)) throw falla(405, 'Solo se admite GET');
  let ruta;
  try {
    ruta = path.join(RAIZ, pathname === '/' ? 'index.html' : decodeURIComponent(pathname));
  } catch {
    throw falla(400, 'Dirección mal escrita');
  }
  const permitido = ruta === path.join(RAIZ, 'index.html') || ruta.startsWith(path.join(RAIZ, 'frontend') + path.sep);
  const tipo = TIPOS[path.extname(ruta)];
  if (!permitido || !tipo || !fs.existsSync(ruta)) throw falla(404, 'No existe');
  respuesta.writeHead(200, { 'Content-Type': `${tipo}; charset=utf-8`, 'Cache-Control': 'no-cache' });
  respuesta.end(peticion.method === 'HEAD' ? undefined : fs.readFileSync(ruta));
}

// ---------- Arranque ----------

if (require.main === module) {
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
}

module.exports = { crearServidor };
