'use client';

import { confirmDialog } from './ui';

interface Props {
  action: (formData: FormData) => void | Promise<void>;
  confirm: { title: string; body?: string; ok?: string };
  children: React.ReactNode;
  className?: string;
}

/** A form whose server action only runs after the user confirms in a modal. */
export function DangerForm({ action, confirm, children, className }: Props) {
  return (
    <form
      action={action}
      className={className}
      onSubmit={async (e) => {
        const form = e.currentTarget;
        if (form.dataset.ok === '1') return;
        e.preventDefault();
        const ok = await confirmDialog({ danger: true, ...confirm });
        if (ok) {
          form.dataset.ok = '1';
          form.requestSubmit();
        }
      }}
    >
      {children}
    </form>
  );
}
