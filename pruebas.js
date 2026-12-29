// Comprueba que todas las misiones se pueden completar y que los errores
// típicos se explican. No hace falta para jugar. Para usarlo: node pruebas.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// Carga los archivos del juego igual que lo haría la página.
const contexto = vm.createContext({});
for (const archivo of ['git.js', 'git-deshacer.js', 'git-ramas.js', 'consola.js', 'misiones.js', 'extras.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'js', archivo), 'utf8'), contexto, { filename: archivo });
}
const {
  MISIONES, NIVELES, QUIZZES, CHULETA, INSIGNIAS, COMANDOS_GIT, prepararMision, revisarObjetivos, ejecutarLinea, combinarTexto,
} = vm.runInContext(`({
  MISIONES, NIVELES, QUIZZES, CHULETA, INSIGNIAS, COMANDOS_GIT, prepararMision, revisarObjetivos, ejecutarLinea, combinarTexto,
})`, contexto);
const mision = (id) => MISIONES.find((m) => m.id === id);

let fallos = 0;
function prueba(nombre, funcion) {
  try {
    funcion();
    console.log(`  bien   ${nombre}`);
  } catch (error) {
    fallos++;
    console.log(`  FALLO  ${nombre}\n         ${error.message}`);
  }
}

console.log('\nMisiones: se resuelven con sus propias pistas');
for (const mision of MISIONES) {
  prueba(mision.titulo, () => {
    const git = prepararMision(mision);
    const ensayo = prepararMision({ ...mision, comandos: [] });
    if (mision.comandos.length) ensayo.config.global = git.config.global;
    for (const c of mision.comandos) assert(!ejecutarLinea(ensayo, c).error, `al preparar falla «${c}»`);
    let logrados = revisarObjetivos(mision, git);
    assert(!mision.aviso?.(git, logrados), 'empieza con un aviso activo');
    mision.objetivos.forEach((objetivo, i) => {
      assert(!logrados[i], `«${objetivo.texto}» ya estaba cumplido antes de hacerlo`);
      const respuesta = ejecutarLinea(git, objetivo.solucion);
      assert(!respuesta.error || respuesta.conflicto, `«${objetivo.solucion}» dio error: ${JSON.stringify(respuesta.lineas)}`);
      logrados = revisarObjetivos(mision, git, logrados);
      assert(logrados[i], `«${objetivo.solucion}» no cumple «${objetivo.texto}»`);
      const aviso = mision.aviso?.(git, logrados);
      assert(!aviso, `tras «${objetivo.solucion}» sale un aviso: ${aviso}`);
    });
    assert(logrados.every(Boolean), 'al final quedó algún objetivo sin cumplir');
  });
}

console.log('\nErrores típicos: cada uno se explica');
const [primera, segunda] = MISIONES;
const errores = [
  [primera, 'git status', 'git init'],
  [primera, 'git config user.name "Ana"', '--global'],
  [primera, 'git config --global user.name = "Ana"', 'signo igual'],
  [segunda, 'git add', 'nombre-del-archivo'],
  [segunda, 'git add horario.txt', 'horarios.txt'],
  [segunda, 'git add <horarios.txt>', 'nombre real'],
  [segunda, 'git commit -m "sin preparar"', 'git add'],
  [segunda, 'git add horarios.txt && git commit', '-m'],
  [segunda, 'git add horarios.txt && git commit -m', 'mensaje'],
  [segunda, 'git add horarios.txt && git commit -m ""', 'comillas'],
  [segunda, 'git add horarios.txt && git commit -m primer commit', 'comillas'],
  [segunda, 'git commit -m "abierto', 'comillas'],
  [segunda, 'git comit', 'git commit'],
  [segunda, 'gti status', 'git'],
  [segunda, 'Git status', 'minúsculas'],
  [segunda, 'status', 'git status'],
  [segunda, 'git log', 'primer commit'],
  [segunda, 'git push', 'más adelante'],
  [segunda, 'git restore horarios.txt', 'ninguna versión'],
  [segunda, 'git commit --amend -m "x"', 'todavía no hay'],
  [mision('tachones'), 'git reset --hard HEAD~5', 'git log --oneline'],
  [mision('tachones'), 'git revert HEAD', 'git stash'],
  [mision('tachones'), 'git stash pop', 'vacío'],
  [mision('detective'), 'git show abcdef1', 'git log --oneline'],
  [mision('linea-2'), 'git switch linea-2', 'git switch -c linea-2'],
  [mision('linea-2'), 'git branch linea 2 nueva', 'espacios'],
  [mision('linea-2'), 'git merge nada', 'No existe la rama'],
  [mision('transbordo'), 'git switch linea2', 'linea-2'],
  [mision('transbordo'), 'git branch -d linea-2', 'cámbiate'],
  [mision('dos-equipos'), 'git branch -d tarifas', 'git branch -D tarifas'],
  [mision('dos-equipos'), 'git merge --abort', 'nada que cancelar'],
  [mision('choque'), 'git merge verano', 'git add horarios.txt'],
  [mision('choque'), 'git merge verano && git commit', 'git commit'],
  [mision('versiones'), 'git switch HEAD~1', '--detach'],
  [mision('versiones'), 'git tag -a v1.0', '-m'],
  [segunda, 'constructor', 'help'],
  [segunda, 'git constructor', 'git help'],
];
for (const [mision, linea, esperado] of errores) {
  prueba(linea, () => {
    const respuesta = ejecutarLinea(prepararMision(mision), linea);
    assert(respuesta.error, 'debía dar error');
    assert(respuesta.explicacion.includes(esperado), `la explicación no menciona «${esperado}»: ${respuesta.explicacion}`);
  });
}

console.log('\nOtros caminos');
const correr = (git, ...lineas) => lineas.map((l) => {
  const respuesta = ejecutarLinea(git, l);
  assert(!respuesta.error || respuesta.conflicto, `«${l}» dio error: ${JSON.stringify(respuesta)}`);
  return respuesta.lineas.map((x) => x.texto ?? x).join('\n');
});

prueba('add . avisa y se puede corregir', () => {
  const git = prepararMision(segunda);
  correr(git, 'git status', 'git add .');
  assert(segunda.aviso(git).includes('rm --cached'));
  correr(git, 'git rm --cached chismes.txt', 'git commit -m "Horarios"', 'git log');
  assert(segunda.objetivos.every((o) => o.cumplido(git)));
  assert('chismes.txt' in git.archivos, 'el archivo debe seguir en la carpeta');
});
prueba('commit con chismes avisa que hay que reiniciar', () => {
  const git = prepararMision(segunda);
  correr(git, 'git add *.txt', 'git commit -m "Todo"');
  assert(segunda.aviso(git).includes('Reiniciar'));
});
prueba('comillas y guiones de celular', () => {
  const git = prepararMision(primera);
  correr(git, 'git config —global user.name “Ana Pérez”');
  assert.equal(git.config.global['user.name'], 'Ana Pérez');
});
prueba('modificar, commit -am, borrar y ver log', () => {
  const git = prepararMision(segunda);
  correr(git, 'git add horarios.txt', 'git commit -m "Uno"', 'echo "Domingos: cerrado" >> horarios.txt');
  const [estado, commit] = correr(git, 'git status', 'git commit -am "Dos"');
  assert(estado.includes('modificado:'));
  assert(commit.includes('1 inserción(+)') && !commit.includes('borrado'), commit);
  const [, , borrado, , log] = correr(git, 'rm horarios.txt', 'git add horarios.txt', 'git status',
    'git commit -m "Tres"', 'git log --oneline');
  assert(borrado.includes('borrado:'));
  assert.equal(log.split('\n').length, 3);
});

prueba('gitignore: patrones, excepciones y archivos ya seguidos', () => {
  const git = prepararMision(segunda);
  correr(git, 'git add horarios.txt', 'echo "*.txt" > .gitignore', 'echo "!chismes.txt" >> .gitignore', 'touch a.txt');
  const [estado] = correr(git, 'git status');
  assert(estado.includes('chismes.txt') && estado.includes('horarios.txt') && !estado.includes('a.txt'), estado);
  assert(ejecutarLinea(git, 'git add a.txt').error);
});
prueba('combinar textos: cambios separados se unen, los mismos chocan', () => {
  assert.equal(combinarTexto('a\nb\nc\nd\n', 'A\nb\nc\nd\n', 'a\nb\nc\nD\n', 'x').texto, 'A\nb\nc\nD\n');
  assert(combinarTexto('a\nb\n', 'a\nX\n', 'a\nY\n', 'x').conflicto);
  assert(!combinarTexto('a\nb\n', 'a\nX\n', 'a\nX\n', 'x').conflicto);
});
prueba('reset --hard no toca archivos sin seguimiento y avisa si se pierde trabajo', () => {
  const git = prepararMision(mision('marcha-atras'));
  correr(git, 'touch nuevo.txt', 'echo "x" >> avisos.txt');
  const respuesta = ejecutarLinea(git, 'git reset --hard HEAD~1');
  assert(respuesta.explicacion.includes('no se pueden recuperar') && 'nuevo.txt' in git.archivos);
});
prueba('stash no pisa cambios nuevos y no se pierde', () => {
  const git = prepararMision(mision('urgencia'));
  correr(git, 'git stash', 'echo "otra cosa" >> tarifas.txt');
  assert(ejecutarLinea(git, 'git stash pop').error);
  assert.equal(git.stash.length, 1);
});

prueba('rebase con conflicto: resolver, continuar y también cancelar', () => {
  const git = prepararMision(mision('choque'));
  const antes = git.ramas.main;
  correr(git, 'git rebase verano', 'git rebase --abort');
  assert(git.HEAD.rama === 'main' && git.ramas.main === antes && !git.fusion);
  correr(git, 'git rebase verano', 'echo "resuelto" > horarios.txt', 'git add .', 'git rebase --continue');
  assert(git.HEAD.rama === 'main' && git.archivos['horarios.txt'] === 'resuelto\n');
});
prueba('no deja cambiar de rama si se pierde trabajo', () => {
  const git = prepararMision(mision('choque'));
  correr(git, 'echo "a medias" >> horarios.txt');
  assert(ejecutarLinea(git, 'git switch verano').explicacion.includes('git stash'));
});
prueba('log --graph dibuja la fusión', () => {
  const git = prepararMision(mision('dos-equipos'));
  const [, log] = correr(git, 'git merge tarifas', 'git log --oneline --graph');
  assert.deepEqual(log.split('\n').map((l) => l.replace(/[0-9a-f]{7}.*/, '').trimEnd()), ['*', '|\\', '* |', '| *', '|/', '*'], log);
});

console.log('\nAvisos: cuando te desvías, el juego dice cómo volver');
const desvios = [
  ['que-cambio', ['echo "x" >> horarios.txt', 'git add .'], 'restore --staged'],
  ['que-cambio', ['echo "x" >> horarios.txt', 'git commit -am "x"'], 'Reiniciar'],
  ['no-viaja', ['git add .'], 'rm --cached'],
  ['no-viaja', ['echo "claves.env" > .gitignore', 'echo "*.log" > .gitignore'], 'claves.env'],
  ['tachones', ['git reset --hard'], 'Reiniciar'],
  ['con-las-prisas', ['git add .', 'git commit -m "Descuentos"'], '--amend'],
  ['con-las-prisas', ['git add .', 'git commit --amend --no-edit'], 'errata'],
  ['marcha-atras', ['git reset --hard HEAD~1'], 'Reiniciar'],
  ['marcha-atras', ['git reset HEAD~1'], '--soft'],
  ['sin-borrar', ['git reset --hard HEAD~2'], 'git revert'],
  ['sin-borrar', ['git revert HEAD'], 'tarifas'],
  ['urgencia', ['git commit -am "todo"'], 'stash'],
  ['urgencia', ['git restore .'], 'Reiniciar'],
  ['linea-2', ['git branch linea-2', 'touch linea2.txt', 'git add .', 'git commit -m "x"'], 'Reiniciar'],
  ['transbordo', ['git switch main', 'git branch -D linea-2'], 'reflog'],
  ['choque', ['git merge verano', 'git add .', 'git commit'], 'marcas'],
  ['choque', ['git merge verano', 'git merge --abort'], 'Reiniciar'],
  ['via-recta', ['git switch main', 'git merge avisos'], 'git rebase main'],
  ['solo-uno', ['git merge experimento'], 'Reiniciar'],
  ['versiones', ['git tag v1.0 HEAD~1'], 'git tag -d v1.0'],
];
for (const [id, lineas, esperado] of desvios) {
  prueba(`${id}: ${lineas.join(' ; ')}`, () => {
    const git = prepararMision(mision(id));
    let logrados = [];
    for (const linea of lineas) {
      correr(git, linea);
      logrados = revisarObjetivos(mision(id), git, logrados);
    }
    assert(!logrados.every(Boolean), 'la misión no debía completarse');
    const aviso = mision(id).aviso(git, logrados);
    assert(aviso.includes(esperado), `aviso: «${aviso}»`);
  });
}

console.log('\nQuizzes, chuleta e insignias');
prueba('cada pregunta tiene respuesta y explicación', () => {
  for (const quiz of QUIZZES) {
    assert(NIVELES.some((n) => n.numero === quiz.nivel));
    for (const p of quiz.preguntas) {
      assert(p.opciones[p.correcta] && p.porque, p.pregunta);
      assert.equal(new Set(p.opciones).size, p.opciones.length, p.pregunta);
    }
  }
});
prueba('la chuleta solo enseña comandos que funcionan aquí', () => {
  for (const { comando } of CHULETA.flatMap((g) => g.comandos)) {
    assert(comando.split(' ')[0] !== 'git' || comando.split(' ')[1] in COMANDOS_GIT, comando);
  }
});
prueba('las insignias se ganan jugando', () => {
  const nada = { completadas: {}, quizzes: {}, errores: 0 };
  const todo = {
    completadas: Object.fromEntries(MISIONES.map((m) => [m.id, 100])),
    quizzes: Object.fromEntries(QUIZZES.map((q) => [q.id, q.preguntas.length])),
    errores: 99,
  };
  for (const insignia of INSIGNIAS) assert(!insignia.ganada(nada) && insignia.ganada(todo), insignia.titulo);
});

console.log(fallos ? `\n${fallos} prueba(s) fallaron\n` : '\nTodo bien\n');
process.exit(fallos ? 1 : 0);
