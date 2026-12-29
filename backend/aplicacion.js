// Recibe cada petición, la lleva a su ruta y responde los errores siempre igual.

const http = require('http');
const { atenderProgreso } = require('./rutas/progreso');
const { entregarPagina } = require('./rutas/pagina');

function crearServidor(almacen) {
  return http.createServer(async (peticion, respuesta) => {
    try {
      const { pathname } = new URL(peticion.url, 'http://localhost');
      if (pathname === '/api/progreso') await atenderProgreso(peticion, respuesta, almacen);
      else entregarPagina(peticion, respuesta, pathname);
    } catch (error) {
      // Los errores con "estado" son culpa de quien pide; los demás son fallos nuestros.
      if (!error.estado) console.error(error);
      const mensaje = error.estado ? error.message : 'Algo falló en el servidor';
      respuesta.writeHead(error.estado ?? 500, { 'Content-Type': 'application/json; charset=utf-8' });
      respuesta.end(JSON.stringify({ error: mensaje }));
    }
  });
}

module.exports = { crearServidor };
