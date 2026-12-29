// Ventanas de consulta: commit, insignias, chuleta y flujos.

// ---------- Detalle de un commit ----------

function abrirCommit(id) {
  const commit = git.commits[id];
  const antes = git.commits[commit.padres[0]]?.archivos ?? {};
  $('commit-titulo').textContent = commit.mensaje.split('\n')[0];
  escribir($('commit-datos'), `\`${id.slice(0, 7)}\` de ${commit.autor.split(' <')[0]}. Esto es lo que cambió:`);
  $('commit-cambios').replaceChildren(...lineasDiff(antes, commit.archivos).map((l) => {
    const linea = crear('div', l.clase);
    linea.textContent = l.texto || ' ';
    return linea;
  }));
  $('commit').showModal();
}

// ---------- Insignias ----------

$('abrir-insignias').addEventListener('click', () => {
  $('insignias-lista').replaceChildren(...INSIGNIAS.map((insignia) => {
    const ganada = insignia.ganada(progreso);
    const fila = crear('li', ganada ? 'ganada' : '');
    const sello = crear('div', 'sello');
    sello.append(crear('span', '', insignia.sello));
    const texto = crear('div');
    texto.append(crear('strong', '', insignia.titulo), crear('p', '', insignia.texto), crear('p', 'estado', ganada ? 'Conseguida' : 'Pendiente'));
    fila.append(sello, texto);
    return fila;
  }));
  $('insignias').showModal();
});

// ---------- Chuleta ----------

// Quita mayúsculas y tildes para que «area» encuentre «Área».
const simplificar = (texto) => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function mostrarChuleta() {
  const palabras = simplificar($('buscar').value).split(/\s+/).filter(Boolean);
  const bloques = [];
  for (const { grupo, comandos } of CHULETA) {
    const visibles = comandos.filter(({ comando, explica }) => {
      const texto = simplificar(`${grupo} ${comando} ${explica}`);
      return palabras.every((p) => texto.includes(p));
    });
    if (!visibles.length) continue;
    const bloque = crear('section');
    bloque.append(crear('h3', '', grupo));
    for (const { comando, explica } of visibles) {
      const boton = crear('button', 'receta');
      boton.type = 'button';
      boton.append(crear('code', '', comando), crear('span', '', explica));
      boton.addEventListener('click', () => usarComando(comando));
      bloque.append(boton);
    }
    bloques.push(bloque);
  }
  if (!bloques.length) bloques.push(crear('p', '', 'No hay nada con esas palabras. Prueba con otra, como «commit» o «historial».'));
  $('chuleta-lista').replaceChildren(...bloques);
}

// ---------- Comparación de flujos ----------

function abrirFlujos() {
  $('flujos-lista').replaceChildren(...FLUJOS.map((flujo) => {
    const bloque = crear('section');
    bloque.append(crear('h3', '', flujo.nombre), crear('p', '', flujo.como),
      crear('p', 'conviene', `Conviene si ${flujo.conviene}`), crear('p', 'no-conviene', `No conviene si ${flujo.evita}`));
    return bloque;
  }));
  $('flujos').showModal();
}
$('abrir-flujos').addEventListener('click', () => {
  abrirFlujos();
  if (!usado(git, 'ver-flujos')) git.registro.push('ver-flujos');
  comprobarMision();
  actualizar();
  bajarTerminal();
});
$('chuleta-flujos').addEventListener('click', () => { $('chuleta').close(); abrirFlujos(); });
