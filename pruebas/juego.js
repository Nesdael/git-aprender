// Comprueba que todas las misiones se pueden completar y que los errores
// típicos se explican. No hace falta para jugar. Para usarlo: node pruebas/juego.js

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

// Carga el motor y el contenido en el mismo orden que la página.
const raiz = path.join(__dirname, '..');
const pagina = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
const contexto = vm.createContext({});
for (const [, archivo] of pagina.matchAll(/src="(frontend\/(?:motor|contenido)\/[^"]+)"/g)) {
  vm.runInContext(fs.readFileSync(path.join(raiz, archivo), 'utf8'), contexto, { filename: archivo });
}
const {
  MISIONES, NIVELES, QUIZZES, CHULETA, INSIGNIAS, COMANDOS_GIT, prepararMision, revisarObjetivos, ejecutarLinea, combinarTexto,
  EQUIPO, MIO, enGithub, crearPR, revisarPR, fusionarPR, estadoPR, commitEnGithub, comprobaciones, ejecutarWorkflow,
} = vm.runInContext(`({
  MISIONES, NIVELES, QUIZZES, CHULETA, INSIGNIAS, COMANDOS_GIT, prepararMision, revisarObjetivos, ejecutarLinea, combinarTexto,
  EQUIPO, MIO, enGithub, crearPR, revisarPR, fusionarPR, estadoPR, commitEnGithub, comprobaciones, ejecutarWorkflow,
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
    const ensayo = prepararMision({ ...mision, comandos: [], despues: null });
    ensayo.config.global = { ...git.config.global };
    for (const c of mision.comandos) assert(!ejecutarLinea(ensayo, c).error, `al preparar falla «${c}»`);
    let logrados = revisarObjetivos(mision, git);
    assert(!mision.aviso?.(git, logrados), 'empieza con un aviso activo');
    mision.objetivos.forEach((objetivo, i) => {
      assert(!logrados[i], `«${objetivo.texto}» ya estaba cumplido antes de hacerlo`);
      const respuesta = objetivo.hacer ? objetivo.hacer(git) ?? {} : ejecutarLinea(git, objetivo.solucion);
      mision.companero?.(git);
      assert(!respuesta.error || respuesta.conflicto || respuesta.rechazado, `«${objetivo.solucion}» dio error: ${JSON.stringify(respuesta)}`);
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
  [segunda, 'git push', 'git remote add origin'],
  [segunda, 'git blame', 'no hace falta'],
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
  [mision('a-la-nube'), 'git push', 'git remote add origin'],
  [mision('a-la-nube'), 'git push -u origin main', 'git remote add origin'],
  [mision('a-la-nube'), 'git remote add origin https://github.com/otro/nada.git && git push -u origin main', 'tu-usuario/metro.git'],
  [mision('clonar'), 'git clone', 'página de GitHub'],
  [mision('clonar'), 'git clone https://github.com/villarama/tren.git', 'villarama/metro.git'],
  [mision('novedades'), 'git switch -c mapa && git push', 'git push -u origin mapa'],
  [mision('novedades'), 'git push origin mapa', 'git branch'],
  [mision('novedades'), 'git switch origin/main', 'git switch main'],
  [mision('push-rechazado'), 'git push', 'git pull'],
  [mision('push-rechazado'), 'git pull', '--rebase'],
  [mision('push-rechazado'), 'git push --force-with-lease', 'git fetch'],
  [mision('pull-request'), 'git switch main && echo "x" >> tarifas.txt && git commit -am "x" && git push', 'protegida'],
  [mision('fork'), 'git clone https://github.com/ciudad/mapas.git && touch a.txt && git add . && git commit -m "x" && git push', 'fork'],
  [mision('robot'), 'mv plantilla.yml .github/workflows/revisar.yml', 'mkdir -p'],
  [mision('gitflow-feature'), 'git flow init', 'extensión'],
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

console.log('\nGitHub simulado');
const prDe = (git, rama, datos = {}) => crearPR(git, enGithub(git, EQUIPO), { titulo: 'Cambios', desde: { repo: EQUIPO, rama }, ...datos });

prueba('Closes #1 cierra el issue, y con aprobación obligatoria no se fusiona antes', () => {
  const git = prepararMision(mision('pull-request'));
  const repo = enGithub(git, EQUIPO);
  const pr = prDe(git, 'domingos', { texto: 'closes #1' });
  assert(fusionarPR(git, repo, pr).error.includes('aprobación'));
  assert(revisarPR(git, repo, pr, { tipo: 'aprobado' }).error.includes('tu propio'));
  revisarPR(git, repo, pr, { tipo: 'aprobado', autor: 'vera' });
  assert(!fusionarPR(git, repo, pr).error && !repo.issues[0].abierto);
  assert(fusionarPR(git, repo, pr).error.includes('cerrado'));
});
prueba('las tres formas de fusionar dejan los mismos archivos', () => {
  const resultados = ['merge', 'squash', 'rebase'].map((metodo) => {
    const git = prepararMision(mision('novedades'));
    const repo = enGithub(git, EQUIPO);
    correr(git, 'git switch -c dos', 'echo "a" > a.txt', 'git add .', 'git commit -m "A"', 'echo "b" > b.txt', 'git add .', 'git commit -m "B"', 'git push -u origin dos');
    const antes = repo.ramas.main;
    assert(!fusionarPR(git, repo, prDe(git, 'dos'), metodo).error);
    const { archivos, padres } = git.github.commits[repo.ramas.main];
    assert(archivos['avisos.txt'] && archivos['a.txt'] && archivos['b.txt']);
    correr(git, 'git switch main', 'git pull');
    assert.equal(git.ramas.main, repo.ramas.main);
    return [padres.length, padres[0] === antes];
  });
  assert.deepEqual(resultados, [[2, true], [1, true], [1, false]]);
});
prueba('no se abre un pull request vacío ni repetido', () => {
  const git = prepararMision(mision('pull-request'));
  assert(prDe(git, 'main').error && prDe(git, 'nada').error);
  assert(!prDe(git, 'domingos').error && prDe(git, 'domingos').error.includes('Ya hay'));
});
prueba('un pull request con conflictos no se fusiona', () => {
  const git = prepararMision(mision('rama-vieja'));
  const repo = enGithub(git, EQUIPO);
  assert(fusionarPR(git, repo, repo.prs[0]).error.includes('tarifas.txt'));
});
prueba('Actions: lee el workflow y ejecuta los pasos de verdad', () => {
  const texto = prepararMision(mision('robot')).archivos['plantilla.yml'];
  const revisar = (t, horarios) => ejecutarWorkflow('a.yml', t, { 'horarios.txt': horarios });
  assert(revisar(texto, 'Primer tren\nUltimo tren\n').ok);
  assert(!revisar(texto, 'Primer tren\n').ok);
  assert(!revisar(texto.replace(/.*checkout.*\n/, ''), 'Primer tren\nUltimo tren\n').ok, 'sin checkout no hay archivos');
  assert(revisar(texto.replace('jobs:', 'job:'), '').pasos[0].salida.includes('jobs:'));
});
prueba('Actions: solo se ejecuta con los eventos y ramas indicados', () => {
  const git = prepararMision(mision('robot'));
  const repo = enGithub(git, MIO);
  const poner = (cuando) => commitEnGithub(git, repo, 'main', { mensaje: 'x', cambios: { '.github/workflows/a.yml': `${cuando}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n      - run: echo hola\n` } });
  const veces = (id, evento, rama) => comprobaciones(git, id, [evento], rama).length;
  const id = poner('on:\n  push:\n    branches: [main]');
  assert.deepEqual([veces(id, 'push', 'main'), veces(id, 'push', 'otra'), veces(id, 'pull_request', 'main')], [1, 0, 0]);
  assert.equal(veces(poner('on: push'), 'push', 'otra'), 1);
});
prueba('carpetas: mkdir, mv, ls, .gitignore y git add', () => {
  const git = prepararMision(mision('gitflow-feature'));
  correr(git, 'mkdir -p docs/fotos', 'touch docs/fotos/a.txt', 'mv horarios.txt docs', 'echo "fotos/" > .gitignore', 'git add docs');
  const [lista, estado] = correr(git, 'ls docs', 'git status');
  assert(lista.includes('fotos/') && lista.includes('horarios.txt'), lista);
  assert(git.staging['docs/horarios.txt'] && !git.staging['docs/fotos/a.txt'], estado);
});
prueba('la compañera no repite lo que ya dijo', () => {
  const git = prepararMision(mision('pull-request'));
  prDe(git, 'domingos');
  assert(mision('pull-request').companero(git) && !mision('pull-request').companero(git));
});

prueba('comandos al azar en todas las misiones: nada se rompe', () => {
  let semilla = 7;
  const azar = (lista) => lista[(semilla = (semilla * 48271) % 2147483647) % lista.length];
  const lineas = ['git add .', 'git commit -am "x"', 'git commit -m "feat: y"', 'rm horarios.txt', 'rm tarifas.txt', 'git push', 'git push --force', 'git push -u origin HEAD',
    'git pull --rebase', 'git pull --no-rebase', 'git fetch --prune', 'git switch main', 'git switch develop', 'git switch -c otra', 'git branch -D main', 'git switch -c develop',
    'git merge develop', 'git merge main --no-ff', 'git merge --abort', 'git reset --hard HEAD~1', 'git tag v1.0', 'git tag v2.0', 'git tag v1.0.1', 'git switch --detach HEAD~1', 'git switch -',
    'echo "x" >> horarios.txt', 'touch mapa.txt', 'git push origin --delete domingos', 'git stash', 'git rebase main', 'git remote remove origin', 'git branch -m nueva', 'rm -r .github', 'git init',
    'git clone https://github.com/villarama/metro.git', 'git cherry-pick main', 'git revert HEAD', 'git checkout --ours tarifas.txt', 'echo "z" > avisos.txt', 'echo "k" > linea3.txt'];
  for (const m of MISIONES) {
    for (let vuelta = 0; vuelta < 12; vuelta++) {
      const git = prepararMision(m);
      const hechas = [];
      let logrados = [];
      for (let i = 0; i < 25; i++) {
        const paso = azar([...lineas, ...lineas, ...m.objetivos]);
        hechas.push(paso.texto ?? paso);
        try {
          if (paso.hacer) {
            const pideUnPR = String(paso.hacer).includes('prs[0]');
            if (!pideUnPR || Object.values(git.github.repos).some((r) => r.prs.length)) paso.hacer(git);
          }
          else ejecutarLinea(git, paso.solucion ?? paso);
          m.companero?.(git);
          logrados = revisarObjetivos(m, git, logrados);
          m.aviso?.(git, logrados);
          for (const repo of Object.values(git.github?.repos ?? {})) for (const pr of repo.prs) estadoPR(git, repo, pr);
        } catch (error) {
          throw new Error(`${m.id}: ${hechas.slice(-6).join(' ; ')} -> ${error.stack.split('\n').slice(0, 3).join(' ')}`);
        }
      }
    }
  }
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
  ['a-la-nube', ['git remote add origin https://github.com/yo/metro.git'], 'set-url'],
  ['push-rechazado', ['git push --force'], 'Reiniciar'],
  ['del-issue-a-la-rama', ['echo "x" >> horarios.txt', 'git commit -am "x"', 'git push'], 'Reiniciar'],
  ['fork', ['git clone https://github.com/ciudad/mapas.git'], 'set-url'],
  ['main-protegida', ['git push'], 'Reiniciar'],
  ['gitflow-feature', ['git switch -c develop', 'git switch -c feature/mapa', 'touch mapa.txt', 'git add .', 'git commit -m "x"', 'git switch develop', 'git merge feature/mapa'], '--no-ff'],
  ['gitflow-feature', ['touch mapa.txt', 'git add .', 'git commit -m "x"'], 'Reiniciar'],
  ['gitflow-hotfix', ['git switch -c hotfix/1.0.1'], 'git branch -D'],
  ['gitflow-hotfix', ['git switch main', 'git merge develop'], 'Reiniciar'],
  ['gran-ciclo', ['git tag v2.0'], 'git tag -d v2.0'],
  ['mensajes-claros', ['git add .', 'git commit -m "feat: todo"'], 'git reset HEAD~1'],
  ['mensajes-claros', ['git add mapa.txt', 'git commit -m "mapa"'], '--amend'],
  ['rama-equivocada', ['git push'], 'Reiniciar'],
  ['rama-equivocada', ['git reset --hard origin/main'], 'reflog'],
  ['rama-vieja', ['git fetch', 'git merge origin/main', 'git add .', 'git commit'], 'marcas'],
  ['graduacion', ['git clone https://github.com/villarama/metro.git', 'git switch -c l3', 'touch linea3.txt', 'git add .', 'git commit -m "linea 3"'], '--amend'],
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

prueba('el progreso de dos sitios se une sin perder puntos', () => {
  const { combinarProgreso } = vm.runInContext('({ combinarProgreso })', contexto);
  const nuevo = { completadas: {}, quizzes: {}, errores: 0, fallos: [], actual: 'primer-dia', nombre: '' };
  const otro = { completadas: { a: 80, b: 100 }, quizzes: { q: 3 }, errores: 4, fallos: [{ comando: 'git comit' }], actual: 'b', nombre: 'Ana' };
  const unido = combinarProgreso({ ...nuevo, completadas: { a: 100 } }, otro);
  assert.equal(JSON.stringify(unido.completadas), '{"a":100,"b":100}');
  assert.equal(unido.actual, 'primer-dia');
  assert.equal(combinarProgreso(nuevo, otro).actual, 'b');
  assert.equal(unido.fallos.length, 1);
  assert.equal(combinarProgreso(unido, otro).fallos.length, 1); // no se repiten
  assert.equal(JSON.stringify(combinarProgreso(nuevo, {})), JSON.stringify(nuevo));
});

console.log(fallos ? `\n${fallos} prueba(s) fallaron\n` : '\nTodo bien\n');
process.exit(fallos ? 1 : 0);
