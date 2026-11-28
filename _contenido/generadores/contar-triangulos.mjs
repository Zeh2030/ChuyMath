// Cuenta triángulos en una figura de segmentos por fuerza bruta.
// Vértices = extremos + cruces; dos vértices están unidos si caen en el mismo segmento;
// un triángulo = 3 vértices unidos por pares y no alineados.
const EPS = 1e-6;

const cruce = ([a, b], [c, d]) => {
  const den = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
  if (Math.abs(den) < EPS) return null;
  const t = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / den;
  const u = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / den;
  if (t < -EPS || t > 1 + EPS || u < -EPS || u > 1 + EPS) return null;
  return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
};

const enSegmento = (p, [a, b]) => {
  const cruz = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  if (Math.abs(cruz) > 1e-4) return false;
  return Math.min(a[0], b[0]) - EPS <= p[0] && p[0] <= Math.max(a[0], b[0]) + EPS &&
         Math.min(a[1], b[1]) - EPS <= p[1] && p[1] <= Math.max(a[1], b[1]) + EPS;
};

export function contarTriangulos(segmentos) {
  const puntos = [];
  const agrega = (p) => { if (!puntos.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-4)) puntos.push(p); };
  segmentos.forEach(s => { agrega(s[0]); agrega(s[1]); });
  for (let i = 0; i < segmentos.length; i++)
    for (let j = i + 1; j < segmentos.length; j++) {
      const p = cruce(segmentos[i], segmentos[j]);
      if (p) agrega(p);
    }
  const unidos = (p, q) => segmentos.some(s => enSegmento(p, s) && enSegmento(q, s));
  let n = 0;
  for (let i = 0; i < puntos.length; i++)
    for (let j = i + 1; j < puntos.length; j++)
      for (let k = j + 1; k < puntos.length; k++) {
        const [a, b, c] = [puntos[i], puntos[j], puntos[k]];
        const area = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
        if (Math.abs(area) > 1e-3 && unidos(a, b) && unidos(b, c) && unidos(a, c)) n++;
      }
  return n;
}
