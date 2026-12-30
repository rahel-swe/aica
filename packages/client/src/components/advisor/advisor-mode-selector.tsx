import type { AdvisorResponseMode } from '@contracts/shared/types/advisor-types';
import { m } from '@/paraglide/messages';

type AdvisorModeSelectorProps = {
  value: AdvisorResponseMode;
  onChange: (mode: AdvisorResponseMode) => void;
  disabled?: boolean;
};

export function AdvisorModeSelector({
  value,
  onChange,
  disabled,
}: AdvisorModeSelectorProps) {
  return (
    <select
      aria-label={m.chat_mode()}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value as AdvisorResponseMode)}
      className="min-h-10 max-w-full rounded-xl border bg-card px-3 text-sm"
    >
      <option value="focused">{m.advisor_mode_focused_label()}</option>
      <option value="guided">{m.advisor_mode_guided_label()}</option>
      <option value="deep">{m.advisor_mode_deep_label()}</option>
    </select>
  );
}
