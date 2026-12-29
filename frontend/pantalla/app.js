// Une todas las piezas y arranca el juego. Se carga al final.

const dibujarRepositorio = crearDibujo($('dibujo'), $('lienzo'), $('nota-dibujo'), abrirCommit);
const dibujarZonas = crearZonas($('zonas'), $('cajon'), abrirEditor, () => mostrarVista('github'));
const dibujarGithub = crearVistaGithub($('github'), {
  alCambiar: () => { comprobarMision(); actualizar(); bajarTerminal(); },
  alClonar: (comando) => escribirEnTerminal(comando),
});

function actualizar(animar = true) {
  dibujarZonas(git, animar);
  dibujarRepositorio(git); // después de las zonas, porque usa el sitio que dejan libre
  dibujarGithub(git);
  $('ver-github').hidden = !git.github;
  $('pestanas').classList.toggle('sin-github', !git.github);
  mostrarMision();
  mostrarAvance();
  $('indicador').textContent = textoIndicador();
  guardarLibre();
}

// ---------- Pestañas: dibujo, zonas y GitHub ----------

function mostrarVista(vista) {
  $('taller').dataset.vista = vista;
  if (vista === 'dibujo') dibujarRepositorio(git);
  for (const b of document.querySelectorAll('[data-ver]')) b.setAttribute('aria-pressed', b.dataset.ver === vista);
}
for (const boton of document.querySelectorAll('[data-ver]')) {
  boton.addEventListener('click', () => mostrarVista(boton.dataset.ver));
}

addEventListener('resize', () => dibujarRepositorio(git));

// ---------- Empezar ----------

empezarMision(progreso.actual);
traerDelServidor().then((otraMision) => {
  if (otraMision && !historial.length) empezarMision(progreso.actual);
  mostrarCurso();
  mostrarAvance();
});
if (matchMedia('(min-width: 900px)').matches) $('entrada').focus({ preventScroll: true });
