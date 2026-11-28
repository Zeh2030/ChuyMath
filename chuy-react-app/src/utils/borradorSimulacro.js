// Respuestas de un simulacro sin calificar, guardadas en este dispositivo.
// La fecha (para la franja "Continuar") va en clave aparte, así los borradores
// que ya existían conservan su formato.
const clave = (perfilId, id) => `chuymath_simulacro_${perfilId}_${id}`;
const claveFecha = (perfilId, id) => `chuymath_simulacro_fecha_${perfilId}_${id}`;
// Hora en que empezó el examen con cronómetro: una recarga no reinicia el tiempo.
const claveInicio = (perfilId, id) => `chuymath_simulacro_inicio_${perfilId}_${id}`;

export const leerInicio = (perfilId, id) => {
  try { return Number(localStorage.getItem(claveInicio(perfilId, id))) || 0; } catch { return 0; }
};

export const guardarInicio = (perfilId, id, inicio) => {
  try { localStorage.setItem(claveInicio(perfilId, id), String(inicio)); } catch { /* sin cronómetro guardado */ }
};

export const leerBorrador = (perfilId, id) => {
  try { return JSON.parse(localStorage.getItem(clave(perfilId, id))); } catch { return null; }
};

export const fechaBorrador = (perfilId, id) => {
  try { return Number(localStorage.getItem(claveFecha(perfilId, id))) || 0; } catch { return 0; }
};

export const guardarBorrador = (perfilId, id, respuestas) => {
  try {
    localStorage.setItem(clave(perfilId, id), JSON.stringify(respuestas));
    localStorage.setItem(claveFecha(perfilId, id), String(Date.now()));
  } catch { /* sin borrador */ }
};

export const borrarBorrador = (perfilId, id) => {
  try {
    localStorage.removeItem(clave(perfilId, id));
    localStorage.removeItem(claveFecha(perfilId, id));
    localStorage.removeItem(claveInicio(perfilId, id));
  } catch { /* sin borrador */ }
};
