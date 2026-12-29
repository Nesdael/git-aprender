// Contenido del juego. Para añadir una misión, copia una y cambia sus datos.
// El texto entre `acentos graves` se muestra como código.
//
// Cada objetivo tiene:
//   texto     lo que hay que hacer
//   idea      la explicación corta
//   pista     una ayuda que no da la respuesta completa
//   solucion  el comando exacto (es la última pista, y pruebas/juego.js lo usa para comprobar la misión)
//   cumplido  mira el estado de git y dice si ya está hecho
//   permanente  (opcional) una vez hecho, sigue hecho aunque el estado cambie después
//   hacer     (opcional) para lo que se hace en la página de GitHub: la acción equivalente, que usa
//             pruebas/juego.js. Ahí "solucion" es una explicación, no un comando
//
// Una misión también puede tener:
//   github      prepara el GitHub simulado antes de los comandos
//   despues     cambia algo después de los comandos (por ejemplo, Vera sube un commit)
//   companero   se llama tras cada acción: Vera responde. Devuelve lo que dice, o nada
//   aviso       si te desvías, dice cómo volver

const NIVELES = [
  { numero: 1, titulo: 'Git básico', color: '#e0322b' },
  { numero: 2, titulo: 'Deshacer', color: '#a65300' },
  { numero: 3, titulo: 'Ramas', color: '#137a4b' },
  { numero: 4, titulo: 'Remotos y GitHub', color: '#8e3ba0' },
  { numero: 5, titulo: 'Gitflow', color: '#1769b5' },
  { numero: 6, titulo: 'Buenas prácticas', color: '#0b7480' },
];

// Cada nivel añade sus misiones a esta lista, en su propio archivo.
const MISIONES = [];

// Ayudas para comprobar objetivos.
const usado = (git, comando) => git.registro.some((r) => r === comando || r.startsWith(`${comando} `));
const guardado = (git) => commitActual(git)?.archivos ?? {};
const archivosEn = (git, rama) => git.commits[git.ramas[rama]]?.archivos ?? {};
const commitsConDosPadres = (git) => historia(git).filter((c) => c.padres.length > 1).length;
const mensajeActual = (git) => commitActual(git)?.mensaje ?? '';

const HORARIOS = `LINEA 1 - HORARIOS
Primer tren: 05:30
Ultimo tren: 23:45
Frecuencia: cada 6 minutos
`;

// ---------- Para las misiones con GitHub ----------

const EQUIPO = 'villarama/metro';
const MIO = `${USUARIO}/metro`;
const enGithub = (git, nombre) => git.github.repos[nombre];
const archivosGithub = (git, nombre, rama = 'main') => git.github.commits[enGithub(git, nombre)?.ramas[rama]]?.archivos ?? {};
const otrasRamas = (ramas) => Object.keys(ramas).filter((r) => r !== 'main');
const mainAlDia = (git, nombre) => git.ramas.main !== undefined && git.ramas.main === enGithub(git, nombre).ramas.main;
const cierraIssue = (pr) => CIERRA_ISSUE.test(`${pr.titulo} ${pr.texto}`);
const veraDijo = (pr, tipo) => pr.revisiones.filter((r) => r.autor === 'vera').pop()?.tipo === tipo;

// Un repositorio de GitHub con dos commits.
function sembrarRepo(git, nombre, opciones) {
  const repo = crearRepo(git, nombre, opciones);
  commitEnGithub(git, repo, 'main', { mensaje: 'Agrega los horarios', cambios: { 'horarios.txt': HORARIOS } });
  commitEnGithub(git, repo, 'main', { mensaje: 'Agrega las tarifas', cambios: { 'tarifas.txt': '1 viaje: 2 monedas\n' } });
  return repo;
}
