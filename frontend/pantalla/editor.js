// El editor de archivos, con ayuda para resolver conflictos.

let archivoAbierto = '';

function abrirEditor(nombre) {
  archivoAbierto = nombre;
  $('editor-titulo').textContent = nombre;
  $('editor-texto').value = git.archivos[nombre] ?? '';
  $('editor').returnValue = '';
  mostrarConflicto();
  $('editor').showModal();
  $('editor-texto').focus();
}

// Busca el primer conflicto que quede en el texto y ofrece botones para resolverlo.
const CONFLICTO = /^<<<<<<< .*\n([\s\S]*?)^=======\n([\s\S]*?)^>>>>>>> (.*)\n?/m;

function mostrarConflicto() {
  const texto = $('editor-texto').value;
  const encontrado = CONFLICTO.exec(texto);
  $('conflicto').hidden = !encontrado;
  if (!encontrado) return;
  const quedan = texto.match(/^<<<<<<< /gm).length;
  $('conflicto-titulo').textContent = quedan > 1 ? `Quedan ${quedan} conflictos. Este es el primero:` : 'Los dos lados cambiaron lo mismo. ¿Qué se queda?';
  $('conflicto-nuestro').textContent = encontrado[1] || '(nada)';
  $('conflicto-suyo').textContent = encontrado[2] || '(nada)';
  $('conflicto-otro').textContent = `Lo que llega (${encontrado[3]})`;
}

for (const boton of document.querySelectorAll('[data-lado]')) {
  boton.addEventListener('click', () => {
    $('editor-texto').value = $('editor-texto').value.replace(CONFLICTO, (_, nuestro, suyo) =>
      ({ nuestro, suyo, ambos: nuestro + suyo })[boton.dataset.lado]);
    mostrarConflicto();
    if ($('conflicto').hidden) $('editor-texto').focus();
  });
}
$('editor-texto').addEventListener('input', mostrarConflicto);

$('editor').addEventListener('close', () => {
  if ($('editor').returnValue !== 'guardar') return;
  let texto = $('editor-texto').value;
  if (texto && !texto.endsWith('\n')) texto += '\n';
  git.archivos[archivoAbierto] = texto;
  const falta = git.fusion?.conflictos.includes(archivoAbierto) && !tieneMarcas(texto);
  imprimirNota(`Guardaste \`${archivoAbierto}\` en tu directorio de trabajo.${falta ? ` Para marcarlo como resuelto: \`git add ${archivoAbierto}\`.` : ''}`, 'ayuda');
  comprobarMision();
  actualizar();
  bajarTerminal();
});
