import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { leerConfig } from '../modules/git-engine';
import { Github } from '../modules/github';
import { Escena } from '../modules/graph';
import { Confeti, Guia, MODO_LIBRE, objetivoActual, pasoSiguiente, Temario, textoIndicador, usePartida, type Mision, type Paso } from '../modules/missions';
import { calcularPuntos } from '../modules/progress';
import { Editor, Terminal } from '../modules/terminal';
import { Anuncio } from '../shared';
import type { ControlProgreso } from './App';
import { Cabecera } from './Cabecera';
import { rutaDe } from './rutas';
import { Ventanas, type Abierta } from './Ventanas';

// Une las piezas del juego: lo que escribes en la terminal cambia la partida, y todo lo demás la dibuja.
export function Juego({ mision, control }: { mision: Mision; control: ControlProgreso }) {
  const { progreso, usuario, completar, apuntarFallo, abrir } = control;
  const [partida, enviar] = usePartida(mision, progreso.nombre);
  const [texto, setTexto] = useState('');
  const [ventana, setVentana] = useState<Abierta>(null);
  const campo = useRef<HTMLInputElement>(null);
  const navegar = useNavigate();
  const { git, terminada, pistas, error } = partida;

  // ---------- Lo que se guarda en el progreso ----------

  useEffect(() => { abrir(mision.id); }, [abrir, mision.id]);
  useEffect(() => {
    // Solo cuenta el momento en que se termina, no los comandos de después.
    if (terminada) completar(mision.id, calcularPuntos(pistas.reduce((a, b) => a + b, 0)), leerConfig(git, 'user.name'));
  }, [terminada]);
  useEffect(() => { if (error) apuntarFallo({ ...error, mision: mision.id }); }, [error]);

  // ---------- Acciones ----------

  useEffect(() => {
    if (matchMedia('(min-width: 900px)').matches) campo.current?.focus({ preventScroll: true });
  }, []);

  // Lleva un comando a la terminal y selecciona lo primero que haya que cambiar, como <archivo>.
  function proponer(comando: string) {
    setTexto(comando);
    setVentana(null);
    requestAnimationFrame(() => { // cuando React ya escribió el texto y cerró la ventana
      campo.current?.focus();
      const hueco = /<[^>]+>/.exec(comando);
      if (hueco) campo.current?.setSelectionRange(hueco.index, hueco.index + hueco[0].length);
    });
  }
  function ir(paso: Paso) {
    if (paso.tipo === 'quiz') return setVentana(paso.quiz);
    setVentana(null);
    navegar(rutaDe(paso.mision.id));
  }
  function reiniciar() {
    if (mision.libre && !confirm('¿Borrar el repositorio del modo libre y empezar de cero?')) return;
    enviar({ tipo: 'reiniciar', nombre: progreso.nombre });
    proponer('');
  }
  function cargarEjemplo() {
    if (git.iniciado && !confirm('El ejemplo reemplaza el repositorio que tienes ahora en el modo libre. ¿Seguir?')) return;
    enviar({ tipo: 'cargarEjemplo', nombre: progreso.nombre });
    proponer('');
  }
  async function borrarProgreso() {
    if (!confirm(`¿Borrar tus puntos${usuario ? `, también los de la cuenta ${usuario.nombre},` : ''} y empezar desde la primera misión?`)) return;
    try {
      await control.borrar();
      navegar('/');
    } catch {
      alert('El servidor no responde, así que no se borró nada. Prueba más tarde.');
    }
  }
  async function entrar(nombre: string) {
    const { actual } = await control.entrar(nombre);
    if (actual && actual !== mision.id) navegar(rutaDe(actual)); // sigue donde lo dejó
  }
  async function salir() {
    try {
      await control.guardarYa();
    } catch {
      if (!confirm('El servidor no responde. Si sales ahora, pierdes lo último que hiciste. ¿Salir igual?')) return;
    }
    control.salir();
    navegar('/');
  }
  function verFlujos() {
    enviar({ tipo: 'verFlujos' });
    setVentana('flujos');
  }

  // ---------- Dibujo ----------

  const siguiente = pasoSiguiente(mision);
  const seguir = siguiente && { texto: siguiente.tipo === 'quiz' ? 'Hacer el quiz del nivel' : 'Siguiente misión', alPulsar: () => ir(siguiente) };
  const tocaGithub = !mision.flujos && Boolean(mision.objetivos[objetivoActual(partida)]?.hacer);
  const temario = (
    <>
      <Temario actual={mision.id} progreso={progreso} alElegir={ir} />
      {usuario && <p className="jugador">Juegas como <strong>{usuario.nombre}</strong></p>}
      <button type="button" className="borrar" onClick={borrarProgreso}>Borrar mi progreso</button>
    </>
  );

  return (
    <>
      <Cabecera progreso={progreso} alAbrir={setVentana} alModoLibre={() => navegar(rutaDe(MODO_LIBRE.id))} />
      <main>
        <aside className="curso" aria-label="Todas las misiones">{temario}</aside>
        <div className="taller">
          <Escena key={partida.intento} git={git} tocaGithub={tocaGithub} alAbrirArchivo={(archivo) => enviar({ tipo: 'abrirEditor', archivo })}
            github={git.github && <Github git={git} alCambiar={(nuevo) => enviar({ tipo: 'cambiarGithub', git: nuevo })} alClonar={proponer} />} />
          <Terminal git={git} salida={partida.salida} estado={partida.estado} indicador={textoIndicador(git)} campo={campo}
            texto={texto} alEscribir={setTexto} alEjecutar={(linea) => enviar({ tipo: 'ejecutar', linea })} />
        </div>
        <Guia partida={partida} seguir={seguir} alProponer={proponer} alReiniciar={reiniciar} alVerFlujos={verFlujos}
          alCargarEjemplo={cargarEjemplo} alPedirPista={() => enviar({ tipo: 'pedirPista' })} />
      </main>

      {partida.editando !== null && (
        <Editor archivo={partida.editando} contenido={git.archivos[partida.editando] ?? ''}
          alGuardar={(contenido) => enviar({ tipo: 'guardarArchivo', contenido })} alCerrar={() => enviar({ tipo: 'cerrarEditor' })} />
      )}
      <Ventanas abierta={ventana} control={control} temario={temario} alAbrir={setVentana} alProponer={proponer} alIr={ir} alVerFlujos={verFlujos}
        alEntrar={entrar} alSalir={salir} />
      {terminada && <Confeti />}
      {partida.vera && <Anuncio key={partida.vera} texto={`Vera: ${partida.vera}`} soloCelular />}
    </>
  );
}
