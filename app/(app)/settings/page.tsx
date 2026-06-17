import fs from 'node:fs';
import path from 'node:path';
import { config } from '@/lib/config';
import { Icon } from '@/components/Icon';

export default function SettingsPage() {
  const keyFromEnv = !!config.vaultKey;
  const keyFileExists = fs.existsSync(path.join(config.dataDir, '.vault-key'));

  return (
    <>
      <div className="page-head">
        <h2 className="page-h">Settings</h2>
        <p className="page-sub">Security policy and the encryption posture protecting your vault.</p>
      </div>

      <div className="bento">
        <div className="card col-6">
          <div className="card-head"><div className="card-title">Security policy</div><span className="card-tag">env</span></div>
          <div className="card-body">
            <div className="kv"><span className="lbl">Weak-password threshold</span><span className="mono">&lt; {config.weakThreshold}/100</span></div>
            <div className="kv"><span className="lbl">Rotation staleness window</span><span className="mono">{config.staleDays} days</span></div>
            <div className="kv"><span className="lbl">Reuse detection</span><span className="pill strong"><span className="dot" />Enabled</span></div>
            <p className="hint" style={{ marginTop: 14 }}>
              Tune these with <span className="mono">WEAK_THRESHOLD</span> and <span className="mono">STALE_DAYS</span> in <span className="mono">.env.local</span>.
            </p>
          </div>
        </div>

        <div className="card col-6">
          <div className="card-head"><div className="card-title">Encryption</div><span className="card-tag">vault</span></div>
          <div className="card-body">
            <div className="kv"><span className="lbl">Cipher</span><span className="row"><Icon name="shield" size={15} /><span className="mono">AES-256-GCM</span></span></div>
            <div className="kv"><span className="lbl">Secret storage</span><span>Envelope-encrypted, never stored in clear text</span></div>
            <div className="kv"><span className="lbl">Reuse fingerprint</span><span className="mono">HMAC-SHA256</span></div>
            <div className="kv"><span className="lbl">Master key source</span><span className="pill shared">{keyFromEnv ? 'VAULT_KEY env' : keyFileExists ? 'data/.vault-key' : 'generated on boot'}</span></div>
          </div>
        </div>

        <div className="card pad col-12">
          <div className="row" style={{ gap: 10, marginBottom: 8 }}><Icon name="key" size={16} /><b>How secrets are protected</b></div>
          <p className="muted" style={{ margin: 0, maxWidth: '80ch' }}>
            Each password is sealed with AES-256-GCM before it touches disk and decrypted only when explicitly revealed — every reveal is written to the audit log.
            Reuse is detected with a keyed HMAC fingerprint, so duplicate passwords are flagged without ever comparing or storing plaintext.
          </p>
        </div>
      </div>
    </>
  );
}
