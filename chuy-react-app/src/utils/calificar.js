// Calificación de simulacros: una sola fuente de verdad para la tarjeta de cada
// problema (✅/❌) y para el puntaje total. Funciones puras, sin React, para que
// _contenido/_valida.mjs pruebe exactamente la misma lógica que corre en la app.

// `??` y no `||`: con `||` una respuesta 0 (la primera opción) se volvía ''.
export const respuestaCorrectaOM = (mision) =>
  mision.respuesta ?? mision.respuesta_final ?? '';

// La respuesta de un JSON puede ser el índice de la opción (0, "2") o su valor.
export const esIndice = (respuesta) =>
  typeof respuesta === 'number' ||
  (typeof respuesta === 'string' && /^\d+$/.test(respuesta));

export const valorDeOpcion = (opcion) =>
  (typeof opcion === 'object' && opcion !== null && opcion.valor !== undefined)
    ? opcion.valor
    : opcion;

// ¿La respuesta de ESTA pregunta es un índice? Un número siempre lo es. Un texto
// de dígitos también, salvo que coincida con el `valor` de una opción: con
// opciones { texto: "B) 102 pisos", valor: "102" } y respuesta "102", el 102 es
// el valor, no la opción 103 (que no existe y dejaba la pregunta sin respuesta).
export const respuestaEsIndice = (mision) => {
  const r = respuestaCorrectaOM(mision);
  if (typeof r === 'number') return true;
  if (!esIndice(r)) return false;
  const opciones = mision.opciones || mision.opciones_finales || [];
  return !opciones.some(o =>
    typeof o === 'object' && o !== null && o.valor !== undefined && String(o.valor) === r);
};

// Lo que OpcionMultiple guarda al tocar la opción `indice`: el índice como texto
// si la respuesta es un índice, o el valor de la opción si no.
export const seleccionOM = (mision, opcion, indice) =>
  respuestaEsIndice(mision) ? String(indice) : valorDeOpcion(opcion);

// Índice contra índice o valor contra valor; nunca cruzados. Cruzarlos hacía que,
// con opciones ["1","2","3","4"] y respuesta 1 (= "2"), elegir el índice 2 ("3")
// contara como acierto.
export const opcionMultipleCorrecta = (mision, seleccion) => {
  if (seleccion === null || seleccion === undefined) return false;
  return String(seleccion) === String(respuestaCorrectaOM(mision));
};

// Tipos que esRespuestaCorrecta sabe calificar; cualquier otro vale siempre 0.
export const TIPOS_CALIFICABLES = [
  'opcion-multiple', 'navegacion-mapa', 'tabla-doble-entrada', 'operaciones',
  'balanza-logica', 'desarrollo-cubos', 'palabra-del-dia', 'conteo-figuras',
  'secuencia', 'criptoaritmetica',
];

// El componente Criptoaritmetica define la solución como lista [{ figura, valor }]
// y guarda la respuesta del niño como { figura: valor }. Antes se leía como objeto
// y la lista daba claves "0","1"...: nunca había acierto.
export const solucionCripto = (problema) => {
  const s = problema.solucion || {};
  return Array.isArray(s)
    ? Object.fromEntries(s.map(({ figura, valor }) => [figura, valor]))
    : s;
};

// Respuesta escrita por el niño: sin espacios, sin signo de pesos y sin comas de miles
// («$1,100 » = «1100»). El concurso pide solo el número; que el formato no le quite el punto.
export const normalizarAbierta = (v) => {
  let s = String(v ?? '').trim().toUpperCase().replace(/\s+/g, '').replace(/^\$/, '');
  if (/^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, '');
  return s;
};

const textoIgual = (a, b) => normalizarAbierta(a) === normalizarAbierta(b);

export const esRespuestaCorrecta = (problema, respuestaUsuario) => {
  switch (problema.tipo) {
    case 'opcion-multiple':
      return opcionMultipleCorrecta(problema, respuestaUsuario);

    case 'navegacion-mapa':
      return respuestaUsuario === problema.configuracion_mapa.respuesta_correcta;

    case 'tabla-doble-entrada':
      return respuestaUsuario === problema.respuesta_final;

    case 'operaciones':
    case 'balanza-logica':
    case 'desarrollo-cubos':
    case 'palabra-del-dia':
    case 'conteo-figuras':
    case 'secuencia':
      return textoIgual(respuestaUsuario, problema.respuesta ?? problema.palabra);

    case 'criptoaritmetica': {
      const usuario = respuestaUsuario || {};
      const solucion = solucionCripto(problema);
      if (Object.keys(usuario).length === 0) return false;
      return Object.keys(solucion).every(letra =>
        String(usuario[letra]) === String(solucion[letra])
      );
    }

    default:
      return false;
  }
};
