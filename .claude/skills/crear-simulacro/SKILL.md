---
name: crear-simulacro
description: Genera un nuevo archivo JSON de simulacro para ChuyMath
argument-hint: "[tema] [grado] [cantidad de problemas]"
---

Genera un nuevo archivo JSON de simulacro para la aplicación ChuyMath.

El usuario proporcionará: $ARGUMENTS

Genera un simulacro completo siguiendo estas reglas:

### Estructura del JSON

```json
{
  "id": "simulador-[tema]-[numero]",
  "titulo": "Título descriptivo del simulacro",
  "descripcion": "Descripción breve del simulacro.",
  "problemas": []
}
```

### Tipos de problemas soportados

#### 1. Opción múltiple (texto)
```json
{
  "id": "problema-N",
  "tipo": "opcion-multiple",
  "pregunta": "Texto de la pregunta",
  "opciones": ["opción1", "opción2", "opción3", "opción4", "opción5"],
  "respuesta": "INDICE_BASE_0",
  "explicacion_correcta": "Retroalimentación positiva cuando acierta",
  "explicacion_incorrecta": "Explicación de por qué la respuesta correcta es esa"
}
```

#### 2. Opción múltiple con imágenes SVG
```json
{
  "id": "problema-N",
  "tipo": "opcion-multiple",
  "pregunta": "Texto de la pregunta",
  "imagen": "<svg>...</svg>",
  "opciones_son_imagenes": true,
  "opciones": ["<svg>...</svg>", "<svg>...</svg>", ...],
  "respuesta": "INDICE_BASE_0",
  "explicacion_correcta": "...",
  "explicacion_incorrecta": "..."
}
```

#### 3. Navegación en mapa
```json
{
  "id": "problema-N",
  "tipo": "navegacion-mapa",
  "pregunta": "Texto describiendo movimientos en un mapa",
  "configuracion_mapa": {
    "columnas": 10,
    "filas": 8,
    "punto_inicio": {"fila": 3, "columna": 6, "icono": "🏠"},
    "puntos_interes": [
      {"nombre": "Lugar", "fila": 6, "columna": 4, "icono": "📚"}
    ],
    "movimientos": ["sur", "sur", "oeste"],
    "respuesta_correcta": "Nombre del lugar destino"
  }
}
```

#### Otros tipos (olimpiada)
El motor también soporta `balanza-logica`, `criptoaritmetica`, `desarrollo-cubos`, `operaciones`, `palabra-del-dia`, `conteo-figuras`, `secuencia` y `tabla-doble-entrada` (ver `chuy-react-app/src/pages/Simulacro.jsx`). Para usarlos, copia la estructura de un ejemplo real: `_contenido/simulacros/simulador-balanza-1.json`, `simulador-criptoaritmetica-1.json`, `simulador-cubos-1.json`.

### Reglas de generación

1. **Campo `respuesta`**: Es un STRING con el ÍNDICE base 0 de la opción correcta en el array `opciones`. Ejemplo: si la respuesta correcta es la tercera opción, `"respuesta": "2"`.
2. **Cantidad de problemas**: Genera entre 10 y 20 problemas por simulacro.
3. **Variedad**: Mezcla diferentes tipos de problemas. Prioriza `opcion-multiple` pero incluye al menos 1 problema de otro tipo si es apropiado.
4. **Opciones**: Cada problema debe tener exactamente 5 opciones (para opcion-multiple).
5. **Explicaciones**: Incluye `explicacion_correcta` y `explicacion_incorrecta` en cada problema, con tono amigable y motivador (es para niños).
6. **SVG**: Si usas imágenes SVG, deben ser inline, simples, y usar viewBox. No usar comillas dobles dentro del SVG (usar comillas simples).
7. **ID del simulacro**: Formato `simulador-[tema]-[numero]`. Ejemplo: `simulador-fracciones-1`.
8. **Nivel**: Adapta la dificultad al grado escolar indicado (primaria, 1ro-6to grado).

### Ubicación del archivo

Guarda el JSON en: `_contenido/simulacros/[id-del-simulacro].json`

### Después de crear

1. Correr `node _contenido/_valida.mjs` y corregir hasta que pase.
2. Revisarlo con la skill `revisar-contenido`: las claves se comprueban a ciegas (tú lo
   escribiste, así que no cuentas como revisor).
3. Publicar con la skill `publicar-contenido` (ensayo, el sí del usuario y `--aplicar`).
   Sin llave de servicio, el usuario lo sube en `/admin/migracion` → "Simulacro".
4. Decirle que queda en `_contenido/simulacros/` y se abre en `/simulacro/[id-del-simulacro]`.
