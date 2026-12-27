import type * as React from 'react';
import { Checkbox as Toggle } from 'radix-ui';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps
  extends Omit<
    React.ComponentProps<typeof Toggle.Root>,
    'checked' | 'onChange' | 'onCheckedChange'
  > {
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function Checkbox({ checked, onChange, className, ...props }: CheckboxProps) {
  return (
    <Toggle.Root
      {...props}
      checked={checked}
      className={cn('choice-checkbox', className)}
      onCheckedChange={(next) => onChange(next === true)}
    >
      <span className="choice-checkbox-box" aria-hidden="true">
        <Toggle.Indicator>
          <Check size={13} strokeWidth={3} aria-hidden="true" />
        </Toggle.Indicator>
      </span>
    </Toggle.Root>
  );
}
