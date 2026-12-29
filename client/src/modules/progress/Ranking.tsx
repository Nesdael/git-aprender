import { useEffect, useState, type SyntheticEvent } from 'react';
import { Ventana } from '../../shared';
import { ErrorServidor, pedirRanking } from './servidor';
import type { Puesto, Usuario } from './tipos';
import './ranking.css';

interface Props {
  usuario: Usuario | null;
  pendiente: boolean;
  sinConexion: boolean;
  alEntrar: (nombre: string) => Promise<void>;
  alSalir: () => void;
  alCerrar: () => void;
}

const SIN_SERVIDOR = 'El servidor no responde. Puedes seguir jugando: tu progreso se guarda en este navegador.';

// La tabla de puntos y la cuenta, que es solo un nombre.
export function Ranking({ usuario, pendiente, sinConexion, alEntrar, alSalir, alCerrar }: Props) {
  const [tabla, setTabla] = useState<Puesto[] | null>(null);
  const [aviso, setAviso] = useState('Cargando el ranking…');

  // Se vuelve a pedir al entrar, y cuando termina de guardarse lo último que hiciste.
  useEffect(() => {
    let vigente = true;
    pedirRanking()
      .then((puestos) => { if (vigente) setTabla(puestos); })
      .catch(() => { if (vigente) setAviso(SIN_SERVIDOR); });
    return () => { vigente = false; };
  }, [usuario, pendiente]);

  return (
    <Ventana titulo="Ranking" clase="ranking" alCerrar={alCerrar}>
      {usuario ? (
        <p>Juegas como <strong>{usuario.nombre}</strong>. {sinConexion
          ? 'Lo último que hiciste se enviará cuando el servidor responda.'
          : 'Tu progreso se guarda en tu cuenta.'}</p>
      ) : <Entrada alEntrar={alEntrar} />}

      {!tabla && <p className="ranking-aviso" role="status">{aviso}</p>}
      {tabla?.length === 0 && <p className="ranking-aviso">Todavía no hay nadie. Completa una misión y estrena la tabla.</p>}
      {tabla && tabla.length > 0 && (
        <div className="ranking-tabla">
          <table>
            <thead><tr><th>Puesto</th><th>Nombre</th><th>Misiones</th><th>Puntos</th></tr></thead>
            <tbody>
              {tabla.map((fila) => (
                <tr key={fila.nombre} className={fila.nombre === usuario?.nombre ? 'propia' : undefined}>
                  <td>{fila.puesto}</td>
                  <td>{fila.nombre}{fila.nombre === usuario?.nombre && ' (tú)'}</td>
                  <td>{fila.misiones}</td>
                  <td>{fila.puntos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="botones">
        <button type="button" className="principal" onClick={alCerrar}>Cerrar</button>
        {usuario && <button type="button" onClick={alSalir}>Salir de la cuenta</button>}
      </div>
    </Ventana>
  );
}

function Entrada({ alEntrar }: { alEntrar: Props['alEntrar'] }) {
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: SyntheticEvent) {
    evento.preventDefault();
    setEnviando(true);
    setError('');
    try {
      await alEntrar(nombre);
    } catch (e) {
      setError(e instanceof ErrorServidor && e.estado === 400 ? e.message : SIN_SERVIDOR);
      setEnviando(false);
    }
  }

  return (
    <form className="ranking-entrada" onSubmit={enviar}>
      <label htmlFor="nombre-cuenta">Escribe tu nombre para aparecer en la tabla</label>
      <div>
        <input id="nombre-cuenta" value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={20} autoComplete="nickname" aria-describedby="ayuda-cuenta" />
        <button type="submit" className="principal" disabled={enviando || !nombre.trim()}>Entrar</button>
      </div>
      {error && <p className="ranking-error" role="alert">{error}</p>}
      <p id="ayuda-cuenta" className="ranking-ayuda">Si ya jugaste antes, usa el mismo nombre y recuperas tu progreso. No hay contraseña: quien escriba tu nombre entra en tu cuenta.</p>
    </form>
  );
}
