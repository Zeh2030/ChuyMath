// Avance de un niño en un contenido. Lo usan la tarjeta de la Bóveda y su filtro
// Pendientes / Completados: con una sola regla no se contradicen.

const APROBADO = 70; // % con el que un simulacro cuenta como completado

const aMillis = (fecha) => fecha?.toMillis?.() ?? 0;
const masReciente = (lista) => Math.max(0, ...lista.map(x => aMillis(x.fecha))) || null;

/**
 * `item` trae `coleccion`. Devuelve null si nunca lo ha tocado; si no:
 * - completado: true / false
 * - ultimaVez: milisegundos de la última vez que lo terminó (o calificó), o null
 * - mejor (simulacros): su mejor resultado · status, vecesCompletado (aventuras)
 */
export const progresoDe = (item, profile) => {
  if (!profile) return null;

  // Por colección y no por tipo: hay un simulacro con otro tipo (2025-09-30)
  if (item.coleccion === 'simulacros') {
    const resultados = (profile.simulacros || []).filter(s => s.simulacroId === item.id);
    if (!resultados.length) return null;
    const mejor = resultados.reduce((a, b) => (a.porcentaje > b.porcentaje ? a : b));
    return { mejor, completado: mejor.porcentaje >= APROBADO, ultimaVez: masReciente(resultados) };
  }

  const progreso = profile.aventurasProgreso?.[item.id];
  const terminadas = (profile.misionesCompletadas || []).filter(m => m.aventuraId === item.id);
  if (!progreso && !terminadas.length) return null;

  // `misionesCompletadas` es anterior a `aventurasProgreso`: lo terminado entonces cuenta,
  // aunque al reabrirlo haya quedado «iniciado». En piano el estado lo marca el alumno y manda.
  const status = terminadas.length && (!progreso || (progreso.status === 'iniciado' && item.materia !== 'piano'))
    ? 'completado'
    : progreso.status;
  return {
    status,
    completado: status === 'completado',
    vecesCompletado: progreso?.vecesCompletado || 0,
    ultimaVez: masReciente(terminadas),
  };
};

export const AVANCES = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'pendientes', etiqueta: '⏳ Pendientes' },
  { id: 'completados', etiqueta: '✅ Completados' },
];

/** ¿El item entra en ese filtro de avance? */
export const cumpleAvance = (item, profile, avance) => {
  if (avance === 'todos') return true;
  const completado = Boolean(progresoDe(item, profile)?.completado);
  return avance === 'completados' ? completado : !completado;
};
