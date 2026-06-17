'use client';

import { useActionState, useState } from 'react';
import { loginAction } from '@/app/actions';
import { Icon } from './Icon';

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {} as { error?: string });
  const [show, setShow] = useState(false);

  return (
    <form action={action}>
      <div className="field">
        <label htmlFor="passcode">Admin passcode</label>
        <div className="pw-wrap">
          <input
            className="input mono"
            id="passcode"
            name="passcode"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            autoFocus
            required
          />
          <div className="pw-actions">
            <button type="button" className={show ? 'on' : ''} onClick={() => setShow((s) => !s)} aria-label="Show passcode">
              <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
            </button>
          </div>
        </div>
        {state?.error && <div className="err">{state.error}</div>}
      </div>
      <button className="btn key block" type="submit" disabled={pending}>
        {pending ? <span className="spin" /> : <Icon name="key" size={15} />}
        Unlock vault
      </button>
      <p className="hint" style={{ marginTop: 16 }}>
        Demo passcode <span className="mono">open-the-vault</span>
      </p>
    </form>
  );
}
