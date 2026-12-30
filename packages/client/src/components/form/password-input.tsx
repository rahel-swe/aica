import { trialCopy } from '@/trials/copy';
import { forwardRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input } from '@/components/ui/input';

type PasswordInputProps = {
  value: string;
  name?: string;
  autoComplete?: string;
  disabled?: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
};

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  (
    { name, autoComplete, value, onChange, disabled, placeholder = 'Password' },
    ref
  ) => {
    const [showPassword, setShowPassword] = useState(false);

    return (
      <div className="relative">
        <Input
          ref={ref}
          id={name}
          name={name}
          autoComplete={autoComplete}
          type={showPassword ? 'text' : 'password'}
          value={value}
          disabled={disabled}
          onChange={onChange}
          placeholder={placeholder}
          className="pe-12 bg-background py-7 rounded-full"
        />

        <button
          type="button"
          onClick={() => setShowPassword((prev) => !prev)}
          className="absolute grid size-11 place-items-center inset-e-1 top-1/2 -translate-y-1/2 text-muted-foreground"
          aria-label={trialCopy().showPassword}
          aria-pressed={showPassword}
          aria-controls={name}
        >
          {showPassword ? <Eye size={18} /> : <EyeOff size={18} />}
        </button>
      </div>
    );
  }
);

PasswordInput.displayName = 'PasswordInput';

export default PasswordInput;
