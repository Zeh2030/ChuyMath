/**
 * QA en pantalla de ChuyMath — utilidades comunes. Ver la skill `qa-pantalla`.
 *
 * Maneja el Chrome instalado en la máquina, sin ventana, con la sesión que el papá
 * inició A MANO (Google) en un perfil aparte. Este código nunca ve una contraseña.
 *
 * Fuera del repo (`C:\Proyectos JJCG\qa-navegador`, compartido con otros proyectos):
 * `playwright-core`, el perfil de Chrome `perfil-chuymath` y `abrir-chuymath.cmd`.
 *
 * ⚠️ El servidor es local, pero Firestore es el de PRODUCCIÓN (hay un solo proyecto
 * de Firebase). Lo que protege el progreso de los niños es el candado de `abrir()`:
 * la sesión tiene que ser la cuenta de PRUEBAS y el perfil activo tiene que ser suyo.
 */
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'

export const REPO = fileURLToPath(new URL('../../', import.meta.url))
export const QA_DIR = process.env.QA_NAVEGADOR_DIR || 'C:/Proyectos JJCG/qa-navegador'
export const BASE = process.env.QA_BASE || 'http://localhost:5173'
export const CUENTA_QA = 'contacto@carrillocm.mx'
const PERFIL_CHROME = `${QA_DIR}/perfil-chuymath${process.env.QA_SUFIJO || ''}`

export function playwright() {
  try {
    return createRequire(`${QA_DIR}/package.json`)('playwright-core')
  } catch {
    throw new Error(`No está playwright-core en ${QA_DIR}. Instálalo una vez:\n  cd "${QA_DIR}" && npm install playwright-core`)
  }
}

/** Carpeta de capturas (se crea). Sale con 2 si no se dio. */
export function carpeta(ruta, uso) {
  if (!ruta) {
    console.error(`Uso: ${uso}`)
    process.exit(2)
  }
  fs.mkdirSync(ruta, { recursive: true })
  return ruta
}

/** Otro proyecto también puede estar en el 5173: se comprueba que sea ChuyMath. */
export async function exigirServidor() {
  const html = await fetch(BASE).then(r => r.text()).catch(() => '')
  if (!/Chuy\s*(&amp;|&)\s*Lucy/.test(html)) {
    throw new Error(`En ${BASE} no está ChuyMath. Levántalo en segundo plano:\n  cd chuy-react-app && npm run dev -- --port 5173 --strictPort`)
  }
}

/** Espera a que React pinte y terminen los indicadores de carga. */
export async function listo(page, extra = 700) {
  await page
    .waitForFunction(() => {
      const raiz = document.getElementById('root') || document.getElementById('qa-root')
      if (!raiz?.children.length) return false
      if (document.querySelector('.spinner, .loading-container, .psel-cargando')) return false
      return !/Cargando|Preparando la versión|Calculando el cielo|Abriendo el (álbum|centro)/.test(document.body.innerText)
    }, null, { timeout: 30000 })
    .catch(() => console.log('  ⚠ seguía cargando a los 30 s'))
  await page.waitForTimeout(extra)
}

/** La sesión de Firebase guardada en este Chrome (`{ uid, email }`, `{ varias }` o null). */
export function sesionDe(page) {
  return page.evaluate(async () => {
    // Sin esta consulta, `open` crearía la base vacía en un perfil sin sesión.
    if (!(await indexedDB.databases()).some(b => b.name === 'firebaseLocalStorageDb')) return null
    return new Promise(res => {
      const q = indexedDB.open('firebaseLocalStorageDb')
      q.onerror = () => res(null)
      q.onsuccess = () => {
        const db = q.result
        if (!db.objectStoreNames.contains('firebaseLocalStorage')) { db.close(); return res(null) }
        const t = db.transaction('firebaseLocalStorage', 'readonly').objectStore('firebaseLocalStorage').getAll()
        t.onerror = () => { db.close(); res(null) }
        t.onsuccess = () => {
          db.close()
          const u = t.result.map(x => x.value).filter(v => v?.uid && v?.email)
          res(u.length === 1 ? { uid: u[0].uid, email: u[0].email } : u.length ? { varias: u.map(v => v.email) } : null)
        }
      }
    })
  })
}

/** Aborta si la sesión no es exactamente la cuenta de pruebas. */
export function exigirCuentaDePruebas(sesion, url = '') {
  if (url.includes('/login') || !sesion) {
    throw new Error(
      `La sesión del perfil de ChuyMath venció (o nunca se inició). Con la app levantada, que el papá abra\n` +
      `  ${QA_DIR}\\abrir-chuymath.cmd\nentre con Google como ${CUENTA_QA} y cierre la ventana.`
    )
  }
  if (sesion.varias) throw new Error(`ALTO: hay varias sesiones en este Chrome (${sesion.varias.join(', ')}). No se hace nada.`)
  if (sesion.email !== CUENTA_QA) {
    throw new Error(`ALTO: la sesión es «${sesion.email}», no la cuenta de pruebas «${CUENTA_QA}». No se hace nada.`)
  }
  return sesion
}

/**
 * Corre `fn(fsdk, db, arg)` dentro de la página, con el MISMO SDK y la misma
 * instancia de Firestore que la app. Solo funciona con el servidor de desarrollo.
 * Usa los permisos de la sesión: lo mismo que podría hacer la app, nada más.
 */
export function conFirestore(page, fn, arg) {
  return page.evaluate(async ({ fuente, arg }) => {
    const { db } = await import('/src/services/firebase.js')
    const codigo = await (await fetch('/src/services/firebase.js')).text()
    const fsdk = await import(codigo.match(/from "([^"]*firebase_firestore[^"]*)"/)[1])
    return new Function(`return (${fuente})`)()(fsdk, db, arg)
  }, { fuente: fn.toString(), arg })
}

/** Todos los documentos de una colección, como los lee la app: `[{ docId, ...datos }]`. */
export function documentos(page, coleccion) {
  return conFirestore(page, async (fsdk, db, coleccion) => {
    const snap = await fsdk.getDocs(fsdk.collection(db, coleccion))
    return JSON.parse(JSON.stringify(snap.docs.map(d => ({ docId: d.id, ...d.data() }))))
  }, coleccion)
}

// Los errores de consola de cada página abierta con `abrir()`, para explicar un tropiezo.
const erroresDe = new WeakMap()

/** Si está el selector «¿Quién va a jugar?», entra con el primer perfil. */
export async function elegirPerfil(page) {
  if (!page.url().includes('/elegir-perfil')) return
  // Sin el `:not`, la primera «tarjeta» de un selector vacío es «➕ Agregar».
  const tarjeta = page.locator('.psel-card:not(.psel-card-add)').first()
  await tarjeta.waitFor({ timeout: 15000 }).catch(() => {})
  if (!(await tarjeta.count())) {
    const consola = (erroresDe.get(page) || []).slice(-3).join('\n  ') || '(sin errores de consola)'
    throw new Error(`No hay perfiles que elegir (¿Firestore no respondió?). En pantalla: ${await textoPagina(page, 150)}\n  ${consola}`)
  }
  await tarjeta.click()
  await page.waitForURL(u => !u.pathname.startsWith('/elegir-perfil'), { timeout: 15000 })
  await listo(page)
}

/** El perfil activo, leído de la base. Aborta si no pertenece a la cuenta de la sesión. */
async function exigirPerfilPropio(page, sesion) {
  const perfil = await conFirestore(page, async (fsdk, db) => {
    const id = localStorage.getItem('chuymath_active_profile')
    if (!id) return null
    const snap = await fsdk.getDoc(fsdk.doc(db, 'profiles', id))
    return snap.exists() ? { id, nombre: snap.data().nombre ?? '(sin nombre)', ownerUid: snap.data().ownerUid ?? null } : null
  })
  if (!perfil) throw new Error('ALTO: no hay perfil de jugador activo. No se hace nada.')
  if (perfil.ownerUid !== sesion.uid && perfil.id !== sesion.uid) {
    throw new Error(`ALTO: el perfil activo «${perfil.nombre}» no es de la cuenta de pruebas. No se hace nada.`)
  }
  return perfil
}

/**
 * Abre la app en un Chrome sin ventana y NO devuelve la página hasta comprobar que
 * la sesión es la de pruebas. `QA_CELULAR=1` = 390×844 táctil.
 * `errores` junta los de consola y de página; vaciar con `errores.splice(0)`.
 */
export async function abrir({ ancho = 1280, alto = 1000, celular = !!process.env.QA_CELULAR } = {}) {
  await exigirServidor()
  const ctx = await playwright().chromium
    .launchPersistentContext(PERFIL_CHROME, {
      channel: 'chrome',
      headless: true,
      viewport: celular ? { width: 390, height: 844 } : { width: ancho, height: alto },
      hasTouch: celular,
      isMobile: celular,
    })
    .catch(e => {
      throw new Error(`No se pudo abrir ${PERFIL_CHROME}. ¿Hay una ventana de ese Chrome abierta u otro chat usándolo?\n  ${e.message.split('\n')[0]}`)
    })
  try {
    const page = ctx.pages()[0] ?? (await ctx.newPage())
    const errores = []
    page.on('console', m => { if (m.type() === 'error') errores.push(m.text().split('\n')[0].slice(0, 200)) })
    page.on('pageerror', e => errores.push(`pageerror: ${e.message.slice(0, 200)}`))
    erroresDe.set(page, errores)
    // Sin 'networkidle': Firestore y el HMR de Vite dejan conexiones abiertas siempre.
    await page.goto(`${BASE}/dashboard`, { waitUntil: 'load', timeout: 60000 })
    await listo(page, 1500)
    const sesion = exigirCuentaDePruebas(await sesionDe(page), page.url())
    await elegirPerfil(page)
    const perfil = await exigirPerfilPropio(page, sesion)
    console.log(`cuenta: ${sesion.email} · perfil: ${perfil.nombre}`)
    return { ctx, page, errores, sesion, perfil }
  } catch (e) {
    await ctx.close()
    throw e
  }
}

/** Carga completa de una ruta de la app (`/perfil`). ⚠️ Abrir una aventura ya escribe. */
export async function ir(page, ruta) {
  const cargar = async () => {
    await page.goto(`${BASE}${ruta}`, { waitUntil: 'load', timeout: 60000 })
    await listo(page)
  }
  await cargar()
  if (page.url().includes('/login')) throw new Error('La sesión del perfil de ChuyMath venció a media corrida.')
  if (page.url().includes('/elegir-perfil') && !ruta.startsWith('/elegir-perfil')) {
    // Si Firestore tarda más de 10 s, la app manda aquí sin perfiles («cuenta aún no
    // está autorizada»): un reintento.
    const hayPerfiles = await page.locator('.psel-card:not(.psel-card-add)').first()
      .waitFor({ timeout: 10000 }).then(() => true).catch(() => false)
    if (!hayPerfiles) {
      console.log('  ⚠ Firestore no respondió y la app salió sin perfiles; recargo una vez')
      await page.waitForTimeout(5000)
      await cargar()
    }
    if (page.url().includes('/elegir-perfil')) {
      await elegirPerfil(page)
      await cargar()
    }
  }
}

/**
 * Cambia de ruta SIN recargar, pasando por /dashboard para desmontar la pantalla
 * anterior. Para flujos que escriben en serie: recargar justo después de calificar
 * dejaba a Firestore sin contestar en este Chrome (2026-11-27).
 */
export async function navegar(page, ruta) {
  for (const r of ['/dashboard', ruta]) {
    await page.evaluate(r => { history.pushState({}, '', r); dispatchEvent(new PopStateEvent('popstate')) }, r)
    await page.waitForTimeout(800)
  }
  await listo(page)
}

/** Texto visible de la página, en una línea y recortado. */
export async function textoPagina(page, max = 4000) {
  return (await page.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, max)
}

/** Cuenta fallas: `revisa(condición, mensaje)`; `terminar()` fija el código de salida. */
export function marcador() {
  let fallas = 0
  return {
    revisa(ok, mensaje) {
      console.log(`  ${ok ? '✓' : '✗'} ${mensaje}`)
      if (!ok) fallas++
      return ok
    },
    terminar() {
      console.log(fallas ? `\n${fallas} fallas` : '\ntodo bien')
      process.exitCode = fallas ? 1 : 0
    },
  }
}
