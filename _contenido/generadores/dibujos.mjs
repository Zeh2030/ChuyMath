// Dibujos SVG en línea (comillas simples) para los generadores de contenido de mate.
// Los usan filtro3.mjs y entrenamiento-olimpico.mjs.

export const svg = (w, h, cuerpo, ancho = w) =>
  `<svg viewBox='0 0 ${w} ${h}' width='${ancho}' xmlns='http://www.w3.org/2000/svg' font-family='sans-serif'>${cuerpo}</svg>`;

export const triangulo = (base, altura) => svg(240, 165,
  `<polygon points='20,135 220,135 120,20' fill='#fff3c4' stroke='#333' stroke-width='2.5'/>` +
  `<line x1='120' y1='20' x2='120' y2='135' stroke='#333' stroke-width='1.5' stroke-dasharray='6 4'/>` +
  `<rect x='120' y='123' width='12' height='12' fill='none' stroke='#333' stroke-width='1'/>` +
  // Abajo, donde el triángulo es ancho: más arriba la etiqueta pisaba el lado derecho
  `<text x='125' y='117' font-size='12.5'>h = ${altura} cm</text>` +
  `<text x='120' y='158' font-size='15' text-anchor='middle'>${base} cm</text>`, 260);

export const rectangulo = (largo, alto) => svg(240, 130,
  `<rect x='20' y='15' width='170' height='70' fill='#e3dc4a' stroke='#333' stroke-width='2.5'/>` +
  `<text x='198' y='55' font-size='15'>${alto} cm</text>` +
  `<text x='105' y='108' font-size='15' text-anchor='middle'>${largo} cm</text>`, 240);

// Figura en L: 8 de ancho × 6 de alto, sin la esquina de arriba a la derecha (3 × 2)
// Etiquetas sin encimarse: «2 cm» dentro de la figura junto al escalón y «3 cm» arriba
// del escalón, en la esquina vacía; margen a la izquierda para «6 cm» (P034 de la revisión).
export const figuraL = () => svg(290, 200,
  `<polygon points='60,30 160,30 160,70 220,70 220,150 60,150' fill='#cfe8ff' stroke='#333' stroke-width='2.5'/>` +
  `<text x='140' y='172' font-size='14' text-anchor='middle'>8 cm</text>` +
  `<text x='54' y='95' font-size='14' text-anchor='end'>6 cm</text>` +
  `<text x='110' y='22' font-size='14' text-anchor='middle'>5 cm</text>` +
  `<text x='154' y='55' font-size='14' text-anchor='end'>2 cm</text>` +
  `<text x='190' y='62' font-size='14' text-anchor='middle'>3 cm</text>` +
  `<text x='226' y='115' font-size='14'>4 cm</text>`, 290);

// Rectángulo con techo triangular; las medidas solo cambian las etiquetas, no el dibujo.
export const casita = (ancho = 8, alto = 5, techo = 3) => svg(240, 210,
  `<polygon points='40,80 200,80 120,30' fill='#ffd6a5' stroke='#333' stroke-width='2.5'/>` +
  `<rect x='40' y='80' width='160' height='100' fill='#fff3c4' stroke='#333' stroke-width='2.5'/>` +
  `<line x1='120' y1='30' x2='120' y2='80' stroke='#333' stroke-width='1.5' stroke-dasharray='5 4'/>` +
  `<text x='126' y='62' font-size='13'>${techo} cm</text>` +
  `<text x='120' y='200' font-size='14' text-anchor='middle'>${ancho} cm</text>` +
  `<text x='206' y='135' font-size='14'>${alto} cm</text>`, 240);

export const tresCuadrados = () => svg(260, 110,
  [0, 1, 2].map(i => `<rect x='${20 + i * 70}' y='15' width='70' height='70' fill='#d7f5d0' stroke='#333' stroke-width='2.5'/>`).join('') +
  `<text x='55' y='104' font-size='14' text-anchor='middle'>4 cm</text>`, 260);

// Gusano: cabeza + 1 a 4 círculos pegados a ella ('g' gris, 'w' blanco)
export const gusano = (colores) => svg(Math.max(300, 95 + (colores.length - 1) * 50 + 35), 130,
  colores.map((c, i) => `<circle cx='${95 + (colores.length - 1 - i) * 50}' cy='70' r='24' fill='${c === 'g' ? '#9e9e9e' : '#ffffff'}' stroke='#333' stroke-width='2.5'/>`).join('') +
  `<circle cx='42' cy='58' r='22' fill='#ffffff' stroke='#333' stroke-width='2.5'/>` +
  `<circle cx='35' cy='52' r='3'/><circle cx='50' cy='52' r='3'/>` +
  `<path d='M34 66 Q42 72 50 66' fill='none' stroke='#333' stroke-width='2'/>` +
  `<line x1='35' y1='37' x2='28' y2='18' stroke='#333' stroke-width='2'/><line x1='50' y1='37' x2='56' y2='18' stroke='#333' stroke-width='2'/>`, Math.min(300 + Math.max(0, colores.length - 4) * 50, 360));

// Cuadrícula 3×3 de sumas: dados = matriz con número o null; el centro va en azul.
export const cuadricula = (dados, sumasFila, sumasCol) => {
  const X = [40, 100, 160], Y = [30, 90, 150];
  let s = '';
  for (let f = 0; f < 3; f++) {
    for (let c = 0; c < 3; c++) {
      const centro = f === 1 && c === 1;
      s += `<circle cx='${X[c]}' cy='${Y[f]}' r='18' fill='${centro ? '#1f5f8b' : '#ffffff'}' stroke='#333' stroke-width='2'/>`;
      if (dados[f][c] !== null) s += `<text x='${X[c]}' y='${Y[f] + 6}' font-size='18' text-anchor='middle' font-weight='bold'>${dados[f][c]}</text>`;
      if (c < 2) s += `<text x='${X[c] + 30}' y='${Y[f] + 6}' font-size='18' text-anchor='middle'>+</text>`;
      if (f < 2) s += `<text x='${X[c]}' y='${Y[f] + 36}' font-size='18' text-anchor='middle'>+</text>`;
    }
    s += `<text x='192' y='${Y[f] + 6}' font-size='18'>= ${sumasFila[f]}</text>`;
  }
  for (let c = 0; c < 3; c++) {
    s += `<text x='${X[c]}' y='190' font-size='18' text-anchor='middle'>=</text>`;
    s += `<text x='${X[c]}' y='212' font-size='18' text-anchor='middle' font-weight='bold'>${sumasCol[c]}</text>`;
  }
  return svg(250, 222, s, 250);
};

// Paquetes (cajas, bolsas, sobres) y piezas sueltas a cada lado
export const paquetes = (izq, der, nombre) => {
  const lado = (x0, { paquetes: n, sueltos }) => {
    let s = '', x = x0;
    for (let i = 0; i < n; i++, x += 46) {
      s += `<rect x='${x}' y='20' width='38' height='44' rx='4' fill='#f5e6c8' stroke='#333' stroke-width='2'/>` +
           `<text x='${x + 19}' y='47' font-size='11' text-anchor='middle'>${nombre}</text>`;
    }
    for (let i = 0; i < sueltos; i++, x += 9) s += `<rect x='${x}' y='26' width='6' height='38' rx='3' fill='#4a90d9' stroke='#333' stroke-width='1'/>`;
    return [s, x];
  };
  const [si, xi] = lado(10, izq);
  const [sd, xd] = lado(xi + 50, der);
  return svg(xd + 10, 84, si + `<text x='${xi + 20}' y='50' font-size='22' text-anchor='middle'>=</text>` + sd, Math.min(xd + 10, 560));
};

// Figuras de conteo de triángulos: segmentos en coordenadas del SVG
export const figuraSegmentos = (segs, w, h, ancho = 220) => svg(w, h,
  segs.map(([[x1, y1], [x2, y2]]) => `<line x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}' stroke='#d0453a' stroke-width='2.5' stroke-linecap='round'/>`).join(''), ancho);

export const tabla = (enc, filas) =>
  `<table><tr>${enc.map(t => `<th>${t}</th>`).join('')}</tr>${filas.map(f => `<tr>${f.map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}</table>`;


// ---------- Para las aventuras de entrenamiento ----------

// SVG como data: URI, para los párrafos de mini-story (usan <img src>, no SVG en línea).
export const dataUri = (svgTexto) => `data:image/svg+xml;utf8,${encodeURIComponent(svgTexto)}`;

// Rectángulo en cuadrícula (cols × filas cuadritos), con su diagonal si se pide.
export const cuadriculaRect = (cols, filas, { diagonal = false } = {}) => {
  const L = 26, x0 = 20, y0 = 15;
  let s = `<rect x='${x0}' y='${y0}' width='${cols * L}' height='${filas * L}' fill='#e3f2fd' stroke='#333' stroke-width='2.5'/>`;
  for (let c = 1; c < cols; c++) s += `<line x1='${x0 + c * L}' y1='${y0}' x2='${x0 + c * L}' y2='${y0 + filas * L}' stroke='#90a4ae' stroke-width='1'/>`;
  for (let f = 1; f < filas; f++) s += `<line x1='${x0}' y1='${y0 + f * L}' x2='${x0 + cols * L}' y2='${y0 + f * L}' stroke='#90a4ae' stroke-width='1'/>`;
  if (diagonal) {
    s += `<polygon points='${x0},${y0 + filas * L} ${x0 + cols * L},${y0 + filas * L} ${x0 + cols * L},${y0}' fill='#ffcc80' fill-opacity='0.55'/>` +
         `<line x1='${x0}' y1='${y0 + filas * L}' x2='${x0 + cols * L}' y2='${y0}' stroke='#d0453a' stroke-width='3'/>`;
  }
  s += `<text x='${x0 + cols * L / 2}' y='${y0 + filas * L + 20}' font-size='14' text-anchor='middle'>${cols}</text>` +
       `<text x='${x0 + cols * L + 8}' y='${y0 + filas * L / 2 + 5}' font-size='14'>${filas}</text>`;
  return svg(x0 + cols * L + 40, y0 + filas * L + 30, s, Math.min(x0 + cols * L + 40, 320));
};

// Triángulo con la punta fuera del centro, dentro del rectángulo de su misma base y altura.
export const trianguloEnRectangulo = (base, altura) => svg(260, 170,
  `<rect x='20' y='15' width='200' height='120' fill='none' stroke='#555' stroke-width='2' stroke-dasharray='7 5'/>` +
  `<polygon points='20,135 220,135 80,15' fill='#fff3c4' stroke='#333' stroke-width='2.5'/>` +
  `<line x1='80' y1='15' x2='80' y2='135' stroke='#333' stroke-width='1.5' stroke-dasharray='5 4'/>` +
  `<text x='86' y='112' font-size='13'>altura ${altura} cm</text>` +
  `<text x='120' y='157' font-size='14' text-anchor='middle'>base ${base} cm</text>`, 260);

// Árbol de combinaciones: cada elemento de `primero` se une con cada uno de `segundo`.
export const arbol = (primero, segundo) => {
  const fila = 34, alto = primero.length * segundo.length * fila + 10;
  let s = '', y = 22;
  primero.forEach((a) => {
    const yA = y + ((segundo.length - 1) * fila) / 2;
    s += `<text x='15' y='${yA + 5}' font-size='15' font-weight='bold'>${a}</text>`;
    segundo.forEach((b) => {
      s += `<line x1='120' y1='${yA}' x2='175' y2='${y}' stroke='#555' stroke-width='1.5'/>` +
           `<text x='182' y='${y + 5}' font-size='15'>${b}</text>`;
      y += fila;
    });
  });
  return svg(300, alto, s, 300);
};

// Todas las filas posibles con `nombres` (sin repetir), agrupadas por quién va primero.
// Con `soloPrimero` dibuja solo las filas que empiezan con ese nombre.
export const filasPosibles = (nombres, soloPrimero = null) => {
  const perm = (xs) => xs.length <= 1 ? [xs] : xs.flatMap((x, i) => perm([...xs.slice(0, i), ...xs.slice(i + 1)]).map(r => [x, ...r]));
  const filas = perm(nombres).filter(f => !soloPrimero || f[0] === soloPrimero);
  const fila = 30, anchoCaja = 62, x0 = 70, encabezado = 26;
  let s = ['1.º', '2.º', '3.º'].slice(0, nombres.length)
    .map((t, j) => `<text x='${x0 + j * (anchoCaja + 8) + anchoCaja / 2}' y='18' font-size='13' text-anchor='middle' font-weight='bold'>${t}</text>`).join('');
  filas.forEach((f, i) => {
    const y = encabezado + i * fila + Math.floor(i / (filas.length / (soloPrimero ? 1 : nombres.length))) * 10;
    s += `<text x='10' y='${y + 19}' font-size='13'>Fila ${i + 1}</text>`;
    f.forEach((n, j) => {
      const x = x0 + j * (anchoCaja + 8);
      s += `<rect x='${x}' y='${y}' width='${anchoCaja}' height='${fila - 6}' rx='6' fill='${j === 0 ? '#fff3c4' : '#ffffff'}' stroke='#333' stroke-width='1.5'/>` +
           `<text x='${x + anchoCaja / 2}' y='${y + 17}' font-size='14' text-anchor='middle'>${n}</text>`;
    });
  });
  const w = x0 + nombres.length * (anchoCaja + 8) + 10;
  const h = encabezado + filas.length * fila + (soloPrimero ? 0 : (nombres.length - 1) * 10) + 6;
  return svg(w, h, s, Math.min(w, 300));
};

// Niños (o equipos) en círculo; `lineas` = pares [i, j] que ya se saludaron. 'todas' = todos los pares.
export const saludos = (nombres, lineas = []) => {
  const n = nombres.length, cx = 150, cy = 115, r = 82;
  const p = nombres.map((_, i) => [cx + r * Math.sin((2 * Math.PI * i) / n), cy - r * Math.cos((2 * Math.PI * i) / n)]);
  const pares = lineas === 'todas' ? nombres.flatMap((_, i) => nombres.map((_, j) => [i, j]).filter(([a, b]) => a < b)) : lineas;
  let s = pares.map(([a, b]) => `<line x1='${p[a][0].toFixed(1)}' y1='${p[a][1].toFixed(1)}' x2='${p[b][0].toFixed(1)}' y2='${p[b][1].toFixed(1)}' stroke='#d0453a' stroke-width='2.5'/>`).join('');
  p.forEach(([x, y], i) => {
    s += `<circle cx='${x.toFixed(1)}' cy='${y.toFixed(1)}' r='20' fill='#fff3c4' stroke='#333' stroke-width='2'/>` +
         `<text x='${x.toFixed(1)}' y='${(y + 5).toFixed(1)}' font-size='13' text-anchor='middle'>${nombres[i]}</text>`;
  });
  return svg(300, 230, s, 280);
};

// Mapa de caminos: A → B con `n1` caminos y B → C con `n2` caminos.
export const caminos = (a, b, c, n1, n2) => {
  const Y = 105;
  const curva = (x1, x2, k, n) => {
    const dy = (k - (n - 1) / 2) * 110;
    return `<path d='M${x1} ${Y} Q${(x1 + x2) / 2} ${Y + dy} ${x2} ${Y}' fill='none' stroke='#555' stroke-width='3'/>`;
  };
  let s = '';
  for (let k = 0; k < n1; k++) s += curva(45, 205, k, n1);
  for (let k = 0; k < n2; k++) s += curva(205, 365, k, n2);
  [[45, a], [205, b], [365, c]].forEach(([x, t]) => {
    s += `<circle cx='${x}' cy='${Y}' r='32' fill='#e3f2fd' stroke='#333' stroke-width='2'/>` +
         `<text x='${x}' y='${Y + 5}' font-size='13' text-anchor='middle' font-weight='bold'>${t}</text>`;
  });
  return svg(410, 210, s, 380);
};

// ---------- Ordenar pistas ----------

// Tiras de lugares, una debajo de otra: { letrero, nombres, unidos }. '' = vacío;
// `unidos` = [desde, hasta] (base 0) marca con una llave roja lo que va pegado.
export const tiras = (casos) => {
  const W = 60, x0 = casos.some(c => c.letrero) ? 86 : 12, PASO = 56;
  const s = casos.map(({ letrero = '', nombres, unidos }, k) => {
    const y = 24 + k * PASO;
    return `<text x='8' y='${y + 24}' font-size='14' font-weight='bold'>${letrero}</text>` +
      nombres.map((n, i) => {
        const x = x0 + i * (W + 6);
        return (k ? '' : `<text x='${x + W / 2}' y='16' font-size='14' text-anchor='middle' font-weight='bold'>${i + 1}</text>`) +
          `<rect x='${x}' y='${y}' width='${W}' height='38' rx='6' fill='${n ? '#fff3c4' : '#ffffff'}' stroke='#333' stroke-width='2'/>` +
          `<text x='${x + W / 2}' y='${y + 24}' font-size='14' text-anchor='middle'>${n}</text>`;
      }).join('') +
      (unidos ? `<path d='M${x0 + unidos[0] * (W + 6)} ${y + 41} v6 H${x0 + unidos[1] * (W + 6) + W} v-6' fill='none' stroke='#d0453a' stroke-width='2.5'/>` : '');
  }).join('');
  const w = x0 + Math.max(...casos.map(c => c.nombres.length)) * (W + 6) + 6;
  return svg(w, 24 + casos.length * PASO, s, Math.min(w, 360));
};

// Fila de niños: `total` círculos; el marcado (base 0) lleva su nombre.
export const filaNinos = (total, marcado, nombre) => {
  const w = 68 + (total - 1) * 46;
  const s = Array.from({ length: total }, (_, i) => `<circle cx='${34 + i * 46}' cy='48' r='17' fill='${i === marcado ? '#ffcc80' : '#e3f2fd'}' stroke='#333' stroke-width='2'/>`).join('') +
    `<text x='${34 + marcado * 46}' y='22' font-size='14' text-anchor='middle' font-weight='bold'>${nombre}</text>` +
    `<text x='8' y='86' font-size='13'>Adelante</text><text x='${w - 8}' y='86' font-size='13' text-anchor='end'>Atrás</text>`;
  return svg(w, 94, s, Math.min(w, 360));
};

// Mesa redonda vista desde arriba, sillas numeradas en el sentido del reloj.
export const mesa = (n) => {
  const cx = 130, cy = 120, r = 86;
  let s = `<circle cx='${cx}' cy='${cy}' r='54' fill='#ffe0b2' stroke='#333' stroke-width='2.5'/><text x='${cx}' y='${cy + 5}' font-size='14' text-anchor='middle'>Mesa</text>`;
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n, x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
    s += `<circle cx='${x.toFixed(1)}' cy='${y.toFixed(1)}' r='21' fill='#ffffff' stroke='#333' stroke-width='2'/>` +
         `<text x='${x.toFixed(1)}' y='${(y + 6).toFixed(1)}' font-size='17' font-weight='bold' text-anchor='middle'>${i + 1}</text>`;
  }
  return svg(260, 240, s, 240);
};

// Casas en fila, numeradas de izquierda a derecha.
export const casas = (n) => svg(n * 84 + 20, 118, Array.from({ length: n }, (_, i) => {
  const x = 18 + i * 84;
  return `<polygon points='${x},48 ${x + 34},14 ${x + 68},48' fill='#ffab91' stroke='#333' stroke-width='2'/>` +
    `<rect x='${x + 5}' y='48' width='58' height='60' fill='#fff3c4' stroke='#333' stroke-width='2'/>` +
    `<text x='${x + 34}' y='86' font-size='24' font-weight='bold' text-anchor='middle'>${i + 1}</text>`;
}).join(''), n * 84 + 20);
