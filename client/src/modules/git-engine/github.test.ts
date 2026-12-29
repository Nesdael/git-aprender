import { describe, expect, it } from 'vitest';
import { ejecutarWorkflow } from './github';
import {
  commitEnGithub, comprobaciones, crearFork, crearGit, crearIssue, crearPR, crearRepo, ejecutarLinea, fusionarPR, revisarPR,
  type Git, type MetodoFusion, type PullRequest,
} from './index';

const NOMBRE = 'equipo/metro';

function correr(git: Git, ...lineas: string[]) {
  for (const linea of lineas) expect(ejecutarLinea(git, linea), linea).toMatchObject({ error: false });
}

// Un repositorio en GitHub, clonado y con la rama "cambios" ya subida.
function conRama() {
  const git = crearGit();
  const repo = crearRepo(git, NOMBRE);
  commitEnGithub(git, repo, 'main', { mensaje: 'Primero', cambios: { 'a.txt': 'uno\n' } });
  correr(git, 'git config --global user.name "Ana"', 'git config --global user.email "ana@x.dev"', `git clone https://github.com/${NOMBRE}.git`,
    'git switch -c cambios', 'echo "b" > b.txt', 'git add .', 'git commit -m "B"', 'echo "c" > c.txt', 'git add .', 'git commit -m "C"', 'git push -u origin cambios');
  const abrir = (datos = {}) => crearPR(git, repo, { titulo: 'Cambios', desde: { repo: NOMBRE, rama: 'cambios' }, ...datos }) as PullRequest;
  return { git, repo, abrir };
}

describe('pull requests', () => {
  it('con aprobación obligatoria no se fusiona antes, y Closes #1 cierra el issue', () => {
    const { git, repo, abrir } = conRama();
    repo.proteccion.main = { pr: true, aprobacion: true };
    crearIssue(repo, { titulo: 'Falta algo' });
    const pr = abrir({ texto: 'closes #1' });
    expect(fusionarPR(git, repo, pr)).toMatchObject({ error: expect.stringContaining('aprobación') });
    expect(revisarPR(git, pr, { tipo: 'aprobado' })).toMatchObject({ error: expect.stringContaining('tu propio') });
    revisarPR(git, pr, { tipo: 'aprobado', autor: 'vera' });
    expect(fusionarPR(git, repo, pr)).toMatchObject({ estado: 'fusionado' });
    expect(repo.issues[0].abierto).toBe(false);
    expect(fusionarPR(git, repo, pr)).toMatchObject({ error: expect.stringContaining('cerrado') });
  });

  // padres del último commit de main
  it.each<[MetodoFusion, number]>([['merge', 2], ['squash', 1], ['rebase', 1]])('fusionar con %s deja los mismos archivos', (metodo, padres) => {
    const { git, repo, abrir } = conRama();
    const pr = abrir();
    commitEnGithub(git, repo, 'main', { mensaje: 'De Vera', cambios: { 'vera.txt': 'hola\n' } });
    fusionarPR(git, repo, pr, metodo);
    const ultimo = git.github!.commits[repo.ramas.main];
    expect(Object.keys(ultimo.archivos).sort()).toEqual(['a.txt', 'b.txt', 'c.txt', 'vera.txt']);
    expect(ultimo.padres).toHaveLength(padres);
    correr(git, 'git switch main', 'git pull');
    expect(git.ramas.main).toBe(repo.ramas.main);
  });

  it('no se abre uno vacío ni repetido', () => {
    const { abrir } = conRama();
    expect(abrir({ desde: { repo: NOMBRE, rama: 'main' } })).toHaveProperty('error');
    expect(abrir({ desde: { repo: NOMBRE, rama: 'nada' } })).toHaveProperty('error');
    expect(abrir()).not.toHaveProperty('error');
    expect(abrir()).toMatchObject({ error: expect.stringContaining('Ya hay') });
  });

  it('con conflictos no se fusiona', () => {
    const { git, repo, abrir } = conRama();
    const pr = abrir();
    commitEnGithub(git, repo, 'main', { mensaje: 'Otra b', cambios: { 'b.txt': 'distinto\n' } });
    expect(fusionarPR(git, repo, pr)).toMatchObject({ error: expect.stringContaining('b.txt') });
  });

  it('solo se puede tener un fork de cada proyecto', () => {
    const { git, repo } = conRama();
    expect(crearFork(git, repo)).toMatchObject({ copiaDe: NOMBRE });
    expect(crearFork(git, repo)).toHaveProperty('error');
  });
});

describe('Actions', () => {
  const workflow = (cuando: string, pasos = ['uses: actions/checkout@v4', 'run: grep -q "Ultimo tren" a.txt']) =>
    `${cuando}\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps:\n${pasos.map((p) => `      - ${p}\n`).join('')}`;

  it('ejecuta los pasos de verdad sobre los archivos del commit', () => {
    const texto = workflow('on: push');
    expect(ejecutarWorkflow('a.yml', texto, { 'a.txt': 'Ultimo tren\n' }).ok).toBe(true);
    expect(ejecutarWorkflow('a.yml', texto, { 'a.txt': 'Utimo tren\n' }).ok).toBe(false);
    expect(ejecutarWorkflow('a.yml', texto.replace(/.*checkout.*\n/, ''), { 'a.txt': 'Ultimo tren\n' }).ok, 'sin checkout no hay archivos').toBe(false);
    expect(ejecutarWorkflow('a.yml', texto.replace('jobs:', 'job:'), {}).pasos[0].salida).toContain('jobs:');
  });

  it('solo se ejecuta con los eventos y ramas indicados', () => {
    const { git, repo } = conRama();
    const veces = (cuando: string, evento: string, rama: string) => {
      const id = commitEnGithub(git, repo, 'main', { mensaje: 'x', cambios: { '.github/workflows/a.yml': workflow(cuando) } });
      return comprobaciones(git, id, [evento], rama).length;
    };
    const soloMain = 'on:\n  push:\n    branches: [main]';
    expect(veces(soloMain, 'push', 'main')).toBe(1);
    expect(veces(soloMain, 'push', 'otra')).toBe(0);
    expect(veces(soloMain, 'pull_request', 'main')).toBe(0);
    expect(veces('on: push', 'push', 'otra')).toBe(1);
  });
});
