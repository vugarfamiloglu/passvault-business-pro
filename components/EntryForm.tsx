'use client';

import { useState } from 'react';
import { createEntryAction, updateEntryAction } from '@/app/actions';
import { generatePassword, scoreStrength, DEFAULT_GEN } from '@/lib/passwords';
import { CATEGORIES } from '@/lib/types';
import type { Employee, VaultEntry } from '@/lib/types';
import { StrengthMeter } from './StrengthMeter';
import { Icon } from './Icon';

export function EntryForm({ entry, employees }: { entry?: VaultEntry; employees: Employee[] }) {
  const edit = !!entry;
  const [secret, setSecret] = useState('');
  const [show, setShow] = useState(false);
  const score = secret ? scoreStrength(secret) : entry?.strength ?? 0;

  return (
    <form action={edit ? updateEntryAction : createEntryAction}>
      {edit && <input type="hidden" name="id" value={entry!.id} />}
      <div className="field">
        <label>Title</label>
        <input className="input" name="title" required defaultValue={entry?.title} placeholder="AWS Root Account" />
      </div>
      <div className="grid2">
        <div className="field">
          <label>Username</label>
          <input className="input" name="username" defaultValue={entry?.username} placeholder="root@company.test" />
        </div>
        <div className="field">
          <label>URL</label>
          <input className="input" name="url" defaultValue={entry?.url} placeholder="console.aws.amazon.com" />
        </div>
      </div>
      <div className="field">
        <label>Password {edit && <span className="faint">— leave blank to keep current</span>}</label>
        <div className="pw-wrap">
          <input
            className="input mono"
            name="secret"
            type={show ? 'text' : 'password'}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            required={!edit}
            placeholder={edit ? '••••••••••' : 'Set or generate a password'}
            autoComplete="off"
          />
          <div className="pw-actions">
            <button type="button" className={show ? 'on' : ''} onClick={() => setShow((s) => !s)} title="Show / hide">
              <Icon name={show ? 'eyeOff' : 'eye'} size={16} />
            </button>
            <button type="button" onClick={() => { setSecret(generatePassword(DEFAULT_GEN)); setShow(true); }} title="Generate strong password">
              <Icon name="wand" size={16} />
            </button>
          </div>
        </div>
        {(secret || edit) && <div style={{ marginTop: 10 }}><StrengthMeter score={score} /></div>}
      </div>
      <div className="grid2">
        <div className="field">
          <label>Category</label>
          <select className="select" name="category" defaultValue={entry?.category ?? 'General'}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        <div className="field">
          <label>Owner</label>
          <select className="select" name="ownerId" defaultValue={entry?.owner_id ?? ''}>
            <option value="">Unassigned</option>
            {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
          </select>
        </div>
      </div>
      <div className="field">
        <label>Notes</label>
        <textarea className="input" name="notes" rows={2} defaultValue={entry?.notes} placeholder="Optional context" />
      </div>
      <button className="btn key block" type="submit">
        <Icon name="check" size={15} />
        {edit ? 'Save changes' : 'Add to vault'}
      </button>
    </form>
  );
}
