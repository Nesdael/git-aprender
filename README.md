# Metro Git

Un juego para aprender Git, GitHub y Gitflow desde cero, con una terminal simulada y un dibujo del historial que se mueve con cada comando.

## Cómo abrirlo

- **Lo más fácil:** doble clic en `index.html`. El progreso se guarda en ese navegador.
- **Con el servidor:** doble clic en `iniciar.bat` (necesita Node). El progreso se guarda además en `backend/datos/progreso.json`, así que es el mismo en cualquier navegador.
- **Desde el celular:** ejecuta `node backend/servidor.js --celular` y abre en el celular la dirección que aparece. Los dos deben estar en la misma wifi. Úsalo solo en una red de confianza: quien esté en ella puede entrar.

## Cómo está organizado

```
index.html              la página; carga todo en orden
frontend/
  motor/                Git y GitHub simulados. No sabe nada de la pantalla
  contenido/            misiones por nivel, quizzes, insignias y chuleta
  pantalla/             lo que se ve: historial, figuras, terminal, guía, errores, ventanas
  estilos/              el CSS, separado igual
backend/
  servidor.js           arranca: puerto, red y navegador
  aplicacion.js         recibe cada petición y la lleva a su ruta
  rutas/                pagina.js entrega el frontend; progreso.js atiende /api/progreso
  validar.js            revisa que los datos que llegan tengan sentido
  almacen.js            lee y escribe el archivo con el progreso
pruebas/                comprueban el juego y el servidor
```

Cada parte solo depende de las que tiene encima:

```
motor  <-  contenido  <-  pantalla  <- - ->  backend (opcional)
```

Lo que pasa cuando escribes un comando:

1. `pantalla/terminal.js` lee la línea y se la da al motor.
2. `motor/consola.js` y `motor/git.js` cambian el repositorio simulado y devuelven la respuesta.
3. `pantalla/mision.js` mira si el objetivo quedó cumplido.
4. Si te equivocaste, `pantalla/errores.js` lo muestra, lo explica y lo apunta.
5. `pantalla/zonas.js` y `pantalla/mapa.js` animan lo que cambió.

## Dónde cambiar cada cosa

| Quiero... | Archivo |
| --- | --- |
| Añadir o corregir una misión | `frontend/contenido/nivel-N-....js` |
| Cambiar los colores | el principio de `frontend/estilos/base.css` |
| Cambiar un dibujo en 3D | `frontend/pantalla/figuras.js` |
| Añadir un comando de Git | `frontend/motor/` y una prueba en `pruebas/juego.js` |

## Pruebas

```
node pruebas/juego.js
node --test pruebas/servidor.js
```
