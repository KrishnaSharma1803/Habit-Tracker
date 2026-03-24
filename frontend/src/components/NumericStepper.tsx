import { useEffect, useMemo, useState } from 'react';

type NumericStepperProps = {
  value: number | string;
  onChange?: (value: string) => void;
  onCommit?: (value: number) => void | Promise<void>;
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
  size?: 'sm' | 'md';
};

function clampValue(value: number, min?: number, max?: number) {
  let next = value;
  if (typeof min === 'number') next = Math.max(min, next);
  if (typeof max === 'number') next = Math.min(max, next);
  return next;
}

function formatValue(value: number, step: number) {
  const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
  return decimals > 0 ? value.toFixed(decimals).replace(/\.?0+$/, '') : String(Math.round(value));
}

export default function NumericStepper({
  value,
  onChange,
  onCommit,
  min,
  max,
  step = 1,
  disabled = false,
  placeholder,
  className = '',
  inputClassName = '',
  size = 'md',
}: NumericStepperProps) {
  const normalizedValue = useMemo(() => String(value ?? ''), [value]);
  const [draft, setDraft] = useState(normalizedValue);

  useEffect(() => {
    setDraft(normalizedValue);
  }, [normalizedValue]);

  const sizingClass = size === 'sm' ? 'h-10 text-sm' : 'h-11 text-sm';

  const commitDraft = async (nextDraft = draft) => {
    if (!onCommit) {
      return;
    }

    if (nextDraft.trim() === '') {
      setDraft(normalizedValue);
      return;
    }

    const parsed = Number(nextDraft);
    if (!Number.isFinite(parsed)) {
      setDraft(normalizedValue);
      return;
    }

    const clamped = clampValue(parsed, min, max);
    const formatted = formatValue(clamped, step);
    setDraft(formatted);
    await onCommit(clamped);
  };

  const changeByStep = async (direction: -1 | 1) => {
    const baseline = draft.trim() === '' ? Number(normalizedValue || min || 0) : Number(draft);
    const nextValue = clampValue((Number.isFinite(baseline) ? baseline : 0) + direction * step, min, max);
    const formatted = formatValue(nextValue, step);
    setDraft(formatted);
    onChange?.(formatted);
    await onCommit?.(nextValue);
  };

  return (
    <div
      className={`flex items-stretch overflow-hidden rounded-2xl border ${sizingClass} ${className}`}
      style={{ background: 'var(--bg-input)', borderColor: 'var(--border-color)' }}
    >
      <input
        type="text"
        inputMode="decimal"
        value={draft}
        disabled={disabled}
        placeholder={placeholder}
        onChange={(event) => {
          const nextDraft = event.target.value;
          if (!/^\d*\.?\d*$/.test(nextDraft)) {
            return;
          }
          setDraft(nextDraft);
          onChange?.(nextDraft);
        }}
        onBlur={() => {
          void commitDraft();
        }}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault();
            void commitDraft();
          }
          if (event.key === 'ArrowUp') {
            event.preventDefault();
            void changeByStep(1);
          }
          if (event.key === 'ArrowDown') {
            event.preventDefault();
            void changeByStep(-1);
          }
        }}
        className={`w-full min-w-0 border-0 bg-transparent px-3 outline-none ${inputClassName}`}
        style={{ color: 'var(--text-heading)' }}
      />
      <div
        className="flex w-10 shrink-0 flex-col border-l"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            void changeByStep(1);
          }}
          className="flex flex-1 items-center justify-center text-[11px] font-semibold"
          style={{ color: 'var(--text-secondary)' }}
        >
          +
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => {
            void changeByStep(-1);
          }}
          className="flex flex-1 items-center justify-center border-t text-[11px] font-semibold"
          style={{ color: 'var(--text-secondary)', borderColor: 'var(--border-color)' }}
        >
          -
        </button>
      </div>
    </div>
  );
}
