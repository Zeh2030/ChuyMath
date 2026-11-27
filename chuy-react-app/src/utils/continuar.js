import { leerBorrador, fechaBorrador } from './borradorSimulacro';

// Aventuras (y piezas): quedaron a medias según el perfil. Los avances anteriores
// a que se guardara `fecha` no se proponen.
const pendienteAventura = (item, profile) => {
  const progreso = profile?.aventurasProgreso?.[item.id];
  if (!progreso?.fecha || !['iniciado', 'casi'].includes(progreso.status)) return null;
  let estado = 'A medias';
  if (progreso.status === 'casi') estado = 'Casi la tengo';
  else if (item.tipo === 'piano-prompter') estado = 'Practicando';
  return { item, estado, fecha: progreso.fecha.toMillis(), ruta: `/aventura/${item.id}` };
};

// Simulacros: tienen al menos una respuesta guardada sin calificar.
const pendienteSimulacro = (item, perfilId) => {
  const fecha = fechaBorrador(perfilId, item.id);
  if (!fecha) return null;
  const respuestas = leerBorrador(perfilId, item.id) || {};
  const preguntas = item.problemas || item.misiones || [];
  const respondidas = preguntas.filter(p => (respuestas[p.id] ?? null) !== null).length;
  if (!respondidas) return null;
  return {
    item,
    fecha,
    estado: `${respondidas} de ${preguntas.length} respondidas`,
    ruta: `/simulacro/${item.id}`,
  };
};

/**
 * Lo último que se dejó a medias entre `items` (ya filtrados por materia y pista).
 * Cada item trae `coleccion`. Devuelve null si no hay nada pendiente.
 */
export const buscarPendiente = (items, profile, perfilId) => items.reduce((mejor, item) => {
  const pendiente = item.coleccion === 'simulacros'
    ? pendienteSimulacro(item, perfilId)
    : pendienteAventura(item, profile);
  return pendiente && (!mejor || pendiente.fecha > mejor.fecha) ? pendiente : mejor;
}, null);
