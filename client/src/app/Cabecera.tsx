import { Award, BookOpen, FlaskConical, Map, TriangleAlert, Trophy } from 'lucide-react';
import { CURSO } from '../modules/missions';
import { Avance, type Progreso } from '../modules/progress';
import type { Abierta } from './Ventanas';
import './cabecera.css';

interface Props {
  progreso: Progreso;
  alAbrir: (ventana: Abierta) => void;
  alModoLibre: () => void;
}

export function Cabecera({ progreso, alAbrir, alModoLibre }: Props) {
  const errores = progreso.fallos.length;
  return (
    <header className="cabecera">
      <h1><img src="/icono.svg" alt="" width="28" height="28" />Metro Git</h1>
      <Avance progreso={progreso} curso={CURSO} />
      <nav className="menu" aria-label="Menú">
        <button type="button" className="abrir-mapa" onClick={() => alAbrir('misiones')}><Map size={17} aria-hidden="true" />Misiones</button>
        <button type="button" onClick={alModoLibre}><FlaskConical size={17} aria-hidden="true" />Modo libre</button>
        <button type="button" onClick={() => alAbrir('chuleta')}><BookOpen size={17} aria-hidden="true" />Chuleta</button>
        <button type="button" onClick={() => alAbrir('insignias')}><Award size={17} aria-hidden="true" />Insignias</button>
        <button type="button" onClick={() => alAbrir('ranking')}><Trophy size={17} aria-hidden="true" />Ranking</button>
        <button type="button" onClick={() => alAbrir('errores')}>
          <TriangleAlert size={17} aria-hidden="true" />Errores {errores > 0 && <span className="contador">{errores}</span>}
        </button>
      </nav>
    </header>
  );
}
