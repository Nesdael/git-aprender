import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { crearApp } from './crear-app.js';
import { servirPagina } from './pagina.js';

process.env.METRO_BD = ':memory:'; // una base vacía que desaparece al terminar

let app: Awaited<ReturnType<typeof crearApp>>;
let base = '';
const carpeta = mkdtempSync(join(tmpdir(), 'metro-git-')); // hace de client/dist

before(async () => {
  app = await crearApp(['error']);
  writeFileSync(join(carpeta, 'index.html'), 'la página');
  writeFileSync(join(carpeta, 'app.js'), 'el código');
  servirPagina(app, carpeta);
  await app.listen(0, '127.0.0.1');
  base = await app.getUrl();
});
after(async () => {
  await app.close();
  rmSync(carpeta, { recursive: true });
});

async function pedir(metodo: string, ruta: string, cuerpo?: unknown) {
  const r = await fetch(`${base}/api/${ruta}`, { method: metodo, headers: { 'Content-Type': 'application/json' }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });
  const texto = await r.text();
  return { estado: r.status, datos: texto ? JSON.parse(texto) : null };
}
const entrar = async (nombre: string) => (await pedir('POST', 'usuarios', { nombre })).datos.id as number;
const progreso = (cambios = {}) => ({ completadas: {}, quizzes: {}, errores: 0, fallos: [], actual: '', nombre: '', ...cambios });

test('entrar crea la cuenta, y el mismo nombre vuelve a la misma', async () => {
  const { estado, datos } = await pedir('POST', 'usuarios', { nombre: '  José   Luis ' });
  assert.equal(estado, 200);
  assert.equal(datos.nombre, 'José Luis');
  assert.equal(await entrar('JOSÉ LUIS'), datos.id);
  assert.notEqual(await entrar('Marta'), datos.id);
  assert.ok(datos.id > 1000 && Number.isSafeInteger(datos.id), 'el id es al azar, no 1, 2, 3');
});

test('rechaza nombres que no sirven y lo explica', async () => {
  for (const nombre of ['', 'a', 'x'.repeat(21), '<b>hola</b>', 7, null, undefined]) {
    const { estado, datos } = await pedir('POST', 'usuarios', { nombre });
    assert.equal(estado, 400, String(nombre));
    assert.match(datos.message[0], /entre 2 y 20/);
  }
});

test('quien acaba de llegar no tiene progreso, y lo guardado se recupera igual', async () => {
  const id = await entrar('Nueva');
  assert.deepEqual((await pedir('GET', `progreso/${id}`)).datos, { progreso: null });
  const mio = progreso({ completadas: { commit: 90 }, quizzes: { 'quiz-1': 4 }, errores: 2, actual: 'commit', fallos: [{ comando: 'git psuh', motivo: '¿push?', mision: 'commit' }] });
  assert.deepEqual((await pedir('PUT', `progreso/${id}`, mio)).datos, { progreso: mio });
  assert.deepEqual((await pedir('GET', `progreso/${id}`)).datos, { progreso: mio });
});

test('guardar desde dos aparatos junta lo mejor de cada uno', async () => {
  const id = await entrar('Dos aparatos');
  await pedir('PUT', `progreso/${id}`, progreso({ completadas: { a: 100, b: 40 }, quizzes: { 'quiz-1': 5 }, errores: 3, actual: 'b' }));
  const { datos } = await pedir('PUT', `progreso/${id}`, progreso({ completadas: { a: 60, b: 80, c: 70 }, quizzes: { 'quiz-1': 2 }, errores: 1 }));
  assert.deepEqual(datos.progreso.completadas, { a: 100, b: 80, c: 70 });
  assert.deepEqual(datos.progreso.quizzes, { 'quiz-1': 5 });
  assert.equal(datos.progreso.errores, 3);
  assert.equal(datos.progreso.actual, 'b');
});

test('rechaza progresos imposibles sin guardar nada', async () => {
  const id = await entrar('Trampas');
  const malos = [
    { completadas: { a: 9999 } }, { completadas: { a: -1 } }, { completadas: { a: 1.5 } }, { completadas: [100] }, { completadas: null },
    { completadas: { 'A B': 10 } }, { quizzes: { 'quiz-1': 6 } }, { errores: 'mil' }, { fallos: [{ comando: 1 }] }, { fallos: 'x' },
    { completadas: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [`m-${i}`, 100])) },
  ];
  for (const malo of malos) assert.equal((await pedir('PUT', `progreso/${id}`, progreso(malo))).estado, 400, JSON.stringify(malo).slice(0, 80));
  assert.deepEqual((await pedir('GET', `progreso/${id}`)).datos, { progreso: null });
  assert.equal((await pedir('GET', 'progreso/99999')).estado, 404);
  assert.equal((await pedir('PUT', 'progreso/99999', progreso())).estado, 404);
  assert.equal((await pedir('GET', 'progreso/hola')).estado, 400);
});

test('el ranking ordena por puntos, empata, y olvida a quien borra su progreso', async () => {
  const [ana, beto, caro] = [await entrar('Ana'), await entrar('Beto'), await entrar('Caro')];
  const mil = (extra: number) => ({ completadas: { ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`r-${i}`, 100])), z: extra } });
  await pedir('PUT', `progreso/${ana}`, progreso(mil(50)));
  await pedir('PUT', `progreso/${beto}`, progreso({ ...mil(50), quizzes: { 'quiz-1': 5 } }));
  await pedir('PUT', `progreso/${caro}`, progreso(mil(50)));
  const tabla = (await pedir('GET', 'ranking')).datos.slice(0, 3);
  assert.deepEqual(tabla.map((f: { nombre: string; puntos: number; puesto: number }) => [f.puesto, f.nombre, f.puntos]), [[1, 'Beto', 1150], [2, 'Ana', 1050], [2, 'Caro', 1050]]);
  assert.equal((await pedir('DELETE', `progreso/${beto}`)).estado, 204);
  assert.equal((await pedir('GET', 'ranking')).datos.some((f: { nombre: string }) => f.nombre === 'Beto'), false);
});

test('entrega la página sin tapar la API ni salirse de su carpeta', async () => {
  const ver = async (ruta: string) => { const r = await fetch(base + ruta); return [r.status, await r.text()]; };
  assert.deepEqual(await ver('/'), [200, 'la página']);
  assert.deepEqual(await ver('/mision/commit'), [200, 'la página']);
  assert.deepEqual(await ver('/app.js'), [200, 'el código']);
  for (const ruta of ['/no-existe.js', '/api/no-existe', '/..%2f..%2fpackage.json']) assert.equal((await ver(ruta))[0] === 200, false, ruta);
});
