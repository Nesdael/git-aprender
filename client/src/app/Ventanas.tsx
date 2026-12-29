import type { ReactNode } from 'react';
import { Chuleta, Flujos } from '../modules/cheatsheet';
import { CURSO, MISIONES, MODO_LIBRE, VentanaQuiz, type Paso, type Quiz } from '../modules/missions';
import { Errores, Insignias, Ranking } from '../modules/progress';
import { Ventana } from '../shared';
import type { ControlProgreso } from './App';

// Qué ventana está abierta: una del menú, un quiz o ninguna.
export type Abierta = 'misiones' | 'chuleta' | 'flujos' | 'insignias' | 'ranking' | 'errores' | Quiz | null;

interface Props {
  abierta: Abierta;
  control: ControlProgreso;
  temario: ReactNode;
  alAbrir: (ventana: Abierta) => void;
  alProponer: (comando: string) => void;
  alIr: (paso: Paso) => void;
  alVerFlujos: () => void;
  alEntrar: (nombre: string) => Promise<void>;
  alSalir: () => void;
}

const tituloDe = (id: string) => MISIONES.find((m) => m.id === id)?.titulo ?? MODO_LIBRE.titulo;

export function Ventanas({ abierta, control, temario, alAbrir, alProponer, alIr, alVerFlujos, alEntrar, alSalir }: Props) {
  const { progreso, olvidarFallos, terminarQuiz } = control;
  const cerrar = () => alAbrir(null);

  switch (abierta) {
    case null: return null;
    case 'chuleta': return <Chuleta alUsar={alProponer} alVerFlujos={alVerFlujos} alCerrar={cerrar} />;
    case 'flujos': return <Flujos alCerrar={cerrar} />;
    case 'insignias': return <Insignias progreso={progreso} curso={CURSO} alCerrar={cerrar} />;
    case 'ranking': return (
      <Ranking usuario={control.usuario} pendiente={control.pendiente} sinConexion={control.sinConexion}
        alEntrar={alEntrar} alSalir={alSalir} alCerrar={cerrar} />
    );
    case 'errores': return <Errores fallos={progreso.fallos} tituloDe={tituloDe} alOlvidar={olvidarFallos} alCerrar={cerrar} />;
    case 'misiones': return (
      <Ventana titulo="Misiones" alCerrar={cerrar}>
        {temario}
        <div className="botones"><button type="button" className="principal" onClick={cerrar}>Cerrar</button></div>
      </Ventana>
    );
  }

  const siguiente = MISIONES.find((m) => m.nivel === abierta.nivel + 1);
  return (
    <VentanaQuiz key={abierta.id} quiz={abierta} esUltimo={!siguiente} alTerminar={(aciertos) => terminarQuiz(abierta.id, aciertos)}
      alSeguir={() => (siguiente ? alIr({ tipo: 'mision', mision: siguiente }) : cerrar())} alCerrar={cerrar} />
  );
}
