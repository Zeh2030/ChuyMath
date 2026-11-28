// En matemáticas la fecha con que empieza el id no dice cuándo se publicó: es el
// lugar en el temario. Lo que comparte fecha se desempata por dificultad.
const DIFICULTAD = {
  explorador: 1, basico: 1,
  aventurero: 2, intermedio: 2,
  avanzado: 3,
  retador: 4,
  maestro: 5,
};
const SIN_NIVEL = 3;

// Fecha con que empieza un id (`2026-08-04`, `2025-12-07_nb-…`), o null.
// Se arma en hora local: `new Date('2026-08-04')` es medianoche UTC y en México
// sale como 3 de agosto.
export const fechaDeId = (id) => {
  const partes = /^(\d{4})-(\d{2})-(\d{2})/.exec(id);
  if (!partes) return null;
  const [, anio, mes, dia] = partes.map(Number);
  return new Date(anio, mes - 1, dia);
};

export const deFacilADificil = (a, b) =>
  a.id.slice(0, 10).localeCompare(b.id.slice(0, 10))
  || (DIFICULTAD[a.nivel] ?? SIN_NIVEL) - (DIFICULTAD[b.nivel] ?? SIN_NIVEL)
  || a.id.localeCompare(b.id);
