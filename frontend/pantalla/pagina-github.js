// La página del GitHub simulado. Los datos y las reglas están en motor/github.js;
// aquí solo se dibujan y se conectan los botones.

function crearVistaGithub(contenedor, { alCambiar, alClonar }) {
  let git;
  let vista = { seccion: 'codigo' }; // qué se está viendo: seccion, detalle, rama, archivo

  const repo = () => git.github.repos[git.github.visible];

  function boton(texto, alPulsar, clase = '') {
    const b = crear('button', clase, texto);
    b.type = 'button';
    b.addEventListener('click', alPulsar);
    return b;
  }

  function ir(nueva) {
    vista = nueva;
    dibujar(git);
    contenedor.querySelector('.gh-cuerpo').focus({ preventScroll: true });
  }

  // Ejecuta una acción de github.js. Si devuelve { error }, se muestra; si no, se avisa al juego.
  function hacer(accion, siguiente) {
    const resultado = accion();
    if (resultado?.error) return mostrarError(resultado.error);
    ir(siguiente ? siguiente(resultado) : vista);
    alCambiar();
  }

  // Avisa sin volver a dibujar, para no borrar lo que se estaba escribiendo.
  function mostrarError(explicacion) {
    contenedor.querySelector('.gh-error')?.remove();
    const aviso = crear('p', 'gh-freno gh-error', explicacion);
    aviso.setAttribute('role', 'alert');
    contenedor.querySelector('.gh-cuerpo').prepend(aviso);
    aviso.scrollIntoView({ block: 'nearest' });
  }

  function campo(etiqueta, control) {
    const caja = crear('label', 'gh-campo', '');
    caja.append(crear('span', '', etiqueta), control);
    return caja;
  }

  function texto(tipo, valor = '') {
    const control = document.createElement(tipo);
    control.value = valor;
    control.spellcheck = false;
    return control;
  }

  function lista(opciones, elegida) {
    const control = document.createElement('select');
    for (const [valor, nombre = valor] of opciones) {
      const opcion = crear('option');
      opcion.value = valor;
      opcion.textContent = nombre;
      opcion.selected = valor === elegida;
      control.append(opcion);
    }
    return control;
  }

  const fila = (...hijos) => { const f = crear('div', 'gh-fila'); f.append(...hijos); return f; };
  const sello = (textoSello, clase) => crear('span', `gh-sello ${clase}`, textoSello);

  // ---------- Secciones ----------

  function codigo() {
    const r = repo();
    const partes = [];
    const ramas = Object.keys(r.ramas);
    const direccion = crear('code', '', urlDe(r.nombre));
    partes.push(fila(direccion, boton('Clonar', () => alClonar(`git clone ${urlDe(r.nombre)}`))));
    if (!ramas.length) {
      partes.push(crear('p', '', 'Este repositorio está vacío. Conéctalo desde tu computador con `git remote add` y envía tu rama con `git push`.'));
      return partes;
    }
    const rama = tiene(r.ramas, vista.rama ?? '') ? vista.rama : r.principal;
    const selector = lista(ramas.map((n) => [n]), rama);
    selector.setAttribute('aria-label', 'Rama');
    selector.addEventListener('change', () => ir({ seccion: 'codigo', rama: selector.value }));
    const commits = Object.values(git.github.commits).filter((c) => ancestros(git.github, r.ramas[rama]).has(c.id)).reverse();
    const cabecera = fila(selector, crear('span', '', plural(commits.length, 'commit', 'commits')));
    if (r.nombre.split('/')[0] !== USUARIO) cabecera.append(boton('Fork', () => hacer(() => crearFork(git, r), () => ({ seccion: 'codigo' }))));
    else if (rama !== r.principal) cabecera.append(boton('Borrar rama', () => hacer(() => { delete r.ramas[rama]; }, () => ({ seccion: 'codigo' }))));
    partes.push(cabecera);

    const { archivos } = commits[0];
    if (vista.archivo && tiene(archivos, vista.archivo)) {
      partes.push(boton('← Archivos', () => ir({ seccion: 'codigo', rama })), crear('h4', '', vista.archivo));
      const contenido = crear('pre', 'gh-texto');
      contenido.textContent = archivos[vista.archivo];
      partes.push(contenido);
      return partes;
    }
    const archivosLista = crear('ul', 'gh-lista');
    for (const nombre of Object.keys(archivos).sort()) {
      const li = crear('li');
      li.append(boton(nombre, () => ir({ seccion: 'codigo', rama, archivo: nombre }), 'gh-enlace'));
      archivosLista.append(li);
    }
    partes.push(archivosLista, crear('h4', '', 'Últimos commits'));
    const historiaLista = crear('ul', 'gh-lista');
    for (const c of commits.slice(0, 6)) {
      const li = crear('li');
      li.append(crear('code', '', c.id.slice(0, 7)), textoPlano(` ${c.mensaje.split('\n')[0]} (${c.autor.split(' <')[0]})`));
      historiaLista.append(li);
    }
    partes.push(historiaLista);
    return partes;
  }

  // Lo que escriben las personas se muestra tal cual, sin interpretar los acentos graves.
  const textoPlano = (valor) => document.createTextNode(valor);

  function mensaje(autor, contenido, clase = '') {
    const caja = crear('div', `gh-mensaje ${clase}`);
    const quien = crear('strong');
    quien.textContent = autor;
    const cuerpo = crear('p');
    cuerpo.textContent = contenido || 'Sin descripción.';
    caja.append(quien, cuerpo);
    return caja;
  }

  function issues() {
    const r = repo();
    if (vista.detalle === 'nuevo') {
      const titulo = texto('input', '');
      const cuerpo = texto('textarea');
      return [boton('← Issues', () => ir({ seccion: 'issues' })), crear('h4', '', 'Nuevo issue'),
        campo('Título', titulo), campo('Descripción', cuerpo),
        boton('Crear issue', () => hacer(() => crearIssue(git, r, { titulo: titulo.value, texto: cuerpo.value }),
          (i) => ({ seccion: 'issues', detalle: i.numero })), 'principal')];
    }
    const issue = r.issues.find((i) => i.numero === vista.detalle);
    if (issue) {
      const comentario = texto('textarea');
      return [boton('← Issues', () => ir({ seccion: 'issues' })), tituloDe(issue),
        fila(sello(issue.abierto ? 'Abierto' : 'Cerrado', issue.abierto ? 'verde' : 'morado')),
        mensaje(issue.autor, issue.texto), ...issue.comentarios.map((c) => mensaje(c.autor, c.texto)),
        campo('Comentario', comentario),
        fila(boton('Comentar', () => {
          if (comentario.value.trim()) hacer(() => { issue.comentarios.push({ autor: USUARIO, texto: comentario.value }); });
        }), boton(issue.abierto ? 'Cerrar issue' : 'Reabrir issue', () => hacer(() => { issue.abierto = !issue.abierto; })))];
    }
    return [boton('Nuevo issue', () => ir({ seccion: 'issues', detalle: 'nuevo' }), 'principal'),
      listaDe(r.issues, (i) => sello(i.abierto ? 'Abierto' : 'Cerrado', i.abierto ? 'verde' : 'morado'), 'issues', 'No hay issues. Un issue es una tarea, un fallo o una idea que el equipo puede comentar.')];
  }

  function tituloDe({ titulo, numero }) {
    const h = crear('h4');
    h.textContent = `${titulo} #${numero}`;
    return h;
  }

  function listaDe(elementos, selloDe, seccion, vacio) {
    if (!elementos.length) return crear('p', '', vacio);
    const ul = crear('ul', 'gh-lista');
    for (const e of elementos) {
      const li = crear('li');
      const enlace = boton('', () => ir({ seccion, detalle: e.numero }), 'gh-enlace');
      enlace.textContent = `#${e.numero} ${e.titulo}`;
      li.append(enlace, selloDe(e));
      ul.append(li);
    }
    return ul;
  }

  const selloPR = (pr) => sello({ abierto: 'Abierto', fusionado: 'Fusionado', cerrado: 'Cerrado' }[pr.estado],
    { abierto: 'verde', fusionado: 'morado', cerrado: 'rojo' }[pr.estado]);

  function pulls() {
    const r = repo();
    if (vista.detalle === 'nuevo') return formularioPR(r);
    const pr = r.prs.find((p) => p.numero === vista.detalle);
    if (pr) return detallePR(r, pr);
    return [boton('Nuevo pull request', () => ir({ seccion: 'pulls', detalle: 'nuevo' }), 'principal'),
      listaDe(r.prs, selloPR, 'pulls', 'No hay pull requests. Con uno pides que tus cambios entren en otra rama, y el equipo los revisa antes.')];
  }

  function formularioPR(r) {
    // En un fork, el pull request se abre en el proyecto original.
    const destino = r.copiaDe ? git.github.repos[r.copiaDe] : r;
    const origenes = [r, ...Object.values(git.github.repos).filter((x) => x.copiaDe === r.nombre)]
      .flatMap((x) => Object.keys(x.ramas).map((rama) => ({ repo: x.nombre, rama })))
      .filter((o) => o.repo !== destino.nombre || o.rama !== destino.principal);
    if (!origenes.length) {
      return [boton('← Pull requests', () => ir({ seccion: 'pulls' })), crear('p', '', 'Todavía no hay ninguna rama que comparar. Crea una en tu computador y súbela con `git push -u origin nombre`.')];
    }
    const base = lista(Object.keys(destino.ramas).map((n) => [n]), destino.principal);
    const compare = lista(origenes.map((o, i) => [String(i), o.repo === destino.nombre ? o.rama : `${o.repo.split('/')[0]}:${o.rama}`]), String(origenes.length - 1));
    const titulo = texto('input');
    const cuerpo = texto('textarea');
    const proponer = () => {
      const o = origenes[Number(compare.value)];
      const id = git.github.repos[o.repo].ramas[o.rama];
      titulo.value = git.github.commits[id].mensaje.split('\n')[0];
    };
    proponer();
    compare.addEventListener('change', proponer);
    return [boton('← Pull requests', () => ir({ seccion: 'pulls' })), crear('h4', '', `Nuevo pull request en ${destino.nombre}`),
      fila(campo('base (recibe los cambios)', base), campo('compare (tu rama)', compare)),
      campo('Título', titulo), campo('Descripción', cuerpo),
      boton('Crear pull request', () => hacer(
        () => crearPR(git, destino, { titulo: titulo.value, texto: cuerpo.value, base: base.value, desde: origenes[Number(compare.value)] }),
        (pr) => { git.github.visible = destino.nombre; return { seccion: 'pulls', detalle: pr.numero }; }
      ), 'principal')];
  }

  function detallePR(r, pr) {
    const estado = estadoPR(git, r, pr);
    const origen = pr.desde.repo === r.nombre ? pr.desde.rama : `${pr.desde.repo.split('/')[0]}:${pr.desde.rama}`;
    const partes = [boton('← Pull requests', () => ir({ seccion: 'pulls' })), tituloDe(pr),
      fila(selloPR(pr), crear('span', '', `${plural(estado.commits.length, 'commit', 'commits')} de \`${origen}\` hacia \`${pr.base}\``)),
      mensaje(pr.autor, pr.texto)];

    if (pr.autor === USUARIO && vista.editar) {
      const descripcion = texto('textarea', pr.texto);
      partes.push(campo('Descripción', descripcion), boton('Guardar descripción',
        () => hacer(() => editarPR(r, pr, descripcion.value), () => ({ seccion: 'pulls', detalle: pr.numero }))));
    } else if (pr.autor === USUARIO) {
      partes.push(boton('Editar descripción', () => ir({ ...vista, editar: true })));
    }

    partes.push(crear('h4', '', 'Archivos cambiados'));
    const diff = crear('pre', 'gh-texto gh-diff');
    for (const l of lineasDiff(estado.antes, estado.despues)) {
      const linea = crear('div', l.clase);
      linea.textContent = l.texto || ' ';
      diff.append(linea);
    }
    partes.push(diff);

    if (pr.revisiones.length) partes.push(crear('h4', '', 'Revisión'));
    const titulos = { aprobado: 'aprobó los cambios', cambios: 'pidió cambios', comentario: 'comentó' };
    for (const v of pr.revisiones) partes.push(mensaje(`${v.autor} ${titulos[v.tipo]}`, v.texto || 'Se ve bien.', v.tipo));
    for (const c of estado.checks) partes.push(resultado(c));
    if (pr.estado !== 'abierto') return partes;

    const opinion = texto('textarea');
    const revisar = (tipo) => () => hacer(() => revisarPR(git, r, pr, { tipo, texto: opinion.value }));
    partes.push(crear('h4', '', 'Tu revisión'), campo('Comentario', opinion),
      fila(boton('Comentar', revisar('comentario')), boton('Aprobar', revisar('aprobado')), boton('Pedir cambios', revisar('cambios'))));

    if (!r.colaborador) {
      partes.push(crear('p', 'gh-nota', 'Solo el equipo de este proyecto puede fusionarlo.'));
      return partes;
    }
    for (const motivo of estado.motivos) partes.push(crear('p', 'gh-freno', motivo));
    const metodo = lista([['merge', 'Crear un commit de fusión'], ['squash', 'Squash: juntar todo en un commit'], ['rebase', 'Rebase: pasar los commits uno a uno']], 'merge');
    const fusionar = boton('Fusionar pull request', () => hacer(() => fusionarPR(git, r, pr, metodo.value)), 'principal');
    fusionar.disabled = estado.motivos.length > 0;
    partes.push(campo('Cómo fusionar', metodo),
      fila(fusionar, boton('Cerrar sin fusionar', () => hacer(() => { pr.estado = 'cerrado'; pr.final = { cabeza: estado.cabeza, base: estado.base }; }))));
    return partes;
  }

  function resultado(check) {
    const caja = crear('details', `gh-check ${check.ok ? 'bien' : 'mal'}`);
    caja.open = !check.ok;
    const resumen = crear('summary');
    resumen.textContent = `${check.ok ? '✓' : '✗'} ${check.nombre}: ${check.ok ? 'todo bien' : 'falló'}`;
    caja.append(resumen);
    for (const paso of check.pasos) {
      const p = crear('div', paso.ok ? '' : 'rojo');
      p.textContent = `${paso.ok ? '✓' : '✗'} ${paso.texto}${paso.salida ? `: ${paso.salida}` : ''}`;
      caja.append(p);
    }
    return caja;
  }

  function actions() {
    const r = repo();
    const partes = [];
    for (const e of r.ejecuciones.slice(0, 8)) {
      const checks = comprobaciones(git, e.commit, [e.evento], e.rama);
      if (!checks.length) continue;
      const titulo = crear('p', 'gh-ejecucion');
      titulo.textContent = `${git.github.commits[e.commit].mensaje.split('\n')[0]} (push a ${e.rama})`;
      partes.push(titulo, ...checks.map(resultado));
    }
    return partes.length ? partes : [crear('p', '', 'Todavía no se ha ejecutado nada. GitHub Actions busca archivos en `.github/workflows/` y los ejecuta cuando haces push.')];
  }

  function ajustes() {
    const r = repo();
    if (r.nombre.split('/')[0] !== USUARIO && !r.administrador) return [crear('p', '', 'Solo quien administra el repositorio puede ver los ajustes.')];
    const actual = r.proteccion[r.principal] ?? {};
    const casillas = [['pr', 'Exigir un pull request para cambiar la rama'], ['aprobacion', 'Exigir la aprobación de otra persona'],
      ['comprobaciones', 'Exigir que pasen las comprobaciones de Actions']].map(([clave, nombre]) => {
      const control = document.createElement('input');
      control.type = 'checkbox';
      control.checked = Boolean(actual[clave]);
      const etiqueta = crear('label', 'gh-casilla');
      etiqueta.append(control, crear('span', '', nombre));
      return { clave, control, etiqueta };
    });
    return [crear('h4', '', `Protección de la rama ${r.principal}`), ...casillas.map((c) => c.etiqueta),
      boton('Guardar reglas', () => hacer(() => {
        r.proteccion[r.principal] = Object.fromEntries(casillas.map((c) => [c.clave, c.control.checked]));
      }), 'principal')];
  }

  // ---------- Dibujo ----------

  const SECCIONES = {
    codigo: ['Código', codigo], issues: ['Issues', issues], pulls: ['Pull requests', pulls],
    actions: ['Actions', actions], ajustes: ['Ajustes', ajustes],
  };

  function dibujar(nuevo) {
    if (nuevo !== git) { git = nuevo; vista = { seccion: 'codigo' }; }
    if (!git.github) { contenedor.replaceChildren(); return; }
    const r = repo();
    const cabecera = crear('div', 'gh-cabecera');
    const selector = lista(Object.keys(git.github.repos).map((n) => [n]), r.nombre);
    selector.setAttribute('aria-label', 'Repositorio');
    selector.addEventListener('change', () => { git.github.visible = selector.value; ir({ seccion: 'codigo' }); });
    cabecera.append(selector);
    if (r.copiaDe) cabecera.append(crear('span', '', `fork de ${r.copiaDe}`));

    const menu = crear('div', 'gh-menu');
    const abiertos = { issues: r.issues.filter((i) => i.abierto).length, pulls: r.prs.filter((p) => p.estado === 'abierto').length };
    for (const [clave, [nombre]] of Object.entries(SECCIONES)) {
      const b = boton(nombre + (abiertos[clave] ? ` (${abiertos[clave]})` : ''), () => ir({ seccion: clave }));
      b.setAttribute('aria-pressed', vista.seccion === clave);
      menu.append(b);
    }
    const cuerpo = crear('div', 'gh-cuerpo');
    cuerpo.tabIndex = -1;
    cuerpo.append(...SECCIONES[vista.seccion][1]());
    contenedor.replaceChildren(cabecera, menu, cuerpo);
  }

  return dibujar;
}
