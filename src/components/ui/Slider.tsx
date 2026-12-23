interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  hint?: string;
  onChange: (value: number) => void;
}

export function Slider({ label, value, min, max, step, display, hint, onChange }: SliderProps) {
  const pct = max > min ? Math.min(100, Math.max(0, ((value - min) / (max - min)) * 100)) : 0;

  return (
    <label className="block py-1.5">
      <div className="flex items-center justify-between gap-3">
        <span className="text-[13px] font-medium text-ink/80">{label}</span>
        <span className="rounded-lg bg-mint/10 px-2.5 py-0.5 text-[13px] font-bold tabular-nums text-mint">
          {display}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{
          background: `linear-gradient(to right, #0f7a5c 0%, #0f7a5c ${pct}%, rgba(13, 34, 27, 0.1) ${pct}%, rgba(13, 34, 27, 0.1) 100%)`,
        }}
        className="fs-slider mt-2.5 w-full"
        aria-label={label}
      />
      {hint && <p className="mt-1.5 text-[11px] leading-relaxed text-ink/50">{hint}</p>}
    </label>
  );
}
