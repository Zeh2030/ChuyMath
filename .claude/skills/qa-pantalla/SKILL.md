---
name: qa-pantalla
description: Probar ChuyMath EN PANTALLA sin esperar al papá, manejando el Chrome de la máquina sin ventana con la sesión de la cuenta de PRUEBAS. Usar después de construir o cambiar algo que tiene pantalla, ANTES de subir contenido (verlo desde el disco) y después de subirlo (jugarlo), y antes de pedirle al papá que lo pruebe. También para mirar cómo se ve una pantalla.
---

# QA en pantalla — ChuyMath

Mismo patrón que Specialis, HospitalOS y FinTrack: lo que se puede comprobar con un
navegador no necesita al papá. Se usa el **Chrome instalado**, sin ventana, con
`playwright-core`; las capturas van al scratchpad y se miran con `Read`.

## Lo que no se negocia

- **El servidor es local, pero Firestore es el real**: hay un solo proyecto de
  Firebase, y ahí vive el progreso de los niños.
- **Solo la cuenta de pruebas** `contacto@carrillocm.mx` (perfil «Otoniel», que no
  es ningún hijo). `abrir()` de `lib.mjs` no devuelve la página sin comprobar la
  cuenta y que el perfil activo sea suyo. Un script nuevo que necesite sesión usa
  `abrir()`, nunca `chromium` directo.
- **Nunca pedir ni manejar contraseñas.** El papá entra con Google a mano una vez.
  **Nunca dar clic en «Cerrar sesión»** dentro del perfil de QA.
- **Nunca usar `/admin/...` desde un script.** Subir contenido lo hace el papá.
- **Mirar es libre; escribir es solo para flujos de prueba.** Ojo: **abrir una
  aventura ya escribe** («iniciado»), no solo completarla.
- **Decir qué se comprobó y qué no.**

## Qué hay y dónde

| Qué | Dónde |
| --- | --- |
| Utilidades y flujos (versionados) | `scripts/qa-pantalla/` |
| `playwright-core`, perfiles `perfil-chuymath` (`-q2`, `-q3`), `abrir-chuymath.cmd` | `C:\Proyectos JJCG\qa-navegador\` (fuera del repo, compartido) |

## Cómo se usa

Primero la app, en segundo plano (`run_in_background`):

```bash
cd chuy-react-app && npm run dev -- --port 5173 --strictPort
```

Los comandos van desde la raíz del repo, en Git Bash. Carpeta de salida con
diagonales normales:

```bash
OUT="$(cygpath -m "<scratchpad>")/qa"
```

**Humo** — ¿hay sesión y abren las pantallas sin errores? Lo primero, siempre:

```bash
node scripts/qa-pantalla/humo.mjs "$OUT/humo"
```

**Mirar pantallas:**

```bash
MSYS_NO_PATHCONV=1 node scripts/qa-pantalla/recorre.mjs "$OUT/ver" \
  "inicio=/dashboard#Geo" "banderas=/dashboard?filtro=geografia-banderas"
```

`QA_CELULAR=1` = 390×844 táctil (sirve en todos) · `QA_TEXTO=1` imprime el texto ·
`QA_ALTO=2000` ventana alta.

**No escriben:**

| Script | Qué hace |
| --- | --- |
| `humo.mjs <dir>` | Las 7 materias, Observatorio, álbum, perfil, peques y un simulacro |
| `recorre.mjs <dir> nombre=/ruta[#clic>clic] …` | Capturas (no escribe si no se abre una aventura ni se toca un botón que guarde) |
| `ver-mision.mjs <dir> <archivo.json> [id-mision …]` | Pinta misiones con el JSON **del disco**, sin sesión. Sin ids: todas |
| `simulacros-abren.mjs <dir> [id …]` | Cada simulacro: tarjetas vacías y errores |
| `simulacros-imprimir.mjs <dir> [id …]` | PDF carta: examen, hoja y clave contra `calificar.js` |
| `banderas-album.mjs leer` / `capturas <dir>` | Álbum del perfil de pruebas |

**Escriben en el perfil de pruebas:**

| Script | Qué escribe |
| --- | --- |
| `jugar.mjs <coleccion> <dir> [id …]` | Juega aventuras completas con lo que hay en Firestore: progreso y racha |
| `simulacros-calificar.mjs <dir>` | 7 casos de calificación que ya fallaron: resultados y racha |
| `simulacros-recarga.mjs <dir>` | Recargar a media prueba no pierde respuestas: un resultado |
| `banderas-album.mjs ayer <claves>` / `borrar` | Simula otro día / borra álbum y diseños |

Lo que se acumula en «Otoniel» no estorba; el álbum se limpia con `borrar`.

## Contenido: antes y después de subirlo

1. Validador de la materia (`node _contenido/_valida.mjs`, `_geografia/_valida.mjs`,
   `node _ciencias/_valida.js`, `node _letras/_valida.js`).
2. `ver-mision.mjs` con el archivo del disco, y **mirar las capturas**. `mini-story`
   y `true-or-false` se avanzan solos; de los demás tipos se ve la primera pantalla.
3. Subirlo: skill `publicar-contenido` (o el papá en `/admin/migracion`).
4. `jugar.mjs <coleccion> <dir> <id>`: la app lee Firestore, no el disco. Un tipo sin
   solucionador sale como «sin solucionador»; si importa, se le escribe uno.

## Un flujo nuevo

Un `.mjs` en `scripts/qa-pantalla/`: `abrir()` → `ir()` → pasos → comprobar con
`conFirestore()` o `documentos()` lo que quedó en la base (no solo el letrero) →
`ctx.close()` en un `finally`. `marcador()` cuenta fallas y fija el código de salida.
El encabezado dice qué escribe.

## Dos chats a la vez

Chrome deja usar un perfil a un solo proceso, y el 5173 es de quien lo levantó.

- Mirar con `ListAgents`; si hay otro chat de ChuyMath, avisarle con `SendMessage`
  antes de cerrar nada o de correr algo que escriba (la cuenta de pruebas es la misma).
- Segundo perfil: `QA_SUFIJO=-q2` (o `-q3`) delante del comando.
- Si el servidor es del otro chat, se puede usar, sabiendo que **sirve su copia de
  trabajo a medias** (`git status`).

## Lo que sigue siendo del papá

- Si un niño **entiende** la pantalla y si le gusta.
- La voz (TTS), la música, el piano de verdad y el micrófono.
- El dedo en la tableta real, y la impresión en papel.
- Lo desplegado en Netlify: aquí se prueba el código local. La sesión es por origen,
  así que producción pediría otro inicio de sesión.

## Trampas que ya costaron

- **«`[vite]` … does not provide an export» o «Failed to reload»**: alguien está
  editando el código mientras pruebas. No es un fallo de la app: revisar `git status`,
  esperar y repetir.
- **«Tu cuenta aún no está autorizada» con la cuenta de pruebas** casi siempre es que
  Firestore no contestó (consola: «Could not reach Cloud Firestore backend»): la app
  muestra eso en vez de avisar que no hay conexión (reproducido el 2026-11-27). `ir()`
  recarga una vez y lo dice con `⚠`.
- **En flujos que escriben en serie, cambiar de ruta con `navegar()`, no con `ir()`**:
  recargar justo después de calificar dejó a Firestore sin contestar 3 de 3 veces
  (cargas sin calificar: 10 de 10 bien). Causa de fondo sin averiguar.
- **No usar `networkidle`**: Firestore y el HMR de Vite dejan conexiones abiertas.
- **Otro proyecto con Vite ocupa el 5173**: `exigirServidor()` comprueba que sea ChuyMath.
- **Sin puerto fijo, Vite brinca al 5174** y ahí no hay sesión: siempre `--strictPort`.
- **Los países del mapa no tienen id en el DOM**: se localizan por la key de React
  (`${cid}-${idx}`); en el globo hay que girarlo hasta que aparezca (ver `jugar.mjs`).
- **Bugs visuales raros en la máquina de la familia**: sospechar primero del traductor
  de Chrome. El Chrome sin ventana no traduce, así que aquí no se ven.
- **Comparar «1 de 20» por texto** también acierta con «11 de 20»: usar `\b`.

## Si algo no arranca

- **«En http://localhost:5173 no está ChuyMath»**: levantar la app (arriba).
- **«La sesión del perfil de ChuyMath venció»**: con la app levantada, que el papá abra
  `C:\Proyectos JJCG\qa-navegador\abrir-chuymath.cmd`, entre con Google como
  `contacto@carrillocm.mx` y cierre la ventana. Ese `.cmd` abre el perfil principal,
  no los `-q2`/`-q3`.
- **«ALTO: la sesión es …»**: alguien inició otra sesión en ese Chrome. No seguir;
  pedirle al papá que la cierre y entre con la de pruebas.
- **«No se pudo abrir … perfil-chuymath»**: hay una ventana de ese Chrome abierta u
  otro chat lo usa.
- **«No está playwright-core»**: `cd "C:\Proyectos JJCG\qa-navegador" && npm install playwright-core`.
