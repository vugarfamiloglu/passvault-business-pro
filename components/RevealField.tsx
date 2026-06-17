'use client';

import { useState } from 'react';
import { Icon } from './Icon';
import { toast } from './ui';

async function fetchSecret(id: string): Promise<string | null> {
  try {
    const r = await fetch('/api/reveal', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (!r.ok) return null;
    const j = (await r.json()) as { secret?: string };
    return j.secret ?? null;
  } catch {
    return null;
  }
}

const btn = { width: 32, height: 32, borderRadius: 8, display: 'grid', placeItems: 'center' } as const;

export function RevealField({ entryId }: { entryId: string }) {
  const [secret, setSecret] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function reveal() {
    setLoading(true);
    const s = await fetchSecret(entryId);
    setLoading(false);
    if (s === null) return toast('error', 'Could not reveal password');
    setSecret(s);
  }

  async function copy() {
    let s = secret;
    if (!s) {
      setLoading(true);
      s = await fetchSecret(entryId);
      setLoading(false);
    }
    if (!s) return toast('error', 'Could not copy password');
    navigator.clipboard.writeText(s);
    toast('success', 'Password copied — access logged');
  }

  return (
    <div className="secret-field">
      <span className={`secret-val${secret ? '' : ' masked'}`}>{secret ?? '•'.repeat(16)}</span>
      {secret ? (
        <button className="iconbtn" style={btn} onClick={() => setSecret(null)} title="Hide"><Icon name="eyeOff" size={15} /></button>
      ) : (
        <button className="iconbtn" style={btn} onClick={reveal} disabled={loading} title="Reveal (audited)">
          {loading ? <span className="spin" /> : <Icon name="eye" size={15} />}
        </button>
      )}
      <button className="iconbtn" style={btn} onClick={copy} title="Copy"><Icon name="copy" size={15} /></button>
    </div>
  );
}
