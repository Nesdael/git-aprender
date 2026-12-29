// Las plataformas por las que pasan los archivos: carpeta, staging, repositorio y GitHub.

const ZONAS = [
  { id: 'trabajo', titulo: 'Tu carpeta', ayuda: 'Directorio de trabajo: donde editas', vacio: 'Sin archivos' },
  { id: 'staging', titulo: 'Staging', ayuda: 'El andén: lo que irá en el próximo commit', vacio: 'Andén vacío', llega: 'git add' },
  { id: 'repositorio', titulo: 'Repositorio', ayuda: 'Lo guardado en el último commit', vacio: 'Nada guardado', llega: 'git commit' },
  { id: 'github', titulo: 'GitHub', ayuda: 'La copia que comparte el equipo', vacio: 'Vacío', llega: 'git push' },
];

// Las ramas que hay en GitHub y si tu computador ya las conoce.
function ramasEnGithub(git) {
  if (!git.github) return [];
  const repo = repoDeUrl(git, git.remotos.origin ?? '') ?? git.github.repos[git.github.visible];
  return Object.entries(repo.ramas).map(([nombre, id]) => ({
    nombre, contenido: id, estado: !git.iniciado ? 'rama' : tiene(git.commits, id) ? 'al día' : 'novedades',
  }));
}

// Decide qué archivos van en cada zona y con qué etiqueta.
function repartirArchivos(git) {
  const { preparados, sinPreparar, sinSeguimiento, ignorados, conflictos } = estadoArchivos(git);
  const guardados = commitActual(git)?.archivos ?? {};

  const trabajo = Object.keys(git.archivos).sort().map((nombre) => {
    let estado = 'al día';
    if (!git.iniciado) estado = 'sin Git';
    else if (conflictos.includes(nombre)) estado = 'conflicto';
    else if (sinSeguimiento.includes(nombre)) estado = 'sin seguimiento';
    else if (ignorados.includes(nombre)) estado = 'ignorado';
    else if (sinPreparar.some((a) => a.nombre === nombre)) estado = 'modificado';
    else if (preparados.some((a) => a.nombre === nombre)) estado = 'preparado';
    return { nombre, estado, contenido: git.archivos[nombre] };
  });
  for (const { nombre, tipo } of sinPreparar) {
    if (tipo === 'borrado') trabajo.push({ nombre, estado: 'borrado', contenido: null });
  }
  return {
    trabajo,
    staging: preparados.map(({ nombre, tipo }) => ({ nombre, estado: tipo, contenido: git.staging[nombre] ?? null })),
    repositorio: Object.keys(guardados).sort().map((nombre) => ({ nombre, estado: 'guardado', contenido: guardados[nombre] })),
    github: ramasEnGithub(git),
  };
}

function crearZonas(contenedor, cajon, alAbrirArchivo, alAbrirGithub) {
  let anteriores = new Map(); // "zona|archivo" -> { posicion, contenido }
  let foto = {};              // cómo estaba todo la última vez, para saber qué se movió
  const listas = {};
  const cajas = {};

  for (const zona of ZONAS) {
    const seccion = document.createElement('div');
    seccion.className = `zona zona-${zona.id}`;
    // Son textos fijos de este archivo, por eso se puede usar innerHTML.
    seccion.innerHTML = `${zona.llega ? `<span class="cinta"></span><span class="flecha">${zona.llega}</span>` : ''}<div class="pedestal"></div><h3>${zona.titulo}</h3><p>${zona.ayuda}</p><ul></ul>`;
    listas[zona.id] = seccion.querySelector('ul');
    cajas[zona.id] = seccion;
    contenedor.append(seccion);
  }

  // Enciende un momento la flecha del comando que se acaba de usar.
  function encender(zona, texto) {
    const flecha = cajas[zona].querySelector('.flecha');
    flecha.textContent = texto;
    flecha.classList.toggle('vuelta', texto === 'git fetch');
    void flecha.offsetWidth; // reinicia la animación
    cajas[zona].classList.add('encendida');
  }

  // Un paquete que viaja entre el repositorio y GitHub.
  function enviarPaquete(desde, hasta) {
    const [a, b] = [desde, hasta].map((z) => cajas[z].querySelector('.figura').getBoundingClientRect());
    if (!a.width || !b.width || sinMovimiento.matches) return;
    const paquete = document.createElement('div');
    paquete.className = 'paquete';
    paquete.innerHTML = figuraPaquete();
    paquete.style.left = `${a.left + a.width / 2 - 22}px`;
    paquete.style.top = `${a.top + a.height / 2 - 30}px`;
    document.body.append(paquete);
    const [dx, dy] = [b.left - a.left, b.top - a.top];
    paquete.animate([
      { transform: 'translate(0, 0) scale(.6)' },
      { transform: `translate(${dx / 2}px, ${dy / 2 - 46}px) scale(1.1)`, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.6)` },
    ], { duration: 1000, easing: 'ease-in-out' }).onfinish = () => paquete.remove();
  }

  return function dibujar(git, animar) {
    // Antes de cambiar nada, recuerda dónde estaba cada ficha.
    for (const [clave, dato] of anteriores) dato.posicion = dato.ficha.getBoundingClientRect();
    const reparto = repartirArchivos(git);
    cajon.hidden = !git.stash.length;
    cajon.textContent = `Cajón del stash: ${git.stash.map((s) => s.mensaje).join(' | ')}`;
    contenedor.classList.toggle('sin-git', !git.iniciado);
    contenedor.classList.toggle('con-github', Boolean(git.github));
    const nuevas = new Map();

    const ahora = {
      staging: reparto.staging.map((a) => a.nombre + a.contenido).join(),
      commit: commitActual(git)?.id,
      servidor: JSON.stringify(reparto.github.map((r) => r.contenido)),
      remotas: JSON.stringify(git.remotas),
    };
    for (const zona of ZONAS) cajas[zona.id].classList.remove('encendida');
    if (animar) {
      if (ahora.staging !== foto.staging && reparto.staging.length) encender('staging', 'git add');
      if (ahora.commit !== foto.commit && ahora.commit) encender('repositorio', 'git commit');
      if (git.github && ahora.remotas !== foto.remotas) {
        const subio = ahora.servidor !== foto.servidor;
        encender('github', subio ? 'git push' : 'git fetch');
        if (subio) enviarPaquete('repositorio', 'github');
        else enviarPaquete('github', 'repositorio');
      }
    }
    foto = ahora;

    // Las figuras cambian con lo que contienen: cajas en el andén, discos en el depósito.
    const cantidades = {
      trabajo: reparto.trabajo.length, staging: reparto.staging.length, github: reparto.github.length,
      repositorio: commitActual(git) ? ancestros(git, commitActual(git).id).size : 0,
    };
    for (const { id } of ZONAS) {
      const cuantos = Math.min(4, cantidades[id]);
      const pedestal = cajas[id].querySelector('.pedestal');
      if (pedestal.dataset.cuantos === String(cuantos)) continue;
      pedestal.dataset.cuantos = cuantos;
      pedestal.innerHTML = figura(id, cuantos);
    }

    for (const zona of ZONAS) {
      const lista = listas[zona.id];
      lista.replaceChildren();
      for (const archivo of reparto[zona.id]) {
        const editable = (zona.id === 'trabajo' && archivo.contenido !== null) || zona.id === 'github';
        const ficha = document.createElement(editable ? 'button' : 'div');
        ficha.className = 'ficha';
        ficha.dataset.estado = archivo.estado;
        ficha.title = archivo.nombre;
        if (editable) {
          ficha.type = 'button';
          ficha.addEventListener('click', () => (zona.id === 'github' ? alAbrirGithub() : alAbrirArchivo(archivo.nombre)));
        }
        const nombre = document.createElement('span');
        nombre.className = 'ficha-nombre';
        nombre.textContent = archivo.nombre;
        const estado = document.createElement('span');
        estado.className = 'ficha-estado';
        estado.textContent = archivo.estado;
        ficha.append(nombre, estado);
        const elemento = document.createElement('li');
        elemento.append(ficha);
        lista.append(elemento);
        nuevas.set(`${zona.id}|${archivo.nombre}`, { ficha, contenido: archivo.contenido });
      }
      if (!reparto[zona.id].length) {
        const vacio = document.createElement('li');
        vacio.className = 'zona-vacia';
        vacio.textContent = zona.vacio;
        lista.append(vacio);
      }
    }

    if (animar && !sinMovimiento.matches) {
      for (const [clave, { ficha, contenido }] of nuevas) {
        if (anteriores.has(clave) && anteriores.get(clave).contenido === contenido) continue;
        const [zona, nombre] = [clave.slice(0, clave.indexOf('|')), clave.slice(clave.indexOf('|') + 1)];
        const origen = zona === 'repositorio'
          ? anteriores.get(`staging|${nombre}`) ?? anteriores.get(`trabajo|${nombre}`)
          : zona === 'staging' ? anteriores.get(`trabajo|${nombre}`) : null;
        viajar(ficha, origen?.posicion);
      }
    }
    anteriores = nuevas;
  };
}

// Mueve una ficha desde donde estaba el archivo hasta su nuevo lugar.
function viajar(ficha, desde) {
  const hasta = ficha.getBoundingClientRect();
  if (!hasta.width) return; // el panel está oculto
  const inicio = desde?.width
    ? { transform: `translate(${desde.left - hasta.left}px, ${desde.top - hasta.top}px)` }
    : { transform: 'scale(.85)', opacity: 0 };
  // A mitad de camino sube un poco, como si saltara de una plataforma a otra.
  const salto = desde?.width
    ? [{ transform: `translate(${(desde.left - hasta.left) / 2}px, ${(desde.top - hasta.top) / 2 - 44}px) scale(1.06)` }] : [];
  ficha.animate([inicio, ...salto, { transform: 'none', opacity: 1 }], { duration: desde?.width ? 850 : 400, easing: 'ease-in-out' });
}
