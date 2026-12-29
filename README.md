# Metro Git

Un juego para aprender Git, GitHub y Gitflow desde cero, con una terminal simulada y un dibujo del repositorio que se mueve con cada comando.

Tiene 37 misiones en 6 niveles, un quiz por nivel, un GitHub simulado, modo libre, chuleta de comandos, insignias y ranking.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 24 o más nuevo. La primera vez, instala lo que usa el proyecto:

```
npm install
```

| Para... | Escribe | Y abre |
| --- | --- | --- |
| Jugar | `npm start` | http://localhost:4000 |
| Jugar desde el celular | `npm start -- --celular` | la dirección que aparece |
| Cambiar el código y ver el resultado al momento | `npm run dev` | http://localhost:5173 |
| Pasar las pruebas | `npm test` | |

Para apagarlo, pulsa Ctrl + C.

El celular debe estar en la misma wifi. Usa esa opción solo en una red de confianza, porque cualquiera que esté en ella puede entrar.

## En internet

Está en https://metro-git.onrender.com, en el plan gratis de Render, que publica solo cada cambio de `main`. Si nadie lo visita se duerme, y la primera carga tarda. En cada reinicio se borra la base de datos; las cuentas vuelven a crearse con el progreso que guarda cada navegador.

## Dónde se guarda el progreso

- **Sin cuenta:** en el navegador (localStorage).
- **Con cuenta:** además, en `server/datos/metro.db`. La cuenta es solo un nombre, sin contraseña: quien lo escriba entra en ella.

`npm start` y `npm run dev` usan direcciones distintas, y el navegador guarda el progreso de cada una por separado. Con una cuenta es el mismo en las dos.

## Cómo está organizado

```
client/src/            la página, con React y TypeScript
  app/                 rutas y diseño general; une los módulos
  modules/
    git-engine/        el git simulado; no sabe nada de la pantalla
    terminal/          donde se escriben los comandos, y el editor de archivos
    graph/             el dibujo de commits y ramas, y las zonas
    github/            el GitHub simulado
    missions/          misiones, quizzes y cómo se comprueban
    progress/          puntos, insignias, errores, cuenta y ranking
    cheatsheet/        chuleta y comparación de flujos
  shared/              piezas que usan varios módulos
server/src/            el servidor, con NestJS
  modules/
    users/             entrar con un nombre
    progress/          leer, guardar y borrar el progreso
    ranking/           la tabla de puntos
  database/            conexión con SQLite y migraciones
```

Cada módulo de la página muestra lo público en su `index.ts`, y los demás solo importan de ahí.

Lo que pasa cuando escribes un comando:

1. `terminal` entrega la línea a la partida, en `missions/partida.ts`.
2. `git-engine` ejecuta el comando sobre una copia del repositorio y devuelve la respuesta.
3. `missions/comprobar.ts` mira si el objetivo quedó cumplido.
4. React vuelve a dibujar la terminal, el historial, las zonas y la guía.
5. Si terminaste la misión, `progress` guarda tus puntos y, si tienes cuenta, los envía al servidor.

## Dónde cambiar cada cosa

| Quiero... | Archivo |
| --- | --- |
| Añadir o corregir una misión | `client/src/modules/missions/datos/nivel-N-....ts` |
| Cambiar los colores | el principio de `client/src/app/estilos.css` |
| Cambiar un dibujo | `client/src/modules/graph/figuras/` |
| Añadir un comando de Git | `client/src/modules/git-engine/comandos/` y una prueba |
| Cambiar la base de datos | una migración nueva en `server/src/database/migraciones.ts` |
