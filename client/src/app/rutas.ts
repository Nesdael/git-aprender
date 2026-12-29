import { MODO_LIBRE } from '../modules/missions';

export const rutaDe = (mision: string) => (mision === MODO_LIBRE.id ? '/libre' : `/mision/${mision}`);
