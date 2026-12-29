// La terminal: leer la línea, ejecutarla y mostrar la respuesta.

$('formulario').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const linea = $('entrada').value.trim();
  $('entrada').value = '';
  if (!linea) return;

  if (historial[historial.length - 1] !== linea) historial.push(linea);
  posicion = historial.length;
  imprimir(`${$('indicador').textContent} ${linea}`, 'orden');

  const antes = JSON.stringify({ ...git, registro: 0, vistos: 0 }); // para saber si el comando cambió algo
  const pasosAntes = logrados.filter(Boolean).length;
  const respuesta = ejecutarLinea(git, linea);
  if (respuesta.accion?.tipo === 'limpiar') $('salida').replaceChildren();
  if (respuesta.error) {
    imprimirFallo(respuesta);
  } else {
    for (const l of respuesta.lineas) imprimir(l.texto ?? l, l.clase);
    if (respuesta.explicacion) imprimirNota(respuesta.explicacion, 'explicacion');
  }
  const equivocacion = esEquivocacion(respuesta);
  marcarTerminal(equivocacion ? 'error' : respuesta.error ? 'atencion' : 'bien');
  if (equivocacion) apuntarFallo(linea, respuesta);
  else quitarError();

  const aviso = comprobarMision();
  const avanzo = terminada || logrados.filter(Boolean).length > pasosAntes;
  const cambio = antes !== JSON.stringify({ ...git, registro: 0, vistos: 0 });
  if (!respuesta.error && cambio && !avanzo && !aviso && !mision.libre) avisarPendiente(linea);
  actualizar();
  if (equivocacion) mostrarError(linea, respuesta);
  bajarTerminal();
  if (respuesta.accion?.tipo === 'editar') abrirEditor(respuesta.accion.archivo);
});

$('entrada').addEventListener('keydown', (evento) => {
  if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') {
    evento.preventDefault();
    posicion = Math.min(historial.length, Math.max(0, posicion + (evento.key === 'ArrowUp' ? -1 : 1)));
    $('entrada').value = historial[posicion] ?? '';
  } else if (evento.key === 'Tab' && !evento.shiftKey && autocompletar()) {
    evento.preventDefault();
  }
});

// Completa la última palabra con Tab. Devuelve false si no hay nada que completar.
function autocompletar() {
  const partes = $('entrada').value.split(' ');
  const palabra = partes[partes.length - 1];
  if (!palabra) return false;
  let opciones = [...Object.keys(git.archivos), 
    ...(partes[0] === 'git' ? Object.keys({ ...git.ramas, ...git.remotas, ...git.remotos }) : [])];
  if (partes.length === 1) opciones = ['git', ...Object.keys(COMANDOS_CONSOLA)];
  else if (partes.length === 2 && partes[0] === 'git') opciones = Object.keys(COMANDOS_GIT);
  const encontradas = opciones.filter((o) => o.startsWith(palabra));
  if (encontradas.length !== 1) return false;
  partes[partes.length - 1] = `${encontradas[0]} `;
  $('entrada').value = partes.join(' ');
  return true;
}

// Un toque en la terminal lleva a escribir, salvo que se esté seleccionando texto.
$('salida').addEventListener('click', () => {
  if (!String(getSelection())) $('entrada').focus({ preventScroll: true });
});

// Botones para escribir menos en el celular. La barra | marca dónde queda el cursor.
for (const atajo of ['git ', 'status', 'add ', 'commit -m "|"', 'log', 'diff', 'switch ', 'push ', 'pull ', '-u origin ', 'merge ', 'restore ', 'reset ', 'stash', '--', 'HEAD~1', '"|"', '↑']) {
  const boton = crear('button', '', atajo.replace('|', '').trim());
  boton.type = 'button';
  if (atajo === '↑') boton.setAttribute('aria-label', 'Comando anterior');
  boton.addEventListener('click', () => {
    const entrada = $('entrada');
    entrada.focus({ preventScroll: true });
    if (atajo === '↑') {
      posicion = Math.max(0, posicion - 1);
      entrada.value = historial[posicion] ?? '';
      return;
    }
    const inicio = entrada.selectionStart;
    const cursor = atajo.includes('|') ? atajo.indexOf('|') : atajo.length;
    entrada.setRangeText(atajo.replace('|', ''), inicio, entrada.selectionEnd);
    entrada.setSelectionRange(inicio + cursor, inicio + cursor);
  });
  $('atajos').append(boton);
}

// Lleva el comando a la terminal y deja seleccionado lo primero que hay que cambiar.
function usarComando(comando) {
  $('chuleta').close();
  escribirEnTerminal(comando);
}

function escribirEnTerminal(comando) {
  const hueco = /<[^>]+>/.exec(comando);
  $('entrada').value = comando;
  $('entrada').focus();
  if (hueco) $('entrada').setSelectionRange(hueco.index, hueco.index + hueco[0].length);
}

$('buscar').addEventListener('input', mostrarChuleta);
$('abrir-chuleta').addEventListener('click', () => {
  $('buscar').value = '';
  mostrarChuleta();
  $('chuleta').showModal();
});
