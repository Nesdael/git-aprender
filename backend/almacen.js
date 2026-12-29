// Guarda el progreso en un archivo JSON.

const fs = require('fs');
const path = require('path');
const { limpiarProgreso } = require('./validar');

function crearAlmacen(archivo) {
  return {
    leer() {
      try {
        return limpiarProgreso(JSON.parse(fs.readFileSync(archivo, 'utf8'))) ?? {};
      } catch {
        return {}; // todavía no hay nada guardado
      }
    },
    // Escribe primero en otro archivo: si se va la luz a la mitad, no se daña el bueno.
    guardar(progreso) {
      fs.mkdirSync(path.dirname(archivo), { recursive: true });
      fs.writeFileSync(`${archivo}.nuevo`, JSON.stringify(progreso, null, 2));
      fs.renameSync(`${archivo}.nuevo`, archivo);
    },
  };
}

module.exports = { crearAlmacen };
