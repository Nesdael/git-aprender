// Revisa los datos que llegan de fuera antes de usarlos.

// Un error que se le cuenta a quien hizo la petición.
const falla = (estado, mensaje) => Object.assign(new Error(mensaje), { estado });

// Deja solo los datos que el juego conoce. Devuelve null si no tienen sentido.
function limpiarProgreso(datos) {
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) return null;
  const numeros = (objeto) => Object.fromEntries(Object.entries(objeto && typeof objeto === 'object' ? objeto : {})
    .filter(([clave, n]) => /^[\w-]{1,60}$/.test(clave) && Number.isInteger(n) && n >= 0 && n <= 100));
  const texto = (valor, largo) => (typeof valor === 'string' ? valor.slice(0, largo) : '');
  const fallos = (Array.isArray(datos.fallos) ? datos.fallos : [])
    .filter((f) => typeof f?.comando === 'string').slice(0, 20)
    .map((f) => ({ comando: texto(f.comando, 200), motivo: texto(f.motivo, 400), mision: texto(f.mision, 60) }));
  return {
    completadas: numeros(datos.completadas),
    quizzes: numeros(datos.quizzes),
    errores: Number.isInteger(datos.errores) && datos.errores > 0 ? datos.errores : 0,
    fallos,
    actual: texto(datos.actual, 60),
    nombre: texto(datos.nombre, 100),
  };
}

module.exports = { falla, limpiarProgreso };
