'use client';

import { useEffect, useState } from 'react';

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; msg: string; }
interface ConfirmOpts { title: string; body?: string; ok?: string; cancel?: string; danger?: boolean; }

const bus = new EventTarget();
let seq = 0;
let resolver: ((v: boolean) => void) | null = null;

export function toast(kind: ToastKind, msg: string) {
  bus.dispatchEvent(new CustomEvent('toast', { detail: { kind, msg } }));
}

export function confirmDialog(opts: ConfirmOpts): Promise<boolean> {
  return new Promise((resolve) => {
    resolver = resolve;
    bus.dispatchEvent(new CustomEvent('confirm', { detail: opts }));
  });
}

export function UIHost() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [modal, setModal] = useState<ConfirmOpts | null>(null);

  useEffect(() => {
    const onToast = (e: Event) => {
      const d = (e as CustomEvent).detail as { kind: ToastKind; msg: string };
      const id = ++seq;
      setToasts((t) => [...t, { id, ...d }]);
      setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
    };
    const onConfirm = (e: Event) => setModal((e as CustomEvent).detail as ConfirmOpts);
    bus.addEventListener('toast', onToast);
    bus.addEventListener('confirm', onConfirm);
    return () => {
      bus.removeEventListener('toast', onToast);
      bus.removeEventListener('confirm', onConfirm);
    };
  }, []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  function close(v: boolean) {
    setModal(null);
    resolver?.(v);
    resolver = null;
  }

  return (
    <>
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`}>
            <span className="b" />
            <span>{t.msg}</span>
          </div>
        ))}
      </div>
      {modal && (
        <div
          className="overlay"
          onClick={(e) => {
            if ((e.target as HTMLElement).classList.contains('overlay')) close(false);
          }}
        >
          <div className="modal" role="dialog" aria-modal="true">
            <h3>{modal.title}</h3>
            {modal.body && <p>{modal.body}</p>}
            <div className="modal-actions">
              <button className="btn ghost" onClick={() => close(false)}>{modal.cancel ?? 'Cancel'}</button>
              <button className={`btn ${modal.danger ? 'danger' : 'key'}`} onClick={() => close(true)} autoFocus>
                {modal.ok ?? 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
