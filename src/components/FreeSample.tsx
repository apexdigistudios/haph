import { useState } from "react";
import {
  FREE_SAMPLE,
  SLIDER_HEADER,
  SLIDER_NOTE,
  VOLUME_DEFAULT,
  VOLUME_MAX,
  VOLUME_MIN,
  VOLUME_PRESETS,
  computeVolumeMetrics,
} from "../config/volume";
import { Reveal } from "./Reveal";
import { DotPattern } from "./ui/dot-pattern";
import { cn } from "../utils/cn";

export interface SelectedVolume {
  buyers: number;
  replies: number;
  meetings: number;
}

interface FreeSampleProps {
  onSelectVolume?: (selection: SelectedVolume) => void;
}

/**
 * Free Sample offer + the interactive sample-volume slider.
 * Solid, opaque cards over the dotted canvas — no price tiers, no currency switcher.
 */
export function FreeSample({ onSelectVolume }: FreeSampleProps) {
  const [buyers, setBuyers] = useState<number>(VOLUME_DEFAULT);
  const metrics = computeVolumeMetrics(buyers);
  const pct = ((metrics.buyers - VOLUME_MIN) / (VOLUME_MAX - VOLUME_MIN)) * 100;

  function chooseVolume(next: number) {
    const math = computeVolumeMetrics(next);
    setBuyers(math.buyers);
    onSelectVolume?.({ buyers: math.buyers, replies: math.replies, meetings: math.meetings });
    document.getElementById("cta")?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  const tiles: { label: string; value: string; note: string; accent?: boolean }[] = [
    {
      label: "Buyers Reached",
      value: `~${metrics.buyers.toLocaleString("en-US")}`,
      note: "hand-picked for your offer",
    },
    {
      label: "Estimated Replies",
      value: `~${metrics.replies.toLocaleString("en-US")}`,
      note: "warm responses (~27%)",
    },
    {
      label: "Estimated Meetings",
      value: `~${metrics.meetings.toLocaleString("en-US")}`,
      note: "booked calls (~30% of replies)",
      accent: true,
    },
  ];

  return (
    <section
      id="pricing"
      className="relative w-full min-w-0 border-t border-line bg-white py-7 sm:py-10 md:py-12"
    >
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 sm:px-6 md:px-8">
        {/* Heading */}
        <Reveal className="mx-auto mb-5 w-full min-w-0 max-w-2xl text-center sm:mb-7">
          <p className="t-micro font-semibold uppercase tracking-[0.16em] text-muted-2">
            {FREE_SAMPLE.eyebrow}
          </p>
          <h2 className="t-h2 mx-auto mt-2 min-w-0 font-semibold text-ink">{FREE_SAMPLE.heading}</h2>
          <p className="t-body mx-auto mt-2.5 min-w-0 text-muted">{FREE_SAMPLE.subtext}</p>
        </Reveal>

        {/* Free sample card */}
        <Reveal delay={1} className="mx-auto w-full min-w-0 max-w-2xl">
          <div className="relative w-full min-w-0 rounded-2xl border border-solid bg-gradient-to-b from-sky-soft via-white to-white p-5 shadow-xl shadow-[#8FBCE6]/30 sm:p-6">
            <div className="flex w-full min-w-0 items-start justify-between gap-3">
              <h3 className="min-w-0 text-[15px] font-bold tracking-tight text-ink sm:text-base">
                {FREE_SAMPLE.title}
              </h3>
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-solid px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-strong" />
                {FREE_SAMPLE.badge}
              </span>
            </div>

            <p className="t-small mt-2 min-w-0 leading-relaxed text-muted">{FREE_SAMPLE.summary}</p>

            <ul className="mt-4 grid w-full min-w-0 grid-cols-1 gap-2 border-t border-line pt-4 sm:grid-cols-2">
              {FREE_SAMPLE.included.map((item) => (
                <li key={item} className="flex w-full min-w-0 items-start gap-2">
                  <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-solid text-white">
                    <svg className="h-2.5 w-2.5" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6">
                      <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <span className="min-w-0 text-[13px] leading-snug text-ink">{item}</span>
                </li>
              ))}
            </ul>

            <div className="mt-5 min-w-0">
              <button
                type="button"
                onClick={() => chooseVolume(metrics.buyers)}
                className="w-full min-w-0 rounded-full bg-solid px-5 py-3 text-center text-[13px] font-semibold leading-snug text-white transition-all hover:bg-black hover:shadow-md hover:shadow-black/15"
              >
                {FREE_SAMPLE.cta} →
              </button>
              <p className="t-micro mt-2.5 text-center leading-relaxed text-muted-2">{FREE_SAMPLE.note}</p>
            </div>

            <p className="t-micro mt-4 border-t border-line pt-3.5 leading-relaxed text-muted-2">
              {FREE_SAMPLE.safety}
            </p>
          </div>
        </Reveal>

        {/* Interactive sample-volume slider */}
        <Reveal delay={2} className="mx-auto mt-6 w-full min-w-0 max-w-3xl sm:mt-8">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {/* Subtle dot-pattern texture inside the card */}
            <DotPattern
              width={20}
              height={20}
              cx={1.1}
              cy={1.1}
              cr={1.15}
              className="fill-[#CBD5E1]/60 [mask-image:radial-gradient(120%_100%_at_50%_30%,#000_35%,rgba(0,0,0,0.15)_100%)]"
            />

            <div className="relative w-full min-w-0 p-4 sm:p-5">
              {/* Header + live readout */}
              <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
                <h3 className="min-w-0 text-[15px] font-semibold tracking-tight text-ink sm:text-base">
                  {SLIDER_HEADER}
                </h3>
                <span className="inline-flex shrink-0 items-baseline gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1">
                  <span className="text-base font-extrabold leading-none tracking-tight text-ink tabular-nums">
                    {metrics.buyers.toLocaleString("en-US")}
                  </span>
                  <span className="text-[12px] font-medium text-muted">buyers</span>
                </span>
              </div>

              {/* Full-width smooth slider track */}
              <div className="mt-4 w-full min-w-0">
                <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-muted-2 tabular-nums">
                  <span>{VOLUME_MIN} buyers</span>
                  <span>Drag to change sample size</span>
                  <span>{VOLUME_MAX} buyers</span>
                </div>
                <input
                  type="range"
                  min={VOLUME_MIN}
                  max={VOLUME_MAX}
                  step={5}
                  value={metrics.buyers}
                  onChange={(e) => setBuyers(Number(e.target.value))}
                  aria-label="Choose your sample volume in buyers"
                  style={{
                    background: `linear-gradient(to right, #8FBCE6 0%, #0284C7 ${pct}%, #E2E8F0 ${pct}%, #E2E8F0 100%)`,
                  }}
                  className="volume-slider h-2 w-full cursor-pointer appearance-none rounded-full outline-none"
                />
              </div>

              {/* Quick-pick step buttons */}
              <div className="mt-4 flex w-full min-w-0 flex-wrap items-center gap-1.5">
                <span className="mr-1 text-[11px] font-semibold uppercase tracking-wide text-muted-2">
                  Quick pick
                </span>
                {VOLUME_PRESETS.map((preset) => {
                  const active = metrics.buyers === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBuyers(preset)}
                      aria-pressed={active}
                      className={cn(
                        "rounded-full border px-3.5 py-1.5 text-[13px] font-semibold tabular-nums transition-all",
                        active
                          ? "border-solid bg-solid text-white shadow-sm"
                          : "border-slate-200 bg-white text-muted hover:border-solid hover:text-ink"
                      )}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>

              {/* 3 clean metric tiles */}
              <div className="mt-4 grid w-full min-w-0 grid-cols-1 gap-2.5 sm:grid-cols-3">
                {tiles.map((tile) => (
                  <div
                    key={tile.label}
                    className={cn(
                      "min-w-0 rounded-xl border p-3.5",
                      tile.accent
                        ? "border-slate-200 bg-sky-soft"
                        : "border-slate-200 bg-white"
                    )}
                  >
                    <p className="text-[12px] font-medium text-muted">{tile.label}</p>
                    <p className="mt-1 text-xl font-extrabold leading-none tracking-tight text-ink tabular-nums sm:text-2xl">
                      {tile.value}
                    </p>
                    <p className="mt-1 text-[11px] leading-snug text-muted-2">{tile.note}</p>
                  </div>
                ))}
              </div>

              <p className="t-micro mt-4 border-t border-line pt-3.5 leading-relaxed text-muted-2">
                {SLIDER_NOTE}
              </p>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
