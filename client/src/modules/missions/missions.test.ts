import { describe, expect, it } from 'vitest';
import { ejecutarLinea } from '../git-engine';
import { prepararMision, revisarObjetivos } from './comprobar';
import { MISIONES, NIVELES } from './datos';
import { EJEMPLO_LIBRE, MODO_LIBRE } from './datos/modo-libre';
import { QUIZZES } from './datos/quizzes';
import { crearPartida, reductor, type Partida } from './partida';
import type { Mision, Objetivo } from './tipos';

const mision = (id: string) => MISIONES.find((m) => m.id === id)!;
const empezar = (id: string) => crearPartida(mision(id), 'Ana');
const jugar = (partida: Partida, ...lineas: string[]) =>
  lineas.reduce((p, linea) => reductor(p, { tipo: 'ejecutar', linea }), partida);

// Hace un objetivo con su solución: un comando o, si se hace con botones, su acción equivalente.
function resolver(partida: Partida, objetivo: Objetivo) {
  if (!objetivo.hacer) return jugar(partida, objetivo.solucion);
  const git = structuredClone(partida.git);
  expect(objetivo.hacer(git) ?? {}).not.toHaveProperty('error');
  return reductor(partida, { tipo: 'cambiarGithub', git });
}

describe.each(MISIONES.map((m) => [m.titulo, m] as const))('misión «%s»', (_, m) => {
  it('se completa con sus propias soluciones, paso a paso y sin avisos', () => {
    let partida = crearPartida(m, '');
    expect(m.aviso?.(partida.git, partida.logrados) || '').toBe('');
    m.objetivos.forEach((objetivo, i) => {
      expect(partida.logrados[i], `«${objetivo.texto}» ya estaba hecho`).toBe(false);
      partida = resolver(partida, objetivo);
      expect(partida.error).toBeNull();
      expect(partida.logrados[i], `«${objetivo.solucion}» no cumple «${objetivo.texto}»`).toBe(true);
      expect(m.aviso?.(partida.git, partida.logrados) || '').toBe('');
    });
    expect(partida.terminada).toBe(true);
  });
  it('sus comandos de preparación funcionan', () => {
    const ensayo = prepararMision({ ...m, comandos: [], despues: undefined });
    ensayo.config.global = { 'user.name': 'Ana', 'user.email': 'ana@x.dev' };
    for (const comando of m.comandos) expect(ejecutarLinea(ensayo, comando)).toMatchObject({ error: false });
  });
});

describe('cuando te equivocas', () => {
  it('explica el error y lo olvida al acertar', () => {
    const partida = jugar(empezar('primera-estacion'), 'git comit');
    expect(partida.estado).toBe('error');
    expect(partida.error).toEqual({ comando: 'git comit', motivo: '¿Quisiste decir `git commit`?' });
    expect(jugar(partida, 'git status')).toMatchObject({ estado: 'bien', error: null });
  });
  it('avisa si el comando funcionó pero no era el del paso', () => {
    const partida = jugar(empezar('primera-estacion'), 'git status', 'touch otro.txt');
    expect(partida.estado).toBe('atencion');
    expect(partida.salida.at(-1)).toMatchObject({ clase: 'pendiente' });
  });
  it('si preparas los chismes, dice cómo sacarlos y se puede terminar', () => {
    let partida = jugar(empezar('primera-estacion'), 'git status', 'git add .');
    expect(partida.salida.at(-1)).toMatchObject({ texto: expect.stringContaining('rm --cached') });
    partida = jugar(partida, 'git rm --cached chismes.txt', 'git commit -m "Horarios"', 'git log');
    expect(partida.terminada).toBe(true);
  });
  it('un conflicto o un push rechazado no cuentan como error', () => {
    expect(jugar(empezar('choque'), 'git merge verano')).toMatchObject({ estado: 'atencion', error: null });
    expect(jugar(empezar('push-rechazado'), 'git push')).toMatchObject({ error: null });
  });
});

// Cuando te desvías, la guía dice cómo volver.
const DESVIOS: [string, string[], string][] = [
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
it.each(DESVIOS)('desvío en %s: %j', (id, lineas, esperado) => {
  const partida = jugar(empezar(id), ...lineas);
  expect(partida.terminada).toBe(false);
  expect(partida.mision.aviso?.(partida.git, partida.logrados)).toContain(esperado);
});

describe('la partida', () => {
  it('cada comando devuelve una nueva, sin cambiar la anterior', () => {
    const partida = empezar('pull-request');
    const copia = structuredClone(partida.git);
    const [abrirPR] = partida.mision.objetivos;
    resolver(partida, abrirPR);
    jugar(partida, 'touch x.txt', 'git add .', 'git commit -m "x"', 'git push');
    expect(partida.git).toEqual(copia);
  });
  it('Vera responde una sola vez a lo mismo', () => {
    const partida = resolver(empezar('pull-request'), mision('pull-request').objetivos[0]);
    expect(partida.vera).toContain('te pedí un cambio');
    const notas = (p: Partida) => p.salida.filter((e) => e.tipo === 'nota' && e.clase === 'vera').length;
    expect(notas(jugar(partida, 'git status', 'git log'))).toBe(1);
  });
  it('las pistas restan puntos, hasta dos por paso', () => {
    const pedir = (p: Partida) => reductor(p, { tipo: 'pedirPista' });
    expect(pedir(pedir(pedir(empezar('primer-dia')))).pistas).toEqual([2, 0, 0, 0]);
  });
  it('el modo libre no se termina, y su ejemplo se carga entero', () => {
    const partida = jugar(crearPartida(MODO_LIBRE, 'Ana'), 'git init', 'git add .', 'git commit -m "x"');
    expect(partida).toMatchObject({ terminada: false, error: null });
    const ejemplo = reductor(partida, { tipo: 'cargarEjemplo', nombre: 'Ana' });
    expect(Object.keys(ejemplo.git.ramas)).toEqual(['main', 'linea-2']);
    expect(Object.keys(ejemplo.git.remotas)).toEqual(['origin/main', 'origin/linea-2']);
    expect(EJEMPLO_LIBRE.id).toBe(MODO_LIBRE.id);
  });
});

it('cada pregunta de los quizzes tiene respuesta y explicación', () => {
  expect(QUIZZES.map((q) => q.nivel)).toEqual(NIVELES.map((n) => n.numero));
  for (const p of QUIZZES.flatMap((q) => q.preguntas)) {
    expect(p.opciones[p.correcta] && p.porque, p.pregunta).toBeTruthy();
    expect(new Set(p.opciones).size, p.pregunta).toBe(p.opciones.length);
  }
});

it('comandos al azar en todas las misiones: nada se rompe', () => {
  let semilla = 7;
  const azar = <T>(lista: T[]) => lista[(semilla = (semilla * 48271) % 2147483647) % lista.length];
  const lineas = ['git add .', 'git commit -am "x"', 'git commit -m "feat: y"', 'rm horarios.txt', 'rm tarifas.txt', 'git push', 'git push --force', 'git push -u origin HEAD',
    'git pull --rebase', 'git pull --no-rebase', 'git fetch --prune', 'git switch main', 'git switch develop', 'git switch -c otra', 'git branch -D main', 'git switch -c develop',
    'git merge develop', 'git merge main --no-ff', 'git merge --abort', 'git reset --hard HEAD~1', 'git tag v1.0', 'git tag v2.0', 'git tag v1.0.1', 'git switch --detach HEAD~1', 'git switch -',
    'echo "x" >> horarios.txt', 'touch mapa.txt', 'git push origin --delete domingos', 'git stash', 'git rebase main', 'git remote remove origin', 'git branch -m nueva', 'rm -r .github', 'git init',
    'git clone https://github.com/villarama/metro.git', 'git cherry-pick main', 'git revert HEAD', 'git checkout --ours tarifas.txt', 'echo "z" > avisos.txt', 'echo "k" > linea3.txt'];

  function unaVuelta(m: Mision) {
    const git = prepararMision(m);
    const hechas: string[] = [];
    let logrados: boolean[] = [];
    for (let i = 0; i < 25; i++) {
      const paso = azar<string | Objetivo>([...lineas, ...lineas, ...m.objetivos]);
      hechas.push(typeof paso === 'string' ? paso : paso.texto);
      try {
        if (typeof paso === 'string') ejecutarLinea(git, paso);
        else if (!paso.hacer) ejecutarLinea(git, paso.solucion);
        else if (!String(paso.hacer).includes('prs[0]') || Object.values(git.github!.repos).some((r) => r.prs.length)) paso.hacer(git);
        m.companero?.(git);
        logrados = revisarObjetivos(m, git, logrados);
        m.aviso?.(git, logrados);
      } catch (error) {
        throw new Error(`${m.id}: ${hechas.slice(-6).join(' ; ')}`, { cause: error });
      }
    }
  }
  for (const m of MISIONES) for (let vuelta = 0; vuelta < 12; vuelta++) unaVuelta(m);
});
