# Arquitectura de ChuyMath

Cómo está armada la app **hoy** (revisado contra el código el 2026-11-28). El estado de
cada módulo y los pendientes viven en [PLAN_MAESTRO.md](PLAN_MAESTRO.md); las reglas de
trabajo y las trampas, en [CLAUDE.md](CLAUDE.md). Si este documento y el código no
coinciden, manda el código.

---

## 1. De un vistazo

```
 JSON en las carpetas _*  ──(scripts/publicar-contenido  o  /admin/migracion)──┐
                                                                               ▼
 Navegador (SPA React) ◄──── contenido, perfiles y progreso ────►  Firebase (Auth + Firestore)
        ▲
        └── archivos estáticos desde Netlify
```

- Una sola aplicación de página única, sin servidor propio.
- El **contenido es dato**, no código: no entra en el build.
- Hay **un solo proyecto de Firebase y es producción**. No existe entorno de pruebas.

---

## 2. Stack

| Capa | Qué se usa |
| --- | --- |
| Interfaz | React 19, JavaScript, React Router 7, CSS por componente más estilos globales |
| Build | Vite 7, ESLint 9 |
| Datos y sesión | Firebase 12: Authentication (Google) y Firestore |
| Hosting | Netlify |
| 3D | three.js (solo geometría hecha por código) |
| Mapas | d3-geo, topojson-client, world-atlas, us-atlas |
| Música | abcjs (partituras) |
| Cielo | astronomy-engine (observatorio) |
| Iconos | Emojis y SVG propios (`react-icons` está instalado, pero no se usa) |

---

## 3. El repositorio

```
chuy-react-app/          La aplicación
  src/
    pages/               Una por ruta (DibujarHub y LetrasHub se usan dentro de Peques)
    components/
      aventura/          MisionRenderer y un componente por tipo de juego (tipos/)
      dashboard/         Banner del perfil y ExplorarTab (Accesos Rápidos / Mi Bóveda)
      layout/            Header, PageWrapper (fondos por tema), selector de materia…
      audio/ banderas/ imprimir/ piano/ simulacro/ ui/
    hooks/               Sesión y perfiles (useAuth), perfil en vivo, pantalla, banderas
    utils/               Lógica sin interfaz: calificar, preparar contenido, temario, racha…
    data/                Catálogos fijos: países, música, observatorio, tipos de juego
    services/firebase.js Inicialización de Firebase (lee las VITE_FIREBASE_*)
    styles/              global.css y themes.css
  public/                Dibujos SVG, imágenes, logotipo y manifest
  firestore.rules        Reglas de seguridad
_contenido/ _content/ _piano/ _ciencias/ _dibujo/ _geografia/ _letras/ _peques/
                         Contenido (JSON), programas y validadores de cada materia
scripts/
  publicar-contenido/    Disco ↔ Firestore y publicación de reglas
  qa-pantalla/           Pruebas en pantalla con el navegador sin ventana
  revisar-contenido/     Revisión de claves y preguntas
.claude/                 Skills y permisos para Claude Code
```

---

## 4. La aplicación

### Rutas (`src/App.jsx`)

| Ruta | Pantalla | Pide |
| --- | --- | --- |
| `/login` | Entrada con Google | — |
| `/elegir-perfil` | «¿Quién va a jugar?» | cuenta |
| `/dashboard` | Inicio por materia | cuenta y perfil |
| `/peques` | Modo Peques | cuenta y perfil |
| `/aventura/:fecha` | Aventura o actividad (el parámetro es el id) | cuenta y perfil |
| `/simulacro/:id` | Examen | cuenta y perfil |
| `/simulacro/:id/imprimir` | Examen en papel | cuenta y perfil |
| `/perfil` | Nombre, avatar y tema | cuenta y perfil |
| `/observatorio` | Qué se ve hoy en el cielo | cuenta y perfil |
| `/banderas/album`, `/repaso`, `/taller` | Banderas | cuenta y perfil |
| `/admin/migracion`, `/admin/usuarios` | Subir contenido y autorizar cuentas | cuenta |

Las rutas de administración solo exigen sesión en la interfaz: **quien impide escribir son
las reglas de Firestore**.

Un perfil `esPeque` que llega a `/dashboard` se manda a `/peques`.

### Estado

- **Global:** solo `AuthProvider` (`hooks/useAuth.jsx`): sesión, perfiles de la cuenta
  (en vivo) y perfil activo.
- **Del servidor:** cada pantalla lee Firestore directamente; el inicio sigue el
  documento del perfil en vivo (`hooks/useProfile.jsx`).
- **Local:** estado de React en cada componente.

### Carga diferida

Se cargan aparte las pantallas y piezas pesadas: observatorio, impresión de simulacros,
banderas (álbum, repaso, taller), piano, explorador de mapas y las dos escenas 3D.

---

## 5. Cuentas y perfiles

1. El adulto entra con Google.
2. Debe ser el administrador o tener su correo en `whitelist`.
3. La primera vez se crea `accounts/{uid}`.
4. De esa cuenta cuelgan los perfiles de niño (`profiles/{id}` con `ownerUid`), que se
   crean desde «¿Quién va a jugar?».
5. El perfil activo se recuerda por dispositivo (localStorage).

Un perfil antiguo con id igual al `uid` y sin `ownerUid` se adopta solo al entrar. Sin
conexión, la app lo dice así en lugar de «cuenta no autorizada».

`esPeque` cambia por dónde arranca la app; `esAdulto` hoy solo decide con qué pista abre
Piano.

---

## 6. Firestore

### Colecciones

| Colección | Documento | Qué guarda |
| --- | --- | --- |
| `accounts` | uid | La cuenta del adulto |
| `profiles` | id del perfil | Cada niño y todo su progreso |
| `whitelist` | correo en minúsculas | Cuentas autorizadas |
| `admins` | uid | Administradores extra (solo la usan las reglas) |
| `aventuras`, `simulacros` | id | Matemáticas |
| `ingles`, `piano`, `ciencias`, `dibujo`, `geografia`, `letras` | id | Una materia cada una |
| `peques` | id | Tarjetas de Modo Peques |

### El documento de un perfil

| Campos | Para qué |
| --- | --- |
| `ownerUid`, `nombre`, `avatar`, `tema`, `edad`, `esPeque`, `esAdulto` | Quién es |
| `musicaFondo`, `musicaFondoPista` | Música |
| `racha`, `ultimaVisita` | Racha de días |
| `aventurasProgreso.<id>` | `status` (`iniciado`, `casi`, `completado`), `vecesCompletado` y `fecha` |
| `misionesCompletadas` | Bitácora de lo terminado |
| `simulacros` | Un resultado por intento: aciertos, total, porcentaje, fecha y, si aplica, puntos y segundos |
| `banderasColeccion`, `banderasPropias` | Álbum y banderas diseñadas |

**El progreso se liga al id del contenido.** Cambiar un id lo convierte en algo nuevo.

### Forma del contenido

La define `utils/prepararContenido.js`, que usan tanto `/admin/migracion` como los
scripts:

- **Aventuras y actividades:** `id`, `titulo`, `misiones[]`; cada misión trae `id`,
  `tipo` y sus datos. Matemáticas no lleva `materia`; las demás sí.
- **Simulacros:** se aplanan a `problemas[]`, con `grado`, `tiempo_minutos` y
  `puntos_por_acierto` opcionales.
- **Peques:** tarjetas con `titulo`, `emoji`, `color`, `orden`, `kind` y una `mision`.

Firestore no admite un arreglo dentro de otro.

### Reglas (`chuy-react-app/firestore.rules`)

- `accounts` y `profiles`: su dueño o un administrador.
- `whitelist`: cada quien lee su entrada; listar y escribir, solo administrador.
- Contenido: leer pide sesión iniciada; escribir, administrador.
- Quedan bloques de colecciones antiguas que la app ya no lee.

Publicarlas: `node scripts/publicar-contenido/reglas.mjs` (ver la skill
`publicar-contenido`).

---

## 7. Del JSON a la pantalla

```
archivo JSON → prepararDocumento → Firestore → ExplorarTab (tarjetas)
             → Aventura / Simulacro / Peques → MisionRenderer → components/aventura/tipos/
```

- El inicio descarga **solo la colección de la materia abierta, más `simulacros`**
  (`utils/materiaContent.js`).
- `pages/Aventura.jsx` busca el id colección por colección (aventuras, ingles, piano,
  ciencias, dibujo, geografia, letras): **un id debe ser único entre todas**.
- `MisionRenderer` elige el componente según `tipo` y envuelve cada misión en un
  `ErrorBoundary`.

### Tipos de juego

El grupo dice dónde nació cada uno; varios se usan en más de una materia.

| Grupo | `tipo` |
| --- | --- |
| Matemáticas | `opcion-multiple`, `operaciones`, `secuencia`, `tabla-doble-entrada`, `conteo-figuras`, `criptoaritmetica`, `balanza-logica`, `desarrollo-cubos`, `navegacion-mapa`, `palabra-del-dia`, `numberblocks-constructor`, `lienzo-dibujo`, `kakooma`, `area-constructor`, `fraccion-explorer`, `fraccion-operaciones`, `angulo-explorer` |
| Idioma | `word-bank`, `verb-conjugator`, `true-or-false`, `fill-the-gap`, `tap-the-pairs`, `sentence-transform`, `image-picker`, `word-scramble`, `listen-and-type`, `mini-story` |
| Piano | `piano-prompter`, `identifica-nota` |
| Ciencias | `experimento-guia`, `sistema-solar` |
| Arte | `colorear`, `dibujo-guiado`, `dibujo-libre`, `mezclador-colores` |
| Geografía | `explorador-mapa`, `pinta-bandera`, `bandera-escondida` |
| Letras | `abecedario`, `letra-quiz`, `silabas`, `rimas`, `arma-la-palabra` |
| Peques | `tap-and-celebrate`, `cual-es-diferente`, `memoria`, `relaciona-sombras`, `contar`, `que-sigue`, `tamanos`, `mas-menos`, `formas` |

Los componentes de idioma que se reutilizan en otras materias reciben `materia`, para
saber si el texto (y la voz) es inglés o español.

Un tipo nuevo se registra en varios sitios: la lista está en la skill `cerrar-funcion` §1.

### Simulacros

Cada problema se pinta con el mismo `MisionRenderer` en `modoSimulacro` (sin respuesta
inmediata). Califica `utils/calificar.js`, la misma función que usan los validadores.
Las respuestas sin calificar se quedan como borrador en el dispositivo; al calificar se
guarda el resultado en el perfil. La versión de papel la dibuja
`components/imprimir/PreguntaImpresa.jsx`.

---

## 8. Lo que se queda en el dispositivo

En localStorage, sin sincronizar entre aparatos:

- Perfil activo y última materia de cada perfil.
- Borradores de simulacro (respuestas, fecha y hora de inicio).
- El último dibujo de cada actividad.
- Preferencias de piano (metrónomo, teclado) y del observatorio (modo rojo) y su caché
  del clima.

**No hay modo sin conexión:** no hay service worker ni caché persistente de Firestore. El
manifest solo permite instalarla como icono.

---

## 9. Servicios externos

| Servicio | Para qué |
| --- | --- |
| Firebase Storage | Música de fondo, por enlace directo (`data/musicaFondo.js`) |
| flagcdn.com | Imágenes de banderas |
| Wikimedia Commons | Fotografías |
| Open-Meteo | Pronóstico del observatorio (recibe las coordenadas del sitio de observación) |
| paulrosen.github.io | Sonidos de instrumento para abcjs |
| Voz del navegador (`speechSynthesis`) | Lectura en voz alta y dictados |

---

## 10. Despliegue

- Netlify construye `chuy-react-app/` (`npm run build`, publica `dist`) con cada push a
  `main`; todas las rutas caen en `index.html`.
- La rama local es `master`: `git push origin master:main`.
- **No agregar `ignore` a `netlify.toml`** (el porqué está en el archivo).
- Cada despliegue gasta créditos: se agrupan los push.
- Contenido y reglas no pasan por Netlify.

---

## 11. Cómo se comprueba

No hay pruebas automáticas ni integración continua. Se comprueba con:

- `npm run build` y ESLint sobre los archivos tocados.
- Validadores de matemáticas, ciencias, geografía y letras.
- `scripts/qa-pantalla/`: abre y juega la app en Chrome con la cuenta de pruebas.
- `scripts/revisar-contenido/`: revisión a ciegas de las claves.

Ni el lint ni el build detectan un componente usado en JSX sin importar: hay que abrir la
pantalla. La lista de salida completa es la skill `cerrar-funcion`.

---

## 12. Criterios de diseño

- **Primero los niños:** botones grandes, respuesta visual clara, español de México.
- **Un solo lugar para cada regla:** cómo se guarda (`prepararContenido`) y cómo se
  califica (`calificar`).
- **Temas** con variables en `styles/themes.css`; un tema nuevo se registra en cuatro
  sitios ([PLAN_MAESTRO.md](PLAN_MAESTRO.md) §2).
- **Texto que no debe traducirse** (letras, sílabas) lleva `translate="no"`.
- `Dashboard.css` y `Dashboard.enhanced.css` traen estilos globales de los que dependen
  otras pantallas.
