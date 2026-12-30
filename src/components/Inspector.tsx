import { useRef, type ReactNode } from "react";
import { Eye, Grid3x3, Minus, Plus, RotateCcw, ScanLine, SquareDashed } from "lucide-react";
import type { View } from "../types/platform";
import { ALL_VIEW_PLATFORMS, PLATFORM_ORDER, PROFILES } from "../profiles";
import { ALL_VIEW_COLOR } from "../lib/scene";

const VIEWS: View[] = [...PLATFORM_ORDER, "all"];
const viewLabel = (v: View) => (v === "all" ? "All platforms" : PROFILES[v].label);
const viewKey = (v: View) => (v === "all" ? "5" : PROFILES[v].shortcut);
import type { DeviceFrame, Framing, Layers } from "./Stage";
import type { Metadata } from "./chrome/shared";

const CAPTION_MAX = 220;

export function Inspector({
  view,
  onView,
  layers,
  onLayer,
  device,
  onDevice,
  framing,
  onFraming,
  meta,
  onMeta,
  onResetMeta,
  safePct,
}: {
  view: View;
  onView: (v: View) => void;
  layers: Layers;
  onLayer: (k: keyof Layers) => void;
  device: DeviceFrame;
  onDevice: (d: DeviceFrame) => void;
  framing: Framing;
  onFraming: (f: Framing) => void;
  meta: Metadata;
  onMeta: (m: Partial<Metadata>) => void;
  onResetMeta: () => void;
  safePct: number;
}) {
  const profile = view === "all" ? null : PROFILES[view];
  const color = profile?.guideColor ?? ALL_VIEW_COLOR;
  const radios = useRef<(HTMLButtonElement | null)[]>([]);
  const onRadioKey = (e: React.KeyboardEvent, i: number) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    const n = (i + d + VIEWS.length) % VIEWS.length;
    onView(VIEWS[n]);
    radios.current[n]?.focus();
  };
  return (
    <aside className="flex w-[min(380px,34vw)] min-w-[300px] shrink-0 flex-col overflow-y-auto border-l border-line bg-panel">
      <Section title="Platform">
        <div className="grid grid-cols-4 gap-1 rounded-lg bg-black/30 p-1" role="radiogroup" aria-label="Platform">
          {VIEWS.map((id, i) => {
            const on = id === view;
            return (
              <button
                key={id}
                ref={(el) => {
                  radios.current[i] = el;
                }}
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                aria-keyshortcuts={viewKey(id)}
                onKeyDown={(e) => onRadioKey(e, i)}
                onClick={() => onView(id)}
                className={`relative whitespace-nowrap rounded-md px-1 py-1.5 ${id === "all" ? "col-span-4" : ""} text-[12.5px] font-medium transition-colors ${on ? "bg-accent text-[#04131a]" : "text-mute hover:bg-white/5 hover:text-ink"}`}
              >
                {viewLabel(id)}
                <kbd aria-hidden="true" className={`absolute right-1 top-0.5 text-[10px] ${on ? "text-[#04131a]/80" : "text-mute"}`}>{viewKey(id)}</kbd>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[12px] leading-snug text-mute">
          {!profile ? (
            <>
              Safe on {ALL_VIEW_PLATFORMS.map((id) => PROFILES[id].label).join(", ").replace(/, ([^,]*)$/, " and $1")} at once: inside every platform's
              margins and clear of every platform's UI. IG Feed is left out because Meta doesn't document its crop. Platform UI is hidden in this view.
            </>
          ) : (
            <>
              {profile.notes}{" "}
              {profile.source ? (
                <>
                  Source:{" "}
                  <a className="underline decoration-line underline-offset-2 hover:text-ink" href={profile.source.url} target="_blank" rel="noopener noreferrer">
                    {profile.source.title}
                  </a>
                  , checked {profile.lastVerifiedDate}.
                </>
              ) : (
                <>Last reviewed {profile.lastVerifiedDate}.</>
              )}
            </>
          )}        </p>
      </Section>

      <Section title="Display layers">
        <Toggle icon={<Eye size={15} />} label="UI chrome" hint="O" on={layers.chrome} onChange={() => onLayer("chrome")} />
        <Toggle icon={<SquareDashed size={15} />} label="Safe-zone guides" hint="G" on={layers.guides} onChange={() => onLayer("guides")} />
        <Toggle icon={<Grid3x3 size={15} />} label="Grid lines" sub="Thirds, centre, 5% margin" hint="G" on={layers.grid} onChange={() => onLayer("grid")} />
        <Toggle icon={<ScanLine size={15} />} label="Dim unsafe area" on={layers.dim} onChange={() => onLayer("dim")} />
        <Legend color={color} safePct={safePct} all={view === "all"} />
      </Section>

      <Section title="Frame">
        <Row label="Device">
          <Segmented
            label="Device frame"
            value={device}
            onChange={onDevice}
            options={[
              ["edge", "Edge-to-edge"],
              ["bezel", "Phone bezel"],
            ]}
          />
        </Row>
        <Row label="Media">
          <Segmented
            label="Media framing"
            value={framing}
            onChange={onFraming}
            options={[
              ["fill", "Fill"],
              ["fit", "Letterbox"],
            ]}
          />
        </Row>
      </Section>

      <Section
        title="Mock metadata"
        aside="Preview only"
        action={
          <button onClick={onResetMeta} className="inline-flex items-center gap-1 text-[12px] font-normal text-mute hover:text-ink">
            <RotateCcw size={12} /> Reset
          </button>
        }
      >
        <Field label="Handle">
          <input className="field" value={meta.handle} maxLength={30} onChange={(e) => onMeta({ handle: e.target.value.replace(/^@/, "") })} />
        </Field>
        <Field label="Caption">
          <textarea
            className="field min-h-[72px] resize-y"
            value={meta.caption}
            maxLength={CAPTION_MAX}
            onChange={(e) => onMeta({ caption: e.target.value })}
          />
          <div className="mt-1.5 flex items-center justify-between text-[11.5px] text-mute">
            <span className="flex items-center gap-1.5">
              Visible lines
              <button className="icon-btn h-6 w-6 border border-line" aria-label="Fewer lines" disabled={meta.captionLines <= 1} onClick={() => onMeta({ captionLines: meta.captionLines - 1 })}>
                <Minus size={12} />
              </button>
              <span className="w-3 text-center tabular-nums text-ink">{meta.captionLines}</span>
              <button className="icon-btn h-6 w-6 border border-line" aria-label="More lines" disabled={meta.captionLines >= 4} onClick={() => onMeta({ captionLines: meta.captionLines + 1 })}>
                <Plus size={12} />
              </button>
            </span>
            <span className="tabular-nums">
              {meta.caption.length} / {CAPTION_MAX}
            </span>
          </div>
        </Field>
        <Field label="Audio title">
          <input className="field" value={meta.audioTitle} maxLength={60} onChange={(e) => onMeta({ audioTitle: e.target.value })} />
        </Field>
        <Field label="CTA label">
          <input className="field" value={meta.ctaLabel} maxLength={16} onChange={(e) => onMeta({ ctaLabel: e.target.value })} />
        </Field>
      </Section>

      <p className="mt-auto px-5 py-4 text-[12px] leading-snug text-mute">
        Overlays test layout occlusion only. They do not represent final device color, brightness or HDR.
      </p>
    </aside>
  );
}

function Section({ title, aside, action, children }: { title: string; aside?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-b border-line px-5 py-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-[13px] font-semibold text-ink">
          {title} {aside && <span className="font-normal text-mute">({aside})</span>}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Toggle({ icon, label, sub, hint, on, onChange }: { icon: ReactNode; label: string; sub?: string; hint?: string; on: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 py-1.5">
      <span className="text-mute">{icon}</span>
      <span className="flex-1 text-[13px] text-ink">
        {label}
        {hint && <kbd className="ml-2 rounded border border-line px-1 text-[11px] text-mute">{hint}</kbd>}
        {sub && <span className="block text-[11px] text-mute">{sub}</span>}
      </span>
      <button role="switch" aria-checked={on} aria-label={label} onClick={onChange} className={`switch ${on ? "switch-on" : ""}`}>
        <span />
      </button>
    </label>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <span className="text-[13px] text-ink">{label}</span>
      {children}
    </div>
  );
}

/** The one single-choice control used in the inspector (and matched by the zoom group). */
function Segmented<T extends string>({ label, value, onChange, options }: { label: string; value: T; onChange: (v: T) => void; options: [T, string][] }) {
  return (
    <div className="flex overflow-hidden rounded-md border border-line text-[12.5px]" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button
          key={v}
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          className={`px-3 py-1.5 transition-colors ${value === v ? "bg-accent/15 text-accent" : "text-mute hover:bg-white/5 hover:text-ink"}`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Legend({ color, safePct, all }: { color: string; safePct: number; all: boolean }) {
  return (
    <div className="mt-3 rounded-lg border border-line bg-black/20 px-3 py-2.5 text-[12px] leading-snug text-mute">
      <p className="mb-2 text-ink">
        <span className="tabular-nums font-semibold">{safePct}%</span> of the frame is safe{all ? " on every platform" : ""}
      </p>
      <p className="flex items-center gap-2.5">
        <svg width="22" height="12" aria-hidden="true" className="shrink-0">
          <rect x="1" y="1" width="20" height="10" fill="none" stroke={color} strokeWidth="1.5" strokeDasharray="4 3" />
        </svg>
        {all ? "Safe on Reels, TikTok and Shorts" : "Safe: inside platform margins and clear of UI"}
      </p>
      <p className={`mt-1.5 flex items-center gap-2.5 ${all ? "hidden" : ""}`}>
        <svg width="22" height="12" aria-hidden="true" className="shrink-0">
          <rect x="0.5" y="0.5" width="21" height="11" fill="rgba(5,7,10,0.6)" stroke={color} strokeOpacity="0.55" />
        </svg>
        Platform UI (dimmed when unsafe area is on)
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="mb-3 grid grid-cols-[84px_1fr] items-start gap-2">
      <span className="pt-1.5 text-[12.5px] text-mute">{label}</span>
      <div>{children}</div>
    </div>
  );
}
