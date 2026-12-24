import * as React from 'react';
import { Checkbox as Toggle } from 'radix-ui';
import { Check } from 'lucide-react';

export function Checkbox({
  checked,
  onChange,
  ...props
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
} & Omit<React.ComponentProps<typeof Toggle.Root>, 'checked' | 'onCheckedChange' | 'onChange'>) {
  return (
    <Toggle.Root
      checked={checked}
      className="choice-checkbox"
      onCheckedChange={next => onChange(next === true)}
      {...props}
    >
      <Toggle.Indicator><Check size={13} strokeWidth={3} aria-hidden="true" /></Toggle.Indicator>
    </Toggle.Root>
  );
}
