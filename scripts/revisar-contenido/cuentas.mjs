/**
 * Revisa las claves que se pueden CALCULAR, y mañas que regalan la respuesta.
 * Complementa a los validadores de materia (formato y calificación); no los repite.
 *
 * Uso: node scripts/revisar-contenido/cuentas.mjs <archivo|carpeta> …
 * Sale con 1 si hay errores. Los avisos hay que mirarlos, pero pueden estar bien.
 */
import { aMano, calcular, misiones, preguntasDe } from './piezas.mjs'

const errores = []
const avisos = []
const sinExtractor = new Map()
const porMano = new Map()
let revisadas = 0

const sin = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
const mcd = (a, b) => (b ? mcd(b, a % b) : Math.abs(a))

/**
 * Todas las asignaciones de dígitos (distintos, sin cero a la izquierda) que cumplen la
 * cuenta y lo que el enunciado ya dice («Si A=5…», «⭐ vale 2»).
 */
function soluciones({ linea1, linea2, resultado }, enunciado = '', tope = 5) {
  const limpia = l => Array.from(l.replace(/^\s*[+-]/, '')).filter(c => !/\s/.test(c))
  const filas = [limpia(linea1), limpia(linea2), limpia(resultado)]
  const figuras = [...new Set(filas.flat().filter(c => !/[0-9]/.test(c)))]
  const dadas = {}
  for (const f of figuras) {
    const dicho = new RegExp(`${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*(?:=|vale)\\s*(\\d)`, 'u').exec(enunciado)
    if (dicho) dadas[f] = Number(dicho[1])
  }
  const resta = linea2.trim().startsWith('-')
  const halladas = []
  const probar = (i, valores, usados) => {
    if (halladas.length >= tope) return
    if (i === figuras.length) {
      if (filas.some(f => f.length > 1 && (valores[f[0]] ?? f[0]) == 0)) return
      const [a, b, total] = filas.map(f => Number(f.map(c => valores[c] ?? c).join('')))
      if ((resta ? a - b : a + b) === total) halladas.push({ ...valores })
      return
    }
    for (let d = 0; d <= 9; d++) {
      if (figuras[i] in dadas && d !== dadas[figuras[i]]) continue
      if (!usados.has(d)) probar(i + 1, { ...valores, [figuras[i]]: d }, new Set(usados).add(d))
    }
  }
  probar(0, {}, new Set())
  return halladas
}

const SOLFEO = { c: 'do', d: 're', e: 'mi', f: 'fa', g: 'sol', a: 'la', b: 'si' }
const ALTERACION = { '^': '♯', _: '♭', '=': '', '': '' }
const ARMADURA = { C: {}, G: { f: '♯' }, D: { f: '♯', c: '♯' }, F: { b: '♭' }, Bb: { b: '♭', e: '♭' } }

/** La respuesta está entre las opciones, una sola vez. */
function unaSola(opciones, respuesta, donde, malo) {
  revisadas++
  if (opciones.filter(o => o === respuesta).length !== 1) malo(`${donde}: «${respuesta}» debe estar una vez entre [${opciones}]`)
}

const REGLAS = {
  operaciones(m, malo) {
    for (const [i, e] of (m.ejercicios || [m]).entries()) {
      const r = calcular(e.pregunta)
      if (r === null) continue // problema con texto: va a la hoja ciega
      revisadas++
      if (Math.abs(r - Number(e.respuesta)) > 1e-9) malo(`ejercicio ${i + 1}: ${e.pregunta} = ${r}, la clave dice ${e.respuesta}`)
    }
  },
  criptoaritmetica(m, malo, ojo) {
    for (const [i, e] of (m.ejercicios || [m]).entries()) {
      revisadas++
      if (!e.operacion?.linea1) continue // el formato lo revisa el validador
      const halladas = soluciones(e.operacion, [m.instruccion, m.pregunta, e.pregunta].filter(Boolean).join(' '))
      const texto = s => Object.entries(s).map(([f, v]) => `${f}=${v}`).join(' ')
      if (!halladas.length) malo(`ejercicio ${i + 1}: la cuenta no tiene solución con dígitos distintos`)
      else if (halladas.length > 1) ojo(`ejercicio ${i + 1}: hay ${halladas.length >= 5 ? '5 o más' : halladas.length} soluciones y la app solo acepta la suya (otras: ${halladas.slice(0, 3).map(texto).join(' · ')})`)
    }
  },
  'area-constructor'(m, malo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      if (r.filas * r.columnas !== r.target) malo(`reto ${i + 1}: ${r.filas}×${r.columnas} no es ${r.target}`)
      if (r.esSquare !== undefined && r.esSquare !== (r.filas === r.columnas)) malo(`reto ${i + 1}: esSquare=${r.esSquare} con ${r.filas}×${r.columnas}`)
    }
  },
  'numberblocks-constructor'(m, malo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      const cabe = n => Number.isInteger(n) && n >= 1 && n <= 15
      const posible = r.tipo === 'divide' ? cabe(r.target / r.dado) && cabe(r.dado)
        : Array.from({ length: 15 }, (_, k) => k + 1).some(a => cabe(r.target / a))
      if (!posible) malo(`reto ${i + 1}: ${r.target} no se arma con bloques del 1 al 15`)
    }
  },
  'angulo-explorer'(m, malo, ojo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      if (r.tipo === 'identificar') {
        const nombre = r.angulo < 90 ? 'agudo' : r.angulo === 90 ? 'recto' : r.angulo < 180 ? 'obtuso' : r.angulo === 180 ? 'llano' : null
        if (nombre && sin(r.respuesta) !== nombre) malo(`reto ${i + 1}: ${r.angulo}° es ${nombre}, la clave dice ${r.respuesta}`)
        if (!nombre) ojo(`reto ${i + 1}: ${r.angulo}° (${r.respuesta}), revisarlo a mano`)
      } else if (r.angulos) {
        const falta = 180 - r.angulos.reduce((a, b) => a + (b || 0), 0)
        if (r.angulos.filter(a => a === null).length !== 1 || falta <= 0) malo(`reto ${i + 1}: ángulos [${r.angulos}] no forman un triángulo con un faltante`)
        else if (r.respuesta !== undefined && Number(r.respuesta) !== falta) malo(`reto ${i + 1}: falta ${falta}°, la clave dice ${r.respuesta}`)
      } else ojo(`reto ${i + 1}: tipo «${r.tipo}» sin regla`)
    }
  },
  'fraccion-explorer'(m, malo, ojo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      if (!(r.coloreadas >= 0 && r.coloreadas <= r.partes)) malo(`reto ${i + 1}: ${r.coloreadas} de ${r.partes} partes`)
      if (/\b(roj[oa]s?|azul(es)?|verdes?|amarill[oa]s?|naranjas?|morad[oa]s?|rosas?)\b/i.test(r.historia || '')) {
        ojo(`reto ${i + 1}: la historia nombra un color, que puede no ser el de la figura`)
      }
    }
  },
  'fraccion-operaciones'(m, malo) {
    const valida = f => Array.isArray(f) && f.length === 2 && f[1] !== 0
    for (const [i, r] of m.retos.entries()) {
      if (r.tipo === 'verbal') continue // va a la hoja ciega
      revisadas++
      if (!valida(r.fraccion1) || !valida(r.fraccion2) || !valida(r.resultado)) { malo(`reto ${i + 1}: fracciones incompletas`); continue }
      const [[a, b], [c, d]] = [r.fraccion1, r.fraccion2]
      const cuenta = { sumar: [a * d + c * b, b * d], restar: [a * d - c * b, b * d], multiplicar: [a * c, b * d], dividir: [a * d, b * c] }[r.tipo]
      if (!cuenta) { malo(`reto ${i + 1}: tipo «${r.tipo}» sin regla`); continue }
      const [x, y] = r.resultado
      if (cuenta[0] * y !== x * cuenta[1]) {
        const g = mcd(...cuenta) || 1
        malo(`reto ${i + 1}: ${a}/${b} ${r.tipo} ${c}/${d} = ${cuenta[0] / g}/${cuenta[1] / g}, la clave dice ${x}/${y}`)
      }
    }
  },
  kakooma(m, malo) {
    revisadas++
    const objetivo = m.objetivo || 8
    if (!m.numeros.some((a, i) => m.numeros.slice(i + 1).some(b => a + b === objetivo))) malo(`ningún par de [${m.numeros}] suma ${objetivo}`)
  },
  'identifica-nota'(m, malo, ojo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      const abc = /^([\^_=]?)([a-gA-G])[,']*$/.exec(r.nota_abc)
      const armadura = ARMADURA[m.tonalidad || 'C']
      if (!abc || !armadura) { ojo(`reto ${i + 1}: «${r.nota_abc}» en ${m.tonalidad} sin regla`); continue }
      const [, signo, letra] = abc
      const nota = SOLFEO[letra.toLowerCase()] + (signo ? ALTERACION[signo] : armadura[letra.toLowerCase()] || '')
      const dicha = sin(r.respuesta).replace(/ (alto|bajo|grave|agudo)$/, '')
      if (dicha !== nota) malo(`reto ${i + 1}: «${r.nota_abc}» es ${nota}, la clave dice ${r.respuesta}`)
      if (r.opciones && !r.opciones.includes(r.respuesta)) malo(`reto ${i + 1}: la respuesta no está entre las opciones`)
    }
  },
  'word-scramble'(m, malo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      const letras = s => [...String(s).toLowerCase().replace(/\s/g, '')].sort().join('')
      if (r.letras_desordenadas && letras(r.letras_desordenadas) !== letras(r.respuesta)) {
        malo(`reto ${i + 1}: «${r.letras_desordenadas}» no tiene las letras de «${r.respuesta}»`)
      }
    }
  },
  'arma-la-palabra'(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) { // sin retos: usa el nombre del perfil
      revisadas++
      if (r.piezas && sin(r.piezas.join('')) !== sin(r.palabra)) malo(`reto ${i + 1}: «${r.piezas.join('-')}» no arma «${r.palabra}»`)
    }
  },
  // Peques: una misión sin `retos` juega con los que trae el componente.
  'cual-es-diferente'(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) {
      revisadas++
      if (r.iguales === r.diferente) malo(`reto ${i + 1}: la «diferente» es igual a las demás`)
    }
  },
  'relaciona-sombras'(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) unaSola(r.opciones, r.objeto, `reto ${i + 1}`, malo)
  },
  formas(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) unaSola(r.opciones, r.respuesta, `reto ${i + 1}`, malo)
  },
  contar(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) unaSola(r.opciones, r.cantidad, `reto ${i + 1}`, malo)
  },
  'que-sigue'(m, malo, ojo) {
    for (const [i, r] of (m.retos || []).entries()) {
      unaSola(r.opciones, r.respuesta, `reto ${i + 1}`, malo)
      const s = r.secuencia
      const periodo = s.findIndex((_, p) => p > 0 && s.every((x, j) => j < p || x === s[j - p]))
      if (periodo < 0) ojo(`reto ${i + 1}: ${s.join('')} no se repite; revisar a mano`)
      else if (s[s.length - periodo] !== r.respuesta) malo(`reto ${i + 1}: en ${s.join('')} sigue ${s[s.length - periodo]}, la clave dice ${r.respuesta}`)
    }
  },
  tamanos(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) {
      revisadas++
      const meta = (r.pregunta === 'grande' ? Math.max : Math.min)(...r.tamanos)
      if (r.tamanos[r.pos] !== meta || r.tamanos.filter(t => t === meta).length !== 1) malo(`reto ${i + 1}: en [${r.tamanos}] la más ${r.pregunta} no es la posición ${r.pos}`)
    }
  },
  'mas-menos'(m, malo) {
    for (const [i, r] of (m.retos || []).entries()) {
      revisadas++
      if (r.izq === r.der) malo(`reto ${i + 1}: los dos lados tienen ${r.izq}`)
    }
  },
  'letra-quiz'(m, malo, ojo) {
    for (const [i, r] of m.retos.entries()) {
      revisadas++
      const valores = (r.opciones || []).map(o => String(o.letra ?? o.valor ?? o))
      if (valores.length && !valores.includes(String(r.respuesta))) malo(`reto ${i + 1}: «${r.respuesta}» no está entre las opciones`)
      if (m.modo === 'primera-letra' && !sin(r.palabra).startsWith(sin(r.respuesta))) malo(`reto ${i + 1}: «${r.palabra}» no empieza con ${r.respuesta}`)
      else if (m.modo === 'cuenta-silabas' && r.silabeo && r.silabeo.split('-').length !== Number(r.respuesta)) malo(`reto ${i + 1}: «${r.silabeo}» no tiene ${r.respuesta} sílabas`)
      else if (m.modo === 'mayus-minus' && sin(r.letra) !== sin(r.respuesta)) ojo(`reto ${i + 1}: letra ${r.letra} con respuesta ${r.respuesta}`)
    }
  },
}

/** Por documento: posición de la correcta en las preguntas cuyo orden no se revuelve. */
const posiciones = new Map()

for (const pieza of misiones(process.argv.slice(2))) {
  const { m, tipo, donde, archivo } = pieza
  const malo = msg => errores.push(`${donde}: ${msg}`)
  const ojo = msg => avisos.push(`${donde}: ${msg}`)
  try {
    REGLAS[tipo]?.(m, malo, ojo)
    const preguntas = preguntasDe(m, tipo)
    if (aMano(tipo)) porMano.set(tipo, (porMano.get(tipo) || 0) + 1)
    if (preguntas === null) sinExtractor.set(tipo, (sinExtractor.get(tipo) || 0) + 1)
    for (const [i, p] of (preguntas || []).entries()) {
      const n = preguntas.length > 1 ? ` (pregunta ${i + 1})` : ''
      if (p.clave === null || p.clave === -1 || p.clave === undefined) {
        malo(`la clave no señala exactamente una opción${n}`)
        continue
      }
      if (!p.revueltas && (p.responde === 'indice' || p.responde === 'bool')) {
        const grupo = `${archivo}|${p.responde}`
        if (!posiciones.has(grupo)) posiciones.set(grupo, [])
        posiciones.get(grupo).push(p.clave)
      }
    }
  } catch (e) {
    malo(`no se pudo revisar (${e.message})`)
  }
}

for (const [grupo, claves] of posiciones) {
  const [archivo, responde] = grupo.split('|')
  if (claves.length >= 4 && new Set(claves).size === 1) {
    const cual = responde === 'bool' ? (claves[0] ? '«verdadero»' : '«falso»') : `la opción ${claves[0] + 1}`
    avisos.push(`${archivo}: las ${claves.length} respuestas son siempre ${cual} y el juego no las revuelve`)
  }
}

const lista = mapa => [...mapa].map(([t, n]) => `${t} (${n})`).join(', ')
console.log(`${revisadas} claves calculadas`)
if (porMano.size) console.log(`Fuera de alcance: ${lista(porMano)}`)
if (sinExtractor.size) console.log(`⚠ SIN EXTRACTOR, nadie las revisa: ${lista(sinExtractor)}`)
if (avisos.length) console.log(`\n⚠ ${avisos.length} avisos:\n  ${avisos.join('\n  ')}`)
if (errores.length) console.log(`\n✗ ${errores.length} errores:\n  ${errores.join('\n  ')}`)
else console.log('\n✓ sin errores de cálculo')
process.exitCode = errores.length ? 1 : 0
