'use client';

import { useEffect, useState } from 'react';
import { generatePassword, scoreStrength, entropyBits, type GenOptions } from '@/lib/passwords';
import { StrengthMeter } from './StrengthMeter';
import { Icon } from './Icon';
import { toast } from './ui';

const TOGGLES: { key: keyof GenOptions; label: string }[] = [
  { key: 'upper', label: 'Uppercase A–Z' },
  { key: 'lower', label: 'Lowercase a–z' },
  { key: 'digits', label: 'Digits 0–9' },
  { key: 'symbols', label: 'Symbols !@#' },
  { key: 'avoidAmbiguous', label: 'Avoid look-alikes' },
];

export function GeneratorPanel() {
  const [opt, setOpt] = useState<GenOptions>({ length: 20, upper: true, lower: true, digits: true, symbols: true, avoidAmbiguous: true });
  const [pw, setPw] = useState('');

  useEffect(() => {
    setPw(generatePassword(opt));
  }, [opt]);

  const score = scoreStrength(pw);
  const bits = Math.round(entropyBits(pw));

  function set<K extends keyof GenOptions>(key: K, value: GenOptions[K]) {
    setOpt((o) => ({ ...o, [key]: value }));
  }
  function copy() {
    navigator.clipboard.writeText(pw).then(() => toast('success', 'Password copied'));
  }

  return (
    <div className="bento">
      <div className="card pad col-7">
        <div className="gen-out mono">{pw || '—'}</div>
        <div className="spread" style={{ marginTop: 14 }}>
          <StrengthMeter score={score} />
          <div className="row">
            <button className="btn" onClick={() => setPw(generatePassword(opt))}><Icon name="refresh" size={15} />Regenerate</button>
            <button className="btn key" onClick={copy}><Icon name="copy" size={15} />Copy</button>
          </div>
        </div>
        <div className="rule" />
        <div className="row wrap" style={{ gap: 18 }}>
          <span className="chip">Entropy ≈ {bits} bits</span>
          <span className="chip">{pw.length} characters</span>
        </div>
      </div>

      <div className="card pad col-5">
        <div className="card-title" style={{ marginBottom: 16 }}>Recipe</div>
        <div className="field">
          <label>Length — <b className="mono">{opt.length}</b></label>
          <input className="range" type="range" min={8} max={64} value={opt.length} onChange={(e) => set('length', Number(e.target.value))} />
        </div>
        <div className="col" style={{ gap: 12, marginTop: 8 }}>
          {TOGGLES.map((t) => (
            <label className="switch" key={t.key}>
              <input type="checkbox" checked={opt[t.key] as boolean} onChange={(e) => set(t.key, e.target.checked as never)} />
              {t.label}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
