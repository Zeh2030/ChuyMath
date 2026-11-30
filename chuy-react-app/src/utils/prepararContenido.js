// Cómo queda cada documento de contenido en Firestore. La usan /admin/migracion y
// scripts/publicar-contenido: si cambia aquí, cambia en los dos.

export const COLECCIONES_CONTENIDO = [
  'aventuras', 'simulacros', 'ingles', 'piano', 'ciencias', 'dibujo', 'geografia', 'letras', 'peques',
];

// Campos opcionales del simulacro que se conservan al subirlo.
const CAMPOS_SIMULACRO = ['grado', 'tiempo_minutos', 'puntos_por_acierto'];

// Cuándo se subió por primera vez. Vive solo en Firestore (no en el JSON del repo): se pone
// al crear el documento y se conserva al reemplazarlo. `anterior` es lo que hay en Firestore,
// o null si es nuevo. Lo publicado antes del 2026-11-29 no lo tiene.
export const conPublicado = (documento, anterior) => {
  const ahora = new Date();
  const hoy = [ahora.getFullYear(), ahora.getMonth() + 1, ahora.getDate()]
    .map((n) => String(n).padStart(2, '0')).join('-');
  const publicado = anterior ? anterior.publicado : hoy;
  return publicado ? { ...documento, publicado } : documento;
};

// Los simulacros se aplanan a una lista de problemas.
const prepararSimulacro = (datos) => {
  let problemas = datos.problemas || [];

  if (datos.misiones && datos.misiones.length > 0) {
    // Misiones con ejercicios: cada ejercicio es un problema independiente.
    problemas = datos.misiones.flatMap((mision) => {
      if (mision.ejercicios && mision.ejercicios.length > 0) {
        return mision.ejercicios.map((ejercicio, idx) => ({
          id: `${mision.id}-ejercicio-${idx}`,
          tipo: mision.tipo,
          titulo: mision.titulo,
          ...ejercicio,
        }));
      }
      return [{ id: mision.id, tipo: mision.tipo, ...mision }];
    });
  } else if (datos.ejercicios) {
    problemas = datos.ejercicios.map((ejercicio, idx) => ({
      id: `problema-${idx}`,
      tipo: 'ejercicio',
      ...ejercicio,
    }));
  }

  // Sin spread de `datos`: no debe sobreescribir `problemas`. Los datos del examen
  // (grado, tiempo, puntos) sí viajan: los usan Mi Bóveda, Simulacro y la impresión.
  const extras = Object.fromEntries(
    CAMPOS_SIMULACRO.filter((k) => datos[k] !== undefined).map((k) => [k, datos[k]]),
  );
  return { id: datos.id, titulo: datos.titulo, descripcion: datos.descripcion || '', ...extras, problemas };
};

export const prepararDocumento = (coleccion, datos) => {
  if (!COLECCIONES_CONTENIDO.includes(coleccion)) throw new Error(`Colección desconocida: ${coleccion}`);
  if (coleccion === 'simulacros') return prepararSimulacro(datos);
  // Peques son tarjetas planas, sin misiones.
  if (coleccion === 'peques') return { ...datos, materia: 'peques' };

  const documento = { titulo: datos.titulo, misiones: datos.misiones || [], ...datos };
  // Matemáticas es la materia implícita; las demás siempre llevan su campo.
  return coleccion === 'aventuras' ? documento : { ...documento, materia: coleccion };
};
