import { Navigate, Route, Routes, useParams } from 'react-router';
import { CURSO, MISIONES, MODO_LIBRE } from '../modules/missions';
import { AvisoInsignias, useProgreso } from '../modules/progress';
import { Juego } from './Juego';
import { rutaDe } from './rutas';

export type ControlProgreso = ReturnType<typeof useProgreso>;

export function App() {
  const control = useProgreso();
  return (
    <>
      <Routes>
        <Route path="/mision/:id" element={<PaginaMision control={control} />} />
        <Route path="/libre" element={<Juego key="libre" mision={MODO_LIBRE} control={control} />} />
        <Route path="*" element={<Navigate to={rutaDe(control.progreso.actual || MISIONES[0].id)} replace />} />
      </Routes>
      {/* key: lo que llega al entrar en una cuenta no se anuncia como nuevo */}
      <AvisoInsignias key={control.cargas} progreso={control.progreso} curso={CURSO} />
    </>
  );
}

function PaginaMision({ control }: { control: ControlProgreso }) {
  const { id } = useParams();
  const indice = MISIONES.findIndex((m) => m.id === id);
  const abierta = indice === 0 || (indice > 0 && MISIONES[indice - 1].id in control.progreso.completadas);
  if (!abierta) return <Navigate to={rutaDe(MISIONES[0].id)} replace />;
  // key: al cambiar de misión, el juego empieza de cero
  return <Juego key={id} mision={MISIONES[indice]} control={control} />;
}
