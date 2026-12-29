import { snapStatName } from "@/lib/stat-names";

export type RivenStat = {
  name: string;
  value: number;
  negative: boolean;
};

export type ParsedRiven = {
  id: string;
  weapon: string;
  rivenName: string;
  stats: RivenStat[];
  rank: number | null;
  mastery: number | null;
  polarity: string | null;
  rerolls: number | null;
};

const POLARITIES = [
  "madurai",
  "vazarin",
  "naramon",
  "zenurik",
  "unairu",
  "penjaga",
] as const;

const RANK_RE = /^(?:rango|rank)\s*[:.]?\s*(\d+)\b/i;
const MASTERY_RE = /^(?:maestr[ií]a|mastery(?:\s*rank)?|r\.?\s*m\.?|mr)\s*[:.]?\s*(\d+)\b/i;
const POLARITY_MARK: Record<string, string> = {
  v: "Madurai",
  "∨": "Madurai",
  "˅": "Madurai",
};
const REROLL_RE = /^(?:rerolls?|re-?rolls?|ciclos(?:\s+de\s+kuva)?|kuva)\s*[:.]?\s*(\d+)\b/i;

const STAT_LEADING =
  /^([+\-−–])?\s*(\d+(?:[.,]\d+)?)\s*(?:%|x)?\s+(.+?)\s*$/i;
const STAT_TRAILING =
  /^(.+?)\s+([+\-−–])\s*(\d+(?:[.,]\d+)?)\s*%?\s*$/;

function cleanName(raw: string): string {
  return raw
    .replace(/[%:]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function toNumber(raw: string): number {
  return Number(raw.replace(",", "."));
}

export function parseStatLine(line: string): RivenStat | null {
  const trimmed = line.trim();
  if (!trimmed || isMetaLine(trimmed)) return null;

  const lead = trimmed.match(STAT_LEADING);
  if (lead && !/^(?:rango|rank|maestr|mastery|mr\b|polaridad)/i.test(trimmed)) {
    const sign = lead[1] ?? "+";
    const negative = sign === "-" || sign === "−" || sign === "–";
    const name = snapStatName(cleanName(lead[3] ?? ""));
    if (!name || /^\d/.test(name)) return null;
    return { name, value: toNumber(lead[2] ?? "0"), negative };
  }

  const trail = trimmed.match(STAT_TRAILING);
  if (trail) {
    const sign = trail[2] ?? "+";
    const negative = sign === "-" || sign === "−" || sign === "–";
    const name = snapStatName(cleanName(trail[1] ?? ""));
    if (!name) return null;
    return { name, value: toNumber(trail[3] ?? "0"), negative };
  }

  return null;
}

function isPolarityLine(line: string): string | null {
  const lower = line.toLowerCase().replace(/^polaridad\s*[:.]?\s*/i, "").trim();
  const mark = POLARITY_MARK[lower];
  if (mark) return mark;
  const hit = POLARITIES.find((p) => lower === p || lower.startsWith(p));
  return hit ? hit[0]!.toUpperCase() + hit.slice(1) : null;
}

function isMetaLine(line: string): boolean {
  return (
    RANK_RE.test(line) ||
    MASTERY_RE.test(line) ||
    REROLL_RE.test(line) ||
    isPolarityLine(line) !== null ||
    /^polaridad\b/i.test(line)
  );
}

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `riven-${Math.random().toString(36).slice(2, 10)}`;
}

function parseBlock(lines: string[]): ParsedRiven | null {
  const stats: RivenStat[] = [];
  const headers: string[] = [];
  let rank: number | null = null;
  let mastery: number | null = null;
  let polarity: string | null = null;
  let rerolls: number | null = null;

  for (const line of lines) {
    const rankHit = line.match(RANK_RE);
    if (rankHit) {
      rank = Number(rankHit[1]);
      continue;
    }
    const mrHit = line.match(MASTERY_RE);
    if (mrHit) {
      mastery = Number(mrHit[1]);
      continue;
    }
    const rrHit = line.match(REROLL_RE);
    if (rrHit) {
      rerolls = Number(rrHit[1]);
      continue;
    }
    const pol = isPolarityLine(line);
    if (pol) {
      polarity = pol;
      continue;
    }
    const stat = parseStatLine(line);
    if (stat) {
      stats.push(stat);
      continue;
    }
    if (headers.length < 2) headers.push(line);
  }

  if (stats.length === 0 && headers.length === 0) return null;

  return {
    id: uid(),
    weapon: headers[0] ?? "Arma desconocida",
    rivenName: headers[1] ?? "",
    stats,
    rank,
    mastery,
    polarity,
    rerolls,
  };
}

/** Parte un texto OCR (varias cartas apiladas) en rivens independientes. */
export function parseRivens(text: string): ParsedRiven[] {
  const lines = text
    .replace(/\r/g, "")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !/^[-—_=.*]{3,}$/.test(l));

  const blocks: string[][] = [];
  let current: string[] = [];
  let sawStat = false;

  const flush = () => {
    if (current.some((l) => parseStatLine(l) || !isMetaLine(l))) {
      blocks.push(current);
    }
    current = [];
    sawStat = false;
  };

  for (const line of lines) {
    const stat = parseStatLine(line);
    const meta = isMetaLine(line);
    if (!stat && !meta && sawStat) {
      flush();
    }
    current.push(line);
    if (stat) sawStat = true;
  }
  if (current.length) flush();

  return blocks
    .map(parseBlock)
    .filter((card): card is ParsedRiven => card !== null && card.stats.length > 0);
}

export function scoreParse(text: string): number {
  return parseRivens(text).reduce((sum, card) => sum + card.stats.length, 0);
}

export const SAMPLE_OCR = `Braton
Critacan
+167.3% Probabilidad de crítico
+110.4% Daño
+89.2% Multidisparo
-45.6% Cadencia de fuego
Rango 8
Maestría 12
Madurai

Kuva Nukor
Toxican
+150.1% Daño de calor
+90.4% Multidisparo
-30.2% Daño de impacto
Rango 8
Maestría 16
Vazarin
Ciclos de kuva 18

Torid
Sati-cron
+200.8% Probabilidad de estado
+75.0% Daño de toxina
-55.1% Tamaño de cargador
Rango 0
Maestría 8
Naramon
`;
