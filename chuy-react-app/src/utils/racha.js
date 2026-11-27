// `profile.racha` solo se recalcula al completar algo, así que tras unos días sin
// entrar sigue guardando la anterior. Está vigente si la última visita fue hoy o ayer.
export const rachaVigente = (profile, ahora = new Date()) => {
  const ultima = profile?.ultimaVisita;
  if (!ultima) return 0;
  const fecha = ultima.toDate ? ultima.toDate() : new Date(ultima);
  const inicioDelDia = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dias = Math.round((inicioDelDia(ahora) - inicioDelDia(fecha)) / 86400000);
  return dias <= 1 ? profile.racha || 0 : 0;
};
