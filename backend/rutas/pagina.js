// Entrega la página: solo index.html y lo que hay dentro de frontend/.

const fs = require('fs');
const path = require('path');
const { falla } = require('../validar');

const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

function entregarPagina(peticion, respuesta, pathname) {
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

module.exports = { entregarPagina };
