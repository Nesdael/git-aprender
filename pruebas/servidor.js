// Comprueba el backend. Para usarlo: node --test pruebas/servidor.js

const { test, before, after } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const { crearServidor } = require('../backend/aplicacion');
const { crearAlmacen } = require('../backend/almacen');

const carpeta = fs.mkdtempSync(path.join(os.tmpdir(), 'metro-git-'));
const archivo = path.join(carpeta, 'datos', 'progreso.json');
const servidor = crearServidor(crearAlmacen(archivo));
let base;
before(async () => {
  await new Promise((listo) => { servidor.listen(0, '127.0.0.1', listo); });
  base = `http://127.0.0.1:${servidor.address().port}`;
});
after(() => { servidor.closeAllConnections(); servidor.close(); fs.rmSync(carpeta, { recursive: true }); });

const poner = (cuerpo, tipo = 'application/json') => fetch(`${base}/api/progreso`, { method: 'PUT', headers: { 'Content-Type': tipo }, body: cuerpo });
// fetch arregla las rutas con "..", así que estas se piden sin él.
const estadoDe = (ruta) => new Promise((listo) => { http.get({ port: servidor.address().port, host: '127.0.0.1', path: ruta }, (r) => { r.resume(); listo(r.statusCode); }); });

test('entrega la página y todos los archivos que usa', async () => {
  const pagina = await (await fetch(base)).text();
  const usados = [...pagina.matchAll(/(?:src|href)="(frontend\/[^"]+)"/g)].map((m) => m[1]);
  assert(usados.length > 20);
  for (const uno of usados) assert.equal((await fetch(`${base}/${uno}`)).status, 200, uno);
});

test('no entrega nada fuera del frontend', async () => {
  for (const ruta of ['/CLAUDE.md', '/.git/config', '/backend/servidor.js', '/frontend/../backend/almacen.js', '/frontend/%2e%2e/.git/config', '/frontend/..%5c..%5cpackage.json', '/frontend', '/%zz']) {
    assert([400, 404].includes(await estadoDe(ruta)), ruta);
  }
});

test('guarda el progreso y lo devuelve', async () => {
  assert.deepEqual(await (await fetch(`${base}/api/progreso`)).json(), {});
  const progreso = { completadas: { 'primer-dia': 100 }, quizzes: { 'quiz-1': 5 }, errores: 2, fallos: [{ comando: 'git comit', motivo: 'No existe', mision: 'primer-dia' }], actual: 'primera-estacion', nombre: 'Ana' };
  assert.equal((await poner(JSON.stringify(progreso))).status, 200);
  assert.deepEqual(await (await fetch(`${base}/api/progreso`)).json(), progreso);
  assert(fs.existsSync(archivo));
});

test('descarta lo que no conoce y rechaza lo que no sirve', async () => {
  const limpio = await (await poner(JSON.stringify({ completadas: { a: 100, b: 'x', c: 9999 }, raro: 1, fallos: ['x', null, { comando: 5 }] }))).json();
  assert.deepEqual(limpio, { completadas: { a: 100 }, quizzes: {}, errores: 0, fallos: [], actual: '', nombre: '' });
  assert.equal((await poner('{mal')).status, 400);
  assert.equal((await poner('[]')).status, 400);
  assert.equal((await poner('{}', 'text/plain')).status, 415);
  assert.equal((await poner(JSON.stringify({ nombre: 'x'.repeat(200_000) }))).status, 413);
  assert.equal((await fetch(`${base}/api/progreso`, { method: 'DELETE' })).status, 405);
});
