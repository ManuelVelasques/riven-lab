import { s as __toESM } from "../_runtime.mjs";
import { Wt as require_react, y as require_jsx_runtime } from "../_libs/@tanstack/react-router+[...].mjs";
import { a as ChevronRight, i as FileText, n as ScanLine, r as ImagePlus } from "../_libs/lucide-react.mjs";
// node_modules/.nitro/vite/services/ssr/assets/routes-D1kW6VRt.js
var import_react = /* @__PURE__ */ __toESM(require_react());
var import_jsx_runtime = require_jsx_runtime();
var POLARITIES = [
	"madurai",
	"vazarin",
	"naramon",
	"zenurik",
	"unairu",
	"penjaga"
];
var RANK_RE = /^(?:rango|rank)\s*[:.]?\s*(\d+)\b/i;
var MASTERY_RE = /^(?:maestr[ií]a|mastery(?:\s*rank)?|mr)\s*[:.]?\s*(\d+)\b/i;
var REROLL_RE = /^(?:rerolls?|re-?rolls?|ciclos(?:\s+de\s+kuva)?|kuva)\s*[:.]?\s*(\d+)\b/i;
var STAT_LEADING = /^([+\-−–])?\s*(\d+(?:[.,]\d+)?)\s*(?:%|x)?\s+(.+?)\s*$/i;
var STAT_TRAILING = /^(.+?)\s+([+\-−–])\s*(\d+(?:[.,]\d+)?)\s*%?\s*$/;
function cleanName(raw) {
	return raw.replace(/[%:]+$/g, "").replace(/\s+/g, " ").trim();
}
function toNumber(raw) {
	return Number(raw.replace(",", "."));
}
function parseStatLine(line) {
	const trimmed = line.trim();
	if (!trimmed || isMetaLine(trimmed)) return null;
	const lead = trimmed.match(STAT_LEADING);
	if (lead && !/^(?:rango|rank|maestr|mastery|mr\b|polaridad)/i.test(trimmed)) {
		const sign = lead[1] ?? "+";
		const negative = sign === "-" || sign === "−" || sign === "–";
		const name = cleanName(lead[3] ?? "");
		if (!name || /^\d/.test(name)) return null;
		return {
			name,
			value: toNumber(lead[2] ?? "0"),
			negative
		};
	}
	const trail = trimmed.match(STAT_TRAILING);
	if (trail) {
		const sign = trail[2] ?? "+";
		const negative = sign === "-" || sign === "−" || sign === "–";
		const name = cleanName(trail[1] ?? "");
		if (!name) return null;
		return {
			name,
			value: toNumber(trail[3] ?? "0"),
			negative
		};
	}
	return null;
}
function isPolarityLine(line) {
	const lower = line.toLowerCase().replace(/^polaridad\s*[:.]?\s*/i, "").trim();
	const hit = POLARITIES.find((p) => lower === p || lower.startsWith(p));
	return hit ? hit[0].toUpperCase() + hit.slice(1) : null;
}
function isMetaLine(line) {
	return RANK_RE.test(line) || MASTERY_RE.test(line) || REROLL_RE.test(line) || isPolarityLine(line) !== null || /^polaridad\b/i.test(line);
}
function uid() {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
	return `riven-${Math.random().toString(36).slice(2, 10)}`;
}
function parseBlock(lines) {
	const stats = [];
	const headers = [];
	let rank = null;
	let mastery = null;
	let polarity = null;
	let rerolls = null;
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
		rerolls
	};
}
/** Parte un texto OCR (varias cartas apiladas) en rivens independientes. */
function parseRivens(text) {
	const lines = text.replace(/\r/g, "").split("\n").map((l) => l.trim()).filter((l) => l.length > 0 && !/^[-—_=.*]{3,}$/.test(l));
	const blocks = [];
	let current = [];
	let sawStat = false;
	const flush = () => {
		if (current.some((l) => parseStatLine(l) || !isMetaLine(l))) blocks.push(current);
		current = [];
		sawStat = false;
	};
	for (const line of lines) {
		const stat = parseStatLine(line);
		const meta = isMetaLine(line);
		if (!stat && !meta && sawStat) flush();
		current.push(line);
		if (stat) sawStat = true;
	}
	if (current.length) flush();
	return blocks.map(parseBlock).filter((card) => card !== null && card.stats.length > 0);
}
var SAMPLE_OCR = `Braton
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
function statLabel(stat) {
	return `${stat.negative ? "−" : "+"}${Number.isInteger(stat.value) ? String(stat.value) : stat.value.toFixed(1)}% ${stat.name}`;
}
function RivenLab() {
	const [phase, setPhase] = (0, import_react.useState)("idle");
	const [progress, setProgress] = (0, import_react.useState)("");
	const [error, setError] = (0, import_react.useState)("");
	const [raw, setRaw] = (0, import_react.useState)("");
	const [cards, setCards] = (0, import_react.useState)([]);
	const [selectedId, setSelectedId] = (0, import_react.useState)(null);
	const [price, setPrice] = (0, import_react.useState)("100");
	const selected = (0, import_react.useMemo)(() => cards.find((c) => c.id === selectedId) ?? cards[0] ?? null, [cards, selectedId]);
	function applyText(text) {
		const parsed = parseRivens(text);
		setRaw(text);
		setCards(parsed);
		setSelectedId(parsed[0]?.id ?? null);
		setPhase(parsed.length ? "done" : "error");
		setError(parsed.length ? "" : "No encontré stats. Revisá el texto o usá una captura más nítida, una carta por zona.");
	}
	async function onFile(file) {
		setPhase("scanning");
		setError("");
		setProgress("Cargando motor de lectura…");
		try {
			const { createWorker } = await import("../_libs/tesseract.js.mjs").then((m) => /* @__PURE__ */ __toESM(m.default));
			const worker = await createWorker("spa", 1, { logger: (m) => {
				if (m.status === "recognizing text" && typeof m.progress === "number") setProgress(`Leyendo captura… ${Math.round(m.progress * 100)}%`);
				else if (m.status) setProgress("Preparando lectura en español…");
			} });
			setProgress("Leyendo todas las cartas de la imagen…");
			const result = await worker.recognize(file);
			await worker.terminate();
			applyText(result.data.text ?? "");
		} catch (err) {
			setPhase("error");
			setError(err instanceof Error ? `No se pudo leer la imagen: ${err.message}` : "No se pudo leer la imagen.");
		}
	}
	function updateCard(id, patch) {
		setCards((prev) => prev.map((c) => c.id === id ? {
			...c,
			...patch
		} : c));
	}
	const positives = selected?.stats.filter((s) => !s.negative) ?? [];
	const negatives = selected?.stats.filter((s) => s.negative) ?? [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "flex flex-col gap-3 border-b border-line pb-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-semibold tracking-[0.18em] text-primary uppercase",
						children: "Núcleo de la extensión · TypeScript"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "font-display text-3xl leading-tight text-fg sm:text-4xl",
						children: "Lente Riven"
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "max-w-2xl text-base leading-relaxed text-muted",
						children: "Subí una captura con varias rivens juntas. El lector en español las separa, extrae stats, rango, maestría y polaridad, y arma el formulario de subasta de warframe.market para que lo revises antes de publicar."
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-4",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex min-h-44 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center transition hover:border-primary",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ImagePlus, {
									className: "size-7 text-primary",
									"aria-hidden": true
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-base font-medium text-fg",
									children: "Captura con una o varias rivens"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm text-muted",
									children: "PNG o JPG, interfaz del juego en español"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "file",
									accept: "image/*",
									className: "sr-only",
									onChange: (e) => {
										const file = e.target.files?.[0];
										if (file) onFile(file);
										e.target.value = "";
									}
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex flex-wrap gap-2",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								className: "inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary",
								onClick: () => applyText(SAMPLE_OCR),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(FileText, {
									className: "size-4",
									"aria-hidden": true
								}), "Probar con 3 rivens de ejemplo"]
							})
						}),
						phase === "scanning" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "flex items-center gap-2 text-sm text-primary",
							role: "status",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ScanLine, {
								className: "size-4 animate-pulse",
								"aria-hidden": true
							}), progress || "Escaneando…"]
						}),
						error && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "rounded-lg border border-neg/40 bg-surface px-3 py-2 text-sm text-neg",
							role: "alert",
							children: error
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "flex flex-col gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-sm font-medium text-fg",
									children: "Texto leído (editable)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
									value: raw,
									onChange: (e) => setRaw(e.target.value),
									rows: 10,
									placeholder: "Acá aparece el texto del OCR. Podés corregirlo y volver a interpretar.",
									className: "w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 font-mono text-sm leading-relaxed text-fg outline-none focus:border-primary"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									className: "inline-flex h-11 items-center justify-center gap-2 self-start rounded-lg border border-line bg-surface px-4 text-sm font-medium text-fg",
									onClick: () => applyText(raw),
									disabled: !raw.trim(),
									children: ["Interpretar texto", /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, {
										className: "size-4",
										"aria-hidden": true
									})]
								})
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-xl text-fg",
							children: "Rivens detectadas"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-sm text-muted",
							children: [cards.length, " en esta imagen"]
						})]
					}), cards.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "rounded-xl border border-line bg-surface px-4 py-8 text-sm leading-relaxed text-muted",
						children: "Todavía no hay cartas. Cargá el ejemplo o una captura. Si hay varias en la misma foto, cada bloque (arma, nombre, stats, rango) se convierte en una fila."
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
						className: "flex flex-col gap-2",
						children: cards.map((card, index) => {
							const active = selected?.id === card.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setSelectedId(card.id),
								className: `flex w-full flex-col gap-1 rounded-xl border px-3 py-3 text-left ${active ? "border-primary bg-surface" : "border-line bg-bg"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-medium text-fg",
										children: [
											index + 1,
											". ",
											card.weapon,
											card.rivenName ? ` · ${card.rivenName}` : ""
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs text-muted",
										children: card.mastery != null ? `MR ${card.mastery}` : "MR ?"
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs leading-relaxed text-muted",
									children: card.stats.map(statLabel).join(" · ")
								})]
							}) }, card.id);
						})
					})]
				})]
			}),
			selected && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
				className: "grid gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:grid-cols-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col gap-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "font-display text-xl text-fg",
							children: "Corregir antes de publicar"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Arma",
							value: selected.weapon,
							onChange: (weapon) => updateCard(selected.id, { weapon })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Nombre de la riven",
							value: selected.rivenName,
							onChange: (rivenName) => updateCard(selected.id, { rivenName })
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Rango",
									value: selected.rank?.toString() ?? "",
									onChange: (v) => updateCard(selected.id, { rank: v === "" ? null : Number(v) })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Maestría",
									value: selected.mastery?.toString() ?? "",
									onChange: (v) => updateCard(selected.id, { mastery: v === "" ? null : Number(v) })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Polaridad",
									value: selected.polarity ?? "",
									onChange: (polarity) => updateCard(selected.id, { polarity: polarity || null })
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
									label: "Ciclos de kuva",
									value: selected.rerolls?.toString() ?? "",
									onChange: (v) => updateCard(selected.id, { rerolls: v === "" ? null : Number(v) })
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Field, {
							label: "Precio en platino",
							value: price,
							onChange: setPrice
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs leading-relaxed text-muted",
							children: "Esto no publica solo. En la extensión el mismo objeto rellena el formulario real y vos confirmás el envío, para no violar el ritmo de warframe.market."
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
					className: "flex flex-col gap-3 rounded-xl border border-line bg-bg p-4",
					onSubmit: (e) => e.preventDefault(),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold tracking-wide text-primary uppercase",
							children: "Vista previa · crear subasta"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Arma",
							value: selected.weapon
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Riven",
							value: selected.rivenName || "—"
						}),
						positives.map((stat, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: `Positivo ${i + 1}`,
							value: statLabel(stat),
							tone: "pos"
						}, `${stat.name}-${i}`)),
						negatives.map((stat, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Negativo",
							value: statLabel(stat),
							tone: "neg"
						}, `${stat.name}-n-${i}`)),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Rango",
							value: selected.rank?.toString() ?? "—"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Maestría mínima",
							value: selected.mastery?.toString() ?? "—"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Polaridad",
							value: selected.polarity ?? "—"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Re-rolls",
							value: selected.rerolls?.toString() ?? "—"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreviewRow, {
							label: "Precio",
							value: price ? `${price} p` : "—"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							className: "mt-1 inline-flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-on-primary",
							children: "Listo para copiar a la subasta"
						})
					]
				})]
			})
		]
	});
}
function Field({ label, value, onChange }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
		className: "flex flex-col gap-1",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs font-medium text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
			value,
			onChange: (e) => onChange(e.target.value),
			className: "h-11 rounded-lg border border-line bg-bg px-3 text-sm text-fg outline-none focus:border-primary"
		})]
	});
}
function PreviewRow({ label, value, tone = "plain" }) {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "flex items-baseline justify-between gap-3 border-b border-line/70 pb-2",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: "text-xs text-muted",
			children: label
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
			className: `text-right text-sm font-medium ${tone === "pos" ? "text-primary" : tone === "neg" ? "text-neg" : "text-fg"}`,
			children: value
		})]
	});
}
function Home() {
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("main", {
		className: "min-h-screen bg-bg text-fg",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RivenLab, {})
	});
}
export { Home as component };
