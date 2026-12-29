import { useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste, ImagePlus, ScanLine, FileText, ChevronRight } from "lucide-react";
import { prepareRivenCanvas } from "@/lib/ocr-image";
import { parseRivens, SAMPLE_OCR, scoreParse, type ParsedRiven, type RivenStat } from "@/lib/riven-parse";

type Phase = "idle" | "scanning" | "done" | "error";

function statLabel(stat: RivenStat): string {
  const sign = stat.negative ? "−" : "+";
  const value = Number.isInteger(stat.value) ? String(stat.value) : stat.value.toFixed(1);
  return `${sign}${value}% ${stat.name}`;
}

export function RivenLab() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [raw, setRaw] = useState("");
  const [cards, setCards] = useState<ParsedRiven[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [price, setPrice] = useState("100");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const onFileRef = useRef<(file: File) => void>(() => {});

  const selected = useMemo(
    () => cards.find((c) => c.id === selectedId) ?? cards[0] ?? null,
    [cards, selectedId],
  );

  function applyText(text: string) {
    const parsed = parseRivens(text);
    setRaw(text);
    setCards(parsed);
    setSelectedId(parsed[0]?.id ?? null);
    setPhase(parsed.length ? "done" : "error");
    setError(
      parsed.length
        ? ""
        : "No encontré stats. Revisá el texto o usá una captura más nítida, una carta por zona.",
    );
  }

  async function onFile(file: File) {
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(file);
    });
    setPhase("scanning");
    setError("");
    setProgress("Cargando motor de lectura…");
    try {
      const { createWorker, PSM } = await import("tesseract.js");
      const worker = await createWorker("spa+eng", 1, {
        logger: (m) => {
          if (m.status === "recognizing text" && typeof m.progress === "number") {
            setProgress(`Leyendo captura… ${Math.round(m.progress * 100)}%`);
          } else if (m.status) {
            setProgress("Preparando lectura en español…");
          }
        },
      });
      await worker.setParameters({
        tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
        preserve_interword_spaces: "1",
      });
      setProgress("Aclarando el texto del mod…");
      const prepared = await prepareRivenCanvas(file);
      setProgress("Leyendo la carta preparada…");
      const preparedText = (await worker.recognize(prepared)).data.text ?? "";
      setProgress("Comparando con la captura original…");
      const rawText = (await worker.recognize(file)).data.text ?? "";
      await worker.terminate();
      const best = scoreParse(preparedText) >= scoreParse(rawText) ? preparedText : rawText;
      applyText(best);
    } catch (err) {
      setPhase("error");
      setError(
        err instanceof Error
          ? `No se pudo leer la imagen: ${err.message}`
          : "No se pudo leer la imagen.",
      );
    }
  }

  onFileRef.current = (file) => {
    void onFile(file);
  };

  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      const items = event.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (!item.type.startsWith("image/")) continue;
        const file = item.getAsFile();
        if (!file) return;
        event.preventDefault();
        onFileRef.current(file);
        return;
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  async function pasteFromClipboard() {
    setError("");
    if (!navigator.clipboard?.read) {
      setError("Este navegador no deja leer el portapapeles con el botón. Copiá la captura y pegala con mantener pulsado en la zona de arriba.");
      return;
    }
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => t.startsWith("image/"));
        if (!type) continue;
        const blob = await item.getType(type);
        onFileRef.current(new File([blob], "portapapeles.png", { type }));
        return;
      }
      setPhase("error");
      setError("No hay una imagen en el portapapeles. Copiá la captura y volvé a intentar.");
    } catch {
      setPhase("error");
      setError("No pude abrir el portapapeles. En el celular: copiá la captura, mantené pulsado la zona de arriba y elegí Pegar.");
    }
  }

  function updateCard(id: string, patch: Partial<ParsedRiven>) {
    setCards((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  }

  const positives = selected?.stats.filter((s) => !s.negative) ?? [];
  const negatives = selected?.stats.filter((s) => s.negative) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <header className="flex flex-col gap-3 border-b border-line pb-6">
        <p className="text-xs font-semibold tracking-[0.18em] text-primary uppercase">
          Núcleo de la extensión · TypeScript
        </p>
        <h1 className="font-display text-3xl leading-tight text-fg sm:text-4xl">
          Lente Riven
        </h1>
        <p className="max-w-2xl text-base leading-relaxed text-muted">
          Subí o pegá una captura con varias rivens juntas, sin guardar el archivo.
          El lector en español las separa y arma el formulario de subasta para que lo revises.
        </p>
      </header>

      <section className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex flex-col gap-4">
          <div
            tabIndex={0}
            onPaste={(event) => {
              const items = event.clipboardData?.items;
              if (!items) return;
              for (const item of items) {
                if (!item.type.startsWith("image/")) continue;
                const file = item.getAsFile();
                if (!file) return;
                event.preventDefault();
                event.stopPropagation();
                void onFile(file);
              }
            }}
            className="flex min-h-44 flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center outline-none focus:border-primary"
          >
            {previewUrl ? (
              <img src={previewUrl} alt="Captura pegada" className="max-h-40 rounded-lg object-contain" />
            ) : (
              <ImagePlus className="size-7 text-primary" aria-hidden />
            )}
            <span className="text-base font-medium text-fg">Pegá la captura acá</span>
            <span className="text-sm text-muted">
              En el celular: copiá la captura, mantené pulsado esta zona y elegí Pegar. En la compu también vale Ctrl+V.
            </span>
            <label className="inline-flex h-11 cursor-pointer items-center rounded-lg border border-line bg-bg px-4 text-sm font-medium text-fg">
              Elegir archivo
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void onFile(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary"
              onClick={() => void pasteFromClipboard()}
            >
              <ClipboardPaste className="size-4" aria-hidden />
              Pegar del portapapeles
            </button>
            <button
              type="button"
              className="inline-flex h-11 items-center gap-2 rounded-lg border border-line bg-surface px-4 text-sm font-medium text-fg"
              onClick={() => applyText(SAMPLE_OCR)}
            >
              <FileText className="size-4" aria-hidden />
              Probar con 3 rivens de ejemplo
            </button>
          </div>

          {phase === "scanning" && (
            <p className="flex items-center gap-2 text-sm text-primary" role="status">
              <ScanLine className="size-4 animate-pulse" aria-hidden />
              {progress || "Escaneando…"}
            </p>
          )}
          {error && (
            <p className="rounded-lg border border-neg/40 bg-surface px-3 py-2 text-sm text-neg" role="alert">
              {error}
            </p>
          )}

          <label className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg">Texto leído (editable)</span>
            <textarea
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              rows={10}
              placeholder="Acá aparece el texto del OCR. Podés corregirlo y volver a interpretar."
              className="w-full resize-y rounded-lg border border-line bg-bg px-3 py-2 font-mono text-sm leading-relaxed text-fg outline-none focus:border-primary"
            />
            <button
              type="button"
              className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-lg border border-line bg-surface px-4 text-sm font-medium text-fg"
              onClick={() => applyText(raw)}
              disabled={!raw.trim()}
            >
              Interpretar texto
              <ChevronRight className="size-4" aria-hidden />
            </button>
          </label>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-xl text-fg">Rivens detectadas</h2>
            <span className="text-sm text-muted">{cards.length} en esta imagen</span>
          </div>

          {cards.length === 0 ? (
            <p className="rounded-xl border border-line bg-surface px-4 py-8 text-sm leading-relaxed text-muted">
              Todavía no hay cartas. Cargá el ejemplo o una captura. Si hay varias en la
              misma foto, cada bloque (arma, nombre, stats, rango) se convierte en una fila.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {cards.map((card, index) => {
                const active = selected?.id === card.id;
                return (
                  <li key={card.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(card.id)}
                      className={`flex w-full flex-col gap-1 rounded-xl border px-3 py-3 text-left ${
                        active ? "border-primary bg-surface" : "border-line bg-bg"
                      }`}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-medium text-fg">
                          {index + 1}. {card.weapon}
                          {card.rivenName ? ` · ${card.rivenName}` : ""}
                        </span>
                        <span className="text-xs text-muted">
                          {card.mastery != null ? `MR ${card.mastery}` : "MR ?"}
                        </span>
                      </span>
                      <span className="text-xs leading-relaxed text-muted">
                        {card.stats.map(statLabel).join(" · ")}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {selected && (
        <section className="grid gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:grid-cols-2">
          <div className="flex flex-col gap-3">
            <h2 className="font-display text-xl text-fg">Corregir antes de publicar</h2>
            <Field label="Arma" value={selected.weapon} onChange={(weapon) => updateCard(selected.id, { weapon })} />
            <Field
              label="Nombre de la riven"
              value={selected.rivenName}
              onChange={(rivenName) => updateCard(selected.id, { rivenName })}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Rango"
                value={selected.rank?.toString() ?? ""}
                onChange={(v) => updateCard(selected.id, { rank: v === "" ? null : Number(v) })}
              />
              <Field
                label="Maestría"
                value={selected.mastery?.toString() ?? ""}
                onChange={(v) => updateCard(selected.id, { mastery: v === "" ? null : Number(v) })}
              />
              <Field
                label="Polaridad"
                value={selected.polarity ?? ""}
                onChange={(polarity) => updateCard(selected.id, { polarity: polarity || null })}
              />
              <Field
                label="Ciclos de kuva"
                value={selected.rerolls?.toString() ?? ""}
                onChange={(v) => updateCard(selected.id, { rerolls: v === "" ? null : Number(v) })}
              />
            </div>
            <Field label="Precio en platino" value={price} onChange={setPrice} />
            <p className="text-xs leading-relaxed text-muted">
              El número grande de arriba a la derecha es el rango (en tu carta, 18).
              RM 10 es la maestría. La V al lado de RM es la polaridad Madurai.
            </p>
            <div className="flex flex-wrap gap-2">
              {["Madurai", "Vazarin", "Naramon", "Zenurik", "Unairu", "Penjaga"].map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => updateCard(selected.id, { polarity: name })}
                  className={`h-11 rounded-lg border px-3 text-sm ${
                    selected.polarity === name
                      ? "border-primary bg-primary text-on-primary"
                      : "border-line bg-bg text-fg"
                  }`}
                >
                  {name === "Madurai" ? "V · Madurai" : name}
                </button>
              ))}
            </div>
          </div>

          <form
            className="flex flex-col gap-3 rounded-xl border border-line bg-bg p-4"
            onSubmit={(e) => e.preventDefault()}
          >
            <p className="text-xs font-semibold tracking-wide text-primary uppercase">
              Vista previa · crear subasta
            </p>
            <PreviewRow label="Arma" value={selected.weapon} />
            <PreviewRow label="Riven" value={selected.rivenName || "—"} />
            {positives.map((stat, i) => (
              <PreviewRow key={`${stat.name}-${i}`} label={`Positivo ${i + 1}`} value={statLabel(stat)} tone="pos" />
            ))}
            {negatives.map((stat, i) => (
              <PreviewRow key={`${stat.name}-n-${i}`} label="Negativo" value={statLabel(stat)} tone="neg" />
            ))}
            <PreviewRow label="Rango" value={selected.rank?.toString() ?? "—"} />
            <PreviewRow label="Maestría mínima" value={selected.mastery?.toString() ?? "—"} />
            <PreviewRow label="Polaridad" value={selected.polarity ?? "—"} />
            <PreviewRow label="Re-rolls" value={selected.rerolls?.toString() ?? "—"} />
            <PreviewRow label="Precio" value={price ? `${price} p` : "—"} />
            <button
              type="button"
              className="mt-1 inline-flex h-11 items-center justify-center rounded-lg bg-primary text-sm font-semibold text-on-primary"
            >
              Listo para copiar a la subasta
            </button>
          </form>
        </section>
      )}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs font-medium text-muted">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-11 rounded-lg border border-line bg-bg px-3 text-sm text-fg outline-none focus:border-primary"
      />
    </label>
  );
}

function PreviewRow({
  label,
  value,
  tone = "plain",
}: {
  label: string;
  value: string;
  tone?: "plain" | "pos" | "neg";
}) {
  const color = tone === "pos" ? "text-primary" : tone === "neg" ? "text-neg" : "text-fg";
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-line/70 pb-2">
      <span className="text-xs text-muted">{label}</span>
      <span className={`text-right text-sm font-medium ${color}`}>{value}</span>
    </div>
  );
}
