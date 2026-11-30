/**
 * Juega aventuras completas con las respuestas de Firestore, como el niño (clics reales),
 * y reporta lo que se atora, se califica mal, no carga o se desborda.
 * ESCRIBE en el perfil de pruebas: abrir marca «iniciado» y completar mueve progreso y racha.
 *
 *   node scripts/qa-pantalla/jugar.mjs <coleccion> <carpeta> [id ...]     (sin ids: toda la colección)
 *
 * `QA_CELULAR=1` para 390×844 táctil. Un tipo de misión sin solucionador se reporta, no se salta.
 */
import fs from 'node:fs'
import { abrir, navegar, carpeta, documentos } from './lib.mjs'

// Las colecciones que Aventura.jsx sabe abrir en /aventura/:id (en su orden de búsqueda).
const COLECCIONES = ['aventuras', 'ingles', 'piano', 'ciencias', 'dibujo', 'geografia', 'letras']
const uso = `jugar.mjs <${COLECCIONES.join('|')}> <carpeta> [id ...]`
const [coleccion, salida, ...soloIds] = process.argv.slice(2)
if (!COLECCIONES.includes(coleccion)) {
  console.error(`Uso: ${uso}`)
  process.exit(2)
}
const out = carpeta(salida, uso)

const { ctx, page, errores } = await abrir({ alto: 900 })

const resultados = []
let R // resultado del documento en curso
const nota = (sev, mision, msg) => { R.hallazgos.push({ sev, mision, msg }); console.log(`   [${sev}] ${mision}: ${msg}`) }
const espera = ms => page.waitForTimeout(ms)
const visible = sel => page.locator(sel).first().isVisible().catch(() => false)
const clic = async (loc, ms = 3000) => { await loc.scrollIntoViewIfNeeded({ timeout: ms }).catch(() => {}); await loc.click({ timeout: ms }) }
const shot = async nombre => page.screenshot({ path: `${out}/${nombre}.png`, fullPage: true }).catch(() => {})

// Imágenes rotas y desbordes dentro de la misión visible
const revisarPantalla = async (mid) => {
  await page.evaluate(() => document.querySelectorAll('.mision-container img').forEach(i => { i.loading = 'eager' }))
  await espera(1500)
  const info = await page.evaluate(() => ({
    rotas: [...document.querySelectorAll('.mision-container img')].filter(i => i.complete && i.naturalWidth === 0).map(i => i.src),
    pendientes: [...document.querySelectorAll('.mision-container img')].filter(i => !i.complete).map(i => i.src),
    desborde: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  }))
  for (const u of info.rotas) nota('ALTA', mid, `imagen rota: ${u}`)
  for (const u of info.pendientes) nota('MEDIA', mid, `imagen no terminó de cargar en 1.5 s: ${u}`)
  if (info.desborde > 4) nota('MEDIA', mid, `la página se desborda ${info.desborde}px a lo ancho (scroll horizontal)`)
}

// ---------- Solucionadores por tipo ----------
const resolver = {
  async 'image-picker'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      const op = r.opciones[r.respuesta]
      // Sin palabra_es no hay rótulo: no esperar los 30 s por defecto de innerText
      const palabra = (await page.locator('.ip-word-text').count()) ? await page.locator('.ip-word-text').first().innerText() : ''
      const ops = await page.locator('.ip-card').allInnerTexts()
      const llano = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase()
      if (palabra && op?.label && ops.some(t => llano(t) === llano(palabra)))
        nota('ALTA', mid, `reto ${k + 1}: la respuesta "${palabra}" está escrita arriba y es una de las opciones`)
      let boton
      if (op.imagen) boton = page.locator('.ip-card', { has: page.locator(`img[src="${op.imagen}"]`) })
      else if (op.emoji) boton = page.locator('.ip-card', { hasText: op.emoji })
      else boton = page.locator('.ip-card').filter({ hasText: new RegExp(`^\\s*${op.label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) })
      await clic(boton.first())
      await espera(250)
      if (!(await visible('.ip-result'))) { nota('ALTA', mid, `reto ${k + 1}: la opción correcta "${op.label}" no se acepta`); return false }
      if (k === 0) await shot(`${R.id}__${mid}__acierto`)
      await clic(page.locator('.ip-btn-next'))
      await espera(200)
    }
    await clic(page.locator('.ip-complete .ip-btn-next'))
    return true
  },

  async 'opcion-multiple'(m, mid) {
    const ops = m.opciones || []
    const resp = m.respuesta ?? m.respuesta_final
    // Índice que el AUTOR quiso: por valor si alguna opción lo tiene; si no, índice.
    let idx = ops.findIndex(o => o && typeof o === 'object' && String(o.valor) === String(resp))
    if (idx === -1) idx = /^\d+$/.test(String(resp)) && Number(resp) < ops.length ? Number(resp) : ops.findIndex(o => o === resp)
    await clic(page.locator('.opcion-item').nth(idx))
    if (!(await page.locator('.boton-enviar').isEnabled().catch(() => false))) {
      nota('ALTA', mid, `al elegir la opción correcta (#${idx + 1}) el botón "Enviar" sigue deshabilitado`)
    } else {
      await clic(page.locator('.boton-enviar'))
      await espera(300)
    }
    if (await visible('.feedback-correcto')) { await clic(page.locator('.boton-continuar')); return true }
    const texto = typeof ops[idx] === 'object' ? ops[idx].texto : ops[idx]
    nota('ALTA', mid, `la respuesta correcta "${texto}" se califica como INCORRECTA → el niño no puede avanzar`)
    await shot(`${R.id}__${mid}__mal-calificada`)
    // ¿Alguna opción la acepta?
    for (let i = 0; i < ops.length; i++) {
      if (await visible('.boton-reintentar')) await clic(page.locator('.boton-reintentar'))
      await clic(page.locator('.opcion-item').nth(i))
      if (await page.locator('.boton-enviar').isEnabled().catch(() => false)) await clic(page.locator('.boton-enviar'))
      await espera(200)
      if (await visible('.feedback-correcto')) {
        nota('ALTA', mid, `la app acepta como correcta la opción #${i + 1}: "${typeof ops[i] === 'object' ? ops[i].texto : ops[i]}"`)
        await clic(page.locator('.boton-continuar')); return true
      }
    }
    nota('ALTA', mid, 'NINGUNA opción es aceptada: misión imposible')
    return false
  },

  // Primero una opción mala a propósito (la pista no debe decir la respuesta) y luego la buena.
  async 'tabla-doble-entrada'(m, mid) {
    const opcion = t => page.locator('.tabla-opcion', { hasText: t }).first()
    await clic(page.locator('.tabla-celda').first())
    if (!(await visible('.tabla-celda.marcada-check'))) nota('ALTA', mid, 'tocar una celda no pone la palomita')
    await clic(opcion(m.opciones_finales.find(o => o !== m.respuesta_final)))
    await clic(page.locator('.boton-verificar'))
    await espera(250)
    if (!(await visible('.tabla-feedback.incorrecto'))) nota('ALTA', mid, 'una respuesta mal no se marca como incorrecta')
    await clic(page.locator('.boton-reintentar'))
    await clic(opcion(m.respuesta_final))
    await clic(page.locator('.boton-verificar'))
    await espera(250)
    if (!(await visible('.tabla-feedback.correcto'))) {
      nota('ALTA', mid, `la respuesta correcta «${m.respuesta_final}» se califica como INCORRECTA`)
      return false
    }
    await shot(`${R.id}__${mid}`)
    await clic(page.locator('.tabla-acciones .boton-continuar'))
    return true
  },

  // Pasos de respuesta abierta. En cada uno: primero un error a propósito (la pista que
  // ve el niño NO debe decir el número), «Intentar de nuevo», y luego la respuesta buena.
  async operaciones(m, mid) {
    const pasos = m.ejercicios || [m]
    for (const [k, e] of pasos.entries()) {
      const input = page.locator('input.operacion-input').first()
      await input.waitFor({ timeout: 5000 })
      const enunciado = await page.locator('.operacion-pregunta').first().innerText().catch(() => '')
      if (/<\/?[a-z]+[\s>]/i.test(enunciado)) nota('ALTA', mid, `paso ${k + 1}: el enunciado enseña etiquetas HTML`)
      const resp = String(e.respuesta)
      await input.fill(String(Number(resp) + 1 || 'x'))
      await clic(page.locator('.boton-enviar'))
      await espera(250)
      const pista = await page.locator('.feedback-incorrecto').innerText().catch(() => null)
      if (pista === null) nota('ALTA', mid, `paso ${k + 1}: una respuesta mal no se marca como incorrecta`)
      else if (new RegExp(`(^|[^\\d])${resp}([^\\d]|$)`).test(pista.replace(/\s+/g, ' '))) nota('MEDIA', mid, `paso ${k + 1}: la pista al fallar dice la respuesta (${resp})`)
      if (await visible('.boton-reintentar')) await clic(page.locator('.boton-reintentar'))
      await input.fill(resp)
      await clic(page.locator('.boton-enviar'))
      await espera(250)
      if (!(await visible('.feedback-correcto'))) {
        nota('ALTA', mid, `paso ${k + 1}: la respuesta correcta «${resp}» se califica como INCORRECTA`)
        await shot(`${R.id}__${mid}__paso${k + 1}-mal-calificado`)
        return false
      }
      if (k === 0) await shot(`${R.id}__${mid}__paso1`)
      await clic(page.locator('.boton-continuar'))
      await espera(400)
    }
    return true
  },

  async 'true-or-false'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      await clic(page.locator(r.correcto ? '.tof-answer.tof-correct' : '.tof-answer.tof-incorrect'))
      await espera(200)
      if (!(await visible('.tof-result.success'))) nota('ALTA', mid, `reto ${k + 1}: la respuesta correcta (${r.correcto}) se marca mal`)
      await clic(page.locator('.tof-btn-next'))
      await espera(150)
    }
    await clic(page.locator('.tof-complete .tof-btn-next'))
    return true
  },

  async 'fill-the-gap'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      await clic(page.locator('.ftg-option').nth(r.respuesta))
      await espera(200)
      if (!(await visible('.ftg-result'))) { nota('ALTA', mid, `reto ${k + 1}: la opción correcta no se acepta`); return false }
      await clic(page.locator('.ftg-btn-next'))
      await espera(150)
    }
    await clic(page.locator('.ftg-complete .ftg-btn-next'))
    return true
  },

  async 'tap-the-pairs'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      for (const [i, p] of r.pares.entries()) {
        await clic(page.locator('.ttp-left').nth(i))
        // Con en_img la tarjeta derecha es una imagen (bandera): se busca por su src.
        const der = p.en_img
          ? page.locator('.ttp-right:not([disabled])', { has: page.locator(`img[src="${p.en_img}"]`) })
          : page.locator('.ttp-right:not([disabled])').filter({ hasText: new RegExp(`^\\s*${p.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) })
        const n = await der.count()
        let ok = false
        for (let j = 0; j < n && !ok; j++) {
          await clic(der.nth(j))
          await espera(150)
          ok = !(await visible('.ttp-message'))
          if (!ok) { nota('ALTA', mid, `ronda ${k + 1}: "${p.es}" ↔ "${p.en}" rechazado (hay ${n} tarjetas "${p.en}" y se tocó otra)`); await espera(700); await clic(page.locator('.ttp-left').nth(i)) }
        }
        if (!ok) { nota('ALTA', mid, `ronda ${k + 1}: no se pudo emparejar "${p.es}"`); return false }
      }
      await espera(1400)
    }
    await clic(page.locator('.ttp-complete .ttp-btn-next'))
    return true
  },

  async 'word-scramble'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      for (const letra of r.respuesta.split('')) {
        const b = page.locator('.ws-letra-available').filter({ hasText: letra === ' ' ? /^\s*$/ : new RegExp(`^${letra.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) })
        if (!(await b.count())) { nota('ALTA', mid, `reto ${k + 1}: falta la ficha "${letra}"`); return false }
        await b.first().click()
      }
      await clic(page.locator('.ws-btn-check'))
      await espera(200)
      if (!(await visible('.ws-result'))) { nota('ALTA', mid, `reto ${k + 1}: "${r.respuesta}" bien armada no se acepta`); return false }
      await clic(page.locator('.ws-btn-next'))
      await espera(150)
    }
    await clic(page.locator('.ws-complete .ws-btn-next'))
    return true
  },

  async 'mini-story'(m, mid) {
    for (const [k, p] of (m.parrafos || []).entries()) {
      await clic(page.locator('.ms-btn-continue'))
      await espera(150)
      for (const [j, q] of (p.preguntas || []).entries()) {
        if (q.tipo === 'fill-the-gap') await clic(page.locator('.ms-option').nth(q.respuesta))
        else if (q.tipo === 'true-or-false') await clic(page.locator(q.correcto ? '.ms-tof-correct' : '.ms-tof-incorrect'))
        await espera(200)
        if (!(await visible('.ms-btn-next'))) { nota('ALTA', mid, `párrafo ${k + 1} pregunta ${j + 1}: se atora (no aparece "Siguiente")`); return false }
        await clic(page.locator('.ms-btn-next'))
        await espera(150)
      }
    }
    await clic(page.locator('.ms-complete .ms-btn-next'))
    return true
  },

  // Pinta la bandera: una región mal a propósito (debe marcarse), luego todo bien.
  async 'pinta-bandera'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      await page.waitForSelector('.pb-svg [data-region]', { timeout: 8000 })
      const n = r.colores.length
      const pintar = async (i, color) => {
        await page.locator(`.pb-color[data-color="${color}"]`).first().click()
        const btn = page.locator(`.pb-region-btn[data-region="${i}"]`)
        if (await btn.count()) return btn.first().click()
        // tocar en pantalla sobre el ancla, comprobando que ahí está esa región (no un emblema)
        const p = await page.evaluate((i) => {
          const svg = document.querySelector('.pb-svg'); svg.scrollIntoView({ block: 'center' })
          const el = svg.querySelector(`[data-region="${i}"]`)
          const [ax, ay] = el.getAttribute('data-ancla').split(' ').map(Number)
          const [, , W, H] = svg.getAttribute('viewBox').split(' ').map(Number)
          const b = svg.getBoundingClientRect()
          const x = b.left + (ax / W) * b.width, y = b.top + (ay / H) * b.height
          const hit = document.elementFromPoint(x, y)
          return { x, y, ok: hit?.getAttribute('data-region') === String(i) }
        }, i)
        if (!p.ok) nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): en el ancla de la región ${i + 1} no se puede tocar esa región (¿la tapa el emblema?)`)
        await page.mouse.click(p.x, p.y)
      }
      const otro = r.paleta.find(c => c.toLowerCase() !== r.colores[0].toLowerCase())
      await pintar(0, otro)
      for (let i = 1; i < n; i++) await pintar(i, r.colores[i])
      await clic(page.locator('.pb-comprobar'))
      await espera(200)
      const marcas = await page.locator('.pb-mal').count()
      if (marcas !== 1) nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): con 1 región mal se marcaron ${marcas}`)
      if (!(await visible('.pb-aviso'))) nota('MEDIA', mid, `reto ${k + 1}: sin pista al fallar`)
      await pintar(0, r.colores[0])
      await clic(page.locator('.pb-comprobar'))
      await espera(300)
      if (!(await visible('.pb-resultado'))) { nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): pintada bien y no la acepta`); await shot(`${R.id}__${mid}__pinta-mal`); return false }
      const real = await page.locator('.pb-real').evaluate(i => i.complete && i.naturalWidth > 0).catch(() => false)
      if (!real) nota('MEDIA', mid, `reto ${k + 1}: no carga la bandera real ${r.imagen_url}`)
      if (k === 0) await shot(`${R.id}__${mid}__pintada`)
      await clic(page.locator('.pb-resultado .pb-siguiente'))
      await espera(200)
    }
    await clic(page.locator('.pb-fin .pb-siguiente'))
    return true
  },

  // Bandera escondida: pista (−1 cuadro), un error (−1 y deshabilita), acierto (todo)
  async 'bandera-escondida'(m, mid) {
    for (const [k, r] of (m.retos || []).entries()) {
      await page.waitForSelector('.be-cuadricula', { timeout: 10000 }).catch(() => {})
      const tapados = () => page.locator('.be-cuadro.tapado').count()
      const t0 = await tapados()
      if (t0 !== 10) nota('MEDIA', mid, `reto ${k + 1}: al inicio hay ${t0} cuadros tapados (esperaba 10)`)
      await clic(page.locator('.be-pista'))
      if ((await tapados()) !== t0 - 1) nota('MEDIA', mid, `reto ${k + 1}: la pista no destapó un cuadro`)
      const correcta = r.opciones[r.respuesta].label
      const mala = page.locator('.be-opcion:not([disabled])').filter({ hasNotText: new RegExp(`^\\s*${correcta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first()
      await clic(mala)
      if (!(await page.locator('.be-opcion.be-descartada').count())) nota('MEDIA', mid, `reto ${k + 1}: el error no deshabilitó la opción`)
      await clic(page.locator('.be-opcion').filter({ hasText: new RegExp(`^\\s*${correcta.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`) }).first())
      await espera(400)
      if ((await tapados()) !== 0 || !(await visible('.be-estrellas'))) { nota('ALTA', mid, `reto ${k + 1}: la respuesta correcta no destapa la bandera`); return false }
      if (k === 0) await shot(`${R.id}__${mid}__escondida`)
      await clic(page.locator('.be-siguiente'))
      await espera(300)
    }
    await clic(page.locator('.be-fin .be-btn'))
    return true
  },

  // Memorama: un par fallido a propósito (debe voltearse de regreso) y luego todas por data-par
  async memoria(m, mid) {
    await clic(page.locator('.mem-btn'))
    await page.waitForSelector('.mem-carta', { timeout: 5000 })
    const pares = await page.locator('.mem-carta').evaluateAll(cs => cs.map(c => c.getAttribute('data-par')))
    const a = 0, b = pares.findIndex(p => p !== pares[0])
    await page.locator('.mem-carta').nth(a).click(); await page.locator('.mem-carta').nth(b).click()
    await espera(1200)
    if (await page.locator('.mem-carta.arriba').count()) nota('MEDIA', mid, 'un par equivocado no se volteó de regreso')
    for (const p of [...new Set(pares)]) {
      const idx = pares.map((x, i) => (x === p ? i : -1)).filter(i => i >= 0)
      await page.locator('.mem-carta').nth(idx[0]).click()
      await espera(150)
      const img = page.locator('.mem-carta').nth(idx[0]).locator('img')
      if (await img.count()) {
        const ok = await img.evaluate(i => i.complete && i.naturalWidth > 0).catch(() => false)
        if (!ok) nota('MEDIA', mid, 'una carta volteada no muestra su imagen')
      }
      await page.locator('.mem-carta').nth(idx[1]).click()
      await espera(700)
    }
    if (!(await visible('.mem-portada .mem-btn'))) { nota('ALTA', mid, 'memorama completo sin pantalla final'); return false }
    await clic(page.locator('.mem-portada .mem-btn'))
    return true
  },

  // Colorear es libre: se pinta un trazo en el lienzo y se termina.
  async colorear(m, mid) {
    const lienzo = page.locator('canvas').first()
    const b = await lienzo.boundingBox().catch(() => null)
    if (!b) { nota('ALTA', mid, 'colorear sin lienzo'); return false }
    const contorno = await page.locator('.colorear-contorno').evaluate(i => i.complete && i.naturalWidth > 0).catch(() => false)
    if (!contorno) nota('ALTA', mid, `no carga el contorno ${m.imagen_contorno_url}`)
    await page.mouse.move(b.x + b.width * 0.2, b.y + b.height * 0.5); await page.mouse.down()
    await page.mouse.move(b.x + b.width * 0.3, b.y + b.height * 0.55, { steps: 6 }); await page.mouse.up()
    await shot(`${R.id}__${mid}__coloreado`)
    await clic(page.locator('.colorear-terminar-btn')) // llama directo a onCompletar
    await espera(800)
    return true
  },

  async 'explorador-mapa'(m, mid) {
    const mapa = m.mapa || 'world'
    const modo = m.modo || 'quiz'
    const norm = id => { const s = String(id ?? ''); return mapa === 'mexico-estados' ? (s.replace(/^0+/, '') || '0') : mapa === 'usa-estados' ? s.padStart(2, '0') : s.padStart(3, '0') }
    await page.waitForSelector('.em-mapa path.em-pais', { timeout: 8000 })
    await shot(`${R.id}__${mid}__mapa`)
    // elige-bandera: el país viene resaltado; tocar el mapa no responde; se elige la bandera
    if (modo === 'elige-bandera') {
      for (const [k, r] of (m.retos || []).entries()) {
        await espera(900) // el globo gira solo hasta el país
        if (!(await page.locator('.em-pais.em-objetivo').count())) nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): no se ve el país resaltado`)
        // tocar otro país no debe contestar
        await page.evaluate(() => {
          const p = document.querySelector('.em-mapa path.em-pais:not(.em-objetivo)')
          p?.[Object.keys(p).find(x => x.startsWith('__reactProps$'))]?.onClick()
        })
        await espera(200)
        if (await visible('.em-feedback')) nota('ALTA', mid, `reto ${k + 1}: tocar el mapa contestó (en elige-bandera solo se mira)`)
        const clave = r.bandera_id ?? r.bandera
        const opcion = page.locator(`.em-opcion-bandera[data-bandera="${clave}"]`)
        const n = await page.locator('.em-opcion-bandera').count()
        if (n !== (r.opciones || []).length) nota('ALTA', mid, `reto ${k + 1}: se ven ${n} opciones de bandera`)
        const cargadas = await page.locator('.em-opcion-bandera img').evaluateAll(is => is.filter(i => i.complete && i.naturalWidth > 0).length)
        if (cargadas < n) nota('MEDIA', mid, `reto ${k + 1}: ${n - cargadas} opciones sin imagen`)
        await clic(opcion)
        await espera(300)
        if (!(await visible('.em-feedback.em-correcto'))) nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): elegir la bandera correcta no da "Correcto"`)
        if (k === 0) await shot(`${R.id}__${mid}__elige`)
        if (await visible('.em-siguiente')) await clic(page.locator('.em-siguiente'))
        else await espera(2600)
        await espera(200)
      }
      return true
    }
    if (modo !== 'quiz') {
      const n = await page.locator('.em-mapa path.em-pais').count()
      await page.locator('.em-mapa path.em-pais').nth(Math.floor(n / 2)).click({ force: true }).catch(() => {})
      await espera(300)
      await shot(`${R.id}__${mid}__explorar`)
      if (!(await visible('.em-listo'))) { nota('ALTA', mid, 'modo explorar sin botón para terminar'); return false }
      await clic(page.locator('.em-listo'))
      return true
    }
    // En el quiz, pasar el mouse por un país no debe mostrar su nombre.
    const box = await page.locator('.em-mapa path.em-pais').nth(0).boundingBox().catch(() => null)
    if (box) {
      await page.locator('.em-mapa path.em-pais').nth(Math.floor((await page.locator('.em-mapa path.em-pais').count()) / 2)).hover({ force: true }).catch(() => {})
      if (await visible('.em-tooltip')) nota('MEDIA', mid, 'en el quiz el tooltip muestra el nombre del país (regala la respuesta)')
      await page.mouse.move(1, 1)
    }
    for (const [k, r] of (m.retos || []).entries()) {
      const id = norm(r.id)
      // pregunta_bandera: la bandera debe verse arriba y la pregunta no debe nombrar el lugar
      if (r.pregunta_bandera ?? m.pregunta_bandera) {
        await page.waitForFunction(() => { const i = document.querySelector('.em-bandera-pregunta'); return i && i.complete }, null, { timeout: 5000 }).catch(() => {})
        const ok = await page.locator('.em-bandera-pregunta').evaluate(i => i.complete && i.naturalWidth > 0).catch(() => false)
        if (!ok) nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): no se ve la bandera de la pregunta`)
      }
      // Localiza el <path> del país por la key de React (`${cid}-${idx}`) y busca un punto tocable.
      const buscar = () => page.evaluate((id) => {
        const svg = document.querySelector('.em-mapa')
        svg.scrollIntoView({ block: 'center' })
        const el = [...svg.querySelectorAll('path.em-pais')].find(p => {
          const f = p[Object.keys(p).find(x => x.startsWith('__reactFiber$'))]
          return f?.key?.startsWith(id + '-')
        })
        if (!el) return null
        const r = el.getBoundingClientRect()
        const x0 = Math.max(r.left, 0), y0 = Math.max(r.top, 0), x1 = Math.min(r.right, innerWidth), y1 = Math.min(r.bottom, innerHeight)
        const pasoX = Math.max(1, (x1 - x0) / 40), pasoY = Math.max(1, (y1 - y0) / 40)
        const hits = []
        for (let x = x0 + pasoX / 2; x < x1; x += pasoX) for (let y = y0 + pasoY / 2; y < y1; y += pasoY)
          if (document.elementFromPoint(x, y) === el) hits.push([x, y])
        if (!hits.length) return { visible: false, bbox: [r.left, r.top, r.width, r.height] }
        const cx = hits.reduce((s, h) => s + h[0], 0) / hits.length, cy = hits.reduce((s, h) => s + h[1], 0) / hits.length
        hits.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy))
        const svgR = svg.getBoundingClientRect()
        const fuera = r.left < svgR.left - 1 || r.top < svgR.top - 1 || r.right > svgR.right + 1 || r.bottom > svgR.bottom + 1
        return { visible: true, punto: hits[0], area: hits.length * pasoX * pasoY, fuera }
      }, id)
      await page.mouse.move(1, 1)
      let b = await buscar()
      if (mapa === 'globo') {
        // La cara oculta no se dibuja: girar el globo como el niño, hasta que aparezca.
        const giros = [[1, 0], [1, 0], [1, 0], [1, 0], [0, 1], [0, -1], [0, -1]]
        for (const [gx, gy] of giros) {
          if (b?.visible && b.area > 60) break
          const s = await page.locator('.em-mapa').boundingBox()
          const cx = s.x + s.width / 2, cy = s.y + s.height / 2, d = s.height * 0.3
          await page.mouse.move(cx, cy); await page.mouse.down()
          await page.mouse.move(cx + gx * d, cy + gy * d, { steps: 8 }); await page.mouse.up()
          await espera(250); await page.mouse.move(1, 1)
          b = await buscar()
        }
      }
      if (!b) { nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): el país/estado no está dibujado en el mapa "${mapa}"`); return false }
      if (!b.visible) { nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): no hay ningún punto tocable (tapado o fuera de pantalla)`); return false }
      if (b.fuera) nota('MEDIA', mid, `reto ${k + 1} (${r.nombre}): se sale del recuadro del mapa`)
      if (b.area < 150) nota('MEDIA', mid, `reto ${k + 1} (${r.nombre}): área tocable ≈ ${Math.round(b.area)} px² (un dedo ≈ 1600 px²) — muy difícil de atinar`)
      R.areas.push(`${mid}#${k + 1} ${r.nombre}: ${Math.round(b.area)}px²`)
      await page.mouse.click(b.punto[0], b.punto[1])
      await espera(400)
      if (!(await visible('.em-feedback.em-correcto'))) {
        const t = await page.locator('.em-feedback').innerText().catch(() => '(sin feedback)')
        nota('ALTA', mid, `reto ${k + 1} (${r.nombre}): tocar el lugar correcto no da "Correcto" → ${t.replace(/\s+/g, ' ')}`)
        await shot(`${R.id}__${mid}__reto${k + 1}-mal`)
      }
      if (k === 0 || r.bandera || r.ruta) await shot(`${R.id}__${mid}__reto${k + 1}`)
      if (await visible('.em-siguiente')) await clic(page.locator('.em-siguiente'))
      else await espera(2900)
      await espera(300)
    }
    return true
  },
}

try {
  // Lo que juega el niño es Firestore, no el disco.
  const docs = await documentos(page, coleccion)
  const lista = soloIds.length ? docs.filter(d => soloIds.includes(d.docId)) : docs
  const faltan = soloIds.filter(id => !docs.some(d => d.docId === id))
  if (faltan.length) throw new Error(`No están en Firestore («${coleccion}»): ${faltan.join(', ')}`)
  for (const d of lista) {
    if (!d.misiones?.length) { console.log(`\n▶ ${d.docId}: sin «misiones», no se juega`); continue }
    R = { id: d.docId, hallazgos: [], areas: [], misiones: d.misiones.length, completada: false }
    resultados.push(R)
    console.log(`\n▶ ${d.docId} (${d.misiones.length} misiones)`)
    errores.splice(0)
    await navegar(page, `/aventura/${d.docId}`)
    try {
      await page.waitForSelector('.mision-renderer, h2:has-text("Error")', { timeout: 10000 })
    } catch { nota('ALTA', '-', 'la aventura no carga'); await shot(`${d.docId}__no-carga`); continue }
    if (await visible('h2:has-text("Error")')) { nota('ALTA', '-', 'la aventura no carga (Error)'); continue }

    for (const [i, m] of d.misiones.entries()) {
      const mid = m.id || `#${i + 1}`
      const contador = await page.locator('.aventura-progreso span').first().innerText().catch(() => '')
      if (!contador.includes(`Misión ${i + 1} de`)) { nota('ALTA', mid, `se esperaba "Misión ${i + 1}" y se ve "${contador}"`); break }
      if (await visible('.mision-renderer :text("Tipo de misión no reconocido")')) nota('ALTA', mid, `tipo "${m.tipo}" no reconocido`)
      if (await visible('.mision-renderer :text("Algo salió mal")')) nota('ALTA', mid, 'la misión truena (ErrorBoundary)')
      await revisarPantalla(mid)
      if (m.tipo !== 'explorador-mapa') await shot(`${d.docId}__${String(i + 1).padStart(2, '0')}_${mid}`)
      let ok
      // Límite por misión: un paso colgado se reporta en vez de congelar todo el recorrido.
      let reloj
      const limite = new Promise((_, no) => { reloj = setTimeout(() => no(new Error('la misión pasó de 4 minutos (colgada)')), 240000) })
      try { ok = await Promise.race([(resolver[m.tipo] ?? (async () => { nota('ALTA', mid, `sin solucionador para ${m.tipo}`); return false }))(m, mid), limite]) }
      catch (e) { ok = false; nota('ALTA', mid, `se atoró jugando: ${e.message.split('\n')[0].slice(0, 160)}`); await shot(`${d.docId}__${mid}__atorado`) }
      finally { clearTimeout(reloj) }
      await espera(500)
      if (!ok && i < d.misiones.length - 1) {
        // Saltar con el botón de la aventura para seguir auditando
        await clic(page.locator('.aventura-navegacion button', { hasText: 'Siguiente →' })).catch(() => {})
        await espera(500)
      }
    }
    R.completada = await page.getByText('¡Aventura Completada!').isVisible().catch(() => false)
    if (!R.completada) nota('ALTA', '-', 'no se llegó a "¡Aventura Completada!"')
    for (const e of [...new Set(errores.splice(0))].filter(e => !/\[OpcionMultiple\]/.test(e))) nota('MEDIA', '-', `error de consola: ${e}`)
    console.log(`   ${R.completada ? '✓ completada' : '✗ sin terminar'} · ${R.hallazgos.length} hallazgos`)
  }
} finally {
  fs.writeFileSync(`${out}/resultados.json`, JSON.stringify(resultados, null, 2))
  await ctx.close()
}
const altas = resultados.flatMap(r => r.hallazgos).filter(h => h.sev === 'ALTA').length
console.log(`\n${resultados.filter(r => r.completada).length} de ${resultados.length} completadas · ${altas} hallazgos ALTA`)
process.exitCode = altas ? 1 : 0
