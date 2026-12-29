// Los cambios de la base de datos, en orden. Para cambiar algo, añade una al final:
// las que ya se aplicaron no se vuelven a ejecutar.
export const MIGRACIONES = [
  `CREATE TABLE usuarios (
     id INTEGER PRIMARY KEY,
     nombre TEXT NOT NULL,
     clave TEXT NOT NULL UNIQUE -- el nombre en minúsculas: «Ana» y «ana» son la misma persona
   );
   CREATE TABLE progreso (
     usuario_id INTEGER PRIMARY KEY REFERENCES usuarios (id) ON DELETE CASCADE,
     datos TEXT NOT NULL,       -- el progreso completo, en JSON
     puntos INTEGER NOT NULL,   -- se calculan al guardar, para ordenar el ranking
     misiones INTEGER NOT NULL
   );`,
];
