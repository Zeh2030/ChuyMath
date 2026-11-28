// Formatos de tiempo del cronómetro de simulacros.

// "2:05:09" / "45:03"
export const formatoTiempo = (segundos) => {
  const s = Math.max(0, Math.floor(segundos));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
};

// "1 h 05 min" / "42 min" para el resultado y la hoja impresa
export const formatoDuracion = (segundos) => {
  const min = Math.round(segundos / 60);
  const h = Math.floor(min / 60);
  return h > 0 ? `${h} h ${String(min % 60).padStart(2, '0')} min` : `${min} min`;
};
