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
  return (
    <label className="block rounded-2xl bg-white p-4 shadow-card">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="text-base font-bold text-mint">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-3 h-2 w-full cursor-pointer accent-mint"
        aria-label={label}
      />
      {hint && <p className="mt-2 text-xs leading-relaxed text-ink/55">{hint}</p>}
    </label>
  );
}
