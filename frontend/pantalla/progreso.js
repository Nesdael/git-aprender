// El progreso de quien juega: guardarlo, mostrarlo y anunciar insignias.

const CLAVE = 'metro-git';
const progresoNuevo = () => ({
  completadas: {},             // misión -> puntos
  quizzes: {},                 // quiz -> aciertos
  errores: 0,                  // cuántas veces, en total
  fallos: [],                  // los últimos: { comando, motivo, mision }
  actual: MISIONES[0].id,
  nombre: '',
});

function cargarProgreso() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    return { ...progresoNuevo(), ...guardado };
  } catch {
    return progresoNuevo(); // sin permiso para guardar o datos dañados
  }
}

function guardarProgreso() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(progreso));
  } catch { /* se puede jugar igual, solo que no se guarda */ }
  guardarEnServidor();
}

let progreso = cargarProgreso();

// ---------- Copia en el servidor (backend/servidor.js) ----------

// Con doble clic no hay servidor, y el juego funciona igual.
let hayServidor = false;
let relojServidor;

async function pedirProgreso(opciones) {
  const respuesta = await fetch('/api/progreso', opciones);
  if (!respuesta.ok) throw new Error(`El servidor respondió ${respuesta.status}`);
  return respuesta.json();
}

function guardarEnServidor() {
  if (!hayServidor) return;
  clearTimeout(relojServidor); // si hay varios cambios seguidos, se envía solo el último
  relojServidor = setTimeout(() => {
    pedirProgreso({ method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(progreso) })
      .catch(() => { /* sigue guardado en el navegador; se enviará con el próximo cambio */ });
  }, 300);
}

// Al abrir, junta lo que hay en el servidor con lo de este navegador. Devuelve si trajo una misión distinta.
async function traerDelServidor() {
  if (!location.protocol.startsWith('http')) return false;
  try {
    const otro = await pedirProgreso();
    hayServidor = true;
    const antes = progreso.actual;
    progreso = combinarProgreso(progreso, otro);
    guardarProgreso();
    return progreso.actual !== antes;
  } catch {
    return false; // la página está en un sitio sin backend
  }
}

function mostrarAvance() {
  contarErrores();
  const hechas = MISIONES.filter((m) => tiene(progreso.completadas, m.id));
  $('avance-texto').textContent = `${hechas.length} de ${MISIONES.length} misiones`;
  $('barra-relleno').style.width = `${(hechas.length / MISIONES.length) * 100}%`;
  const deMisiones = hechas.reduce((suma, m) => suma + progreso.completadas[m.id], 0);
  const deQuizzes = Object.values(progreso.quizzes).reduce((suma, aciertos) => suma + aciertos * PUNTOS_PREGUNTA, 0);
  $('puntos').textContent = deMisiones + deQuizzes;
}

// Cambia el progreso, lo guarda y anuncia las insignias que se acaban de ganar.
function premiar(cambiarProgreso) {
  const antes = INSIGNIAS.filter((i) => i.ganada(progreso));
  cambiarProgreso();
  guardarProgreso();
  const nuevas = INSIGNIAS.filter((i) => i.ganada(progreso) && !antes.includes(i));
  if (nuevas.length) anunciar(`Nueva insignia: ${nuevas.map((i) => i.titulo).join(', ')}`);
}

let relojAnuncio;
function anunciar(texto) {
  $('anuncio').textContent = texto;
  $('anuncio').classList.add('visible');
  clearTimeout(relojAnuncio);
  relojAnuncio = setTimeout(() => $('anuncio').classList.remove('visible'), 5000);
}
