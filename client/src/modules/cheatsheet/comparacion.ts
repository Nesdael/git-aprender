// Los tres flujos de trabajo que se comparan.

export const FLUJOS = [
  {
    nombre: 'Gitflow',
    como: 'Dos ramas fijas, `main` y `develop`, y tres temporales: `feature`, `release` y `hotfix`.',
    conviene: 'publicas versiones con número y fecha, o mantienes varias a la vez: aplicaciones instaladas, aparatos, videojuegos.',
    evita: 'publicas a diario o el equipo es pequeño. Son muchas fusiones, y las ramas largas traen conflictos.',
  },
  {
    nombre: 'GitHub Flow',
    como: 'Solo `main` es fija. Cada cambio va en una rama corta, con pull request y revisión, y se publica al fusionar.',
    conviene: 'haces una web o un servicio, o estás empezando. Es el más sencillo con revisión.',
    evita: 'tienes que mantener varias versiones antiguas al mismo tiempo.',
  },
  {
    nombre: 'Trunk-based',
    como: 'Todos integran en `main` al menos una vez al día. Las ramas duran horas, y lo que no está listo se oculta con un interruptor en el código.',
    conviene: 'el equipo tiene experiencia, buenas pruebas automáticas y publica muchas veces.',
    evita: 'no hay pruebas automáticas: un fallo llegaría enseguida a todo el mundo.',
  },
];
