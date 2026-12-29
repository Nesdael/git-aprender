// GET /api/progreso devuelve el progreso guardado; PUT lo reemplaza.

const { falla, limpiarProgreso } = require('../validar');

const MAXIMO = 100_000; // bytes que se aceptan

async function atenderProgreso(peticion, respuesta, almacen) {
  if (peticion.method === 'GET') return responder(respuesta, almacen.leer());
  if (peticion.method !== 'PUT') throw falla(405, 'Solo se admite GET y PUT');
  // Exigir JSON impide que otra página web escriba aquí sin permiso del navegador.
  if (!/^application\/json/.test(peticion.headers['content-type'] ?? '')) throw falla(415, 'Hace falta JSON');
  const progreso = limpiarProgreso(await leerJson(peticion));
  if (!progreso) throw falla(400, 'Ese progreso no tiene la forma esperada');
  almacen.guardar(progreso);
  responder(respuesta, progreso);
}

function responder(respuesta, datos) {
  respuesta.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  respuesta.end(JSON.stringify(datos));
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

module.exports = { atenderProgreso };
