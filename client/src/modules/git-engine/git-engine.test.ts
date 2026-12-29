import { describe, expect, it } from 'vitest';
import { combinarTexto } from './diferencias';
import { commitEnGithub, crearRepo } from './github';
import { crearGit, ejecutarLinea, type Git } from './index';

const textoDe = (l: string | { texto: string }) => (typeof l === 'string' ? l : l.texto);

// Ejecuta varias líneas y devuelve lo que mostró cada una. Falla si alguna da error.
function correr(git: Git, ...lineas: string[]) {
  return lineas.map((linea) => {
    const respuesta = ejecutarLinea(git, linea);
    expect(respuesta.error && !respuesta.conflicto, `«${linea}»: ${JSON.stringify(respuesta)}`).toBeFalsy();
    return respuesta.lineas.map(textoDe).join('\n');
  });
}

// Un repositorio con un commit, y las líneas que se quieran ejecutar después.
function repositorio(...lineas: string[]) {
  const git = crearGit();
  correr(git, 'git config --global user.name "Ana"', 'git config --global user.email "ana@x.dev"', 'git init',
    'echo "uno" > a.txt', 'git add .', 'git commit -m "Primero"', ...lineas);
  return git;
}

// main y otra cambian la misma línea
const conChoque = () => repositorio('git switch -c otra', 'echo "otra" > a.txt', 'git commit -am "Otra"',
  'git switch main', 'echo "main" > a.txt', 'git commit -am "Main"');

describe('los errores se explican', () => {
  const vacio = crearGit;
  const casos: [string, () => Git, string][] = [
    ['git status', vacio, 'git init'],
    ['git config user.name "Ana"', vacio, '--global'],
    ['git config --global user.name = "Ana"', vacio, 'signo igual'],
    ['gti status', vacio, 'git'],
    ['Git status', vacio, 'minúsculas'],
    ['status', vacio, 'git status'],
    ['constructor', vacio, 'help'],
    ['git add', repositorio, 'nombre-del-archivo'],
    ['git add b.txt', repositorio, 'a.txt'],
    ['git add <a.txt>', repositorio, 'nombre real'],
    ['git commit -m "nada"', repositorio, 'No hay cambios'],
    ['git commit -m primer commit', repositorio, 'comillas'],
    ['git commit -m "abierto', repositorio, 'comillas'],
    ['git comit', repositorio, 'git commit'],
    ['git push', repositorio, 'git remote add origin'],
    ['git reset --hard HEAD~5', repositorio, 'git log --oneline'],
    ['git switch nada', repositorio, 'git switch -c nada'],
    ['git branch linea 2 nueva', repositorio, 'espacios'],
    ['git merge otra', conChoque, 'git add a.txt'],
    ['git branch -d otra', conChoque, 'git branch -D otra'],
  ];
  it.each(casos)('%s', (linea, preparar, esperado) => {
    const respuesta = ejecutarLinea(preparar(), linea);
    expect(respuesta.error).toBe(true);
    expect(respuesta.explicacion).toContain(esperado);
  });
});

describe('guardar y deshacer', () => {
  it('modificar, commit -am, borrar y ver el historial', () => {
    const git = repositorio('echo "dos" >> a.txt');
    const [estado, commit] = correr(git, 'git status', 'git commit -am "Dos"');
    expect(estado).toContain('modificado:');
    expect(commit).toContain('1 inserción(+)');
    const [, , borrado, , log] = correr(git, 'rm a.txt', 'git add a.txt', 'git status', 'git commit -m "Tres"', 'git log --oneline');
    expect(borrado).toContain('borrado:');
    expect(log.split('\n')).toHaveLength(3);
  });
  it('.gitignore: patrones y excepciones', () => {
    const git = repositorio('echo "*.log" > .gitignore', 'echo "!si.log" >> .gitignore', 'touch no.log', 'touch si.log');
    const [estado] = correr(git, 'git status');
    expect(estado).toContain('si.log');
    expect(estado).not.toContain('no.log');
    expect(ejecutarLinea(git, 'git add no.log').error).toBe(true);
  });
  it('reset --hard borra cambios, pero no los archivos sin seguimiento', () => {
    const git = repositorio('touch nuevo.txt', 'echo "x" >> a.txt');
    expect(ejecutarLinea(git, 'git reset --hard').explicacion).toContain('no se pueden recuperar');
    expect(git.archivos).toEqual({ 'a.txt': 'uno\n', 'nuevo.txt': '' });
  });
  it('stash no pisa cambios nuevos y no se pierde', () => {
    const git = repositorio('echo "x" >> a.txt', 'git stash', 'echo "otra cosa" >> a.txt');
    expect(ejecutarLinea(git, 'git stash pop').error).toBe(true);
    expect(git.stash).toHaveLength(1);
  });
  it('entiende las comillas y guiones que ponen los celulares', () => {
    const git = repositorio('git config —global user.name “Ana Pérez”');
    expect(git.config.global['user.name']).toBe('Ana Pérez');
  });
});

describe('ramas', () => {
  it('combinar textos: cambios separados se unen, los mismos chocan', () => {
    expect(combinarTexto('a\nb\nc\nd\n', 'A\nb\nc\nd\n', 'a\nb\nc\nD\n', 'x')).toEqual({ texto: 'A\nb\nc\nD\n', conflicto: false });
    expect(combinarTexto('a\nb\n', 'a\nX\n', 'a\nY\n', 'x').conflicto).toBe(true);
    expect(combinarTexto('a\nb\n', 'a\nX\n', 'a\nX\n', 'x').conflicto).toBe(false);
  });
  it('un conflicto se resuelve y termina en un commit con dos padres', () => {
    const git = conChoque();
    correr(git, 'git merge otra');
    expect(git.archivos['a.txt']).toContain('<<<<<<< HEAD');
    correr(git, 'echo "los dos" > a.txt', 'git add a.txt', 'git commit');
    expect(git.commits[git.ramas.main].padres).toHaveLength(2);
    expect(git.fusion).toBeNull();
  });
  it('rebase con conflicto: cancelar deja todo igual, y continuar lo termina', () => {
    const git = conChoque();
    const antes = git.ramas.main;
    correr(git, 'git rebase otra', 'git rebase --abort');
    expect(git).toMatchObject({ HEAD: { rama: 'main' }, ramas: { main: antes }, fusion: null });
    correr(git, 'git rebase otra', 'echo "resuelto" > a.txt', 'git add .', 'git rebase --continue');
    expect(git).toMatchObject({ HEAD: { rama: 'main' }, archivos: { 'a.txt': 'resuelto\n' } });
  });
  it('no deja cambiar de rama si se pierde trabajo', () => {
    const git = conChoque();
    correr(git, 'echo "a medias" >> a.txt');
    expect(ejecutarLinea(git, 'git switch otra').explicacion).toContain('git stash');
  });
  it('log --graph dibuja la fusión', () => {
    const git = repositorio('git switch -c b', 'touch b.txt', 'git add .', 'git commit -m "B"', 'git switch main', 'touch c.txt', 'git add .', 'git commit -m "C"', 'git merge b');
    const [log] = correr(git, 'git log --oneline --graph');
    expect(log.split('\n').map((l) => l.replace(/[0-9a-f]{7}.*/, '').trimEnd())).toEqual(['*', '|\\', '* |', '| *', '|/', '*']);
  });
});

describe('remotos', () => {
  it('push envía los commits, y se rechaza si GitHub tiene otros', () => {
    const git = repositorio();
    const repo = crearRepo(git, 'ana/metro');
    correr(git, 'git remote add origin https://github.com/ana/metro.git', 'git push -u origin main');
    expect(repo.ramas.main).toBe(git.ramas.main);
    commitEnGithub(git, repo, 'main', { mensaje: 'De Vera', cambios: { 'vera.txt': 'hola\n' } });
    correr(git, 'touch b.txt', 'git add .', 'git commit -m "B"');
    expect(ejecutarLinea(git, 'git push')).toMatchObject({ error: true, rechazado: true });
    correr(git, 'git pull --rebase', 'git push');
    expect(repo.ramas.main).toBe(git.ramas.main);
  });
});
