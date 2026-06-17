'use client';

import { Icon } from './Icon';
import { toast } from './ui';

export function CopyText({ value, label = 'Copy', className = 'btn sm' }: { value: string; label?: string; className?: string }) {
  return (
    <button
      type="button"
      className={className}
      onClick={() => navigator.clipboard.writeText(value).then(() => toast('success', 'Copied to clipboard'))}
    >
      <Icon name="copy" size={13} />
      {label}
    </button>
  );
}
