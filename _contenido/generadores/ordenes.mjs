// Fuerza bruta para problemas de ordenar: se prueban todos los acomodos.
export const permutar = (a) => a.length < 2 ? [a] : a.flatMap((x, i) =>
  permutar([...a.slice(0, i), ...a.slice(i + 1)]).map(r => [x, ...r]));

// Todos los acomodos { nombre: lugar } que cumplen las pistas.
export const ordenes = (nombres, cumple) => permutar(nombres.map((_, i) => i + 1))
  .map(r => Object.fromEntries(nombres.map((n, i) => [n, r[i]]))).filter(cumple);

// El valor que sale en TODAS las soluciones; truena si no hay o si hay más de uno.
export const unica = (soluciones, valor) => {
  const r = [...new Set(soluciones.map(valor))];
  if (r.length !== 1) throw new Error(`CLAVE MAL: ${r.length} respuestas posibles (${r.join(', ')})`);
  return r[0];
};
