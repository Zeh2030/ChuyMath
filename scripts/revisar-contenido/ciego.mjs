/**
 * Revisión a ciegas. Ver la skill `revisar-contenido`.
 *
 *   node scripts/revisar-contenido/ciego.mjs preparar <salida> <archivo|carpeta> … [--lote=70]
 *       <salida>/ciego/  hojas sin respuestas, figuras y frases por verificar (para los agentes)
 *       <salida>/clave/  las respuestas (los agentes NO la reciben)
 *
 *   node scripts/revisar-contenido/ciego.mjs comparar <salida>
 *       junta ciego/respuestas-*.json con la clave; sale con 1 si algo no coincide
 *
 *   node scripts/revisar-contenido/ciego.mjs ver <salida> P012 P045 …
 *       las figuras de esas preguntas en una sola imagen (<salida>/lamina.png)
 *
 * Los dibujos se pasan a PNG con nombre neutro: el SVG y la dirección de una imagen
 * suelen delatar la respuesta (flagcdn.com/…/ca.png es Canadá).
 */
import fs from 'node:fs'
import path from 'node:path'
import { playwright } from '../qa-pantalla/lib.mjs'
import { REPO, datosDe, misiones, preguntasDe } from './piezas.mjs'

const [orden, salida, ...resto] = process.argv.slice(2)
const lote = Number(resto.find(a => a.startsWith('--lote='))?.slice(7) || 70)
const rutas = resto.filter(a => !a.startsWith('--'))
if (!['preparar', 'comparar', 'ver'].includes(orden) || !salida || (orden !== 'comparar' && !rutas.length)) {
  console.error('Uso: ciego.mjs preparar <salida> <archivo|carpeta> … [--lote=70]\n     ciego.mjs comparar <salida>\n     ciego.mjs ver <salida> P012 …')
  process.exit(2)
}
const dirCiego = path.resolve(salida, 'ciego')
const dirClave = path.resolve(salida, 'clave')
const url = p => p.replaceAll('\\', '/')

const COMO = {
  indice: 'el número de la opción',
  texto: 'la respuesta corta (solo el número, la palabra o el nombre)',
  bool: 'true (verdadero / correcta) o false',
  orden: 'la oración armada, en una sola cadena',
  pares: 'lista con el número de la columna 2 que le toca a cada elemento de la columna 1, en orden; p. ej. [3,1,2]',
}

async function dibujar(figuras) {
  const navegador = await playwright().chromium.launch({ channel: 'chrome', headless: true })
  const page = await navegador.newPage({ viewport: { width: 800, height: 800 } })
  const fallidas = new Set()
  try {
    for (const { archivo, figura } of figuras) {
      let cuerpo = figura.svg
      if (!cuerpo) {
        let src = figura.url
        if (src.startsWith('/')) {
          const local = path.join(REPO, 'chuy-react-app/public', decodeURIComponent(src))
          const mime = src.endsWith('.svg') ? 'image/svg+xml' : `image/${path.extname(src).slice(1)}`
          src = fs.existsSync(local) ? `data:${mime};base64,${fs.readFileSync(local).toString('base64')}` : src
        }
        cuerpo = `<img src="${src.replaceAll('"', '&quot;')}">`
      }
      await page.setContent(`<style>body{margin:0;background:#fff}#f{display:inline-block;padding:8px;min-width:20px;min-height:20px}
        #f>svg:not([width]){width:360px}#f>svg,#f>img{max-width:640px;max-height:640px}</style><div id="f">${cuerpo}</div>`)
      const bien = await page.waitForFunction(() => [...document.images].every(i => i.complete), null, { timeout: 20000 })
        .then(() => page.evaluate(() => [...document.images].every(i => i.naturalWidth > 0)))
        .catch(() => false)
      if (!bien) fallidas.add(archivo)
      await page.locator('#f').screenshot({ path: archivo })
    }
  } finally {
    await navegador.close()
  }
  return fallidas
}

async function preparar() {
  fs.rmSync(path.resolve(salida, 'ciego'), { recursive: true, force: true })
  fs.rmSync(path.resolve(salida, 'clave'), { recursive: true, force: true })
  fs.mkdirSync(path.join(dirCiego, 'figuras'), { recursive: true })
  fs.mkdirSync(dirClave, { recursive: true })

  const preguntas = []
  const datos = []
  const sinExtractor = new Set()
  for (const pieza of misiones(rutas)) {
    for (const frase of datosDe(pieza)) datos.push({ id: `D${String(datos.length + 1).padStart(3, '0')}`, donde: pieza.donde, frase })
    const lista = preguntasDe(pieza.m, pieza.tipo)
    if (lista === null) sinExtractor.add(pieza.tipo)
    for (const p of lista || []) {
      if (p.clave === null || p.clave === -1 || p.clave === undefined) continue // lo reporta cuentas.mjs
      preguntas.push({ id: `P${String(preguntas.length + 1).padStart(3, '0')}`, donde: pieza.donde, ...p })
    }
  }

  const porDibujar = preguntas.flatMap(p => p.figuras.map((figura, i) => ({ id: p.id, figura, archivo: path.join(dirCiego, 'figuras', `${p.id}-${i + 1}.png`) })))
  const fallidas = porDibujar.length ? await dibujar(porDibujar) : new Set()

  const hoja = (p) => {
    const rutaFigura = n => url(path.join(dirCiego, 'figuras', `${p.id}-${n}.png`))
    const conRuta = t => String(t).replace(/\[figura (\d+)\]/g, (_, n) => `[imagen: ${rutaFigura(n)}]`)
    const lineas = [`## ${p.id}`, ...p.contexto.map(c => `> ${conRuta(c)}`), `**Pregunta:** ${conRuta(p.pregunta || '(la dan las figuras y las opciones)')}`]
    const citadas = new Set([...JSON.stringify([p.contexto, p.pregunta, p.opciones]).matchAll(/\[figura (\d+)\]/g)].map(x => Number(x[1])))
    p.figuras.forEach((_, i) => { if (!citadas.has(i + 1)) lineas.push(`Imagen de la pregunta: ${rutaFigura(i + 1)}`) })
    if (p.responde === 'pares') {
      lineas.push('Columna 1:', ...p.opciones.uno.map((o, i) => `  ${i + 1}) ${conRuta(o)}`), 'Columna 2:', ...p.opciones.dos.map((o, i) => `  ${i + 1}) ${conRuta(o)}`))
    } else if (p.opciones) {
      lineas.push('Opciones:', ...p.opciones.map((o, i) => `  ${i + 1}) ${conRuta(o)}`))
    }
    lineas.push(`Contesta con: ${COMO[p.responde]}`)
    return lineas.join('\n')
  }

  // Las preguntas de una misma misión van juntas en la hoja.
  const hojas = []
  for (const p of preguntas) {
    const ultima = hojas.at(-1)
    if (!ultima || (ultima.length >= lote && ultima.at(-1).donde !== p.donde)) hojas.push([p])
    else ultima.push(p)
  }
  hojas.forEach((h, i) => fs.writeFileSync(path.join(dirCiego, `hoja-${i + 1}.md`), `# Hoja ${i + 1}: ${h[0].id} a ${h.at(-1).id}\n\n${h.map(hoja).join('\n\n')}\n`))

  const hojasDatos = Math.ceil(datos.length / 100)
  for (let i = 0; i < hojasDatos; i++) {
    const parte = datos.slice(i * 100, (i + 1) * 100)
    fs.writeFileSync(path.join(dirCiego, `datos-${i + 1}.md`), `# Frases por verificar ${i + 1}\n\n${parte.map(d => `- ${d.id}: ${d.frase}`).join('\n')}\n`)
  }
  fs.writeFileSync(path.join(dirClave, 'clave.json'), JSON.stringify({ preguntas: preguntas.map(({ figuras, ...p }) => p), datos }, null, 1))

  console.log(`${preguntas.length} preguntas en ${hojas.length} hoja(s) · ${porDibujar.length} figuras · ${datos.length} frases por verificar en ${hojasDatos} archivo(s)`)
  console.log(`Para los agentes: ${url(dirCiego)}`)
  for (const f of porDibujar.filter(f => fallidas.has(f.archivo))) {
    console.log(`⚠ la imagen no cargó: ${preguntas.find(p => p.id === f.id).donde} → ${String(f.figura.url || 'svg').slice(0, 140)}`)
  }
  if (sinExtractor.size) console.log(`⚠ SIN EXTRACTOR, no van en las hojas: ${[...sinExtractor].join(', ')}`)
}

const sin = s => String(s).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[¿?¡!.,;:"'«»()]/g, '').replace(/\s+/g, ' ').trim()

function coincide(p, r) {
  const opcion = i => p.opciones[i]
  switch (p.responde) {
    case 'indice': return opcion(Number(r) - 1) !== undefined && opcion(Number(r) - 1) === opcion(p.clave)
    case 'bool': return String(r).toLowerCase() === String(p.clave)
    case 'pares': return Array.isArray(r) && r.length === p.clave.length && r.every((x, i) => p.opciones.dos[x - 1] === p.opciones.dos[p.clave[i]])
    case 'orden': return sin([].concat(r).join(' ')) === sin(p.clave)
    default: {
      const [dada, buena] = [sin(r), sin(p.clave)]
      if (dada === buena) return true
      // «5 kg» contra «5»
      return /^\d+$/.test(buena) && dada.match(/\d+/g)?.length === 1 && dada.match(/\d+/)[0] === buena
    }
  }
}

function legible(p, valor, esClave) {
  if (valor === undefined) return '(nada)'
  if (p.responde === 'indice') {
    const i = esClave ? valor : Number(valor) - 1
    return `${i + 1}) ${String(p.opciones[i] ?? '??').slice(0, 90)}`
  }
  if (p.responde === 'pares') return JSON.stringify(esClave ? valor.map(i => i + 1) : valor)
  return String(valor)
}

function comparar() {
  const { preguntas, datos } = JSON.parse(fs.readFileSync(path.join(dirClave, 'clave.json'), 'utf8'))
  const respuestas = {}
  for (const f of fs.readdirSync(dirCiego).filter(f => /^respuestas-.*\.json$/.test(f))) {
    Object.assign(respuestas, JSON.parse(fs.readFileSync(path.join(dirCiego, f), 'utf8')))
  }
  const grupos = { 'NO COINCIDE': [], 'SIN CONTESTAR': [], 'COINCIDE, PERO EL AGENTE VIO UN PROBLEMA': [] }
  let bien = 0
  for (const p of preguntas) {
    const dada = respuestas[p.id]
    const ficha = [
      `### ${p.id} · ${p.donde}`,
      `${p.contexto.slice(2).join(' / ').slice(0, 400)}`,
      `**${p.pregunta}**`,
      p.responde === 'indice' ? p.opciones.map((o, i) => `${i + 1}) ${o.slice(0, 60)}`).join(' · ') : '',
      p.responde === 'pares' ? `col.1: ${p.opciones.uno.join(' | ')} · col.2: ${p.opciones.dos.join(' | ')}` : '',
      `- clave del contenido: ${legible(p, p.clave, true)}`,
      `- agente: ${dada ? legible(p, dada.r, false) : '(sin respuesta)'}`,
      dada?.problema ? `- problema que vio: ${dada.problema}` : '',
    ].filter(Boolean).join('\n')
    if (!dada || dada.r === undefined || dada.r === null || dada.r === '') grupos['SIN CONTESTAR'].push(ficha)
    else if (!coincide(p, dada.r)) grupos['NO COINCIDE'].push(ficha)
    else {
      bien++
      if (dada.problema) grupos['COINCIDE, PERO EL AGENTE VIO UN PROBLEMA'].push(ficha)
    }
  }
  const resumen = `${preguntas.length} preguntas · ${bien} coinciden · ${Object.entries(grupos).map(([g, l]) => `${l.length} ${g.toLowerCase()}`).join(' · ')}`
  const informe = [resumen, ...Object.entries(grupos).filter(([, l]) => l.length).map(([g, l]) => `## ${g}\n\n${l.join('\n\n')}`)].join('\n\n')
  fs.writeFileSync(path.resolve(salida, 'comparacion.md'), `${informe}\n`)
  console.log(informe)
  console.log(`\nInforme: ${url(path.resolve(salida, 'comparacion.md'))}`)
  if (datos.length) console.log(`Frases por verificar: ${datos.length} (id → archivo en clave/clave.json)`)
  process.exitCode = grupos['NO COINCIDE'].length || grupos['SIN CONTESTAR'].length ? 1 : 0
}

/** Para comprobar a mano una discrepancia con dibujos: cuál es cuál y cuál dice la clave. */
async function ver(ids) {
  const { preguntas } = JSON.parse(fs.readFileSync(path.join(dirClave, 'clave.json'), 'utf8'))
  let html = '<style>body{font:14px sans-serif;background:#ddd;margin:8px}figure{display:inline-block;margin:4px;background:#fff;padding:4px;vertical-align:top}img{max-width:230px;max-height:230px;display:block}</style>'
  for (const id of ids) {
    const p = preguntas.find(x => x.id === id)
    if (!p) { console.log(`⚠ no existe ${id}`); continue }
    html += `<h3>${id} · ${p.donde} · clave: ${legible(p, p.clave, true)}</h3>`
    const deOpcion = Array.isArray(p.opciones) ? p.opciones.map(o => Number(/\[figura (\d+)\]/.exec(o)?.[1])) : []
    const figuras = fs.readdirSync(path.join(dirCiego, 'figuras')).filter(f => f.startsWith(`${id}-`))
    for (const f of figuras.sort((a, b) => parseInt(a.split('-')[1]) - parseInt(b.split('-')[1]))) {
      const opcion = deOpcion.indexOf(parseInt(f.split('-')[1]))
      const datos = fs.readFileSync(path.join(dirCiego, 'figuras', f)).toString('base64')
      html += `<figure><img src="data:image/png;base64,${datos}"><figcaption>${opcion >= 0 ? `opción ${opcion + 1}` : 'de la pregunta'}</figcaption></figure>`
    }
  }
  const navegador = await playwright().chromium.launch({ channel: 'chrome', headless: true })
  const page = await navegador.newPage({ viewport: { width: 1280, height: 600 } })
  const destino = path.resolve(salida, 'lamina.png')
  await page.setContent(html)
  await page.screenshot({ path: destino, fullPage: true })
  await navegador.close()
  console.log(url(destino))
}

if (orden === 'preparar') await preparar()
else if (orden === 'ver') await ver(rutas)
else comparar()
