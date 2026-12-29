const KNOWN = [
  "Daño",
  "Daño de calor",
  "Daño de frío",
  "Daño de electricidad",
  "Daño de toxina",
  "Daño viral",
  "Daño corrosivo",
  "Daño magnético",
  "Daño de radiación",
  "Daño de gas",
  "Daño de explosión",
  "Daño de impacto",
  "Daño de perforación",
  "Daño cortante",
  "Probabilidad de crítico",
  "Daño crítico",
  "Probabilidad de estado",
  "Duración de estado",
  "Multidisparo",
  "Cadencia de fuego",
  "Velocidad de recarga",
  "Tamaño de cargador",
  "Retroceso",
  "Zoom",
  "Velocidad de proyectil",
  "Alcance",
  "Eficiencia de munición",
  "Perforación",
  "Impacto",
  "Cortante",
];

function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function distance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const prev = rows[i - 1]?.[j - 1] ?? 0;
      const del = rows[i - 1]?.[j] ?? 0;
      const ins = rows[i]?.[j - 1] ?? 0;
      rows[i]![j] = Math.min(prev + cost, del + 1, ins + 1);
    }
  }
  return rows[a.length]?.[b.length] ?? 99;
}

/** Acerca un nombre deformado por el OCR al stat real, si está cerca. */
export function snapStatName(raw: string): string {
  const folded = fold(raw);
  if (!folded) return raw.trim();
  let best = raw.trim();
  let bestScore = 0.42;
  for (const name of KNOWN) {
    const target = fold(name);
    const dist = distance(folded, target);
    const score = 1 - dist / Math.max(folded.length, target.length);
    if (score > bestScore) {
      bestScore = score;
      best = name;
    }
  }
  return best;
}
