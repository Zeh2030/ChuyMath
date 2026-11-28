# ChuyMath — El Mundo de Chuy

App educativa para los niños de la casa. Nació para preparar **olimpiadas de matemáticas**
(que preguntan temas adelantados al grado: fracciones, áreas, lógica, criptoaritmética) y
hoy cubre varias materias. En pantalla se llama **«Chuy & Lucy's World»**.

Interfaz en español de México; el inglés se usa solo en la materia de inglés.

---

## ¿Qué hace?

| Materia | Qué trae |
| --- | --- |
| Matemáticas | Aventuras (cubos 3D, balanzas, criptoaritmética, fracciones, áreas, ángulos, Numberblocks…) y simulacros de olimpiada |
| English | Lecciones por nivel con juegos de vocabulario, gramática y escucha |
| Piano | Partituras con teleprompter, identificar notas y teoría |
| Ciencias | Experimentos guiados, astronomía con sistema solar 3D y un observatorio («¿Qué vemos hoy?») |
| Arte | Colorear, dibujo guiado, dibujo libre y mezcla de colores |
| Geo | Mapas y globo terráqueo; banderas con álbum, repaso y taller |
| Letras | Abecedario, sílabas, rimas y armar palabras (prelectura) |
| Modo Peques | Jueguitos para 2-5 años; en un perfil de peque, salir pide a un adulto |

Además:

- Una cuenta de Google con **varios perfiles de niño** («¿Quién va a jugar?»).
- **Simulacros** sin respuesta inmediata, con cronómetro y puntos cuando el examen los
  define, calificación al final y versión para imprimir.
- Inicio con accesos rápidos, «Mi Bóveda», franja «Continuar», racha y trofeos.
- Temas visuales, avatar y música de fondo por perfil.

El estado real de cada módulo y lo pendiente está en [PLAN_MAESTRO.md](PLAN_MAESTRO.md).

---

## Stack

React 19 · Vite 7 · Firebase (Auth con Google + Firestore) · React Router 7 · Netlify.
Para funciones concretas: three.js (3D), d3-geo (mapas), abcjs (partituras) y
astronomy-engine (cielo).

No hay servidor propio. Cómo está armado: [arquitectura.md](arquitectura.md).

---

## Correr localmente

Pide Node 20.19+ o 22.12+ y un proyecto de Firebase.

```bash
cd chuy-react-app
npm install
npm run dev        # http://localhost:5173
```

Antes de arrancar, crear `chuy-react-app/.env` (no se sube al repo) con los datos de la
app web de Firebase:

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

Con un proyecto de Firebase nuevo, además:

1. Activar el inicio de sesión con Google.
2. Cambiar el correo del administrador, que está escrito en
   `chuy-react-app/src/hooks/useAuth.jsx` y en `chuy-react-app/firestore.rules`.
3. Publicar las reglas de `firestore.rules`.
4. Subir contenido: la base empieza vacía.

Quien no sea el administrador necesita estar en la lista de autorizados
(`/admin/usuarios`).

---

## Contenido

Las preguntas y actividades son JSON en las carpetas `_*`, pero **la app lee Firestore**:
editar un archivo no cambia nada hasta subirlo, y subir contenido no requiere desplegar.

| Carpeta | Colección |
| --- | --- |
| `_contenido/` (matemáticas) | `aventuras`, `simulacros` |
| `_content/` (inglés) | `ingles` |
| `_piano/`, `_ciencias/`, `_dibujo/`, `_geografia/`, `_letras/`, `_peques/` | la del mismo nombre, sin `_` |

**Desde el repo** (con respaldo y ensayo antes de escribir):

```bash
cd scripts/publicar-contenido && npm install && cd ../..    # una vez

node scripts/publicar-contenido/contenido.mjs estado               # disco vs Firestore
node scripts/publicar-contenido/contenido.mjs subir <archivo>      # ensayo
node scripts/publicar-contenido/contenido.mjs subir <archivo> --aplicar
```

Escribir pide una llave de servicio de Firebase **guardada fuera del repo** (su ruta se
indica con la variable `CHUYMATH_CREDENCIAL`). Detalle en
[la skill publicar-contenido](.claude/skills/publicar-contenido/SKILL.md).

**Desde la app:** `/admin/migracion`, elegir la colección, cargar o pegar el JSON y migrar.

**Validadores** (solo estas cuatro materias tienen):

```bash
node _contenido/_valida.mjs      # matemáticas
node _ciencias/_valida.js
node _geografia/_valida.mjs      # con --red prueba también las imágenes
node _letras/_valida.js
```

---

## Despliegue

Netlify construye `chuy-react-app/` en cada push a `main` ([netlify.toml](netlify.toml)).
La rama local es `master`:

```bash
git push origin master:main
```

Solo los cambios de la app necesitan desplegarse.

---

## Documentación

| Documento | Para qué |
| --- | --- |
| [PLAN_MAESTRO.md](PLAN_MAESTRO.md) | Estado de cada módulo y pendientes |
| [arquitectura.md](arquitectura.md) | Cómo está armada la app |
| [CLAUDE.md](CLAUDE.md) | Reglas de trabajo y trampas conocidas |
| `PROGRAMA_*.md` junto a cada carpeta de contenido | Temario de cada materia |

Los demás documentos de la raíz (análisis de interfaz, informes, planes sueltos e
`INSTRUCCIONES_SIMULACRO.md`), igual que `main.js` y `portal.css`, son de etapas
anteriores y no describen la app actual.

---

## A futuro

Es un proyecto familiar. Ya soporta varias cuentas y perfiles; para abrirlo a otras
familias faltaría al menos registro por su cuenta, separar los datos de cada familia, un
panel para los papás, pagos y lo legal (incluidas las licencias de lo que hoy es de uso
personal).
