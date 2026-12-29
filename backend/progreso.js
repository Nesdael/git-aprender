// Guarda el progreso en un archivo JSON.

const fs = require('fs');
const path = require('path');

// Deja solo los datos que el juego conoce. Devuelve null si no tienen sentido.
function limpiarProgreso(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return null;
  const numeros = (objeto) => Object.fromEntries(Object.entries(objeto && typeof objeto === 'object' ? objeto : {})
    .filter(([clave, n]) => /^[\w-]{1,60}$/.test(clave) && Number.isInteger(n) && n >= 0 && n <= 100));
  const texto = (valor, largo) => (typeof valor === 'string' ? valor.slice(0, largo) : '');
  return {
    completadas: numeros(datos.completadas),
    quizzes: numeros(datos.quizzes),
    errores: Number.isInteger(datos.errores) && datos.errores > 0 ? datos.errores : 0,
    actual: texto(datos.actual, 60),
    nombre: texto(datos.nombre, 100),
  };
}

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

module.exports = { crearAlmacen, limpiarProgreso };
