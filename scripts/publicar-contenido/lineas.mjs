// Diferencia por líneas (la de `diff`, sin contexto), para comparar reglas.

/** Sin CR ni espacios al final: un cambio de finales de línea no es un cambio de reglas. */
export const normalizar = texto => texto.replace(/\r/g, '').split('\n').map(l => l.trimEnd()).join('\n').trim()

/** Líneas `- vieja` / `+ nueva`, con su número. Vacío si son iguales. */
export function diferenciaDeLineas(vieja, nueva) {
  const a = vieja.split('\n'), b = nueva.split('\n')
  // Subsecuencia común más larga.
  const t = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1])
    }
  }
  const salida = []
  let i = 0, j = 0
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) { i++; j++ }
    else if (j >= b.length || (i < a.length && t[i + 1][j] >= t[i][j + 1])) salida.push(`- ${i + 1}: ${a[i++]}`)
    else salida.push(`+ ${j + 1}: ${b[j++]}`)
  }
  return salida
}
