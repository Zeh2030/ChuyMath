// Genera los simulacros estilo OEM Zacatecas Filtro 3 (3.º): 12 problemas de respuesta
// numérica, 3 horas, +4 por acierto. Cada clave se RECALCULA aquí desde sus datos
// (assert) y los triángulos se cuentan por fuerza bruta.
// Uso (desde la raíz): node _contenido/generadores/filtro3.mjs
// Escribe en _contenido/simulacros/. Después: node _contenido/_valida.mjs, skill revisar-contenido
// (a ciegas) y publicar-contenido. Editar AQUÍ, no los JSON: se regeneran desde este archivo.
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { contarTriangulos } from './contar-triangulos.mjs';

const salida = process.argv[2] || fileURLToPath(new URL('../simulacros', import.meta.url));
const assert = (cond, msg) => { if (!cond) throw new Error('CLAVE MAL: ' + msg); };

// ---------- Dibujos (SVG en línea, comillas simples) ----------
const svg = (w, h, cuerpo, ancho = w) =>
  `<svg viewBox='0 0 ${w} ${h}' width='${ancho}' xmlns='http://www.w3.org/2000/svg' font-family='sans-serif'>${cuerpo}</svg>`;

const triangulo = (base, altura) => svg(240, 165,
  `<polygon points='20,135 220,135 120,20' fill='#fff3c4' stroke='#333' stroke-width='2.5'/>` +
  `<line x1='120' y1='20' x2='120' y2='135' stroke='#333' stroke-width='1.5' stroke-dasharray='6 4'/>` +
  `<rect x='120' y='123' width='12' height='12' fill='none' stroke='#333' stroke-width='1'/>` +
  // Abajo, donde el triángulo es ancho: más arriba la etiqueta pisaba el lado derecho
  `<text x='125' y='117' font-size='12.5'>h = ${altura} cm</text>` +
  `<text x='120' y='158' font-size='15' text-anchor='middle'>${base} cm</text>`, 260);

const rectangulo = (largo, alto) => svg(240, 130,
  `<rect x='20' y='15' width='170' height='70' fill='#e3dc4a' stroke='#333' stroke-width='2.5'/>` +
  `<text x='198' y='55' font-size='15'>${alto} cm</text>` +
  `<text x='105' y='108' font-size='15' text-anchor='middle'>${largo} cm</text>`, 240);

// Figura en L: 8 de ancho × 6 de alto, sin la esquina de arriba a la derecha (3 × 2)
// Etiquetas sin encimarse: «2 cm» dentro de la figura junto al escalón y «3 cm» arriba
// del escalón, en la esquina vacía; margen a la izquierda para «6 cm» (P034 de la revisión).
const figuraL = () => svg(290, 200,
  `<polygon points='60,30 160,30 160,70 220,70 220,150 60,150' fill='#cfe8ff' stroke='#333' stroke-width='2.5'/>` +
  `<text x='140' y='172' font-size='14' text-anchor='middle'>8 cm</text>` +
  `<text x='54' y='95' font-size='14' text-anchor='end'>6 cm</text>` +
  `<text x='110' y='22' font-size='14' text-anchor='middle'>5 cm</text>` +
  `<text x='154' y='55' font-size='14' text-anchor='end'>2 cm</text>` +
  `<text x='190' y='62' font-size='14' text-anchor='middle'>3 cm</text>` +
  `<text x='226' y='115' font-size='14'>4 cm</text>`, 290);

const casita = () => svg(240, 210,
  `<polygon points='40,80 200,80 120,30' fill='#ffd6a5' stroke='#333' stroke-width='2.5'/>` +
  `<rect x='40' y='80' width='160' height='100' fill='#fff3c4' stroke='#333' stroke-width='2.5'/>` +
  `<line x1='120' y1='30' x2='120' y2='80' stroke='#333' stroke-width='1.5' stroke-dasharray='5 4'/>` +
  `<text x='126' y='62' font-size='13'>3 cm</text>` +
  `<text x='120' y='200' font-size='14' text-anchor='middle'>8 cm</text>` +
  `<text x='206' y='135' font-size='14'>5 cm</text>`, 240);

const tresCuadrados = () => svg(260, 110,
  [0, 1, 2].map(i => `<rect x='${20 + i * 70}' y='15' width='70' height='70' fill='#d7f5d0' stroke='#333' stroke-width='2.5'/>`).join('') +
  `<text x='55' y='104' font-size='14' text-anchor='middle'>4 cm</text>`, 260);

// Gusano: cabeza + 4 círculos, uno de los coloreados posibles
const gusano = (colores) => svg(300, 130,
  colores.map((c, i) => `<circle cx='${245 - i * 50}' cy='70' r='24' fill='${c === 'g' ? '#9e9e9e' : '#ffffff'}' stroke='#333' stroke-width='2.5'/>`).join('') +
  `<circle cx='42' cy='58' r='22' fill='#ffffff' stroke='#333' stroke-width='2.5'/>` +
  `<circle cx='35' cy='52' r='3'/><circle cx='50' cy='52' r='3'/>` +
  `<path d='M34 66 Q42 72 50 66' fill='none' stroke='#333' stroke-width='2'/>` +
  `<line x1='35' y1='37' x2='28' y2='18' stroke='#333' stroke-width='2'/><line x1='50' y1='37' x2='56' y2='18' stroke='#333' stroke-width='2'/>`, 300);

// Cuadrícula 3×3 de sumas: dados = matriz con número o null; el centro va en azul.
const cuadricula = (dados, sumasFila, sumasCol) => {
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
const paquetes = (izq, der, nombre) => {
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
const figuraSegmentos = (segs, w, h, ancho = 220) => svg(w, h,
  segs.map(([[x1, y1], [x2, y2]]) => `<line x1='${x1}' y1='${y1}' x2='${x2}' y2='${y2}' stroke='#d0453a' stroke-width='2.5' stroke-linecap='round'/>`).join(''), ancho);

const tabla = (enc, filas) =>
  `<table><tr>${enc.map(t => `<th>${t}</th>`).join('')}</tr>${filas.map(f => `<tr>${f.map(t => `<td>${t}</td>`).join('')}</tr>`).join('')}</table>`;

// ---------- Utilidades de verificación ----------
const divisores = n => Array.from({ length: n }, (_, i) => i + 1).filter(d => n % d === 0);
const mcd = (a, b) => (b ? mcd(b, a % b) : a);
const resolverCuadricula = (dados, sf, sc) => {
  // Despeja con las filas/columnas que tienen un solo hueco, hasta llenar
  const g = dados.map(f => [...f]);
  for (let vuelta = 0; vuelta < 6; vuelta++) {
    for (let f = 0; f < 3; f++) { const h = g[f].filter(v => v === null).length; if (h === 1) { const c = g[f].indexOf(null); g[f][c] = sf[f] - g[f].reduce((a, v) => a + (v ?? 0), 0); } }
    for (let c = 0; c < 3; c++) { const col = g.map(f => f[c]); if (col.filter(v => v === null).length === 1) { const f = col.indexOf(null); g[f][c] = sc[c] - col.reduce((a, v) => a + (v ?? 0), 0); } }
  }
  for (let f = 0; f < 3; f++) assert(g[f].reduce((a, v) => a + v, 0) === sf[f], 'fila ' + f);
  for (let c = 0; c < 3; c++) assert(g.reduce((a, r) => a + r[c], 0) === sc[c], 'columna ' + c);
  return g[1][1];
};
// cabezas y patas por fuerza bruta: [patasA, patasB], cabezas, patas -> cuántos del tipo B
const cabezasPatas = (pa, pb, cabezas, patas) => {
  const sol = [];
  for (let b = 0; b <= cabezas; b++) if ((cabezas - b) * pa + b * pb === patas) sol.push(b);
  assert(sol.length === 1, `cabezas y patas con ${sol.length} soluciones`);
  return sol[0];
};

const P = (id, pregunta, respuesta, ok, mal, extra = {}) =>
  ({ id, tipo: 'operaciones', pregunta, ...extra, respuesta: String(respuesta), explicacion_correcta: ok, explicacion_incorrecta: mal });

const simulacro = (id, titulo, descripcion, problemas) => {
  assert(problemas.length === 12, id + ' debe tener 12 problemas');
  return { id, titulo, descripcion, grado: 3, tiempo_minutos: 180, puntos_por_acierto: 4, problemas };
};

// ======================================================================
// A) Repaso del Filtro 3 del 28-nov-2026 (redactado por nosotros)
// ======================================================================
const A = [];
assert(5 * 3 + 4 - 3 === 16, 'A1');
A.push(P('p1', '¿Cuál es el resultado de esta operación?\n5 × 3 + 4 − 3', 16,
  '¡Muy bien! Primero la multiplicación: 5 × 3 = 15. Después, de izquierda a derecha: 15 + 4 = 19 y 19 − 3 = 16.',
  'La multiplicación va antes que la suma y la resta: 5 × 3 = 15; luego 15 + 4 = 19 y 19 − 3 = 16.'));

const a2 = 5 - cabezasPatas(2, 4, 5, 14);
assert(a2 === 3, 'A2');
A.push(P('p2', 'En el corral de Sabino hay gallinas (con 2 patas) y borregos (con 4 patas). En total se cuentan 5 cabezas y 14 patas. ¿Cuántas gallinas hay?', a2,
  '¡Exacto! 3 gallinas y 2 borregos: 3 × 2 + 2 × 4 = 6 + 8 = 14 patas, y 3 + 2 = 5 cabezas.',
  'Imagina que los 5 fueran gallinas: serían 10 patas. Faltan 4 patas, y cada borrego aporta 2 patas más que una gallina, así que hay 2 borregos. Entonces hay 5 − 2 = 3 gallinas.'));

// 3 cajas + 2 = 1 caja + 12
const a3 = (12 - 2) / (3 - 1);
assert(a3 === 5, 'A3');
A.push(P('p3', 'Nayar compró tres cajas de crayones y además tenía 2 crayones sueltos del año pasado. Alan compró una sola caja y tenía 12 crayones sueltos. Todas las cajas traen lo mismo y los dos tienen la misma cantidad de crayones. ¿Cuántos crayones trae cada caja?', a3,
  '¡Muy bien! Quitando una caja de cada lado: 2 cajas + 2 = 12, así que 2 cajas = 10 y cada caja trae 5. Comprueba: 3 × 5 + 2 = 17 y 5 + 12 = 17.',
  'Quita una caja de cada lado del dibujo: quedan 2 cajas + 2 crayones = 12 crayones. Entonces 2 cajas = 10 crayones y cada caja trae 5.',
  { imagen: paquetes({ paquetes: 3, sueltos: 2 }, { paquetes: 1, sueltos: 12 }, 'caja') }));

const a4 = 500 - (6 * 21 + 10 * 11 + 2 * 45 + 8 * 17);
assert(a4 === 38, 'A4');
A.push(P('p4', 'Emiliano va a la frutería y compra 6 peras, 10 manzanas, 2 melones y 8 mangos. Paga con un billete de $500. ¿Cuánto dinero le sobra?\n' +
  tabla(['Fruta', 'Precio por pieza'], [['Mango', '$17'], ['Manzana', '$11'], ['Melón', '$45'], ['Pera', '$21']]), a4,
  '¡Excelente! Peras 6 × 21 = 126, manzanas 10 × 11 = 110, melones 2 × 45 = 90 y mangos 8 × 17 = 136. Total: 462. Cambio: 500 − 462 = 38.',
  'Calcula cada fruta: 6 × 21 = 126, 10 × 11 = 110, 2 × 45 = 90, 8 × 17 = 136. Suma 126 + 110 + 90 + 136 = 462, y resta 500 − 462 = 38.',
  { unidad: 'pesos' }));

assert(2 ** 4 === 16, 'A5');
A.push(P('p5', 'El cuerpo de un gusano está formado por 4 círculos. Cada círculo se puede pintar de gris o de blanco. ¿De cuántas formas diferentes se puede pintar el gusano? El dibujo muestra una de ellas.', 16,
  '¡Muy bien! Cada círculo tiene 2 opciones: 2 × 2 × 2 × 2 = 16 formas.',
  'El primer círculo tiene 2 opciones (gris o blanco); por cada una, el segundo tiene 2, y así: 2 × 2 × 2 × 2 = 16. Puedes comprobarlo haciendo la lista ordenada.',
  { imagen: gusano(['g', 'g', 'w', 'w']) }));

const a6 = resolverCuadricula([[2, null, 8], [null, null, null], [7, null, 9]], [14, 14, 17], [14, 8, 23]);
assert(a6 === 3, 'A6');
A.push(P('p6', 'Cada fila y cada columna suma lo que dice al final. ¿Qué número va en el círculo azul?', a6,
  '¡Bien resuelto! Fila 1: 2 + 4 + 8 = 14. Fila 3: 7 + 1 + 9 = 17. Columna 1: 2 + 5 + 7 = 14. Columna 3: 8 + 6 + 9 = 23. Fila 2: 5 + ● + 6 = 14, así que ● = 3. Comprueba la columna de en medio: 4 + 3 + 1 = 8.',
  'Empieza por las filas y columnas a las que solo les falta un número: arriba falta el 4, abajo el 1, en la columna izquierda el 5 y en la derecha el 6. Con eso, en la fila de en medio 5 + ● + 6 = 14, y ● = 3.',
  { imagen: cuadricula([[2, null, 8], [null, null, null], [7, null, 9]], [14, 14, 17], [14, 8, 23]) }));

const a7 = 18 - cabezasPatas(50, 70, 18, 1100);
assert(a7 === 8, 'A7');
A.push(P('p7', 'En una papelería, cada lápiz negro cuesta $50 y cada lápiz de color cuesta $70. Mario compró 18 lápices y pagó $1100 en total. ¿Cuántos lápices negros compró?', a7,
  '¡Exacto! 8 negros y 10 de color: 8 × 50 + 10 × 70 = 400 + 700 = 1100.',
  'Si los 18 fueran negros, pagaría 18 × 50 = 900. Pagó 200 más, y cada lápiz de color cuesta 20 más que uno negro: 200 ÷ 20 = 10 de color. Negros: 18 − 10 = 8.'));

assert(26 * 14 / 2 === 182, 'A8');
A.push(P('p8', '¿Cuál es el área del triángulo? (escribe solo el número)', 182,
  '¡Muy bien! Área del triángulo = base × altura ÷ 2 = 26 × 14 ÷ 2 = 182 cm².',
  'El triángulo es la mitad de un rectángulo de 26 × 14 = 364. La mitad es 182 cm².',
  { imagen: triangulo(26, 14), unidad: 'cm²' }));

assert(divisores(6).length === 4, 'A9');
A.push(P('p9', '¿Cuántos números dividen exactamente al 6?', 4,
  '¡Correcto! Los divisores de 6 son 1, 2, 3 y 6: son 4.',
  'Prueba uno por uno: 6 ÷ 1, 6 ÷ 2, 6 ÷ 3 y 6 ÷ 6 son exactas; 6 ÷ 4 y 6 ÷ 5 no. Son 4 números (no olvides el 1 ni el 6).'));

assert(2 * (8 + 3) === 22, 'A10');
A.push(P('p10', '¿Cuál es el perímetro de este rectángulo?', 22,
  '¡Muy bien! Perímetro = 8 + 3 + 8 + 3 = 22 cm.',
  'El perímetro es lo que mide toda la orilla: un rectángulo tiene dos lados de 8 y dos de 3. 8 + 3 + 8 + 3 = 22 cm.',
  { imagen: rectangulo(8, 3), unidad: 'cm' }));

assert(mcd(105, 98) === 7 && divisores(7).length === 2, 'A11');
A.push(P('p11', '¿Qué número, mayor que 1, divide exactamente tanto al 105 como al 98?', 7,
  '¡Excelente! 105 = 7 × 15 y 98 = 7 × 14. El 7 divide a los dos.',
  'Busca divisores de 98 (2, 7, 14, 49...) y prueba cuál divide a 105: 105 no es par, así que el 2 no sirve; 105 ÷ 7 = 15 sí es exacta. La respuesta es 7.'));

// Triángulo grande con: mediana vertical, segmento horizontal arriba y línea de B al cruce O
const T12 = (() => {
  const A0 = [110, 10], B0 = [20, 190], C0 = [200, 190], M0 = [110, 190];
  const yh = 78, t = (yh - 10) / 180;
  const Pp = [110 - 90 * t, yh], Qq = [110 + 90 * t, yh], O = [110, yh];
  return [[A0, B0], [A0, C0], [B0, C0], [A0, M0], [Pp, Qq], [B0, O]];
})();
const a12 = contarTriangulos(T12);
assert(a12 === 9, 'A12 cuenta ' + a12);
A.push(P('p12', '¿Cuántos triángulos hay en la figura?', a12,
  '¡Muy bien contado! Son 9: el grande; las dos mitades (izquierda y derecha); los 3 de arriba (los dos chiquitos y el que forman juntos); y los 3 que toca la línea inclinada (el de abajo junto a la línea vertical, el que queda entre ella y el lado izquierdo, y el que va del vértice de arriba hasta la esquina).',
  'Cuenta en orden para no repetir: primero los triángulos de una sola pieza, luego los de dos piezas, luego los más grandes. Marca cada uno con un color. Son 9 en total.',
  { imagen: figuraSegmentos(T12, 220, 200) }));

// ======================================================================
// B) Práctica 1
// ======================================================================
const B = [];
assert(6 * 4 - 5 + 2 === 21, 'B1');
B.push(P('p1', '¿Cuál es el resultado de esta operación?\n6 × 4 − 5 + 2', 21,
  '¡Muy bien! Primero 6 × 4 = 24; luego 24 − 5 = 19 y 19 + 2 = 21.',
  'Primero la multiplicación: 6 × 4 = 24. Después de izquierda a derecha: 24 − 5 = 19 y 19 + 2 = 21.'));

const b2 = cabezasPatas(2, 4, 8, 22);
assert(b2 === 3, 'B2');
B.push(P('p2', 'En un estanque hay patos (2 patas) y cerdos (4 patas). En total hay 8 cabezas y 22 patas. ¿Cuántos cerdos hay?', b2,
  '¡Exacto! 3 cerdos y 5 patos: 3 × 4 + 5 × 2 = 12 + 10 = 22 patas.',
  'Si los 8 fueran patos, habría 16 patas. Faltan 6 patas y cada cerdo pone 2 más que un pato: 6 ÷ 2 = 3 cerdos.'));

const b3 = (17 - 3) / (4 - 2);
assert(b3 === 7, 'B3');
B.push(P('p3', 'Lucía tiene 4 bolsas de canicas y 3 canicas sueltas. Pedro tiene 2 bolsas y 17 canicas sueltas. Todas las bolsas traen lo mismo y los dos tienen la misma cantidad de canicas. ¿Cuántas canicas trae cada bolsa?', b3,
  '¡Muy bien! Quitando 2 bolsas de cada lado: 2 bolsas + 3 = 17, entonces 2 bolsas = 14 y cada una trae 7. Comprueba: 4 × 7 + 3 = 31 y 2 × 7 + 17 = 31.',
  'Quita 2 bolsas de cada lado: queda 2 bolsas + 3 canicas = 17 canicas. Entonces 2 bolsas = 14, y cada bolsa trae 7.',
  { imagen: paquetes({ paquetes: 4, sueltos: 3 }, { paquetes: 2, sueltos: 17 }, 'bolsa') }));

const b4 = 200 - (3 * 23 + 5 * 8 + 2 * 6 + 1 * 35);
assert(b4 === 44, 'B4');
B.push(P('p4', 'En la papelería, Sofía compra 3 cuadernos, 5 lápices, 2 gomas y una caja de colores. Paga con un billete de $200. ¿Cuánto le dan de cambio?\n' +
  tabla(['Artículo', 'Precio'], [['Cuaderno', '$23'], ['Lápiz', '$8'], ['Goma', '$6'], ['Caja de colores', '$35']]), b4,
  '¡Excelente! 3 × 23 = 69, 5 × 8 = 40, 2 × 6 = 12 y 35. Total: 156. Cambio: 200 − 156 = 44.',
  'Calcula cada cosa: 69 + 40 + 12 + 35 = 156. El cambio es 200 − 156 = 44.',
  { unidad: 'pesos' }));

assert(2 ** 3 === 8, 'B5');
B.push(P('p5', 'Una bandera tiene 3 franjas. Cada franja se pinta de rojo o de azul, y se pueden repetir colores. ¿Cuántas banderas diferentes se pueden hacer?', 8,
  '¡Muy bien! Cada franja tiene 2 opciones: 2 × 2 × 2 = 8 banderas.',
  'Haz la lista ordenada: si la primera franja es roja hay 4 formas de pintar las otras dos, y si es azul otras 4. En total 2 × 2 × 2 = 8.'));

const gB = [[3, null, 4], [null, null, null], [4, null, 8]];
const b6 = resolverCuadricula(gB, [12, 9, 19], [13, 14, 13]);
assert(b6 === 2, 'B6');
B.push(P('p6', 'Cada fila y cada columna suma lo que dice al final. ¿Qué número va en el círculo azul?', b6,
  '¡Bien resuelto! Arriba falta 5 (3 + 5 + 4 = 12), abajo 7 (4 + 7 + 8 = 19), a la izquierda 6 (3 + 6 + 4 = 13) y a la derecha 1 (4 + 1 + 8 = 13). En medio: 6 + ● + 1 = 9, así que ● = 2. Comprueba: 5 + 2 + 7 = 14.',
  'Primero llena las filas y columnas a las que solo les falta un número (5, 7, 6 y 1). Luego la fila de en medio: 6 + ● + 1 = 9, entonces ● = 2.',
  { imagen: cuadricula(gB, [12, 9, 19], [13, 14, 13]) }));

const b7 = cabezasPatas(25, 40, 12, 375);
assert(b7 === 5, 'B7');
B.push(P('p7', 'En el cine, el boleto de niño cuesta $25 y el de adulto $40. Fue un grupo de 12 personas y pagaron $375 en total. ¿Cuántos adultos fueron?', b7,
  '¡Exacto! 5 adultos y 7 niños: 5 × 40 + 7 × 25 = 200 + 175 = 375.',
  'Si los 12 fueran niños pagarían 12 × 25 = 300. Pagaron 75 más, y cada adulto cuesta 15 más que un niño: 75 ÷ 15 = 5 adultos.'));

assert(18 * 10 / 2 === 90, 'B8');
B.push(P('p8', '¿Cuál es el área del triángulo? (escribe solo el número)', 90,
  '¡Muy bien! Base × altura ÷ 2 = 18 × 10 ÷ 2 = 90 cm².',
  'El triángulo es la mitad de un rectángulo de 18 × 10 = 180. La mitad: 90 cm².',
  { imagen: triangulo(18, 10), unidad: 'cm²' }));

assert(divisores(12).length === 6, 'B9');
B.push(P('p9', '¿Cuántos números dividen exactamente al 12?', 6,
  '¡Correcto! 1, 2, 3, 4, 6 y 12: son 6 divisores.',
  'Busca parejas que multiplicadas den 12: 1 × 12, 2 × 6 y 3 × 4. Los divisores son 1, 2, 3, 4, 6 y 12: 6 números.'));

assert(4 * 7 === 28, 'B10');
B.push(P('p10', 'Un cuadrado mide 7 cm de lado. ¿Cuál es su perímetro?', 28,
  '¡Muy bien! Un cuadrado tiene 4 lados iguales: 4 × 7 = 28 cm.',
  'El perímetro es la orilla completa: 7 + 7 + 7 + 7 = 28 cm.',
  { unidad: 'cm' }));

assert(mcd(24, 36) === 12, 'B11');
B.push(P('p11', '¿Cuál es el número más grande que divide exactamente tanto al 24 como al 36?', 12,
  '¡Excelente! 24 = 12 × 2 y 36 = 12 × 3. Ningún número mayor que 12 divide a los dos.',
  'Divisores de 24: 1, 2, 3, 4, 6, 8, 12, 24. De esos, ¿cuáles dividen a 36? 1, 2, 3, 4, 6 y 12. El más grande es 12.'));

// Triángulo con una línea del vértice a la base y una línea horizontal que cruza ambos lados
const T_B = (() => {
  const A0 = [110, 10], B0 = [20, 190], C0 = [200, 190], D0 = [140, 190];
  const yh = 110, t = (yh - 10) / 180;
  return [[A0, B0], [A0, C0], [B0, C0], [A0, D0], [[110 - 90 * t, yh], [110 + 90 * t, yh]]];
})();
const b12 = contarTriangulos(T_B);
assert(b12 === 6, 'B12 cuenta ' + b12);
B.push(P('p12', '¿Cuántos triángulos hay en la figura?', b12,
  '¡Muy bien contado! Arriba de la línea horizontal hay 3 (los dos chiquitos y el que forman juntos) y usando toda la altura otros 3 (izquierdo, derecho y el grande). Total: 6.',
  'Cuenta por pisos: los triángulos que llegan solo hasta la línea horizontal (3) y los que llegan hasta la base (3). 3 + 3 = 6.',
  { imagen: figuraSegmentos(T_B, 220, 200) }));

// ======================================================================
// C) Práctica 2
// ======================================================================
const C = [];
assert(20 - 3 * 4 + 6 === 14, 'C1');
C.push(P('p1', '¿Cuál es el resultado de esta operación?\n20 − 3 × 4 + 6', 14,
  '¡Muy bien! Primero 3 × 4 = 12; luego 20 − 12 = 8 y 8 + 6 = 14.',
  'Ojo: no se resta 20 − 3 primero. La multiplicación va antes: 3 × 4 = 12; 20 − 12 = 8; 8 + 6 = 14.'));

const c2 = cabezasPatas(2, 3, 9, 22);
assert(c2 === 4, 'C2');
C.push(P('p2', 'En un parque hay bicicletas (2 ruedas) y triciclos (3 ruedas). Hay 9 vehículos y 22 ruedas en total. ¿Cuántos triciclos hay?', c2,
  '¡Exacto! 4 triciclos y 5 bicicletas: 4 × 3 + 5 × 2 = 12 + 10 = 22 ruedas.',
  'Si los 9 fueran bicicletas habría 18 ruedas. Faltan 4 ruedas y cada triciclo tiene 1 rueda más: 4 triciclos.'));

const c3 = (25 - 4) / (5 - 2);
assert(c3 === 7, 'C3');
C.push(P('p3', 'Toño tiene 5 sobres de estampas y 4 estampas sueltas. Memo tiene 2 sobres y 25 estampas sueltas. Todos los sobres traen lo mismo y los dos tienen la misma cantidad de estampas. ¿Cuántas estampas trae cada sobre?', c3,
  '¡Muy bien! Quitando 2 sobres de cada lado: 3 sobres + 4 = 25, así que 3 sobres = 21 y cada uno trae 7. Comprueba: 5 × 7 + 4 = 39 y 2 × 7 + 25 = 39.',
  'Quita 2 sobres de cada lado: quedan 3 sobres + 4 estampas = 25 estampas. Entonces 3 sobres = 21 y cada sobre trae 7.',
  { imagen: paquetes({ paquetes: 5, sueltos: 4 }, { paquetes: 2, sueltos: 25 }, 'sobre') }));

const c4 = 200 - (2 * 35 + 3 * 12 + 1 * 18 + 4 * 9);
assert(c4 === 40, 'C4');
C.push(P('p4', 'En la tiendita, Andrea compra 2 tortas, 3 aguas, 1 fruta y 4 paquetes de galletas. Paga con un billete de $200. ¿Cuánto le sobra?\n' +
  tabla(['Producto', 'Precio'], [['Torta', '$35'], ['Agua', '$12'], ['Fruta', '$18'], ['Galletas', '$9']]), c4,
  '¡Excelente! 2 × 35 = 70, 3 × 12 = 36, 18 y 4 × 9 = 36. Total: 160. Le sobran 200 − 160 = 40.',
  'Suma lo que gastó: 70 + 36 + 18 + 36 = 160. Le sobran 200 − 160 = 40.',
  { unidad: 'pesos' }));

assert(3 * 2 * 1 === 6, 'C5');
C.push(P('p5', 'Ana, Beto y Caro se van a tomar una foto parados en fila. ¿De cuántas formas diferentes se pueden acomodar?', 6,
  '¡Muy bien! El primer lugar lo puede ocupar cualquiera de los 3, el segundo cualquiera de los 2 que quedan y el último el que sobra: 3 × 2 × 1 = 6.',
  'Haz la lista: ABC, ACB, BAC, BCA, CAB, CBA. Son 6 formas.'));

const gC = [[1, null, 2], [null, null, null], [7, null, 8]];
const c6 = resolverCuadricula(gC, [9, 12, 17], [13, 12, 13]);
assert(c6 === 4, 'C6');
C.push(P('p6', 'Cada fila y cada columna suma lo que dice al final. ¿Qué número va en el círculo azul?', c6,
  '¡Bien resuelto! Arriba falta 6, abajo 2, a la izquierda 5 y a la derecha 3. En medio: 5 + ● + 3 = 12, así que ● = 4. Comprueba: 6 + 4 + 2 = 12.',
  'Llena primero lo que solo tiene un hueco: arriba 9 − 1 − 2 = 6, abajo 17 − 7 − 8 = 2, izquierda 13 − 1 − 7 = 5, derecha 13 − 2 − 8 = 3. Luego 5 + ● + 3 = 12: ● = 4.',
  { imagen: cuadricula(gC, [9, 12, 17], [13, 12, 13]) }));

const c7 = cabezasPatas(5, 10, 14, 95);
assert(c7 === 5, 'C7');
C.push(P('p7', 'Luis tiene 14 monedas, unas de $5 y otras de $10, que suman $95. ¿Cuántas monedas de $10 tiene?', c7,
  '¡Exacto! 5 monedas de $10 y 9 de $5: 50 + 45 = 95.',
  'Si las 14 fueran de $5 serían $70. Faltan $25 y cada moneda de $10 vale $5 más: 25 ÷ 5 = 5 monedas de $10.'));

assert(12 * 9 / 2 === 54, 'C8');
C.push(P('p8', '¿Cuál es el área del triángulo? (escribe solo el número)', 54,
  '¡Muy bien! 12 × 9 ÷ 2 = 54 cm².',
  'Es la mitad de un rectángulo de 12 × 9 = 108. La mitad: 54 cm².',
  { imagen: triangulo(12, 9), unidad: 'cm²' }));

assert(divisores(16).length === 5, 'C9');
C.push(P('p9', '¿Cuántos números dividen exactamente al 16?', 5,
  '¡Correcto! 1, 2, 4, 8 y 16: son 5.',
  'Parejas que dan 16: 1 × 16, 2 × 8 y 4 × 4 (el 4 se cuenta una sola vez). Divisores: 1, 2, 4, 8, 16: son 5.'));

assert(8 + 6 + 5 + 2 + 3 + 4 === 28, 'C10');
C.push(P('p10', '¿Cuál es el perímetro de esta figura?', 28,
  '¡Muy bien! 8 + 6 + 5 + 2 + 3 + 4 = 28 cm. Truco: mide lo mismo que el rectángulo completo de 8 × 6, porque el escalón solo cambia de lugar dos lados.',
  'Suma todos los lados de la orilla: 8 + 6 + 5 + 2 + 3 + 4 = 28 cm.',
  { imagen: figuraL(), unidad: 'cm' }));

assert(mcd(45, 33) === 3 && divisores(3).length === 2, 'C11');
C.push(P('p11', '¿Qué número, mayor que 1, divide exactamente tanto al 45 como al 33?', 3,
  '¡Excelente! 45 = 3 × 15 y 33 = 3 × 11. El 3 divide a los dos.',
  'Los dos son impares, así que el 2 no sirve. Prueba el 3: 45 ÷ 3 = 15 y 33 ÷ 3 = 11, exactas. La respuesta es 3.'));

const T_C = (() => {
  const A0 = [110, 10], B0 = [20, 190], C0 = [200, 190];
  const D0 = [80, 190], E0 = [140, 190];
  const yh = 110, t = (yh - 10) / 180;
  return [[A0, B0], [A0, C0], [B0, C0], [A0, D0], [A0, E0], [[110 - 90 * t, yh], [110 + 90 * t, yh]]];
})();
const c12 = contarTriangulos(T_C);
assert(c12 === 12, 'C12 cuenta ' + c12);
C.push(P('p12', '¿Cuántos triángulos hay en la figura?', c12,
  '¡Muy bien contado! Con 3 piezas en fila salen 3 + 2 + 1 = 6 triángulos. Eso pasa una vez hasta la línea horizontal y otra vez hasta la base: 6 + 6 = 12.',
  'Cuenta por pisos. Hasta la línea horizontal: 3 chiquitos, 2 de dos piezas y 1 de tres piezas = 6. Hasta la base, otros 6. Total 12.',
  { imagen: figuraSegmentos(T_C, 220, 200) }));

// ======================================================================
// D) Práctica 3 (un poco más difícil)
// ======================================================================
const D = [];
assert(8 + 6 * 5 - 12 / 4 === 35, 'D1');
D.push(P('p1', '¿Cuál es el resultado de esta operación?\n8 + 6 × 5 − 12 ÷ 4', 35,
  '¡Muy bien! Primero 6 × 5 = 30 y 12 ÷ 4 = 3. Luego 8 + 30 − 3 = 35.',
  'Multiplicaciones y divisiones primero: 6 × 5 = 30 y 12 ÷ 4 = 3. Después 8 + 30 = 38 y 38 − 3 = 35.'));

const d2 = 7 - cabezasPatas(8, 6, 7, 50);
assert(d2 === 4, 'D2');
D.push(P('p2', 'En un frasco hay arañas (8 patas) y escarabajos (6 patas). Son 7 animalitos con 50 patas en total. ¿Cuántas arañas hay?', d2,
  '¡Exacto! 4 arañas y 3 escarabajos: 32 + 18 = 50 patas.',
  'Si los 7 fueran escarabajos habría 42 patas. Faltan 8, y cada araña tiene 2 patas más: 8 ÷ 2 = 4 arañas.'));

const d3 = (120 - 20) / (3 - 1);
assert(d3 === 50, 'D3');
D.push(P('p3', 'En una balanza, 3 manzanas y una pesa de 20 gramos pesan lo mismo que 1 manzana y una pesa de 120 gramos. Todas las manzanas pesan igual. ¿Cuántos gramos pesa una manzana?', d3,
  '¡Muy bien! Quitando una manzana de cada lado: 2 manzanas + 20 = 120, entonces 2 manzanas = 100 y cada una pesa 50 gramos.',
  'Quita lo mismo de los dos lados: una manzana. Quedan 2 manzanas + 20 g = 120 g, así que 2 manzanas = 100 g y una pesa 50 g.',
  { unidad: 'g' }));

const d4 = 600 - (2 * 70 + 3 * 45 + 2 * 55 + 4 * 30);
assert(d4 === 95, 'D4');
D.push(P('p4', 'Una familia va al cine: 2 adultos y 3 niños. Además compran 2 palomitas y 4 refrescos. Pagan con $600. ¿Cuánto les dan de cambio?\n' +
  tabla(['Concepto', 'Precio'], [['Boleto de adulto', '$70'], ['Boleto de niño', '$45'], ['Palomitas', '$55'], ['Refresco', '$30']]), d4,
  '¡Excelente! Boletos: 140 + 135 = 275. Dulcería: 110 + 120 = 230. Total 505. Cambio: 600 − 505 = 95.',
  'Calcula todo: 2 × 70 = 140, 3 × 45 = 135, 2 × 55 = 110, 4 × 30 = 120. Total 505, y 600 − 505 = 95.',
  { unidad: 'pesos' }));

assert(4 * 3 === 12, 'D5');
D.push(P('p5', '¿Cuántos números de dos cifras diferentes puedes formar con los dígitos 1, 3, 5 y 7, sin repetir dígito en un mismo número?', 12,
  '¡Muy bien! Para las decenas hay 4 opciones y para las unidades quedan 3: 4 × 3 = 12 números.',
  'Empieza con el 1: 13, 15, 17. Con el 3: 31, 35, 37. Con el 5 y el 7 pasa igual. Son 4 grupos de 3: 12 números.'));

const gD = [[9, null, 5], [null, null, null], [4, null, 1]];
const d6 = resolverCuadricula(gD, [16, 17, 12], [16, 17, 12]);
assert(d6 === 8, 'D6');
D.push(P('p6', 'Cada fila y cada columna suma lo que dice al final. ¿Qué número va en el círculo azul?', d6,
  '¡Bien resuelto! Arriba falta 2, abajo 7, a la izquierda 3 y a la derecha 6. En medio: 3 + ● + 6 = 17, así que ● = 8. Comprueba: 2 + 8 + 7 = 17.',
  'Primero lo que solo tiene un hueco: 16 − 9 − 5 = 2, 12 − 4 − 1 = 7, 16 − 9 − 4 = 3 y 12 − 5 − 1 = 6. Luego 3 + ● + 6 = 17: ● = 8.',
  { imagen: cuadricula(gD, [16, 17, 12], [16, 17, 12]) }));

const d7 = cabezasPatas(2, 5, 20, 67);
assert(d7 === 9, 'D7');
D.push(P('p7', 'Una alcancía tiene 20 monedas, unas de $2 y otras de $5, que suman $67. ¿Cuántas monedas de $5 hay?', d7,
  '¡Exacto! 9 de $5 y 11 de $2: 45 + 22 = 67.',
  'Si las 20 fueran de $2 serían $40. Faltan $27, y cada moneda de $5 vale $3 más: 27 ÷ 3 = 9 monedas de $5.'));

assert(8 * 5 + 8 * 3 / 2 === 52, 'D8');
D.push(P('p8', 'La casita está formada por un rectángulo y un triángulo. ¿Cuál es el área de toda la figura? (escribe solo el número)', 52,
  '¡Muy bien! Rectángulo: 8 × 5 = 40. Techo: 8 × 3 ÷ 2 = 12. Total: 52 cm².',
  'Parte la figura: el rectángulo mide 8 × 5 = 40 y el triángulo 8 × 3 ÷ 2 = 12. Suma: 52 cm².',
  { imagen: casita(), unidad: 'cm²' }));

assert(divisores(24).length === 8, 'D9');
D.push(P('p9', '¿Cuántos números dividen exactamente al 24?', 8,
  '¡Correcto! 1, 2, 3, 4, 6, 8, 12 y 24: son 8.',
  'Parejas que dan 24: 1 × 24, 2 × 12, 3 × 8 y 4 × 6. Son 4 parejas, o sea 8 divisores.'));

assert(2 * (12 + 4) === 32, 'D10');
D.push(P('p10', 'Se juntan 3 cuadrados de 4 cm de lado, en fila, como en el dibujo. ¿Cuál es el perímetro de la figura que se forma?', 32,
  '¡Muy bien! Se forma un rectángulo de 12 × 4: 12 + 4 + 12 + 4 = 32 cm. Las líneas de adentro no cuentan.',
  'El perímetro es solo la orilla de afuera: arriba 12, abajo 12 y los lados 4 y 4. Total 32 cm.',
  { imagen: tresCuadrados(), unidad: 'cm' }));

assert(mcd(42, 56) === 14, 'D11');
D.push(P('p11', '¿Cuál es el número más grande que divide exactamente tanto al 42 como al 56?', 14,
  '¡Excelente! 42 = 14 × 3 y 56 = 14 × 4.',
  'Los dos están en la tabla del 7 y son pares, así que el 14 los divide: 42 ÷ 14 = 3 y 56 ÷ 14 = 4. Ninguno mayor sirve.'));

const T_D = [[[20, 20], [180, 20]], [[180, 20], [180, 180]], [[180, 180], [20, 180]], [[20, 180], [20, 20]], [[20, 20], [180, 180]], [[180, 20], [20, 180]]];
const d12 = contarTriangulos(T_D);
assert(d12 === 8, 'D12 cuenta ' + d12);
D.push(P('p12', 'Un cuadrado tiene trazadas sus dos diagonales. ¿Cuántos triángulos hay en la figura?', d12,
  '¡Muy bien contado! Hay 4 triángulos chiquitos (alrededor del centro) y 4 grandes (cada diagonal parte al cuadrado en 2 triángulos). Total: 8.',
  'Cuenta primero los 4 pequeños que se juntan en el centro. Luego los que forman dos pequeños juntos: cada diagonal parte el cuadrado en 2 mitades, y son 2 diagonales: 4 más. Total 8.',
  { imagen: figuraSegmentos(T_D, 200, 200, 190) }));

// ---------- Escribir ----------
const docs = [
  simulacro('oem-zac-2026-filtro3-g3', 'OEM Zacatecas 2026 · Filtro 3 (3.º) — repaso',
    'Los 12 problemas del Filtro 3 del 28 de noviembre, para repasar. Respuesta numérica, 3 horas, 4 puntos por acierto.', A),
  simulacro('simulador-filtro3-g3-1', 'Estilo Filtro 3 · Práctica 1 (3.º)',
    'Mismos temas que el Filtro 3 de la Olimpiada de Zacatecas con otros números. Respuesta numérica, 3 horas, 4 puntos por acierto.', B),
  simulacro('simulador-filtro3-g3-2', 'Estilo Filtro 3 · Práctica 2 (3.º)',
    'Mismos temas que el Filtro 3 de la Olimpiada de Zacatecas con otros números. Respuesta numérica, 3 horas, 4 puntos por acierto.', C),
  simulacro('simulador-filtro3-g3-3', 'Estilo Filtro 3 · Práctica 3 (3.º, más difícil)',
    'Los temas del Filtro 3 con un paso más de dificultad. Respuesta numérica, 3 horas, 4 puntos por acierto.', D),
];
for (const d of docs) {
  fs.writeFileSync(`${salida}/${d.id}.json`, JSON.stringify(d, null, 2).replace(/\n/g, '\r\n') + '\r\n');
  console.log('escrito', d.id, d.problemas.map(p => p.respuesta).join(' · '));
}
