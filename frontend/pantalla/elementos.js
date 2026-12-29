// Ayudas pequeñas para crear y escribir en la página.

const $ = (id) => document.getElementById(id);

const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');

// Escribe texto convirtiendo `esto` en código, sin interpretar HTML.
function escribir(elemento, texto) {
  elemento.replaceChildren(...texto.split('`').map((parte, i) => {
    if (i % 2 === 0) return document.createTextNode(parte);
    const codigo = document.createElement('code');
    codigo.textContent = parte;
    return codigo;
  }));
  return elemento;
}

function crear(tipo, clase, texto = '') {
  const elemento = document.createElement(tipo);
  if (clase) elemento.className = clase;
  return escribir(elemento, texto);
}

function imprimir(texto, clase = '') {
  const linea = document.createElement('div');
  linea.className = clase;
  linea.textContent = texto || '\u00a0';
  $('salida').append(linea);
}

function imprimirNota(texto, clase) {
  $('salida').append(crear('p', `nota ${clase}`, texto));
}

const bajarTerminal = () => { $('salida').scrollTop = $('salida').scrollHeight; };

function crearSvg(tipo, atributos = {}, texto = '') {
  const elemento = document.createElementNS('http://www.w3.org/2000/svg', tipo);
  for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
  elemento.textContent = texto;
  return elemento;
}
